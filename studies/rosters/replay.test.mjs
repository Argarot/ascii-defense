import test from 'node:test';
import assert from 'node:assert/strict';
import games from './games.mjs';
import { editions, revised } from './editions.mjs';
import variants from './evidence/variants.json' with { type: 'json' };
import rematch from './evidence/rematch.json' with { type: 'json' };
import { health, decode, encode, resolve, waves } from './run.mjs';
import samples from './evidence/examples.json' with { type: 'json' };
import trees from './evidence/trees.json' with { type: 'json' };
import plans from './evidence/plans.json' with { type: 'json' };
import { attack } from './attack.mjs';

function replay(code, strategy) {
  const { game, map, deal, path } = decode(editions, code);
  const g = game.create(map, deal),
    chosen = [],
    records = [];
  let hp = health;
  for (const id of path) {
    assert.ok(hp > 0, 'No post-defeat actions');
    if (strategy) assert.equal(id, strategy([...chosen], g.offer(chosen)));
    const record = resolve(g, chosen, id);
    chosen.push(id);
    records.push(record);
    hp -= record.damage;
  }
  assert.equal(encode(game, map, deal, records), code);
  assert.ok(hp <= 0 || chosen.length === waves);
  return { hp: Math.max(0, hp), damage: records.map((r) => r.damage), won: hp > 0 };
}

for (const game of games) {
  test(game.title + ' · replay bookmarks match frozen evidence', () => {
    for (const [key, row] of Object.entries(samples[game.id])) {
      const strategy =
        key === 'fixed' || key === 'counter'
          ? (p, o) => attack(plans[game.id], p, o)
          : ['informed', 'loss', 'redraw'].includes(key)
            ? game.pick
            : undefined;
      const r = replay(row.code, strategy);
      assert.deepEqual([r.hp, r.won, r.damage.length], [row.hp, row.win, row.wave]);
    }
  });
  test(game.title + ' · exact tree witnesses and legal openings', () => {
    const panel = trees.filter((t) => t.game === game.id);
    assert.equal(panel.length, 4);
    for (const { result: r } of panel) {
      for (const w of [r.win, r.loss].filter(Boolean)) {
        const out = replay(w.code);
        assert.equal(out.won, w === r.win);
        assert.deepEqual(out.damage, w.damage);
      }
      if (r.win && r.loss)
        assert.deepEqual(
          r.win.path.flatMap((id, i) => (id === r.loss.path[i] ? [] : [i + 1])),
          [r.earliestTerminal],
        );
    }
  });
}
test('Malformed codes and retired selections cannot trigger a fallback', () => {
  for (const bad of [
    '',
    'undefined.1.1.1',
    'garden.0.1.1',
    'garden.2.1.4',
    'garden.2.1.1333333',
    'garden.1.2.1.x',
  ])
    assert.throws(() => decode(games, bad));
  for (const game of games) assert.throws(() => resolve(game.create(1), [], 'retired'), /Unavailable/);
});

for (const g of revised) {
  test(g.title + ' · both approaches retain their recorded replays', () => {
    for (const [kind, row] of Object.entries(variants[g.id])) {
      const play =
        kind === 'fixed' || kind === 'counter' ? (p, o) => attack(rematch[g.id].plan, p, o) : g.pick;
      const r = replay(row.code, play);
      assert.deepEqual([r.hp, r.won, r.damage.length], [row.hp, row.win, row.wave]);
    }
  });
}

test('Mill opener and single-pick counterexamples are reproducible', () => {
  for (const m of [1007, 1008]) {
    const hits = editions
      .filter((g) => g.id.startsWith('wildcard'))
      .map((g) => g.create(m, 2001).battle(['clamp']).damage);
    assert.deepEqual(hits, [10, 2]);
  }
  const costs = (codes) => codes.map((code) => replay(code).damage.reduce((a, b) => a + b, 0));
  assert.deepEqual(
    costs(['232114', '242114', '232144', '242144'].map((s) => 'foundry.1003.2007.' + s)),
    [0, 3, 3, 3],
  );
  assert.deepEqual(
    costs(['113131', '11413', '11343', '11443'].map((s) => 'wildcard.1010.2005.' + s)),
    [4, 12, 14, 18],
  );
});
