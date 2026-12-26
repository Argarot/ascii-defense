/** Compare simple buying policies on identical maps. Run from the repository root. */
import { buildSync } from 'esbuild';

const count = Number(process.argv[2] ?? 160);
if (!Number.isSafeInteger(count) || count < 1) throw new Error('Expected a positive seed count');
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export { Battle, BRANCH_COST, TICK_HZ, generateCellIsland, TOWERS } from '@ascii-defense/engine';",
  },
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-arsenal.mjs',
});
const { Battle, BRANCH_COST, TICK_HZ, generateCellIsland, TOWERS } =
  await import('../node_modules/.cache/lab/crossing-arsenal.mjs');

function rank(seed) {
  const island = generateCellIsland(seed);
  const { width, routes } = island;
  const distance = (i, j) => (i % width - j % width) ** 2 +
    (Math.floor(i / width) - Math.floor(j / width)) ** 2;
  const cells = island.cells.flatMap((c, i) => c === 'ready' ? [i] : []);
  // This intentionally simple policy counts the shared road twice, including the destination.
  const road = routes.flat();
  const sites = {};
  for (const [kind, { range, minRange }] of Object.entries(TOWERS)) {
    const score = i => road.filter(j => distance(i, j) <= range ** 2 && distance(i, j) >= minRange ** 2).length;
    sites[kind] = cells.map(i => [i, score(i)]).sort((a, b) => b[1] - a[1]).map(([i]) => i);
  }
  return { island, sites, distance };
}

function play({ island, sites, distance }, kind, branch, repeat, link) {
  const battle = new Battle(island);
  const busy = new Set();
  function order(action) {
    const error = battle.command(action);
    if (error) throw new Error(error + ' on seed ' + island.seed);
  }
  const interval = 2 * TICK_HZ;
  for (let tick = 0; tick < 250 * TICK_HZ; tick += interval) {
    const frame = battle.snapshot();
    if (frame.phase === 'lost' || frame.phase === 'won') return frame.phase === 'won';
    let cash = frame.scrap;
    while (cash > 0) {
      const upgrade = !busy.size || repeat;
      const weapon = upgrade ? kind : 'gun';
      const cost = TOWERS[weapon].cost + (upgrade ? BRANCH_COST : 0);
      if (cash < cost) break;
      const cell = sites[weapon].find(i => !busy.has(i));
      if (cell === undefined) break;
      order({ type: 'build', kind: weapon, cell });
      if (upgrade) order({ type: 'specialise', branch, cell });
      cash -= cost;
      if (!busy.size && link) {
        const spare = sites[weapon].filter(i => i !== cell && distance(i, cell) <= 2).reverse();
        for (const relic of ['power', 'haste', 'range']) {
          if (!spare.length) break;
          const next = spare.shift();
          order({ type: 'relic', relic, cell: next });
          busy.add(next);
        }
      }
      busy.add(cell);
    }
    if (tick === 0) order({ type: 'start' });
    for (let i = 0; i < interval; i++) battle.step();
  }
  throw new Error('Battle did not finish on seed ' + island.seed);
}

const islands = Array.from({ length: count }, (_, seed) => rank(seed));
const plans = [[true, true], [false, false], [false, true]];
console.log('Wins on seeds 0 to ' + (count - 1) + ' with one scripted shopping list per column.');
console.log('| Tower | Branch | Repeat with relics | Add Gunners | Add Gunners with relics |');
console.log('| --- | --- | ---: | ---: | ---: |');
for (const [kind, def] of Object.entries(TOWERS)) {
  for (const branch of def.branches) {
    const wins = plans.map(([repeat, link]) =>
      islands.filter(map => play(map, kind, branch.id, repeat, link)).length);
    console.log('| ' + [def.name, branch.name, ...wins].join(' | ') + ' |');
  }
}
