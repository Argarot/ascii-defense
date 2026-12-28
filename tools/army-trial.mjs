/** node tools/army-trial.mjs start count schedule purse links group HP split signal population ammo wait press
 * Pure lab. Runs all three populations on each island. Rows are JSONL so
 * they can also be grouped by seed for a matched comparison. */
import { buildSync } from 'esbuild';

const [start = '0', count = '4', schedule = 'escort', purse = '60', links = 'none',
  group = 'short', strength = '1', split = '0', signal = '0', only = 'all', ammo = '3', wait = '0',
  press = 'single'] = process.argv.slice(2);
const bundled = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/harness/src/lab/armies/positions.ts';
      export * from './packages/harness/src/lab/armies/trial.ts';
      export { armies } from './packages/harness/src/lab/armies/formations.ts';
    `,
  }, bundle: true, platform: 'node', format: 'esm', write: false,
});
const { board, bases, branch, armies, trial, spec } =
  await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64'));

const all = bases.concat(Object.keys(branch));
const plans = all.map(w => [w]);
const mixes = [
  ['gun', 'mortar', 'tesla', 'laser', 'press', 'cannon', 'pump', 'patrol'],
  ['gun', 'tesla', 'pump'], ['cannon', 'mortar'], ['pump', 'mortar'],
  ['press', 'siege'], ['crimp', 'siege'], ['siege', 'crimp'], ['press', 'gun'],
  ['gun', 'cannon'], ['rotary', 'tesla'], ['press', 'patrol'], ['pump', 'laser'],
  ['rotary', 'press'], ['chill', 'cannon'], ['mortar', 'gun'], ['patrol', 'gun'],
];
plans.push(...mixes);
if (group === 'pairs' || group === 'review') {
  for (const a of all) for (const b of all) {
    if (a !== b && !plans.some(p => p.length === 2 && p[0] === a && p[1] === b)) plans.push([a, b]);
  }
}
if (group === 'base') {
  plans.length = 0;
  plans.push([], ...bases.map(x => [x]), ['gun', 'gun'], ['press', 'press'], ['mortar', 'gun']);
}
const single = group === 'base';
const names = ['base', 'short', 'pairs', 'review'].includes(group) ? plans.map(p => p.join('+')) : group.split(',');
// Freeze these challenges before evaluating a fresh set of islands. A colon
// separates the opening purchases from the sequence repeated thereafter.
if (group === 'review') names.push(
  'press+press:tesla', 'press+press:gun', 'press+press:laser',
  'tesla+press:tesla', 'patrol+patrol+laser', 'cannon+laser+press',
  'cannon+laser+siege', 'cannon+press+mortar', 'cannon+press+pump',
  'siege+tesla+press', 'cannon+press+mortar:rotary', 'laser:rotary+gun',
  'laser+press:pump', 'cannon+mortar+press', 'cannon+mortar+press+cannon:mortar',
  'laser+cannon+cannon:mortar', 'cannon+mortar+press+mortar+rotary', 'cannon+press+gun+cannon:rotary',
  'cannon+mortar+press+laser:rotary', 'laser+press+pump+pump:gun+pump', 'gun:cannon',
  'gun+gun:cannon', 'gun+gun+gun:cannon', 'laser+gun:gun',
  'gun:laser', 'gun+gun:laser', 'rivet+press:laser',
  'rivet+press:pump', 'laser+press:rotary',
);
const orders = names.map(name => {
  const pieces = name.split(':');
  if (pieces.length > 2) throw new Error('Only one opening prefix per order');
  const repeat = pieces.pop().split('+');
  if (single) return name ? repeat : [];
  const opening = pieces.length ? pieces[0].split('+') : [];
  if (opening.length >= 40) throw new Error('Trial order exceeds 40 purchases');
  return Array.from({ length: 40 }, (_, i) => opening[i] ?? repeat[(i - opening.length) % repeat.length]);
});
if (process.argv.length > 15 || !['single', 'twin'].includes(press) ||
    (only !== 'all' && !armies.includes(only)) || !['0','1','2','shield'].includes(signal) ||
    ![start, count, purse, split, ammo, wait].every(s => Number.isSafeInteger(+s) && +s >= 0) ||
    !+count || !+ammo || !Number.isSafeInteger(+start + +count) ||
    !['live','march','escort','ramp'].includes(schedule) || !['all','none','range','power','haste'].includes(links) ||
    !(+strength > 0 && Number.isFinite(+strength)) || orders.some(p => p.some(x => !all.includes(x)))) {
  throw new Error('Invalid trial arguments');
}
for (let seed = +start; seed < +start + +count; seed++) {
  const map = board(seed);
  for (const pop of (only === 'all' ? armies : [only])) for (const [i, plan] of orders.entries()) {
    const budget = single ? plan.reduce((v, w) => v + spec[w].cost, 0) : undefined;
    const rules = { links, schedule, purse: +purse, waves: single ? 1 : 8, budget, strength: +strength, split: +split,
      signal: signal === 'shield' ? signal : +signal, ammo: +ammo, wait: +wait, twin: press === 'twin' };
    const result = trial(map, pop, plan, rules);
    console.log(JSON.stringify({ seed, pop, plan: names[i], ...rules, ...result }));
  }
}
