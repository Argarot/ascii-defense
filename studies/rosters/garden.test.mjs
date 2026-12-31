import test from 'node:test';
import assert from 'node:assert/strict';
import game, { rematch } from './garden.mjs';

const orchard = ['reef', 'lamp', 'stilts', 'lime', 'puff', 'lamp'];
function play(seed, policy, model = game) {
  const run = model.create(seed);
  const path = [],
    damage = [];
  let hp = 10;
  while (path.length < 6 && hp > 0) {
    const now = run.offer(path);
    const id = policy(path, now);
    assert.ok(now.choices.some((c) => c.id === id));
    path.push(id);
    const wave = run.battle(path);
    hp -= wave.damage;
    damage.push(wave.damage);
  }
  return { path, damage, hp };
}
const line = (ids) => (path) => ids[path.length];

test('Offers stay matched across starts and purchases', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 32; seed++) {
    const { offer } = game.create(seed);
    const garden = [],
      alternative = [];
    for (let wave = 1; wave <= 6; wave++) {
      const now = offer(garden);
      assert.deepEqual(now, offer(alternative));
      assert.ok(now.forecast.length <= 150);
      const ids = now.choices.map((c) => c.id);
      assert.equal(new Set(ids).size, wave === 1 ? 2 : 4);
      assert.equal(ids.includes('plain'), wave !== 1);
      for (const c of now.choices) {
        assert.ok(c.name.length <= 24 && c.desc.length <= 110);
        seen.add(c.name);
      }
      const choice = game.pick(garden, now);
      assert.ok(ids.includes(choice));
      garden.push(choice);
      alternative.push(wave === 1 ? ids.find((id) => id !== choice) : 'plain');
    }
  }
  for (const name of game.roster.parts) assert.ok(seen.has(name));
});

test('Replay, skip and a fresh run resolve identically including every captured tick', () => {
  const run = game.create(1);
  const captured = run.battle(orchard, true);
  assert.deepEqual(captured, game.create(1).battle(orchard, true));
  assert.deepEqual({ ...captured, frames: [] }, run.battle(orchard));
  assert.equal(captured.ticks, 221);
  assert.equal(captured.frames.length, captured.ticks);
  for (const [i, frame] of captured.frames.entries()) assert.equal(i, frame.tick);
  assert.equal(captured.kills, 24);
  assert.deepEqual(captured.stats, {
    planted: 44,
    reseeded: 24,
    eaten: 26,
    crossfire: 32,
    bursts: 44,
  });
});

test('Shells seal growing sites and lime lets those kills seed instead', () => {
  const run = game.create(1);
  const plain = run.battle(orchard.with(3, 'plain'), true);
  const lime = run.battle(orchard, true);
  assert.deepEqual(plain.frames[0].board, lime.frames[0].board);
  assert.equal(plain.spawned, lime.spawned);
  assert.ok(plain.frames.at(-1).shells.some(Boolean));
  assert.equal(plain.stats.reseeded, 7);
  assert.equal(lime.frames.at(-1).shells.some(Boolean), false);
  for (const f of plain.frames)
    for (const [k, sealed] of f.shells.entries()) {
      if (sealed) assert.equal(f.crop[k], null);
    }
});

test('Each plain purchase adds all four dawn combs from both starts', () => {
  for (const id of ['reef', 'haven']) {
    const path = [id],
      run = game.create(1);
    for (let wave = 1; wave <= 6; wave++) {
      const { frames } = run.battle(path, true);
      assert.equal(frames[0].crop.filter(Boolean).length, 4 * wave);
      path.push('plain');
    }
  }
});

test('Two distinct seed 1 substitutions independently break the same win', () => {
  const perfect = play(1, game.pick);
  assert.deepEqual(perfect.path, orchard);
  assert.equal(perfect.hp, 10);
  assert.deepEqual(play(1, line(orchard.with(3, 'plain'))).damage, [0, 0, 0, 3, 6, 8]);
  assert.deepEqual(play(1, line(orchard.with(4, 'plain'))).damage, [0, 0, 0, 0, 7, 9]);
});

test('Seed 7 rewards taking plain over a tempting final crossfire part', () => {
  const loss = play(7, game.pick);
  assert.deepEqual(loss.damage, [0, 0, 0, 0, 0, 11]);
  assert.equal(loss.path[5], 'fork');
  assert.equal(play(7, line(loss.path.with(5, 'plain'))).hp, 10);
});

test('Pilot compares matched offers and includes the blind counterexample', () => {
  const blind = 'reef peat pips puff lamp lime runner stilts fork gum flush plain'.split(' ');
  const policies = [
    (path) => (path.length ? 'plain' : 'reef'),
    (path) => (path.length ? 'plain' : 'haven'),
    (path, now) => (path.length ? now.choices[0].id : game.pick(path, now)),
    game.pick,
    (_, now) => blind.find((id) => now.choices.some((c) => c.id === id)),
  ];
  const rows = policies.map((policy) => {
    const results = Array.from({ length: 32 }, (_, i) => play(i + 1, policy));
    const cleanOpenings = results.filter((r) => r.damage[0] === 0).length;
    const wins = results.filter((r) => r.hp > 0).length;
    const perfect = results.filter((r) => r.hp === 10).length;
    return [cleanOpenings, wins, perfect];
  });
  assert.deepEqual(rows, [
    [32, 0, 0],
    [32, 0, 0],
    [32, 23, 18],
    [32, 26, 23],
    [32, 31, 29],
  ]);
});

test('The rematch keeps the same offers and calm opening on all tuning maps', () => {
  assert.equal(rematch.id, 'garden2');
  for (let seed = 1; seed <= 32; seed++) {
    const base = game.create(seed),
      second = rematch.create(seed),
      path = [];
    for (const start of ['reef', 'haven']) {
      assert.deepEqual(base.battle([start]), second.battle([start]));
    }
    while (path.length < 6) {
      const now = second.offer(path);
      assert.deepEqual(now.choices, base.offer(path).choices);
      assert.ok(now.forecast.length <= 150);
      const id = rematch.pick(path, now);
      assert.ok(now.choices.some((c) => c.id === id));
      path.push(id);
    }
  }
});

test('The same long shot at a fresh Mussler loses damage in dust only', () => {
  for (const [seed, weather, remaining] of [
    [4, 'Spray', 7],
    [19, 'Dust', 8],
  ]) {
    const run = rematch.create(seed),
      path = ['reef', 'plain'];
    assert.ok(run.offer([]).forecast.includes(weather));
    const replay = run.battle(path, true);
    assert.deepEqual({ ...replay, frames: [] }, run.battle(path));
    const first = replay.frames.find((f) => f.fx.some((a) => a.type === 'dart'));
    const dart = first.fx.find((a) => a.type === 'dart');
    assert.ok(Math.hypot(dart.x - dart.u, dart.y - dart.v) > 40);
    assert.equal(first.alive[0].max, 9);
    assert.equal(first.alive[0].hp, remaining);
    assert.equal(
      first.fx.some((a) => a.type === 'guard'),
      weather === 'Dust',
    );
    assert.ok(replay.frames.some((f) => f.fx.some((a) => a.type === 'guard')));
  }
});

test('The rematch still allows perfect wins from crossfire and bite bursts', () => {
  for (const [seed, shots, bursts] of [
    [4, 85, 35],
    [19, 6, 65],
  ]) {
    const run = play(seed, rematch.pick, rematch);
    assert.equal(run.hp, 10);
    const { stats } = rematch.create(seed).battle(run.path);
    assert.equal(stats.crossfire, shots);
    assert.equal(stats.bursts, bursts);
  }
});
