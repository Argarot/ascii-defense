/** Run from repository root. See docs/lab/brute.md for experiment details.
 * node tools/crossing-brute.mjs [experiment] [count] [first seed] [army]
 */
import { buildSync } from 'esbuild';

buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { generateCellIsland, populationFor, TICK_HZ, TOWERS, WAVES } from '@ascii-defense/engine';
      export { plans } from './packages/harness/src/lab/brute/plans.ts';
      export { board, play } from './packages/harness/src/lab/brute/policy.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-brute.mjs',
});
const { generateCellIsland, populationFor, TICK_HZ, TOWERS, WAVES, plans, board, play } =
  await import('../node_modules/.cache/lab/crossing-brute.mjs');

/** Select difficult boards by visible geometry only, before any battles.
 * Short shared roads and few sites near the junction stress the opening. */
function scarce(start) {
  const sites = [];
  for (let seed = start; seed < start + 4096; seed++) {
    const { routes: [a, b], width, cells } = generateCellIsland(seed);
    const index = a.findIndex(cell => b.includes(cell));
    const trunk = a.length - 1 - index;
    const junction = a[index];
    const options = cells.filter((kind, i) => kind === 'ready'
      && (i % width - junction % width) ** 2 + (Math.floor(i / width) - Math.floor(junction / width)) ** 2
        <= TOWERS.tesla.range ** 2).length;
    if (trunk <= 7) sites.push({ seed, trunk, options });
  }
  if (sites.length < 64) throw new Error('Not enough short common routes');
  sites.sort((a, b) => a.options - b.options || a.trunk - b.trunk || a.seed - b.seed);
  return sites.slice(0, 64).map(row => row.seed);
}

const [mode = 'starter', size = '8', offset = '0', population = 'all'] = process.argv.slice(2);
// Development failures of the preliminary controls. A deliberately biased
// sample for screening candidates cheaply, never for estimating win rates.
const hard = [1, 3, 4, 6, 13, 14, 18, 21, 27, 28, 31, 105, 151, 176, 192, 207];
const count = size === 'hard' ? hard.length : size === 'scarce' ? 64 : Number(size);
const start = Number(offset);
if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(start) || start < 0
  || start + (size === 'scarce' ? 4096 : count) > 2 ** 32
  || (size === 'hard' && start)) {
  throw new Error('Expected positive count and unsigned 32-bit seeds');
}
const traces = mode.startsWith('trace-');
const policies = plans(traces ? mode.slice(6) : mode);
const armies = Object.keys(WAVES);
if (population !== 'all' && !armies.includes(population)) throw new Error('Unknown army ' + population);
const seeds = size === 'hard' ? hard : size === 'scarce' ? scarce(start) : Array.from({ length: count }, (_, i) => start + i);
const maps = seeds.map(seed => board(generateCellIsland(seed)));
const trials = population === 'all' ? armies : [population];
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const summary = [];
let baseline;

const group = size === 'scarce' ? 'scarce sites from ' + start : 'seeds ' + start + ' to ' + (start + count - 1);
console.log(mode, 'on', trials.join('/'), size === 'hard' ? 'development misses' : group);
for (const [name, policy] of Object.entries(policies)) {
  const rows = [];
  for (const army of trials) {
    for (const map of maps) {
      const { frame, bounty, spent, waveHp, inputs } = play(map, policy, army);
      const { hp, maxHp, wave, guns } = frame;
      const idle = (frame.tick - inputs.at(-1).tick) / TICK_HZ;
      rows.push({ seed: map.island.seed, army, hp, maxHp, wave, guns: guns.length, bounty, spent, idle,
        cleanFinish: hp > 0 && waveHp[4] === hp });
      if (traces) {
        const timeline = inputs.filter(i => i.action.type === 'build').map(({ tick, action }, i) =>
          tick + '/' + action.kind + '@' + action.cell + '=' + guns[i].kills);
        console.log(name, map.island.seed, army, waveHp.join('/'), timeline.join(' '));
      }
    }
  }
  const losses = rows.filter(r => !r.hp);
  baseline ??= rows;
  const gains = rows.filter((r, i) => r.hp && !baseline[i].hp).length;
  const reversals = rows.filter((r, i) => !r.hp && baseline[i].hp).length;
  const allWon = count - new Set(losses.map(r => r.seed)).size;
  const natural = population === 'all' ? rows.filter(r => r.army === populationFor(r.seed) && r.hp).length : '-';
  const hp = mean(rows.map(r => r.hp));
  const winners = rows.filter(r => r.hp);
  const naturalMiss = losses.find(r => r.army === populationFor(r.seed));
  const line = [
    name, trials.map(army => rows.filter(r => r.army === army && r.hp).length).join('/'), allWon, natural,
    gains + '/' + reversals,
    rows.filter(r => r.hp === r.maxHp).length, rows.filter(r => r.hp && r.hp <= 8).length,
    ...['hp', 'guns', 'spent', 'bounty'].map(k => mean(rows.map(r => r[k])).toFixed(1)),
    winners.filter(r => r.cleanFinish).length,
    winners.length ? mean(winners.map(r => r.idle)).toFixed(1) : '-',
    naturalMiss?.seed ?? '-',
    losses.slice(0, 3).map(r => r.seed + ':' + r.army + ':w' + r.wave).join(' '),
  ];
  summary.push({ line, misses: losses.length, allWon, hp });
}
summary.sort((a, b) => a.misses - b.misses || b.allWon - a.allWon || b.hp - a.hp);
const perfect = summary.filter(row => !row.misses).length;
console.log(perfect, 'of', summary.length, 'lists won every trial across', summary.length * trials.length * count, 'battles');
if (summary.length > 24) console.log('Showing the 12 best records');
console.log('Policy | Wins by army | All | Natural | Gained/lost vs ' + Object.keys(policies)[0]
  + ' | Full HP | HP 1-8 | Mean HP | Towers | Cost | Bounty | Clean W6+ | Idle s | Natural miss | First losses');
for (const { line } of summary.slice(0, summary.length > 24 ? 12 : summary.length)) console.log(line.join(' | '));
