import { expect, it } from 'vitest';
import { BRANCH_COST, TOWERS, WAVES, WAVE_TICKS, generateCellIsland, inFootprint, populationFor, towerStats } from '@ascii-defense/engine';
import { crossingSweep, sweepLimit } from './crossingSweep';
import { arsenalMap, playArsenal, playOrder } from './crossingSweepArsenal';

it('buys a fixed list on the same sites even as each army changes the income timing', () => {
  const map = arsenalMap(generateCellIsland(853000));
  const surge = { kind: 'tesla', branch: 'surge' } as const;
  const shards = { kind: 'frost', branch: 'shards' } as const;
  const list = [surge, shards, surge, shards];
  for (const link of [false, true]) {
    const sites = new Set<string>();
    for (const army of ['convoy', 'swarm', 'raid'] as const) {
      const { frame, inputs } = playOrder(map, list, link, army);
      expect(frame.guns.map(({ kind, branch }) => ({ kind, branch }))).toEqual(list);
      sites.add(frame.guns.map(gun => gun.cell).join());
      const buys = inputs.filter(({ action }) => action.type === 'build' || action.type === 'specialise');
      expect(buys.map(({ action }) => action.type)).toEqual(list.flatMap(() => ['build', 'specialise']));
      expect(buys.at(-1)!.tick).toBeGreaterThan(0);
      expect(buys.at(-1)!.tick).toBeLessThan(frame.tick);
      expect(inputs.filter(({ action }) => action.type === 'relic')).toHaveLength(link ? 3 : 0);
    }
    expect(sites.size).toBe(1);
  }
  // The next item is affordable only as a base weapon at this ceiling.
  const capped = TOWERS.tesla.cost + BRANCH_COST + TOWERS.frost.cost;
  const { frame, inputs } = playOrder(map, list, true, 'raid', capped);
  expect(frame.guns.map(({ kind, branch }) => ({ kind, branch }))).toEqual([surge, { kind: 'frost', branch: null }]);
  expect(inputs.at(-1)?.action).toMatchObject({ type: 'build', kind: 'frost' });
});

it('keeps the spending cap across income and stops between a build and its upgrade', () => {
  const map = arsenalMap(generateCellIsland(1));
  const price = TOWERS.gun.cost;
  for (const links of [false, true]) {
    const run = (limit: number) => playArsenal(map, 'gun', 'pierce', true, links, 'convoy', limit).guns;
    expect(run(price - 1)).toHaveLength(0);
    const base = run(price + BRANCH_COST - 1);
    expect(base).toHaveLength(1);
    expect(base[0].branch).toBeFalsy();
    const bought = run(price + BRANCH_COST);
    expect(bought).toHaveLength(1);
    expect(bought[0].branch).toBe('pierce');
  }
});

it('counts each island once per plan and gives every population time for its last wave', () => {
  for (const population of ['convoy', 'swarm', 'raid'] as const) {
    const rows = crossingSweep(2, 'cells', population);
    expect(rows).toHaveLength(4);
    expect(sweepLimit(population)).toBeGreaterThan(WAVES[population].length * WAVE_TICKS);
    for (const row of rows) {
      expect(row.losses).toHaveLength(WAVES[population].length);
      expect(row.wins + row.losses.reduce((a, b) => a + b, 0)).toBe(2);
    }
    expect(rows[0].guns).toBe(2 * rows[0].plan.limit!);
  }
});

it('picks the same population by seed for current islands and historical tile maps', () => {
  for (const generator of ['cells', 'tiles'] as const) {
    expect(crossingSweep(1, generator)).toEqual(crossingSweep(1, generator, populationFor(0)));
  }
});

it('ranks every ready site by its best facing, accounting for branch width and Prism', () => {
  const island = generateCellIsland(1);
  const map = arsenalMap(island);
  const { width } = island;
  const road = island.routes.flat().filter(cell => cell !== island.core);
  for (const [kind, branch] of [['laser', 'sweep'], ['mortar', 'wide']] as const) {
    const ranked = map.sites(kind, branch);
    for (const site of ranked) {
      const origin = site.cell;
      const neighbour = origin % width ? origin - 1 : origin + 1;
      const stats = towerStats(kind, origin, width, { power: -1, haste: -1, range: site.prism ? neighbour : -1 }, branch);
      const scores = ([0, 1, 2, 3] as const).map(facing => road.filter(cell =>
        inFootprint(kind, cell % width - origin % width, Math.floor(cell / width) - Math.floor(origin / width),
          stats.range, stats.minRange, facing, stats.radius)).length);
      expect(site.score).toBe(Math.max(...scores));
      expect(site.facing).toBe(scores.indexOf(site.score));
    }
    const opening = playArsenal(map, kind, branch, false, true, 'swarm').guns[0];
    const best = ranked.find(site => site.prism === map.fitsThree.has(site.cell))!;
    expect(opening).toMatchObject({ kind, branch, cell: best.cell, facing: best.facing });
    expect(opening.relics.includes('range')).toBe(best.prism);
  }
});

it('opens with a Missile, saves for its fork and repeats the same orders on retry', () => {
  const map = arsenalMap(generateCellIsland(0));
  const attempt = () => playArsenal(map, 'missile', 'warhead', false, true);
  const result = attempt();
  expect(result.guns[0]).toMatchObject({ kind: 'missile', branch: 'warhead' });
  expect(result.guns.slice(1).every(gun => gun.kind === 'gun')).toBe(true);
  expect(result.population).toBe(populationFor(0));
  expect(attempt()).toEqual(result);
});

// The older balance bands exercise the archived tile game. Record a small
// characterisation of the live battle too. Use paired before/after runs
// to review intentional changes to combat or the placement script.
it('plays the live populations through identical purchases, including a close win', () => {
  const map = arsenalMap(generateCellIsland(8));
  const read = (kind: 'laser' | 'mortar', branch: 'focus' | 'wide') =>
    (['convoy', 'swarm', 'raid'] as const).map(pop => {
      const { phase, hp, wave } = playArsenal(map, kind, branch, true, true, pop);
      return [phase, hp, wave];
    });
  expect(read('laser', 'focus')).toEqual([['won', 2, 8], ['won', 15, 8], ['won', 20, 8]]);
  expect(read('mortar', 'wide')).toEqual([['lost', 0, 6], ['won', 20, 8], ['won', 18, 8]]);
});
