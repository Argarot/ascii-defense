import test from 'node:test';
import assert from 'node:assert/strict';
import { families, builds, family, part } from './catalog.mjs';
import { foes } from './enemies.mjs';
import { island } from './islands.mjs';
import { createBattle, finish } from './simulation.mjs';
import { modes, initial, advance, buy, sell, choose, offers, fit, PRICE, INCOME, REFUND, withheld, ruleText } from './forge.mjs';

const fresh = (mode, draw = 1) => initial({ seed: 9, army: 1, draw, mode, starter: 'wheel' });
const earned = (s, extra = {}) => advance(s, {
  wave: s.wave, army: s.army, done: true, hp: s.hp, defeated: { spool: 5, dye: 5 }, ...extra,
});
const wheel = family('wheel').parts.map(p => p.id);

test('a purchase uses a real free site, obeys the budget and cannot farm refunds', () => {
  let s = fresh('direct');
  assert.throws(() => fresh('missing'));
  assert.throws(() => initial({ ...s, starter: 'missing' }));
  for (const site of [1.25, -1, '0', null, island(s.seed).sites.length]) assert.equal(buy(s, site, 'wheel'), s);
  assert.equal(buy(s, 1, 'absent'), s);
  assert.equal(sell(s, 1), s);
  s = buy(s, 1, 'wheel');
  assert.equal(buy(s, 1, 'wheel'), s);
  assert.equal(s.scrap, 100 - PRICE);
  s = buy(s, 0, 'toss');
  assert.equal(buy(s, 2, 'wheel'), s);
  s = sell(s, 0);
  assert.equal(sell(s, 0), s);
  assert.equal(s.scrap, REFUND);
  assert.ok(REFUND < PRICE);
});

test('fit changes only that copy, preserves knowledge on sale and enforces three slots', () => {
  const empty = buy(fresh('direct'), 0, 'wheel');
  assert.equal(fit(empty, 0, wheel[0]), empty);
  let s = { ...empty, known: wheel };
  s = fit(s, 0, wheel[0]);
  assert.deepEqual(empty.towers[0].parts, []);
  s = buy(s, 1, 'toss');
  assert.equal(fit(s, 1, wheel[0]), s);
  s = sell(earnedThenSkip(s), 1);
  s = buy(s, 1, 'wheel');
  assert.deepEqual(s.towers[1].parts, []);
  for (const id of wheel.slice(0, 3)) s = fit(s, 1, id);
  assert.equal(fit(s, 1, wheel[3]), s);
  s = fit(fit(s, 1, wheel[0]), 1, wheel[3]);
  s = sell(s, 0);
  assert.deepEqual(s.known, wheel);
  assert.deepEqual(s.towers[0].parts, wheel.slice(1));
});

const earnedThenSkip = s => choose(earned(s), -1);

test('draft locks commands, empty and stale results cannot grant income, skip works once', () => {
  const s = buy(fresh('direct'), 0, 'wheel');
  assert.equal(advance(s, null), s);
  for (const extra of [{ done: false }, { wave: 2 }, { army: 2 }, { hp: 16 }]) assert.equal(earned(s, extra), s);
  const d = earned(s);
  for (const i of [-2, 0.5, '0', NaN, offers(d).length]) assert.equal(choose(d, i), d);
  assert.equal(sell(d, 0), d);
  assert.equal(buy(d, 1, 'wheel'), d);
  assert.equal(earned(d), d);
  assert.equal(d.scrap, s.scrap + INCOME);
  const n = choose(d, -1);
  assert.deepEqual(n.known, []);
  assert.equal(choose(n, 0), n);
  assert.deepEqual(offers(n), []);
  assert.equal(earned(n, { wave: 1 }), n);
});

test('five wins fund exactly six towers and the final fight cannot grant a new draft', () => {
  let s = buy(fresh('direct'), 0, 'wheel');
  for (let i = 1; i <= 5; ++i) {
    s = earnedThenSkip(s);
    s = buy(s, i, 'wheel');
    assert.equal(s.towers.length, i + 1);
  }
  assert.equal(s.scrap, 0);
  for (const hp of [0, 8]) {
    const over = earned(s, { hp });
    assert.equal(over.complete, true);
    assert.equal(over.hp, hp);
    assert.deepEqual(offers(over), []);
    assert.equal(earned(over), over);
    assert.equal(sell(over, 2), over);
  }
});

test('casting costs a wave and grants exactly the advertised pair before the next pick', () => {
  const d = earned(buy(fresh('assembly'), 0, 'wheel'));
  const i = offers(d).findIndex(o => o.delayed);
  const pair = offers(d)[i].parts;
  assert.ok(builds.some(b => b.family === 'wheel' && b.parts.join() === pair.join()));
  const working = choose(d, i);
  assert.deepEqual(working.known, []);
  assert.equal(fit(working, 0, pair[0]), working);
  assert.deepEqual(earned(working, { hp: 0 }).known, []);
  const paid = earned(working);
  assert.deepEqual(paid.known, pair);
  assert.ok(offers(paid).every(o => !o.parts.some(p => pair.includes(p))));
  let s = choose(paid, -1);
  while (s.wave < 5) s = earnedThenSkip(s);
  assert.ok(offers(earned(s)).every(o => !o.delayed));
});

test('a salvaged find depends on actual kills, including all sixteen enemy types', () => {
  const s = buy(fresh('harvest'), 0, 'wheel');
  assert.deepEqual(offers(earned(s, { defeated: {} })), []);
  const hosts = new Set();
  for (const f of foes) {
    const cards = offers(earned(s, { defeated: { [f.id]: 1 } }));
    const recovered = cards.find(o => o.description.includes(f.name));
    assert.ok(recovered, f.id);
    hosts.add(part(recovered.parts[0]).family);
    assert.ok(cards.some(o => part(o.parts[0]).family === 'wheel'));
  }
  assert.equal(hosts.size, families.length);
});

test('an evolution requires a fitted part to activate in this wave', () => {
  const d = earned(buy(fresh('evolution'), 0, 'wheel'));
  const i = offers(d).findIndex(o => wheel.includes(o.parts[0]));
  const s = choose(d, i);
  const id = s.known[0], stats = { [id]: 2 };
  const fitted = fit(s, 0, id);
  const evolution = state => offers(state).find(o => o.name.startsWith('Evolve'));
  assert.equal(evolution(earned(s, { stats })), undefined);
  assert.equal(evolution(earned(fitted)), undefined);
  const upgrade = evolution(earned(fitted, { stats }));
  assert.deepEqual(upgrade.parts, [wheel[wheel.indexOf(id) ^ 1]]);
});

test('close different families share a plan, distant or identical copies do not', () => {
  const s = buy(fresh('shared'), 0, 'wheel');
  const [a, ...others] = island(s.seed).sites;
  const near = b => Math.hypot(a.x - b.x, a.y - b.y) <= 6;
  const close = others.findIndex(near) + 1;
  const far = others.findIndex(b => !near(b)) + 1;
  const cards = (site, host) => offers(earned(buy(s, site, host)));
  assert.equal(cards(close, 'wheel').some(c => c.parts.length === 2), false);
  assert.equal(cards(far, 'toss').some(c => c.parts.length === 2), false);
  const local = cards(close, 'toss');
  const dual = local.find(o => o.parts.length === 2);
  assert.deepEqual(dual.parts.map(id => part(id).family).sort(), ['toss', 'wheel']);
  assert.equal(new Set(local.flatMap(o => o.parts)).size, 4);
});

test('first draft responds to draw seed and actual battle while retaining usable options', () => {
  for (const mode of modes) {
    const hands = new Set();
    for (let draw = 1; draw <= 5; ++draw) {
      const s = buy(buy(fresh(mode.id, draw), 0, 'wheel'), 1, 'toss');
      const result = finish(createBattle({ ...s, map: island(s.seed), visual: false }));
      const cards = offers(advance(s, result));
      assert.deepEqual(cards, offers(advance(s, result)));
      const ids = cards.flatMap(c => c.parts);
      assert.ok(ids.some(id => s.towers.some(t => t.family === part(id).family)), mode.id);
      hands.add(ids.sort().join());
    }
    assert.ok(hands.size > 1, mode.id);
  }
});

const second = (mode, draw) => ({ ...fresh(mode, draw), config: { version: 2 } });

test('shortage depends only on the draw, never on the deployed weapon, mode, map or draft', () => {
  assert.notEqual(ruleText(1), ruleText(2));
  assert.deepEqual(withheld(fresh('direct')), []);
  assert.deepEqual(withheld({ ...fresh('direct'), config: { version: 2, build: 'wheel1' } }), []);
  const losing = new Set();
  for (let draw = 1; draw <= 32; draw++) {
    const s = second('direct', draw);
    const missing = withheld(s);
    assert.deepEqual(missing.map(id => part(id).family), families.map(f => f.id));
    for (const id of missing) losing.add(id);
    const indirect = buy({ ...second('assembly', draw), seed: 12, army: 3, wave: 4 }, 0, 'fold');
    assert.deepEqual(withheld(indirect), missing);
  }
  assert.equal(losing.size, families.length * 4);
});

test('every source respects shortages and leaves room for new families on picks two and four', () => {
  const defeated = Object.fromEntries(foes.map(f => [f.id, 1]));
  for (const { id } of modes) for (let draw = 1; draw <= 8; ++draw) {
    let s = buy(buy(second(id, draw), 0, 'wheel'), 1, 'dynamo');
    const missing = withheld(s);
    for (let pick = 1; pick <= 5; ++pick) {
      const stats = Object.fromEntries(s.towers.flatMap(t => t.parts.map(id => [id, 1])));
      const draft = earned(s, { stats, defeated });
      const cards = offers(draft);
      assert.ok(cards.length > 0, id);
      const local = cards.filter(c => c.parts.some(p => s.towers.some(t => t.family === part(p).family)));
      assert.ok(local.length <= (pick % 2 ? 2 : 1), id + ' pick ' + pick);
      for (const p of cards.flatMap(c => c.parts)) {
        assert.ok(!missing.includes(p) && !s.known.includes(p), p);
      }
      const take = local.find(c => c.parts.length === 2) ?? local[0] ?? cards[0];
      s = choose(draft, cards.indexOf(take));
      for (const tower of s.towers) for (const p of s.known) {
        if (!tower.parts.includes(p)) s = fit(s, tower.site, p);
      }
    }
  }
});

test('neither an activated partner nor a press can bypass the withheld piece', () => {
  const s = buy(second('evolution', 2), 0, 'wheel');
  const excluded = withheld(s).find(p => wheel.includes(p));
  const partner = wheel[wheel.indexOf(excluded) ^ 1];
  const source = fit({ ...s, known: [partner] }, 0, partner);
  const stats = { [partner]: 12 };
  const forced = offers(earned({ ...source, config: { version: 1 } }, { stats }));
  assert.ok(forced.some(c => c.parts.includes(excluded)));
  assert.ok(!offers(earned(source, { stats })).some(c => c.parts.includes(excluded)));
  const press = offers(earned({ ...s, mode: 'assembly' })).find(c => c.delayed);
  assert.equal(press.parts.length, 2);
  assert.ok(press.parts.every(p => p !== excluded && p !== partner));
});

// This test isolates card availability. Assume victories, bypass combat
// and never sell the opening tower. A buyer who knows no threat or geography
// pursues the first three catalogue parts in order, taking any available fourth
// choice instead of skipping. These counts must not be reported as win rates.
function fixedPicks(version, picks = 3) {
  const counts = { anyThree: 0, firstPair: 0, firstThree: 0 };
  for (const f of families) {
    const priority = f.parts.map(p => p.id);
    for (let draw = 101; draw <= 164; draw++) {
      let s = buy({ ...fresh('direct', draw), config: { version } }, 0, f.id);
      for (let pick = 0; pick < picks; pick++) {
        const d = earned(s);
        const cards = offers(d);
        const target = priority.find(id => cards.some(c => c.parts.includes(id)));
        s = choose(d, cards.findIndex(c => c.parts.includes(target)));
      }
      if (s.known.length === 3) counts.anyThree++;
      if (priority.slice(0, 2).every(id => s.known.includes(id))) counts.firstPair++;
      if (priority.slice(0, 3).every(id => s.known.includes(id))) counts.firstThree++;
    }
  }
  return counts;
}

test('shortages stop a fixed shopping list but a single host can still fill every socket', () => {
  assert.deepEqual(fixedPicks(1), { anyThree: 640, firstPair: 640, firstThree: 640 });
  assert.deepEqual(fixedPicks(2), { anyThree: 640, firstPair: 317, firstThree: 160 });
  assert.deepEqual(fixedPicks(3), { anyThree: 110, firstPair: 233, firstThree: 24 });
  assert.deepEqual(fixedPicks(3, 4), { anyThree: 640, firstPair: 317, firstThree: 160 });
});

const third = (mode, draw) => ({ ...fresh(mode, draw), config: { version: 3 } });
const shipment = d => offers(d).find(c => c.name.startsWith('Cargo'));

test('a shipment diverts local offers once and can be skipped or turned into a working pivot', () => {
  const counts = new Set();
  for (let draw = 1; draw <= 24; draw++) {
    let s = buy(buy(third('direct', draw), 0, 'wheel'), 1, 'toss');
    let ships = 0, misses = 0;
    for (let i = 1; i <= 5; ++i) {
      const d = earned(s);
      const cards = offers(d);
      const cargo = shipment(d);
      const local = id => s.towers.some(t => part(id).family === t.family);
      if (!cards.flatMap(c => c.parts).some(local)) {
        misses++;
        assert.ok(cargo);
      }
      if (cargo) {
        ships++;
        assert.ok(i > 1);
        assert.ok(cargo.parts.every(p => !local(p) && !withheld(s).includes(p)));
        assert.ok(builds.some(b => b.parts.join() === cargo.parts.join()));
        assert.equal(new Set(cards.flatMap(c => c.parts)).size, 4);
        const pivot = choose(d, cards.indexOf(cargo));
        assert.equal(pivot.scrap, d.scrap);
        const host = part(cargo.parts[0]).family;
        const purchased = buy(pivot, 2, host);
        const fitted = cargo.parts.reduce((state, id) => fit(state, 2, id), purchased);
        assert.deepEqual(fitted.towers[2].parts, cargo.parts);
      }
      s = choose(d, -1);
      assert.deepEqual(s.known, []);
    }
    counts.add(ships);
    assert.equal(misses, 1);
  }
  assert.deepEqual([...counts].sort(), [1, 2]);
});

test('the ship preserves rewards for kills, triggers, linked towers and assembly', () => {
  for (const mode of ['harvest', 'evolution', 'shared', 'assembly']) {
    let s = buy(third(mode, 1), 0, 'wheel');
    const [a, ...others] = island(s.seed).sites;
    const near = 1 + others.findIndex(b => Math.hypot(a.x - b.x, a.y - b.y) <= 6);
    s = buy(s, near, 'toss');
    const source = builds.find(b => b.family === 'wheel' &&
      b.parts.every(id => !withheld(s).includes(id))).parts[0];
    if (mode === 'evolution') s = fit({ ...s, known: [source] }, 0, source);
    let found = false;
    for (let i = 1; i <= 5; ++i) {
      const d = earned(s, { defeated: { shuttle: 1 }, stats: { [source]: 1 } });
      if (shipment(d)) {
        const cards = offers(d).filter(c => c !== shipment(d));
        if (mode === 'assembly') assert.ok(cards.some(c => c.delayed));
        if (mode === 'harvest') assert.ok(cards.some(c => c.description.includes('Shuttle')));
        if (mode === 'shared') assert.ok(cards.some(c => c.parts.length === 2 && !c.delayed));
        if (mode === 'evolution') assert.ok(cards.some(c => c.parts.includes(wheel[wheel.indexOf(source) ^ 1])));
        found = true;
        break;
      }
      s = choose(d, -1);
    }
    assert.ok(found);
  }
});

test('supply clues resolve without changing the offers or spoiling the first choice', async () => {
  const { supplySignal, abundant } = await import('./forge.mjs');
  for (let draw=1;draw<=32;draw++) {
    let s = buy({ ...fresh('direct',draw), config:{version:5} },0,'wheel');
    assert.deepEqual(supplySignal(s),[]);
    const first = earned(s);
    const hints = supplySignal(first);
    assert.equal(hints.length,2);
    assert.equal(new Set(hints.flat()).size,4);
    assert.deepEqual(offers(first),offers(earned({...s,config:{version:4}})));
    s = earned(choose(first,0));
    const revealed = supplySignal(s);
    assert.equal(revealed.length,2);
    for (const [i,pair] of hints.entries()) assert.deepEqual(pair.filter(id=>abundant(s).includes(id)),[revealed[i]]);
    s = earned(choose(s,-1));
    assert.deepEqual(supplySignal(s),abundant(s));
    assert.equal(supplySignal(s).length,4);
  }
});
