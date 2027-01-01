// All event endpoints are sampled by the live simulation. Visual travel and
// debris add no displacement to a target and cannot trigger another hit.
import { atlas } from '../../../packages/view/src/crossing/glyphs.ts';
import { impact } from '../../../packages/view/src/crossing/arc/works/impact.js';
import { foes } from '../enemies.mjs';

const { sin, cos, round, max, min, PI, hypot } = Math;
const wreckColours = new Set(foes.map(e => e.color));
const flash = 0xfff9d5, dark = 0x142438;
// Simulation events can use symbols outside the four-by-five battlefield face.
const symbol = e => atlas[e.glyph.charCodeAt(0)] ? e.glyph : e.glyph === '$' ? 'O' : '*';
const radius = (p, a, r, height) => [p[0] + cos(a) * r, p[1] + sin(a) * r, p[2] + height];

function flight(fx, e, from, to, age, ink) {
  const range = hypot(to[0] - from[0], to[1] - from[1]);
  const arc = e.type === 'arc';
  // A returning wheel launches five ticks after the first shot. Give the
  // second hop time to reach the next raider before the return begins.
  const hop = arc && e.glyph === 'o' && e.color === '#71e3ec';
  const elapsed = hop ? age - 2 : age;
  if (elapsed < 0) return;
  const t = elapsed / (hop ? 2.5 : arc ? 4 : 2.4);
  const lift = arc ? min(1.25, .22 + range * .22) : 0;
  if (t < 1) {
    const point = f => {
      const p = fx.lerp(from, to, f);
      p[2] += 4 * f * (1 - f) * lift;
      return p;
    };
    const head = point(t);
    const neck = point(max(0, t - .12));
    fx.line(point(max(0, t - .26)), neck, ink);
    fx.line(neck, head, flash, ink);
    fx.mark(head, symbol(e), flash, ink, fx.d);
    if (arc) fx.under([head[0], head[1], .025], '·', dark, dark, fx.d / 2);
    if (t < .4) fx.point(from, '*', flash, ink, fx.d);
  } else if (t < 1.8) {
    fx.mark(to, t < 1.45 ? '*' : '+', flash, t < 1.45 ? ink : undefined, fx.d / 2);
  }
}

function ripple(fx, e, to, t, ink) {
  // Vertical mouths for transfers, horizontal waves for ground impacts.
  const portal = e.glyph === '@';
  const size = portal ? .28 : (e.glyph === '*' ? 1.4 : .66) * Math.sqrt(t);
  const n = round((portal ? 12 : 18) * fx.d / 2);
  for (let i = 0; i < n; i++) {
    if (t > .6 && i % 2) continue;
    const a = i * PI * 2 / n;
    const p = portal
      ? [to[0] + size * cos(a), to[1], .46 + .46 * sin(a)]
      : radius(to, a, size, -.1);
    fx.point(p, t > .68 ? '·' : i % 3 ? '-' : '+', ink, portal && t < .5 ? dark : undefined);
  }
}

function burst(fx, e, to, age, ink) {
  const seed = e.tick + e.x + e.y * 23;
  if (e.glyph === '*' && wreckColours.has(e.color)) {
    // The same buckling chassis and falling plates as the live Crossing.
    impact(fx, { to, hit: 'kill' }, (age - 2) / 20, seed);
    return;
  }
  const t = age / 7;
  if (t >= 1) return;
  for (let i = 0; i < 7; ++i) {
    const a = i * PI * 2 / 7 + fx.random(seed);
    const spread = .23 + fx.random(seed + i) * .57;
    const p = radius(to, a, spread * t, (1 - t) * t * (1 + spread) - .12 * t);
    fx.point(p, t > .67 ? '·' : i % 2 ? '/' : '\\', ink, t < .4 ? flash : undefined);
  }
  if (t < .44) fx.mark(to, symbol(e), flash, ink, fx.d);
}

function cable(fx, e, from, to, t, ink) {
  if (e.type === 'beam') {
    fx.line(from, to, t < .35 ? flash : ink, t < .35 ? ink : undefined);
    return;
  }
  const span = hypot(to[0] - from[0], to[1] - from[1]);
  if (span < .05) {
    fx.point(to, symbol(e), ink, dark, fx.d);
    return;
  }
  // Relays send a bright impulse down the cable. The gaps and colour
  // separate the link from a solid cutting beam crossing the same road.
  const count = Math.ceil(span * 4);
  for (let i = 0; i <= count; i++) fx.point(fx.lerp(from, to, i / count), '·', ink, undefined, fx.d / 2);
  const head = fx.lerp(from, to, min(1, t * 1.6));
  fx.mark(head, symbol(e), flash, ink, fx.d);
}

export function paintEvents(fx, events, now, reduced, endpoint) {
  for (const e of events) {
    const age = max(0, now - e.tick - 1);
    const limit = reduced ? 3 : e.type === 'beam' ? 5 : e.type === 'trail' ? 10 : 9;
    if (age >= limit) continue;
    const colour = Number.parseInt(e.color.slice(1), 16);
    const to = endpoint(null, e.tx, e.ty);
    if (reduced) {
      fx.mark(to, symbol(e), flash, colour, fx.d / 2);
      continue;
    }
    const t = age / limit;
    // Bound the number of colour variants cached in the shared glyph atlas.
    const ink = fx.mix(colour, dark, round(6 * t * t) / 8);
    if (e.type === 'ring') ripple(fx, e, to, t, ink);
    else if (e.type === 'burst') burst(fx, e, to, age, ink);
    else {
      const from = endpoint(e, e.x, e.y);
      if (e.type === 'shot' || e.type === 'arc') flight(fx, e, from, to, age, ink);
      else cable(fx, e, from, to, t, ink);
    }
  }
}
