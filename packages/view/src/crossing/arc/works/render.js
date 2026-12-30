import { TICK_HZ as HZ } from '@ascii-defense/engine';
import { GW, GH, mix } from '../../glyphs';
import { depth, rise } from '../../projection';
import { artifact, network, pins, jewels } from './relics';
import { printRelief } from '../characters/relief';
import { model, sweep } from './models';
import { volley, lerp } from './volley';
import { ray } from './rays';
import { jet } from './water';
import { field, frostAura } from './fields';
import { explosive } from './explosives';
import { stillImpact } from './impact';
const { floor, round, max, cos, sin, abs } = Math;
const palette = {
  gun: ray, cannon: ray, laser: ray, pump: jet, tesla: field, frost: field, mortar: explosive, missile: explosive,
};
const random = (n) => abs(sin(n * 85.69) * 3098.41) % 1;
export function brushes(world, d) {
  const under = [],
    front = [],
    back = [];
  const screen = (p) => world.screen(p).map((x) => x * d);
  const dot = (layer, x, y, ch, fg, bg, depth) => layer.push({ x: floor(x), y: floor(y), ch, fg, bg, depth });
  const put = (x, y, ch, fg, bg, z) => dot(back, x, y, ch, fg, bg, z);
  const dab = (layer) => (p, ch, fg, bg, span = 1) => {
    const [u, v] = screen(p);
    const z = depth(...p);
    if (span === 1) return dot(layer, u, v, ch, fg, bg, z);
    // Use the same subdivided glyph as the walkers' running lights.
    // Only key contacts keep their physical size on the finer sheets.
    const left = round(u - span / 2), top = round(v - span / 2);
    for (let b = 0; b < span; b++)
      for (let a = 0; a < span; a++)
        layer.push({ x: left + a, y: top + b, ch, fg, bg, depth: z, a, b, span });
  };
  const line = (a, b, fg, bg, ch) => {
    const [x, y] = screen(a),
      [u, v] = screen(b),
      i = u - x,
      j = v - y;
    const steps = max(1, Math.ceil(max(abs(i), abs(j))));
    const letter = ch ?? (abs(i) > 2 * abs(j) ? '─' : abs(j) > 2 * abs(i) ? '│' : i * j < 0 ? '/' : '\\');
    const start = depth(...a);
    const span = depth(...b) - start;
    for (let k = 0; k <= steps; k++)
      put(x + (i * k) / steps, y + (j * k) / steps, letter, fg, bg, start + (span * k) / steps);
  };
  return {
    d,
    depth,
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

function shadow(fx, s, gun) {
  const { d } = fx;
  // Keep a contact shadow against the grass. Small chevrons indicate the
  // fixed world heading even when looking straight down a bore.
  for (let j = -3 * d; j <= 3 * d; j++)
    for (let i = -6 * d; i <= 6 * d; i++) {
      const r = (i / (4.6 * d)) ** 2 + (j / (2.45 * d)) ** 2;
      if (d > 4 && r > 0.8 && (i + j) % 2) continue;
      if (r < 1)
        fx.ground.push({
          x: s[0] + i + round(d * 0.5),
          y: s[1] + j + round(d * 0.5),
          ch: r > 0.76 ? '·' : d > 4 && j > 0 ? '╱' : '/',
          fg: d > 4 && r > 0.6 ? 0x19242e : 0x101e28,
          bg: r < 0.72 ? d > 4 && r < 0.54 ? 0x0d1725 : 0x152531 : undefined,
        });
    }
  if (gun.facing !== undefined) {
    const { angle } = gun;
    // The heading follows the same projection as the barrel. Fixed
    // coefficients made the markers drift away from the firing axis.
    const [u, v] = fx.screen([0, 0, 0]);
    for (const sign of [-1, 1])
      for (let k = 0; k <= 3 * d; k++) {
        const a = 0.59 - (k * 0.036) / d,
          b = (sign * k * 0.047) / d;
        const x = cos(angle) * a - sin(angle) * b,
          y = sin(angle) * a + cos(angle) * b;
        const [i, j] = fx.screen([x, y, 0]);
        fx.ground.push({
          x: s[0] + floor(i - u),
          y: s[1] + floor(j - v),
          ch: d > 4 ? k ? '─' : '◆' : '·',
          fg: 0xffecb1,
          bg: 0xb28c4e,
        });
      }
  }
}

export function effects(fx, land, reel, style, tick, still = false) {
  for (const e of reel.events) {
    const age = (tick - e.tick) / HZ;
    if (age < 0 || age > e.flight + 0.65) continue;
    if (still) stillImpact(fx, e, age - e.flight);
    else palette[e.kind](fx, volley(e, land, style, tick));
  }
}

export function place(out, m, x, y, d, base = 0, packed = false) {
  const u = round(x),
    v = round(y - (m.height * rise * d) / GH);
  const origin = base + depth(0, 0, m.height);
  if (packed && m.stencil) out.push({ x: u, y: v, depth: origin, stencil: m.stencil });
  else m.stencil?.place(out, u, v, origin);
  for (const c of m.sparks ?? m.cells) {
    const { ch, fg, bg } = c;
    out.push({
      x: c.x + u, y: c.y + v, ch, fg, bg,
      depth: origin + (c.depth ?? 0), solid: bg !== undefined,
    });
  }
}

export function renderField(view, land, state) {
  const { frame, reel, style, turn, live, density: d } = state;
  const { left, top, scale, ctx } = view;
  const outside = (x, y) =>
    (x / d + 16) * GW * scale + left < 0 ||
    (x / d - 16) * GW * scale + left > view.width ||
    (y / d + 12) * GH * scale + top < 0 ||
    (y / d - 18) * GH * scale + top > view.height;
  const tick = frame.tick,
    time = state.seconds ?? tick / HZ;
  const fx = brushes(state.world, d);
  const weapons = [];
  const focus = state.focus;
  network(fx, land, frame, focus, time);
  for (const k of jewels) {
    const site = land.sites[frame.relics[k]];
    if (!site) continue;
    const [x, y] = fx.screen([site.x, site.y, site.z]);
    if (outside(x, y)) continue;
    shadow(fx, [round(x), round(y)], {});
    const image = artifact(k, time, d);
    weapons.push({ x, y, image, order: depth(site.x, site.y, site.z) });
  }
  for (const gun of frame.guns) {
    const s = land.sites[gun.cell];
    if (gun.kind === 'frost') frostAura(fx, [s.x, s.y, s.z], gun.range, time, gun.branch);
    const [x, y] = fx.screen([s.x, s.y, s.z]);
    if (outside(x, y)) continue;
    const { angle, kick, charge = gun.charged ? 1 : 0 } = live
      ? state.aim(gun, tick, turn)
      : { angle: gun.facing === undefined ? sweep(gun.kind, time) : gun.angle, kick: 0 };
    pins(fx, s, gun, focus);
    shadow(fx, [round(x), round(y)], gun);
    const image = model(gun.kind, gun.branch, style, angle, kick, time, d, charge);
    weapons.push({ x, y, image, order: depth(s.x, s.y, s.z) });
  }
  if (live) effects(fx, land, reel, style, tick, state.still);
  const cells = fx.ground;
  if (state.shadows) for (const c of state.shadows) cells.push(c);
  for (const p of weapons.sort((a, b) => a.order - b.order)) place(cells, p.image, p.x, p.y, d, p.order, true);
  for (const c of fx.back) cells.push(c);
  printRelief(ctx, { cells, density: d, landmark: state.landmark }, left, top, scale);
  state.front = fx.front;
}
export function sparks(view, state) {
  if (state.front?.length)
    printRelief(view.ctx, { cells: state.front, density: state.density }, view.left, view.top, view.scale);
}
