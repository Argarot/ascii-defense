// Enemy orders are drawn from the army seed alone. The same queue feeds
// the scout, real battles and gear-off control runs.
import { aid, foes as fieldFoes } from '../field/enemies.mjs';
import { rng, shuffle } from '../workshop/rng.mjs';

export { aid };

export const foes = Object.freeze([
  ...fieldFoes.map(f => ({ ...f, airborne: false })),
  {
    id: 'drone', name: 'Drone', glyph: '^', color: '#d3abff',
    hp: 20, speed: .125, armour: 0, metal: true, airborne: true, leak: 1,
    description: 'Ignores mines, poison and burning ground. Cannot be slowed or pushed.',
    weakness: 'Shoot it down with rapid gunfire. EMP hits drones for extra damage.',
  },
].map(Object.freeze));
const byId = new Map(foes.map(f => [f.id, f]));
export const foe = id => byId.get(id);

// Equipment numbers also drive the scout descriptions. Distances in tiles,
// periods and durations in simulation ticks at 20 Hz.
export const kit = Object.freeze({
  reactive: Object.freeze({ capacity: 2, tankCapacity: 6 }),
  heat: Object.freeze({ capacity: 32 }),
  smoke: Object.freeze({ radius: 2.5, duration: 40, sight: 5 }),
  repair: Object.freeze({ range: 3, heal: 8, period: 20 }),
  interceptor: Object.freeze({ range: 3, period: 40 }),
  decoy: Object.freeze({ range: 3, period: 20 }),
  sweeper: Object.freeze({ range: 1.75, period: 40 }),
});
const { reactive, heat, smoke, repair, interceptor, decoy, sweeper } = kit;

export const gear = Object.freeze([
  {
    id: 'mask', name: 'Gas mask', glyph: 'O', color: '#bdec83',
    description: 'Blocks poison from gas.',
    weakness: 'Set the gas alight or hit the squad with explosives.',
  },
  {
    id: 'reactive', name: 'Reactive armour', glyph: '#', color: '#ffb865',
    description: `Each plate halves one blast or armour-piercing hit after armour. APCs carry ${reactive.capacity} plates, tanks carry ${reactive.tankCapacity}.`,
    weakness: 'Strip the plates with rapid armour-piercing hits, or use acid.',
  },
  {
    id: 'heat', name: 'Heat shield', glyph: '^', color: '#ff8766',
    description: `Absorbs ${heat.capacity} fire damage, then breaks.`,
    weakness: 'Plasma bypasses the shield. Bullets and blasts still hit.',
  },
  {
    id: 'interceptor', name: 'Interceptor', glyph: 'X', color: '#8ceeff', electronic: true,
    description: `Stops one shell or bomb within ${interceptor.range} tiles every ${interceptor.period / 20} s.`,
    weakness: 'Fire several shells together or disable it with EMP bullets.',
  },
  {
    id: 'insulation', name: 'Insulation', glyph: '%', color: '#ffe16b',
    description: 'Halves electrical damage.',
    weakness: 'Use bullets or explosives.',
  },
  {
    id: 'tracks', name: 'Heavy tracks', glyph: '=', color: '#87c8f4',
    description: 'Ignores slowing and knockback.',
    weakness: 'Strip armour with acid or use armour-piercing rounds.',
  },
  {
    id: 'smoke', name: 'Smoke screen', glyph: '~', color: '#c1d4eb',
    description: `At the halfway point, hides allies within ${smoke.radius} tiles for ${smoke.duration / 20} s from towers over ${smoke.sight} tiles away.`,
    weakness: 'Fit a Thermal sight or cover the road at close range.',
  },
  {
    id: 'repair', name: 'Repair kit', glyph: '+', color: '#7fffd4', electronic: true,
    description: `Repairs another vehicle or drone within ${repair.range} tiles for ${repair.heal} HP every ${repair.period / 20} s.`,
    weakness: 'Burst damage finishes targets quickly. EMP stops repairs.',
  },
  {
    id: 'decoy', name: 'Decoy', glyph: '*', color: '#f2a7ee', electronic: true,
    description: `Diverts one smart or magnetic shot within ${decoy.range} tiles every ${decoy.period / 20} s.`,
    weakness: 'Switch off guidance or send unguided EMP first.',
  },
  {
    id: 'sweeper', name: 'Mine sweeper', glyph: '>', color: '#c5baff', electronic: true,
    description: `Clears one mine within ${sweeper.range} tiles every ${sweeper.period / 20} s.`,
    weakness: 'Stack mines close together or disable it with EMP.',
  },
].map(g => Object.freeze({ electronic: false, ...g })));
const mods = new Map(gear.map(g => [g.id, g]));
export const equipment = id => mods.get(id);

// W1 always costs less than a full Core, even without a defence. Early
// differentiation comes from the formations. Late waves mix familiar
// threats in denser groups, with a plate or escort on selected units.
const toughness = [1, 1, 1.2, 1.4, 1.65, 1.95, 2.4, 2.9, 3.5, 4.1, 4.8, 5.6, 6.6, 7.9, 9.4];
export const health = (kind, wave = 1) => Math.round(foe(kind).hp * toughness[wave - 1]);

const armies = ['Foot Guard', 'Raiders', 'Siege corps'];
const names = [
  ['Patrol'],
  ['Foot patrol', 'Bike rush', 'Convoy'],
  ['Medics', 'Outriders', 'Carriers'],
  ['Vanguard', 'Bike raid', 'Armour'],
  ['Air cover'],
  ['Tank escort'],
  ['March', 'Pursuit', 'Tank line'],
  ['Reserves'],
  ['Foot assault', 'Bike swarm', 'Armour rush'],
  ['Relief'],
  ['Convoy raid'],
  ['Smoke'],
  ['Ambush'],
  ['Push', 'Blitz', 'Siege'],
  ['Last march', 'Stampede', 'Heavy push'],
];
const profile = army => (army >>> 0) % armies.length;
export const armyName = army => armies[profile(army)];
export const waveName = (army, wave) => names[wave - 1][profile(army)] ?? names[wave - 1][0];

// A medic stays inside a squad. Support trucks travel with similar-speed
// vehicles so they can actually help their neighbours along the road.
const unit = (kind, gear = null) => ({ kind, gear });
const foot = unit('infantry');
const medic = unit('medic');
const bike = unit('bike');
const truck = unit('truck');
const drone = unit('drone');
const apc = unit('armoured');
const tank = unit('tank');
const patrol = [foot, foot, bike];
const squad = [foot, foot, medic, foot, foot];
const riders = [bike, bike, bike, bike, bike, bike];
const convoy = [truck, foot, foot, truck];
const escort = [apc, foot, foot, medic];
const flight = [drone, drone, drone, drone];
const column = [tank, apc, bike];
const screen = [unit('armoured', 'smoke'), foot, foot, medic, foot];

const protections = [
  ['mask', 'heat'],
  ['insulation', 'heat'],
  ['reactive', 'tracks'],
];

function front(theme, wave, mod) {
  if (theme === 0) {
    const soldier = unit('infantry', mod);
    return [soldier, soldier, medic, soldier, foot];
  }
  if (theme === 1) {
    const rider = unit('bike', mod);
    return [rider, rider, bike, rider, rider, bike];
  }
  return wave < 6 ? [unit('armoured', mod), bike, bike] : [unit('tank', mod), bike];
}

function support(mod) {
  return [unit('truck', mod), apc, truck];
}

// Five modifications per army. Each new one appears on its own before a
// combined attack. Their order and the squads they protect are visible in
// the two-wave scout before committing to the next draft or refit.
function orders(army, wave) {
  const theme = profile(army);
  if (wave === 1) return [patrol, patrol, patrol];
  if (wave === 2) return [convoy, patrol, [patrol, riders, convoy][theme], patrol];
  if (wave === 3) return [escort, convoy, [squad, riders, escort][theme], patrol];

  const [guardMod, reserveMod] = shuffle(protections[theme], army, 'protection');
  const [shieldMod] = shuffle(['interceptor', 'sweeper'], army, 'escort');
  const [reliefMod] = shuffle(['repair', 'decoy'], army, 'relief');
  const line = front(theme, wave);
  const guard = front(theme, wave, guardMod);
  const reserve = front(theme, wave, reserveMod);
  const shield = support(shieldMod);
  const relief = support(reliefMod);

  switch (wave) {
    case 4: return [guard, line, escort, convoy, patrol];
    case 5: return [guard, guard, flight, line, escort, convoy];
    case 6: return [shield, column, line, flight, escort, convoy];
    case 7: return [guard, shield, column, guard, line, escort, flight, squad];
    case 8: return [reserve, reserve, line, column, flight, escort, convoy, squad, line];
    case 9: return [guard, reserve, column, line, guard, reserve, convoy, flight, escort, squad];
    case 10: return [relief, column, flight, line, escort, relief, squad, convoy, line, riders];
    case 11: return [relief, guard, shield, flight, guard, column, reserve, escort, convoy, line, squad];
    case 12: return [screen, column, flight, line, screen, escort, convoy, squad, line, column, line];
    case 13: return [guard, screen, shield, flight, escort, guard, line, shield, squad, column, screen, convoy];
    case 14: return [reserve, relief, screen, column, line, flight, reserve, squad, relief, escort, line, screen, convoy];
    case 15: return [guard, reserve, shield, column, relief, flight, guard, squad, reserve, shield, escort, line, relief, guard, reserve];
    default: throw new RangeError('Unknown wave ' + wave);
  }
}

export function formation(map, army, wave) {
  const groups = shuffle(orders(army, wave), army, 'groups/' + wave);
  const lanes = shuffle(Array.from(map.roads, (_, i) => i), army, 'roads/' + wave);
  const march = rng(army, 'spacing/' + wave);
  const queue = [];
  let start = 0;
  for (const [i, group] of groups.entries()) {
    const lane = lanes[i % lanes.length];
    const step = wave === 1 ? 15 : (wave < 8 ? 8 : 6) + Math.floor(march() * 3);
    group.forEach(({ kind, gear }, j) => queue.push({ kind, gear, lane, at: start + j * step }));
    start += group.length * step + Math.floor(march() * 12) + (wave === 1 ? 12 : 4);
  }
  return queue;
}
