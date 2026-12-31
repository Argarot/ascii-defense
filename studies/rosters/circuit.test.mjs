import assert from 'node:assert/strict';
import test from 'node:test';
import tidewire from './circuit.mjs';

function play(seed, policy) {
  const game = tidewire.create(seed);
  const path = [], hits = [];
  let loss = 0;
  for (let i = 0; i < 6 && loss < 10; i++) {
    const offer = game.offer(path);
    const id = typeof policy === 'function' ? policy(path, offer) : policy[i];
    assert.ok(offer.choices.some(c => c.id === id), 'legal card for wave ' + (i + 1));
    path.push(id);
    const wave = game.battle(path);
    hits.push(wave.damage);
    loss += wave.damage;
  }
  return { path, hits, loss };
}

test('a winding commits before the shuffled, non-repeating parts arrive', () => {
  const game = tidewire.create(25);
  const seen = new Set(), north = ['north'], south = ['south'];
  for (let i = 1; i < 6; i++) {
    const offer = game.offer(north);
    assert.deepEqual(game.offer(south), offer);
    assert.equal(offer.choices.length, 4);
    assert.equal(offer.choices[3].id, 'plain');
    assert.ok(offer.forecast.length <= 150);
    for (const c of offer.choices.slice(0, 3)) {
      assert.ok(!seen.has(c.id));
      assert.ok(c.name.length <= 24 && c.desc.length <= 110);
      seen.add(c.id);
    }
    north.push('plain');
    south.push(offer.choices[0].id);
  }
  assert.equal(seen.size, 15);
  assert.equal(game.battle(north, true).frames[0].budget, 5);
});

test('a launch takes 13 ticks to reach a lance and another 10 to reach the tap', () => {
  const { frames } = tidewire.create(14).battle(['south'], true);
  assert.equal(frames[0].packets[0].cells, 2);
  assert.equal(frames[12].stats.lances, 0);
  assert.equal(frames[13].packets[0].cells, 1);
  assert.equal(frames[13].stats.lances, 1);
  assert.equal(frames[23].packets[0].age, 23);
  assert.deepEqual(frames[27].packets.map(p => p.lane), [1, 0, 1, 1]);
});

test('wireworms can feed repeat bell notes or drain a charge before it gets there', () => {
  const game = tidewire.create(14);
  const { path, hits } = play(14, tidewire.pick);
  assert.deepEqual(path, ['south', 'ground', 'repeat', 'plain', 'reclaim', 'flash']);
  assert.deepEqual(hits, [0, 0, 2, 2, 2, 3]);
  assert.deepEqual(game.battle(path).stats, { lances: 21, notes: 37, stolen: 0, repeats: 21, crossings: 0 });
  const withoutBait = path.with(1, 'plain');
  assert.deepEqual(play(14, withoutBait).hits, [0, 0, 11]);
  assert.ok(game.battle(withoutBait.slice(0, 3)).stats.stolen > 0);
  assert.deepEqual(play(14, path.with(2, 'plain')).hits, [0, 0, 4, 3, 4]);
  assert.equal(play(14, path.with(5, 'plain')).loss, 8);
});

test('a surviving transom line crosses the channel and replays without changing combat', () => {
  const game = tidewire.create(25);
  const path = ['north', 'cell', 'flash', 'plain', 'bridge', 'gain'];
  assert.deepEqual(play(25, path).hits, [0, 0, 4, 4, 0, 0]);
  assert.deepEqual(play(25, tidewire.pick).hits, [0, 0, 4, 6]);
  const wave = game.battle(path, true);
  assert.equal(wave.stats.crossings, 23);
  assert.ok(wave.frames.some(f => f.packets.some(p => p.crossing && p.age === 22)));
  assert.equal(wave.frames.length, wave.ticks);
  assert.deepEqual(game.battle(path), { ...wave, frames: [] });
  assert.deepEqual(tidewire.create(25).battle(path, true), wave);
});

test('the forecast rule beats one matched first-offer line and loses to another', () => {
  const first = (path, offer) => path.length ? offer.choices[0].id : tidewire.pick(path, offer);
  assert.equal(play(11, tidewire.pick).loss, 0);
  assert.ok(play(11, first).loss >= 10);
  assert.equal(play(18, first).loss, 7);
  assert.equal(play(18, tidewire.pick).loss, 16);
});
