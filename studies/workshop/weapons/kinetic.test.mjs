import test from 'node:test';
import assert from 'node:assert/strict';
import { families } from './kinetic.mjs';
import { island } from '../islands.mjs';
import { createBattle, finish } from '../simulation.mjs';

const [wheel, toss] = families;

// Two straight parallel roads. A move on the first increases x by one per
// tile of progress. Delayed hits see a fresh set of positions.
function rig(gun, parts, positions) {
  const tower = { x: 0, y: 0 };
  const foes = positions.map(([x, y, hp = 60, lane = 0], id) =>
    ({ id, hp, x, y, lane, p: x, tags: {}, slowed: 0 }));
  const queue = [];
  const marks = [];
  const c = {
    tick: 0, enemies: foes,
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    near: (pt, r) => foes.filter(e => e.hp > 0 && c.dist(pt, e) <= r)
      .sort((a, b) => b.p - a.p),
    has: id => parts.includes(id),
    mark: id => marks.push(id),
    hit(e, damage) {
      assert.ok(e.hp > 0, 'a dead raider must never take another hit');
      const killed = e.hp <= damage;
      e.hp -= damage;
      return killed;
    },
    move(e, lane, p) { Object.assign(e, { lane, p, x: p }); },
    push(e, amount) { c.move(e, e.lane, Math.max(0, e.p - amount)); },
    slow(e, ticks) { e.slowed = ticks; },
    fx() {},
    later(ticks, fn) { queue.push([ticks, fn]); },
  };
  return {
    foes, tower, marks, c,
    fire: () => gun.fire(c, tower, foes[0]),
    advance() {
      const start = c.tick;
      for (const [dt, callback] of queue.splice(0).sort(([a], [b]) => a - b)) {
        for (const e of foes) {
          const stride = e.slowed ? 0.05 : 0.10;
          c.move(e, e.lane, e.p + (start + dt - c.tick) * stride);
        }
        c.tick = start + dt;
        callback({ ...c });
      }
    },
  };
}

test('a skip follows shot direction and stops at the first aligned raider', () => {
  const trial = rig(wheel, [], [[4, 0], [3, 0], [2, 0], [1, 0]]);
  trial.tower.x = 6;
  trial.fire();
  assert.deepEqual(trial.foes.map(e => e.hp), [47, 52, 60, 60]);
});

test('bank pin turns a side-on miss into a sweep, individual parts cannot clear the tail', () => {
  const [bank, rack] = wheel.parts.map(p => p.id);
  for (const parts of [[], [bank], [rack], [bank, rack]]) {
    const trial = rig(wheel, parts, [[4, 0], [3, 0], [2, 0], [1, 0], [0, 0]]);
    trial.fire();
    assert.equal(trial.foes[1].hp, parts.includes(bank) ? 52 : 60);
    assert.equal(trial.foes[3].hp, parts.length === 2 ? 52 : 60);
    assert.equal(trial.foes[4].hp, 60);
    assert.deepEqual(trial.marks, parts.includes(bank) ? parts : []);
  }
});

test('a wheel can cross its own returning line and break one rivet, even on a lethal hit', () => {
  const trial = rig(wheel, ['wheel-return', 'wheel-burr'], [[5, 0, 20], [5, 1.2, 40, 1]]);
  trial.tower.x = 8;
  trial.fire();
  assert.equal(trial.foes[0].hp, 7);
  trial.advance();
  assert.deepEqual(trial.marks, ['wheel-return', 'wheel-burr']);
  assert.equal(trial.foes[1].hp, 31);
});

test('a late wheel cannot break an expired rivet or rearm the shards', () => {
  const trial = rig(wheel, ['wheel-burr'], [[5, 0, 80]]);
  trial.fire();
  trial.c.tick = 33;
  trial.fire();
  assert.deepEqual(trial.marks, []);
  trial.c.tick = 34;
  trial.fire();
  assert.deepEqual(trial.marks, ['wheel-burr']);
  assert.equal(trial.foes[0].hp, 80 - 13 * 3 - 9);
});

test('the long throw scrapes intervening targets and no enemy can be thrown twice', () => {
  const trial = rig(toss, ['toss-sling', 'toss-skid'],
    [[9, 0], [8, 0], [6, 0], [4, 0], [3.5, 1, 60, 1]]);
  trial.fire();
  assert.equal(trial.foes[0].p, 4);
  assert.deepEqual(trial.foes.map(e => e.hp), [42, 49, 49, 50, 60]);
  assert.deepEqual(trial.marks, ['toss-sling', 'toss-skid']);
  trial.c.move(trial.foes[0], 0, 9);
  toss.fire(trial.c, { x: 8, y: 1 }, trial.foes[0]);
  assert.equal(trial.foes[0].p, 9);
  assert.deepEqual(trial.foes.map(e => e.hp), [24, 49, 49, 50, 60]);
});

test('one second fuse misses moving targets unless the net catches them first', () => {
  const [net, fuse] = toss.parts.slice(2).map(p => p.id);
  for (const parts of [[], [net], [fuse], [net, fuse]]) {
    const trial = rig(toss, parts, [[7, 0], [5, 0]]);
    trial.fire();
    trial.advance();
    assert.equal(trial.foes[1].hp, parts.length === 2 ? 36 : 50);
    assert.equal(trial.marks.includes(fuse), parts.length === 2);
  }
});

test('throwing a lone target is a shove with no free detonation', () => {
  const trial = rig(toss, toss.parts.map(p => p.id), [[7, 0], [6, 1, 30, 1]]);
  trial.fire();
  trial.advance();
  assert.equal(trial.foes[0].p, 6.2);
  assert.deepEqual(trial.marks, []);
  assert.equal(trial.foes[1].hp, 30);
});

// Forced comparisons of a single wave. All four orders have the same two
// towers. These examples cannot establish how often a pair is offered.
function compare(gun, offset, seed, army, sites) {
  const [a, b] = gun.parts.slice(offset, offset + 2).map(part => part.id);
  const map = island(seed);
  return [[], [a], [b], [a, b]].map(parts => {
    const towers = sites.map(site => ({ family: gun.id, site, parts }));
    const result = finish(createBattle({ map, army, wave: 5, towers, version: 1, visual: false }));
    assert.ok(!result.timeout);
    return result.hp;
  });
}

test('v1 long throws make the skid plate pay for the extra reach', () => {
  assert.deepEqual(compare(toss, 0, 7005, 6, [8, 6]), [3, 4, 3, 15]);
});

test('v1 slowing a crowd can help a fuse or leave the next shot worse off', () => {
  assert.deepEqual(compare(toss, 2, 7012, 13, [6, 4]), [0, 4, 7, 15]);
  assert.deepEqual(compare(toss, 2, 7008, 9, [7, 4]), [0, 0, 14, 13]);
});
