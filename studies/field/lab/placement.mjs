// Deliberately small paired experiment. Run manually, outside CI.
import assert from 'node:assert/strict';
import { argv } from 'node:process';
import { log } from 'node:console';
import { compatible, family, coord } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { start, act, encode } from '../replay.mjs';

const plans = {
  long: ['gun', 'sniper', 'gun', 'flame', 'gun', 'grenade', 'gun'],
  short: ['mg', 'flame', 'grenade', 'gun', 'flame', 'gun', 'flame'],
};
const weapons = new Set(Object.values(plans).flat());
const detail = argv.includes('--detail');
const discoveries = { bare: [], equipped: ['ap', 'incendiary', 'gas'] };

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function positions(map) {
  const road = map.roads.flatMap((path, lane) => path.slice(0, -1).map((cell, i) => ({
    ...cell, quarter: lane * 4 + Math.floor(4 * i / (path.length - 1)),
  })));
  const open = map.sites.map((cell, site) => ({ ...cell, site })).filter(c => c.terrain === 'ready');
  for (const c of open) {
    c.core = distance(c, map.roads[0].at(-1));
    c.reach = {};
    for (const id of weapons) {
      const { range, minRange } = family(id);
      c.reach[id] = road.filter(p => {
        const d = distance(p, c);
        return d <= range && d >= minRange;
      });
    }
  }
  const pads = [];
  const seen = new Map();
  while (pads.length < 12) {
    const candidates = open.filter(c => c.reach.flame.length && pads.every(p => distance(c, p) >= 2));
    pads.push(pick(candidates, 'mg', seen, 'coverage'));
  }
  const threshold = 0.75 * Math.max(...open.map(c => c.reach.mg.length));
  function options(cells) {
    const sets = cells.filter(c => c.reach.mg.length >= threshold)
      .map(c => [...new Set(c.reach.mg.map(p => p.quarter))].join('/'));
    return new Set(sets).size;
  }
  return { open, pads, openOptions: options(open), padOptions: options(pads) };
}

function pick(cells, id, seen, strategy) {
  let best, score = -Infinity;
  for (const c of cells) {
    const value = strategy === 'stack' ? -c.core :
      c.reach[id].reduce((sum, p) => sum + 1 / (1 + (seen.get(p) ?? 0)), 0);
    if (value > score || (value === score && c.site < best.site)) {
      best = c;
      score = value;
    }
  }
  assert.ok(best);
  for (const p of best.reach[id]) seen.set(p, (seen.get(p) ?? 0) + 1);
  return best;
}

function play(config, plan, strategy, cells, priority) {
  let state = start(config), lastLaunch;
  const seen = new Map(), sites = [], hp = [], choices = [];
  function move(action) {
    const next = act(state, action);
    assert.notEqual(next, state, 'Rejected move ' + action.join(' '));
    state = next;
  }
  for (const [i, id] of plans[plan].entries()) {
    const c = pick(cells, id, seen, strategy);
    cells = cells.filter(p => p !== c);
    move(['buy', c.site, id]);
    sites.push(coord(c));
    if (i === 0) continue;
    for (const key of state.known) {
      for (const t of state.towers) {
        if (compatible(t.family, t.parts, key)) move(['fit', t.site, key]);
      }
    }
    lastLaunch = state;
    move(['wave']);
    hp.push(state.hp);
    if (!state.hp) break;
    if (state.draft) {
      const pick = priority.find(key => state.cards.includes(key));
      choices.push(pick ?? null);
      move(['choose', state.cards.indexOf(pick)]);
    }
  }
  assert.ok(state.complete);
  return { sites: sites.join(' '), hp, choices, end: state.hp, replay: detail ? encode(lastLaunch) : undefined };
}

const layouts = new Map(), pairs = [], maps = [];
for (let seed = 62001; seed <= 62100 && maps.length < 15; ++seed) {
  const map = island(seed), nth = layouts.get(map.layout) ?? 0;
  if (nth >= 3) continue;
  layouts.set(map.layout, nth + 1);
  const config = { seed, army: 63000 + nth, draw: 64000 + nth };
  const { open, pads, openOptions, padOptions } = positions(map);
  maps.push({ ...config, layout: map.layout, ready: open.length, pads: pads.map(coord), openOptions, padOptions });
  for (const strategy of ['coverage', 'stack']) {
    for (const plan of Object.keys(plans)) {
      for (const [kit, priority] of Object.entries(discoveries)) {
        const a = play(config, plan, strategy, open, priority);
        const b = play(config, plan, strategy, pads, priority);
        const n = Math.min(a.choices.length, b.choices.length);
        assert.deepEqual(a.choices.slice(0, n), b.choices.slice(0, n));
        pairs.push({ ...config, layout: map.layout, strategy, plan, kit, open: a, pads: b, delta: a.end - b.end });
      }
    }
  }
}
assert.equal(maps.length, 15);
assert.equal(layouts.size, 5);
const total = (rows, key) => rows.reduce((sum, r) => sum + r[key], 0);
const results = {
  maps: maps.length, ready: total(maps, 'ready'),
  openOptions: total(maps, 'openOptions'), padOptions: total(maps, 'padOptions'),
  mapsLosingOptions: maps.filter(m => m.padOptions < m.openOptions).length,
};
for (const kit of Object.keys(discoveries)) {
  results[kit] = {};
  for (const strategy of ['coverage', 'stack']) {
    results[kit][strategy] = compare(pairs.filter(p => p.strategy === strategy && p.kit === kit));
  }
}
function compare(group) {
  const summary = key => {
    const runs = group.map(p => p[key]);
    return { aliveAfterWave: [0,1,2,3,4,5].map(i => runs.filter(r => r.hp[i] > 0).length), hp: total(runs, 'end') };
  };
  group.sort((a,b) => b.delta - a.delta);
  return {
    pairs: group.length, open: summary('open'), pads: summary('pads'),
    betterTiedWorse: [1,0,-1].map(sign => group.filter(p => Math.sign(p.delta) === sign).length),
    openOnlyWins: group.filter(p => p.open.end && !p.pads.end).length,
    padsOnlyWins: group.filter(p => p.pads.end && !p.open.end).length,
    largestGain: group[0], largestLoss: group.at(-1),
  };
}
log(JSON.stringify(detail ? { results, maps, pairs } : results, null, 2));
