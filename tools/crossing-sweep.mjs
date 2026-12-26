/** node tools/crossing-sweep.mjs [seed count, default 100] */
import { buildSync } from 'esbuild';

const count = Number(process.argv[2] ?? 100);
if (!Number.isSafeInteger(count) || count < 1) {
  console.error('Usage: node tools/crossing-sweep.mjs [positive integer seed count]');
  process.exit(1);
}

buildSync({
  entryPoints: ['packages/harness/src/lab/crossingSweep.ts'],
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-sweep.mjs',
});
const { crossingSweep } = await import('../node_modules/.cache/lab/crossing-sweep.mjs');
const mean = total => (total / count).toFixed(2);

console.log('The Crossing, seeds 0 through ' + (count - 1) + '. Ready sites only, no sales. Means include losses.\n');
console.log('| Plan | Wins | Losses by wave, starting at 1 | Mean Core HP | Mean Scrap left | Mean guns |');
console.log('|---|---|---|---|---|---|');
for (const row of crossingSweep(count)) {
  console.log('| ' + [row.plan.name, row.wins + '/' + count, row.losses.join(', '), mean(row.hp), mean(row.scrap), mean(row.guns)].join(' | ') + ' |');
}
