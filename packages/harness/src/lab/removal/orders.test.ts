import { expect, it } from 'vitest';
import { BRANCH_COST, TOWERS, generateCellIsland } from '@ascii-defense/engine';
import { arsenalMap, playArsenal } from '../crossingSweepArsenal';
import { plans, trial } from './orders';

it('tries every legal first and repeated purchase exactly once, including pure repeats', () => {
  const all = plans();
  const pairs = all.filter(p => p.opening.length <= 1);
  const legal = Object.entries(TOWERS).flatMap(([kind, tower]) =>
    [null, ...tower.branches.map(b => b.id)].map(branch => ({ kind, branch })));
  const expected = legal.flatMap(a => legal.map(b => JSON.stringify([a, b])));
  const actual = pairs.map(({ opening, repeat }) => JSON.stringify([opening[0] ?? repeat, repeat]));
  expect(actual.sort()).toEqual(expected.sort());
  expect(pairs.filter(p => !p.opening.length)).toHaveLength(legal.length);
  expect(new Set(all.map(p => p.id)).size).toBe(all.length);
});

it('can insert exactly one cheapest base after the first copy', () => {
  const all = plans();
  const min = Math.min(...Object.values(TOWERS).map(t => t.cost));
  const extra = all.filter(p => p.opening.length > 1);
  const support = extra[0].opening[1];
  expect(support.branch).toBeNull();
  expect(TOWERS[support.kind].cost).toBe(min);
  const others = all.filter(p => !p.opening.length && (p.repeat.branch || p.repeat.kind !== support.kind));
  expect(extra.map(p => p.repeat)).toEqual(others.map(p => p.repeat));
  for (const { opening, repeat } of extra) {
    expect(opening).toEqual([repeat, support]);
  }
});

it('charges an unfinished specialisation as a base even when the Core falls', () => {
  const map = arsenalMap(generateCellIsland(1));
  const plan = plans().find(p => p.id === 'gun.pierce*')!;
  const cost = TOWERS.gun.cost;
  const run = (cap: number) => trial(map, plan, 'convoy', cap);
  expect(run(cost - 1)).toMatchObject({ spent: 0, buys: [] });
  expect(run(cost + BRANCH_COST - 1)).toMatchObject({
    won: false, spent: cost, buys: [{ kind: 'gun', branch: null }],
  });
  expect(run(cost + BRANCH_COST)).toMatchObject({ spent: cost + BRANCH_COST, buys: [plan.repeat] });
});

it('records the actual opening and repeat in order across multiple purchases', () => {
  const map = arsenalMap(generateCellIsland(853000));
  const plan = plans().find(p => p.id === 'tesla.surge>gun>tesla.surge*')!;
  const cap = 3 * (TOWERS.tesla.cost + BRANCH_COST) + TOWERS.gun.cost;
  const result = trial(map, plan, 'swarm', cap);
  expect(result.buys).toEqual([...plan.opening, plan.repeat, plan.repeat]);
  expect(result.spent).toBe(cap);
});

it('replays the live arsenal control without relics by default and with links on request', () => {
  const map = arsenalMap(generateCellIsland(8));
  const plan = plans().find(p => p.id === 'laser.focus*')!;
  for (const links of [undefined, true]) {
    const result = trial(map, plan, 'convoy', Infinity, links);
    const frame = playArsenal(map, 'laser', 'focus', true, links ?? false, 'convoy');
    expect(result).toMatchObject({
      hp: frame.hp, won: frame.phase === 'won', tick: frame.tick, wave: frame.wave, kills: frame.kills,
    });
  }
});
