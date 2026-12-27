import { GW, GH } from '../../../packages/view/src/crossing/glyphs';
import { World } from '../../../packages/view/src/crossing/projection';
import { printRelief } from '../characters/relief';
import { artifact, jewels } from './relics';
import { model, branchAt, sweep } from './models';
import { place } from './render';
const { round, cos, sin, min, max, PI } = Math;
const rig = new World(2, 2);
const [x0, y0] = rig.screen([0, 0, 0]);

// Both the calibration scale and the mount live on the weapon sheet.
function dial(d) {
  const cells = [];
  function polar(theta, r) {
    const [a, b] = rig.screen([r * cos(theta), r * sin(theta), 0]);
    return [round((a - x0) * d), round((b - y0) * d)];
  }
  for (let i = 0; i < 256; i++) {
    const t = (2 * PI * i) / 256,
      major = i % 16 === 0;
    for (const r of [0.57, 0.84]) {
      const [x, y] = polar(t, r);
      cells.push({ x, y, ch: i % 2 ? '·' : '─', fg: r < 0.7 ? 0x344d63 : 0x334d5c });
    }
    if (i % 4 === 0) {
      const [x, y] = polar(t, major ? 0.903 : 0.877);
      cells.push({ x, y, ch: major ? '+' : '·', fg: major ? 0x809db0 : 0x536d7d });
    }
  }
  return cells;
}
const guides = new Map();

export function display(canvas, kind, n, style, d, angle, time, idle = false, icon = false) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return;
  const multi = icon ? 3 : 2;
  if (canvas.width !== width * multi || canvas.height !== height * multi) {
    canvas.width = width * multi;
    canvas.height = height * multi;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(multi, 0, 0, multi, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const age = time % 2.5;
  const kick = idle ? 0 : max(0, 1 - age / (kind === 'gun' ? 0.21 : 0.44)) ** 2;
  const yaw = angle + (idle && !icon ? sweep(kind, time) : 0);
  const m = jewels.includes(kind)
    ? artifact(kind, time, d)
    : model(kind, branchAt(kind, n), style, yaw, kick, time, d);
  // The Warhead nose sits highest when the rack swings north.
  // Reserve room for that heading in every pose, including idle.
  const rack = kind === 'missile';
  const scale = min(width / (icon ? 96 : 99), height / (rack ? 130 : icon ? 104 : 114));
  const x = round(width * 0.5 - scale * 3 * cos(angle)),
    y = round(height * 0.5 + scale * (rack ? 32 : icon ? 22 : 21));
  if (!guides.has(d)) guides.set(d, dial(d));
  const cells = icon ? [] : [...guides.get(d)];
  const offset = 26 * d;
  for (let i = 0; i < cells.length; i++)
    cells[i] = { ...cells[i], x: cells[i].x + offset, y: cells[i].y + offset };
  place(cells, m, offset, offset, d);
  printRelief(
    ctx,
    { cells, density: d },
    x - (offset * GW * scale) / d,
    y - (offset * GH * scale) / d,
    scale,
  );
}
