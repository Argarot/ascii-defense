// Recheck slopes and placement on the fixed comparison island without
// importing the review code into the playable build.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { island, first, sample } = await server.ssrLoadModule('/studies/visual-review/characters/reel.js');
  const { Landscape } = await server.ssrLoadModule('/packages/view/src/crossing/landscape.ts');
  const { landscape, placement } = await server.ssrLoadModule('/studies/visual-review/terrain/ground.js');
  const { hills } = await server.ssrLoadModule('/studies/visual-review/highlands/land.js');
  const { lines } = await server.ssrLoadModule('/studies/visual-review/highlands/scene.js');
  const before = JSON.stringify(island),
    base = new Landscape(island);
  const frame = sample(first);
  const busy = new Set([...frame.guns.map((g) => g.cell), ...Object.values(frame.relics)]);
  function check(land, label, paint) {
    const w = land.world;
    const centres = [];
    for (const p of land.sites) {
      if (p.terrain === 'void') continue;
      const [x, y] = w.screen([p.x, p.y, p.z]).map(Math.floor);
      const k = x + w.cols * y;
      assert.equal(w.ground[k], p.id, label + ' lost centre ' + p.id);
      if (p.road) {
        assert.equal(p.z, 0);
        for (const n of land.cells[p.id])
          for (let channel = 0; channel < 3; channel++)
            assert.equal(w.words[n * 3 + channel], land.simple[n * 3 + channel], label + ' blocked road');
      }
      if (p.terrain === 'ready' || p.terrain === 'rough') centres.push([p, k]);
    }
    const previous = w.words.slice();
    paint(land, frame, -1);
    if (land.density)
      for (let i = 2; i < w.words.length; i += 3) {
        assert.equal(w.words[i], previous[i], label + ' grid changed the palette');
      }
    for (const [p, k] of centres) {
      const expected = busy.has(p.id) ? previous[k * 3] : (p.terrain === 'ready' ? '+' : '#').charCodeAt(0);
      assert.equal(w.words[k * 3], expected, label + ' placement ' + p.id);
    }
    assert.equal(JSON.stringify(island), before);
    assert.equal(centres.length, 233, label);
  }
  for (const look of ['meadow', 'terrace', 'ruins']) {
    for (const raised of [true, false]) {
      const label = look + (raised ? ' high' : ' low');
      check(landscape(base, look, raised), label, placement);
      for (const density of [1, 2])
        for (const kind of ['scree', 'briar', 'cracks']) {
          check(
            hills(base, look, kind, density, raised, true),
            label + ' ' + kind + ' ' + density,
            (land, frame) => lines(land, frame, true, -1),
          );
        }
      console.log(label, '· both studies, all materials and detail levels passed');
    }
  }
} finally {
  await server.close();
}
