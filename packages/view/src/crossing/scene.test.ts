import { describe, expect, it } from 'vitest';
import type { Island, Walker } from '@ascii-defense/engine';
import { atlas, Sheet, strokes } from './glyphs';
import { Landscape } from './landscape';
import { poses, stance, Traffic } from './traffic';
import { World } from './projection';
import { gunner } from './machines';

const island: Island = {
  seed: 44,
  width: 5,
  height: 3,
  core: 9,
  entries: [5, 2],
  routes: [
    [5, 6, 7, 8, 9],
    [2, 7, 8, 9],
  ],
  cells: [
    'forest',
    'mountain',
    'road',
    'ready',
    'water',
    'road',
    'road',
    'road',
    'road',
    'core',
    'water',
    'rough',
    'ready',
    'ready',
    'ready',
  ],
  ports: [0, 0, 4, 0, 0, 2, 10, 11, 10, 8, 0, 0, 0, 0, 0],
};
const guard: Walker = {
  id: 1,
  kind: 'guard',
  x: 1.5,
  y: 1.5,
  dx: 1,
  dy: 0,
  hp: 10,
  maxHp: 10,
  shield: 12,
  maxShield: 24,
};

describe('Crossing glyph sheet', () => {
  it('has ink for every non-ASCII codepoint in the battlefield sources', () => {
    const sources = import.meta.glob<string>(['./**/*.ts', '!./**/*.test.ts'], {
      query: '?raw', import: 'default', eager: true,
    });
    expect(Object.keys(sources)).toContain('./glyphs.ts');
    expect(Object.keys(sources)).toContain('./traffic.ts');
    const missing = new Set<string>();
    for (const [file, source] of Object.entries(sources)) {
      const decoded = source.replace(/\\u(?:\{([0-9a-f]+)\}|([0-9a-f]{4}))/gi, (_, a, b) =>
        String.fromCodePoint(parseInt(a ?? b, 16)),
      );
      for (const ch of decoded) {
        const cp = ch.codePointAt(0)!;
        if (cp >= 128 && !atlas[cp]) missing.add(file + ' U+' + cp.toString(16));
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('resolves native masks, fails loudly on missing art and updates colour even when a pose stays put', () => {
    expect(Array.from(strokes, (c) => atlas[c.charCodeAt(0)])).toEqual([0xf0000, 0xf000, 0xf00, 0xf0, 0xf]);
    const sheet = new Sheet(1, 1);
    expect(() => sheet.put(0, 0, '?', 0)).toThrow('Missing battlefield glyph');
    sheet.put(0, 0, '/', 0xff9900, 0x123456);
    const px = new Uint32Array(20);
    sheet.raster(px);
    const bytes = new Uint8Array(px.buffer);
    expect([...bytes.slice(0, 4)]).toEqual([18, 52, 86, 255]);
    expect([...bytes.slice(12, 16)]).toEqual([255, 153, 0, 255]);
    expect(sheet.raster(px)).toBe(false);
    sheet.put(0, 0, '/', 0x123456);
    expect(sheet.raster(px)).toBe(true);
    expect([...bytes.slice(12, 16)]).toEqual([18, 52, 86, 255]);
  });

  it('tracks top faces, excluding cliff faces and moving parts', () => {
    const { world, sites } = new Landscape(island);
    function pick(x: number, y: number, z: number) {
      const [u, v] = world.screen([x, y, z]);
      return world.ground[Math.floor(v) * world.cols + Math.floor(u)];
    }
    for (const p of sites) expect(pick(p.x, p.y, p.z)).toBe(p.id);
    expect(pick(2.5, 3, -0.45)).toBe(-1);
    const before = world.ground.slice();
    const g = { cell: 12, angle: -Math.PI / 2, range: 4, damage: 8, rate: 2, kills: 0, refund: 30, relics: [] };
    for (const branch of [null, 'shatter', 'pierce'] as const) {
      world.begin();
      gunner(world, sites[12], { ...g, branch }, 1, true);
      expect(world.ground).toEqual(before);
    }
  });
});

describe('Crossing crowds', () => {
  it('keeps a fixed side through a bridge, centres at a merge and preserves simulation coordinates', () => {
    const bridge = { ...island, cells: island.cells.slice(), ports: island.ports.slice() };
    bridge.cells[6] = 'bridge';
    bridge.ports[6] = 15;
    const next = { ...guard, id: 2 };
    expect(stance(island, guard, false)).toEqual([1.5, 1.5, 0.048]);
    expect(stance(bridge, guard)).toEqual(stance(island, guard));
    expect(stance(island, guard)[1]).toBeLessThan(1.5);
    expect(stance(island, next)[1]).toBeGreaterThan(1.5);
    expect(stance(island, { ...guard, x: 2.5 })[1]).toBe(1.5);
    expect(guard.y).toBe(1.5);
  });

  it('gives simultaneous arrivals distinct centres, even on a junction', () => {
    const world = new World(5, 3);
    const bodies = Array.from({ length: 3 }, (_, k) => ({ ...guard, id: k + 1, x: 2.5 }));
    const list = poses(world, island, bodies);
    expect(new Set(Array.from(list.values(), (p) => p.i + p.j * world.cols)).size).toBe(bodies.length);
    const traffic = new Traffic();
    traffic.draw(world, island, bodies, [], new Map(), 100, 4, false);
    for (const { i, j } of list.values()) expect(world.words[(i + j * world.cols) * 3]).toBe('O'.charCodeAt(0));
  });

  it.each([1, 2])('varies a slow walker between ticks at %ix, isolated from scenery', (speed) => {
    const world = new World(5, 3),
      traffic = new Traffic();
    world.cache();
    const frames = new Set<string>();
    for (let f = 0; f < 60; f++) {
      world.begin();
      const body = { ...guard, x: 1 + (f / 60) * 0.75 * speed };
      traffic.draw(
        world,
        island,
        [body],
        [],
        new Map(),
        ((1000 * f) / 60) * speed,
        Math.floor((f / 3) * speed),
        false,
      );
      const { i, j } = poses(world, island, [body]).get(body.id)!;
      const crop = [];
      for (let row = j - 2; row <= j + 2; row++) {
        const k = 3 * (row * world.cols + i - 4);
        crop.push(...world.words.subarray(k, k + 27));
      }
      frames.add(crop.join(','));
    }
    expect(frames.size).toBeGreaterThanOrEqual(30);
  });
});
