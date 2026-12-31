// Optional seed prints that island's traces. "transfer" tries a frozen rule on fresh islands.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: [
    'export { generateCellIsland, populationFor, WAVES } from "@ascii-defense/engine";',
    'export { board, play } from "./packages/harness/src/lab/brute/policy.ts";',
  ].join(' ') },
  platform: 'node', format: 'esm', write: false, bundle: true,
});
const { generateCellIsland, populationFor, WAVES, board, play } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

function nearest(island, target) {
  const { width } = island;
  const d2 = i => (i % width - target % width) ** 2 + (Math.floor(i / width) - Math.floor(target / width)) ** 2;
  const sites = island.cells.flatMap((c, cell) => c === 'ready' ? [{ cell }] : []);
  sites.sort((a, b) => d2(a.cell) - d2(b.cell) || a.cell - b.cell);
  return { island, sites: () => sites }; // No range test, even for a useless site.
}

const armies = Object.keys(WAVES);
const rows = [];
const transfer = process.argv[2] === 'transfer';
const income = process.argv[2] === 'income';
const seedArg = process.argv[income ? 3 : 2];
const first = transfer ? 835000 : Number(seedArg ?? 824000);
const size = transfer ? 256 : seedArg ? 1 : 64;
const policies = { normal: {}, held: { reserveWaveIncome: true },
  six: { stop: 6 }, heldSix: { stop: 6, reserveWaveIncome: true } };
if (!Number.isInteger(first) || first < 0 || first + size > 1e6) throw Error('Enter a playable island code');
for (let seed = first; seed < first + size; seed++) {
  const island = generateCellIsland(seed);
  const { core, routes: [a, b] } = island;
  const join = nearest(island, a.find(i => b.includes(i)));
  const maps = income ? Object.fromEntries(Object.keys(policies).map(k => [k, join])) : transfer ? { join } : {
    core: nearest(island, core), west3: nearest(island, core - 3),
    road4: nearest(island, a.at(-5)), join,
    coverage: board(island),
  };
  for (const repeat of [['tesla'], ['tesla', 'cannon']]) for (const army of armies) {
    const row = { seed, army, natural: populationFor(seed) === army, list: repeat.join('+') };
    for (const [name, map] of Object.entries(maps)) {
      const { frame, inputs, waveHp, spent, bounty } = play(map, { repeat, ...policies[name] }, army);
      const { guns, hp, wave, maxHp } = frame;
      assert(guns.every((g, i) => g.kind === repeat[i % repeat.length] && !g.branch && !('relics' in g)));
      assert(!frame.foundations.length && inputs.length === guns.length + 1);
      row[name] = { hp, wave, full: hp === maxHp, won: hp > 0, spent, bounty, n: guns.length };
      if (size === 1) console.log(row.list, army, name, waveHp.join('/'), spent, bounty,
        inputs.filter(i => i.action.type === 'build').map(i => i.tick + '@' + i.action.cell).join(' '));
    }
    rows.push(row);
  }
}
const count = (rs, pred) => rs.filter(pred).length;
const cases = rs => rs.filter(r => r.natural).slice(0, 3).map(r => r.seed + '/' + r.army).join(',');
console.log(first, size, 'islands,', rows.length * (income ? 4 : transfer ? 1 : 5), 'battles,', armies.join('/'));
if (income) {
  for (const list of new Set(rows.map(r => r.list))) {
    const sample = rows.filter(r => r.list === list);
    for (const [paid, held] of [['normal', 'held'], ['six', 'heldSix']]) {
      const wins = key => armies.map(a => count(sample, r => r.army === a && r[key].won));
      console.log(list, paid, wins(paid), held, wins(held), {
        lost: count(sample, r => r[paid].won && !r[held].won),
        gained: count(sample, r => !r[paid].won && r[held].won),
      });
    }
  }
} else if (transfer) {
  const selected = rows.filter(r => r.list === (r.army === 'convoy' ? 'tesla+cannon' : 'tesla'));
  for (const list of ['tesla', 'tesla+cannon', 'forecast']) {
    const sample = list === 'forecast' ? selected : rows.filter(r => r.list === list);
    const wins = sample.filter(r => r.join.won);
    console.log(list, {
      wins: wins.length, byArmy: armies.map(a => count(wins, r => r.army === a)),
      natural: count(wins, r => r.natural), full: count(wins, r => r.join.full),
      all: size - new Set(sample.filter(r => !r.join.won).map(r => r.seed)).size,
      meanTowers: sample.reduce((sum, r) => sum + r.join.n, 0) / sample.length,
      firstNaturalLoss: cases(sample.filter(r => !r.join.won)),
    });
  }
} else compareSites();

function compareSites() {
  console.log('list | site | wins | by army | all three | natural | full HP | site only | coverage only | mean towers/spent/bounty | natural site only | natural coverage only');
  for (const list of new Set(rows.map(r => r.list))) {
    const rs = rows.filter(r => r.list === list);
    for (const site of ['core', 'west3', 'road4', 'join', 'coverage']) {
      const wins = rs.filter(r => r[site].won);
      const gained = wins.filter(r => !r.coverage.won);
      const lost = rs.filter(r => !r[site].won && r.coverage.won);
      const all = size - new Set(rs.filter(r => !r[site].won).map(r => r.seed)).size;
      const means = ['n', 'spent', 'bounty'].map(k => (rs.reduce((s, r) => s + r[site][k], 0) / rs.length).toFixed(1));
      console.log([list, site, wins.length, armies.map(a => count(wins, r => r.army === a)).join('/'), all,
        count(wins, r => r.natural), count(wins, r => r[site].full), gained.length, lost.length,
        means.join('/'), cases(gained), cases(lost)].join(' | '));
    }
  }
}
