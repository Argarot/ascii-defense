import { ENEMY, TICK_HZ, WAVES, WAVE_TICKS, type EnemyKind, type Population } from '@ascii-defense/engine';

export type Schedule = 'live' | 'march' | 'escort' | 'ramp';
export const armies: Population[] = ['convoy', 'swarm', 'raid'];
export interface Arrival { at: number; lane: number; kind: EnemyKind }

type Pack = [kind: EnemyKind, seconds: number, left: number, right: number, gapTicks: number];

function packs(population: Population, w: number, schedule: Schedule): Pack[] {
  const escorts = w > 0 && schedule !== 'march';
  const main = w % 2;
  const off = 1 - main;
  const both = Number(w >= 4);
  switch (population) {
    case 'convoy': {
      // Faster escorts overtake the plates and draw the first shot.
      if (schedule === 'ramp' && w === 0) {
        return [['scout', 0, 4, 4, 8], ['guard', 3, 1, 1, 0], ['heavy', 11, 1, 0, 0]];
      }
      const size = 1 + Math.floor((w + 1) / 3);
      const column: Pack[] = [
        ['heavy', 0, size * off, size * main, 66],
        ['heavy', 10, (size - 1) * main, (size - 1) * off, 66],
      ];
      if (escorts) column.push(['guard', 3, 1 + off + w, 1 + main, 16],
        ['scout', 12, 3 + w, 2 + w, 7]);
      return column;
    }
    case 'swarm': {
      // Carrier wrecks need a second volley, often downstream of a blast.
      const size = 1 + Math.floor(w * 0.8);
      const brood: Pack[] = [
        ['carrier', 0, size, size, 11],
        ['scout', 2, 8 + w, 8 + w, 4],
        ['carrier', 10, size - 1, size - 1, 11],
      ];
      if (escorts) brood.push(['drummer', 0, main + both, off + both, 20],
        ['scout', 12, 3 + w, 3 + w, 5]);
      return brood;
    }
    case 'raid': {
      // One road distracts, then a fresh sprint arrives down the other.
      const size = 4 + w;
      const runners: Pack[] = [
        ['courser', 0, size * off, size * main, 24],
        ['courser', 4, size * main, size * off, 19],
        ['courser', 12, 2 + w, 2 + w, 17],
        ['courser', 15, w, w, 13],
      ];
      if (escorts) runners.push(['guard', 0, main * size, off * size, 11],
        ['drummer', 9, main + both, off + both, 20]);
      return runners;
    }
  }
}

export function formation(pop: Population, w: number, schedule: Schedule): Arrival[] {
  const offset = w * WAVE_TICKS;
  if (schedule === 'live') return WAVES[pop][w].arrivals.map(a => ({ ...a, at: offset + a.at }));
  const rows: Arrival[] = [];
  for (const [kind, seconds, left, right, gap] of packs(pop, w, schedule)) {
    [left, right].forEach((n, lane) => {
      for (let i = 0; i < n; i++) rows.push({ kind, lane, at: offset + seconds * TICK_HZ + i * gap });
    });
  }
  return rows.sort((a, b) => a.at - b.at);
}

// Scale kill income per wave including the Carrier's Scouts. Leaks still
// forfeit Scrap. Test again with the ordinary bounties.
export function bounty(rows: Arrival[]) {
  return rows.reduce((n, { kind }) =>
    n + ENEMY[kind].bounty + (kind === 'carrier' ? 3 * ENEMY.scout.bounty : 0), 0);
}
