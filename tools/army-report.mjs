/** Summarise the paired review from JSONL on stdin. See docs/lab/armies.md. */
import assert from 'node:assert/strict';
import { createInterface } from 'node:readline';

const first = +(process.argv[2] ?? 6000);
const count = +(process.argv[3] ?? 64);
const armies = ['convoy', 'swarm', 'raid'];
const policies = new Map();
const chosen = ['0 cannon', '0 laser+rotary', '2 press+press:tesla'];

for await (const line of createInterface({ input: process.stdin })) {
  const r = JSON.parse(line);
  assert(!('links' in r), 'Use the original study revision for historical trials');
  assert(r.schedule === 'ramp' && r.purse === 60 && r.waves === 8 &&
    r.strength === 1 && r.signal === 'shield' && r.ammo === 3 && r.wait === 0 && !r.twin);
  assert(r.split === 0 || r.split === 2);
  assert(Number.isInteger(r.seed) && r.seed >= first && r.seed < first + count);
  const key = r.split + ' ' + r.plan;
  if (!policies.has(key)) policies.set(key, armies.map(() => new Map()));
  const results = policies.get(key)[armies.indexOf(r.pop)];
  assert(results && !results.has(r.seed) && typeof r.won === 'boolean', 'Unknown or duplicate arm');
  results.set(r.seed, r.won);
}

function summary(key, outcomes) {
  for (const arm of outcomes) assert.equal(arm.size, count, 'Incomplete arm for ' + key);
  const wins = outcomes.map(arm => [...arm.values()].filter(Boolean).length);
  const total = wins.reduce((a, b) => a + b, 0);
  const sweeps = [...outcomes[0].keys()].filter(seed => outcomes.every(arm => arm.get(seed))).length;
  return { key, wins, total, sweeps };
}

assert.equal(policies.size, 640, 'Expected the same 320 orders with two placement policies');
for (const key of policies.keys()) assert(policies.has((key[0] === '0' ? '2' : '0') + key.slice(1)));
const table = [...policies].map(([key, rows]) => summary(key, rows));
table.sort((a, b) => b.total - a.total || b.sweeps - a.sweeps || a.key.localeCompare(b.key));
table.unshift(summary('by army', chosen.map((key, i) => policies.get(key)[i])));
console.log('Split and order | Convoy | Swarm | Raid | Total | Won all three on same seed');
for (const p of table) console.log([p.key, ...p.wins, p.total, p.sweeps].join(' | '));
