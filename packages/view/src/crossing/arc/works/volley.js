import { TICK_HZ as HZ } from '@ascii-defense/engine';
import { model } from './models';
const { min, max } = Math;
export const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);

export function volley(e, land, style, tick) {
  const s = land.sites[e.cell];
  const age = (tick - e.tick) / HZ;
  // Cache the exact start separately from the moving gun and its recoil.
  if (e.style !== style) {
    const { tip, height } = model(e.kind, e.branch, style, e.angle, 1, e.tick / HZ, 2);
    e.style = style;
    e.offset = [tip[0], tip[1], tip[2] + height];
  }
  const from = [s.x + e.offset[0], s.y + e.offset[1], s.z + e.offset[2]];
  const n = min(e.positions.length - 1, max(0, age * HZ)),
    i = Math.floor(n);
  const end =
    e.kind === 'frost' ? [s.x, s.y, s.z] : lerp(e.positions[i], e.positions[i + 1] ?? e.positions[i], n - i);
  // All lenses lie along the bore axis. Never slope the beam down to
  // a road-height endpoint. Contact sparks remain on the actual targets.
  if (e.kind === 'laser') end[2] = from[2];
  return { ...e, age, from, end, hits: e.hits.map((h) => ({ ...h, start: h.start ?? from })) };
}
