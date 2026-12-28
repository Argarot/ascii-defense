import { TICK_HZ, type Frame } from '@ascii-defense/engine';

/** Up to one tick of visual latency. Purchases and HUD updates are immediate.
 * Stable enemy identities avoid interpolating between deaths and spawns. */
export class Motion {
  private at = 0;
  private previous = new Map<number, { x: number; y: number }>();
  private tick = -1;
  private progress = 0;

  accept(before: Frame, frame: Frame, now: number) {
    if (frame.tick === this.tick) return;
    this.tick = frame.tick;
    this.at = now;
    this.progress = 0;
    this.previous.clear();
    for (const e of before.enemies) this.previous.set(e.id, e);
  }

  sample(frame: Frame, now: number, speed: number): Frame {
    // Only scale new elapsed time. Rescaling a whole tick on a slowdown
    // would move already-drawn enemies backwards.
    const delta = Math.max(0, now - this.at);
    this.at += delta;
    this.progress = frame.phase === 'running'
      ? Math.min(1, this.progress + delta * TICK_HZ * speed / 1000)
      : 1;
    const t = this.progress;
    if (t === 1) return frame;
    return {
      ...frame,
      tick: Math.max(0, frame.tick - 1 + t),
      enemies: frame.enemies.map((e) => {
        const p = this.previous.get(e.id);
        if (!p) return e;
        return { ...e, x: p.x + (e.x - p.x) * t, y: p.y + (e.y - p.y) * t };
      }),
    };
  }
}
