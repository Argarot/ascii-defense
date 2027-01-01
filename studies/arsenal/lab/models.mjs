// Optional offline art audit. Equal stencil pairs expose duplicate fittings.
// Different pairs alone cannot establish readability in a live battle.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { build } from 'esbuild';
import { families, parts, validKit } from '../catalog.mjs';

const { outputFiles } = await build({
  entryPoints: ['studies/arsenal/ui/tower-models.mjs'],
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { towerModel } = await import('data:text/javascript;base64,' +
  Buffer.from(outputFiles[0].contents).toString('base64'));

// Enumerate in catalogue order. A later fitting can enable an earlier one.
function* combinations(kit = [], start = 0) {
  yield kit;
  if (kit.length === 3) return;
  for (let i = start; i < parts.length; i++) {
    yield* combinations([...kit, parts[i].id], i + 1);
  }
}

function pose(id, kit, angle, recoil, d) {
  const stamp = towerModel(id, angle, recoil, 0, d, kit);
  assert(stamp.tip.every(Number.isFinite) && stamp.stencil.z.every(Number.isFinite), id);
  // The foundry reserves a one-glyph outline around each 28 × 28 frame.
  assert(stamp.stencil.length && stamp.cells.every(({x,y}) =>
    x > -14*d && x < 14*d-1 && y > -16*d+1 && y < 12*d-1), 'Clipped ' + [id, ...kit]);
  return stamp;
}

let kits = 0;
for (const { id } of families) {
  const seen = new Map();
  for (const kit of combinations()) {
    if (!validKit(id, kit)) continue;
    const pair = [0, Math.PI / 3].map(angle => {
      const { stencil } = pose(id, kit, angle, 0, 2);
      return Buffer.from(stencil.ink.buffer).toString('base64');
    }).join(':');
    assert(!seen.has(pair), id + ' duplicates ' + seen.get(pair) + ' and ' + kit);
    seen.set(pair, kit);
    if (kit.length) kits++;
  }
  for (const recoil of [0, 1]) {
    const tip = d => pose(id, [], -.38, recoil, d).tip;
    assert.deepEqual(tip(2), tip(4), id);
    assert.deepEqual(tip(2), tip(6), id);
  }
}
log({ mounts: families.length, kits, bearings: 2, densities: [2,4,6] });
