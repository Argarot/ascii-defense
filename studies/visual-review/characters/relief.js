/* global document */
import { World } from '../../../packages/view/src/crossing/projection';
import { GW, GH, Sheet } from '../../../packages/view/src/crossing/glyphs';
import { UNITS, routePoint } from '../../../packages/engine/src/crossing/foes';
import { island } from './reel';
import { shell } from './shell';
import { cast } from './cast';
import { machine, shadow } from './machine';

// The projection is linear. Project the parts once relative to a snapped
// contact, keeping the traffic pass's tie breaks on the common sheet.
const camera = new World(1, 1);
const [u0, v0] = camera.screen([0, 0, 0.048]);
// Blend only the facing through a bend. Keep the recorded centre unchanged.
function turned({ body }) {
  const point = (delta) => routePoint(body.route, Math.max(0, body.distance + delta) * UNITS, island.width);
  const a = point(-0.19),
    b = point(0.19);
  const dx = b.x - a.x,
    dy = b.y - a.y,
    length = Math.hypot(dx, dy);
  if (!length) return body;
  return { ...body, dx: dx / length, dy: dy / length };
}
export function relief(poses, ms, detail, mode) {
  const density = detail ? 4 : 2;
  const cells = new Map();
  const w = Object.create(camera);
  w.cols = w.rows = 16384;
  let u, v, owner;
  w.screen = (p) => {
    const [a, b] = camera.screen(p);
    return [u + density * (a - u0), v + density * (b - v0)];
  };
  w.put = (x, y, ch, fg, bg) => {
    const at = x + w.cols * y;
    const prev = cells.get(at);
    cells.set(at, { x, y, ch, fg, bg: bg ?? prev?.bg, owner });
  };
  // An eye or other identifying mark can occupy two rows and columns.
  // Each quadrant belongs to the sheet, with ordinary depth/occlusion.
  w.mark = (p, ch, fg, back) => {
    const [u, v] = w.screen(p);
    const i = Math.floor(u) - 1,
      j = Math.floor(v) - 1;
    for (let b = 0; b < 2; b++)
      for (let a = 0; a < 2; a++) {
        const x = i + a,
          y = j + b,
          k = x + y * w.cols;
        const bg = back ?? cells.get(k)?.bg;
        cells.set(k, { x, y, ch, fg, bg, owner, a, b });
      }
  };
  const bodies = poses.map(turned);
  const lamps = [];
  for (const layer of [shadow, mode === 'shell' ? shell : machine]) {
    for (const [idx, p] of poses.entries()) {
      const { i, j } = p;
      const body = bodies[idx];
      owner = layer === shadow ? 0 : body.id;
      u = i * density + Math.floor((p.u - Math.floor(p.u)) * density) + 0.5;
      v = j * density + Math.floor((p.v - Math.floor(p.v)) * density) + 0.5;
      layer(w, body, ms, detail);
      if (owner) lamps.push({ x: Math.floor(u), y: Math.floor(v) - density / 2, body });
    }
  }
  // A completely covered unit keeps one coloured running light at its
  // reserved centre. Only apply the fallback on a fully hidden body.
  const seen = new Set();
  for (const c of cells.values()) if (c.owner) seen.add(c.owner);
  for (const { x, y, body } of lamps) {
    if (seen.has(body.id)) continue;
    owner = body.id;
    w.put(x, y, 'o', cast[body.kind][0], cast[body.kind][1]);
  }
  return { density, cells };
}

// Use the island's original glyph rasteriser. Transparent strokes retain
// the road wherever there is no metal behind them.
const glyphs = new Map(),
  sheet = new Sheet(1, 1);
function glyph({ ch, fg, bg }) {
  const key = ch.charCodeAt(0) * 0x1000000 + fg;
  let papers = glyphs.get(key);
  if (!papers) glyphs.set(key, (papers = new Map()));
  const cached = papers.get(bg);
  if (cached) return cached;
  sheet.put(0, 0, ch, fg, bg ?? 0);
  const stamp = new Uint32Array(GW * GH);
  sheet.raster(stamp);
  const bytes = new Uint8Array(stamp.buffer);
  if (bg === undefined)
    for (let k = 0; k < stamp.length; k++) {
      if (!(bytes[k * 4] | bytes[k * 4 + 1] | bytes[k * 4 + 2])) stamp[k] = 0;
    }
  papers.set(bg, stamp);
  return stamp;
}

// Each patch covers a fixed, aligned set of cells on the common sheet.
// Batch the visible patches into a single upload rather than issuing one
// canvas draw for every character.
const side = 16,
  W = side * GW,
  H = side * GH;
const batches = new WeakMap();
function batch(ctx, count) {
  let b = batches.get(ctx);
  if (!b || b.capacity < count) {
    const capacity = 2 ** Math.ceil(Math.log2(count)),
      columns = Math.min(8, capacity);
    const canvas = document.createElement('canvas');
    canvas.width = columns * W;
    canvas.height = (capacity / columns) * H;
    const paint = canvas.getContext('2d'),
      image = paint.createImageData(canvas.width, canvas.height);
    b = { capacity, columns, paint, image, canvas, pixels: new Uint32Array(image.data.buffer) };
    batches.set(ctx, b);
  }
  // A handful of hit sparks can follow a large sheet of terrain. Only
  // clear and upload the rows actually used by this pass.
  b.rows = H * Math.ceil(count / b.columns);
  b.pixels.fill(0, 0, b.canvas.width * b.rows);
  return b;
}
export function printRelief(ctx, { density, cells }, left, top, scale) {
  const { a, d } = ctx.getTransform(),
    right = ctx.canvas.width / a,
    bottom = ctx.canvas.height / d;
  const step = scale / density;
  const patches = new Map();
  for (const c of cells.values()) {
    const x = Math.floor(c.x / side) * W,
      y = Math.floor(c.y / side) * H;
    if (
      left + (x + W) * step < 0 ||
      top + (y + H) * step < 0 ||
      left + x * step > right ||
      top + y * step > bottom
    )
      continue;
    const key = x + 65536 * y;
    if (!patches.has(key)) patches.set(key, { x, y, marks: [] });
    patches.get(key).marks.push(c);
  }
  if (!patches.size) return;
  const { canvas, paint, columns, image, pixels, rows } = batch(ctx, patches.size);
  let i = 0;
  for (const patch of patches.values()) {
    patch.u = (i % columns) * W;
    patch.v = Math.floor(i / columns) * H;
    i++;
    for (const c of patch.marks) {
      const data = glyph(c);
      let at = patch.u + c.x * GW - patch.x + (patch.v + c.y * GH - patch.y) * canvas.width;
      for (let y = 0; y < GH; y++, at += canvas.width) {
        for (let x = 0; x < GW; x++) {
          const index = c.a === undefined ? y * GW + x : ((y + c.b * GH) >> 1) * GW + ((x + c.a * GW) >> 1);
          if (data[index]) pixels[at + x] = data[index];
        }
      }
    }
  }
  paint.putImageData(image, 0, 0, 0, 0, canvas.width, rows);
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(step, step);
  ctx.imageSmoothingEnabled = false;
  for (const p of patches.values()) ctx.drawImage(canvas, p.u, p.v, W, H, p.x, p.y, W, H);
  ctx.restore();
}
