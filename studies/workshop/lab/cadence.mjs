// Run at the repository root with sh tools/cloud.sh node studies/workshop/lab/cadence.mjs.
// Every strategy uses the same generation-four purchases, offers and weapons.
// Only marching changes, starting on wave four. One process, no file output.
import assert from 'node:assert/strict';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { family } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { act, start } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { manifestVariant } from './manifest.mjs';
import { starter, informed } from './player.mjs';
import { blind } from './rival.mjs';

// Pin the ranked stock policy even if the ordinary lab adversary is retrained.
const manifest = s => manifestVariant(s, 'stock');
const orders = ['base', 'rush', 'surge'];
const strategies = ['stock', 'scout', 'read', 'escapement', 'bare'];

function apply(s, command) {
  const next = act(s, command);
  assert.notEqual(next, s);
  return next;
}

// Move the fourth purchase upstream and fit it identically. All future
// purchases still follow the same map coverage policy. Site indices start at 0.
function scout(s) {
  const commands = manifest(s);
  const buy = commands.find(a => a[0] === 'buy');
  if (s.towers.length === 3 && buy) {
    const map = island(s.seed);
    const range = family(buy[2]).range;
    const free = map.sites.map((p, site) => {
      const [a,b] = map.roads.map(path => path.slice(0, 7)
        .filter(q => Math.hypot(p.x-q.x, p.y-q.y) <= range).length);
      return { site, score: a + b + 3 * Math.min(a, b) };
    }).filter(p => !s.towers.some(t => t.site === p.site)).sort((a,b) => b.score-a.score);
    const original = buy[1];
    for (const action of commands) {
      if (action[0] !== 'choose' && action[1] === original) action[1] = free[0].site;
    }
  }
  return commands.reduce(apply, s);
}

function setup(s, id) {
  if (id === 'stock') return manifest(s).reduce(apply, s);
  if (id === 'scout') return scout(s);
  if (id === 'read' || id === 'bare') {
    if (id === 'bare' && s.draft) s = apply(s, ['choose', -1]);
    return informed(s).reduce(apply, s);
  }
  const priority = family(id).parts.map(p => p.id);
  return blind(s, { starter: id, priority, placement: 'bend' }).reduce(apply, s);
}

// Only an intact Lantern at its first threshold crossing can signal. A runner
// only responds once, even if several Lanterns cross on the same tick.
// Use the real timer queue before movement, leaving all enemy effects intact.
function signal(c, action) {
  const distance = orders.includes(action) ? 7 : 12;
  for (const e of c.enemies) {
    if (e.kind !== 'lantern' || e.p < distance || e.tags.called) continue;
    e.tags.called = true;
    if (e.hp !== e.maxHp) continue;
    c.mark('signal');
    for (const ally of c.enemies) {
      if (ally === e || ally.hp <= 0 || ally.tags.sailed || Math.abs(ally.p - e.p) > 4) continue;
      ally.tags.sailed = true;
      c.mark('convoy');
      if (action === 'veer') c.move(ally, 1 - ally.lane, ally.p + 1);
      if (action === 'scatter') c.move(ally, ally.lane, ally.p + (ally.p > e.p ? 4 : 1));
      if (action === 'sprint') ally.speed *= 1.45;
      if (action === 'rush') ally.speed *= 1.8;
      if (action === 'surge') ally.speed *= 2.15;
    }
  }
  c.later(1, next => signal(next, action));
}

function intervene(b, action) {
  if (action === 'base') return;
  if (action === 'file') {
    // Delay one bank by 2.9 seconds without changing its population.
    for (const o of b.queue) if (o.lane === 1) o.at += 58;
    b.queue.sort((a,b) => a.at - b.at);
  } else {
    assert.ok(orders.includes(action) || ['veer','scatter','sprint'].includes(action));
    b.later.set(0, [{ fn: c => signal(c, action) }]);
  }
}

export function run(config, id, actions) {
  const startId = id === 'read' || id === 'bare' ? starter({ ...config, version: 4 }) :
    family(id) ? id : 'escapement';
  let s = start({ ...config, version: 4, starter: startId });
  const map = island(s.seed);
  function launch(state, action) {
    const b = createBattle({ ...state, map, visual: false });
    if (b.wave >= 4) intervene(b, action);
    finish(b);
    assert.ok(!b.timeout);
    return { s: act(state, ['wave'], b), signals: b.stats.signal ?? 0 };
  }
  // The first three waves are identical for every treatment of this strategy.
  while (s.wave < 4 && !s.complete) s = launch(setup(s, id), 'base').s;
  return actions.map(action => {
    let state = s, signals = 0;
    while (!state.complete) {
      const trial = launch(setup(state, id), action);
      state = trial.s;
      signals += trial.signals;
    }
    return { hp: state.hp, signals, sites: state.towers.map(t => t.site),
      families: state.towers.map(t => t.family) };
  });
}

// Pilot 19001 compares splitting or redirecting the column at tile 12.
// Pilot 23001 selects the earlier tile-7 call. 25001 tests that choice.
export function pilot(n = 32, first = 23001, actions = orders, policies = strategies) {
  assert.equal(actions[0], 'base');
  const rows = [];
  for (let i = 0; i < n; i++) {
    const config = { seed: first + i, army: first + i + 320, draw: first + i + 512 };
    const row = { config };
    for (const id of policies) row[id] = run(config, id, actions);
    rows.push(row);
  }
  return { rows, actions, policies };
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const { rows, actions, policies } = pilot(Number(argv[2] ?? 32), Number(argv[3] ?? 23001),
    argv[4]?.split(','), argv[5]?.split(','));
  globalThis.console.log('wins / clean / gained / lost', actions.join(' '));
  for (const id of policies) {
    const summary = actions.map((_, k) => {
      const count = fn => rows.filter(row => fn(row[id][k].hp, row[id][0].hp)).length;
      return [count(hp => hp > 0), count(hp => hp === 15),
        count((hp, old) => hp > 0 && !old), count((hp, old) => !hp && old > 0)].join('/');
    });
    globalThis.console.log(id, summary.join(' '));
  }
  if (policies.includes('stock') && policies.includes('scout')) {
    for (const [k,action] of actions.entries()) {
      const gain = rows.find(r => r.stock[0].hp > 0 && !r.stock[k].hp && r.scout[k].hp > 0);
      const cost = rows.find(r => r.stock[k].hp > 0 && !r.scout[k].hp);
      for (const row of [gain,cost]) if (row) globalThis.console.log(action, row.config,
        [row.stock[0],row.scout[0],row.stock[k],row.scout[k]].map(x => x.hp),
        row.stock[k].families.at(-1), row.stock[k].sites, row.scout[k].sites);
    }
  }
}
