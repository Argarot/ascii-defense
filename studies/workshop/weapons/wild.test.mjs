import test from 'node:test';
import assert from 'node:assert/strict';
import { act, decode, encode, start } from '../replay.mjs';
import { families } from './wild.mjs';

const [morel, retort] = families;

// Focus on the timing boundary. The test moves hosts only when the scenario requires it.
function trial(family, fittings, positions, version = 1) {
  const tower = { x: 0, y: 0, memory: {} };
  const foes = positions.map((x, id) => ({ id, x, y: 0, lane: 0, hp: 60 }));
  const marks = [];
  const pending = new Map();
  const c = {
    b: { version }, enemies: foes,
    tick: 0,
    has: id => fittings.includes(family.parts.findIndex(p => p.id === id)),
    mark: id => marks.push(id),
    hit: (e, damage) => {
      assert.ok(e.hp > 0 && !e.leaked, 'No shots after death or a breach');
      e.hp -= damage;
      return e.hp <= 0;
    },
    slow: (e, ticks) => { e.until = c.tick + ticks; },
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    near: (p, r) => foes.filter(e => e.hp > 0 && !e.leaked && c.dist(e, p) <= r),
    fx: () => {},
    later: (ticks, fn) => {
      const at = c.tick + ticks;
      if (!pending.has(at)) pending.set(at, []);
      pending.get(at).push(fn);
    },
  };
  return {
    fire: (id = 0) => family.fire(c, tower, foes[id]),
    until(time) {
      while (c.tick < time) {
        ++c.tick;
        for (const fn of pending.get(c.tick) ?? []) fn(c);
        pending.delete(c.tick);
      }
    },
    damage: () => foes.map(e => 60 - e.hp),
    foes, marks, pending,
  };
}

test('Morel carries the initial bud to its host’s new position before hopping once', () => {
  const game = trial(morel, [], [0, 5, 6]);
  game.fire();
  game.foes[0].x = 4;
  game.until(11);
  assert.deepEqual(game.damage(), [8, 0, 0]);
  game.until(12);
  assert.deepEqual(game.damage(), [14, 0, 0]);
  game.until(24);
  assert.deepEqual(game.damage(), [14, 6, 0]);
  assert.equal(game.pending.size, 0);
});

test('Fairy ring needs a third close target for a paired detonation', () => {
  const damage = [];
  for (const parts of [[], [0], [1], [0, 1]]) {
    const game = trial(morel, parts, [1, 2, 3, 8]);
    game.fire();
    game.until(80);
    damage.push(game.damage());
    assert.equal(game.pending.size, 0);
  }
  assert.deepEqual(damage, [
    [14, 6, 0, 0],
    [14, 6, 6, 0],
    [14, 6, 0, 0],
    [23, 15, 15, 0],
  ]);
  const far = trial(morel, [0, 1], [3, 1, 5]);
  far.fire();
  far.until(24);
  assert.deepEqual(far.damage(), [14, 6, 6]);
});

test('Grave garden catches a fresh follower at the fallen host’s last position', () => {
  for (const parts of [[], [2], [3], [2, 3]]) {
    const game = trial(morel, parts, [2, 7]);
    game.foes[0].hp = 8;
    game.fire();
    game.until(27);
    game.foes[1].x = 2;
    game.until(28);
    assert.equal(game.foes[1].hp, parts.length === 2 ? 51 : 60);
    assert.equal(game.foes[1].until, parts.length === 2 ? 50 : undefined);
  }
});

test('a leak never serves as a husk or riding solvent', () => {
  for (const family of families) {
    const game = trial(family, [2, 3], [0, 1]);
    game.fire();
    game.foes[0].leaked = true;
    game.until(20);
    if (family === retort) game.fire(1);
    game.until(80);
    assert.equal(game.foes[1].hp, family === retort ? 51 : 60);
    assert.equal(game.pending.size, 0);
  }
});

test('Double boiler needs two lanes in range and uses each dose once', () => {
  const runs = [];
  for (const parts of [[], [0], [1], [0, 1]]) {
    const game = trial(retort, parts, [-2, 2]);
    game.foes[1].lane = 1;
    game.fire();
    game.until(20);
    game.fire();
    runs.push(game.damage());
  }
  assert.deepEqual(runs, [[28, 0], [28, 9], [28, 9], [28, 28]]);
  const merge = trial(retort, [0, 1], [1, 2]);
  merge.foes[1].lane = 1;
  merge.fire();
  merge.until(20);
  merge.fire();
  assert.deepEqual(merge.damage(), [38, 38]);
  const single = trial(retort, [0, 1], [1, 2, 5.1]);
  single.foes[2].lane = 1;
  single.fire();
  single.until(20);
  single.fire();
  assert.deepEqual(single.damage(), [28, 10, 0]);
});

test('Walking bomb requires both parts to reach a distant cluster on death', () => {
  for (const parts of [[], [2], [3], [2, 3]]) {
    const game = trial(retort, parts, [0, 5]);
    game.fire();
    game.foes[0].x = 4;
    game.foes[0].hp = 0;
    game.until(10);
    assert.equal(game.foes[1].hp, parts.length === 2 ? 50 : 60);
    game.until(20);
    game.fire(1);
    assert.equal(game.foes[1].hp, parts.includes(2) ? 41 : 51);
    game.until(61);
    assert.equal(game.pending.size, 0);
  }
});

test('a catalyst needs a fresh unspent pool at its landing point', () => {
  for (const [gap, at, expected] of [[2.4, 59, 28], [2.41, 59, 18], [2, 60, 18]]) {
    const game = trial(retort, [], [0]);
    game.fire();
    game.foes[0].x = gap;
    game.until(at);
    game.fire();
    assert.equal(game.damage()[0], expected);
  }
});

test('V2 Mordant reaches the trail behind the casualty without stacking doses', () => {
  for (const version of [1, 2]) {
    const game = trial(retort, [2, 3], [0, 0, 3, 6], version);
    game.fire();
    for (let tick = 1; tick <= 6; tick++) {
      game.foes[0].x = tick;
      game.until(tick);
    }
    game.foes[0].hp = 0;
    game.until(7);
    assert.deepEqual(game.damage().slice(1), version === 2 ? [10, 10, 10] : [0, 0, 10]);
    assert.deepEqual(game.marks, ['retort-glue', 'retort-vent']);
  }
});

test('V2 Mordant lets a spark ignite the tail but does not paint a lane jump', () => {
  const game = trial(retort, [2], [0, 0, 3, 6], 2);
  game.fire();
  game.foes[0].x = 6;
  game.until(20);
  game.fire(1);
  assert.deepEqual(game.damage(), [19, 19, 0, 10]);
});

test('V3 Walking bomb flares once more at 0.5s, catching a new arrival on the trail', () => {
  for (const [version, parts] of [[2, [2, 3]], [3, [3]], [3, [2, 3]]]) {
    const game = trial(retort, parts, [0, 0, 8], version);
    game.fire();
    game.foes[0].x = 3;
    game.foes[0].hp = 0;
    game.until(1);
    assert.deepEqual(game.damage().slice(1), [10, 0]);
    game.foes[2].x = 1;
    game.until(10);
    assert.deepEqual(game.damage().slice(1), [10, 0]);
    game.until(11);
    const repeats = version === 3 && parts.includes(2);
    assert.deepEqual(game.damage().slice(1), repeats ? [20, 10] : [10, 0]);
    assert.equal(game.pending.size, 0);
  }
});

test('V3 Walking bomb has no second flare when a spark spends the solvent first', () => {
  const game = trial(retort, [2, 3], [0, 1], 3);
  game.fire();
  game.until(20);
  game.fire();
  game.foes[0].hp = 0;
  game.until(40);
  assert.equal(game.damage()[1], 10);
  assert.equal(game.pending.size, 0);
});

test('Walking bomb replays preserve both a gain and the lost clean defence', () => {
  function compare(seed, army) {
    const play = (version, mask) => {
      let s = start({ seed, army, build: 'retort2', version });
      for (const t of s.towers) {
        for (const [i, id] of t.parts.entries()) {
          if (!(mask & (1 << i))) s = act(s, ['fit', t.site, id]);
        }
      }
      return act(decode(encode(s)), ['wave']).hp;
    };
    return [play(1, 3), play(2, 0), play(2, 1), play(2, 2), play(2, 3)];
  }
  // Selected showcase cases, with the same enemy pressure in both editions.
  // Read as original pair, bare, Mordant, Rupture seal, revised pair.
  assert.deepEqual(compare(5, 3), [9, 7, 8, 9, 14]);
  assert.deepEqual(compare(3, 2), [15, 12, 12, 13, 13]);
});
