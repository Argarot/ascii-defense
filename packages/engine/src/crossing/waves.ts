import { TICK_HZ } from '../sim/sim';
import type { Walker } from './types';

type Kind = Walker['kind'];
export const WAVE_TICKS = 30 * TICK_HZ;

// Speed in hundredths of a cell per tick. Integer progress keeps coincident
// arrivals coincident, including two columns meeting after a different bend.
export const ENEMY = {
  scout: { hp: 16, shield: 0, speed: 11, breach: 1, bounty: 3 },
  guard: { hp: 16, shield: 48, speed: 8, breach: 2, bounty: 5 },
  heavy: { hp: 160, shield: 240, speed: 6, breach: 8, bounty: 16 },
} satisfies Record<Kind, { hp: number; shield: number; speed: number; breach: number; bounty: number }>;

interface Arrival {
  at: number;
  lane: 0 | 1;
  kind: Kind;
}

// Each pack specifies how many bodies enter on each approach. Offsets are
// seconds from launch, gaps are ticks. Equal offsets are resolved together.
function pack(kind: Kind, seconds: number, first: number, second: number, gap: number): Arrival[] {
  const arrivals: Arrival[] = [];
  for (const lane of [0, 1] as const) {
    for (let n = 0; n < (lane ? second : first); n++) {
      arrivals.push({ kind, lane, at: seconds * TICK_HZ + n * gap });
    }
  }
  return arrivals;
}

function wave(...packs: Arrival[][]) {
  const arrivals = packs.flat().sort((a, b) => a.at - b.at);
  const counts = { scout: 0, guard: 0, heavy: 0 };
  for (const { kind } of arrivals) counts[kind]++;
  const forecast = [
    counts.scout && counts.scout + ' scouts',
    counts.guard && counts.guard + ' guards',
    counts.heavy && counts.heavy + ' heavies',
  ].filter(Boolean).join(' + ');
  return { arrivals, forecast };
}

export const WAVES = [
  wave(pack('scout', 0, 3, 3, 6), pack('guard', 4, 2, 2, 9), pack('scout', 11, 3, 3, 6)),
  wave(pack('guard', 0, 5, 0, 7), pack('scout', 2, 0, 8, 5), pack('guard', 7, 0, 3, 7), pack('scout', 11, 8, 0, 5)),
  wave(pack('guard', 0, 0, 7, 6), pack('guard', 4, 7, 0, 6), pack('scout', 8, 6, 6, 4)),
  wave(pack('heavy', 0, 1, 1, 0), pack('guard', 4, 6, 6, 7), pack('scout', 9, 10, 10, 5)),
  wave(pack('heavy', 0, 2, 2, 35), pack('guard', 3, 9, 9, 6), pack('scout', 9, 10, 10, 4)),
];
