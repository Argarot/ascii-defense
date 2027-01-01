import { expect, test } from 'vitest';
import { Battle, type Island } from '@ascii-defense/engine';
import { createArc } from './arc/live.js';
import { drawLane } from './forecast';
import { mix } from './glyphs';
import { Landscape } from './landscape';
import { core, entry } from './machines';
import { World } from './projection';

const island: Island = {
  width: 4, height: 3, seed: 5, entries: [4, 2], core: 7,
  routes: [[4, 5, 6, 7], [2, 6, 7]],
  cells: ['forest', 'ready', 'road', 'ready', 'road', 'road', 'road', 'core',
    'rough', 'water', 'water', 'ready'],
  ports: [0, 0, 4, 0, 2, 10, 11, 8, 0, 0, 0, 0],
};
const base = new Landscape(island, false);
const arc = createArc(base);
const frame = new Battle(island).snapshot();

test('sea bands stay in place when a more detailed Meadow sheet loads', () => {
  // Sample aligned positions in open sea, away from the coastal shelf.
  function bands({ world: w }: Landscape) {
    const samples = [];
    for (let y = 12; y <= 32; y += 2)
      for (let x = 12; x <= 42; x += 2)
        samples.push(w.words[(y * w.cols + x) * w.density * 3 + 2]);
    return samples;
  }
  const fit = bands(arc.land);
  expect(new Set(fit).size).toBeGreaterThan(1);
  for (const d of [2, 3] as const) expect(bands(arc.detail(d))).toEqual(fit);
});

test.each([1, 2, 3] as const)('animated water and grid preserve site ownership at density %i', (d) => {
  const land = d === 1 ? arc.land : arc.detail(d);
  const { world: w, sites } = land;
  w.begin();
  const owners = w.ground.slice();
  const quiet = w.words.slice();
  land.animate(640);
  expect(w.words.some((word, k) => word !== quiet[k])).toBe(true);
  for (const id of new Set(island.routes.flat())) {
    const intact = land.cells[id].every(k =>
      [0, 1, 2].every(c => quiet[3 * k + c] === w.words[3 * k + c]));
    expect(intact, 'road ' + id).toBe(true);
  }
  w.begin();
  arc.prepare(land, frame, true, -1);
  for (const p of sites.filter(p => p.terrain === 'ready' || p.terrain === 'rough')) {
    const [x, y] = w.screen([p.x, p.y, p.z]).map(Math.floor);
    const k = x + y * w.cols;
    expect(w.ground[k]).toBe(p.id);
    const glyph = (offset: number) => String.fromCharCode(w.words[3 * (k + offset)]);
    if (p.terrain === 'rough') expect([-1, 0, 1].map(glyph).join('')).toBe('[#]');
    else if (d > 1) expect([-1, 0, 1].map(glyph).join('')).toBe('╶+╴');
    else expect(glyph(0)).toBe('+');
    expect(w.words[3 * k + 2]).toBe(quiet[3 * k + 2]);
  }
  arc.landmarks(land, frame, 640);
  expect(w.ground.every((id, k) => id === owners[k])).toBe(true);
});

test.each([1, 2, 3])('gate cloth follows its route and Core health has a shape cue at density %i', (d) => {
  const w = new World(4, 3, d);
  const p = base.sites[island.core];
  const [x, y] = w.screen([p.x, p.y, p.z]).map(Math.floor);
  const cloth = (lane: number) => {
    entry(w, p, lane, 0, d);
    return w.words[((y - 8 * d) * w.cols + x - d) * 3 + 2];
  };
  const a = cloth(0), b = cloth(1), c = cloth(2);
  expect(a >> 16).toBeGreaterThan(a & 255);
  expect(b >> 16).toBeLessThan(b & 255);
  expect(new Set([a, b, c]).size).toBe(3);
  // An entry on the west coast can fly its flag left so the next
  // build marker to the north remains visible.
  w.words.fill(0);
  const north = ((y - 8 * d) * w.cols + x + 5 * d) * 3;
  w.words[north] = '+'.charCodeAt(0);
  entry(w, p, 1, 0, d, true);
  expect(w.words[north]).toBe('+'.charCodeAt(0));
  expect(w.words[((y - 8 * d) * w.cols + x + d) * 3 + 2]).toBe(b);
  const strip = (hp: number) => {
    core(w, p, hp, 0, d);
    const [u, v] = w.screen([p.x, p.y + 0.4, p.z + 0.22]).map(Math.floor);
    const start = v * w.cols + u - Math.floor(2.5 * d);
    return Array.from({ length: 5 * d }, (_, i) => w.words[3 * (start + i)]);
  };
  const full = strip(1), partial = strip(0.4), empty = strip(0);
  expect(partial).toEqual([...full.slice(0, 2 * d), ...empty.slice(2 * d)]);
  expect(partial).not.toEqual(full);
  expect(partial).not.toEqual(empty);
});

test('one road keeps its colour and successive junctions each light only once', () => {
  const field: Island = {
    ...island, entries: [4, 1, 9], routes: [[4, 5, 6, 7], [1, 5, 6, 7], [9, 10, 6, 7]],
    cells: ['forest', 'road', 'ready', 'ready', 'road', 'road', 'road', 'core',
      'rough', 'road', 'road', 'ready'],
    ports: [0, 4, 0, 0, 2, 11, 14, 8, 0, 2, 9, 0],
  };
  const paint = (map: Island, all: boolean) => {
    const land = new Landscape(map);
    const road = (id: number) => land.world.words[land.cells[id][0] * 3 + 2];
    const before = map.cells.map((_, id) => road(id));
    for (const lane of map.routes.keys()) {
      if (all || lane === 2) drawLane(land, lane, all, 0);
    }
    return { road, before };
  };
  const single = paint({ ...field, entries: [4], routes: [field.routes[0]] }, true);
  expect(single.road(5)).toBe(mix(single.before[5], 0xde7d32, 0.41));
  const all = paint(field, true), third = paint(field, false);
  expect(all.road(5)).toBe(mix(all.before[5], 0xdfbb8a, 0.41));
  expect(all.road(6)).toBe(mix(all.before[6], 0xdfbb8a, 0.41 + 0.13 * Math.cos(1.46) ** 3));
  expect(all.road(10)).toBe(third.road(10));
  expect(third.road(5)).toBe(third.before[5]);
  expect(third.road(6)).not.toBe(all.road(6));
});
