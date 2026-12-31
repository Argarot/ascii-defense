import assert from 'node:assert/strict';
import test from 'node:test';
import mill, { rematch } from './foundry.mjs';

function plan(seed) {
  const g = mill.create(seed);
  const path = [];
  for (let i = 0; i < 6; i++) path.push(mill.pick(path, g.offer(path)));
  const series = (...plain) => {
    const picks = path.map((choice, i) => (plain.includes(i + 1) ? 'plain' : choice));
    return picks.map((_, i) => g.battle(picks.slice(0, i + 1)).damage);
  };
  return { g, path, series };
}

test('all 15 fittings are dealt once and the two starts see identical choices', () => {
  for (let seed = 1; seed <= 32; seed++) {
    const { g, path } = plan(seed);
    const seen = new Set();
    const alt = ['wringer'];
    for (let i = 1; i < 6; i++) {
      const offer = g.offer(path.slice(0, i));
      assert.deepEqual(offer, g.offer(alt));
      assert.ok(offer.choices.some((c) => c.id === path[i]));
      assert.equal(offer.choices[3].id, 'plain');
      for (const c of offer.choices.slice(0, 3)) seen.add(c.id);
      alt.push('plain');
    }
    assert.equal(seen.size, 15);
    assert.equal(g.battle(alt, true).frames[0].cycle, 15);
    assert.throws(() => g.battle(['whip', 'whip']), /Unavailable/);
  }
});

test('the two jaws throw in different directions and cut width changes actual transit', () => {
  for (const [seed, ticks] of [
    [16, 18],
    [22, 8],
  ]) {
    const g = mill.create(seed);
    const straight = g.battle(['wringer'], true).frames;
    const cross = g.battle(['whip'], true).frames;
    const start = cross.findIndex((f) => f.stats.catches);
    const lane = cross[start].sparks[0].lane;
    const first = straight[start].shells[0];
    assert.equal(first.lane, lane);
    assert.equal(first.across, 0);
    for (let j = 0; j <= ticks; j++) {
      const shell = cross[start + j].shells[0];
      assert.equal(shell.lane, 1 - lane);
      assert.equal(shell.force, first.force + 1);
      assert.equal(shell.across, ticks - j);
    }
  }
});

test('salvaged wrecks chain in the same run in capture and batch', () => {
  const { g, path, series } = plan(16);
  assert.deepEqual(path, ['wringer', 'plain', 'relay', 'spool', 'mold', 'split']);
  assert.deepEqual(series(), [0, 0, 0, 0, 2, 0]);
  assert.deepEqual(series(3), [0, 0, 0, 7, 8, 4]);
  assert.deepEqual(series(4), [0, 0, 0, 0, 6, 2]);
  assert.deepEqual(series(3, 4), [0, 0, 0, 0, 6, 7]);
  assert.deepEqual(series(5), [0, 0, 0, 0, 5, 6]);
  assert.deepEqual(series(6), [0, 0, 0, 0, 2, 5]);
  const { frames, ...result } = g.battle(path, true);
  assert.deepEqual({ ...result, frames: [] }, g.battle(path));
  assert.equal(frames.length, result.ticks);
  assert.equal(result.kills, 39);
  assert.deepEqual(result.stats, { catches: 7, hits: 48, ricochets: 0, relays: 32 });
  // The first catch in this frame boosts only the southern Kites.
  const kites = frames[71].live.filter((m) => m.kind === 3);
  assert.deepEqual(
    kites.map((m) => [m.lane, m.boost ?? 0]),
    [
      [0, 0],
      [1, 8],
      [1, 8],
    ],
  );
  assert.deepEqual(
    frames[72].live.filter((m) => m.kind === 3).map((m) => m.x - m.last),
    [6, 16, 16],
  );
});

test('idle tongs and survivor feedback give a second route, and a late burst can still breach', () => {
  const { g, path, series } = plan(19);
  assert.deepEqual(path, ['wringer', 'bridge', 'drive', 'plain', 'plain', 'split']);
  assert.deepEqual(series(), [1, 0, 0, 1, 0, 0]);
  assert.deepEqual(series(2), [1, 0, 0, 2, 8, 7]);
  assert.deepEqual(series(3), [1, 0, 1, 4, 4, 29]);
  assert.deepEqual(g.battle(path).stats, { catches: 23, hits: 43, ricochets: 0, relays: 0 });
  assert.deepEqual(plan(20).series().slice(0, 5), [4, 3, 1, 1, 3]);
});

test('Anchors preserves the deal and opening, then an intact Kite spends a grab without a shot', () => {
  const original = mill.create(12);
  const next = rematch.create(12);
  const path = ['whip', 'plain', 'plain', 'plain'];
  for (let wave = 0; wave < 6; wave++) {
    const before = ['whip', 'plain', 'plain', 'plain', 'plain'].slice(0, wave);
    assert.deepEqual(original.offer(before).choices, next.offer(before).choices);
    if (wave < 3) {
      const first = path.slice(0, wave + 1);
      const { stats, ...result } = next.battle(first);
      assert.equal(stats.escapes, 0);
      const baseline = original.battle(first);
      assert.deepEqual(
        { ...result, stats },
        { ...baseline, stats: { ...baseline.stats, escapes: 0 } },
      );
    }
  }
  const { frames, ...result } = next.battle(path, true);
  assert.deepEqual({ ...result, frames: [] }, next.battle(path));
  const previous = frames[176];
  const tear = frames[177];
  assert.equal(tear.stats.escapes, 1);
  assert.equal(tear.stats.catches, previous.stats.catches);
  const kite = tear.live.find((m) => m.kind === 3);
  assert.equal(kite.hp, 1);
  assert.equal(kite.x, tear.sparks.find((s) => s.type === 'escape').x - 100);
  assert.equal(tear.wait[kite.lane], tear.cycle);
  assert.equal(result.damage, 10);
  assert.equal(original.battle(path).damage, 8);
});

test('the same last purchase can fail against anchors while rerouting wrecks still wins', () => {
  const { path } = plan(19);
  const next = rematch.create(19);
  assert.equal(mill.create(19).battle(path).damage, 0);
  const last = next.battle(path);
  const replay = next.battle(path.with(5, 'relay'));
  assert.equal(last.damage, 11);
  assert.equal(replay.damage, 0);
  assert.equal(replay.stats.relays, 18);
  assert.equal(last.stats.escapes, 4);
  assert.equal(replay.stats.escapes, last.stats.escapes);
});
