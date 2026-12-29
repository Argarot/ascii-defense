/* global document */
import { expect, test } from 'vitest';
import { Battle, generateCellIsland, TICK_HZ, TOWERS } from '@ascii-defense/engine';
import { loadout, island as junction } from '../characters/reel';
import { kinds } from './models';
import { liveFire } from '../../../packages/view/src/crossing/arc/live-fire';
import { CrossingView } from '../../../packages/view/src/crossing/CrossingView';

const width = 820;
const height = 580;

function battlefield(island) {
  const canvas = document.createElement('canvas');
  const view = new CrossingView(canvas, island);
  view.resize(width, height);

  // Compare the same patch at the same time, independent of the device pixel ratio and palette.
  function patch(cell) {
    const { x, y } = view.project(cell);
    const sx = canvas.width / width;
    const sy = canvas.height / height;
    return canvas.getContext('2d').getImageData((x - 48) * sx, (y - 70) * sy, 96 * sx, 102 * sy).data;
  }
  return { view, patch };
}

function changed(a, b) {
  return a.some((channel, i) => channel !== b[i]);
}

function pick(view, cell) {
  const { x, y } = view.project(cell);
  return view.pick(x, y);
}

// Find two legal neighbours by the opening road, without pinning the generator to a layout.
function opening(island) {
  const pads = island.cells.flatMap((kind, i) => (kind === 'ready' || kind === 'rough' ? [i] : []));
  const w = island.width;
  const distance = (a, b) => Math.hypot((a % w) - (b % w), Math.floor(a / w) - Math.floor(b / w));
  for (const lane of island.routes) {
    for (const road of lane.slice(0, 6)) {
      for (const cell of pads) {
        if (distance(cell, road) > TOWERS.gun.range - 0.5) continue;
        const link = pads.find((id) => id !== cell && distance(id, cell) <= Math.SQRT2);
        if (link !== undefined) return { cell, link };
      }
    }
  }
  throw new Error('No connected opening for seed ' + island.seed);
}

test('Arc draws a purchased Gunner, its linked relic and a live volley', () => {
  const island = generateCellIsland(1);
  const battle = new Battle(island);
  const { cell, link } = opening(island);
  const { view, patch } = battlefield(island);
  const quiet = battlefield(island);
  try {
    view.render(battle.snapshot(), 0, -1, -1, 0);
    for (const id of [cell, link]) {
      expect(pick(view, id)).toBe(id);
      if (island.cells[id] === 'rough') expect(battle.command({ type: 'foundation', cell: id })).toBeNull();
    }
    view.render(battle.snapshot(), 0, -1, -1, 0);
    const empty = patch(cell);
    expect(battle.command({ type: 'build', kind: 'gun', cell })).toBeNull();
    view.render(battle.snapshot(), 0, -1, -1, 0);
    expect(changed(empty, patch(cell))).toBe(true);
    const unlinked = patch(link);
    expect(battle.command({ type: 'relic', relic: 'power', cell: link })).toBeNull();
    const linked = battle.snapshot();
    expect(linked.guns[0].relics).toContain('power');
    view.render(linked, 0, -1, -1, 0);
    expect(changed(unlinked, patch(link))).toBe(true);
    const idle = patch(cell);
    view.render(linked, 0, -1, pick(view, cell), 0);
    expect(changed(idle, patch(cell))).toBe(true);

    expect(battle.command({ type: 'specialise', cell, branch: 'pierce' })).toBeNull();
    const upgraded = battle.snapshot();
    view.render(upgraded, 0, -1, -1, 0);
    quiet.view.render(upgraded, 0, -1, -1, 0);
    expect(changed(idle, patch(cell))).toBe(true);
    expect(changed(quiet.patch(cell), patch(cell))).toBe(false);
    expect(battle.command({ type: 'start' })).toBeNull();
    let frame = battle.snapshot();
    while (!frame.shots.length && frame.tick < 10 * TICK_HZ) {
      battle.step();
      frame = battle.snapshot();
    }
    expect(frame.shots[0]).toMatchObject({ kind: 'gun', cell });
    expect(frame.enemies.length).toBeGreaterThan(0);

    // A separate view keeps shot history out of the control. Keep aim, HP and time identical.
    let fired = false;
    for (let i = 0; i < 3; i++) {
      const ms = (frame.tick * 1000) / TICK_HZ;
      quiet.view.render({ ...frame, shots: [] }, ms, -1, -1, 0);
      view.render(frame, ms, -1, -1, 0);
      fired ||= changed(quiet.patch(cell), patch(cell));
      expect(frame).toEqual(battle.snapshot());
      battle.step();
      frame = battle.snapshot();
    }
    expect(fired).toBe(true);
  } finally {
    view.destroy();
    quiet.view.destroy();
  }
}, 30000);

test('Arc rotates a directional preview and preserves base picking through camera changes', () => {
  const island = generateCellIsland(4);
  const battle = new Battle(island);
  const { view, patch } = battlefield(island);
  try {
    const empty = battle.snapshot();
    view.render(empty, 0, -1, -1, 0);
    const ready = island.cells.flatMap((kind, i) => (kind === 'ready' ? [i] : []));
    expect(ready.filter((id) => pick(view, id) !== id)).toEqual([]);
    const cell = ready[Math.floor(ready.length / 2)];
    const preview = (facing) => {
      view.render(empty, 0, cell, -1, TOWERS.mortar.range, undefined, 'mortar', 0, facing);
      return patch(cell);
    };
    expect(changed(preview(0), preview(1))).toBe(true);
    expect(battle.command({ type: 'build', kind: 'mortar', cell: pick(view, cell), facing: 1 })).toBeNull();
    view.render(battle.snapshot(), 0, -1, -1, 0);
    const south = patch(cell);
    expect(battle.command({ type: 'rotate', cell, facing: 2 })).toBeNull();
    const west = battle.snapshot();
    view.render(west, 0, -1, -1, 0);
    expect(changed(south, patch(cell))).toBe(true);

    const span = () => {
      const a = view.project(cell);
      const b = view.project(island.core);
      return Math.hypot(b.x - a.x, b.y - a.y);
    };
    const fitSpan = span();
    const base = view.project(cell);
    view.zoom(2.5, base.x, base.y);
    expect(span()).toBeGreaterThan(fitSpan);
    const close = view.project(cell);
    view.pan(width / 2 - close.x, height / 2 - close.y);
    view.render(west, 0, -1, cell, 0);
    expect(view.pick(width / 2, height / 2)).toBe(cell);
    view.pan(70, -30);
    view.render(west, 0, -1, cell, 0);
    expect(view.pick(width / 2 + 70, height / 2 - 30)).toBe(cell);
    view.reset();
    expect(view.project(cell)).toEqual(base);
    view.resize(height, width);
    view.render(west, 0, -1, cell, 0);
    expect(pick(view, cell)).toBe(cell);
    expect(west).toEqual(battle.snapshot());
  } finally {
    view.destroy();
  }
}, 30000);

test('Arc follows all six weapons without future frames, including skipped updates and pause', () => {
  const { first, last, sample } = loadout({}, true);
  const fire = liveFire(junction);
  const { view } = battlefield(junction);
  const observed = new Set();
  let shots = 0;
  try {
    for (let tick = first; tick < last; tick += 3) {
      const snapshot = sample(tick);
      const frame = { ...snapshot, tick: tick - 0.25 };
      const { events } = fire.sample(frame);
      const ids = events.map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(fire.sample(frame).events.map((e) => e.id)).toEqual(ids);
      for (const e of events) {
        expect(e.positions.every((p) => p.every(Number.isFinite))).toBe(true);
        observed.add(e.kind);
      }
      if (events.length) shots++;
      if (tick % 12 === first % 12 || observed.size < 6)
        view.render(frame, (frame.tick * 1000) / TICK_HZ, -1, -1, 0);
    }
    expect(shots).toBeGreaterThan(0);
    expect([...observed].sort()).toEqual([...kinds].sort());
    const reset = new Battle(junction).snapshot();
    expect(fire.sample(reset).events).toEqual([]);
    view.render(reset, 0, -1, -1, 0);
  } finally {
    view.destroy();
  }
}, 30000);
