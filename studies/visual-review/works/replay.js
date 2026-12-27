// Index the real battle once. Looking ahead is legal in a recorded study
// only. It lets the tracking mechanisms arrive on the actual firing tick.
import { TICK_HZ as HZ } from '@ascii-defense/engine';
import { stance } from '../../../packages/view/src/crossing/traffic';
import { island, loadout } from '../characters/reel';
import { sweep } from './models';
const { min, max, abs, sin, cos, atan2 } = Math;
export const terrain = { coastalScale: 0.73, pit: (p) => p.salt < 0.2 };
export { lerp, volley } from '../../../packages/view/src/crossing/arc/works/volley';
function target(frame, shot) {
  const b = frame.enemies.find((b) => b.id === shot.target);
  if (!b) return [shot.x, shot.y, 0.17];
  const [x, y] = stance(island, b);
  return [x, y, 0.17];
}
export function replay(kit, linked = false) {
  const { first, last, sample, duration } = loadout(kit, linked);
  const tracks = new Map(),
    events = [],
    flight = new Map();
  for (const gun of sample(first).guns) tracks.set(gun.cell, []);
  for (let tick = first - 50; tick < last + 1; tick++) {
    const frame = sample(tick);
    for (const gun of frame.guns) {
      const { cell, kind, angle, branch } = gun;
      const hits = frame.shots.filter((s) => s.tick === tick && s.cell === cell);
      const shell = kind === 'missile' || kind === 'mortar';
      const path = tracks.get(cell);
      function emit(shot, span) {
        const e = {
          kind,
          cell,
          branch,
          angle,
          axis: [cos(angle), sin(angle), 0],
          id: shot.id,
          tick,
          flight: span / HZ,
          hits: [],
          positions: [],
          radius: shot.radius ?? gun.range,
        };
        path.push(e);
        events.push(e);
        return e;
      }
      if (shell) {
        for (const q of frame.projectiles)
          if (q.cell === cell) {
            if (q.tick === tick) flight.set(q.id, emit(q, q.duration));
            const e = flight.get(q.id);
            if (!e || tick > q.tick + q.duration) continue;
            e.positions.push(kind === 'missile' ? target(frame, q) : [q.x, q.y, 0.04]);
            if (tick === q.tick + q.duration)
              for (const h of hits) e.hits.push({ to: target(frame, h), hit: h.hit });
          }
      } else if (hits.length) {
        const firstHit = hits.find((h) => h.radius || h.endX !== undefined) ?? hits[0];
        const e = emit(firstHit, 0);
        const hitPoints = new Map(hits.map((s) => [s.target, target(frame, s)]));
        for (const h of hits)
          e.hits.push({ to: hitPoints.get(h.target), start: hitPoints.get(h.from), hit: h.hit });
        e.positions.push(
          kind === 'laser' ? [firstHit.endX, firstHit.endY, 0.19] : hitPoints.get(firstHit.target),
        );
      }
    }
  }
  return { first, duration, events, tracks, sample, pose };
}

export function pose(reel, gun, tick, turn) {
  const path = reel.tracks.get(gun.cell);
  let a, b;
  for (const e of path) {
    if (e.tick > tick) {
      b = e;
      break;
    }
    a = e;
  }
  let angle = gun.angle;
  const age = a ? (tick - a.tick) / HZ : 1;
  if (turn && b && (gun.kind === 'gun' || gun.kind === 'missile')) {
    const delta = atan2(sin(b.angle - angle), cos(b.angle - angle));
    const window = min(b.tick - (a?.tick ?? 0), HZ * (0.13 + abs(delta) / (gun.kind === 'gun' ? 8 : 5)));
    const t = max(0, 1 - (b.tick - tick) / window);
    const quiet = max(0, min(1, (age - 0.45) * 2, ((b.tick - tick) / HZ - 0.38) * 2));
    angle += delta * t * t * (3 - 2 * t) + quiet * sweep(gun.kind, tick / HZ);
  }
  const span = gun.kind === 'gun' ? 0.19 : 0.36;
  return { angle, kick: max(0, 1 - age / span) ** 2 };
}
