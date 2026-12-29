/* global document, setTimeout */
import { expect, test } from 'vitest';
import { Battle, generateCellIsland, TICK_HZ } from '@ascii-defense/engine';
import { kinds } from './models';
import { island as junction } from '../characters/reel';
import { replay } from './replay';
import { CrossingView } from '../../../packages/view/src/crossing/CrossingView';
import { Landscape } from '../../../packages/view/src/crossing/landscape';
import { GW, GH } from '../../../packages/view/src/crossing/glyphs';
import { createArc } from '../../../packages/view/src/crossing/arc/live';
import { printRelief } from '../../../packages/view/src/crossing/arc/characters/relief';
import { brushes, effects, place } from '../../../packages/view/src/crossing/arc/works/render';

// Seed 1 has affordable pads immediately behind both the Core and gate A.
// The tower overlaps the silhouette on screen even on the finer sheet.
test('a rear purchase cannot erase the foreground crystal or pennant', async () => {
  const island = generateCellIsland(1);
  const canvas = document.createElement('canvas');
  const view = new CrossingView(canvas, island);
  const width = 1200, height = 780;
  view.resize(width, height);
  function count(id, rgb) {
    const p = view.project(id);
    const r = Math.round((canvas.width / width) * 100);
    const x = Math.round((p.x * canvas.width) / width);
    const y = Math.round((p.y * canvas.height) / height);
    const data = canvas.getContext('2d').getImageData(x - r, y - 2 * r, r * 2, 2 * r).data;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) === rgb) n++;
    }
    return n;
  }
  try {
    const flagArea = [];
    for (const [level, zoom] of [1.7, 3, 3.8].entries()) {
      for (const [id, ink] of [[island.core, 0x139fd9], [island.entries[0], 0xff983a]]) {
        const battle = new Battle(island);
        const cell = id - island.width;
        view.reset();
        const at = view.project(id);
        view.zoom(zoom, at.x, at.y);
        const now = view.project(id);
        view.pan(width / 2 - now.x, height / 2 - now.y);
        expect(battle.command({ type: 'foundation', cell })).toBeNull();
        view.render(battle.snapshot(), 500, -1, -1, 0);
        while (view.sheets.worker) await new Promise((done) => setTimeout(done, 30));
        view.render(battle.snapshot(), 500, -1, -1, 0);
        expect(view.density).toBe(level + 1);
        const before = count(id, ink);
        expect(before).toBeGreaterThan(0);
        if (id === island.entries[0]) flagArea.push(before);
        expect(battle.command({ type: 'build', kind: 'tesla', cell })).toBeNull();
        view.render(battle.snapshot(), 500, -1, -1, 0);
        expect(count(id, ink)).toBe(before);
        const base = view.project(cell);
        expect(view.pick(base.x, base.y)).toBe(cell);
      }
    }
    // Doubling sheet density must not halve the pennant's world size.
    expect(flagArea[1]).toBeGreaterThan(2 * flagArea[0]);
    expect(flagArea[2]).toBeGreaterThan(flagArea[1]);
  } finally {
    view.destroy();
  }
}, 30000);

test('occupied pads retain the revealed ground until vacated at all densities', () => {
  const island = generateCellIsland(1);
  const arc = createArc(new Landscape(island));
  for (const land of [arc.land, arc.detail(), arc.detail(3)]) {
    const battle = new Battle(island);
    const cell = 470; // ready, overhung by the largest mountain
    function pad(focus = -1) {
      land.world.begin();
      arc.prepare(land, battle.snapshot(), false, focus);
      return land.cells[cell].map((k) => land.world.words[k * 3 + 2]);
    }
    const before = pad();
    const visible = pad(cell);
    expect(visible).not.toEqual(before);
    expect(battle.command({ type: 'relic', relic: 'power', cell })).toBeNull();
    expect(pad()).toEqual(visible);
    expect(battle.command({ type: 'relic', relic: 'power', cell: -1 })).toBeNull();
    expect(pad()).toEqual(before);
    expect(battle.command({ type: 'build', kind: 'gun', cell })).toBeNull();
    expect(pad()).toEqual(visible);
    expect(battle.command({ type: 'sell', cell })).toBeNull();
    expect(pad()).toEqual(before);
  }
}, 30000);

test('one muzzle crosses a nearer base and a shot crosses both, regardless of purchase order', () => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const colour = (x) => [...ctx.getImageData(x * GW, 0, 1, 1).data].slice(0, 3);
  // Two adjacent marks straddle a patch boundary. The first is the far
  // carriage and the second its protruding barrel. A nearer body covers
  // the former only. The beam passes in front of it but behind the barrel.
  for (const reverse of [true, false]) {
    const cells = [];
    const body = (bg, reach) => ({
      height: 0,
      cells: [0, 1].map((x) => ({ x, y: 0, ch: ' ', fg: bg, bg, depth: x * reach })),
    });
    const models = [[body(0xff0000, 0.7), 1], [body(0x0000ff, 0), 1.3]];
    if (reverse) models.reverse();
    for (const [model, base] of models) place(cells, model, 15, 0, 2, base);
    const paint = () => printRelief(ctx, { cells, density: 2, landmark: new Map() }, 0, 0, 2);
    paint();
    expect(colour(15)).toEqual([0, 0, 255]);
    expect(colour(16)).toEqual([255, 0, 0]);
    for (const x of [15, 16])
      cells.push({ x, y: 0, ch: ' ', fg: 0, bg: 0x00ff00, depth: 1.5 });
    paint();
    expect(colour(15)).toEqual([0, 255, 0]);
    expect(colour(16)).toEqual([255, 0, 0]);
    ctx.clearRect(0, 0, canvas.width, GH);
  }
});

test('open strokes keep black ink, even next to a solid black glyph', () => {
  const ctx = document.createElement('canvas').getContext('2d');
  const cells = [{ x: 0, y: 0, ch: 'A', fg: 0 }, { x: 1, y: 0, ch: 'A', fg: 0, bg: 0 }];
  printRelief(ctx, { cells, density: 1 }, 0, 0, 1);
  const coverage = (x) => [...ctx.getImageData(x * GW, 0, GW, GH).data].filter((v) => v === 255).length;
  expect(coverage(0)).toBeGreaterThan(0);
  expect(coverage(0)).toBeLessThan(GW * GH);
  expect(coverage(1)).toBe(GW * GH);
});

test('each Gunworks weapon assigns world depth to flight and impact glyphs', () => {
  const land = new Landscape(junction);
  const reel = replay({}, true);
  for (const kind of kinds) {
    const e = reel.events.find((event) => event.kind === kind && event.tick >= reel.first);
    const fx = brushes(land.world, 2);
    for (const age of [0.07, e.flight + 0.085])
      effects(fx, land, { events: [e] }, 'arc', e.tick + age * TICK_HZ);
    const marks = [...fx.back, ...fx.front];
    expect(marks.length, kind).toBeGreaterThan(0);
    expect(marks.every((m) => Number.isFinite(m.depth)), kind).toBe(true);
  }
});
