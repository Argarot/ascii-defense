/** node tools/crossing-sweep.mjs [seed count, default 100] */
import { buildSync } from 'esbuild';

const generator = process.argv[3] ?? 'cells';
const count = Number(process.argv[2] ?? 100);
if (!Number.isSafeInteger(count) || count < 1 || !['tiles', 'cells'].includes(generator)) {
  console.error('Usage: node tools/crossing-sweep.mjs [positive integer seed count] [tiles|cells]');
  process.exit(1);
}

buildSync({
  entryPoints: ['packages/harness/src/lab/crossingSweep.ts'],
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-sweep.mjs',
});
const { crossingSweep } = await import('../node_modules/.cache/lab/crossing-sweep.mjs');
const mean = total => (total / count).toFixed(2);

console.log('The Crossing, ' + generator + ', seeds 0 through ' + (count - 1) + '. Ready sites only, no sales. Means include losses.\n');
console.log('| Plan | Wins | Losses by wave, starting at 1 | Mean Core HP | Mean Scrap left | Mean guns |');
console.log('|---|---|---|---|---|---|');
for (const row of crossingSweep(count, generator)) {
  console.log('| ' + [row.plan.name, row.wins + '/' + count, row.losses.join(', '), mean(row.hp), mean(row.scrap), mean(row.guns)].join(' | ') + ' |');
}
