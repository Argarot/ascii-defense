// Pair the same field with two real draws, one for each supply level.
// The buyer cannot inspect this matching key. It sees the normal v5 clues.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { abundant } from '../forge.mjs';
import { rng } from '../rng.mjs';
import { act, start, encode, decode } from '../replay.mjs';
import { finish, createBattle } from '../simulation.mjs';
import { island } from '../islands.mjs';
import { engineer } from './engineer.mjs';
import { blind } from './rival.mjs';

const { plan } = JSON.parse(readFileSync(new globalThis.URL('../evidence/finals.json', import.meta.url)));
assert.equal(plan.starter, 'escapement');
const policies = ['engineer', 'trained', 'matched'];
const groups = ['full', 'limited'];
const stocked = draw => abundant({ wave: 2, config: { version: 5 }, draw }).includes(plan.starter);
function pair(seed) {
  const roll = rng(seed, 'stock-pair-v5');
  const draw = 100000 + Math.floor(roll() * 800000);
  const direction = roll() < .5 ? 1 : -1;
  const full = stocked(draw);
  for (let gap = 1; gap <= 100; gap++) {
    for (const other of [draw + direction * gap, draw - direction * gap]) {
      if (stocked(other) !== full) return {
        seed, army: seed + 1000, original: draw,
        full: full ? draw : other, limited: full ? other : draw,
      };
    }
  }
  throw Error('No matching draw');
}

// Freeze all draw assignments before playing anything.
const fields = Array.from({ length: 48 }, (_, i) => pair(51001 + i));
assert.equal(new Set(fields.flatMap(f => [f.full, f.limited])).size, 96);

function play(s, a) {
  const next = act(s, a);
  assert.notEqual(next, s);
  return next;
}
function run({ seed, army }, draw, policy) {
  let s = start({ seed, army, draw, mode: 'direct', version: 5, starter: plan.starter });
  const map = island(seed), waves = [];
  let before;
  while (!s.complete) {
    const adapt = policy === 'engineer' || (policy === 'matched' && s.wave === 1);
    const actions = adapt ? engineer(s) : blind(s, plan);
    before = actions.reduce(play, s);
    const b = finish(createBattle({ ...before, map, visual: false }));
    assert.ok(!b.timeout);
    s = act(before, ['wave'], b);
    assert.notEqual(s, before);
    waves.push(s.hp);
  }
  const buys = s.actions.filter(a => a[0] === 'buy').map(([, site, family]) => [site, family]);
  const opening = s.actions.slice(0, s.actions.findIndex(a => a[0] === 'wave'));
  return { hp: s.hp, waves, buys, opening, before };
}

function compare(rows, a, b) {
  const count = test => rows.filter(r => test(a(r).hp, b(r).hp)).length;
  return {
    gained: count((x, y) => x && !y), lost: count((x, y) => y && !x),
    up: count((x, y) => x > y), down: count((x, y) => x < y),
  };
}

const rows = fields.map(field => {
  const byStock = Object.fromEntries(groups.map(g => [g, Object.fromEntries(
    policies.map(p => [p, run(field, field[g], p)]),
  )]));
  for (const p of policies) {
    const { full, limited } = byStock;
    assert.deepEqual(full[p].opening, limited[p].opening);
    assert.equal(full[p].waves[0], limited[p].waves[0]);
  }
  for (const g of groups) assert.deepEqual(byStock[g].matched.opening, byStock[g].engineer.opening);
  return { field, ...byStock };
});
const stats = {};
for (const g of groups) {
  stats[g] = {};
  for (const p of policies) {
    const runs = rows.map(r => r[g][p]);
    stats[g][p] = {
      wins: runs.filter(s => s.hp > 0).length, clean: runs.filter(s => s.hp === 15).length,
      boughtOther: runs.filter(s => s.buys.some(([, f]) => f !== plan.starter)).length,
    };
    if (p !== 'engineer') stats[g][p].engineerVsList = compare(rows, r => r[g].engineer, r => r[g][p]);
  }
}
stats.fullVsLimited = Object.fromEntries(policies.map(p => [p, compare(rows, r => r.full[p], r => r.limited[p])]));
// Show the first field on which the strategies trade wins across draws.
const reversal = rows.find(r => r.full.trained.hp && !r.full.engineer.hp &&
  !r.limited.trained.hp && r.limited.engineer.hp);
const examples = {};
if (reversal) {
  examples.seed = reversal.field.seed;
  for (const g of groups) {
    examples[g] = {};
    for (const p of policies) {
      const s = reversal[g][p].before, code = encode(s);
      assert.deepEqual(decode(code), s);
      assert.equal(play(s, ['wave']).hp, reversal[g][p].hp);
      examples[g][p] = code;
    }
  }
}
for (const r of rows) for (const g of groups) for (const p of policies) {
  delete r[g][p].before;
  delete r[g][p].opening;
}
const dir = 'out/workshop';
mkdirSync(dir, { recursive: true });
writeFileSync(dir + '/stock.json', JSON.stringify({ plan, stats, examples, rows }) + '\n');
globalThis.console.log(JSON.stringify(stats, null, 2));
