/** Compare four fixed buying rules on the same generated islands.
 * node tools/crossing-sweep.mjs [seed count, default 100]
 * These players know the routes, never sell, and never buy foundations.
 */
import {
  BASE_RANGE, BRANCH_COST, Battle, GUN_COST, TICK_HZ, TileLibrary, WAVES, WAVE_TICKS, generateCellIsland, generateIsland,
  type BattleAction, type Island, type Population,
} from '@ascii-defense/engine';
import tiles from '@ascii-defense/content/assets/tiles/library.json';

interface Plan { name: string; limit?: number; specialise?: boolean; relics?: boolean }
const plans: Plan[] = [
  { name: 'Three guns then stop', limit: 3 },
  { name: 'Keep buying guns' },
  { name: 'Alternate Pierce and Shatter', specialise: true },
  { name: 'Alternate with relics', specialise: true, relics: true },
];

// Allow the final wave to launch, then give the slowest columns two more
// minutes to cross. A timeout is a broken diagnostic, never a recorded loss.
export function sweepLimit(population: Population) {
  return WAVES[population].length * WAVE_TICKS + 120 * TICK_HZ;
}

function play(island: Island, plan: Plan, population?: Population) {
  const battle = new Battle(island, population);
  const { width } = island;
  const distanceSq = (a: number, b: number) => {
    const dx = a % width - b % width;
    const dy = Math.floor(a / width) - Math.floor(b / width);
    return dx * dx + dy * dy;
  };
  // A shared road cell counts once per approach. Ties stay in board order.
  const roads = island.routes.flat();
  const sites = island.cells.flatMap((terrain, cell) => terrain === 'ready'
    ? [{ cell, score: roads.filter(i => distanceSq(i, cell) <= BASE_RANGE * BASE_RANGE).length }]
    : []).sort((a, b) => b.score - a.score).map(site => site.cell);

  function act(action: BattleAction) {
    const error = battle.command(action);
    if (error) throw new Error('Seed ' + island.seed + ', ' + plan.name + ', ' + action.type + ': ' + error);
  }

  function placeRelics() {
    const { guns } = battle.snapshot();
    const adjacent = (cell: number) => guns.filter(g => distanceSq(cell, g.cell) <= 2).length;
    for (const relic of ['power', 'haste', 'range'] as const) {
      // Prefer a site touching both opening guns, then the best remaining gun site.
      const cell = sites.find(c => adjacent(c) === 2) ?? sites.find(c => adjacent(c) === 1);
      if (cell === undefined) break;
      sites.splice(sites.indexOf(cell), 1);
      act({ type: 'relic', relic, cell });
    }
  }

  function buy() {
    for (;;) {
      const { guns, scrap } = battle.snapshot();
      if (plan.limit && guns.length >= plan.limit) return;
      if (plan.specialise && guns.length >= 2) {
        const i = guns.findIndex(g => !g.branch);
        if (i >= 0 && scrap >= BRANCH_COST) {
          act({ type: 'specialise', cell: guns[i].cell, branch: i % 2 === 0 ? 'pierce' : 'shatter' });
          continue;
        }
      }
      if (!sites.length || scrap < GUN_COST) return;
      act({ type: 'build', cell: sites.shift()! });
      if (plan.relics && guns.length === 1) placeRelics();
    }
  }

  buy();
  act({ type: 'start' });
  // First live check at tick 1, then every two seconds. Fail loudly if a
  // changed schedule no longer reaches a result within the sweep budget.
  for (let t = 0, limit = sweepLimit(battle.population); t < limit; t++) {
    battle.step();
    if (t % (2 * TICK_HZ) !== 0) continue;
    const frame = battle.snapshot();
    if (frame.phase === 'lost' || frame.phase === 'won') return frame;
    buy();
  }
  throw new Error('Battle timed out on seed ' + island.seed + ', ' + plan.name);
}

export function crossingSweep(count: number, generator: 'tiles' | 'cells' = 'cells', population?: Population) {
  const library = generator === 'tiles' ? new TileLibrary(tiles.tiles) : null;
  const rows = plans.map(plan => ({ plan, wins: 0, losses: [] as number[], hp: 0, scrap: 0, guns: 0 }));
  for (let seed = 0; seed < count; seed++) {
    const island = library ? generateIsland(seed, library) : generateCellIsland(seed);
    for (const row of rows) {
      const result = play(island, row.plan, population);
      if (!row.losses.length) row.losses = Array(result.waves).fill(0);
      if (result.phase === 'won') row.wins++;
      else row.losses[result.wave - 1]++;
      row.hp += result.hp;
      row.scrap += result.scrap;
      row.guns += result.guns.length;
    }
  }
  return rows;
}
