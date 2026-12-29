import { delta } from './precision';
import type { Branch, Facing, Relic, TowerKind } from './types';

export const CANNON_MULTIPLIER = 2;
export const CANNON_RECHARGE_SECONDS = 1.5;

const BLAST_RADIUS = 1.25;
const SIEGE_RADIUS = 0.8;
const WIDE_RADIUS = 1.9;
const blastChange = (radius: number) => `Blast radius ${BLAST_RADIUS} to ${radius} before Prism.`;

interface TowerDef {
  name: string;
  directional: boolean;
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
    directional: false,
    name: 'Gunner', cost: 60, range: 4, minRange: 0, damage: 8, rate: 2,
    summary: 'Single target',
    description: 'Rapid shots at the enemy closest to the Core. Good for catching leaks.',
    branches: [
      { id: 'pierce', name: 'Pierce', description: 'Hit up to two nearby enemies for half damage.' },
      { id: 'shatter', name: 'Shatter', description: 'Triple damage against shields.' },
    ],
  },
  frost: {
    directional: false,
    name: 'Frost', cost: 75, range: 3, minRange: 0, damage: 4, rate: 1,
    summary: 'Slowing pulse',
    description: 'Chill all targets in range for 0.7s. They move 40% slower. Slows refresh.',
    branches: [
      { id: 'deep', name: 'Deep Chill', description: 'Slow by 60% for 1s per pulse.' },
      { id: 'shards', name: 'Ice Shards', description: 'Double pulse damage. Keep the normal chill.' },
    ],
  },
  mortar: {
    directional: true,
    name: 'Mortar', cost: 80, range: 3, minRange: 0, damage: 16, rate: 0.625,
    summary: 'Fixed blast',
    description: 'Aim 3 cells ahead. Fires if an enemy will be inside the blast in 0.7s.',
    branches: [
      { id: 'siege', name: 'Siege', description: 'Double damage. ' + blastChange(SIEGE_RADIUS) },
      { id: 'wide', name: 'Wide Burst', description: blastChange(WIDE_RADIUS) },
    ],
  },
  tesla: {
    directional: false,
    name: 'Tesla', cost: 115, range: 3.5, minRange: 0, damage: 14, rate: 1.25,
    summary: 'Chain lightning',
    description: 'Double shield damage. Arc to 3 targets, keeping 70% damage per jump.',
    branches: [
      { id: 'relay', name: 'Relay', description: 'Arc to 5 targets up to 3 cells apart. Slow by 40% for 0.3s.' },
      { id: 'surge', name: 'Surge', description: 'Double the first hit. Jump once at half that damage.' },
    ],
  },
  missile: {
    directional: false,
    name: 'Missile', cost: 160, range: 8, minRange: 3.5, damage: 32, rate: 0.5,
    summary: 'Homing splash',
    description: 'Track one target. Nearby enemies take half damage. Blind inside 3.5 cells.',
    branches: [
      { id: 'warhead', name: 'Warhead', description: 'Seek highest HP + shield. Double damage. No splash.' },
      { id: 'cluster', name: 'Cluster', description: 'Expand splash radius from 1 to 1.75 cells.' },
    ],
  },
  laser: {
    directional: true,
    name: 'Laser', cost: 140, range: 6, minRange: 0, damage: 12, rate: 1,
    summary: 'Piercing beam',
    description: 'Rotate along a road. Pierce every enemy in a straight line.',
    branches: [
      { id: 'focus', name: 'Focus', description: 'Triple damage to the enemy closest to the Core in the beam.' },
      { id: 'sweep', name: 'Sweep', description: 'Widen the beam to cover one extra cell on each side.' },
    ],
  },
  cannon: {
    directional: false,
    name: 'Cannon', cost: 105, range: 4, minRange: 0, damage: 30, rate: 1,
    summary: 'Charged shot',
    description: `Opens at double damage. Recharges after ${CANNON_RECHARGE_SECONDS}s without firing.`,
    branches: [],
  },
  pump: {
    directional: true,
    name: 'Pressure Pump', cost: 80, range: 3, minRange: 0, damage: 10, rate: 1,
    summary: 'Pushback cone',
    description: 'Pushes each enemy back half a cell at most once per second. Heavies and Carriers hold ground.',
    branches: [],
  },
};

export const PUMP_SPREAD = 0.6; // half-width per cell along the jet

export const DIRECTIONS = [
  { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 },
] as const;

const BEAM_HALF_WIDTH = 0.3;

/** Exact world-space attack footprint, shared by placement and targeting.
 * Delta is the target position minus the tower centre, in cells. */
export function inFootprint(kind: TowerKind, dx: number, dy: number, range: number,
  minRange: number, facing: Facing = 0, radius?: number): boolean {
  const axis = DIRECTIONS[facing];
  if (kind === 'laser' || kind === 'pump') {
    const along = dx * axis.dx + dy * axis.dy;
    const across = Math.abs(dx * axis.dy - dy * axis.dx);
    const halfWidth = kind === 'pump' ? along * PUMP_SPREAD : radius ?? BEAM_HALF_WIDTH;
    return along >= 0 && delta(along, range) <= 0 && delta(across, halfWidth) <= 0;
  }
  if (kind === 'mortar') {
    const d = (dx - range * axis.dx) ** 2 + (dy - range * axis.dy) ** 2;
    return delta(d, (radius ?? BLAST_RADIUS) ** 2) <= 0;
  }
  const d = dx * dx + dy * dy;
  return delta(d, minRange * minRange) >= 0 && delta(d, range * range) <= 0;
}

export const RELIC_BONUS: Record<Relic, number> = { haste: 0.25, power: 0.5, range: 0.25 };
export const RELICS = Object.keys(RELIC_BONUS) as Relic[];

/** The same rules power the Forge, placement previews and live purchases.
 * Damage here is the ordinary direct hit. Cannon charge, chain falloff,
 * splash and primary target bonuses are resolved per impact. */
export function towerStats(kind: TowerKind, cell: number, width: number,
  positions: Record<Relic, number>, branch: Branch | null = null) {
  const base = TOWERS[kind];
  const relics = RELICS.filter((key) => {
    const other = positions[key];
    return other >= 0 && cell !== other && Math.abs(cell % width - other % width) <= 1
      && Math.abs(Math.floor(cell / width) - Math.floor(other / width)) <= 1;
  });
  const factor = (key: Relic) => 1 + (relics.includes(key) ? RELIC_BONUS[key] : 0);
  const double = branch === 'shards' || branch === 'siege' || branch === 'warhead' || branch === 'surge';
  // Prism enlarges the Mortar footprint without moving its centre off the road.
  let radius: number | undefined;
  if (kind === 'mortar') {
    const blast = branch === 'wide' ? WIDE_RADIUS : branch === 'siege' ? SIEGE_RADIUS : BLAST_RADIUS;
    radius = blast * factor('range');
  }
  if (kind === 'laser') radius = branch === 'sweep' ? 1 : BEAM_HALF_WIDTH;
  return {
    ...(radius === undefined ? {} : { radius }),
    range: kind === 'mortar' ? base.range : base.range * factor('range'),
    damage: base.damage * (double ? 2 : 1) * factor('power'),
    minRange: base.minRange, rate: base.rate * factor('haste'), relics,
  };
}
