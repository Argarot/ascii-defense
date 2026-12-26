import type { Branch, Relic, TowerKind } from './types';

interface TowerDef {
  name: string;
  cost: number;
  range: number;
  minRange: number;
  damage: number;
  rate: number;
  summary: string;
  description: string;
  branches: readonly { id: Branch; name: string; description: string }[];
}

export const TOWERS: Record<TowerKind, TowerDef> = {
  gun: {
    name: 'Gunner', cost: 60, range: 4, minRange: 0, damage: 8, rate: 2,
    summary: 'Single target',
    description: 'Rapid shots at the enemy closest to the Core. Good for catching leaks.',
    branches: [
      { id: 'pierce', name: 'Pierce', description: 'Hit up to two nearby enemies for half damage.' },
      { id: 'shatter', name: 'Shatter', description: 'Triple damage against shields.' },
    ],
  },
  frost: {
    name: 'Frost', cost: 75, range: 3, minRange: 0, damage: 4, rate: 1,
    summary: 'Slowing pulse',
    description: 'Chill all targets in range for 0.7s. They move 40% slower. Slows refresh.',
    branches: [
      { id: 'deep', name: 'Deep Chill', description: 'Slow by 60% for 1s per pulse.' },
      { id: 'shards', name: 'Ice Shards', description: 'Double pulse damage. Keep the normal chill.' },
    ],
  },
  mortar: {
    name: 'Mortar', cost: 100, range: 6, minRange: 2, damage: 16, rate: 0.625,
    summary: 'Delayed blast',
    description: 'Aim ahead. After 0.7s the shell hits a fixed area. Cannot aim inside 2 cells.',
    branches: [
      { id: 'siege', name: 'Siege', description: 'Double damage in a smaller blast. Radius 1.25 to 0.8.' },
      { id: 'wide', name: 'Wide Burst', description: 'Expand the blast radius from 1.25 to 1.9.' },
    ],
  },
  tesla: {
    name: 'Tesla', cost: 115, range: 3.5, minRange: 0, damage: 14, rate: 1.25,
    summary: 'Chain lightning',
    description: 'Arc to 3 targets up to 2 cells apart. Each jump keeps 70% damage.',
    branches: [
      { id: 'relay', name: 'Relay', description: 'Reach 5 targets with jumps of up to 3 cells.' },
      { id: 'surge', name: 'Surge', description: 'Strike just 2 targets at 50% higher damage each. No falloff.' },
    ],
  },
  missile: {
    name: 'Missile', cost: 140, range: 7, minRange: 1.5, damage: 32, rate: 0.5,
    summary: 'Homing splash',
    description: 'Track one target. Nearby enemies take half damage. Blind inside 1.5 cells.',
    branches: [
      { id: 'warhead', name: 'Warhead', description: 'Double direct damage. Give up splash.' },
      { id: 'cluster', name: 'Cluster', description: 'Expand splash radius from 1 to 1.75 cells.' },
    ],
  },
  laser: {
    name: 'Laser', cost: 140, range: 5.5, minRange: 0, damage: 12, rate: 1,
    summary: 'Piercing beam',
    description: 'Aim through the leading enemy and hit every body in line out to max range.',
    branches: [
      { id: 'focus', name: 'Focus', description: 'Deal triple damage to the primary target.' },
      { id: 'sweep', name: 'Sweep', description: 'Widen the beam from 0.6 to 1.5 cells.' },
    ],
  },
};

export const RELIC_BONUS: Record<Relic, number> = { haste: 0.25, power: 0.5, range: 0.25 };
export const RELICS = Object.keys(RELIC_BONUS) as Relic[];

/** The same rules power the Forge, placement previews and live purchases.
 * Damage here is the opening hit. Chain falloff, splash and the primary
 * target multiplier are resolved per victim. */
export function towerStats(kind: TowerKind, cell: number, width: number,
  positions: Record<Relic, number>, branch: Branch | null = null) {
  const base = TOWERS[kind];
  const relics = RELICS.filter((key) => {
    const other = positions[key];
    return other >= 0 && cell !== other && Math.abs(cell % width - other % width) <= 1
      && Math.abs(Math.floor(cell / width) - Math.floor(other / width)) <= 1;
  });
  const factor = (key: Relic) => 1 + (relics.includes(key) ? RELIC_BONUS[key] : 0);
  const damageFactor = branch === 'shards' || branch === 'siege' || branch === 'warhead'
    ? 2 : branch === 'surge' ? 1.5 : 1;
  return {
    range: base.range * factor('range'), damage: base.damage * damageFactor * factor('power'),
    minRange: base.minRange, rate: base.rate * factor('haste'), relics,
  };
}
