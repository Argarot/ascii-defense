import { ENEMY, TOWERS, type Branch, type TowerKind } from '@ascii-defense/engine';
import { predict, recover, UNITS } from '../../../../engine/src/crossing/foes';
import { Battery } from '../forge/battery';
import { families, type Weapon } from '../forge/catalogue';
import { move, recruit } from '../forge/encounter';
import { cases, loads, Workshop, type Casing, type Filling } from '../forge/parts';

export interface Host { family: Weapon; branch?: Branch }
export const hosts: Host[] = [
  ...families.map(family => ({ family })),
  ...(Object.keys(TOWERS) as TowerKind[]).flatMap(family =>
    TOWERS[family].branches.map(({ id: branch }) => ({ family, branch }))),
];

// Hand-checked bounds on the actual impact, not a check against the
// preview. Splash, arcs, upstream sweeps and motion can exceed the preview.
export function exclusion({ family, branch }: Host, casing: Casing) {
  if (casing === 'near') {
    if (branch === 'siege') return '3 - 0.8 > 2';
    if (family === 'gavel') return '3.5 - 1 > 2';
    if (family === 'watch') return '3 > 2';
  }
  if (casing === 'far') {
    if (family === 'hook') return '2.5 < 3';
    if (family === 'press') return '1 + 0.5 < 3';
    if (family === 'mine') return '2 + 0.6 < 3';
  }
  if (family === 'toll' && casing === 'grip') return 'one hit per victim';
}

const width = 48, start = 80;
const site = { x: 9.5, y: 11.5, cell: 11 * width + 9, facing: 0, score: 0 } as const;
export interface Scene {
  column: number;
  path?: 'in' | 'out';
  offset?: number;
  gaps?: readonly number[];
  kind?: 'heavy' | 'guard' | 'courser' | 'scout';
  short?: boolean;
  prepared?: boolean;
  rushing?: boolean;
  frostInFlight?: boolean;
}

// A straight crossing, or a right angle with its corner due east of the
// pad. The approach can run either way. Distances are along the route.
function formation(scene: Scene) {
  const { column, path, offset = 0, gaps = [], kind = 'heavy' } = scene;
  const centre = site.cell + column;
  const road = Array.from({ length: 23 }, (_, i) =>
    centre + (i - 11) * (path && i > 11 ? 1 : width));
  if (path === 'in') road.reverse();
  if (scene.short) road.length = 17;
  const units = [0, ...gaps].map((gap, i) => {
    const e = recruit(kind, kind, i + 1, road, width, 0, 1);
    // Stage a prior helper hit for Handoff, Double and Ice. Grip has to
    // come from the tested weapon hitting this same enemy twice itself.
    if (scene.prepared) {
      e.body.hp /= 3;
      e.lastHit = start - 1;
      e.lastDirect = site.cell - 1;
      e.deepUntil = start + 19;
    }
    if (scene.rushing) e.boostUntil = start + 20;
    e.progress = Math.round((11 + offset - gap) * UNITS) - predict(e, start - 1, 1);
    return e;
  });
  move(units, start, width);
  return units;
}

// Stop launching after one volley, or two for Grip. Carry the same units
// through every delayed effect, including the last Sap check at +38.
export function probe(host: Host, scene: Scene, casing: Casing, filling?: Filling,
  volleys = casing === 'grip' ? 2 : 1) {
  // Allow Mine to bank an extra shot before its first contact.
  const gun = new Battery(host.family, site, host.family === 'mine' ? start - 40 : start);
  if (host.branch) gun.specialise(host.branch, start);
  if (filling) gun.recipe = { casing, filling };
  const prior = casing === 'triad' ? 2 : 0;
  gun.salvo = prior;
  const limit = prior + volleys;
  const units = formation(scene), targets = units.slice();
  const shop = new Workshop(units, {});
  if (scene.frostInFlight) {
    // The shell is in the air longer than the Double window. Strike
    // during flight. Predicting the second Siege shell then sees the chill.
    const frost = new Battery('frost', { ...site, x: site.x + 2, cell: site.cell + 2 }, start);
    frost.specialise('deep', start);
    shop.defer(start + 12, at => frost.fire(shop, at, width));
  }
  let impact = -1;
  let stop = start + (volleys > 1 ? 90 : 14);
  for (let tick = start; tick <= stop; tick++) {
    if (tick > start && move(units, tick, width)) throw Error('Probe crossed the Core');
    shop.land(tick);
    const before = gun.salvo;
    if (before < limit && !shop.activations) gun.fire(shop, tick, width);
    if (tick === start && gun.salvo === before) break;
    if (shop.activations && impact < 0) {
      // A pellet or burst can open Grip in the very first volley.
      impact = tick;
      stop = tick + 38;
    }
    if (before < limit && gun.salvo === limit) {
      const transit = host.family === 'missile' ? 9 : host.family === 'mortar' ? 14 : 0;
      stop = tick + transit + 38;
    }
    for (let i = units.length - 1; i >= 0; i--) if (units[i].body.hp <= 0) units.splice(i, 1);
    recover(units, tick);
    if (!units.length) break;
  }
  const remaining = targets.reduce((n, e) => n + Math.max(0, e.body.hp) + e.body.shield, 0);
  if (!Number.isFinite(remaining) || shop.activations > 1) throw Error('Invalid probe');
  return { impact, remaining, targets, volleys: gun.salvo - prior,
    activations: shop.activations, cascades: shop.cascades };
}

function* scenes({ family }: Host, casing: Casing): Generator<Scene> {
  const transit = family === 'mortar' ? 14 : family === 'missile' ? 9 : 0;
  const prepared = ['handoff', 'ice', 'double', 'final'].includes(casing);
  const kind = casing === 'static' || casing === 'glass' ? 'guard' : 'heavy';
  const rushing = casing === 'chase', short = casing === 'reserve';
  const speed = (ENEMY[kind].speed + (rushing ? 4 : 0)) * (prepared ? 2 : 5);
  const shift = transit * speed / UNITS;
  if (family === 'missile' && casing === 'near') {
    yield { column: 1, path: 'in', offset: -2.75, kind: 'courser', rushing: true };
  }
  if (family === 'crawler' && casing === 'far') {
    yield { column: 1, path: 'in', gaps: [2.5] };
  }
  if (family === 'crawler' && casing === 'grip') {
    yield { column: 1, path: 'in', gaps: [2.4] };
  }
  if (family === 'mortar' && (casing === 'double' || casing === 'grip')) {
    yield { column: 3, offset: -1.5, frostInFlight: true };
  }
  for (const column of [3, 2, 1, 4, 5]) {
    const scene = { column, prepared, kind, rushing, short } as const;
    const gaps = casing === 'duel' ? [] : [0.6, 1.2];
    yield { ...scene, gaps, offset: -shift };
    yield { ...scene, gaps, path: 'out', offset: 0.2 - shift };
    yield { ...scene, gaps, path: 'in', offset: -0.3 - shift };
    yield { ...scene, path: 'out', offset: 0.2 - shift };
    if (casing === 'grip') {
      yield { ...scene, gaps, path: 'in', offset: -0.44 - shift };
      yield { ...scene, gaps, prepared: true, path: 'in', offset: -0.79 - shift * 0.4 };
      yield { ...scene, gaps: [0.25, 0.5, 0.75], path: 'out', offset: -0.06 };
    }
  }
}

// Every filling sees the same first opening, picked before it can act.
// A missing witness alone cannot prove that a trigger is impossible.
export function audit(panel = hosts) {
  return panel.flatMap(host => cases.map(casing => {
    const reason = exclusion(host, casing);
    const scene = [...scenes(host, casing)].find(s => probe(host, s, casing, 'gas').activations);
    if (!scene) return { ...host, casing, reason, results: [] };
    if (reason) throw Error('Counterexample to exclusion ' + JSON.stringify({ host, casing, scene }));
    const { impact, volleys } = probe(host, scene, casing, 'gas');
    const plain = probe(host, scene, casing, undefined, volleys).remaining;
    const results = loads.map(filling => {
      const result = probe(host, scene, casing, filling);
      if (result.impact !== impact || result.volleys !== volleys) throw Error('Filling changed its own opening');
      return { filling, gain: +(plain - result.remaining).toFixed(6) };
    });
    return { ...host, casing, scene, impact, volleys, plain, results };
  }));
}
