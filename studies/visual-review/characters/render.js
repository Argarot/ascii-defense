/* global document */
import { CrossingView } from '@ascii-defense/view';
import { GW, GH, mix } from '../../../packages/view/src/crossing/glyphs';
import { poses } from '../../../packages/view/src/crossing/traffic';
import { cast, pose } from './cast';
import { island } from './reel';

// The same fixed glyph addresses as the battlefield. Use the available
// display resolution to typeset each character. Space is transparent, and
// dark edging traces the stroke rather than filling a character rectangle.
const stamps = new Map();
function stamp(ch, ink) {
  const id = ch + ink;
  if (stamps.has(id)) return stamps.get(id);
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 36;
  const g = c.getContext('2d');
  g.font = 'bold 21px "DejaVu Sans Mono",Menlo,monospace';
  g.lineJoin = 'round';
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
  const { width } = g.measureText(ch);
  g.translate(16, 25);
  g.scale(15.7 / width, 1);
  g.lineWidth = 9;
  g.strokeStyle = '#020510';
  g.strokeText(ch, 0, 0);
  const bright = document.createElement('canvas');
  bright.width = c.width;
  bright.height = c.height;
  const face = bright.getContext('2d');
  face.setTransform(g.getTransform());
  face.font = g.font;
  face.lineJoin = 'round';
  face.textAlign = 'center';
  face.fillStyle = face.strokeStyle = ink;
  face.lineWidth = ch === 'o' || ch === 'O' ? 1.8 : 3.05;
  face.strokeText(ch, 0, 0);
  face.fillText(ch, 0, 0);
  const pair = [c, bright];
  stamps.set(id, pair);
  return pair;
}

// Resolve overlapping glyphs on one sheet. Preserve an eye or a shield
// boss when a passing creature would otherwise obscure it with a foot.
function letters(active, white) {
  const sheet = new Map();
  for (const { body, i, j } of active.sort((a, b) => a.v - b.v)) {
    const ink = white ? '#fffaf0' : cast[body.kind][0];
    const rows = pose(body);
    const put = (x, y, ch, priority) => {
      const key = x + y * 8192;
      if ((sheet.get(key)?.priority ?? -1) > priority) return;
      sheet.set(key, { x, y, ch, ink, priority, id: body.id });
    };
    for (const [k, row] of rows.entries()) {
      for (let n = 0; n < row.length; n++) {
        const ch = row[n];
        if (ch === ' ') continue;
        const priority = ch === 'o' || ch === 'O' ? 3 : k === rows.length - 1 ? 0 : 1;
        put(i + n - Math.floor(row.length / 2), j + k - rows.length + 2, ch, priority);
      }
    }
  }
  // Use the surviving letters, keeping each creature's dark keyline
  // immediately behind its ink to break tangles in a white crowd.
  const layers = new Map(active.map(({ body }) => [body.id, []]));
  for (const mark of sheet.values()) layers.get(mark.id).push(mark);
  return layers.values();
}

export function stage(canvas) {
  const view = new CrossingView(canvas, island);
  const world = view.land.world;
  // Hold the same geometry and fire. Dusk changes the cached landscape only.
  const day = world.terrain,
    night = day.slice();
  for (let k = 0; k < day.length; k += 3) {
    const road = view.land.sites[world.ground[k / 3]]?.road;
    night[k + 1] = mix(day[k + 1], 0x0b1224, road ? 0.78 : 0.44);
    night[k + 2] = mix(day[k + 2], road ? 0x0a1124 : 0x060d1b, road ? 0.86 : 0.53);
  }
  let active;
  const fire = view.traffic.draw.bind(view.traffic);
  view.traffic.draw = (w, map, bodies, shots, tips, ms, tick, ...rest) => {
    active = [...poses(w, map, bodies).values()];
    if (tick < view.traffic.lastTick) {
      view.traffic.ends.clear();
      view.traffic.launches.clear();
    }
    view.traffic.lastTick = tick;
    for (const { body, p } of active) view.traffic.ends.set(body.id, p);
    fire(w, map, [], shots, tips, ms, tick, ...rest);
  };
  return {
    fit(width, height) {
      view.resize(width, height);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    },
    draw(frame, ms, white, dusk) {
      world.terrain = dusk ? night : day;
      view.dirty = true;
      view.render(frame, ms, -1, -1, 0);
      const ctx = view.ctx;
      const figures = letters(active, white);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.translate(view.left, view.top);
      ctx.scale((view.scale * GW) / 16, (view.scale * GH) / 20);
      for (const figure of figures)
        for (const layer of [0, 1])
          for (const { x, y, ch, ink } of figure) {
            ctx.drawImage(stamp(ch, ink)[layer], x * 16 - 8, y * 20 - 8);
          }
      ctx.restore();
    },
  };
}
