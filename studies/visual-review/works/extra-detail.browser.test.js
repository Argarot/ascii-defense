/* global document */
import { expect, test } from 'vitest';
import { ENEMY, TICK_HZ, TOWERS } from '@ascii-defense/engine';
import { atlas } from '../../../packages/view/src/crossing/glyphs';
import { World } from '../../../packages/view/src/crossing/projection';
import { actorDensity, relief, printRelief } from '../../../packages/view/src/crossing/arc/characters/relief';
import { model } from '../../../packages/view/src/crossing/arc/works/models';
import { artifact, jewels, network, pins } from '../../../packages/view/src/crossing/arc/works/relics';
import { brushes, effects, place } from '../../../packages/view/src/crossing/arc/works/render';

const world = new World(2, 2);
const land = { world, sites: [{ id: 0, x: 0, y: 0, z: 0.065 }, { id: 1, x: 1, y: 0, z: 0.11 }] };
const valid = (c) => Number.isInteger(c.x) && Number.isInteger(c.y) &&
  Number.isFinite(c.fg) && (c.ch === ' ' || !!atlas[c.ch.charCodeAt(0)]);
const bearing = 0;
function bounds(cells, d) {
  return ['x', 'y'].flatMap(axis => {
    const values = cells.map(c => c[axis]);
    return [Math.min(...values) / d, Math.max(...values) / d];
  });
}

function checkDetail(render, name) {
  const [fit, detail, close] = [2, 4, 6].map(render);
  expect(close.tip, name).toEqual(fit.tip);
  expect(close.height, name).toEqual(fit.height);
  const coarse = detail.cells, fine = close.cells;
  expect(fine.length, name).toBeGreaterThan(coarse.length * 1.8);
  expect(fine.every(c => valid(c) && Number.isFinite(c.depth)), name).toBe(true);
  const prev = new Set(coarse.map(c => c.ch));
  expect(fine.some(c => !prev.has(c.ch)), name).toBe(true);
  const box = bounds(coarse, 4);
  // Allow a sight or a moving lug, never a second, larger silhouette.
  bounds(fine, 6).forEach((v, k) => expect(Math.abs(v - box[k]), name).toBeLessThan(1));
  const placed = [];
  place(placed, close, 20, 27, 6, 0.15);
  expect(placed.length, name).toBe(fine.length);
  expect(placed.every((c, i) => c.x === fine[i].x + 20 && c.fg === fine[i].fg &&
    c.ch === fine[i].ch && c.bg === fine[i].bg && c.solid === (c.bg !== undefined)), name).toBe(true);
}

test('each live and archived mount and branch gains close-range engraving without moving the muzzle', () => {
  expect([false, true, 2].map(actorDensity)).toEqual([2, 4, 6]);
  for (const [kind, gun] of Object.entries(TOWERS)) {
    for (const branch of [null, ...gun.branches.map(b => b.id)]) {
      const name = kind + '/' + branch;
      const render = (density, kick) => model(kind, branch, 'arc', bearing, kick, 1, density, 1);
      checkDetail(d => render(d, 0), name);
      expect(render(6, 1).tip, name).toEqual(render(2, 1).tip);
    }
  }
}, 15000);

test('each relic adds facets, a unique moving signal and an inlaid recipient badge', () => {
  const symbols = new Set();
  for (const key of jewels) {
    checkDetail(d => artifact(key, 1, d), key);
    const fx = brushes(world, 6);
    const gun = { relics: [key], cell: 0 };
    network(fx, land, { guns: [gun], relics: { [key]: 1 } }, -1, 0.45);
    pins(fx, land.sites[0], gun, -1);
    const signal = fx.ground.at(-1);
    expect(fx.ground.every(valid)).toBe(true);
    expect(fx.back.some(c => c.ch === signal.ch && valid(c))).toBe(true);
    symbols.add(signal.ch);
  }
  expect(symbols.size).toBe(jewels.length);
});

function walker(kind, state, detail = 2) {
  const body = { id: 1, distance: 0.37, dx: 1, dy: 0, kind, maxShield: 48, ...state };
  const shadows = [];
  const p = { body, i: 10, j: 10, u: 10, v: 10 };
  const figures = relief([p], 700, detail, 'machine', shadows);
  const cells = [...figures.cells.values()];
  expect(shadows.every(c => valid(c) && !c.owner), kind).toBe(true);
  expect(shadows.length, kind).toBeGreaterThan(0);
  expect(cells.every(c => valid(c) && c.owner === 1), kind).toBe(true);
  return cells;
}

test('close road machines preserve every state, moving parts and simultaneous status cues', () => {
  for (const kind of Object.keys(ENEMY)) {
    const normal = walker(kind, {});
    const fine = walker(kind, { chilled: true, boosted: true });
    expect(fine.some(c => c.ch === '^' && c.fg === 0xff8fd1), kind).toBe(true);
    expect(fine.some(c => c.ch === '*' && c.fg === 0xc2f5ff), kind).toBe(true);
    expect(normal.length, kind).toBeGreaterThan(walker(kind, {}, true).length);
  }
  for (const [kind, a, b] of [
    ['hinge', {}, { open: true }], ['courser', {}, { sprinting: true }],
    ['drummer', { windup: 0.91 }, { pulse: true }], ['heavy', {}, { distance: 0.41 }],
    ['scout', {}, { distance: 0.51 }], ['guard', { shield: 48 }, { shield: 14 }],
    ['guard', { shield: 14 }, { shield: 0 }],
  ]) expect(walker(kind, a), kind).not.toEqual(walker(kind, b));
  const cargo = walker('carrier', {});
  const eyes = cargo.filter(c => c.ch === 'O' && c.a === 0 && c.b === 0);
  expect(eyes).toHaveLength(3);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  printRelief(ctx, { cells: walker('hinge', { open: true }), density: 6 }, -140, -215, 6);
  expect(ctx.getImageData(0, 0, canvas.width, canvas.height).data.some(c => c > 0)).toBe(true);
});

test('all close-up launches and impacts draw finite depth-tested strokes on the same sheet', () => {
  for (const [kind, gun] of Object.entries(TOWERS)) {
    for (const branch of [null, ...gun.branches.map(b => b.id)]) {
      const shell = kind === 'mortar' || kind === 'missile';
      const name = kind + '/' + branch;
      const to = [2.5, 0, 0.17];
      const event = {
        id: 15, cell: 0, tick: 0, angle: bearing, axis: [1, 0, 0],
        kind, branch, flight: shell ? 0.45 : 0, charged: true,
        positions: [to], hits: [{ to, hit: 'break' }], radius: branch === 'warhead' ? 0 : 2.5,
      };
      for (const age of [0.065, event.flight + 0.158]) {
        const fx = brushes(world, 6);
        effects(fx, land, { events: [event] }, 'arc', age * TICK_HZ);
        expect(fx.back.length + fx.front.length + fx.ground.length, name).toBeGreaterThan(0);
        expect([...fx.back, ...fx.front, ...fx.ground].every(
          c => valid(c) && Number.isFinite(c.depth)), name).toBe(true);
      }
    }
  }
});
