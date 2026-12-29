/** Compare fixed policies on identical maps. Run from the repository root.
 * node tools/crossing-arsenal.mjs [seed count] [seeded|convoy|swarm|raid|all]
 */
import { buildSync } from 'esbuild';

const count = Number(process.argv[2] ?? 160);
const mode = process.argv[3] ?? 'seeded';
if (!Number.isSafeInteger(count) || count < 1) throw new Error('Expected a positive seed count');
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { generateCellIsland, TOWERS, WAVES, populationFor } from '@ascii-defense/engine';
      export { arsenalMap, playArsenal } from './packages/harness/src/lab/crossingSweepArsenal.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-arsenal.mjs',
});
const { generateCellIsland, TOWERS, WAVES, populationFor, arsenalMap, playArsenal } =
  await import('../node_modules/.cache/lab/crossing-arsenal.mjs');

const populations = Object.keys(WAVES);
if (!['seeded', 'all', ...populations].includes(mode)) throw new Error('Unknown population ' + mode);
const islands = Array.from({ length: count }, (_, seed) => arsenalMap(generateCellIsland(seed)));
const plans = [[true, true], [false, false], [false, true]];
console.log('Wins on seeds 0 to ' + (count - 1) + ' with one scripted shopping list per column.');
if (mode === 'seeded') {
  console.log(populations.map(p => p + ' ' + islands.filter(m => populationFor(m.island.seed) === p).length).join(', '));
}
for (const population of mode === 'all' ? populations : [mode === 'seeded' ? undefined : mode]) {
  console.log('\nPopulation ' + (population ?? 'by seed') + '\n');
  console.log('| Tower | Branch | Repeat with relics | Add Gunners | Add Gunners with relics |');
  console.log('| --- | --- | ---: | ---: | ---: |');
  for (const [kind, def] of Object.entries(TOWERS)) {
    for (const branch of [{ id: null, name: 'Base' }, ...def.branches]) {
      const wins = plans.map(([repeat, link]) =>
        islands.filter(map => playArsenal(map, kind, branch.id, repeat, link, population).phase === 'won').length);
      console.log('| ' + [def.name, branch.name, ...wins].join(' | ') + ' |');
    }
  }
}
