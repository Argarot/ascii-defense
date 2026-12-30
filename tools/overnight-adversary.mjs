// From the repository root, run without arguments for the held-out panel.
// Supply one island code to print live commands, or "repeater" for Forge only.
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: [
    'export { measure, armies } from "./packages/harness/src/lab/overnight/adversary.ts";',
    'export { measureRepeater } from "./packages/harness/src/lab/overnight/adversaryForge.ts";',
  ].join(' ') },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { armies, measure, measureRepeater } = await import('data:text/javascript;base64,' +
  Buffer.from(outputFiles[0].contents).toString('base64'));

const [seed, ...rest] = process.argv.slice(2);
const onlyForge = seed === 'repeater';
if (rest.length || (seed !== undefined && !onlyForge && !/^\d{1,6}$/.test(seed)))
  throw Error('Expected one island code, repeater, or no arguments');
const start = Number(onlyForge ? 82600 : seed ?? 82600);
const size = seed === undefined || onlyForge ? 24 : 1;
const seeds = Array.from({ length: size }, (_, i) => start + i);
const rows = onlyForge ? [] : seeds.flatMap(measure);
const plans = ['repeat', 'support', 'surge', 'forecast'];
const count = (items, f) => items.filter(f).length;
const mean = (items, f) => items.length ? +(items.reduce((s, x) => s + f(x), 0) / items.length).toFixed(1) : null;
const cases = items => items.map(r => r.seed + '/' + r.army).join(' ');

if (seed !== undefined && !onlyForge) {
  for (const row of rows) for (const plan of ['repeat', 'support', 'surge']) {
    const { inputs, ...outcome } = row[plan];
    console.log(row.seed, row.army, row.natural ? 'natural' : 'forced', plan, outcome);
    console.log(inputs.map(({ tick, action: a }) => a.type === 'start' ? 'start' :
      tick + '/' + (a.kind ?? a.branch) + '@' + a.cell).join(' '));
  }
} else if (!onlyForge) {
  console.log(start, 'to', start + size - 1, 'inclusive,', rows.length, 'matches,', rows.length * 3,
    'battles. Forecast reuses support on Convoy and repeat elsewhere.');
  console.table(plans.map(plan => {
    const wins = rows.filter(r => r[plan].won);
    const fights = rows.map(r => r[plan]);
    const second = fights.filter(f => f.second !== undefined);
    return {
      plan, ...Object.fromEntries(armies.map(a => [a, count(wins, r => r.army === a)])),
      wins: wins.length, natural: count(wins, r => r.natural),
      allThree: size - new Set(rows.filter(r => !r[plan].won).map(r => r.seed)).size,
      full: count(wins, r => r[plan].full), noLossAfter6Launch: count(wins, r => r[plan].hpAt6 === r[plan].hp),
      meanHp: mean(fights, f => f.hp), meanTowers: mean(fights, f => f.towers),
      meanSpent: mean(fights, f => f.spent), meanBounty: mean(fights, f => f.bounty),
      second: second.length, meanSecondTick: mean(second, f => f.second),
    };
  }));
  console.log('Support losses', cases(rows.filter(r => !r.support.won)));
  for (const plan of ['repeat', 'surge', 'forecast']) {
    const gained = rows.filter(r => r[plan].won && !r.support.won);
    const lost = rows.filter(r => !r[plan].won && r.support.won);
    console.log(plan, 'instead of support. Gained', gained.length, cases(gained), 'lost', lost.length, cases(lost));
    console.table(armies.map(army => {
      const group = rows.filter(r => r.army === army);
      return { army, higherHp: count(group, r => r[plan].hp > r.support.hp),
        lowerHp: count(group, r => r[plan].hp < r.support.hp) };
    }));
  }
}

if (seed === undefined || onlyForge) {
  const panel = seeds.flatMap(measureRepeater);
  console.log('Forge, Repeater on first recovery. Glass and Dust withheld.', panel.length * 2, 'battles.');
  console.table(['plain', 'gas'].map(id => {
    const fights = panel.map(r => r[id]);
    return {
      id, ...Object.fromEntries(armies.map(a => [a, count(panel, r => r.army === a && r[id].won)])),
      wins: count(fights, f => f.won), full: count(fights, f => f.hp === 20),
      meanHp: mean(fights, f => f.hp), meanCopies: mean(fights, f => f.kinds.length - 2),
      meanSpent: mean(fights, f => f.spent), meanBounty: mean(fights, f => f.bounty),
      meanActivations: mean(fights, f => f.activations),
    };
  }));
  const gained = panel.filter(r => r.gas.won && !r.plain.won);
  const lost = panel.filter(r => !r.gas.won && r.plain.won);
  const failed = panel.filter(r => !r.gas.won && !r.plain.won);
  console.log('Grip + Gas gained', gained.length, cases(gained), 'lost', lost.length, cases(lost),
    'both failed', failed.length, cases(failed));
  for (const row of [gained[0], lost[0], failed[0]].filter(Boolean)) {
    console.log(row.seed, row.army, 'offer tick', row.gas.assembled[0]);
    for (const id of ['plain', 'gas']) {
      const { hp, firstLeak, tick, kinds, times, sites } = row[id];
      console.log(id, { hp, firstLeak, tick }, kinds.map((k, i) => times[i] + '/' + k + '@' + sites[i]).join(' '));
    }
  }
}
