import { point } from '../field/islands.mjs';
import { resistMotion, visible } from './defences.mjs';
import { count, distance2 } from './feedback.mjs';

export { event, count, gearCount, distance2 } from './feedback.mjs';

// Estimate arrivals at current speed. Cross-multiply the travel times so
// stationary targets sort behind moving ones without dividing by zero.
export function compareArrival(a,b) {
  return a.remaining*b.velocity - b.remaining*a.velocity || a.remaining-b.remaining;
}

export function canTarget(b, t, e) {
  if (e.hp <= 0) return false;
  const d = distance2(t,e);
  return d <= t.spec.range**2 && d >= t.spec.minRange**2
    && (t.parts.includes('optic') || visible(b,t,e));
}

export function recordOptic(b, t, e) {
  if (t.parts.includes('optic') &&
      (!visible(b,t,e) || distance2(t,e) > t.unscopedRange**2)) count(b,'optic');
}

export function schedule(b, delay, shell) {
  if (!Number.isInteger(delay) || delay < 1) throw new Error('Expected a future impact tick');
  const arrival = b.tick + delay;
  if (!b.impacts.has(arrival)) b.impacts.set(arrival, []);
  b.impacts.get(arrival).push(shell);
}

// Keep progress, targeting and the drawn position together even after a pull
// across a bend. Subsequent shots this tick see the new position.
export function position(b, e) {
  e.remaining = b.map.roads[e.lane].length - 1 - e.p;
  const p = point(b.map,e.lane,e.p);
  e.x = p.x;
  e.y = p.y;
}

// Every source shares the same budget. Stacking harpoons, shockwaves and
// slowing patches can delay a convoy, never hold it at spawn forever.
export const maxPush = 6;
export const minSpeed = 0.4;

export function push(b, e, tiles) {
  const amount = Math.min(tiles,e.pushBudget,e.p);
  if (e.hp <= 0 || e.air || amount <= 0 || resistMotion(b,e)) return 0;
  e.p -= amount;
  e.pushBudget -= amount;
  position(b,e);
  return amount;
}

export function slow(b, e, factor, ticks) {
  if (e.hp <= 0 || e.air || factor >= 1 || ticks <= 0 || resistMotion(b,e)) return false;
  // Movement already happened this tick. Apply the slow on the next N steps.
  e.slowFactor = Math.max(minSpeed,Math.min(e.slowFactor,factor));
  e.slowUntil = Math.max(e.slowUntil,b.tick + ticks);
  return true;
}
