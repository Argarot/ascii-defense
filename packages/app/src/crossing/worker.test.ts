import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Battle, generateCellIsland, type Frame } from '@ascii-defense/engine';
import { Motion } from './motion';
import type { Request, Update } from './protocol';

describe('Crossing worker clock', () => {
  let latest: Frame;
  let command: (request: Request) => void;

  beforeEach(async () => {
    vi.useFakeTimers();
    const scope = {
      setTimeout,
      postMessage(message: Update) {
        if (message.type === 'ready' || message.type === 'tick') latest = message.frame;
        else throw new Error(message.message);
      },
      onmessage: undefined as ((event: { data: Request }) => void) | undefined,
    };
    vi.stubGlobal('self', scope);
    vi.resetModules();
    await import('./worker');
    command = (data) => scope.onmessage!({ data });
    command({ type: 'new', seed: 1 });
    command({ type: 'start' });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('advances 20 ticks in a second under repeated normal speed requests', () => {
    for (let i = 0; i < 100; i++) {
      vi.advanceTimersByTime(10);
      command({ type: 'speed', speed: 1 });
    }
    expect(latest.tick).toBe(20);
  });

  it.each([0, -1, NaN, Infinity, 3])('rejects speed %s without disturbing the clock', (speed) => {
    vi.advanceTimersByTime(10);
    const reply = vi.spyOn(self, 'postMessage').mockImplementationOnce(() => {});
    command({ type: 'speed', speed } as Request);
    expect(reply).toHaveBeenCalledWith({ type: 'reject', message: 'Invalid speed' });
    vi.advanceTimersByTime(39);
    expect(latest.tick).toBe(0);
    vi.advanceTimersByTime(1);
    expect(latest.tick).toBe(1);
    command({ type: 'speed', speed: 2 });
    vi.advanceTimersByTime(25);
    expect(latest.tick).toBe(2);
  });

  it('charges elapsed fractions at the old speed and only the remaining time at the new speed', () => {
    for (let i = 0; i < 100; i++) {
      vi.advanceTimersByTime(10);
      command({ type: 'speed', speed: i % 2 === 0 ? 2 : 1 });
    }
    expect(latest.tick).toBe(30);
    const expected = new Battle(generateCellIsland(1));
    expected.command({ type: 'start' });
    for (let i = 0; i < 30; i++) expected.step();
    expect(latest).toEqual(expected.snapshot());
  });

  it('preserves partial ticks across a pause, and drops them when retrying', () => {
    vi.advanceTimersByTime(40);
    command({ type: 'pause' });
    vi.advanceTimersByTime(1000);
    expect(latest.tick).toBe(0);
    command({ type: 'resume' });
    vi.advanceTimersByTime(10);
    expect(latest.tick).toBe(1);
    vi.advanceTimersByTime(30);
    command({ type: 'pause' });
    command({ type: 'new', seed: 1 });
    command({ type: 'start' });
    vi.advanceTimersByTime(49);
    expect(latest.tick).toBe(0);
    vi.advanceTimersByTime(1);
    expect(latest.tick).toBe(1);
  });

  it.each([1, 2] as const)('settles a delayed timer before pausing at %dx', (speed) => {
    command({ type: 'new', seed: 1 });
    command({ type: 'speed', speed });
    vi.spyOn(self, 'setTimeout').mockImplementationOnce((fn) => setTimeout(fn, 200));
    command({ type: 'start' });
    vi.advanceTimersByTime(127);
    command({ type: 'pause' });
    expect(latest.tick).toBe(Math.floor(127 * speed / 50));
    vi.advanceTimersByTime(300);
    command({ type: 'resume' });
    vi.advanceTimersByTime(23);
    expect(latest.tick).toBe(3 * speed);
  });
});

it('slowing down or returning from pause cannot rewind the last rendered enemy step', () => {
  const battle = new Battle(generateCellIsland(1));
  battle.command({ type: 'start' });
  const before = battle.snapshot();
  battle.step();
  const after = battle.snapshot();
  const motion = new Motion();
  motion.accept(before, after, 0);
  const fast = motion.sample(after, 20, 2);
  const slow = motion.sample(after, 21, 1);
  expect(slow.tick).toBeGreaterThan(fast.tick);
  expect(slow.tick).toBeLessThan(1);
  battle.command({ type: 'pause' });
  motion.sample(battle.snapshot(), 22, 1);
  expect(motion.sample(after, 23, 1)).toEqual(after);
});
