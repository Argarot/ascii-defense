import assert from 'node:assert/strict';
import test from 'node:test';
import { families } from './signal.mjs';
import { island } from '../islands.mjs';
import { createBattle, finish } from '../simulation.mjs';

const [dynamo, yoke] = families;

function range(weapon, parts, version = 1) {
  const t = { family: weapon.id, x: 0, y: 0, site: 0, memory: {} };
  const effects = [], delayed = [], marks = [];
  const c = {
    b: { version }, tick: 0, towers: [t], enemies: [],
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

test('Third-generation Old debts collects pre-hit partner wounds and shares later damage both ways', () => {
  function linked(version) {
    const { c, shoot, enemy, settle } = range(yoke, [3], version);
    const a = enemy(1, 0, 77), b = enemy(3, 1, 74);
    shoot(a);
    c.hit(a, 2);
    c.hit(b, 4);
    settle();
    return [a.hp, b.hp];
  }
  // The partner used to take 3 old + 11 opening + 2 new. Only the 2 new now cross back.
  assert.deepEqual(linked(2), [54, 54]);
  assert.deepEqual(linked(3), [54, 68]);
});

test('Old debts needs an injured partner. Bloodhound can supply one from outside the crossing', () => {
  function linked(parts) {
    const { shoot, enemy, settle, marks } = range(yoke, parts, 3);
    const a = enemy(1, 0, 60), b = enemy(3, 1), injured = enemy(8, 1, 65);
    shoot(a);
    settle();
    return [a.hp, b.hp, injured.hp, marks];
  }
  assert.deepEqual(linked([3]), [49, 80, 65, []]);
  assert.deepEqual(linked([2, 3]), [34, 80, 65, ['yoke-scent', 'yoke-ledger']]);
});

test('Extra knot cannot spread old wounds from one partner to another', () => {
  const { shoot, enemy, settle } = range(yoke, [0, 3], 3);
  const a = enemy(1, 0), b = enemy(2, 1, 70), rear = enemy(4, 0, 71);
  shoot(a);
  settle();
  assert.deepEqual([a.hp, b.hp, rear.hp], [51, 70, 71]);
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

test('Two identical Dynamos stop feeding extra charge in generation two', () => {
  function start(version, family) {
    const { c, shoot, enemy, marks } = range(dynamo, [0, 1], version);
    const a = enemy(1, 0);
    c.towers.push({ site: 1, family, x: 3, y: 0, ready: 32 });
    shoot(a);
    c.tick = 12;
    shoot(a);
    return [a.hp, c.towers[1].ready, marks.length];
  }
  assert.deepEqual(start(1, 'dynamo'), [60, 24, 3]);
  assert.deepEqual(start(2, 'dynamo'), [68, 32, 0]);
  assert.deepEqual(start(2, 'yoke'), [60, 24, 3]);
});

test('Generation two routes relay to a fresh target and never hits the overlap twice', () => {
  function volley(version) {
    const { c, t, shoot, enemy } = range(dynamo, [2], version);
    const a = enemy(1, 0), b = enemy(2, 0), d = enemy(3, 0);
    t.memory.charge = 2;
    c.towers.push({ site: 1, family: 'yoke', x: 2, y: 0 });
    shoot(a);
    return [a.hp, b.hp, d.hp];
  }
  assert.deepEqual(volley(1), [58, 64, 80]);
  assert.deepEqual(volley(2), [66, 72, 72]);
});

test('Yoke counterexample on two Wellsprings. Both parts together disrupt lane switching', () => {
  const map = island(2);
  const compare = parts => {
    const towers = [
      { family: 'yoke', site: 8, parts: parts.map(index => yoke.parts[index].id) },
      { family: 'yoke', site: 11, parts: [] },
    ];
    const b = finish(createBattle({ map, army: 5, wave: 5, towers, version: 1, visual: false }));
    return [b.leaks, b.stats['terrain-spring']];
  };
  assert.deepEqual([[], [0], [1], [0, 1]].map(compare), [[2, 22], [0, 22], [0, 22], [8, 14]]);
});

test('A mixed Dynamo and Yoke keep the overload payoff against Switchyard', () => {
  // Force the workshop sandbox to face the sixth wave with enough HP to count every breach.
  const map = island(1);
  const compare = parts => {
    const towers = [
      { family: 'dynamo', site: 6, parts: parts.map(index => dynamo.parts[index].id) },
      { family: 'yoke', site: 11, parts: [] },
    ];
    const config = { version: 2, build: 'dynamo1' };
    return finish(createBattle({ map, army: 3, wave: 6, towers, hp: 100, config, visual: false })).leaks;
  };
  assert.deepEqual([[], [0], [1], [0, 1]].map(compare), [21, 17, 21, 0]);
});

test('Bloodhound saves nine HP with third-generation Old debts in the sandbox', () => {
  const map = island(8501);
  const compare = parts => {
    const towers = [6, 3].map(site => ({
      family: 'yoke', site, parts: parts.map(index => yoke.parts[index].id),
    }));
    const config = { version: 3, build: 'yoke2' };
    return finish(createBattle({ map, army: 8606, wave: 5, towers, config, visual: false })).hp;
  };
  assert.deepEqual([[], [2], [3], [2, 3]].map(compare), [0, 0, 6, 15]);
});
