import { TICK_HZ as HZ } from '@ascii-defense/engine';
import { GW, GH, mix } from '../../../packages/view/src/crossing/glyphs';
import { depth } from '../../../packages/view/src/crossing/projection';
import { relicInk } from '../../../packages/view/src/crossing/machines';
import { printRelief } from '../characters/relief';
import { model } from './models';
import { pose, volley, lerp } from './replay';
import { ray } from './rays';
import { field } from './fields';
import { explosive } from './explosives';
const { floor, round, max, cos, sin, abs } = Math;
const palette = { gun: ray, laser: ray, tesla: field, frost: field, mortar: explosive, missile: explosive };
const random = (n) => abs(sin(n * 85.69) * 3098.41) % 1;
export function brushes(world, d) {
  const under = [],
    front = [],
    back = [];
  const screen = (p) => world.screen(p).map((x) => x * d);
  const dot = (layer, x, y, ch, fg, bg) => layer.push({ x: floor(x), y: floor(y), ch, fg, bg });
  const put = (x, y, ch, fg, bg) => dot(back, x, y, ch, fg, bg);
  const dab = (layer) => (p, ch, fg, bg) => dot(layer, ...screen(p), ch, fg, bg);
  const line = (a, b, fg, bg, ch) => {
    const [x, y] = screen(a),
      [u, v] = screen(b),
      i = u - x,
      j = v - y;
    const steps = max(1, Math.ceil(max(abs(i), abs(j))));
    const letter = ch ?? (abs(i) > 2 * abs(j) ? '─' : abs(j) > 2 * abs(i) ? '│' : i * j < 0 ? '/' : '\\');
    for (let k = 0; k <= steps; k++) put(x + (i * k) / steps, y + (j * k) / steps, letter, fg, bg);
  };
  return {
    d,
    point: dab(back),
    mark: dab(front),
    under: dab(under),
    put,
    line,
    mix,
    screen,
    random,
    lerp,
    front,
    back,
    ground: under,
  };
}

function connections(fx, site, frame, land, gun, t) {
  for (const key of gun.relics) {
    const a = land.sites[frame.relics[key]],
      colour = relicInk[key];
    const at = (f) => lerp([a.x, a.y, a.z + 0.05], [site.x, site.y, site.z + 0.05], f);
    const n = 16 * fx.d;
    for (let i = 0; i < n; i++) {
      const f = 0.24 + (i * 0.46) / n,
        p = at(f);
      fx.under(p, '·', colour, 0x183041);
    }
    fx.under(at(0.3 + 0.39 * ((t * 0.45 + a.id * 0.36) % 1)), 'o', 0xf2f6da, colour);
  }
}

function shadow(fx, s, gun) {
  const { d } = fx;
  // Keep a contact shadow against the grass. Small chevrons indicate the
  // fixed world heading even when looking straight down a bore.
  for (let j = -3 * d; j <= 3 * d; j++)
    for (let i = -6 * d; i <= 6 * d; i++) {
      const r = (i / (4.6 * d)) ** 2 + (j / (2.45 * d)) ** 2;
      if (r < 1)
        fx.ground.push({
          x: s[0] + i + round(d * 0.5),
          y: s[1] + j + round(d * 0.5),
          ch: r > 0.76 ? '·' : '/',
          fg: 0x101e28,
          bg: r < 0.72 ? 0x152531 : undefined,
        });
    }
  if (gun.facing !== undefined) {
    const { angle } = gun;
    for (const sign of [-1, 1])
      for (let k = 0; k <= 3 * d; k++) {
        const a = 0.59 - (k * 0.036) / d,
          b = (sign * k * 0.047) / d;
        const x = cos(angle) * a - sin(angle) * b,
          y = sin(angle) * a + cos(angle) * b;
        fx.ground.push({
          x: s[0] + floor((x * 10.3 - y * 4.17) * d),
          y: s[1] + floor((x * 2.7 + y * 6.66) * d),
          ch: '·',
          fg: 0xffecb1,
          bg: 0xb28c4e,
        });
      }
  }
}

export function effects(fx, land, reel, style, tick) {
  for (const e of reel.events) {
    const age = (tick - e.tick) / HZ;
    if (age < 0 || age > e.flight + 0.65) continue;
    palette[e.kind](fx, volley(e, land, style, tick));
  }
}

export function place(out, m, x, y, d) {
  const u = round(x),
    v = round(y - m.height * 5.26 * d);
  for (const c of m.cells) out.push({ ...c, x: c.x + u, y: c.y + v });
}

export function renderField(view, land, state) {
  const { frame, reel, style, turn, live, density: d } = state;
  const { left, top, scale, ctx } = view;
  const tick = frame.tick,
    time = tick / HZ;
  const fx = brushes(state.world, d);
  const weapons = [];
  for (const gun of frame.guns) {
    const s = land.sites[gun.cell];
    const [x, y] = fx.screen([s.x, s.y, s.z]);
    if (
      (x / d + 16) * GW * scale + left < 0 ||
      (x / d - 16) * GW * scale + left > view.width ||
      (y / d + 12) * GH * scale + top < 0 ||
      (y / d - 18) * GH * scale + top > view.height
    )
      continue;
    const { angle, kick } = live
      ? pose(reel, gun, tick, turn)
      : { angle: gun.facing === undefined ? 0 : gun.angle, kick: 0 };
    connections(fx, s, frame, land, gun, time);
    shadow(fx, [round(x), round(y)], gun);
    const image = model(gun.kind, gun.branch, style, angle, kick, time, d);
    weapons.push({ x, y, image, order: depth(s.x, s.y) });
  }
  if (live) effects(fx, land, reel, style, tick);
  const cells = fx.ground;
  for (const p of weapons.sort((a, b) => a.order - b.order)) place(cells, p.image, p.x, p.y, d);
  for (const c of fx.back) cells.push(c);
  printRelief(ctx, { cells, density: d }, left, top, scale);
  state.front = fx.front;
}
export function sparks(view, state) {
  if (state.front?.length)
    printRelief(view.ctx, { cells: state.front, density: state.density }, view.left, view.top, view.scale);
}
