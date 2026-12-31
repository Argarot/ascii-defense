import { test } from 'node:test';
import assert from 'node:assert/strict';
import { families } from './industry.mjs';

const [kiln, clock] = families;
const foe = (id, x, y = 2, hp = 50) => ({ id, x, y, p: x, hp, maxHp: hp, tags: {}, lane: 0 });

// A straight road with manual arrivals isolates the exact timing of each trap
// and the clock's geometry from changes to enemy armour and route generation.
function rig(weapon, indices, enemies) {
  const t = { x: 4, y: 5, memory: {} };
  const parts = indices.map(i => weapon.parts[i].id);
  const pending = new Map();
  const marks = [];
  const c = {
    tick: 0, enemies,
    has: id => parts.includes(id),
    mark: id => marks.push(id),
    fx() {},
    hit(e, n) {
      assert.ok(e.hp > 0);
      e.hp -= n;
      return e.hp <= 0;
    },
    slow(e, n) { e.slowUntil = c.tick + n; },
    push(e, n) { e.x -= n; e.p -= n; },
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    near: (p, r) => enemies.filter(e => e.hp > 0 && c.dist(e, p) <= r).sort((a, b) => b.p - a.p),
    later(n, fn) {
      const tick = c.tick + n;
      pending.set(tick, [...(pending.get(tick) || []), fn]);
    },
  };
  return {
    marks, pending,
    fire(e) { weapon.fire(c, t, e); },
    until(tick) {
      while (c.tick < tick) {
        c.tick++;
        for (const fn of pending.get(c.tick) || []) fn(c);
        pending.delete(c.tick);
      }
    },
  };
}

test('a plate waits for traffic, can miss and expires', () => {
  const lead = foe(1, 4, 2, 15);
  const next = foe(2, 2);
  const r = rig(kiln, [], [lead, next]);
  r.fire(lead);
  assert.equal(lead.hp, 0);
  r.until(69);
  assert.equal(next.hp, 50);
  next.x = 4;
  r.until(70);
  assert.equal(next.hp, 36);
  assert.equal(r.pending.size, 0);

  const miss = rig(kiln, [], []);
  miss.fire(foe(3, 4, 2, 1));
  miss.until(71);
  assert.equal(miss.pending.size, 0);
});

test('Rolling foundry casts three times, even in a pack with no further kills', () => {
  const lead = foe(1, 4, 2, 15);
  const pack = [2, 3, 4, 5].map(i => foe(i, 4));
  const neighbour = { ...foe(6, 4, 3), lane: 1 };
  const r = rig(kiln, [0, 1], [lead, ...pack, neighbour]);
  r.fire(lead);
  r.until(100);
  assert.deepEqual(pack.map(e => e.hp), [16, 16, 16, 20]);
  assert.equal(neighbour.hp, 20);
  assert.equal(r.marks.filter(id => id === 'kiln-return').length, 2);
  assert.equal(r.marks.filter(id => id === 'kiln-bellows').length, 3);
  assert.equal(r.pending.size, 0);
});

test('Brake drum needs both fittings to recapture a lone runner', () => {
  const runs = [[], [2], [3], [2, 3]].map(parts => {
    const runner = foe(1, 4);
    const r = rig(kiln, parts, [runner]);
    r.fire(runner);
    runner.x = runner.p = 5.5;
    r.until(10);
    return [runner.hp, runner.p];
  });
  assert.deepEqual(runs, [[35, 5.5], [35, 5.5], [35, 5.5], [21, 4]]);
});

test('no second peel after a heal, and winch respects lanes and road distance', () => {
  const runner = foe(1, 4);
  const other = { ...foe(2, 6), lane: 1 };
  const far = { ...foe(3, 6), p: 14 };
  const r = rig(kiln, [2, 3], [runner, other, far]);
  r.fire(runner);
  runner.hp = runner.maxHp;
  r.fire(runner);
  runner.x = runner.p = 10;
  r.until(75);
  assert.deepEqual(r.marks, ['kiln-peel']);
  assert.deepEqual([other.p, far.p], [6, 14]);
});

test('Scissor lift changes whom the snap hits, including the risk of missing a leader', () => {
  const runs = [[], [0], [1], [0, 1]].map(parts => {
    const lead = foe(2, 2, 1);
    const far = foe(3, 8);
    const inside = foe(4, 4, 3.5);
    const outside = foe(5, 4, 7);
    const r = rig(clock, parts, [lead, far, inside, outside]);
    r.fire(foe(1, 0));
    r.until(20);
    r.fire(lead);
    return [lead.hp, far.hp, inside.hp, outside.hp];
  });
  assert.deepEqual(runs, [
    [36, 50, 50, 50], [50, 36, 50, 50], [36, 50, 50, 50], [50, 36, 36, 50],
  ]);
});

test('Double take holds the original wire in space and catches later arrivals', () => {
  const pin = foe(1, 1);
  const snap = foe(2, 7);
  const arrival = foe(3, 4, 4);
  const r = rig(clock, [2, 3], [pin, snap, arrival]);
  r.fire(pin);
  pin.y = 5;
  r.until(20);
  r.fire(snap);
  assert.equal(snap.slowUntil, 44);
  snap.y = 4;
  arrival.y = 2;
  r.until(31);
  assert.equal(arrival.hp, 50);
  r.until(32);
  assert.deepEqual([pin.hp, snap.hp, arrival.hp], [36, 36, 36]);
  assert.equal(arrival.slowUntil, 56);
  assert.ok(r.marks.includes('escapement-echo'));
});

test('coincident pins cannot turn a zero-area fan into a map-wide attack', () => {
  const stationary = foe(1, 4);
  const nearby = foe(2, 4.65);
  const distant = foe(3, 4, 8);
  const r = rig(clock, [1], [stationary, nearby, distant]);
  r.fire(stationary);
  r.until(20);
  r.fire(stationary);
  assert.deepEqual([stationary.hp, nearby.hp, distant.hp], [22, 36, 50]);
});
