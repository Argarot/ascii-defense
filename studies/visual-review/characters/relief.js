import { UNITS, routePoint } from '../../../packages/engine/src/crossing/foes';
import { island } from './reel';
import { relief as paint } from '../../../packages/view/src/crossing/arc/characters/relief';
export { printRelief } from '../../../packages/view/src/crossing/arc/characters/relief';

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
  return paint(poses.map((p) => ({ ...p, body: turned(p) })), ms, detail, mode);
}
