/* global document, setTimeout */
import { expect, test } from 'vitest';
import { Battle, ENEMY, generateCellIsland } from '@ascii-defense/engine';
import { CrossingView } from '../../../packages/view/src/crossing/CrossingView';
import { DetailSheets } from '../../../packages/view/src/crossing/detail';
import { Landscape } from '../../../packages/view/src/crossing/landscape';
import { createArc } from '../../../packages/view/src/crossing/arc/live';
import { portraitBody } from '../../../packages/view/src/crossing/traffic';
import { modelPortrait } from '../../../packages/view/src/crossing/arc/portrait';
import { landmarkMask, printRelief } from '../../../packages/view/src/crossing/arc/characters/relief';
import { artifact } from '../../../packages/view/src/crossing/arc/works/relics';
import { model } from '../../../packages/view/src/crossing/arc/works/models';
import { place } from '../../../packages/view/src/crossing/arc/works/render';

const wait = () => new Promise((resolve) => setTimeout(resolve, 30));

test('the closest detail loads off-thread, tracks the same sites and can be revisited', async () => {
  const map = generateCellIsland(1);
  const battle = new Battle(map);
  const canvas = document.createElement('canvas');
  const view = new CrossingView(canvas, map);
  view.resize(1024, 768);
  const cell = map.core - map.width;
  expect(battle.command({ type: 'foundation', cell })).toBeNull();
  const frame = battle.snapshot();
  const paint = () => view.render(frame, 500, -1, cell, 3, undefined, 'laser', 0, 1, 0.3, { wave: 4 });
  try {
    const base = view.project(cell);
    const origin = view.land;
    view.zoom(2.4, base.x, base.y);
    paint();
    expect(view.density).toBe(1);
    view.reset();
    while (view.sheets.worker) await wait();
    paint();
    expect(view.land).toBe(origin);
    expect(view.sheets.failed).toBe(false);
    view.zoom(2.4, base.x, base.y);
    paint();
    expect(view.density).toBe(2);
    view.zoom(1.65, base.x, base.y);
    paint();
    expect(view.density).toBe(2);
    while (view.sheets.worker) await wait();
    paint();
    expect(view.sheets.failed).toBe(false);
    expect(view.density).toBe(3);
    const close = view.land;
    expect(close.world.cols).toBe(origin.world.cols * 3);
    expect(close.world.rows).toBe(origin.world.rows * 3);
    for (const id of [cell, map.core, ...map.entries]) {
      const centre = view.project(id);
      view.pan(512 - centre.x, 384 - centre.y);
      for (const facing of [0, 1, 2, 3])
        view.render(frame, 500, id, cell, 3, undefined, 'laser', 0, facing, 0.3, { wave: 5 });
      expect(view.pick(512, 384)).toBe(id);
    }
    view.reset();
    paint();
    expect(view.project(cell)).toEqual(base);
    view.zoom(4, base.x, base.y);
    paint();
    expect(view.land).toBe(close);
    expect(view.pick(base.x, base.y)).toBe(cell);
    expect(battle.snapshot()).toEqual(frame);
    battle.command({ type: 'start' });
    battle.command({ type: 'pause' });
    const paused = battle.snapshot();
    const redraw = (selection) => view.render(paused, 500, -1, selection, 0);
    let paints = 0;
    const original = view.arc.draw;
    view.arc.draw = (...args) => { paints++; original(...args); };
    redraw(cell);
    redraw(cell);
    expect(paints).toBe(1);
    redraw(-1);
    view.pan(-9, 0);
    redraw(-1);
    expect(paints).toBe(3);
  } finally {
    view.destroy();
  }
}, 30000);

test('packed strokes exactly preserve the unpacked depth and colour pass', () => {
  const images = [artifact('power', 0.2, 6), model('missile', 'cluster', 'arc', 0.35, 0, 0.13, 6)];
  const mask = landmarkMask();
  mask.cover(33, 30, Infinity);
  const draw = (packed) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const cells = [];
    for (const [n, m] of images.entries()) place(cells, m, 61 + n * 15, 96, 6, n / 4, packed);
    printRelief(ctx, { cells, density: 6, landmark: mask.patches }, 0, 0, 6);
    return canvas.toDataURL();
  };
  expect(draw(true)).toEqual(draw(false));
});

test('a failed loader falls back to the same authored terrain at most once per tier', () => {
  const arc = createArc(new Landscape(generateCellIsland(1), false));
  const calls = [];
  const sheets = new DetailSheets(arc.land, (d) => {
    calls.push(d);
    return arc.detail(d);
  });
  sheets.failed = true;
  const close = sheets.at(3);
  expect(sheets.at(3).land).toBe(close.land);
  expect(close.land.world.density).toBe(3);
  expect(calls).toEqual([3]);
}, 30000);

test('every gate portrait can draw the corresponding live hull', () => {
  for (const kind of Object.keys(ENEMY)) {
    const portrait = modelPortrait(portraitBody(kind));
    expect(portrait.words.some((word) => word !== 0)).toBe(true);
    expect(portrait.cols).toBeGreaterThan(5);
    expect(portrait.cols).toBeLessThan(38);
  }
});
