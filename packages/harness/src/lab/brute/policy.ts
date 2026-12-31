import {
  Battle, PLAYABLE_TOWERS, START_SCRAP, TICK_HZ, TOWERS, WAVES, WAVE_INCOME, WAVE_TICKS, inFootprint,
  type BattleAction, type Island, type Population, type TowerKind,
} from '@ascii-defense/engine';
import { sweepLimit } from '../crossingSweep';
import { arsenalMap } from '../crossingSweepArsenal';

const limit = Math.max(...(Object.keys(WAVES) as Population[]).map(sweepLimit));

export type Ranking = 'coverage' | 'balanced' | 'merge' | 'runnerUp' | 'dwell';

export interface Policy {
  opening?: readonly TowerKind[];
  repeat: readonly TowerKind[];
  rank?: Ranking;
  seconds?: number;
  stop?: number;
  reserveWaveIncome?: boolean;
}

type Sites = ReturnType<ReturnType<typeof arsenalMap>['sites']>;
interface Board {
  island: Island;
  sites(kind: TowerKind, rank: Ranking): Sites;
}

/** Plan from visible geometry alone. Neither seed nor population nor battle
 * state feeds the shopping list. Share the existing footprint calculation so
 * that single-family controls exactly replay the arsenal sweep. */
export function board(island: Island): Board {
  const map = arsenalMap(island);
  const [left, right] = island.routes.map(path => path.slice(0, -1));
  const merge = left.find(cell => right.includes(cell))!;
  const { width } = island;
  const dx = (a: number, b: number) => a % width - b % width;
  const dy = (a: number, b: number) => Math.floor(a / width) - Math.floor(b / width);
  const cache = new Map<string, Sites>();

  // Stronger adversary for circular attacks. Count exact length inside the
  // circle, including partial steps. A tangent road centre adds zero.
  function lengthInside(path: number[], cell: number, range: number) {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const horizontal = dx(a, b) !== 0;
      const along = horizontal ? dx : dy;
      const across = horizontal ? dy : dx;
      const half = Math.sqrt(Math.max(0, range ** 2 - across(a, cell) ** 2));
      const nearest = Math.min(Math.abs(along(a, cell)), Math.abs(along(b, cell)));
      total += Math.max(0, Math.min(1, half - nearest));
    }
    return Math.round(total * 10000);
  }

  function sites(kind: TowerKind, rank: Ranking) {
    const key = kind + rank;
    const cached = cache.get(key);
    if (cached) return cached;
    const { range, minRange } = TOWERS[kind];
    const ordered = map.sites(kind, null).filter(site => site.score > 0);
    if (rank === 'dwell') {
      if (TOWERS[kind].directional || minRange) throw new Error('Dwell needs a solid circle');
      const weighted = ordered.map(site => {
        const [a, b] = island.routes.map(path => lengthInside(path, site.cell, range));
        return { site, min: Math.min(a, b), sum: a + b };
      });
      weighted.sort((a, b) => b.min - a.min || b.sum - a.sum || a.site.cell - b.site.cell);
      const result = weighted.map(row => row.site);
      cache.set(key, result);
      return result;
    }
    if (rank === 'balanced' || rank === 'merge') {
      const priority = new Map<number, number>();
      for (const { cell, facing, score } of ordered) {
        const a = left.filter(i => inFootprint(kind, dx(i, cell), dy(i, cell), range, minRange, facing)).length;
        priority.set(cell, rank === 'balanced' ? Math.min(a, score - a)
          : -(dx(cell, merge) ** 2 + dy(cell, merge) ** 2));
      }
      // Stable sort retains total coverage and cell index as tie breaks.
      ordered.sort((a, b) => priority.get(b.cell)! - priority.get(a.cell)!);
    }
    cache.set(key, ordered);
    return ordered;
  }

  return { island, sites };
}

/** Spend on a fixed list without ever inspecting enemies, wave forecast,
 * health, drops or specialised systems. Only the placement order and cash
 * determine a purchase. The same map always receives the same prefix. */
export function play(map: Board, policy: Policy, population?: Population) {
  const { opening = [], repeat, rank = 'coverage', seconds = 2, stop = Infinity } = policy;
  if ([...opening, ...repeat].some(kind => !PLAYABLE_TOWERS.includes(kind))) throw Error('Unavailable tower in policy');
  const interval = seconds * TICK_HZ;
  if (!repeat.length || !Number.isSafeInteger(interval) || interval < 1 || WAVE_TICKS % interval) {
    throw new Error('Need a repeating shopping list and a purchase interval dividing the wave length');
  }
  const battle = new Battle(map.island, population);
  const order = (action: BattleAction) => {
    const error = battle.command(action);
    if (error) throw new Error(error + ' on seed ' + map.island.seed);
  };
  const used = new Set<number>();
  let spent = 0;
  const hp: number[] = [];
  for (let t = 0; t <= limit; t += interval) {
    const frame = battle.snapshot();
    if (frame.wave > hp.length + 1) hp.push(frame.hp);
    if (frame.phase === 'lost' || frame.phase === 'won') {
      const bounty = frame.scrap + spent - START_SCRAP - WAVE_INCOME * (frame.wave - 1);
      return { frame, spent, bounty, waveHp: [...hp, frame.hp], inputs: battle.inputs };
    }
    // The engine pays normally. Leave every wave payment in the bank.
    const reserved = policy.reserveWaveIncome ? WAVE_INCOME * Math.max(0, frame.wave - 1) : 0;
    let cash = frame.scrap - reserved;
    if (cash < 0) throw new Error('Spent reserved wave income');
    while (used.size < stop) {
      const n = used.size;
      const kind = opening[n] ?? repeat[(n - opening.length) % repeat.length];
      if (cash < TOWERS[kind].cost) break;
      const ranked = map.sites(kind, rank === 'runnerUp' ? 'balanced' : rank);
      const first = ranked.findIndex(site => !used.has(site.cell));
      if (first < 0) break;
      const fallback = rank === 'runnerUp' && ranked.find((site, i) => i > first && !used.has(site.cell));
      const { cell, facing } = fallback || ranked[first];
      order({ type: 'build', cell, kind, facing });
      spent += TOWERS[kind].cost;
      cash -= TOWERS[kind].cost;
      used.add(cell);
    }
    if (t === 0) order({ type: 'start' });
    for (let i = 0; i < interval; i++) battle.step();
  }
  throw new Error('Battle did not finish on seed ' + map.island.seed);
}
