import { expect, it } from 'vitest';
import { PLAYABLE_TOWERS, TOWERS, generateCellIsland, type Island, type Population } from '@ascii-defense/engine';
import { arsenalMap, playArsenal } from '../crossingSweepArsenal';
import { board, play, type Policy } from './policy';
import { plans } from './plans';

it('separates a tangent on the common road from real exposure on one arm', () => {
  const routes = [[36, 37, 38, 39, 40, 41, 42, 43, 44], [4, 13, 22, 31, 40, 41, 42, 43, 44]];
  const cells: Island['cells'] = Array(81).fill('rough');
  for (const i of routes.flat()) cells[i] = 'road';
  cells[44] = 'core';
  cells[45] = cells[79] = 'ready';
  const map = board({ seed: 1, width: 9, height: 9, routes, entries: [36, 4], cells, core: 44, ports: [] });
  expect(map.sites('gun', 'balanced')[0].cell).toBe(79); // touches the centre of shared cell 43
  expect(map.sites('gun', 'dwell')[0].cell).toBe(45); // actual length beats a point
  expect(map.sites('gun', 'coverage')[0].cell).toBe(45);
});

it('replays the independent base spam controls against the actual Battle', () => {
  const island = generateCellIsland(8);
  const map = board(island);
  for (const kind of ['tesla', 'cannon', 'laser'] as const) {
    const result = play(map, { repeat: [kind] }, 'convoy');
    expect(result.frame).toEqual(playArsenal(arsenalMap(island), kind, null, true, 'convoy'));
  }
});

it('keeps ineligible purchases out of all plans, even a fallback beyond the cap', () => {
  const map = board(generateCellIsland(8));
  for (const mode of ['starter', 'exploit', 'pairs', 'triples', 'fours', 'target', 'subsets', 'sensitivity', 'replication', 'solo', 'finalists']) {
    const pool = Object.values(plans(mode)).flatMap(p => [...(p.opening ?? []), ...p.repeat]);
    expect(pool.every(kind => PLAYABLE_TOWERS.includes(kind))).toBe(true);
  }
  expect(() => play(map, { opening: ['gun'], repeat: ['missile'], stop: 1 })).toThrow(/Unavailable/);
});

it('runs each ordered list once per screen and tests a worse available site at every purchase', () => {
  const number = PLAYABLE_TOWERS.length;
  expect(Object.keys(plans('pairs'))).toHaveLength(number ** 2);
  expect(Object.keys(plans('triples'))).toHaveLength(number ** 3);
  const map = board(generateCellIsland(8));
  const { frame } = play(map, plans('sensitivity').runnerUp, 'raid');
  const occupied = new Set<number>();
  for (const gun of frame.guns) {
    const sites = map.sites(gun.kind, 'balanced').filter(s => !occupied.has(s.cell));
    expect(gun.cell).toBe(sites[1].cell);
    occupied.add(gun.cell);
  }
});

it('makes identical purchases until cash or the end intervenes, including optional timing and cap', () => {
  const map = board(generateCellIsland(42));
  const rule: Policy = { opening: ['tesla', 'gun'], repeat: ['cannon', 'tesla'], seconds: 10, stop: 6 };
  const run = (army: Population) => {
    const result = play(map, rule, army);
    expect(result.waveHp).toHaveLength(result.frame.wave);
    expect(result.inputs.every(i => i.tick % 200 === 0)).toBe(true);
    expect(result.inputs.filter(i => i.action.type === 'start')).toEqual([{ tick: 0, action: { type: 'start' } }]);
    const builds = result.inputs.filter(i => i.action.type !== 'start').map(i => i.action);
    expect(builds.every(a => a.type === 'build')).toBe(true);
    expect(builds.length).toBeLessThanOrEqual(6);
    expect(result.frame.guns.map(g => g.kind)).toEqual(
      ['tesla', 'gun', 'cannon', 'tesla', 'cannon', 'tesla'].slice(0, builds.length));
    expect(result.spent).toBe(result.frame.guns.reduce((sum, g) => sum + TOWERS[g.kind].cost, 0));
    return builds;
  };
  const convoy = run('convoy');
  const raid = run('raid');
  const n = Math.min(convoy.length, raid.length);
  expect(n).toBeGreaterThan(2);
  expect(convoy.slice(0, n)).toEqual(raid.slice(0, n));
});
