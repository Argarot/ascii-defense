// Signal trials leave v4's stock, hands, budgets, simulation and legal actions
// intact. Only the information presented to the buyer is staged differently.
import assert from 'node:assert/strict';
import { argv, stdout } from 'node:process';
import { pathToFileURL } from 'node:url';
import { part } from '../catalog.mjs';
import { abundant, offers, supplySignal } from '../forge.mjs';
import { act, start, encode, decode } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { island } from '../islands.mjs';
import { manifest, manifestVariant } from './manifest.mjs';
import { informed, starter } from './player.mjs';

// Kept identical to the list used by the first-draft adversary.
const rank = [
  'escapement',
  'yoke',
  'wheel',
  'dynamo',
  'retort',
  'morel',
  'kiln',
  'toss',
  'fold',
  'wager',
];
const best = (options) => rank.find((id) => options.includes(id));

// Public v5 signals or the two alternative v4 information treatments.
// The split and cards treatments can be measured from v4 states even
// though they do not have dedicated menu entries.
function signal(s, policy) {
  if (s.config.version === 5) return supplySignal(s);
  const stock = abundant(s);
  if (policy.startsWith('cards')) {
    const present = offers(s)
      .flatMap((c) => c.parts)
      .map((id) => part(id).family);
    return stock.filter((id) => present.includes(id));
  }
  return s.wave === 2 ? stock.slice(0, 2) : stock;
}

const policies = [
  'manifest',
  'informed',
  'split',
  'splitRead',
  'pledge',
  'read',
  'third',
  'wait',
  'cards1',
  'cards2',
  'cards3',
  'cards5',
  'earned',
  'waitEarned',
];
function apply(s, a) {
  const n = act(s, a);
  assert.notEqual(s, n);
  return n;
}

function attempt(config, policy, cache) {
  const advised = policy === 'informed';
  const version = ['pledge', 'read', 'third', 'wait', 'earned', 'waitEarned'].includes(policy) ? 5 : 4;
  const opening = advised ? starter(config) : 'escapement';
  let s = start({ ...config, starter: opening, version });
  let target = 'escapement',
    activated = false;
  const aims = [],
    hp = [],
    seen = [];
  while (!s.complete) {
    let plan;
    if (advised) plan = informed(s);
    else if (policy === 'manifest') plan = manifest(s);
    else {
      const cards = policy.startsWith('cards');
      const candidates = signal(s, policy);
      const decide =
        s.wave === 2 ||
        (s.wave === 3 && ['splitRead', 'read', 'third', 'wait'].includes(policy)) ||
        (s.wave === 4 && policy === 'third') ||
        (s.wave === 3 && activated && ['earned', 'waitEarned'].includes(policy));
      if (cards && s.wave > 1 && s.wave <= Number(policy.at(-1)) + 1) {
        seen.push(...candidates);
        target = best(seen) ?? 'escapement';
        aims.push(target);
      } else if (!cards && decide) {
        target = best(candidates.flat());
        assert.ok(target);
        aims.push(target);
      }
      plan = manifestVariant(s, 'stock', target);
      if (['wait', 'waitEarned'].includes(policy) && s.wave === 2) {
        plan = plan.filter(
          ([op, site]) => op === 'choose' || (op === 'fit' && s.towers.some((t) => t.site === site)),
        );
      }
    }
    const prepared = plan.reduce(apply, s);
    // Share identical wave histories within the same input triple and rules.
    const key = version + opening + JSON.stringify(prepared.actions);
    if (!cache.has(key)) {
      const battle = finish(createBattle({ ...prepared, map: island(s.seed), visual: false }));
      const state = act(prepared, ['wave'], battle);
      assert.notEqual(state, prepared);
      cache.set(key, { state, used: prepared.known.some((id) => battle.stats[id] > 0) });
    }
    const { state, used } = cache.get(key);
    if (s.wave === 2) activated = used;
    s = state;
    hp.push(s.hp);
  }
  return { hp, aims, s, activated };
}

function compare(rows, a, b) {
  const changed = rows.filter((r) => r[a].aims.at(-1) !== r[b].aims.at(-1));
  const better = (x, y) => rows.filter((r) => r[x].s.hp && !r[y].s.hp);
  const gain = better(a, b),
    loss = better(b, a);
  const example = (row) => {
    if (!row) return;
    const line = (key) => {
      const { hp, aims, s } = row[key];
      const hash = encode(s);
      assert.deepEqual(decode(hash), s);
      return { hp, aims, hash };
    };
    return { seed: row[a].s.seed, [a]: line(a), [b]: line(b) };
  };
  return {
    changed: changed.length,
    gained: gain.length,
    lost: loss.length,
    up: rows.filter((r) => r[a].s.hp > r[b].s.hp).length,
    down: rows.filter((r) => r[a].s.hp < r[b].s.hp).length,
    gain: example(gain[0]),
    loss: example(loss[0]),
  };
}

export function runSignals(base = 25000, count = 64) {
  const rows = [];
  for (let i = 1; i <= count; i++) {
    const config = { seed: base + i, army: base + 200 + i, draw: base + 400 + i, mode: 'direct' };
    const cache = new Map();
    const row = Object.fromEntries(policies.map((p) => [p, attempt(config, p, cache)]));
    rows.push(row);
  }
  const stats = Object.fromEntries(
    policies.map((k) => [
      k,
      {
        wins: rows.filter((r) => r[k].s.hp > 0).length,
        clean: rows.filter((r) => r[k].s.hp === 15).length,
        activated: rows.filter((r) => r[k].activated).length,
        hp: rows.reduce((n, r) => n + r[k].s.hp, 0),
      },
    ]),
  );
  return {
    base,
    count,
    stats,
    split: compare(rows, 'splitRead', 'split'),
    second: compare(rows, 'read', 'pledge'),
    third: compare(rows, 'third', 'read'),
    wait: compare(rows, 'wait', 'read'),
    earned: compare(rows, 'earned', 'pledge'),
    cost: compare(rows, 'earned', 'read'),
    waitEarned: compare(rows, 'waitEarned', 'earned'),
    cards2: compare(rows, 'cards2', 'cards1'),
    cards3: compare(rows, 'cards3', 'cards2'),
    cards5: compare(rows, 'cards5', 'cards3'),
    cards: compare(rows, 'cards3', 'cards1'),
  };
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const result = runSignals(Number(argv[2] || 25000), Number(argv[3] || 64));
  stdout.write(JSON.stringify(result, null, 2) + '\n');
}
