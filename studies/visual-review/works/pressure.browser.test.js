import { expect, test } from 'vitest';
import { CANNON_RECHARGE_SECONDS, TICK_HZ as HZ } from '@ascii-defense/engine';
import { island } from '../characters/reel';
import { Landscape } from '../../../packages/view/src/crossing/landscape';
import { atlas } from '../../../packages/view/src/crossing/glyphs';
import { liveFire } from '../../../packages/view/src/crossing/arc/live-fire';
import { model } from '../../../packages/view/src/crossing/arc/works/models';
import { brushes, effects } from '../../../packages/view/src/crossing/arc/works/render';
import { volley } from '../../../packages/view/src/crossing/arc/works/volley';

const land = new Landscape(island);
const cell = 6 + 11 * island.width;
const site = land.sites[cell];
const tick = 100;
const frame = { tick, projectiles: [], shots: [], guns: [], enemies: [] };
const hit = { tick, id: 1, cell, x: site.x + 2, y: site.y + 0.5, target: 4, hit: 'kill' };

function marks(reel, density, age) {
  const fx = brushes(land.world, density);
  effects(fx, land, reel, 'arc', tick + age * HZ);
  const ink = [...fx.back, ...fx.front];
  expect(ink.length).toBeGreaterThan(0);
  expect(ink.every((m) => Number.isFinite(m.depth) && atlas[m.ch.charCodeAt(0)])).toBe(true);
  return ink;
}

test('the Cannon loads between shots, spends one heavy round and preserves its tracer on sale', () => {
  const fire = liveFire(island);
  const gun = { kind: 'cannon', angle: 0.4, cell, charged: false };
  const shot = { ...hit, kind: gun.kind, charged: true };
  const fired = { ...frame, guns: [gun], shots: [shot] };
  expect(fire.sample(fired, tick - 0.5).pose(gun).charge).toBe(1);
  const reel = fire.sample(fired);
  expect(reel.pose(gun)).toMatchObject({ kick: 1, angle: gun.angle, charge: 0 });
  const { events } = reel;
  expect(events[0].charged).toBe(true);
  const recovery = CANNON_RECHARGE_SECONDS * HZ;
  const idle = { ...frame, guns: [gun] };
  const half = fire.sample(idle, tick + recovery * 0.5).pose(gun);
  expect(half.charge).toBeGreaterThan(0);
  expect(half.charge).toBeLessThan(1);
  expect(fire.sample(idle, tick + recovery).pose(gun).charge).toBeLessThan(1);
  const ready = { ...gun, charged: true };
  expect(fire.sample({ ...frame, guns: [ready] }, tick + recovery).pose(ready).charge).toBe(1);

  const sold = liveFire(island).sample({ ...fired, guns: [] });
  const ordinary = liveFire(island).sample({ ...fired, shots: [{ ...shot, charged: false }] });
  expect(sold.events[0].charged).toBe(true);
  for (const d of [2, 4]) {
    const pose = (charge, kick) => model(gun.kind, null, 'arc', 0, kick, 0, d, charge);
    expect(pose(0, 0).cells).not.toEqual(pose(1, 0).cells);
    expect(pose(0, 1).tip[0]).toBeLessThan(pose(0, 0).tip[0]);
    for (const age of [0.071, 0.19])
      expect(marks(reel, d, age)).not.toEqual(marks(ordinary, d, age));
    marks(sold, d, 0.08);
  }
});

test('one jet keeps its original front and both contacts after a turn or sale, then clears on retry', () => {
  const gun = { kind: 'pump', angle: Math.PI, cell, range: 3 };
  const first = { ...hit, kind: gun.kind, endX: site.x + 3.75, endY: site.y, radius: 3.75 };
  const second = { ...hit, kind: gun.kind, id: 2, y: site.y - 0.8, target: 5 };
  const fired = { ...frame, shots: [second, first], guns: [gun] };
  const fire = liveFire(island);
  const reel = fire.sample(fired);
  expect(reel.pose(gun).angle).toBe(gun.angle);
  expect(reel.events).toHaveLength(1);
  const jet = volley(reel.events[0], land, 'arc', tick);
  expect(jet.hits).toHaveLength(2);
  expect(jet.angle).toBe(0);
  expect(jet.radius).toBe(first.radius);
  expect(jet.end.slice(0, 2)).toEqual([first.endX, first.endY]);
  expect(jet.from[0]).toBeGreaterThan(site.x);
  expect(jet.from[1]).toBeCloseTo(site.y);
  const paused = fire.sample(fired);
  const sold = liveFire(island).sample({ ...fired, guns: [] });
  for (const d of [2, 4]) {
    const pose = (time, kick) => model(gun.kind, null, 'arc', 0, kick, time, d);
    expect(pose(0, 0).cells).not.toEqual(pose(0.85, 0).cells);
    expect(pose(0, 0).cells).not.toEqual(pose(0, 1).cells);
    const spray = marks(reel, d, 0.133);
    expect(spray).toEqual(marks(paused, d, 0.133));
    expect(spray).toEqual(marks(sold, d, 0.133));
    expect(spray).not.toEqual(marks(reel, d, 0.19));
  }
  expect(fire.sample({ ...frame, tick: 0 }).events).toEqual([]);
});
