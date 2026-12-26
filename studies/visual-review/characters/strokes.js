/* global document */
import { GW, GH, atlas } from '../../../packages/view/src/crossing/glyphs';
import { hex } from './cast';
import { drawInk } from './ink';

// Supersample a glyph, never the sprite. The board and enlarged key use
// the same transparent marks and the same 4:5 character cells.
const unit = 5,
  w = GW * unit,
  h = GH * unit,
  pad = 6;
const cache = new Map();
function stamp(ch, fg, bitmap, detail) {
  const key = ch + fg + bitmap + detail;
  if (cache.has(key)) return cache.get(key);
  const pair = [true, false].map((edge) => {
    const canvas = document.createElement('canvas');
    canvas.width = w + 2 * pad;
    canvas.height = h + 2 * pad;
    const ctx = canvas.getContext('2d');
    ctx.translate(pad, pad);
    ctx.fillStyle = ctx.strokeStyle = edge ? '#061125' : hex(fg);
    ctx.lineJoin = 'round';
    if (bitmap) {
      const mask = atlas[ch.charCodeAt(0)];
      const spread = edge ? 3 : 0;
      for (let i = 0; i < GW * GH; i++)
        if (mask & (1 << (GW * GH - i - 1))) {
          ctx.fillRect(
            (i % GW) * unit - spread,
            Math.floor(i / GW) * unit - spread,
            unit + 2 * spread,
            unit + 2 * spread,
          );
        }
    } else {
      ctx.font = 'bold 26px "DejaVu Sans Mono", Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.translate(w / 2, h - 4);
      ctx.scale(w / ctx.measureText(ch).width, 1);
      ctx.lineWidth = edge ? (detail ? 11.5 : 9.5) : 'oO'.includes(ch) ? 1.45 : detail ? 4.8 : 3;
      ctx.strokeText(ch, 0, 0);
      ctx.fillText(ch, 0, 0);
    }
    return canvas;
  });
  cache.set(key, pair);
  return pair;
}

// Resolve overlapping poses as one sheet before printing. Reserve each
// centre so an adjacent wing cannot wipe out the owner of a cell.
export function layout(actors, mode, detail = false) {
  const layers = actors.map(() => []);
  const sheet = new Map();
  for (const [index, { i, j, body }] of actors.entries()) {
    drawInk(
      body,
      mode,
      (dx, dy, ch, ink) => {
        const x = (detail ? 2 * i : i) + dx,
          y = (detail ? 2 * j : j) + dy;
        const at = x + 8192 * y;
        if (sheet.get(at)?.centre && (dx || dy)) return;
        sheet.set(at, { x, y, ch, ink, index, centre: !dx && !dy });
      },
      detail,
    );
  }
  for (const cell of sheet.values()) layers[cell.index].push(cell);
  return layers;
}

export function print(ctx, layers, left, top, scale, bitmap, detail) {
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale / unit, scale / unit);
  ctx.imageSmoothingEnabled = true;
  for (const actor of layers) {
    for (const pass of [0, 1]) {
      for (const { x, y, ch, ink } of actor) {
        ctx.drawImage(stamp(ch, ink, bitmap, detail)[pass], x * w - pad, y * h - pad);
      }
    }
  }
  ctx.restore();
}
