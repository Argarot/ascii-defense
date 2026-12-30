/** node tools/crossing-commitment.mjs [islands] [start]
 * Use 1 821021 for the fixed-site replay and four sites per follow-up. */
import { buildSync } from 'esbuild';

const { outputFiles } = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { generateCellIsland, populationFor, TICK_HZ } from '@ascii-defense/engine';
      export { arsenalMap, playOrder } from './packages/harness/src/lab/crossingSweepArsenal.ts';
      export { plans, price } from './packages/harness/src/lab/removal/orders.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { generateCellIsland, populationFor, TICK_HZ, arsenalMap, playOrder, plans, price } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const siege = process.argv[2] === 'siege';
const n = siege ? 1 : Number(process.argv[2] ?? 24);
const start = Number(process.argv[3] ?? 821008);
if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(start) || start < 0 || start + n > 1e6)
  throw Error('Use a positive count and six-digit playable seeds');

const surge = { kind: 'tesla', branch: 'surge' };
const deep = { kind: 'frost', branch: 'deep' };
const total = p => 2 * price(surge) + (p ? price(p) : 0);
const name = p => p ? p.branch ?? p.kind : 'stop';
// Fixed lists stop after one follow-up. Only include fully affordable branches at each cap.
const choices = [null, ...plans().filter(p => !p.opening.length).map(p => p.repeat)].filter(p => total(p) <= 425);
const run = (map, order) => playOrder(map, order, false, 'convoy', 425);

if (siege) {
  // A discovered counterexample to judging a specialisation by its opener.
  const map = arsenalMap(generateCellIsland(821275));
  console.log(map.island.seed, 'Mortar site | base / wide / siege HP');
  for (const [cell, facing] of [[478, 0], [435, 1], [406, 1]]) {
    const fixed = { ...map, sites: (kind, branch) => kind === 'mortar'
      ? [{ cell, facing, prism: false }] : map.sites(kind, branch) };
    const hp = [null, 'wide', 'siege'].map(branch => {
      const order = [surge, surge, deep, { kind: 'mortar', branch }];
      const { frame } = playOrder(fixed, order, false);
      if (frame.guns[3]?.branch !== branch) throw Error('Did not reach the Mortar choice');
      return frame.hp;
    });
    console.log(cell, facing === 0 ? 'east' : 'south', hp);
  }
} else compare();

function compare() {
  const rows = [];
  for (let seed = start; seed < start + n; seed++) {
    const map = arsenalMap(generateCellIsland(seed));
    const first = run(map, [deep, surge, surge]).frame;
    const hp = {};
    let committed = false;
    for (const p of choices) {
      const result = run(map, p ? [surge, surge, p] : [surge, surge]);
      if (!p) committed = result.frame.guns.filter(g => g.branch === 'surge').length === 2;
      hp[name(p)] = result.frame.hp;
      if (n === 1 && p?.branch === 'deep') replay(map, result, first);
    }
    rows.push({ seed, hp, committed, first: first.hp });
  }
  const seeds = predicate => rows.filter(predicate).map(r => r.seed).join(', ') || 'none';
  console.log('Convoy without links, islands', start, 'through', start + n - 1);
  console.log('Did not complete both Surges (included)', seeds(r => !r.committed));
  for (const cap of [420, 425]) {
    const affordable = choices.filter(p => total(p) <= cap);
    console.log('Cap', cap, 'Scrap');
    console.log('Follow-up | planned spend | wins | only winner on islands');
    for (const p of affordable) {
      const wins = rows.filter(r => r.hp[name(p)]).length;
      const unique = seeds(r => r.hp[name(p)] && affordable.every(q => p === q || !r.hp[name(q)]));
      console.log([name(p), total(p), wins, unique].join(' | '));
    }
  }
  console.log('Deep first wins', rows.filter(r => r.first).length, 'of', n, '(reselect sites)');
  console.log('Moving Deep last gained', seeds(r => !r.first && r.hp.deep), 'lost', seeds(r => r.first && !r.hp.deep));
}

function replay(map, { frame, inputs }, first) {
  console.log('Natural army', populationFor(map.island.seed), '| forced Convoy, Deep last', frame.hp, 'HP');
  for (const { tick, action } of inputs) console.log(tick / TICK_HZ + 's', action.kind ?? action.branch ?? action.type, action.cell ?? '');
  if (frame.guns[2]?.branch !== 'deep') return;
  const [a, b, c] = frame.guns.map(g => g.cell);
  // playOrder requests a site once per funded tower. Keep the final cells while changing buy order.
  function fixed(order, cells) {
    let next = 0;
    function sites(kind, branch) {
      const cell = cells[next++];
      return map.sites(kind, branch).filter(s => s.cell === cell);
    }
    return run({ ...map, sites }, order).frame.hp;
  }
  console.log('Same sites, Deep first / second / last HP',
    fixed([deep, surge, surge], [c, a, b]), fixed([surge, deep, surge], [a, c, b]), frame.hp);
  if (first.guns[2]?.branch === 'surge') {
    const [frost, one, two] = first.guns.map(g => g.cell);
    console.log('Deep-first sites', frost, one, two, 'first / last HP', first.hp,
      fixed([surge, surge, deep], [one, two, frost]));
  }
  console.log('After two Surges, four highest ranked ready sites per follow-up (cell=HP)');
  for (const p of choices.filter(Boolean)) {
    const sites = map.sites(p.kind, p.branch).filter(s => !s.prism && s.cell !== a && s.cell !== b).slice(0, 4);
    console.log(name(p), sites.map(({ cell }) => cell + '=' + fixed([surge, surge, p], [a, b, cell])).join(' '));
  }
}
