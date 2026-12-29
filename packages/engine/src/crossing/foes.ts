import { TICK_HZ } from '../sim/sim';
import { SHIELD_REGEN_DELAY, SHIELD_REGEN_TICKS } from '../sim/traits';
import { delta } from './precision';
import type { EnemyKind, Shot, Walker } from './types';
import { ENEMY } from './waves';

export interface Enemy {
  body: Walker;
  route: number[];
  progress: number;
  born: number;
  lastHit: number;
  deepUntil: number;
  chillUntil: number;
  boostUntil: number;
  bracedUntil: number;
}

const RUNWAY = 2 * TICK_HZ;
const BEAT = 4 * TICK_HZ;
const BOOST = 2 * TICK_HZ;
const PULSE_RADIUS = 2.5;
// One hundredth of a cell is five units, keeping both slow strengths exact.
export const UNITS = 500;

function sprinting(enemy: Enemy, tick: number): boolean {
  return enemy.body.kind === 'courser' && tick - enemy.lastHit >= RUNWAY;
}

/** Use the same movement for a tick or a shell's lookahead. Existing effects
 * may expire in flight. A future pulse or hit can still spoil the aim. */
export function predict(enemy: Enemy, tick: number, ticks: number): number {
  let progress = enemy.progress;
  const base = ENEMY[enemy.body.kind].speed;
  for (let at = tick; at < tick + ticks; at++) {
    const speed = (sprinting(enemy, at) ? 2 * base : base) + (at < enemy.boostUntil ? 4 : 0);
    progress += speed * (at < enemy.deepUntil ? 2 : at < enemy.chillUntil ? 3 : 5);
  }
  return progress;
}

export function routePoint(route: number[], progress: number, width: number) {
  const i = Math.min(route.length - 2, Math.floor(progress / UNITS));
  const a = route[i];
  const b = route[i + 1];
  const fraction = Math.min(1, (progress - i * UNITS) / UNITS);
  const dx = b % width - a % width;
  const dy = Math.floor(b / width) - Math.floor(a / width);
  return { x: a % width + 0.5 + dx * fraction, y: Math.floor(a / width) + 0.5 + dy * fraction, dx, dy };
}

// Opening follows the actual path, even where two roads meet. At exactly
// half a cell check both neighbours so back-to-back bends stay open.
function onBend(route: number[], progress: number): boolean {
  const first = Math.max(1, Math.ceil(progress / UNITS - 0.5));
  const last = Math.min(route.length - 2, Math.floor(progress / UNITS + 0.5));
  for (let i = first; i <= last; i++) {
    if (route[i] - route[i - 1] !== route[i + 1] - route[i]) return true;
  }
  return false;
}

export function spawn(kind: EnemyKind, id: number, route: number[], width: number, tick: number, progress = 0): Enemy {
  const { hp, shield } = ENEMY[kind];
  const body: Walker = {
    kind, id, hp, shield, maxHp: hp, maxShield: shield,
    ...routePoint(route, progress, width),
  };
  if (kind === 'hinge') body.open = onBend(route, progress);
  return { body, route, progress, born: tick, lastHit: tick, deepUntil: 0, chillUntil: 0, boostUntil: 0, bracedUntil: 0 };
}

function updatePose({ body, route, progress }: Enemy, width: number): void {
  Object.assign(body, routePoint(route, progress, width));
  if (body.kind === 'hinge') body.open = onBend(route, progress);
}

/** The victim owns the cooldown, so overlapping jets and Overclock cannot
 * hold even the slowest movable enemy under Deep Chill in place. */
export function pushBack(enemy: Enemy, tick: number, width: number): void {
  const { kind, hp } = enemy.body;
  if (hp <= 0 || kind === 'heavy' || kind === 'carrier' || tick < enemy.bracedUntil) return;
  enemy.progress = Math.max(0, enemy.progress - UNITS / 2);
  enemy.bracedUntil = tick + TICK_HZ;
  updatePose(enemy, width);
}

function beat(drummer: Enemy, allies: Enemy[], tick: number): void {
  const { body, born } = drummer;
  const phase = (tick - born) % BEAT;
  body.windup = Math.max(0, 1 - (BEAT - phase) / TICK_HZ);
  body.pulse = tick - born >= BEAT && phase < 6;
  if (phase !== 0 || tick === born) return;
  for (const ally of allies) {
    if (ally === drummer) continue;
    const dx = body.x - ally.body.x;
    const dy = body.y - ally.body.y;
    if (delta(dx * dx + dy * dy, PULSE_RADIUS ** 2) <= 0) {
      ally.boostUntil = tick + BOOST;
      ally.body.boosted = true;
    }
  }
}

/** Preserve spawn order for targeting ties. Resolve the pulse only after
 * everyone has moved, so its reach never depends on iteration order. */
export function advanceEnemies(enemies: Enemy[], tick: number, width: number): number {
  let damage = 0;
  let remaining = 0;
  for (const enemy of enemies) {
    const { body, route } = enemy;
    enemy.progress = predict(enemy, tick - 1, 1);
    if (enemy.progress >= (route.length - 1) * UNITS) {
      damage += ENEMY[body.kind].breach;
      continue;
    }
    updatePose(enemy, width);
    body.chilled = Math.max(enemy.chillUntil, enemy.deepUntil) > tick;
    body.boosted = enemy.boostUntil > tick;
    if (body.kind === 'courser') body.sprinting = sprinting(enemy, tick);
    enemies[remaining++] = enemy;
  }
  enemies.length = remaining;
  for (const enemy of enemies) {
    if (enemy.body.kind === 'drummer') beat(enemy, enemies, tick);
  }
  return damage;
}

export function impact(enemy: Enemy, tick: number, damage: number, shieldMultiplier: number): Shot['hit'] {
  const { body } = enemy;
  const before = body.shield;
  const absorbed = Math.min(before, damage * shieldMultiplier);
  body.shield = delta(before, absorbed);
  // The shield multiplier cannot amplify the remainder. Closed plates
  // blunt small hits but every weapon still deals at least a quarter.
  const hit = delta(damage, absorbed / shieldMultiplier);
  const armour = body.open ? 0 : ENEMY[body.kind].armour;
  body.hp = delta(body.hp, Math.max(hit / 4, hit - armour));
  enemy.lastHit = tick;
  if (body.kind === 'courser') body.sprinting = false;
  return body.hp <= 0 ? 'kill' : body.shield > 0 ? 'shield' : before > 0 ? 'break' : 'hit';
}

export function recover(enemies: Enemy[], tick: number): void {
  for (const { body, lastHit } of enemies) {
    if (body.shield < body.maxShield && tick - lastHit > SHIELD_REGEN_DELAY) {
      const next = body.shield + body.maxShield / SHIELD_REGEN_TICKS;
      body.shield = delta(next, body.maxShield) >= 0 ? body.maxShield : next;
    }
  }
}

/** Children inherit the same route and never appear beyond the kill site.
 * The caller inserts them after the volley that broke the Carrier. */
export function offspring(enemy: Enemy, width: number, tick: number, nextId: () => number): Enemy[] {
  if (enemy.body.kind !== 'carrier' || enemy.body.hp > 0) return [];
  return [0, UNITS / 2, UNITS].map(offset =>
    spawn('scout', nextId(), enemy.route, width, tick, Math.max(0, enemy.progress - offset)));
}
