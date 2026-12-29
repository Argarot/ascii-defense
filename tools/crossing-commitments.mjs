/** Compare first winning prefixes or replay precommitted shopping lists.
 * No tuning hooks, random shop or simulated Forge. Holdout with no lists
 * tests the army-dependent repeats. T/F buy Surge/Shards, t/f buy bases.
 * node tools/crossing-commitments.mjs [count] [start] > trials.ndjson
 * node tools/crossing-commitments.mjs holdout [count] [start] [TFTF TTFF ...] > trials.ndjson
 * node tools/crossing-commitments.mjs report trials.ndjson
 */
import { buildSync } from 'esbuild';
import { readFileSync } from 'node:fs';

buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export {
        generateCellIsland, populationFor, TICK_HZ, TOWERS, WAVES, START_SCRAP, WAVE_INCOME, BRANCH_COST, MAX_HP,
      } from '@ascii-defense/engine';
      export { arsenalMap, playArsenal, playOrder } from './packages/harness/src/lab/crossingSweepArsenal.ts';
    `,
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-commitments.mjs',
});
const {
  generateCellIsland, populationFor, TICK_HZ, TOWERS, WAVES, START_SCRAP, WAVE_INCOME, BRANCH_COST, MAX_HP,
  arsenalMap, playArsenal, playOrder,
} = await import('../node_modules/.cache/lab/crossing-commitments.mjs');

const armies = Object.keys(WAVES);
const available = Object.keys(TOWERS);
const families = process.env.FAMILY ? [process.env.FAMILY] : available;
if (!families.every((f) => available.includes(f))) throw Error('Unknown FAMILY');
const choices = (family) => ['base', ...TOWERS[family].branches.map((b) => b.id)];
const key = (family, branch) => family + '/' + branch;

function trial(map, army, linked) {
  const runs = {};
  let battles = 0;
  for (const family of families) {
    const { cost } = TOWERS[family];
    for (const id of choices(family)) {
      const branch = id === 'base' ? null : id;
      const name = key(family, id);
      runs[name] = null;
      // Stop at the first successful receipt. Buying more can change
      // targeting, kills and income. Binary search would be unsound.
      let limit = cost,
        upgradeNext = !!branch;
      for (;;) {
        const f = playArsenal(map, family, branch, true, linked, army, limit);
        battles++;
        const upgraded = f.guns.filter((g) => g.branch).length;
        const spend = f.guns.length * cost + upgraded * BRANCH_COST;
        if (spend > limit) throw Error('Shopping list exceeded limit');
        if (f.phase === 'won') {
          runs[name] = { spend, upgraded, count: f.guns.length, hp: f.hp, reserve: f.scrap };
          break;
        }
        // No more affordable commands. The next ceiling cannot change
        // anything before the breach, even if the budget is unlimited.
        if (spend < limit) break;
        limit += upgradeNext ? BRANCH_COST : cost;
        upgradeNext = !!branch && !upgradeNext;
      }
    }
  }
  return { seed: map.island.seed, army, linked, battles, runs };
}

const items = {
  T: { kind: 'tesla', branch: 'surge' },
  F: { kind: 'frost', branch: 'shards' },
  t: { kind: 'tesla', branch: null },
  f: { kind: 'frost', branch: null },
};

// The two-list rule reads the army once. Explicit strings instead precommit
// the entire list, including branches, before drawing an island or an army.
function holdout(map, army, linked, plans) {
  const seed = map.island.seed;
  const natural = populationFor(seed) === army;
  function run(plan, list, cap, repeat) {
    const { frame: f, inputs, hpAt6 } = playOrder(map, list, linked, army, cap, repeat);
    const spent = f.guns.reduce((s, g) => s + TOWERS[g.kind].cost + (g.branch ? BRANCH_COST : 0), 0);
    const last = inputs.findLast(({ action }) => action.type === 'build' || action.type === 'specialise');
    if (!last || spent > cap) throw Error('Invalid purchases on seed ' + seed);
    const order = f.guns.map((g) => {
      const code = Object.keys(items).find((k) => items[k].kind === g.kind && items[k].branch === g.branch);
      if (!code) throw Error('Unexpected purchase on seed ' + seed);
      return code;
    }).join('');
    console.log(JSON.stringify({
      seed, army, natural, linked, plan, order, spent, win: f.phase === 'won', hp: f.hp, hpAt6,
      cells: f.guns.map((g) => g.cell), relics: f.relics,
      reserve: f.scrap, lastBuy: last.tick / TICK_HZ, end: f.tick / TICK_HZ, idle: (f.tick - last.tick) / TICK_HZ,
    }));
  }
  if (plans.size) {
    for (const [name, list] of plans) run(name, list, Infinity);
  } else {
    const item = army === 'convoy' ? items.T : items.F;
    for (const cap of [620, Infinity]) {
      run('repeat-' + cap, [], cap, item);
      run('base-' + cap, [], cap, { ...item, branch: null });
    }
  }
}

const mode = process.argv[2];
if (mode !== 'report') {
  const fixed = mode === 'holdout';
  const count = Number(fixed ? process.argv[3] ?? 128 : mode ?? 16);
  const start = Number(fixed ? process.argv[4] ?? 853000 : process.argv[3] ?? 2048);
  const plans = new Map();
  if (fixed) {
    for (const code of process.argv.slice(5)) {
      if (!/^[TFtf]+$/.test(code) || plans.has(code)) throw Error('Expected distinct lists of T, F, t or f');
      plans.set(code, Array.from(code, (c) => items[c]));
    }
  }
  if (!Number.isSafeInteger(count) || count <= 0 || !Number.isSafeInteger(start) || start < 0)
    throw Error('Expected count > 0 and start >= 0');
  for (let seed = start; seed < start + count; seed++) {
    const map = arsenalMap(generateCellIsland(seed));
    for (const army of armies) {
      for (const linked of [false, true]) {
        if (fixed) holdout(map, army, linked, plans);
        else console.log(JSON.stringify(trial(map, army, linked)));
      }
    }
  }
} else {
  const results = readFileSync(process.argv[3], 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  console.log({ start: START_SCRAP, wave: WAVE_INCOME, branch: BRANCH_COST });
  if (results[0].plan) reportHoldout(results);
  else {
    console.log('Battles', results.reduce((n, r) => n + r.battles, 0));
    report(results);
  }
}

function reportHoldout(rows) {
  const plans = new Set(rows.map((r) => r.plan));
  const seeds = new Set(rows.map((r) => r.seed));
  const keys = new Set(rows.map((r) => [r.seed, r.army, r.linked, r.plan].join('/')));
  if (keys.size !== rows.length || keys.size !== seeds.size * armies.length * 2 * plans.size ||
    rows.some((r) => !r.plan || !armies.includes(r.army) || typeof r.linked !== 'boolean'))
    throw Error('Expected both modes on each army, seed and plan exactly once');
  console.log('Battles', rows.length, 'islands', seeds.size, 'wins by army in order', armies);
  for (const plan of plans) {
    for (const linked of [false, true]) {
      const sample = rows.filter((r) => r.plan === plan && r.linked === linked);
      const wins = sample.filter((r) => r.win);
      // Conventional median, including the midpoint of an even sample.
      const middle = (field) => {
        const values = wins.map((r) => r[field]).sort((a, b) => a - b);
        const mid = Math.floor(values.length / 2);
        if (!values.length) return '-';
        return values.length % 2 ? values[mid] : Number(((values[mid - 1] + values[mid]) / 2).toFixed(3));
      };
      console.log(plan, linked ? 'linked' : 'unlinked', {
        wins: wins.length, cases: sample.length,
        byArmy: armies.map((army) => wins.filter((r) => r.army === army).length),
        naturalWins: wins.filter((r) => r.natural).length,
        fullHealth: wins.filter((r) => r.hp === MAX_HP).length,
        medianWin: {
          spent: middle('spent'), reserve: middle('reserve'), lastBuy: middle('lastBuy'), idle: middle('idle'),
        },
        latestWinBuy: wins.length ? Math.max(...wins.map((r) => r.lastBuy)) : '-',
        firstLosses: sample.filter((r) => !r.win).slice(0, 3).map((r) => [r.seed, r.army]),
      });
    }
  }
}

function median(xs) {
  return xs.length ? xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] : '-';
}

function report(rows) {
  const cases = new Set(rows.map((r) => r.seed));
  const paired = new Map(rows.map((r) => [[r.seed, r.army, r.linked].join('/'), r]));
  if (paired.size !== rows.length || paired.size !== cases.size * armies.length * 2)
    throw Error('Expected both modes on each army and seed exactly once');
  const cost = (r, name) => r.runs[name]?.spend ?? Infinity;
  for (const linked of [false, true]) {
    const sample = rows.filter((r) => r.linked === linked);
    const solos = sample.filter((r) => Object.values(r.runs).some((w) => w?.count === 1));
    console.log(
      'Links',
      linked,
      'cases',
      sample.length,
      'solo wins',
      solos.length,
      'by army',
      armies.map((a) => solos.filter((r) => r.army === a).length),
    );
    if (sample.some((r) => !families.every((f) => choices(f).every((id) => key(f, id) in r.runs))))
      throw Error('Incomplete trial. Check FAMILY or regenerate the full panel.');
    for (const family of families) {
      const options = choices(family).map((id) => key(family, id));
      const w = sample.filter((r) => options.some((o) => r.runs[o]));
      const policies = options.map((o) => w.filter((r) => r.runs[o]).length);
      const unique = options.map(
        (o) => w.filter((r) => options.every((other) => o === other || cost(r, o) < cost(r, other))).length,
      );
      const funded = options.map(
        (o) =>
          w.filter(
            (r) =>
              r.runs[o]?.upgraded && options.every((other) => o === other || cost(r, o) < cost(r, other)),
          ).length,
      );
      console.log(
        family,
        choices(family).join('/'),
        'any',
        w.length,
        'wins',
        policies,
        'cheapest',
        unique,
        'paid',
        funded,
      );
    }
    const all = Object.keys(sample[0].runs);
    const bare = families.map((f) => key(f, 'base'));
    const cheapest = (r, opts) => Math.min(...opts.map((o) => cost(r, o)));
    for (const pack of [sample, ...armies.map((a) => sample.filter((r) => r.army === a))]) {
      const wins = pack.filter((r) => Number.isFinite(cheapest(r, all)));
      const leaders = all.map((o) => [o, wins.filter((r) => cost(r, o) === cheapest(r, all)).length]);
      const front = leaders.sort((a, b) => b[1] - a[1]).slice(0, 5);
      console.log(
        pack.length === sample.length ? 'All' : pack[0].army,
        'winners',
        wins.length,
        'base median',
        median(pack.map((r) => cheapest(r, bare))),
        'any median',
        median(pack.map((r) => cheapest(r, all))),
        'branch cheaper than all bases',
        wins.filter((r) => cheapest(r, all) < cheapest(r, bare)).length,
        'leaders including ties',
        front,
      );
    }
    if (linked) {
      for (const family of families) {
        const opts = choices(family).map((id) => key(family, id));
        const diff = [];
        let gained = 0,
          lost = 0;
        for (const r of sample) {
          const a = cheapest(paired.get([r.seed, r.army, false].join('/')), opts);
          const b = cheapest(r, opts);
          if (a === Infinity && b < Infinity) gained++;
          else if (b === Infinity && a < Infinity) lost++;
          else if (Number.isFinite(a)) diff.push(a - b);
        }
        console.log(
          'Links',
          family,
          'gained',
          gained,
          'lost',
          lost,
          'both won',
          diff.length,
          'median saving',
          median(diff),
        );
      }
    }
  }
}
