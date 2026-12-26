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
  const key = ch + '-' + fg + '-' + bg;
  if (glyphs.has(key)) return glyphs.get(key);
  const stamp = document.createElement('canvas');
  stamp.width = GW;
  stamp.height = GH;
  const ctx = stamp.getContext('2d'),
    img = ctx.createImageData(GW, GH);
  sheet.put(0, 0, ch, fg, bg ?? 0);
  sheet.raster(new Uint32Array(img.data.buffer));
  if (bg === undefined)
    for (let k = 0; k < img.data.length; k += 4) {
      if (!(img.data[k] | img.data[k + 1] | img.data[k + 2])) img.data[k + 3] = 0;
    }
  ctx.putImageData(img, 0, 0);
  glyphs.set(key, stamp);
  return stamp;
}
export function printRelief(ctx, { density, cells }, left, top, scale) {
  const { a, d } = ctx.getTransform();
  const right = ctx.canvas.width / a,
    bottom = ctx.canvas.height / d;
  const step = scale / density;
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale / density, scale / density);
  ctx.imageSmoothingEnabled = false;
  for (const c of cells.values()) {
    const x = c.x * GW,
      y = c.y * GH;
    if (
      left + (x + GW) * step < 0 ||
      top + (y + GH) * step < 0 ||
      left + x * step > right ||
      top + y * step > bottom
    )
      continue;
    if (c.a === undefined) ctx.drawImage(glyph(c), x, y);
    else ctx.drawImage(glyph(c), (c.a * GW) / 2, (c.b * GH) / 2, GW / 2, GH / 2, x, y, GW, GH);
  }
  ctx.restore();
}
