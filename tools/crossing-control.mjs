/** node tools/crossing-control.mjs [islands] [start] */
import { buildSync } from 'esbuild';

buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { generateCellIsland, WAVES } from '@ascii-defense/engine';
      export { board } from './packages/harness/src/lab/brute/policy.ts';
      export { controlPanel } from './packages/harness/src/lab/removal/control.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-control.mjs',
});
const { generateCellIsland, WAVES, board, controlPanel } =
  await import('../node_modules/.cache/lab/crossing-control.mjs');
const n = Number(process.argv[2] ?? 72);
const start = Number(process.argv[3] ?? 881000);
if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(start) || start < 0 || start + n > 1e6)
  throw Error('Use a positive count and six-digit playable seeds');

const openings = [2, 3];
const rows = [];
for (let seed = start; seed < start + n; seed++) {
  const map = board(generateCellIsland(seed));
  for (const army of Object.keys(WAVES)) {
    for (const pairs of openings) {
      const panel = controlPanel(map, army, pairs);
      if (!panel) continue;
      const hp = Object.fromEntries(Object.entries(panel).map(([k, v]) => [k, v.frame.hp]));
      rows.push({ seed, army, pairs, hp });
      if (n === 1) console.log(JSON.stringify({ seed, army, pairs, purchases: panel.pump.inputs,
        frost: panel.frost.inputs.at(-1), hp }));
    }
  }
}
const legal = ['empty', 'gun', 'mortar', 'surge', 'frost', 'pump', 'relay'];
function report(sample) {
  const count = predicate => sample.filter(r => predicate(r.hp)).length;
  const wins = Object.fromEntries(Object.keys(sample[0]?.hp ?? {}).map(k => [k, count(h => h[k])]));
  console.log('eligible', sample.length, 'wins', wins);
  for (const kind of ['frost', 'pump', 'relay']) {
    const damage = kind + 'Damage';
    const pure = kind === 'frost' ? 'frostSlow' : 'pumpPush';
    const unique = sample.filter(({ hp }) => hp[kind] && !hp[damage] &&
      legal.every(other => other === kind || !hp[other]));
    console.log(kind, {
      fullWinDamageLoss: count(h => h[kind] && !h[damage]),
      fullLossDamageWin: count(h => !h[kind] && h[damage]),
      ...(kind === 'relay' ? {} : {
        pureRescue: count(h => h[pure] && !h.empty),
        damageSuffices: count(h => h[kind] && h[damage] && !h[pure] && !h.empty),
      }),
      uniqueRescue: unique.length, first: unique[0]?.seed,
    });
  }
}
for (const pairs of openings) {
  for (const army of Object.keys(WAVES)) {
    console.log('pairs', pairs, army, 'of', n);
    report(rows.filter(r => r.pairs === pairs && r.army === army));
  }
}
console.log('all panels out of', n * openings.length * Object.keys(WAVES).length);
report(rows);
