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
export function relief(poses, ms, detail, mode, shadows, density = actorDensity(detail)) {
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
function glyph(code, fg, bg) {
  const key = code * 0x1000000 + fg;
  let papers = glyphs.get(key);
  if (!papers) glyphs.set(key, (papers = new Map()));
  const cached = papers.get(bg);
  if (cached) return cached;
  sheet.put(0, 0, String.fromCharCode(code), fg, bg ?? 0);
  // raster only writes changed letters. Reuse its backing tile even when
  // the next stamp switches between transparent and solid black paper.
  sheet.raster(tile);
  const stamp = tile.slice();
  if (bg === undefined) {
    const mask = atlas[code];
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
  // Most close-up glyphs belong to packed weapons. Route their indices
  // to each patch in draw order, keeping the pose immutable and avoiding
  // a temporary JS object per stroke. Effects and actors remain sparse.
  const stamps = [];
  function patchAt(u, v) {
    const i = Math.floor(u / side), j = Math.floor(v / side);
    const x = i * W, y = j * H;
    if (
      left + (x + W) * step < 0 ||
      top + (y + H) * step < 0 ||
      left + x * step > right ||
      top + y * step > bottom
    )
      return;
    const key = patchKey(i, j);
    let patch = patches.get(key);
    if (!patch) {
      patch = { x, y, marks: [], mask: landmark?.get(key) };
      patches.set(key, patch);
    }
    return patch;
  }
  for (const c of cells.values()) {
    if (!c.stencil) {
      patchAt(c.x, c.y)?.marks.push(c);
      continue;
    }
    const { ink, length } = c.stencil;
    // The atlas cannot contain 65,536 strokes in a single tower pose.
    if (length > 65536) throw Error('Oversized glyph stencil');
    const start = stamps.length * 65536;
    stamps.push(c);
    for (let n = 0; n < length; n++) {
      const pos = ink[n * 4];
      const x = c.x + (pos >> 16), y = c.y + ((pos << 16) >> 16);
      patchAt(x, y)?.marks.push(start + n);
    }
  }
  if (!patches.size) return;
  const { canvas, paint, columns, image, pixels, rows } = batch(ctx, patches.size);
  // Cache DOM dimensions before entering the per-glyph and per-pixel loops.
  const stride = canvas.width;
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
      let x, y, data, opaque;
      if (typeof c === 'number') {
        const item = stamps[c >>> 16], n = c & 65535;
        const { ink, z } = item.stencil;
        const at = n * 4, pos = ink[at];
        x = item.x + (pos >> 16);
        y = item.y + ((pos << 16) >> 16);
        const paper = ink[at + 3];
        if (depth) {
          const level = item.depth + z[n];
          const k = local(x, y);
          if (level < depth[k]) continue;
          if (paper) depth[k] = level;
        }
        data = glyph(ink[at + 1], ink[at + 2], paper ? paper - 1 : undefined);
        opaque = !!paper;
      } else {
        x = c.x;
        y = c.y;
        if (depth) {
          const level = c.depth ?? -Infinity;
          const k = local(x, y);
          if (level < depth[k]) continue;
          if (c.solid) depth[k] = level;
        }
        data = glyph(c.ch.charCodeAt(0), c.fg, c.bg);
        opaque = c.bg !== undefined && c.a === undefined;
      }
      let at = patch.u + x * GW - patch.x + (patch.v + y * GH - patch.y) * stride;
      // Almost all machinery is opaque. Copy the four-bit face directly
      // and reserve the per-pixel path for open strokes and running lights.
      if (opaque) {
        for (let b = 0; b < data.length; b += GW, at += stride) {
          pixels[at] = data[b];
          pixels[at + 1] = data[b + 1];
          pixels[at + 2] = data[b + 2];
          pixels[at + 3] = data[b + 3];
        }
        continue;
      }
      if (typeof c === 'number' || c.a === undefined) {
        for (let k = 0; k < data.length; k += GW, at += stride) {
          if (data[k]) pixels[at] = data[k];
          if (data[k + 1]) pixels[at + 1] = data[k + 1];
          if (data[k + 2]) pixels[at + 2] = data[k + 2];
          if (data[k + 3]) pixels[at + 3] = data[k + 3];
        }
      } else {
        for (let y = 0; y < GH; y++, at += stride) {
          const start = Math.floor((y + c.b * GH) / c.span) * GW;
          for (let x = 0; x < GW; x++) {
            const pixel = data[start + Math.floor((x + c.a * GW) / c.span)];
            if (pixel) pixels[at + x] = pixel;
          }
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
