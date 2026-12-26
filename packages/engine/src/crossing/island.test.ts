import { describe, expect, it } from 'vitest';
import { TileLibrary } from '../tiles/board';
import { generateIsland } from './island';
import type { Island } from './types';

// Tiny legal pool, including a straight-through bridge so both independent
// strands are exercised even when the shipped pool has none.
const tiles = [
  { id: 'straight', cells: ['GGGGG', 'GGGGG', '-----', 'GGGGG', 'GGGGG'] },
  { id: 'turn', cells: ['GGGGG', 'GGGGG', '--7GG', 'GG|GG', 'GG|GG'] },
  { id: 'fork', cells: ['GGGGG', 'GGGGG', '--T--', 'GG|GG', 'GG|GG'] },
  { id: 'cross', cells: ['GG|GG', 'GG|GG', '--X--', 'GG|GG', 'GG|GG'] },
  { id: 'field', cells: ['GGGGG', 'GGGGG', 'GGGGG', 'GGGGG', 'GGGGG'] },
];
const library = new TileLibrary([
  ...tiles, { id: 'bridge', cells: ['GG|GG', 'GG|GG', '--B--', 'GG|GG', 'GG|GG'] },
]);

// Reconstruct the network from the worker payload alone. Traverse a bridge
// in one direction at a time so a dead strand cannot pass as connected.
function connected({ cells, ports, width, core }: Island): Set<number> {
  const steps = [-width, 1, width, -1];
  const reached = new Set<number>();
  const queue = [{ cell: core, incoming: 0 }];
  for (const { cell, incoming } of queue) {
    reached.add(cell);
    for (const [d, step] of steps.entries()) {
      if (!(ports[cell] & (1 << d)) || step === -incoming) continue;
      if (cells[cell] === 'bridge' && step !== incoming) continue;
      const to = cell + step;
      if (!(ports[to] & (1 << ((d + 2) % 4)))) throw new Error('Missing return port at ' + to);
      if (queue.length > cells.length * 2) throw new Error('Road cycle');
      queue.push({ cell: to, incoming: step });
    }
  }
  expect(queue.length).toBe(reached.size + cells.filter(c => c === 'bridge').length);
  return reached;
}

describe('The Crossing islands', () => {
  it('repeats the same terrain, entries and active lanes for a retry', () => {
    expect(generateIsland(0, library)).toEqual(generateIsland(0, library));
    expect(generateIsland(0, library).cells).not.toEqual(generateIsland(1, library).cells);
  });

  it('reports the seed when the tile pool cannot express the roads', () => {
    expect(() => generateIsland(123456, new TileLibrary([]))).toThrow(/123456/);
  });

  it('enters the underpass when the bridge itself is a northern or southern entrance', () => {
    const pool = new TileLibrary([
      ...tiles, { id: 'edge', cells: ['GFB7G', 'G|||G', '-J|L-', 'GG|GG', 'GG|GG'] },
    ]);
    // These seeds put the entry on the north and south borders respectively.
    for (const [seed, sign] of [[166, 1], [207, -1]]) {
      const { routes, cells, width } = generateIsland(seed, pool);
      const route = routes.find(([start]) => cells[start] === 'bridge' && start % width !== 0);
      expect(route).toBeDefined();
      expect(route![1] - route![0]).toBe(sign * width);
    }
  });

  it('keeps every entrance connected, with two playable approaches and a real merge', () => {
    const bridgeSteps = new Set<number>();
    for (let seed = 0; seed < 40; seed++) {
      const map = generateIsland(seed, library);
      const { cells, width, height, core, entries, routes, ports } = map;
      const reached = connected(map);
      const road = cells.flatMap((c, i) => c === 'road' || c === 'bridge' || c === 'core' ? [i] : []);
      expect(reached, 'seed ' + seed).toEqual(new Set(road));
      expect(cells).toHaveLength(width * height);
      expect(ports).toHaveLength(cells.length);
      expect(core % width).toBe(width - 1);
      expect(cells.filter(c => c === 'core')).toHaveLength(1);
      expect(ports[core]).toBe(8);
      expect(new Set(entries).size).toBe(entries.length);
      for (const i of entries) {
        expect(reached.has(i)).toBe(true);
        expect(i % width).not.toBe(width - 1);
        expect(i % width === 0 || i < width || i >= width * (height - 1)).toBe(true);
      }
      expect(routes).toHaveLength(2);
      expect(routes.map(route => route[0])).toEqual(entries.slice(0, 2));
      const ready = cells.flatMap((c, i) => c === 'ready' ? [i] : []);
      const land = cells.filter(c => c !== 'void').length;
      expect(ready.length / land).toBeGreaterThan(0.28);
      expect(ready.length / land).toBeLessThan(0.4);
      expect(cells).toEqual(expect.arrayContaining(['rough', 'forest', 'mountain', 'water']));
      const near = (i: number, distance: number) => ready.some(j =>
        Math.abs(i % width - j % width) + Math.abs(Math.floor(i / width) - Math.floor(j / width)) <= distance);
      for (const route of routes) {
        expect(route.at(-1)).toBe(core);
        expect(route.length - 1).toBeGreaterThanOrEqual(20);
        expect(route.length - 1).toBeLessThanOrEqual(43);
        expect(route.slice(0, 6).some(i => near(i, 1))).toBe(true);
        for (let p = 1; p < route.length; p++) {
          const from = route[p - 1];
          const step = route[p] - from;
          const d = [-width, 1, width, -1].indexOf(step);
          if (d < 0 || !(ports[from] & (1 << d))) throw new Error('Illegal step at ' + from);
          if (cells[from] === 'bridge') {
            expect(step).toBe(from - route[p - 2]);
            bridgeSteps.add(Math.abs(step));
          }
        }
      }
      const [a, b] = routes;
      let shared = 0;
      while (shared < a.length && a.at(-1 - shared) === b.at(-1 - shared)) shared++;
      expect(shared).toBeGreaterThanOrEqual(6);
      expect(Math.min(a.length, b.length) - shared).toBeGreaterThanOrEqual(6);
      expect(cells[a.at(-shared)!]).toBe('road');
      expect(near(a.at(-shared)!, 2)).toBe(true);
    }
    expect(bridgeSteps.size).toBe(2);
  });
});
