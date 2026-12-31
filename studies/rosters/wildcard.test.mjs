import test from "node:test";
import assert from "node:assert/strict";
import mill, { rematch } from "./wildcard.mjs";

const seeds = Array.from({ length: 32 }, (_, i) => i + 1);
const dry = [
  "clamp",
  "offset",
  "lead",
  "carousel",
  "chisel",
  "spring",
  "corners",
  "same",
  "blow",
  "rattle",
  "plain",
];
const blind = (_, offer) =>
  dry.find((id) => offer.choices.some((c) => c.id === id));
const first = (path, offer) =>
  path.length ? offer.choices[0].id : mill.pick(path, offer);

function run(seed, selector) {
  const game = mill.create(seed);
  const path = [],
    losses = [];
  for (let i = 0; i < 6; i++) {
    const offer = game.offer(path);
    const id = Array.isArray(selector) ? selector[i] : selector(path, offer);
    assert.ok(offer.choices.some((c) => c.id === id));
    path.push(id);
    losses.push(game.battle(path).damage);
  }
  return { path, losses, total: losses.reduce((sum, n) => sum + n) };
}

test("Each of the five contracts offers three fresh parts plus bearings, independent of purchases", () => {
  const seen = new Set();
  for (const seed of seeds) {
    const a = mill.create(seed),
      b = mill.create(seed, seed);
    const p = [],
      q = [];
    const deck = new Set();
    for (let n = 0; n < 6; n++) {
      const offer = a.offer(p);
      assert.deepEqual(offer, b.offer(q));
      assert.ok(offer.forecast.length <= 150);
      assert.equal(offer.choices.length, n ? 4 : 2);
      assert.equal(
        new Set(offer.choices.map((c) => c.id)).size,
        offer.choices.length,
      );
      for (const c of offer.choices) {
        assert.ok(c.name.length <= 24 && c.desc.length <= 110);
        if (n && c.id !== "plain") {
          assert.ok(!deck.has(c.id));
          deck.add(c.id);
          seen.add(c.name);
        }
      }
      p.push(n ? "plain" : "quill");
      q.push(n ? offer.choices[0].id : "clamp");
    }
    assert.equal(deck.size, 15);
    assert.deepEqual(a.offer(p).choices, []);
  }
  assert.equal(seen.size, 19);
});

test("Capture leaves both combat and the next deal alone", () => {
  for (const seed of [7, 16, 19, 29]) {
    const { path } = run(seed, mill.pick);
    const game = mill.create(seed);
    for (let i = 1; i <= 6; i++) {
      const p = path.slice(0, i);
      const headless = game.battle(p);
      const film = game.battle(p, true);
      assert.deepEqual({ ...film, frames: [] }, headless);
      assert.deepEqual(game.battle(p), headless);
      assert.equal(film.frames.length, film.ticks);
      assert.equal(film.frames[0].t, 0);
      assert.equal(film.frames[0].people.length, 1);
      const last = film.frames.at(-1);
      assert.equal(last.t, film.ticks - 1);
      assert.equal(last.people.length, 0);
      assert.equal(last.damage, film.damage);
      assert.equal(last.kills, film.kills);
      assert.deepEqual(last.stats, film.stats);
      assert.deepEqual(game.offer(p), mill.create(seed).offer(p));
    }
  }
});

test("Ordinary openings work, but five stacks of bearings fall behind", () => {
  for (const start of ["quill", "clamp"]) {
    const runs = seeds.map((seed) =>
      run(seed, [start, ...Array(5).fill("plain")]),
    );
    assert.ok(runs.every((r) => r.losses[0] < 10));
    assert.ok(runs.every((r) => r.total >= 10));
    const wave = mill
      .create(1)
      .battle([start, ...Array(5).fill("plain")], true);
    const m = wave.frames[0].board.m;
    assert.equal(m.iBase, 7);
    assert.equal(m.pBase, 9);
  }
});

test("The rematch teaches paired splash and preserves later shipments and offers", () => {
  assert.equal(rematch.id, "wildcard2");
  for (const seed of seeds) {
    const a = mill.create(seed),
      b = rematch.create(seed);
    assert.deepEqual(a.offer([]).choices, b.offer([]).choices);
    for (const { id } of b.offer([]).choices) {
      const path = [id];
      const opening = b.battle(path);
      assert.equal(opening.spawned, 9);
      assert.ok(opening.stats.splashes >= 12);
      assert.ok(opening.kills >= 8 && opening.damage <= 2);
      while (path.length < 6) {
        assert.deepEqual(b.offer(path), a.offer(path));
        path.push(mill.pick(path, a.offer(path)));
        assert.deepEqual(b.battle(path), a.battle(path));
      }
    }
  }
});

test("Pilot wins and counterexamples on the same maps and deals", () => {
  const informed = seeds.map((seed) => run(seed, mill.pick));
  const arbitrary = seeds.map((seed) => run(seed, first));
  const repetitive = seeds.map((seed) => run(seed, blind));
  const wins = (results) => results.filter((r) => r.total < 10).length;
  assert.deepEqual(
    [wins(informed), wins(arbitrary), wins(repetitive)],
    [20, 4, 18],
  );
  assert.equal(informed.filter((r) => r.total === 0).length, 5);
  assert.deepEqual(
    [informed[11].total, arbitrary[11].total, repetitive[11].total],
    [13, 3, 0],
  );
  assert.deepEqual(
    [informed[28].total, arbitrary[28].total, repetitive[28].total],
    [9, 33, 23],
  );
  let dependent = 0;
  for (const [i, r] of informed.entries()) {
    if (r.total >= 10) continue;
    const lost = r.path
      .slice(1)
      .filter(
        (id, j) =>
          id !== "plain" && run(i + 1, r.path.with(j + 1, "plain")).total >= 10,
      );
    if (lost.length >= 2) dependent++;
  }
  assert.equal(dependent, 11);
});

test("Ink, dry type, carbon and wide splashes win via distinct triggers", () => {
  const ink = run(29, mill.pick);
  assert.deepEqual(ink.path, [
    "clamp",
    "same",
    "etch",
    "plain",
    "varnish",
    "multiply",
  ]);
  assert.deepEqual(ink.losses, [0, 0, 0, 0, 4, 5]);
  assert.deepEqual(
    [1, 2, 4, 5].map((i) => run(29, ink.path.with(i, "plain")).total),
    [39, 13, 21, 13],
  );
  for (const [seed, stat, n] of [
    [19, "impressions", 97],
    [7, "copies", 37],
    [16, "splashes", 156],
  ]) {
    const r = run(seed, mill.pick);
    assert.ok(r.total < 10);
    assert.equal(mill.create(seed).battle(r.path).stats[stat], n);
  }
});
