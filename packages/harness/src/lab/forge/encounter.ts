import { createRng, WAVES, WAVE_TICKS, type EnemyKind, type Population } from '@ascii-defense/engine';
import { advanceEnemies, impact, offspring, predict, routePoint, spawn, UNITS, type Enemy } from '../../../../engine/src/crossing/foes';
import { options, type Trait } from './catalogue';

export function encounter(army: Population, seed: number, variants = true) {
  const stream = createRng(seed).stream('waves');
  const arrivals = WAVES[army].flatMap(({ arrivals }, wave) => {
    // Vary one pack at a time, never the number or timing of enemies.
    const groups = new Map<string, Trait>();
    return arrivals.map(({ at, lane, groupAt, kind }) => {
      const key = kind + ':' + groupAt + ':' + lane;
      if (!groups.has(key)) groups.set(key, variants && wave ? stream.pick(options(kind)) : kind);
      return { at: at + wave * WAVE_TICKS, wave, kind, lane, trait: groups.get(key)! };
    });
  });
  return { army, seed, arrivals };
}
export type Encounter = ReturnType<typeof encounter>;

export interface Unit extends Enemy {
  trait: Trait;
  scale: number;
  turn: boolean;
  spent: boolean;
  hooked: boolean;
  lastDirect: number;
  exposed: number;
  marked: number;
  hot: number;
  veiled: number;
  pinned: number;
}

function dress(e: Enemy, trait: Trait, scale: number): Unit {
  const b = e.body;
  b.hp = b.maxHp *= scale;
  b.shield = b.maxShield *= scale;
  if (trait === 'ferry') b.shield = b.maxShield = 12 * scale;
  return Object.assign(e, {
    trait, scale, turn: false, spent: false, hooked: false, lastDirect: -1, exposed: 0,
    marked: 0, hot: 0, veiled: 0, pinned: 0,
  });
}

export function recruit(kind: EnemyKind, trait: Trait, id: number, route: number[], width: number, tick: number, scale: number) {
  return dress(spawn(kind, id, route, width, tick), trait, scale);
}

export function distance(a: Unit, b: Unit) {
  return (a.body.x - b.body.x) ** 2 + (a.body.y - b.body.y) ** 2;
}

export function plate(e: Unit, tick: number) {
  return tick >= e.exposed && (e.body.kind === 'heavy' || (e.body.kind === 'hinge' && !e.body.open));
}

export function neighbours(e: Unit, units: Unit[], radius = 1.5) {
  let count = 0;
  for (const a of units) if (a !== e && a.body.hp > 0 && distance(a, e) <= radius * radius) count++;
  return count;
}

function burst(e: Unit, units: Unit[], tick: number) {
  for (const a of units) if (a !== e && distance(e, a) <= 4) a.boostUntil = Math.max(a.boostUntil, tick + 30);
}

// All damage passes here, including secondary effects. Only a primary shot
// can consume a mark, open a recipe or receive a direct-hit penalty.
export function strike(e: Unit, units: Unit[], tick: number, force: number, source = -1, shield = 1, bore = false) {
  const b = e.body;
  if (b.hp <= 0) return;
  const direct = source >= 0;
  if (direct) {
    if (tick < e.marked) { force += 12; e.marked = 0; }
    e.lastDirect = source;
    if (e.trait === 'riveted' && force > 26) force = 26 + (force - 26) / 2;
    if (e.trait === 'bunker' && !neighbours(e, units)) force /= 2;
  } else if (e.trait === 'mirror' && b.shield > 0) force /= 2;
  const open = b.open, shieldBefore = b.shield;
  if (tick < e.exposed || bore) b.open = true;
  impact(e, tick, force, shield);
  b.open = open;
  if (direct && e.turn && e.trait === 'shutter') { b.open = false; e.spent = true; }
  if (e.trait === 'capacitor' && shieldBefore && b.shield === 0) burst(e, units, tick);
  if (b.hp <= 0 && e.trait === 'drone' && !e.spent) { b.hp = 1; e.spent = true; }
  if (b.hp <= 0 && e.trait === 'dart') burst(e, units, tick);
}

export function move(units: Unit[], tick: number, width: number) {
  for (const e of units) {
    if (tick < e.pinned) {
      // Cancel this tick's native movement without dropping pulses or pose updates.
      e.progress -= predict(e, tick - 1, 1) - e.progress;
    } else if (e.trait === 'skater') e.progress = Math.max(0, e.progress + (e.turn ? -16 : 12));
  }
  const lost = advanceEnemies(units, tick, width);
  for (const e of units) {
    const { trait, body: b, route, progress } = e;
    const i = Math.round(progress / UNITS);
    const turn = i > 0 && i < route.length - 1 && route[i] * 2 !== route[i + 1] + route[i - 1];
    const entering = turn && !e.turn;
    const age = tick - e.born;
    switch (trait) {
      case 'pack': if (age % 10 === 0 && neighbours(e, units) >= 2) e.boostUntil = tick + 11; break;
      case 'coil': if (entering) b.shield = Math.min(b.maxShield, b.shield + 10); break;
      case 'aegis': {
        if (e.spent || b.shield <= 0) break;
        const ally = units.find(a => a !== e && !a.body.shield && distance(e, a) <= 4);
        if (ally) {
          const give = Math.min(b.shield, b.maxShield / 2);
          b.shield -= give;
          ally.body.shield += give;
          e.spent = true;
        }
        break;
      }
      case 'ram':
        if (!e.spent && progress >= (route.length - 1) * UNITS / 2) {
          if (b.hp > b.maxHp / 2) e.boostUntil = tick + 400;
          e.spent = true;
        }
        break;
      case 'boiler': if (b.hp <= b.maxHp / 3) e.boostUntil = tick + 2; break;
      case 'hurdler': if (age % 20 === 0) e.deepUntil = e.chillUntil = 0; break;
      case 'pacer':
        if (age % 10 === 0 && b.sprinting) {
          let follow: Unit | undefined;
          for (const a of units) if (a.route === route && a.progress < progress &&
            (!follow || a.progress > follow.progress)) follow = a;
          if (follow) follow.boostUntil = tick + 20;
        }
        break;
      case 'glider': if (!e.spent && b.hp < b.maxHp / 2) { e.boostUntil = tick + 36; e.spent = true; } break;
      case 'runner': if (e.turn && !turn) e.boostUntil = tick + 12; break;
      case 'louvre': b.open = !b.open; break;
      case 'chicane': if (turn) e.boostUntil = tick + 2; break;
      case 'welder': if (entering) b.hp = Math.min(b.maxHp, b.hp + 6); break;
      case 'shutter': if (!turn) e.spent = false; else if (e.spent) b.open = false; break;
      case 'outrider': if (age % 80 === 0) e.boostUntil = tick + 28; break;
      case 'surgeon': case 'cantor': case 'decoy':
        if (age % 80 === 0) {
          for (const ally of units) {
            if (ally === e || distance(ally, e) > 6.25) continue;
            const a = ally.body;
            if (trait === 'surgeon') a.hp = Math.min(a.maxHp, a.hp + 12);
            if (trait === 'cantor') a.shield = Math.max(10, a.shield);
            if (trait === 'decoy') { ally.veiled = tick + 40; break; }
          }
        }
        break;
    }
    e.turn = turn;
  }
  return lost;
}

export function children(e: Unit, tick: number, width: number, next: () => number) {
  return offspring(e, width, tick, next).map(child => {
    const a = dress(child, e.trait === 'nest' ? 'drone' : 'scout', e.scale);
    if (e.trait === 'flare') a.boostUntil = tick + 40;
    if (e.trait === 'ferry') a.body.shield = 8;
    if (e.trait === 'capsule') {
      a.progress = Math.min((e.route.length - 1) * UNITS - 1, a.progress + UNITS * 2);
      Object.assign(a.body, routePoint(e.route, a.progress, width));
    }
    return a;
  });
}
