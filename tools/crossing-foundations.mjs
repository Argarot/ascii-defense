/** node tools/crossing-foundations.mjs [island count] [first seed] [tesla|cannon] [trace]
 * Each row compares one family on one island against one army.
 * Trace prints all accepted commands, including second choices.
 */
import { buildSync } from 'esbuild';
import assert from 'node:assert/strict';

const count = Number(process.argv[2] ?? 16);
const start = Number(process.argv[3] ?? 832400);
const opener = process.argv[4] ?? 'tesla';
const trace = process.argv[5];
const depth = Number(process.env.DEPTH ?? 2);
const cap = Number(process.env.TOWERS ?? 3);
assert(Number.isSafeInteger(depth) && depth > 0, 'Expected a positive site count');
assert(opener === 'tesla' || opener === 'cannon');
assert(Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(start)
  && start >= 0 && start + count <= 1_000_000, 'Expected positive count and playable seeds');
assert(!trace || trace === 'trace');

const out = 'node_modules/.cache/lab/crossing-foundations.mjs';
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { generateCellIsland, populationFor, TOWERS, WAVES, BRANCH_COST } from '@ascii-defense/engine';
      export * from './packages/harness/src/lab/removal/foundations.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm', outfile: out,
});
const { generateCellIsland, populationFor, TOWERS, WAVES, BRANCH_COST, foundationBoard, playFoundation } =
  await import('../' + out);

const rows = [];
const families = Object.keys(TOWERS)
  .filter(k => opener !== 'cannon' || (k !== 'tesla' && k !== 'frost'))
  .filter(k => !process.env.FAMILY || k === process.env.FAMILY);
assert(families.length, 'No matching family');
const armies = Object.keys(WAVES);
let battles = 0;
for (let seed = start; seed < start + count; seed++) {
  const map = foundationBoard(generateCellIsland(seed), opener);
  assert(map.fee > 0 && map.fee <= BRANCH_COST);
  for (const family of families) {
    const { ready, rough } = map.candidates(family, depth);
    const better = rough[0].score > ready[0].score;
    for (const army of armies) {
      const id = { opener, seed, army, natural: army === populationFor(seed), family };
      function play(site, tail) {
        const { frame, inputs, bounty, spent } = playFoundation(map, army, family, site, tail, cap);
        battles++;
        if (trace) console.log(JSON.stringify({
          ...id, terrain: map.island.cells[site.cell], site, tail, cap, spent, bounty,
          hp: frame.hp, wave: frame.wave, reserve: frame.scrap, inputs,
        }));
        return frame.hp;
      }
      const test = site => ({
        stop: play(site, 'stop'), upgrade: play(site, 'upgrade'), repeat: play(site, 'repeat'),
      });
      const a = ready.map(test), b = rough.map(test);
      const hp = (sites, ...tails) => Math.max(...sites.flatMap(s => tails.map(t => s[t])));
      const free = hp(a, 'stop', 'upgrade');
      // Each cap covers the same base weapons. At +BRANCH_COST, paying
      // for land rules out the branch. At +fee more the player can have both.
      rows.push({
        ...id, better, upgradeNeeded: free > 0 && !hp(a, 'stop'),
        short: [free, hp(b, 'stop')],
        both: [free, hp(b, 'stop', 'upgrade')],
        long: [hp(a, 'repeat'), hp(b, 'repeat')],
        // No hindsight. Choose the top site and pay only for a strict
        // coverage improvement. Charge the fee even if this loses.
        visible: [a[0].repeat, better ? b[0].repeat : a[0].repeat],
      });
    }
  }
}

if (!trace) {
  console.log(opener, 'seeds', start, 'through', start + count - 1, 'sites per terrain', depth,
    'capped towers', cap, 'battles', battles);
  for (const sample of [rows, ...families.map(k => rows.filter(r => r.family === k))]) {
    const modes = {};
    for (const key of ['short', 'both', 'long', 'visible']) {
      const pairs = sample.map(r => r[key]);
      modes[key] = {
        readyWins: pairs.filter(([ready]) => ready).length,
        gained: pairs.filter(([ready, other]) => !ready && other).length,
        lost: pairs.filter(([ready, other]) => ready && !other).length,
      };
    }
    console.log(JSON.stringify({
      sample: sample === rows ? 'all' : sample[0].family, pairs: sample.length,
      moreCoverage: sample.filter(r => r.better).length / armies.length, ...modes,
    }));
  }
  const wins = new Set(rows.filter(r => r.long[0]).map(r => r.seed + '/' + r.army));
  const enabled = new Set(rows.filter(r => r.long[1] && !wins.has(r.seed + '/' + r.army))
    .map(r => r.seed + '/' + r.army));
  console.log('Uncapped, any second family. Matchups', count * armies.length, 'ready wins', wins.size,
    'new wins with land', enabled.size);
  console.log('Short, ready wins needing upgrade that land alone missed',
    rows.filter(r => r.upgradeNeeded && !r.short[1]).length);
  for (const key of ['short', 'both', 'long', 'visible']) {
    const natural = rows.filter(r => r.natural && !!r[key][0] !== !!r[key][1]);
    console.log(key, 'natural flips', natural.map(r => [r.seed, r.army, r.family, ...r[key]].join('/')).join(' '));
  }
}
