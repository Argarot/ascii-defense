import { island, record } from '../battle-reel';
import { UNITS, routePoint } from '../../../packages/engine/src/crossing/foes';
export { island };
const trains = [
  ['hinge', 'scout', 'guard', 'drummer', 'heavy', 'scout', 'carrier', 'courser', 'guard', 'scout'],
  ['heavy', 'guard', 'carrier', 'courser', 'hinge', 'guard', 'drummer', 'scout', 'courser', 'scout'],
];
const arrivals = [];
for (const [lane, train] of trains.entries()) {
  let at = lane ? 5 : 0;
  for (let n = 0; n < 48; n++) {
    const kind = train[n % train.length];
    arrivals.push({ at, lane, kind });
    at += kind === 'hinge' ? 37 : kind === 'heavy' ? 12 : kind === 'scout' ? 6 : 10;
  }
}

export function atDistance(body, delta) {
  const d = Math.max(0, Math.min(body.route.length - 1, body.distance + delta));
  return { ...body, ...routePoint(body.route, d * UNITS, island.width) };
}

export const { first, last, sample, duration } = record(arrivals);
