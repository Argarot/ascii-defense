import assert from 'node:assert/strict';
import test from 'node:test';
import { families } from './signal.mjs';

const [dynamo, yoke] = families;

function range(weapon, parts) {
  const t = { x: 0, y: 0, site: 0, memory: {} };
  const effects = [], delayed = [], marks = [];
  const c = {
    tick: 0, towers: [t], enemies: [],
    has: id => parts.some(i => weapon.parts[i].id === id),
    fx: type => effects.push(type),
    mark: id => marks.push(id),
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    near: (pos, radius) => c.enemies.filter(e => e.hp > 0 && c.dist(e, pos) <= radius)
      .sort((a, b) => b.p - a.p),
    later: (ticks, callback) => delayed.push({ when: c.tick + ticks, callback }),
    hit: (e, damage) => {
      assert.ok(e.hp > 0 && c.enemies.includes(e));
      e.hp = Math.max(0, e.hp - damage);
      return e.hp === 0;
    },
    push: (e, distance) => { e.p -= distance; },
  };
  const enemy = (x, lane, hp = 80) => {
    const e = { x, y: 0, lane, p: 12 - x, hp, maxHp: 80 };
    c.enemies.push(e);
    return e;
  };
  const shoot = e => weapon.fire(c, t, e);
  const settle = () => {
    for (const d of delayed.splice(0)) {
      assert.equal(d.when, c.tick + 12);
      d.callback({ ...c, tick: d.when });
    }
    assert.equal(delayed.length, 0);
  };
  return { c, t, effects, delayed, marks, enemy, shoot, settle };
}

test('Dynamo stores two charges then overloads at the struck cell, even on a kill', () => {
  const { c, t, shoot, marks, enemy, effects } = range(dynamo, []);
  const a = enemy(1, 0, 18), b = enemy(2, 1), d = enemy(3, 1);
  for (let i = 0; i < 3; i++) {
    c.tick = i * dynamo.period;
    shoot(a);
    assert.equal(t.memory.charge, (i + 1) % 3);
  }
  assert.deepEqual([a.hp, b.hp, d.hp], [0, 72, 80]);
  assert.equal(effects.filter(type => type === 'ring').length, 1);
  assert.deepEqual(marks, []);
});

test('Only the two-part drive advances the partner on bolt two', () => {
  function paired(parts, x = 6, ready = 30) {
    const { c, shoot, enemy } = range(dynamo, parts);
    const a = enemy(1, 0);
    const ally = { site: 3, x, y: 0, ready };
    c.towers.push(ally);
    shoot(a);
    c.tick = 12;
    shoot(a);
    return [a.hp, ally.ready];
  }
  assert.deepEqual(paired([]), [68, 30]);
  assert.deepEqual(paired([0]), [60, 30]);
  assert.deepEqual(paired([1]), [68, 30]);
  assert.deepEqual(paired([0, 1]), [60, 22]);
  assert.deepEqual(paired([0, 1], 6.01), [68, 30]);
  assert.deepEqual(paired([0, 1], 6, 14), [60, 13]);
  assert.deepEqual(paired([0, 1], 6, 0), [68, 0]);
});

test('Relay copies one overload and gives Ground loop a second, stationary footprint', () => {
  function paired(parts) {
    const { c, shoot, enemy, settle, delayed } = range(dynamo, parts);
    const a = enemy(1, 0), remote = enemy(9, 1);
    c.towers.push({ site: 2, x: 9, y: 1, ready: 0 }, { site: 1, x: 10, y: 0, ready: 0 });
    for (let i = 0; i < 3; i++) {
      c.tick = i * dynamo.period;
      shoot(a);
    }
    const next = enemy(8, 1);
    remote.x = 12;
    assert.ok(delayed.length <= 2);
    settle();
    return [remote.hp, next.hp];
  }
  assert.deepEqual(paired([]), [80, 80]);
  assert.deepEqual(paired([2]), [72, 80]);
  assert.deepEqual(paired([3]), [80, 80]);
  assert.deepEqual(paired([2, 3]), [72, 72]);
});

test('Yoke copies actual later wounds in both directions, once per settlement', () => {
  const { shoot, enemy, settle, c } = range(yoke, []);
  const a = enemy(1, 0), b = enemy(3, 1);
  shoot(a);
  c.hit(a, 6);
  c.hit(b, 40);
  settle();
  assert.deepEqual([a.hp, b.hp], [45, 34]);
});

test('Extra knot plus Recoil cord hauls back a single-file convoy on a kill', () => {
  function paired(parts) {
    const { shoot, enemy, settle, c } = range(yoke, parts);
    const a = enemy(1, 0, 14), b = enemy(2, 0), rear = enemy(4, 0);
    shoot(a);
    c.hit(a, 50);
    settle();
    return [b.hp, b.p, rear.hp, rear.p];
  }
  assert.deepEqual(paired([]), [80, 10, 80, 8]);
  assert.deepEqual(paired([0]), [80, 10, 77, 8]);
  assert.deepEqual(paired([1]), [80, 10, 80, 8]);
  assert.deepEqual(paired([0, 1]), [80, 10, 77, 6]);
});

test('Bloodhound and Old debts can use an injured enemy beyond normal range', () => {
  function paired(parts) {
    const { shoot, enemy, settle } = range(yoke, parts);
    const a = enemy(1, 0), across = enemy(4, 1), distant = enemy(9, 0, 57);
    shoot(a);
    settle();
    return [a.hp, across.hp, distant.hp];
  }
  assert.deepEqual(paired([]), [69, 80, 57]);
  assert.deepEqual(paired([2]), [69, 80, 57]);
  assert.deepEqual(paired([3]), [69, 69, 57]);
  assert.deepEqual(paired([2, 3]), [51, 80, 46]);
});

test('A leaked foe leaves the link without passing on wounds or triggering Recoil cord', () => {
  const { shoot, enemy, settle, c, marks } = range(yoke, [1, 3]);
  const a = enemy(1, 0), b = enemy(2, 1, 60);
  shoot(a);
  b.leaked = true;
  c.enemies.pop();
  settle();
  assert.deepEqual([a.hp, a.p, b.hp], [69, 11, 60]);
  assert.deepEqual(marks, []);
});
