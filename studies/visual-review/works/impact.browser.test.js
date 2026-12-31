import { expect, test } from 'vitest';
import { TICK_HZ, TOWERS } from '@ascii-defense/engine';
import { atlas } from '../../../packages/view/src/crossing/glyphs';
import { World } from '../../../packages/view/src/crossing/projection';
import { liveFire } from '../../../packages/view/src/crossing/arc/live-fire';
import { brushes, effects } from '../../../packages/view/src/crossing/arc/works/render';

const land = { world: new World(8, 3), sites: [{ x: 0.5, y: 0.5, z: 0.08 }] };
const island = { width: 8, ports: Array(24).fill(10) };
const frame = { tick: 21, guns: [], enemies: [], projectiles: [], shots: [] };
const primary = { tick: 21, kind: 'gun', cell: 0, id: 1, target: 4, x: 3, y: 0.5, hit: 'hit' };

function draw(event, age, density = 2, still = false) {
  const fx = brushes(land.world, density);
  const lines = [];
  const line = fx.line;
  fx.line = (a, b, ...rest) => {
    lines.push([a, b]);
    line(a, b, ...rest);
  };
  effects(fx, land, { events: [event] }, 'arc', event.tick + age * TICK_HZ, still);
  const ink = [...fx.ground, ...fx.back, ...fx.front];
  expect(ink.every(m => Number.isFinite(m.depth) && atlas[m.ch.charCodeAt(0)])).toBe(true);
  return { ink, lines, front: fx.front };
}

test('a removed body leaves plating only at a recorded kill, never on a leak or a retry', () => {
  const fire = liveFire(island);
  const body = { id: 4, kind: 'carrier', x: 2.92, y: 0.5, dx: 1, dy: 0 };
  const leak = { ...body, id: 5, kind: 'scout' };
  fire.sample({ ...frame, tick: 20, enemies: [body, leak] });
  const snapshot = { ...frame, shots: [{ ...primary, hit: 'kill' }] };
  const [event] = fire.sample(snapshot).events;
  expect(event.hits).toMatchObject([{ victim: 'carrier', hit: 'kill' }]);
  const paused = fire.sample(snapshot);
  expect(paused.events).toHaveLength(1);
  for (const d of [2, 4, 6]) {
    const before = draw(event, 0.06, d).ink;
    const after = draw(event, 0.18, d).ink;
    expect(before.some(m => m.ch === '#')).toBe(true);
    expect(after.some(m => m.ch === '╳')).toBe(true);
    expect(draw(paused.events[0], 0.18, d).ink).toEqual(after);
    expect(draw(event, 0.24, d).ink).not.toEqual(after);
    expect(draw(event, 0.5, d).ink).toEqual([]);
  }
  expect(fire.sample({ ...frame, tick: 0 }).events).toEqual([]);
});

test('all families distinguish a kill and a split shield, with static, expiring reduced-motion cues', () => {
  for (const kind of Object.keys(TOWERS)) {
    const shell = kind === 'mortar' || kind === 'missile';
    const flight = shell ? 0.45 : 0;
    const to = [2.5, 0.5, 0.17];
    for (const [hit, glyph] of [['kill', '╳'], ['break', '<'], ['hit', '*'], ['shield', '◇']]) {
      const event = {
        kind, tick: 0, cell: 0, id: 12, angle: 0, axis: [1, 0, 0], flight, radius: 3,
        hits: [{ to, hit }], positions: [[3.5, 0.5, 0.17]],
      };
      const { ink } = draw(event, flight + 0.12);
      expect(ink.some(m => m.ch === '╳'), kind).toBe(hit === 'kill');
      expect(ink.some(m => m.ch === '<'), kind).toBe(hit === 'break');
      const still = age => draw(event, flight + age, 4, true);
      const mark = still(0.01);
      expect(mark.front[0].ch).toBe(glyph);
      expect(mark.ink).toEqual(mark.front);
      expect(still(0.2)).toEqual(mark);
      expect(still(-0.01).ink).toEqual([]);
      expect(still(0.25).ink).toEqual([]);
    }
  }
});

test('Pierce follow-through traces the two recorded neighbours and cools back from the split', () => {
  const second = { ...primary, id: 2, target: 5, x: 2.25 };
  const third = { ...primary, id: 3, target: 6, y: 1.4 };
  const gun = { cell: 0, kind: 'gun', branch: 'pierce', angle: 0 };
  function trails(shots, age) {
    const [event] = liveFire(island).sample({ ...frame, guns: [gun], shots }).events;
    return draw(event, age).lines.filter(([a, b]) => a[2] === b[2] && b[2] === 0.17);
  }
  const shots = [primary, second, third];
  expect(trails([primary], 0.17)).toEqual([]);
  const split = trails(shots, 0.17);
  expect(split.map(([, b]) => b)).toEqual([[second.x, second.y, 0.17], [third.x, third.y, 0.17]]);
  expect(trails(shots, 0.21)[0][0][0]).toBeLessThan(split[0][0][0]);
  expect(trails(shots, 0.26)).toEqual([]);
});

test('Focus converges on the marked primary hit even when a nearer contact arrives first', () => {
  const gun = { cell: 0, kind: 'laser', angle: 0, branch: 'focus' };
  const lead = { ...primary, kind: 'laser', x: 5.2, endX: 6.5, endY: 0.5 };
  const other = { ...primary, kind: 'laser', target: 5, id: 2, x: 2.6 };
  const [event] = liveFire(island).sample({ ...frame, guns: [gun], shots: [other, lead] }).events;
  const { lines } = draw(event, 0.08);
  const joins = shot => lines.filter(([, b]) => b[0] === shot.x && b[1] === shot.y);
  expect(joins(lead)).toHaveLength(3);
  expect(joins(other)).toHaveLength(1);
});

test('a missile meets the offset Scout but its blast stays on the road centreline', () => {
  const fire = liveFire(island);
  const scout = { id: 4, kind: 'scout', x: 3, y: 0.5, dx: 1, dy: 0 };
  const shell = { ...primary, kind: 'missile', tick: 12, duration: 9, radius: 1 };
  const hit = { ...primary, kind: 'missile', id: 2 };
  fire.sample({ ...frame, tick: 20, projectiles: [{ ...shell, x: 2.89 }] });
  const [event] = fire.sample({ ...frame, enemies: [scout], projectiles: [shell], shots: [hit] }).events;
  const tip = event.positions.at(-1);
  expect(tip[1]).not.toBe(scout.y);
  expect(event.hits[0].to).toEqual(tip);
  const { lines } = draw(event, event.flight + 0.26);
  const rim = lines.filter(([a, b]) => a[2] === b[2]).flat();
  expect(rim.length).toBeGreaterThan(0);
  for (const [x, y] of rim) expect(Math.hypot(x - shell.x, y - shell.y)).toBeCloseTo(shell.radius, 8);
});

test('the blast front expands to the payload radius even on a miss, with no ring on Warhead', () => {
  for (const [kind, radius] of [['mortar', 1.9], ['missile', 1.75], ['missile', 0]]) {
    const shell = { ...primary, kind, tick: 12, duration: 9, radius };
    const [event] = liveFire(island).sample({ ...frame, projectiles: [shell] }).events;
    function wave(age) {
      const { lines, front } = draw(event, event.flight + age);
      expect(front).toEqual([]);
      return lines.filter(([a, b]) => a[2] === b[2])
        .map(([[x, y]]) => Math.hypot(x - shell.x, y - shell.y));
    }
    expect(wave(-0.025)).toEqual([]);
    expect(wave(0.36)).toEqual([]);
    if (!radius) {
      expect(wave(0.13)).toEqual([]);
      continue;
    }
    const peak = wave(0.26);
    expect(peak.length).toBeGreaterThan(0);
    expect(peak.every(r => Math.abs(r - radius) < 1e-8)).toBe(true);
    expect(Math.max(...wave(0.05))).toBeLessThan(Math.min(...peak));
  }
});
