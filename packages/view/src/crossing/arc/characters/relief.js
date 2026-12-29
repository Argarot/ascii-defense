/* global document */
import { World } from '../../projection';
import { atlas, GW, GH, Sheet } from '../../glyphs';
import { shell } from './shell';
import { cast } from './cast';
import { machine, shadow } from './machine';

// The projection is linear. Project the parts once relative to a snapped
// contact, keeping the traffic pass's tie breaks on the common sheet.
const camera = new World(1, 1);
const [u0, v0] = camera.screen([0, 0, 0.048]);
// Fit, detail and close views always use a 2×2 actor grid per terrain glyph.
export const actorDensity = (detail) => detail === 2 ? 6 : detail ? 4 : 2;
export function relief(poses, ms, detail, mode, shadows) {
  const density = actorDensity(detail);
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
  // Keep key eyes and status badges the same physical size on the
  // finer sheet. Each piece has ordinary depth and occlusion.
  w.mark = (p, ch, fg, back, span = 2) => {
    const [u, v] = w.screen(p);
    const i = Math.floor(u) - 1,
      j = Math.floor(v) - 1;
    for (let b = 0; b < span; b++)
      for (let a = 0; a < span; a++) {
        const x = i + a,
          y = j + b,
          k = x + y * w.cols;
        const bg = back ?? cells.get(k)?.bg;
        cells.set(k, { x, y, ch, fg, bg, owner, a, b, span });
      }
  };
  const bodies = poses.map((p) => p.body);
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
  for (const [k, c] of cells) {
    if (c.owner) seen.add(c.owner);
    else if (shadows) {
      shadows.push(c);
      cells.delete(k);
    }
  }
  for (const { x, y, body } of lamps) {
    if (seen.has(body.id)) continue;
    owner = body.id;
    const [rim, lamp] = cast[body.kind] ?? [0xfff5c2, 0xffb185];
    w.put(x, y, 'o', rim, lamp);
  }
  return { density, cells };
}

// Use the island's original glyph rasteriser. Transparent strokes retain
// the road wherever there is no metal behind them.
const glyphs = new Map(),
  sheet = new Sheet(1, 1),
  tile = new Uint32Array(GW * GH);
function glyph({ ch, fg, bg }) {
  const key = ch.charCodeAt(0) * 0x1000000 + fg;
  let papers = glyphs.get(key);
  if (!papers) glyphs.set(key, (papers = new Map()));
  const cached = papers.get(bg);
  if (cached) return cached;
  sheet.put(0, 0, ch, fg, bg ?? 0);
  // raster only writes changed letters. Reuse its backing tile even when
  // the next stamp switches between transparent and solid black paper.
  sheet.raster(tile);
  const stamp = tile.slice();
  if (bg === undefined) {
    const mask = atlas[ch.charCodeAt(0)];
    for (let k = 0; k < stamp.length; k++) if (!(mask & (1 << (stamp.length - k - 1)))) stamp[k] = 0;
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
const patchKey = (i, j) => i + 65536 * j;
const local = (x, y) => (x & (side - 1)) + (y & (side - 1)) * side;

// Each landscape glyph spans four actor glyphs at every detail level.
// Only a handful of patches intersect a landmark. Preload their depths
// once instead of looking up the landscape for every moving part.
export function landmarkMask() {
  const patches = new Map();
  function cover(i, j, z) {
    const x = i * 2, y = j * 2;
    const key = patchKey(Math.floor(x / side), Math.floor(y / side));
    let tile = patches.get(key);
    if (!tile) {
      tile = new Float64Array(side * side).fill(-Infinity);
      patches.set(key, tile);
    }
    const k = local(x, y);
    if (tile[k] > z) return false;
    tile[k] = tile[k + 1] = tile[k + side] = tile[k + side + 1] = z;
    return true;
  }
  return { patches, cover };
}

const batches = new WeakMap();
function batch(ctx, count) {
  let b = batches.get(ctx);
  if (!b || b.capacity < count) {
    const capacity = 2 ** Math.ceil(Math.log2(count)),
      // Keep large sheets within the texture height limit on tablets.
      columns = Math.min(capacity, Math.max(8, 2 ** Math.ceil(Math.log2(capacity) / 2)));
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
export function printRelief(ctx, { density, cells, landmark }, left, top, scale) {
  const { a, d } = ctx.getTransform(),
    right = ctx.canvas.width / a,
    bottom = ctx.canvas.height / d;
  const step = scale / density;
  const patches = new Map();
  for (const c of cells.values()) {
    const i = Math.floor(c.x / side), j = Math.floor(c.y / side);
    const x = i * W, y = j * H;
    if (
      left + (x + W) * step < 0 ||
      top + (y + H) * step < 0 ||
      left + x * step > right ||
      top + y * step > bottom
    )
      continue;
    const key = patchKey(i, j);
    let patch = patches.get(key);
    if (!patch) {
      patch = { x, y, marks: [], mask: landmark?.get(key) };
      patches.set(key, patch);
    }
    patch.marks.push(c);
  }
  if (!patches.size) return;
  const { canvas, paint, columns, image, pixels, rows } = batch(ctx, patches.size);
  // Reuse one small depth buffer across patches. Only solid surfaces
  // occlude. Thin outlines and effects may add ink over a visible face.
  const depth = landmark && new Float64Array(side * side);
  let i = 0;
  for (const patch of patches.values()) {
    patch.u = (i % columns) * W;
    patch.v = Math.floor(i / columns) * H;
    i++;
    if (patch.mask) depth.set(patch.mask);
    else depth?.fill(-Infinity);
    for (const c of patch.marks) {
      if (depth) {
        const z = c.depth ?? -Infinity;
        const k = local(c.x, c.y);
        if (z < depth[k]) continue;
        if (c.solid) depth[k] = z;
      }
      const data = glyph(c);
      let at = patch.u + c.x * GW - patch.x + (patch.v + c.y * GH - patch.y) * canvas.width;
      // Almost all machinery is opaque. Copy the four-bit face directly
      // and reserve the per-pixel path for open strokes and running lights.
      if (c.bg !== undefined && c.a === undefined) {
        for (let b = 0; b < data.length; b += GW, at += canvas.width) {
          pixels[at] = data[b];
          pixels[at + 1] = data[b + 1];
          pixels[at + 2] = data[b + 2];
          pixels[at + 3] = data[b + 3];
        }
        continue;
      }
      for (let y = 0; y < GH; y++, at += canvas.width) {
        for (let x = 0; x < GW; x++) {
          const index = c.a === undefined ? y * GW + x :
            Math.floor((y + c.b * GH) / c.span) * GW + Math.floor((x + c.a * GW) / c.span);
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
