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
  const before = JSON.stringify(island),
    base = new Landscape(island);
  const frame = sample(first);
  const busy = new Set([...frame.guns.map((g) => g.cell), ...Object.values(frame.relics)]);
  for (const look of ['meadow', 'terrace', 'ruins']) {
    for (const raised of [true, false]) {
      const land = landscape(base, look, raised),
        w = land.world;
      const label = look + (raised ? ' high' : ' low');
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
      placement(land, frame, -1);
      for (const [p, k] of centres) {
        const expected = busy.has(p.id) ? previous[k * 3] : (p.terrain === 'ready' ? '+' : '#').charCodeAt(0);
        assert.equal(w.words[k * 3], expected, label + ' placement ' + p.id);
      }
      assert.equal(JSON.stringify(island), before);
      console.log(label, centres.length, 'construction sites, road clearance and picking OK');
    }
  }
} finally {
  await server.close();
}
