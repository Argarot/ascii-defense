import { test } from 'node:test';
import assert from 'node:assert/strict';
import { families } from './space.mjs';
import { island } from '../islands.mjs';
import { createBattle, finish } from '../simulation.mjs';

const [gate, bet] = families;
const tower = { x: 4, y: 1 };

// Two roads of unequal length. Only the entry and exit coordinates matter here.
function scenario(...parts) {
  const enemies = [];
  const marks = [];
  const events = [];
  const pending = [];
  const c = {
    b: { map: { roads: [Array(26), Array(29)] } },
    tick: 0, enemies,
    move(e, lane, p) { Object.assign(e, { lane, p, x: p, y: 6 * lane }); },
    near(point, radius) {
      return enemies.filter(e => e.hp > 0 && Math.hypot(e.x - point.x, e.y - point.y) <= radius)
        .sort((a, b) => b.p - a.p);
    },
    hit(e, d) {
      assert.ok(e.hp > 0 && enemies.includes(e), 'only live targets can take damage');
      e.hp = Math.max(0, e.hp - d);
      return !e.hp;
    },
    has: id => parts.includes(id),
    mark: id => marks.push(id),
    fx: type => events.push(type),
    later: (ticks, action) => pending.push({ at: c.tick + ticks, action }),
  };
  function spawn(lane, p, hp = 60) {
    const e = { hp, tags: {} };
    enemies.push(e);
    c.move(e, lane, p);
    return e;
  }
  function advance(tick) {
    for (++c.tick; c.tick <= tick; ++c.tick) {
      for (const event of pending) if (event.at === c.tick) event.action({ ...c });
    }
    c.tick = tick;
  }
  return { c, spawn, advance, marks, events };
}

test('Foldgate preserves distance to Core and permits only one trip across all towers', () => {
  const { c, spawn, events } = scenario();
  const e = spawn(0, 11);
  gate.fire(c, tower, e);
  assert.deepEqual([e.lane, e.p, e.hp], [1, 14, 46]);
  gate.fire(c, { ...tower, x: 12 }, e);
  assert.deepEqual([e.lane, e.p, e.hp], [1, 14, 32]);
  assert.equal(events.filter(type => type === 'link').length, 1);
  const early = spawn(1, 1);
  gate.fire(c, tower, early);
  assert.equal(early.p, 0);
});

test('Group travel turns a passenger into a second blast even on an otherwise empty road', () => {
  function play(...parts) {
    const { c, spawn } = scenario(...parts);
    const leader = spawn(0, 10);
    const escort = spawn(0, 8);
    const tail = spawn(0, 6);
    gate.fire(c, tower, leader);
    assert.equal(tail.lane, 0);
    return [leader.hp, escort.lane, escort.hp];
  }
  assert.deepEqual(play(), [46, 0, 60]);
  assert.deepEqual(play('fold-tandem'), [46, 1, 60]);
  assert.deepEqual(play('fold-flare'), [46, 0, 60]);
  assert.deepEqual(play('fold-tandem', 'fold-flare'), [36, 1, 60]);
});

test('Double stitch cuts a bystander on each crossing and returns to the actual entrance', () => {
  const { c, spawn, advance, marks } = scenario('fold-ticket', 'fold-seam');
  const leader = spawn(0, 10);
  const bend = spawn(1, 11.5);
  bend.y = 3;
  const beyond = spawn(0, 9.9);
  gate.fire(c, tower, leader);
  assert.equal(bend.hp, 48);
  c.move(leader, 1, 14);
  advance(29);
  assert.equal(leader.lane, 1);
  advance(30);
  assert.deepEqual([leader.lane, leader.p, bend.hp, beyond.hp], [0, 10, 36, 60]);
  assert.deepEqual(marks, ['fold-seam', 'fold-seam', 'fold-ticket']);
  gate.fire(c, tower, leader);
  assert.equal(leader.lane, 0);
});

test('Foldgate respects refused crossings and lost passengers', () => {
  const { c, spawn, advance, marks } = scenario('fold-ticket', 'fold-tandem');
  const leader = spawn(0, 8);
  const escort = spawn(0, 7);
  gate.fire({ ...c, move() {} }, tower, leader);
  assert.deepEqual([leader.lane, leader.hp, escort.lane], [0, 46, 0]);
  gate.fire(c, tower, leader);
  c.hit(leader, 60);
  c.enemies.splice(c.enemies.indexOf(escort), 1);
  advance(30);
  assert.deepEqual(marks, ['fold-tandem']);
});

test('Last Wager checks distance at payout and loses the stake on a leak', () => {
  for (const p of [20.9, 21, 25]) {
    const { c, spawn, advance } = scenario();
    const e = spawn(0, 20);
    bet.fire(c, tower, e);
    advance(11);
    assert.equal(e.hp, 60);
    c.move(e, 0, p);
    if (p === 25) c.enemies.pop();
    advance(12);
    assert.equal(e.hp, p === 25 ? 60 : p === 21 ? 28 : 44);
  }
});

test('Advance and Cash out create a six-tile instant payout zone together', () => {
  function play(p, ...parts) {
    const { c, spawn, marks } = scenario(...parts);
    const e = spawn(0, p);
    bet.fire(c, tower, e);
    return [e.p, e.hp, ...marks];
  }
  assert.deepEqual(play(19, 'wager-advance'), [21, 60, 'wager-advance']);
  assert.deepEqual(play(19, 'wager-call'), [19, 60]);
  assert.deepEqual(play(19, 'wager-advance', 'wager-call'), [21, 28, 'wager-advance', 'wager-call']);
  assert.deepEqual(play(22, 'wager-advance', 'wager-call', 'wager-bond'), [22, 28, 'wager-call']);
  assert.deepEqual(play(18.9, 'wager-advance', 'wager-call'), [20.9, 60, 'wager-advance']);
});

test('Family fortune passes the debt once around the original mark, never the corpse', () => {
  const { c, spawn, advance, marks } = scenario('wager-bond', 'wager-heir');
  const debtor = spawn(0, 12);
  bet.fire(c, tower, debtor);
  const nearCorpse = spawn(0, 19);
  const heir = spawn(0, 12);
  const tail = spawn(0, 10);
  c.move(debtor, 0, 19);
  c.hit(debtor, 60);
  advance(33);
  assert.equal(heir.hp, 60);
  advance(80);
  assert.deepEqual([nearCorpse.hp, heir.hp, tail.hp], [60, 28, 60]);
  assert.deepEqual(marks, ['wager-bond', 'wager-heir']);
});

test('Family fortune v1 rescues a losing Long bond defence by the Core', () => {
  // Extra HP keeps the whole formation in play for every paired comparison.
  function replay(...parts) {
    const towers = [9, 10, 11].map(site => ({ family: 'wager', site, parts }));
    const battle = finish(createBattle({
      map: island(12), army: 1, wave: 6, hp: 50, towers, version: 1, visual: false,
    }));
    assert.equal(battle.kills + battle.leaks, battle.queue.length);
    return battle.leaks;
  }
  const ordinary = replay();
  const delayed = replay('wager-bond');
  const insured = replay('wager-heir');
  const pair = replay('wager-bond', 'wager-heir');
  assert.ok(delayed > ordinary);
  assert.ok(insured > 0);
  assert.equal(pair, 0);
});
