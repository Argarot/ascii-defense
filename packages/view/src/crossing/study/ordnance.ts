import type { Projectile, Shot } from '@ascii-defense/engine';
import { mix } from '../glyphs';
import { ring, type World, type Point } from '../projection';

const { min, max } = Math;
const white = 0xf2ffff;
const ice = 0x75eeff;

function bolt(w: World, start: Point, end: Point, phase: number, colour: number) {
  const dx = end[0] - start[0],
    dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  const n = max(3, Math.ceil(length * 3));
  let last = start;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const jitter = (i === n ? 0 : Math.sin(i * 9 + phase) * 0.14) / max(length, 0.1);
    const next: Point = [
      start[0] + t * dx - jitter * dy,
      start[1] + t * dy + jitter * dx,
      start[2] + t * (end[2] - start[2]),
    ];
    w.line(last, next, colour);
    last = next;
  }
}

/** A single pulse or beam can have many victims. The engine identifies
 * the originating hit, and the predecessor for each hop of a chain. */
export function discharge(w: World, shot: Shot, tip: Point, end: Point, age: number, still: boolean) {
  if (shot.kind === 'frost' && shot.radius !== undefined) {
    const radius = shot.radius * (still ? 1 : min(1, 0.22 + age * 0.24));
    const colour = mix(ice, 0x126087, min(1, age * 0.17));
    const wave = ring(tip[0], tip[1], 0.08, radius, 64);
    w.trace(wave, colour);
    for (let i = 0; i < wave.length; i += 8) w.token(wave[i], '*', colour);
    return;
  }
  if (age > 3) return;
  if (shot.kind === 'tesla') {
    bolt(w, tip, end, still ? 0 : age * 3 + shot.id, mix(white, 0x9b64ff, age / 3));
  }
  if (shot.kind === 'laser' && shot.endX !== undefined && shot.endY !== undefined) {
    const stop: Point = [shot.endX, shot.endY, 0.1];
    const colour = mix(0xcaffce, 0x12bc74, age / 3);
    w.line(tip, stop, colour);
    w.token(stop, '+', colour);
    w.token(tip, '*', white, 0x18bc88);
  }
}

/** One parabolic segment per flight. The engine supplies the current
 * destination, which only updates mid-flight for guided missiles. */
export function flight(w: World, shot: Projectile, start: Point, tick: number, still: boolean) {
  const age = max(0, tick - shot.tick);
  const { x, y, duration, radius } = shot;
  const missile = shot.kind === 'missile';
  const heat = missile ? 0xff7642 : 0xffbf51;
  if (age >= duration) {
    const elapsed = age - duration;
    const colour = mix(0xffe1a2, heat, min(1, elapsed / 4));
    if (radius > 0) {
      const r = radius * (still ? 1 : min(1, 0.24 + elapsed * 0.28));
      w.trace(ring(x, y, 0.06, r, 32), mix(colour, 0x995140, min(1, elapsed * 0.15)));
    }
    w.token([x, y, 0.08], elapsed < 3 ? '*' : '+', colour);
    return;
  }
  if (still) {
    w.token([x, y, 0.08], '+', heat);
    return;
  }
  const path = (t: number): Point => [
    start[0] + (x - start[0]) * t,
    start[1] + (y - start[1]) * t,
    start[2] * (1 - t) + 0.08 * t + (missile ? 2.4 : 5.6) * t * (1 - t),
  ];
  const t = age / duration;
  const head = path(t);
  const tail = path(max(0, t - 0.08));
  w.line(path(max(0, t - 0.19)), tail, missile ? 0xbf5236 : 0x9a805c, '.');
  w.line(tail, head, heat);
  w.token(head, missile ? '\u25c6' : 'O', white, missile ? 0xe74732 : 0xa05d2f);
}
