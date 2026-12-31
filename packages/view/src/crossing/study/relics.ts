import type { Frame, Gun } from '@ascii-defense/engine';
import { mix } from '../glyphs';
import type { Site } from '../landscape';
import { ring, type World, type Point, type Paint } from '../projection';

// Only archived artwork has these optional labels and display positions.
export const keys = ['haste', 'power', 'range'] as const;
type Relic = typeof keys[number];
export type StudyGun = Gun & { relics?: Relic[] };
export type StudyFrame = Omit<Frame, 'guns'> & { guns: StudyGun[]; relics?: Record<Relic, number> };

const { sin, cos } = Math;
const iron: Paint = [0x264258, 0x1a354a, 0x0a1928, 0x789baa, 0x365779];
const ink = 0x071621;
const white = 0xecffff;
const gold = 0xffcb74;
const relicInk: Record<Relic, number> = { haste: 0x52ffe8, power: 0xffad4f, range: 0xdca0ff };

export function wire(w: World, a: Site, b: Site, key: Relic, t: number, inspect = false) {
  // Keep the contact outside both plinths. A small travelling pulse
  // indicates which way the bonus flows.
  const point = (p: number): Point => [
    a.x + (b.x - a.x) * p,
    a.y + (b.y - a.y) * p,
    a.z + (b.z - a.z) * p + 0.044,
  ];
  const colour = relicInk[key];
  const start = point(inspect ? 0.26 : 0.17),
    end = point(inspect ? 0.72 : 0.89);
  w.line([start[0], start[1], start[2] - 0.085], [end[0], end[1], end[2] - 0.085], 0x0b1926);
  w.line(start, end, colour);
  if (inspect) {
    w.token(start, 'o', colour, ink);
    w.token(end, '+', white, mix(ink, colour, 0.37));
  }
  w.token(point(0.3 + 0.4 * ((t * 0.00095 + a.id * 0.36) % 1)), 'o', white, mix(ink, colour, 0.35));
}

export function relic(w: World, { x, y, z, id }: Site, key: Relic, t: number) {
  const colour = relicInk[key],
    phase = t * 0.003 + id;
  w.prism(x, y, z, 0.286, 0.105, iron, 8, 0, 0.234);
  w.plate(x, y, z + 0.11, 0.224, ink, colour, 8);
  const h = z + 0.4 + 0.027 * sin(phase);
  const glow = mix(colour, white, 0.34 + 0.24 * sin(phase));
  if (key === 'haste') {
    for (const dy of [-0.06, 0.06]) w.line([x, y + dy, z + 0.11], [x, y + dy, h + 0.22], colour);
    for (const angle of [phase * 0.55, phase * 0.55 + Math.PI / 2]) {
      const dx = 0.31 * cos(angle),
        dy = 0.31 * sin(angle);
      w.line([x - dx, y - dy, h], [x + dx, y + dy, h], colour);
      w.token([x + dx, y + dy, h], '+', glow, ink);
    }
    w.token([x, y, h + 0.23], '^', white);
  } else if (key === 'power') {
    const bottom: Point = [x, y, z + 0.13],
      top: Point = [x, y, h + 0.33];
    const belt = ring(x, y, h, 0.205, 4, phase * 0.4);
    for (let k = 0; k < 4; k++) {
      const a = belt[k],
        b = belt[(k + 1) % 4];
      w.poly([a, b, bottom], 0xa74319);
      w.poly([a, b, top], k % 2 ? 0xf88b26 : 0xcb561f);
    }
    for (const a of belt) {
      w.line(a, top, glow);
      w.line(a, bottom, colour);
    }
    w.trace(belt, gold);
    w.token([x, y, h], '*', white);
  } else {
    w.line([x, y, z + 0.11], [x, y, h + 0.05], colour);
    const arc = ring(x, y, h, 0.29, 12);
    w.trace(arc, colour);
    w.trace(ring(x, y, h + 0.11, 0.195, 8), glow);
    w.token([x, y, h + 0.24], 'O', white, 0x633a99);
    w.token([x + 0.32 * cos(phase), y + 0.32 * sin(phase), h], '*', white);
  }
}
