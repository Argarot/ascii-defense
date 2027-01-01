// Manual adversary study. The campaign runner imports only the frozen policy.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { argv } from 'node:process';
import { compatible, coord, family, parts } from '../catalog.mjs';
import { act, decode, encode, replay, start } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { buy, fit, kit, pilot, play, starters } from './harness.mjs';

const bullet = ['explosive', 'split', 'burst', 'ap', 'ricochet', 'corrosive', 'tandem',
  'optic', 'tracer', 'incendiary', 'emp', 'smart', 'napalm'];
const blast = ['tandem', 'burst', 'corrosive', 'shock', 'optic', 'incendiary', 'emp', 'napalm', 'smart'];
const plans = {
  gun: { order: ['gun'], priority: bullet },
  mg: { order: ['mg'], priority: bullet },
  grenade: { order: ['grenade'], priority: blast },
  flame: { order: ['flame'], priority: ['jet', 'corrosive', 'conductor', 'wide', 'residue', 'napalm', 'plasma'] },
  alternating: { order: ['gun', 'grenade'], priority: [...new Set([...bullet, ...blast])] },
  first: { order: ['gun'], first: true },
  stack: { order: ['gun'], first: true, stack: true },
  shotgun: { order: ['shotgun'], priority: bullet },
  fence: { order: ['fence'], priority: ['optic', 'conductor', 'capacitor', 'emp'] },
};
const specialists = ['shotgun', 'fence'];

// Read the current offer and compatibility only. No preview of later cards,
// army, layout-specific plan or counter. The blind variant never replaces a fit.
function choose(s, plan) {
  if (s.draft === 'weapon') return 0;
  if (plan.first) {
    const t = s.towers[0];
    if (t.parts.length === 3) return -1;
    return s.cards.findIndex(k => compatible(t.family, t.parts, k));
  }
  const pick = plan.priority.find(k => s.cards.includes(k) &&
    plan.order.some(id => kit(id, [...s.known, k], plan.priority).includes(k)));
  return s.cards.indexOf(pick);
}

function nearestCore(s, go, id) {
  if (s.scrap < family(id).cost) return s;
  const core = s.map.roads[0].at(-1);
  let best = Infinity, site = -1;
  s.map.sites.forEach((p, i) => {
    if (p.terrain !== 'ready' || s.towers.some(t => t.site === i)) return;
    const d = (p.x - core.x) ** 2 + (p.y - core.y) ** 2;
    if (d < best) { best = d; site = i; }
  });
  return go(['buy', site, id]);
}

function repeat(plan) {
  return (s, go) => {
    while (s.draft) s = go(['choose', choose(s, plan)]);
    for (;;) {
      const id = plan.order[s.towers.length % plan.order.length];
      assert.ok(s.available.includes(id));
      const next = (plan.stack ? nearestCore : buy)(s, go, id);
      if (s === next) break;
      s = next;
    }
    s = fit(s, go, plan.first ? s.known : plan.priority);
    for (const [i, t] of s.towers.entries()) {
      assert.equal(t.family, plan.order[i % plan.order.length]);
      if (plan.first) assert.deepEqual(t.parts, s.known);
    }
  };
}

export const spam = repeat(plans.mg);

function checkInputs() {
  assert.equal(pilot.length, 15);
  assert.equal(new Set(pilot.map(c => start(c).map.layout)).size, 5);
  for (const c of pilot) {
    const s = start({ ...c, arsenal: 'full' });
    for (const { order, priority = [] } of Object.values(plans)) {
      assert.ok(order.every(id => s.available.includes(id) && family(id).cost <= s.scrap));
      assert.ok(priority.every(k => parts.some(p => p.id === k)));
    }
  }
}

function campaign(config, plan) {
  return play({ ...config, arsenal: 'full' }, repeat(plan));
}

function summary(name, plan) {
  const rows = pilot.map(c => campaign(c, plan));
  const hp = rows.map(r => r.hp);
  const cleared = rows.map(r => r.trace.length - Number(!r.hp));
  const sum = list => list.reduce((a, b) => a + b, 0);
  const detail = argv.includes('--detail') ? rows.map(({ config, trace }) => ({
    draw: config.draw, layout: trace[0].before.map.layout, hp: trace.map(r => r.hp),
    kits: trace.map(r => r.before.towers[0].parts), offers: trace.map(r => r.cards),
    choices: trace.map(r => r.choice), escaped: trace.map(r => r.escaped),
    hash: encode(trace.at(-1).before),
  })) : undefined;
  const result = { name, wins: hp.filter(Boolean).length, perfect: hp.filter(n => n === 15).length,
    sumHP: sum(hp), sumWaves: sum(cleared), hp, cleared, detail };
  log(JSON.stringify(result));
  return result;
}

function screen() {
  const rank = (a, b) => b.wins - a.wins || b.sumHP - a.sumHP || b.sumWaves - a.sumWaves;
  const rows = Object.entries(plans).map(([name, plan]) => summary(name, plan));
  const best = ids => rows.filter(r => ids.includes(r.name)).sort(rank)[0].name;
  const winner = best([...starters, 'alternating', 'first', 'stack']);
  for (const id of new Set(['gun', 'grenade', best(starters), ...specialists])) {
    summary(id + '-bare', { order: [id], priority: [] });
  }
  log(JSON.stringify({ winner }));
}

// Play just the deciding wave. Optional arguments test replacing a known
// component at one site or everywhere. Test the empty slot too, to separate
// the cost of dropping the old part from the value of the new one.
function launch(s) {
  const hash = encode(s);
  assert.deepEqual(decode(hash), s);
  const battle = finish(createBattle({ ...s, visual: false }));
  const { escaped, stats, gearStats } = battle;
  return { hp: act(s, ['wave'], battle).hp, escaped, stats, gearStats, hash };
}

function toggle(s, towers, key) {
  for (const t of towers) {
    const next = act(s, ['fit', t.site, key]);
    assert.notEqual(next, s);
    s = next;
  }
  return s;
}

function witness(id, draw, remove, add, ...cells) {
  const config = pilot.find(c => c.draw === draw);
  assert.ok(config && Object.hasOwn(plans, id));
  const { hp, trace } = campaign(config, plans[id]);
  const last = trace.at(-1);
  let before = last.before;
  // A first-fit player can take a card they would otherwise skip. In that
  // case put the same card in reserve in all three branches before testing.
  if (add && !before.known.includes(add)) {
    assert.ok(!last.choice && last.cards.includes(add));
    const index = before.actions.findLastIndex(a => a[0] === 'choose');
    const actions = before.actions.with(index, ['choose', last.cards.indexOf(add)]);
    before = replay(before.config, actions);
    assert.deepEqual(before.towers, last.before.towers);
    assert.equal(before.scrap, last.before.scrap);
    assert.equal(before.hp, last.before.hp);
  }
  const stay = launch(before);
  assert.equal(stay.hp, hp);
  const output = { config, id, trace: trace.map(({ wave, before, cards, choice, hp }) => ({
    wave, cards, choice, hp, kit: before.towers[0].parts, sites: before.towers.map(t => t.site),
  })), reserve: before.known, scrap: before.scrap, stay };
  if (remove || add) {
    const location = t => coord(before.map.sites[t.site]);
    const towers = before.towers.filter(t => !cells.length || cells.includes(location(t)));
    if (cells.length) assert.equal(towers.length, cells.length);
    assert.ok(towers.length && towers.every(t => t.parts.includes(remove) && !t.parts.includes(add)));
    const empty = toggle(before, towers, remove);
    output.refit = { remove, add, cells: towers.map(location) };
    output.empty = launch(empty);
    output.change = launch(toggle(empty, towers, add));
  }
  log(JSON.stringify(output));
}

if (import.meta.main) {
  checkInputs();
  if (argv[2] === '--plans') {
    for (const id of argv.slice(3).filter(arg => arg !== '--detail')) {
      assert.ok(Object.hasOwn(plans, id));
      summary(id, plans[id]);
    }
  } else if (argv[2] === '--bare') {
    assert.ok([...starters, ...specialists].includes(argv[3]));
    summary(argv[3] + '-bare', { order: [argv[3]], priority: [] });
  } else if (argv[2] && argv[2] !== '--detail') witness(argv[2], Number(argv[3]), ...argv.slice(4));
  else screen();
}
