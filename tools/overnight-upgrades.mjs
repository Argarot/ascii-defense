// node tools/overnight-upgrades.mjs [seed [family]] [--cap]
import { buildSync } from 'esbuild';

const { outputFiles } = buildSync({
  entryPoints: ['packages/harness/src/lab/overnight/upgrades.ts'],
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { armies, cap, families, measure, replay } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const args = process.argv.slice(2).filter(a => a !== '--cap');
const first = Number(args[0] ?? 82600);
const family = args[1];
const budget = process.argv.includes('--cap') ? cap : Infinity;
if (!Number.isSafeInteger(first) || first < 0 || first >= 1000000 || args.length > 2 || (family && !families.includes(family)))
  throw Error('Use a playable island code and optionally a family from ' + families.join(', '));
const size = args.length ? 1 : 24;
const subjects = family ? [family] : families;
const rows = Array.from({ length: size }, (_, i) => measure(first + i, budget, subjects)).flat();
const count = (rs, test) => rs.filter(test).length;
const signs = (rs, delta) => [1, -1].map(s => count(rs, r => delta(r) * s > 0)).join('/');
const name = r => r.seed + '/' + r.army;
const mean = (rs, fn) => (rs.reduce((sum, r) => sum + fn(r), 0) / rs.length).toFixed(1);
const win = arm => Number(arm.hp > 0);
const arms = r => r.kind === 'gun' ? [r.copy, ...r.branches] : [r.copy, r.save, ...r.branches];
console.log(first, 'through', first + size - 1, armies.join('/'), rows.flatMap(arms).length, 'battles');
console.log('Budget', budget, 'Scrap. Counts per army out of', size, 'and change pairs gained/lost.');
console.log('Family | choice | funded | wins by army | wins vs copy | HP vs copy | HP at 6 vs copy | wins vs cheap support | sole wins + first | mean spend | mean bounty');
for (const kind of subjects) {
  const rs = rows.filter(r => r.kind === kind);
  for (const [i, { choice }] of arms(rs[0]).entries()) {
    const pick = r => arms(r)[i];
    const unique = rs.filter(r => win(pick(r)) && arms(r).every((arm, j) => j === i || !win(arm)));
    console.log([kind, choice, count(rs, r => pick(r).funded),
      armies.map(a => count(rs, r => r.army === a && win(pick(r)))).join('/'),
      signs(rs, r => win(pick(r)) - win(r.copy)), signs(rs, r => pick(r).hp - r.copy.hp),
      signs(rs, r => (pick(r).hpAt6 ?? 0) - (r.copy.hpAt6 ?? 0)), signs(rs, r => win(pick(r)) - win(r.save)),
      unique.length + (unique.length ? ' ' + name(unique[0]) : ''),
      mean(rs, r => pick(r).spent), mean(rs, r => pick(r).bounty)].join(' | '));
  }
  for (const metric of ['win', 'hp', 'hpAt6']) {
    const score = metric === 'win' ? win : arm => arm[metric] ?? 0;
    const delta = r => score(r.branches[0]) - score(r.branches[1]);
    const swaps = rs.filter(r => delta(r) > 0 && rs.some(s => s.seed === r.seed && delta(s) < 0));
    const seeds = [...new Set(swaps.map(s => s.seed))];
    console.log('Sibling', metric, 'first/second', armies.map(a => signs(rs.filter(r => r.army === a), delta)).join(' '),
      'reversals on', seeds.length, 'islands', seeds.join(','));
  }
  if (size === 1 && family) for (const row of rs) for (const result of arms(row)) {
    const { inputs, ...reading } = result;
    const orders = inputs.filter(i => i.action.type !== 'start').map(({ tick, action: a }) =>
      tick + ':' + (a.kind ?? a.branch) + '@' + a.cell + (a.facing === undefined ? '' : '/' + a.facing));
    console.log(name(row), JSON.stringify({ ...reading, ...replay(row, result) }), orders.join(' '));
  }
}
