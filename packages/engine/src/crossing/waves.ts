import { createRng } from '../rng/rng';
import { TICK_HZ } from '../sim/sim';
import type { EnemyKind, Population } from './types';

export const WAVE_TICKS = 30 * TICK_HZ;

interface EnemyDef {
  name: string;
  description: string;
  hp: number;
  shield: number;
  speed: number; // hundredths of a cell per tick
  breach: number;
  bounty: number;
  armour: number;
}

export const ENEMY: Record<EnemyKind, EnemyDef> = {
  scout: {
    name: 'Scout', description: 'Fast in packs. Catch several with one blast or beam.',
    hp: 16, shield: 0, speed: 11, breach: 1, bounty: 3, armour: 0,
  },
  guard: {
    name: 'Guard', description: 'Shields recharge after 2s unhit. Keep up the fire.',
    hp: 16, shield: 48, speed: 8, breach: 2, bounty: 5, armour: 0,
  },
  heavy: {
    name: 'Heavy', description: '4 armour blunts small hits. Use heavy fire or lose 8 HP.',
    hp: 320, shield: 0, speed: 6, breach: 8, bounty: 16, armour: 4,
  },
  carrier: {
    name: 'Carrier', description: 'Releases 3 Scouts on death. Leave firepower downstream.',
    hp: 80, shield: 0, speed: 8, breach: 4, bounty: 3, armour: 0,
  },
  courser: {
    name: 'Courser', description: 'Doubles speed after 2s unhit. Spread shots along its path.',
    hp: 40, shield: 0, speed: 9, breach: 2, bounty: 4, armour: 0,
  },
  hinge: {
    name: 'Hinge', description: 'Sheds its 6 armour on bends. Aim there or use heavy hits.',
    hp: 72, shield: 0, speed: 7, breach: 3, bounty: 6, armour: 6,
  },
  drummer: {
    name: 'Drummer', description: 'Speeds nearby allies every 4s. Kill it before the pulse.',
    hp: 64, shield: 0, speed: 9, breach: 2, bounty: 5, armour: 0,
  },
};

interface Arrival {
  at: number;
  groupAt: number; // tick of the first arrival in this pack
  lane: 0 | 1;
  kind: EnemyKind;
}

export interface Wave {
  title: string;
  forecast: string;
  arrivals: Arrival[];
}

export function populationFor(seed: number): Population {
  return createRng(seed).stream('waves').pick(['convoy', 'swarm', 'raid'] as const);
}

// Offsets are seconds from launch, gaps are ticks. Equal offsets on different
// roads march together when the approaches are the same length.
function pack(kind: EnemyKind, seconds: number, a: number, b: number, gap: number): Arrival[] {
  const arrivals: Arrival[] = [];
  const groupAt = seconds * TICK_HZ;
  for (const lane of [0, 1] as const) {
    for (let n = 0; n < (lane ? b : a); n++) {
      arrivals.push({ kind, lane, groupAt, at: groupAt + n * gap });
    }
  }
  return arrivals;
}

function wave(title: string, ...packs: Arrival[][]): Wave {
  const arrivals = packs.flat().sort((a, b) => a.at - b.at);
  const counts = new Map<EnemyKind, number>();
  for (const { kind } of arrivals) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  const forecast = Array.from(counts, ([kind, n]) => {
    const label = n === 1 ? kind : kind === 'heavy' ? 'heavies' : kind + 's';
    return n + ' ' + label;
  }).join(' + ');
  return { title, arrivals, forecast };
}

const opening = wave('First contact', pack('scout', 0, 3, 3, 6), pack('guard', 4, 2, 2, 9), pack('scout', 11, 3, 3, 6));

export const WAVES: Record<Population, Wave[]> = {
  // Convoy introduces the exposed bend before protecting it with shields.
  // Faster escorts catch the front of the column on the way to the Core.
  convoy: [
    opening,
    wave('Turning plates', pack('hinge', 0, 3, 0, 25), pack('guard', 5, 0, 5, 12), pack('guard', 10, 3, 0, 12)),
    wave('Shield escort', pack('hinge', 0, 0, 4, 22), pack('guard', 2, 0, 5, 10),
      pack('hinge', 8, 3, 0, 18), pack('guard', 10, 4, 0, 10)),
    wave('Freight train', pack('heavy', 0, 1, 0, 0), pack('guard', 3, 4, 0, 13),
      pack('heavy', 8, 0, 1, 0), pack('guard', 11, 0, 4, 13)),
    wave('Iron pincers', pack('hinge', 0, 5, 5, 20), pack('guard', 3, 5, 5, 12), pack('hinge', 10, 2, 2, 21)),
    wave('Armoured flank', pack('heavy', 0, 2, 0, 65), pack('hinge', 2, 0, 8, 19),
      pack('guard', 5, 6, 0, 12), pack('guard', 10, 0, 5, 12)),
    wave('Long haul', pack('heavy', 0, 0, 3, 70), pack('hinge', 1, 6, 0, 23),
      pack('guard', 5, 0, 8, 15), pack('hinge', 9, 0, 3, 21), pack('guard', 12, 4, 0, 12)),
    wave('Twin convoys', pack('heavy', 0, 2, 2, 90), pack('hinge', 2, 4, 4, 16),
      pack('guard', 5, 8, 8, 12), pack('hinge', 11, 2, 2, 17)),
  ],
  // Swarm leaves a second front wherever a Carrier is destroyed. Later
  // Drummers send the rear ranks and any surviving Scouts into the front.
  swarm: [
    opening,
    wave('Hatchlings', pack('carrier', 0, 1, 0, 0), pack('scout', 4, 0, 10, 5),
      pack('carrier', 9, 0, 2, 20), pack('scout', 12, 10, 0, 5)),
    wave('Twin nests', pack('carrier', 0, 3, 3, 17), pack('scout', 6, 9, 9, 4)),
    wave('First pulse', pack('drummer', 0, 1, 0, 0), pack('scout', 1, 12, 0, 4),
      pack('carrier', 6, 0, 5, 18), pack('drummer', 8, 0, 1, 0), pack('scout', 9, 0, 12, 4)),
    wave('Shield brood', pack('carrier', 0, 4, 4, 16), pack('guard', 4, 4, 4, 9), pack('scout', 9, 10, 10, 4)),
    wave('Aftershock', pack('carrier', 0, 5, 5, 14), pack('drummer', 2, 1, 1, 0),
      pack('scout', 4, 12, 12, 4), pack('drummer', 10, 1, 1, 0), pack('scout', 11, 9, 9, 4)),
    wave('Brood guard', pack('guard', 0, 5, 5, 8), pack('carrier', 3, 6, 6, 12),
      pack('drummer', 5, 1, 1, 0), pack('guard', 10, 4, 4, 8)),
    wave('Mass hatching', pack('carrier', 0, 5, 5, 14), pack('drummer', 1, 1, 1, 0),
      pack('scout', 4, 12, 12, 4), pack('carrier', 8, 4, 4, 12),
      pack('drummer', 9, 1, 1, 0), pack('scout', 11, 11, 11, 4)),
  ],
  // Raid starts on alternating roads. Once the player has seen the sprint
  // reset, use the distraction on one road to send runners down the other.
  raid: [
    opening,
    wave('Open road', pack('courser', 0, 3, 0, 30), pack('scout', 4, 0, 6, 8),
      pack('courser', 8, 0, 4, 23), pack('guard', 12, 4, 0, 14)),
    wave('Feint', pack('guard', 0, 0, 6, 11), pack('courser', 4, 7, 0, 16),
      pack('guard', 9, 4, 0, 11), pack('courser', 13, 0, 4, 16)),
    wave('Double time', pack('drummer', 0, 0, 1, 0), pack('guard', 1, 0, 6, 9),
      pack('courser', 5, 8, 0, 16), pack('drummer', 10, 1, 0, 0),
      pack('guard', 11, 6, 0, 9), pack('courser', 14, 0, 6, 14)),
    wave('Relay race', pack('courser', 0, 8, 0, 16), pack('guard', 3, 0, 8, 10),
      pack('courser', 7, 0, 8, 16), pack('guard', 9, 8, 0, 10), pack('courser', 14, 5, 0, 15)),
    wave('Flank speed', pack('guard', 0, 0, 10, 10), pack('drummer', 2, 0, 2, 41),
      pack('courser', 4, 12, 0, 12), pack('guard', 9, 8, 0, 10), pack('courser', 13, 0, 11, 12)),
    wave('Crossfire', pack('guard', 0, 8, 8, 10), pack('drummer', 1, 2, 2, 47),
      pack('courser', 4, 13, 0, 12), pack('courser', 9, 0, 13, 12), pack('guard', 13, 4, 4, 9)),
    wave('Breakthrough', pack('guard', 0, 10, 0, 9), pack('drummer', 1, 2, 0, 45),
      pack('courser', 3, 0, 11, 10), pack('guard', 6, 0, 10, 9), pack('drummer', 7, 0, 2, 45),
      pack('courser', 9, 11, 0, 10), pack('courser', 14, 9, 9, 11)),
  ],
};
