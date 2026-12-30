import { expect, it } from 'vitest';
import { BRANCH_COST, TOWERS, generateCellIsland } from '@ascii-defense/engine';
import { arsenalMap, playOrder } from '../crossingSweepArsenal';
import { foundationBoard, playFoundation } from './foundations';

it('keeps the ordinary ready-site control identical to the arsenal script, including aim', () => {
  const island = generateCellIsland(832400);
  const map = foundationBoard(island);
  const target = map.candidates('laser').ready[0];
  const run = playFoundation(map, 'convoy', 'laser', target, 'stop');
  const list = (['tesla', 'laser', 'frost'] as const).map(kind => ({ kind, branch: null }));
  const control = playOrder(arsenalMap(island), list, false, 'convoy');
  expect(run.inputs).toEqual(control.inputs);
  expect(run.frame).toEqual(control.frame);
});

it('charges for the actual rough ground, then spends on the same branch only with room', () => {
  const island = generateCellIsland(832400);
  const original = island.cells.slice();
  const map = foundationBoard(island);
  const { ready, rough } = map.candidates('gun');
  const play = (site: typeof rough[number], tail: 'stop' | 'upgrade' | 'repeat') =>
    playFoundation(map, 'raid', 'gun', site, tail);
  const control = play(ready[0], 'upgrade');
  const paid = play(rough[0], 'stop');
  const both = play(rough[0], 'upgrade');
  expect(control.frame.foundations).toEqual([]);
  expect(control.frame.guns[0].branch).toBe('surge');
  expect(paid.frame.guns[0].branch).toBeNull();
  expect(paid.frame.foundations).toEqual([rough[0].cell]);
  expect(paid.frame.guns[1].cell).toBe(rough[0].cell);
  expect(both.spent).toBe(paid.spent + BRANCH_COST);
  expect(both.spent).toBe(control.spent + map.fee);
  expect(both.spent).toBe(TOWERS.tesla.cost + TOWERS.gun.cost + TOWERS.frost.cost + map.fee + BRANCH_COST);
  expect(both.inputs.slice(0, -1)).toEqual(paid.inputs);
  const open = play(rough[1], 'repeat');
  expect(open.frame.guns.slice(3, 6).map(g => g.kind)).toEqual(['tesla', 'cannon', 'frost']);
  expect(open.frame.foundations).toEqual([rough[1].cell]);
  expect(island.cells).toEqual(original);
});

it('can substitute Cannon and Gunner without buying Frost or Tesla', () => {
  const map = foundationBoard(generateCellIsland(832400), 'cannon');
  const site = map.candidates('pump').rough[0];
  const { frame } = playFoundation(map, 'swarm', 'pump', site, 'upgrade', 5);
  expect(frame.guns.map(g => g.kind)).toEqual(['cannon', 'pump', 'gun', 'cannon', 'pump']);
  expect(frame.guns[2].branch).toBe('pierce');
  expect(() => playFoundation(map, 'swarm', 'pump', site, 'upgrade', 2)).toThrow('three towers');
});
