import {
  BRANCH_COST, Battle, TICK_HZ, TOWERS, WAVE_TICKS, inFootprint, towerStats,
  type BattleAction, type Branch, type Facing, type Island, type Population, type TowerKind,
} from '@ascii-defense/engine';
import { sweepLimit } from './crossingSweep';

const directions: Facing[] = [0, 1, 2, 3];

interface Site {
  cell: number;
  facing?: Facing;
  score: number;
  prism: boolean;
}

/** Precompute the best direction at each ready site, both alone and next
 * to Prism. Count the common approach twice, excluding the Core because
 * enemies reaching it have already left play. Ties stay in board order. */
export function rankSites(island: Island, kind: TowerKind, branch: Branch | null) {
  const { width } = island;
  const road = island.routes.flatMap(route => route.slice(0, -1));
  const sites: Site[] = [];
  const directional = TOWERS[kind].directional;
  for (const prism of [false, true]) {
    // One adjacent Prism gives the same geometry at any candidate site.
    const { range, minRange, radius } = towerStats(kind, 0, width, { power: -1, haste: -1, range: prism ? 1 : -1 }, branch);
    for (const [cell, terrain] of island.cells.entries()) {
      if (terrain !== 'ready') continue;
      const x = cell % width;
      const y = Math.floor(cell / width);
      let best = -1;
      let facing: Facing | undefined;
      for (const turn of directional ? directions : [undefined]) {
        let score = 0;
        for (const target of road) {
          const dx = target % width - x;
          const dy = Math.floor(target / width) - y;
          if (inFootprint(kind, dx, dy, range, minRange, turn, radius)) score++;
        }
        if (score > best) {
          best = score;
          facing = turn;
        }
      }
      sites.push({ cell, facing, score: best, prism });
    }
  }
  return sites.sort((a, b) => b.score - a.score || a.cell - b.cell);
}

export function arsenalMap(island: Island) {
  const adjacent = (i: number, j: number) => Math.abs(i % island.width - j % island.width) <= 1 &&
    Math.abs(Math.floor(i / island.width) - Math.floor(j / island.width)) <= 1;
  const ready = island.cells.flatMap((c, i) => c === 'ready' ? [i] : []);
  const fitsThree = new Set(ready.filter(cell => ready.filter(i => i !== cell && adjacent(i, cell)).length >= 3));
  const cache = new Map<string, Site[]>();
  function sites(kind: TowerKind, branch: Branch | null) {
    const key = kind + '/' + branch;
    if (!cache.has(key)) cache.set(key, rankSites(island, kind, branch));
    return cache.get(key)!;
  }
  return { island, sites, adjacent, fitsThree };
}

/** Keep the scripted shopping list identical across populations. Buy the
 * opening weapon even if its specialisation has to wait for kill income. */
export function playArsenal(map: ReturnType<typeof arsenalMap>, kind: TowerKind, branch: Branch | null,
  repeat: boolean, link: boolean, population?: Population, budget = Infinity) {
  const opener = { kind, branch };
  return playOrder(map, [opener], link, population, budget, repeat ? opener : { kind: 'gun', branch: null }).frame;
}

interface Purchase { kind: TowerKind; branch: Branch | null }

/** Buy each weapon and its requested branch before advancing. Stop after the
 * last item unless a repeat purchase was specified. Only income changes the
 * timing. Keep the engine's accepted commands for measuring the last spend. */
export function playOrder(map: ReturnType<typeof arsenalMap>, list: readonly Purchase[], link: boolean,
  population?: Population, budget = Infinity, repeat?: Purchase) {
  const { island, sites, adjacent, fitsThree } = map;
  const battle = new Battle(island, population);
  const busy = new Set<number>();
  let prism = -1;
  let index = 0;
  let pending: { cell: number; branch: Branch } | undefined;
  let hpAt6: number | undefined;
  function order(action: BattleAction) {
    const error = battle.command(action);
    if (error) throw new Error(error + ' on seed ' + island.seed);
  }

  const interval = 2 * TICK_HZ;
  const limit = sweepLimit(battle.population);
  for (let tick = 0; tick <= limit; tick += interval) {
    const frame = battle.snapshot();
    if (frame.tick === 5 * WAVE_TICKS) hpAt6 = frame.hp;
    if (frame.phase === 'lost' || frame.phase === 'won') return { frame, inputs: battle.inputs, hpAt6 };
    let cash = Math.min(frame.scrap, budget);
    while (cash > 0) {
      if (pending) {
        if (cash < BRANCH_COST) break;
        order({ type: 'specialise', ...pending });
        cash -= BRANCH_COST;
        budget -= BRANCH_COST;
        pending = undefined;
      }
      const purchase = list[index] ?? repeat;
      if (!purchase) break;
      const first = index === 0;
      const { kind: weapon, branch } = purchase;
      if (cash < TOWERS[weapon].cost) break;
      const ranking = sites(weapon, branch);
      const site = ranking.find(({ cell, prism: boosted }) => !busy.has(cell) &&
        (first ? link && fitsThree.has(cell) : prism >= 0 && adjacent(cell, prism)) === boosted);
      if (!site) break;
      const { cell, facing } = site;
      order({ type: 'build', kind: weapon, facing, cell });
      cash -= TOWERS[weapon].cost;
      budget -= TOWERS[weapon].cost;
      if (branch !== null) pending = { cell, branch };
      index++;
      if (first && link) {
        // Reserve the least valuable adjacent firing positions first.
        const spare = ranking.filter(s => !s.prism && s.cell !== cell && adjacent(s.cell, cell));
        for (const relic of ['power', 'haste', 'range'] as const) {
          const next = spare.pop();
          if (!next) break;
          order({ type: 'relic', relic, cell: next.cell });
          if (relic === 'range') prism = next.cell;
          busy.add(next.cell);
        }
      }
      busy.add(cell);
    }
    if (tick === 0) order({ type: 'start' });
    for (let i = 0; i < interval; i++) battle.step();
  }
  throw new Error('Battle did not finish on seed ' + island.seed);
}
