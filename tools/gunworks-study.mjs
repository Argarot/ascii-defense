// Run with node tools/gunworks-study.mjs. Check the art against real
// shots and the game's glyph atlas without loading the browser UI.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const load = (path) => server.ssrLoadModule('/studies/visual-review/' + path + '.js');
  const { island } = await load('characters/reel');
  const { Landscape } = await server.ssrLoadModule('/packages/view/src/crossing/landscape.ts');
  const { atlas } = await server.ssrLoadModule('/packages/view/src/crossing/glyphs.ts');
  const { TICK_HZ } = await server.ssrLoadModule('@ascii-defense/engine');
  const { hills } = await load('highlands/land');
  const { model, kinds, branchAt } = await load('works/models');
  const { terrain, replay, pose } = await load('works/replay');
  const { artifact, jewels } = await load('works/relics');
  const { brushes, effects } = await load('works/render');
  const base = new Landscape(island);
  const land = hills(base, 'terrace', 'mixed', 1, true, false, true, terrain);
  const holes = land.banks.filter((b) => b.pit);
  const pits = holes.flatMap((b) => b.members).length;
  const total = land.banks.flatMap((b) => b.members).length;
  assert.ok(pits > 0 && pits < total / 3);
  assert.ok(land.sites.every((p) => !p.road || p.z === 0));
  console.log('Rough sites', total - pits, 'piles,', pits, 'pits in', holes.length, 'patches');
  function visible(cells) {
    assert.ok(cells.length);
    for (const { x, y, ch, fg } of cells) {
      assert.ok(Number.isInteger(x) && Number.isInteger(y) && Number.isFinite(fg));
      assert.ok(ch === ' ' || atlas[ch.charCodeAt(0)], 'unknown glyph ' + ch);
    }
  }
  let models = 0;
  for (const kind of kinds)
    for (const style of ['forge', 'arc'])
      for (let i = 0; i < 4; i++) {
        const variants = new Set();
        for (let n = 0; n <= 2; n++) {
          const draw = (d) => model(kind, branchAt(kind, n), style, (i * Math.PI) / 2, 0, 0.5, d);
          const coarse = draw(2),
            fine = draw(5);
          visible(coarse.cells);
          visible(fine.cells);
          assert.ok(fine.cells.length > coarse.cells.length * 2);
          assert.ok(fine.tip.every(Number.isFinite));
          assert.deepEqual(fine.tip, coarse.tip);
          variants.add(JSON.stringify(coarse.cells));
          models += 2;
        }
        assert.equal(variants.size, 3, kind + ' upgrades');
      }
  for (const key of jewels) {
    for (const d of [2, 4, 5]) {
      const a = artifact(key, 0, d), b = artifact(key, 0.6, d);
      visible(a.cells);
      visible(b.cells);
      assert.notDeepEqual(a.cells, b.cells);
    }
  }
  const linked = replay({}, true);
  const frame = linked.sample(linked.first);
  for (const key of jewels) assert.ok(frame.guns.some((g) => g.relics.includes(key)), key);
  assert.ok(frame.guns.some((g) => g.relics.length >= 2));
  let shots = 0;
  for (let n = 0; n <= 2; n++) {
    const kit = Object.fromEntries(kinds.map((k) => [k, branchAt(k, n)]).filter((pair) => pair[1]));
    const reel = replay(kit);
    for (const kind of kinds) {
      const volleys = reel.events.filter((e) => e.kind === kind && e.tick >= reel.first);
      assert.ok(volleys.length, kind);
      for (const e of volleys) {
        const gun = reel.sample(e.tick).guns.find((g) => g.cell === e.cell);
        assert.equal(e.branch ?? null, branchAt(kind, n));
        assert.equal(pose(reel, gun, e.tick, true).angle, e.angle);
        const before = pose(reel, gun, e.tick - 0.1, true).angle;
        if (gun.facing !== undefined) assert.equal(before, e.angle);
        else if (kind === 'gun' || kind === 'missile') assert.ok(Math.cos(before - e.angle) > 0.98);
        shots++;
      }
      const e = volleys[0];
      for (const style of ['forge', 'arc'])
        for (const age of [0.07, e.flight + 0.085]) {
          const fx = brushes(base.world, 3);
          effects(fx, land, { events: [e] }, style, e.tick + age * TICK_HZ);
          visible([...fx.ground, ...fx.back, ...fx.front]);
        }
    }
  }
  console.log(models, 'poses and', shots, 'volleys across three loadouts');
} finally {
  await server.close();
}
