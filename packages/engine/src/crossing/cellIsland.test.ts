import { describe, expect, it } from 'vitest';
import { generateCellIsland } from './cellIsland';

describe('Cell islands', () => {
  it('repeats the entire island regardless of intervening rolls', () => {
    const first = generateCellIsland(0);
    expect(generateCellIsland(0xffffffff).routes).not.toEqual(first.routes);
    expect(generateCellIsland(0)).toEqual(first);
  });

  it('keeps the corners of the oblique mainland occupied across coast variations', () => {
    for (let seed = 0; seed < 128; seed++) {
      const { width, cells } = generateCellIsland(seed);
      const u: number[] = [], v: number[] = [];
      cells.forEach((terrain, id) => {
        if (terrain === 'void') return;
        const x = id % width, y = Math.floor(id / width);
        u.push(0.927 * x - 0.375 * y);
        v.push(0.375 * x + 0.927 * y);
      });
      // Add the extent of a single cell to each centre-to-centre span.
      const span = (a: number[]) => Math.max(...a) - Math.min(...a) + 1.302;
      const fill = u.length / (span(u) * span(v));
      expect(fill, 'seed ' + seed).toBeGreaterThan(0.83);
    }
  });

  it('keeps a single mainland, accessible openings and two roads with no unused branches', () => {
    const lengths = new Set<number>();
    const bends = new Set<number>();
    const outlines = new Set<string>();
    for (let seed = 0; seed < 128; seed++) {
      const { width, height, cells, core, entries, ports, routes } = generateCellIsland(seed);
      const x = (i: number) => i % width;
      const y = (i: number) => Math.floor(i / width);
      const near = (a: number, b: number) => Math.abs(x(a) - x(b)) + Math.abs(y(a) - y(b));
      const steps = [-width, 1, width, -1];
      const land = cells.flatMap((terrain, i) => terrain === 'void' ? [] : [i]);
      outlines.add(land.join(','));
      const reached = new Set([core]);
      for (const i of reached) for (const d of steps) {
        const j = i + d;
        if (near(i, j) === 1 && cells[j] && cells[j] !== 'void') reached.add(j);
      }
      expect(cells.length).toBe(width * height);
      expect(reached.size, 'disconnected island ' + seed).toBe(land.length);
      expect(cells).toEqual(expect.arrayContaining(['mountain', 'forest', 'water', 'rough']));
      const ready = land.filter(i => cells[i] === 'ready');
      expect(ready.length).toBe(Math.round(land.length / 3));
      expect(cells.filter(c => c === 'core')).toHaveLength(1);
      expect(cells[core]).toBe('core');
      expect(x(core)).toBe(width - 1);
      expect(ports[core]).toBe(8);
      expect(routes).toHaveLength(2);
      expect(entries).toEqual(routes.map(r => r[0]));
      const [a, b] = routes;
      let shared = 0;
      while (shared < a.length && a.at(-1 - shared) === b.at(-1 - shared)) shared++;
      lengths.add(shared);
      expect(shared).toBeGreaterThanOrEqual(6);
      expect(ready.some(i => near(i, a.at(-shared)!) <= 2)).toBe(true);
      expect(new Set([...a, ...b]).size).toBe(a.length + b.length - shared);
      expect(Math.min(a.length, b.length) - 1).toBeGreaterThanOrEqual(0.7 * (Math.max(a.length, b.length) - 1));
      // Reconstruct each directed edge from the walker's path. A road
      // tip on the coast is an entrance only if a walker can use it.
      const expected = cells.map(() => 0);
      for (const r of routes) {
        const start = r[0];
        expect(x(start)).toBeLessThan(width - 1);
        expect(x(start) === 0 || [-width, width, -1].some(d => !cells[start + d] || cells[start + d] === 'void')).toBe(true);
        expect(r.at(-1)).toBe(core);
        expect(r.length - 1).toBeGreaterThanOrEqual(20);
        expect(r.length - 1).toBeLessThanOrEqual(43);
        expect(r.length - shared).toBeGreaterThanOrEqual(6);
        expect(r.slice(0, 6).some(i => ready.some(j => near(i, j) === 1))).toBe(true);
        bends.add(r.filter((i, k) => k >= 2 && i - r[k - 1] !== r[k - 1] - r[k - 2]).length);
        for (let k = 1; k < r.length; k++) {
          const from = r[k - 1], to = r[k];
          if (near(from, to) !== 1 || cells[from] !== 'road') throw new Error('Bad route for ' + seed);
          expected[from] |= 1 << steps.indexOf(to - from);
          expected[to] |= 1 << steps.indexOf(from - to);
        }
      }
      expect(ports, 'ports on seed ' + seed).toEqual(expected);
      expect(cells.filter(c => c === 'road')).toHaveLength(a.length + b.length - shared - 1);
    }
    expect(outlines.size).toBeGreaterThan(100);
    expect(Math.min(...lengths)).toBeLessThan(9);
    expect(Math.max(...lengths)).toBeGreaterThan(15);
    expect(bends.size).toBeGreaterThan(5);
  });
});
