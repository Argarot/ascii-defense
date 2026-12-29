import { expect, test } from 'vitest';
import { Battle, generateCellIsland, TOWERS } from '@ascii-defense/engine';
import { arsenalMap } from '../../../packages/harness/src/lab/crossingSweepArsenal';
import { weapons, toolKeys } from '../../../packages/app/src/crossing/hud';
import { motifs, minis } from '../../../packages/app/src/crossing/motifs';
import { directional } from '../../../packages/app/src/crossing/aim';
import { kinds, model } from '../../../packages/view/src/crossing/arc/works/models';
import { liveFire } from '../../../packages/view/src/crossing/arc/live-fire';

// Start with the live registry. A new family must not silently disappear from
// art, the lab or the build menu, even when it has no paid specialisations.
const ids = Object.keys(TOWERS);
const map = arsenalMap(generateCellIsland(1));

test('live tower families have distinct art, controls and a base model at both densities', () => {
  expect([...kinds].sort()).toEqual([...ids].sort());
  expect(weapons).toEqual(ids);
  for (const set of [motifs, minis]) {
    const stamps = ids.map(kind => set[kind].join(''));
    expect(stamps.every(ink => ink.trim().length > 0)).toBe(true);
    expect(new Set(stamps).size).toBe(ids.length);
  }
  for (const density of [2, 4]) {
    for (const kind of ids) {
      for (const branch of [null, ...TOWERS[kind].branches.map(b => b.id)]) {
        const art = model(kind, branch, 'arc', 0, 0, 0, density);
        expect(art.tip.every(Number.isFinite), kind).toBe(true);
        expect(art.cells.length, kind).toBeGreaterThan(0);
      }
    }
  }
});

test.each(ids)('%s can be bought, aimed, fired and sold using its live registration', kind => {
  expect(Object.values(toolKeys).filter(key => key === kind)).toHaveLength(1);
  const b = new Battle(map.island);
  const { cell, facing, score } = map.sites(kind, null).find(s => !s.prism);
  expect(score).toBeGreaterThan(0);
  expect(directional(kind)).toBe(TOWERS[kind].directional);
  expect(facing !== undefined).toBe(TOWERS[kind].directional);
  const cash = b.snapshot().scrap;
  expect(b.command({ type: 'build', cell, kind, facing })).toBeNull();
  const built = b.snapshot();
  expect(built.guns[0].facing).toBe(facing);
  expect(built.scrap).toBe(cash - TOWERS[kind].cost);
  const fire = liveFire(map.island);
  fire.sample(built);
  expect(b.command({ type: 'start' })).toBeNull();
  let volley;
  for (let tick = 0; tick < 600 && !volley; tick++) {
    b.step();
    volley = fire.sample(b.snapshot()).events.find(event => event.kind === kind);
  }
  expect(volley).toBeDefined();
  expect(volley.cell).toBe(cell);
  const before = b.snapshot().scrap;
  expect(b.command({ type: 'sell', cell })).toBeNull();
  expect(b.snapshot().scrap).toBe(before + Math.round(0.7 * TOWERS[kind].cost));
});
