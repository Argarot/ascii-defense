// Candidate mechanisms only. The live content registry and its tuning are untouched.
import { ENEMY, PLAYABLE_TOWERS, TOWERS, type EnemyKind, type TowerKind } from '@ascii-defense/engine';

type Shape = 'gun' | 'mortar' | 'pump' | 'laser';

function design(cost: number, range: number, damage: number, rate: number, description: string,
  shape: Shape = 'gun', minRange = 0, radius?: number) {
  return { cost, range, damage, rate, description, shape, minRange, radius };
}

// Parked art still has catalogue entries. Only bring playable attacks into the lab.
type Stock = Exclude<TowerKind, 'frost' | 'missile'>;
const current = Object.fromEntries(PLAYABLE_TOWERS.map(kind => {
  const w = TOWERS[kind];
  return [kind, design(w.cost, w.range, w.damage, w.rate, w.description,
    kind === 'pump' || kind === 'mortar' || kind === 'laser' ? kind : 'gun', w.minRange,
    kind === 'mortar' ? 1.25 : undefined)];
})) as Record<Stock, ReturnType<typeof design>>;

export const weapons = {
  ...current,
  press: design(55, 1, 44, 1, 'Stamp one body on the neighbouring road. Hold a survivor briefly.', 'mortar', 0, 0.5),
  mine: design(75, 2, 26, 0.5, 'Bank three charges during lulls. Trigger one at a time on the marked crossing.', 'mortar', 0, 0.6),
  crawler: design(105, 1, 15, 0.5, 'Launch from an occupied crossing. Sweep up to four different bodies upstream on its road.', 'mortar', 0, 0.5),
  spool: design(85, 3.5, 6, 2.5, 'Keep the same target. Add four damage each time the cable tightens, up to three knots.'),
  repeater: design(90, 4, 12, 0.8, 'Three rounds. Retarget a new leader after each kill.'),
  buckshot: design(75, 3, 8, 1, 'Split five pellets evenly among up to five contacts. A lone target takes all five.', 'pump'),
  hook: design(70, 2.5, 18, 1, 'Drag the runner furthest ahead back by one cell. Only once per victim.'),
  auger: design(105, 3.5, 24, 1, 'Hunt plates. Bore through armour and leave the hole open for following fire.'),
  watch: design(130, 7, 40, 0.5, 'Prioritise fastest moving targets. Double damage to enemies under boost or sprint.', 'gun', 3),
  rattle: design(65, 3, 6, 4, 'Follow the nearest target. Uninterrupted fire overheats after six rounds, forcing a cooldown.'),
  anvil: design(100, 3.5, 18, 1, 'Aim at the healthiest body. Crush for another fifth of its remaining hull, up to 64.'),
  iris: design(90, 4.5, 16, 1, 'Collect light on long shots. Add four damage per full cell travelled.'),
  shears: design(85, 4, 14, 1, 'Cut the front and back of a file at once. A lone body takes one cut.', 'laser', 0, 0.7),
  siren: design(95, 3, 9, 1, 'Catch a moving front in a narrow ring. Silence speed boosts and sprint.', 'gun', 1.8),
  furnace: design(100, 3, 5, 2, 'Scorch a wedge. Previously scorched targets take double heat.', 'pump'),
  gavel: design(120, 3.5, 60, 1 / 3, 'Swing at a fixed bend. Charge faster with each body struck, capped at four.', 'mortar', 0, 1),
  capacitance: design(100, 4, 12, 1, 'Seek shields. Store drained charge and discharge it on the next unshielded body.'),
  pike: design(60, 3, 20, 1, 'Brace against approaching enemies. Double damage if they are moving straight at the tip.', 'laser'),
  lock: design(80, 4, 6, 2, 'Ink the least wounded body. Each subsequent direct hit consumes the mark for extra damage.'),
  lens: design(110, 5, 12, 1, 'Find a body at a turn. Scatter light across both axes through that body.'),
  echo: design(100, 3.5, 20, 1, 'Strike once now. Repeat at the same spot a second later, catching the next rank.'),
  toll: design(90, 3, 28, 2, 'Punch a ticket on entry. Never hit that body again.'),
  pendulum: design(85, 3.5, 17, 1, 'Sweep all contacts on one side of the island axis. Alternate sides on every swing.'),
  sieve: design(95, 4.5, 16, 1, 'Aim for weak hulls. Reuse the blow on up to three more targets if each hit kills.'),
};

export type Weapon = keyof typeof weapons;
export const families = Object.keys(weapons) as Weapon[];

// Orders can also arrive from a JS study or a cache made against an older roster.
export function requireWeapon(kind: string): asserts kind is Weapon {
  if (!Object.hasOwn(weapons, kind)) throw new Error('Unavailable Forge weapon: ' + kind);
}


// Each row replaces an existing chassis without changing its route, breach or bounty.
// The first entry always selects the ordinary enemy.
function variants<K extends EnemyKind, T extends Record<string, string>>(kind: K, traits: T) {
  return { [kind]: ENEMY[kind].description, ...traits } as Record<K, string> & T;
}

export const soldiers = {
  scout: variants('scout', {
    pack: 'Gain speed with two close packmates.',
    skater: 'Sprint on straightaways. Slow on bends.',
    dart: 'Speed up a nearby survivor when destroyed.',
    drone: 'Ignore the first lethal hit, then fall to one more point of damage.',
  }),
  guard: variants('guard', {
    capacitor: 'Breaking the shield sends a speed pulse to allies.',
    mirror: 'While shielded, blunt incoming indirect damage.',
    aegis: 'Donate half the initial shield to a nearby exposed ally.',
    coil: 'Regenerate shield in bursts while moving through corners.',
  }),
  heavy: variants('heavy', {
    ram: 'On crossing halfway with over half its hull, accelerate.',
    riveted: 'Dampen very large direct hits. Repeated medium hits still penetrate.',
    bunker: 'While alone, block half of incoming direct damage.',
    boiler: 'Steam gives it speed as the hull fails.',
  }),
  carrier: variants('carrier', {
    nest: 'Children resist the first killing blow.',
    ferry: 'Start with a thin shield. Offspring arrive with small shields.',
    capsule: 'Release three Scouts ahead of the wreck.',
    flare: 'Launch children at speed.',
  }),
  courser: variants('courser', {
    hurdler: 'Slip free of slows every second.',
    pacer: 'Each uninterrupted sprint boosts the nearest follower.',
    glider: 'Dash once after losing half of its hull.',
    runner: 'Briefly sprint as the road straightens out.',
  }),
  hinge: variants('hinge', {
    louvre: 'Expose the hull only on straights.',
    chicane: 'Rush through each vulnerable turn.',
    welder: 'Repair a little hull on each turn.',
    shutter: 'Seal the plates after the first direct hit on each turn.',
  }),
  drummer: variants('drummer', {
    surgeon: 'Heal nearby hulls on each beat.',
    cantor: 'Add temporary shields to the nearest allies on each beat.',
    outrider: 'Accelerate after each drumbeat.',
    decoy: 'Veil one nearby ally from single-target priority on each beat.',
  }),
};

export type Trait = { [K in EnemyKind]: keyof typeof soldiers[K] }[EnemyKind];
export function options(kind: EnemyKind) {
  return Object.keys(soldiers[kind]) as Trait[];
}
