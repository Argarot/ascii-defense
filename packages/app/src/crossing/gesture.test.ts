import { describe, expect, it } from 'vitest';
import { BoardGesture } from './gesture';

const origin = { x: 10, y: 10 };

describe('board gestures', () => {
  it('accepts small same-cell jitter and clears a target on a boundary crossing or a changed pick', () => {
    const gesture = new BoardGesture();
    const near = { x: 13, y: 12 };
    gesture.start(1, origin, 0, true);
    expect(gesture.move(1, near)).toBeUndefined();
    expect(gesture.end(1, near, 0)).toBe(0);
    gesture.start(1, origin, 0, true);
    expect(gesture.end(1, near, 1)).toBe(-1);
    gesture.start(1, origin, 1, true);
    expect(gesture.end(1, origin, 2)).toBe(-1);
    expect(gesture.active).toBe(false);
  });

  it('measures from the press and never turns a returning drag into a tap', () => {
    const gesture = new BoardGesture();
    gesture.start(1, origin, 1, true);
    expect(gesture.move(1, { x: 12, y: 12 })).toBeUndefined();
    expect(gesture.move(1, { x: 13, y: 14 })).toEqual({ dx: 3, dy: 4 });
    expect(gesture.move(1, origin)).toEqual({ dx: -3, dy: -4 });
    expect(gesture.end(1, origin, 1)).toBeUndefined();
    // Some browsers deliver the final motion only on release.
    gesture.start(1, origin, 1, true);
    expect(gesture.end(1, { x: 15, y: 10 }, 1)).toBeUndefined();
  });

  it.each([1, 2])('keeps panning after pinch pointer %i lifts, without an extra tap', (first) => {
    const gesture = new BoardGesture();
    gesture.start(1, origin, 1, true);
    gesture.start(2, { x: 30, y: 10 }, 2, false);
    expect(gesture.move(2, { x: 50, y: 10 })).toEqual({
      dx: 10, dy: 0, zoom: { factor: 2, x: 20, y: 10 },
    });
    expect(gesture.end(first, origin, 1)).toBeUndefined();
    const last = first === 1 ? 2 : 1;
    const next = { x: first === 1 ? 51 : 11, y: 11 };
    expect(gesture.move(last, next)).toEqual({ dx: 1, dy: 1 });
    expect(gesture.end(last, next, 1)).toBeUndefined();
    expect(gesture.active).toBe(false);
  });

  it('ignores stray releases, cancelled pointers and a second finger arriving from outside the board', () => {
    const gesture = new BoardGesture();
    gesture.start(1, origin, 1, true);
    gesture.cancel(1);
    expect(gesture.end(1, origin, 1)).toBeUndefined();
    gesture.start(2, origin, 1, false);
    expect(gesture.end(2, origin, 1)).toBeUndefined();
    gesture.start(1, origin, 2, true);
    gesture.cancel(2);
    expect(gesture.end(2, origin, 1)).toBeUndefined();
    expect(gesture.end(1, origin, 2)).toBe(2);
  });
});
