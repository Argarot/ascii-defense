import { expect, it } from 'vitest';
import { BRANCH_COST, TOWERS, generateCellIsland } from '@ascii-defense/engine';
import { play } from '../brute/policy';
import { fight, junctionMap, measure } from './adversary';

it('reproduces the unbranched junction orders with the independent blind runner', () => {
  const map = junctionMap(generateCellIsland(835031));
  for (const plan of ['repeat', 'support'] as const) {
    const copy = play(map, { opening: plan === 'repeat' ? [] : ['tesla', 'cannon'], repeat: ['tesla'] }, 'convoy');
    const { inputs, spent, bounty, frame: { hp, tick } } = copy;
    expect(fight(map, 'convoy', plan)).toMatchObject({ inputs, spent, bounty, hp, tick });
  }
});

it('keeps the same pads and weapon prefix across armies and charges one optional Surge', () => {
  const rows = measure(8);
  expect(rows.filter(r => r.natural)).toHaveLength(1);
  const pads = junctionMap(generateCellIsland(8)).sites();
  for (const row of rows) {
    expect(row.forecast).toBe(row.army === 'convoy' ? row.support : row.repeat);
    for (const plan of ['repeat', 'support', 'surge'] as const) {
      const { inputs, spent, towers } = row[plan];
      const builds = inputs.filter(i => i.action.type === 'build').map(i => i.action);
      expect(builds).toEqual(pads.slice(0, towers).map(({ cell }, i) => ({
        type: 'build', cell, kind: i === 1 && plan !== 'repeat' ? 'cannon' : 'tesla',
      })));
      expect(inputs.filter(i => i.action.type !== 'build' && i.action.type !== 'start'))
        .toEqual(plan === 'surge' ? [{ tick: 0, action: { type: 'specialise', cell: pads[0].cell, branch: 'surge' } }] : []);
      const change = towers >= 2 && plan !== 'repeat' ? TOWERS.cannon.cost - TOWERS.tesla.cost : 0;
      expect(spent).toBe(towers * TOWERS.tesla.cost + change + (plan === 'surge' ? BRANCH_COST : 0));
    }
  }
});
