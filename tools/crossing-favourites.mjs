/** Replay every legal combination of the FIRST earned offer on the SAME encounter.
 * This is a hindsight ceiling. The script cannot tell a player which one works.
 * node tools/crossing-favourites.mjs [count] [start] [pressure] > panel.ndjson
 * node tools/crossing-favourites.mjs report panel.ndjson
 */
import { buildSync } from 'esbuild';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { PLAYABLE_TOWERS, TOWERS } from './crossing-registry.mjs';

if (process.argv[2] === 'report') {
  report(
    readFileSync(process.argv[3], 'utf8')
      .trim()
      .split('\n')
      .map((r) => JSON.parse(r)),
  );
} else {
  const count = Number(process.argv[2] ?? 4),
    start = Number(process.argv[3] ?? 71000),
    pressure = Number(process.argv[4] ?? 1.5);
  assert(
    Number.isSafeInteger(start) &&
      start >= 0 &&
      Number.isSafeInteger(count) &&
      count > 0 &&
      pressure > 0 &&
      Number.isFinite(pressure),
  );
  const out = 'node_modules/.cache/lab/favourites-' + pressure + '.mjs';
  buildSync({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      export * from './packages/harness/src/lab/forge/board.ts';
      export * from './packages/harness/src/lab/forge/encounter.ts';
      export * from './packages/harness/src/lab/forge/trial.ts';
      export {families} from './packages/harness/src/lab/forge/catalogue.ts';
    `,
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: out,
  });
  const { board, encounter, forgeTrial, families, salvage } = await import('../' + out);
  for (let seed = start; seed < start + count; seed++) {
    const map = board(seed);
    const first = salvage(seed, 0.12, 1)[0],
      second = salvage(seed + 80000, 0.12, 1)[0];
    for (const army of ['convoy', 'swarm', 'raid']) {
      const scenario = encounter(army, seed);
      // The run buys Tesla and Gunner, then Lens if the first drop is late.
      // Order stays identical through the very tick when the inventory opens.
      const samples = {};
      for (const family of families) {
        samples[family] = [null, ...first.choices, ...second.choices].map((recipe) => {
          const r = forgeTrial(
            map,
            scenario,
            {
              opening: ['tesla', 'gun'],
              repeat: ['lens'],
              salvage: [{ kills: first.kills, choices: [recipe ?? first.choices[0]] }],
              choose: () => ({
                make: { family, recipe: recipe ?? first.choices[0] },
                next: { repeat: [family] },
              }),
            },
            { pressure, inert: !recipe },
          );
          return [r.hp, r.assembled[0] ?? null, r.activations, r.kinds.length, r.kills];
        });
      }
      const ticks = new Set(
        Object.values(samples)
          .flat()
          .map((r) => r[1]),
      );
      assert.equal(ticks.size, 1, 'different play before the offer');
      console.log(
        JSON.stringify({
          seed,
          army,
          pressure,
          kills: first.kills,
          offers: [first.choices, second.choices],
          samples,
        }),
      );
    }
  }
}

function report(rows) {
  const families = Object.keys(rows[0].samples);
  const cases = new Map();
  const k = rows[0].pressure;
  const size = rows[0].offers[0].length;
  const armies = ['convoy', 'swarm', 'raid'];
  const ids = new Set();
  for (const { army, seed, pressure, offers, samples } of rows) {
    assert.equal(k, pressure);
    assert(armies.includes(army));
    assert.equal(offers.length, 2);
    for (const hand of offers) assert.equal(hand.length, size);
    assert(!ids.has(seed + '/' + army));
    ids.add(seed + '/' + army);
    assert.deepEqual(Object.keys(samples), families);
    if (!cases.has(army)) cases.set(army, []);
    const result = families.map((f) => {
      const trial = samples[f];
      assert.equal(trial.length, 1 + 2 * size);
      const hp = trial.map((r) => r[0]);
      const a = hp.slice(1, 1 + size),
        b = hp.slice(1 + size);
      return { f, bare: hp[0], first: [a[0], b[0]], best: [Math.max(...a), Math.max(...b)] };
    });
    cases.get(army).push({ seed, result });
  }
  assert.equal(new Set(rows.map((r) => r.seed)).size * armies.length, rows.length);
  console.log('Pressure', k, 'battles', rows.length * families.length * (1 + size * 2));
  const current = PLAYABLE_TOWERS;
  assert(families.every(f => !Object.hasOwn(TOWERS, f) || current.includes(f)), 'Historical roster, use the matching revision');
  assert(current.every((f) => families.includes(f)));
  console.log('Current', current);
  for (const pool of [families, current]) {
    const all = armies.flatMap((a) => cases.get(a));
    for (const a of [...armies, 'pooled']) {
      const battles = (a === 'pooled' ? all : cases.get(a)).map((b) =>
        b.result.filter((r) => pool.includes(r.f)),
      );
      const score = pool.map((f) => {
        const r = battles.map((b) => b.find((s) => s.f === f));
        const sum = (xs) => xs.filter((x) => x > 0).length;
        return {
          f,
          bare: 2 * sum(r.map((s) => s.bare)),
          first: sum(r.flatMap((s) => s.first)),
          best: sum(r.flatMap((s) => s.best)),
          flawless: r.flatMap((s) => s.best).filter((hp) => hp === 20).length,
        };
      });
      const top = (by) => score.slice().sort((x, y) => y[by] - x[by] || y.first - x.first)[0];
      const any = battles.map((b) => [0, 1].map((side) => b.filter((r) => r.best[side] > 0).map((r) => r.f)));
      const wins = any.flat().filter((w) => w.length);
      const sizes = wins.map((w) => w.length).sort((x, y) => x - y);
      const both = any.filter(([left, right]) => left.length && right.length);
      const forced = both.filter(([left, right]) => !left.some((f) => right.includes(f)));
      const reciprocal = both.filter(
        ([left, right]) => left.some((f) => !right.includes(f)) && right.some((f) => !left.includes(f)),
      );
      // Can a player name two favourites BEFORE seeing either offer,
      // and find a winner in that tiny shortlist every time?
      const pairs = pool.flatMap((x, i) =>
        pool
          .slice(i + 1)
          .map((y) => ({ x, y, score: wins.filter((ws) => ws.includes(x) || ws.includes(y)).length })),
      );
      const pair = pairs.sort((x, y) => y.score - x.score)[0];
      // Track the earlier study's Iris and an exploratory Cannon control.
      // Give both perfect choice among the four combinations to bound
      // what switching family could add. Other winners are post hoc.
      const incumbent = score.find((s) => s.f === (pool === current ? 'cannon' : 'iris'));
      const answer = {
        pool: pool.length,
        a,
        hands: 2 * battles.length,
        incumbent,
        bestBare: top('bare'),
        first: top('first'),
        fixed: top('best'),
        pair,
        flawless: battles.reduce(
          (n, b) => n + [0, 1].filter((side) => b.some((f) => f.best[side] === 20)).length,
          0,
        ),
        wins: wins.length,
        shared: both.filter(([left, right]) => left.includes(incumbent.f) && right.includes(incumbent.f))
          .length,
        median: sizes[Math.floor(sizes.length / 2)],
        both: both.length,
        reciprocal: reciprocal.length,
        forced: forced.length,
      };
      console.log(JSON.stringify(answer));
    }
  }
}
