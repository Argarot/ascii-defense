import { expect, it } from 'vitest';
import { BRANCH_COST, TOWERS, generateCellIsland } from '@ascii-defense/engine';
import { arsenalMap } from '../crossingSweepArsenal';
import { cap, compare, replay } from './upgrades';

it('holds the same site, facing and opening times even when buying a different footprint', () => {
  const map = arsenalMap(generateCellIsland(82600));
  const row = compare(map, 'raid', 'laser', cap);
  const third = row.copy.inputs[3].action;
  expect(third).toMatchObject({ type: 'build', kind: 'laser' });
  for (const arm of [row.copy, row.save, ...row.branches]) {
    expect(arm.inputs.slice(0, 4)).toEqual(row.copy.inputs.slice(0, 4));
    expect(arm.funded).toBe(true);
    expect(arm.spent).toBeLessThanOrEqual(cap);
    expect(arm.inputs[4].tick).toBe(arm.actionTick);
    expect(replay(row, arm).cashAtChoice).toBeGreaterThanOrEqual(BRANCH_COST);
  }
  expect(row.branches.map(arm => arm.choice)).toEqual(TOWERS.laser.branches.map(branch => branch.id));
  expect(row.copy.inputs[4].action).toMatchObject({ type: 'build', kind: 'laser' });
  expect(row.save.inputs[4].action).toMatchObject({ type: 'build', kind: 'gun' });
});

it('counts unfulfilled intentions and shares a single Gunner control', () => {
  const map = arsenalMap(generateCellIsland(82600));
  const spent = TOWERS.tesla.cost + 2 * TOWERS.gun.cost;
  const row = compare(map, 'convoy', 'gun', spent + BRANCH_COST - 1);
  expect(row.save.inputs).toBe(row.copy.inputs);
  for (const arm of [row.copy, row.save, ...row.branches]) {
    expect(arm).toMatchObject({ spent, funded: false, actionTick: undefined });
    expect(arm.inputs).toEqual(row.copy.inputs);
  }
});
