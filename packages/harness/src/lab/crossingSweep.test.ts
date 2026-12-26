import { expect, it } from 'vitest';
import { Battle, GUN_COST, TileLibrary, generateIsland, type BattleAction } from '@ascii-defense/engine';
import tiles from '@ascii-defense/content/assets/tiles/library.json';
import { crossingSweep } from './crossingSweep';

it('counts each generated island once per buying plan, including losses', () => {
  const rows = crossingSweep(2);
  expect(rows).toHaveLength(4);
  for (const row of rows) expect(row.wins + row.losses.reduce((a, b) => a + b, 0)).toBe(2);
  const [opening, plain, alternate, boosted] = rows;
  expect(opening.guns).toBe(6);
  expect(plain.guns).toBeGreaterThan(opening.guns);
  expect(alternate.guns).toBeLessThan(plain.guns);
  expect(boosted.hp).toBeGreaterThan(alternate.hp);
});

it('one late Gunner saves the Core on generated island 1', () => {
  // Freeze the actual orders from the sweep. Both runs stop buying after
  // this decision, isolating the purchase that changes the outcome.
  const island = generateIsland(1, new TileLibrary(tiles.tiles));
  const control = new Battle(island);
  const reinforced = new Battle(island);
  let tick = 0;
  function until(end: number) {
    while (tick < end) {
      control.step();
      reinforced.step();
      tick++;
    }
  }
  function order(at: number, action: BattleAction) {
    until(at);
    expect(control.command(action)).toBeNull();
    expect(reinforced.command(action)).toBeNull();
  }
  order(0, { type: 'build', cell: 98 });
  order(0, { type: 'build', cell: 77 });
  order(0, { type: 'relic', cell: 97, relic: 'power' });
  order(0, { type: 'relic', cell: 76, relic: 'haste' });
  order(0, { type: 'relic', cell: 118, relic: 'range' });
  order(0, { type: 'specialise', cell: 98, branch: 'pierce' });
  order(0, { type: 'start' });
  order(281, { type: 'specialise', cell: 77, branch: 'shatter' });
  order(801, { type: 'build', cell: 141 });
  order(841, { type: 'specialise', cell: 141, branch: 'pierce' });
  order(1201, { type: 'build', cell: 103 });
  order(1521, { type: 'specialise', cell: 103, branch: 'shatter' });
  order(1601, { type: 'build', cell: 123 });
  order(2081, { type: 'specialise', cell: 123, branch: 'pierce' });

  until(2241);
  expect(reinforced.snapshot()).toEqual(control.snapshot());
  expect(reinforced.command({ type: 'build', cell: 140 })).toBeNull();
  expect(reinforced.snapshot().scrap).toBe(control.snapshot().scrap - GUN_COST);

  until(3000);
  expect(control.snapshot()).toMatchObject({ phase: 'lost', hp: 0, wave: 5, kills: 139 });
  expect(reinforced.snapshot()).toMatchObject({ phase: 'won', hp: 4, wave: 5, kills: 140 });
});
