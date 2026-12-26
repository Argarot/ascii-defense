import { TICK_HZ, type Frame } from '@ascii-defense/engine';

/** Up to one tick of visual latency. Purchases and HUD updates are immediate.
 * Stable enemy identities avoid interpolating between deaths and spawns. */
export class Motion {
  private at = 0;
  private previous = new Map<number, { x: number; y: number }>();
  private tick = -1;

  accept(before: Frame, frame: Frame, now: number) {
    if (frame.tick === this.tick) return;
    this.tick = frame.tick;
    this.at = now;
    this.previous.clear();
    for (const e of before.enemies) this.previous.set(e.id, e);
  }

  sample(frame: Frame, now: number, speed: number): Frame {
    if (frame.phase !== 'running') return frame;
    const t = Math.min(1, Math.max(0, ((now - this.at) * TICK_HZ * speed) / 1000));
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
