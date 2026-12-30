import { impact } from './impact';

const { abs, sin, cos, floor, ceil, max, min, hypot } = Math;
const white = 0xfffbe0,
  straw = 0xffd56a,
  amber = 0xff902c,
  rust = 0xb65024;
const hot = 0xf0ffdb,
  mint = 0x80ffaf,
  emerald = 0x23ed95,
  jade = 0x10ab83,
  cool = 0x287c75;
const shield = 0x85dfff;
const clamp = (t) => max(0, min(t, 1));
const offset = ([x, y, z], [u, v], a, b, h) => [x + u * a - v * b, y + v * a + u * b, z + h];

// Most of the impact sits behind the victim. A single sharp chip and
// the tips of a few sparks can cross its silhouette as they fly clear.
function strike(fx, hit, t, axis, seed, beam, primary) {
  impact(fx, hit, t, seed);
  if (t < 0 || t > 0.27) return;
  const { to, hit: result } = hit;
  const blocked = result === 'shield' || result === 'break';
  const tint = blocked ? shield : beam ? mint : straw;
  const count = primary && result === 'hit' ? 5 : 3;
  if (t < 0.068)
    fx.mark(offset(to, axis, -0.035, 0, 0.14), '✧', white, blocked ? 0x348dc2 : beam ? jade : amber, fx.d / 2);
  if (fx.d === 6 && t < 0.115 && (primary || result === 'break')) {
    const p = offset(to, axis, -0.035, 0, 0.14);
    const span = 0.098 * (1 - t / 0.115);
    for (const side of [-1, 1]) {
      const tip = offset(p, axis, span * side, span * 0.58, span * 1.52);
      fx.line(p, tip, white, blocked ? 0x2b9bdb : beam ? jade : amber);
      fx.point(tip, '+', tint);
    }
  }
  for (let k = 0; k < count; k++) {
    const n = seed + 9 * k;
    const life = t / (0.132 + fx.random(n) * 0.136);
    if (life >= 1) continue;
    const a = fx.random(n + 1) * 6.283;
    const v = 0.19 + 0.24 * fx.random(n + 2);
    const p = offset(
      to,
      axis,
      life * (v * cos(a) + (beam ? 0.12 : -0.12)),
      life * v * sin(a),
      0.12 + (0.35 + 0.52 * fx.random(n + 3)) * life - 0.53 * life * life,
    );
    const colour = life < 0.2 ? white : life < 0.66 ? tint : beam ? jade : rust;
    if (fx.d === 6 && primary && life > 0.18 && life < 0.59) {
      // Short cooling tails on the ejected metal. Keep them behind
      // the struck body, only the tips may pass over the silhouette.
      const line = fx.lerp(offset(to, axis, 0, 0, 0.14), p, max(0, 1 - 0.112 / life));
      fx.line(line, p, tint);
      if (blocked && k % 2 === 0) fx.point(p, '◇', white, shield);
    }
    const ch = life > 0.66 ? '·' : k % 2 ? '/' : '\\';
    if (life > 0.32 && k % 2 === 0) fx.mark(p, ch, colour);
    else fx.point(p, ch, colour, life < 0.32 ? tint : undefined);
  }
}

// Pierce splits at the primary contact. Each fragment follows its own
// recorded neighbour, even if it lies behind or beside the first one.
// Its cooling streak outlasts the short hop at double speed.
function fragment(fx, from, to, t, axis) {
  const x = to[0] - from[0], y = to[1] - from[1];
  const length = hypot(x, y);
  if (length < 0.001) return axis;
  const aim = [x / length, y / length];
  if (t >= 0 && t < 0.14) {
    const head = clamp(t / 0.04);
    const tail = clamp((t - 0.044) / 0.096);
    const tip = fx.lerp(from, to, head);
    const bright = t < 0.077;
    fx.line(fx.lerp(from, to, tail), tip, bright ? white : straw, bright ? amber : undefined);
    if (head < 1) fx.mark(tip, '•', white, straw, fx.d / 2);
  }
  return aim;
}

function round(fx, event) {
  const { age, from, end, axis, branch, id, hits } = event;
  if (age > 0.48) return;
  const distance = hypot(end[0] - from[0], end[1] - from[1], end[2] - from[2]);
  const travel = 0.082 + 0.038 * clamp(distance / 3);
  const t = age / travel;
  if (age < 0.069) {
    const r = 1 - age / 0.069;
    const tip = offset(from, axis, 0.264 * r, 0, 0);
    for (const k of [-1, 1])
      fx.line(from, offset(from, axis, 0.145 * r, k * 0.12 * r, 0.072 * r), straw, r > 0.54 ? amber : undefined);
    fx.line(from, tip, white, straw);
    fx.point(from, '*', white, amber);
  }
  if (fx.d === 6 && age < 0.21) {
    // Spent brass kicks out on the feed side and falls by the breech.
    const u = age / 0.21;
    const breech = branch === 'pierce' ? 0.661 : branch === 'shatter' ? 0.441 : 0.472;
    const p = offset(from, axis, -breech - u * 0.14, 0.077 + 0.291 * u, u * (0.42 - 0.83 * u));
    fx.point(p, u < 0.3 ? '/' : u < 0.6 ? '=' : '\\', straw, rust);
  }
  if (t < 1) {
    // A short physical round. The hot brass base and white tip travel
    // together, leaving clear air behind them even at a long range.
    const span = min(0.42, (branch === 'pierce' ? 0.3 : 0.23) / max(0.1, distance));
    const head = fx.lerp(from, end, t);
    const heel = fx.lerp(from, end, max(0, t - span));
    const neck = fx.lerp(heel, head, 0.54);
    const wake = fx.lerp(from, end, max(0, t - 2 * span));
    fx.line(wake, heel, branch === 'shatter' ? shield : amber);
    if (fx.d === 6) {
      for (const side of [-1, 1]) {
        const h = side * 0.027;
        const jacket = offset(neck, axis, 0, 0, h);
        fx.line(offset(heel, axis, 0, 0, h), jacket, amber, rust);
        fx.line(jacket, head, straw, amber);
      }
      fx.point(heel, '✧', white, amber);
    }
    fx.line(heel, neck, straw, amber);
    fx.line(neck, head, white, straw);
    fx.point(head, '◆', white, straw, fx.d / 2);
    if (branch === 'shatter') fx.point(heel, '*', shield, 0x458cba);
  }
  for (let k = 0; k < hits.length; k++) {
    const elapsed = age - travel;
    const direction = k ? fragment(fx, end, hits[k].to, elapsed, axis) : axis;
    strike(fx, hits[k], elapsed - (k ? 0.04 : 0), direction, id * 31 + k, false, k === 0);
  }
}

// Recoil vents throw powder out sideways. One bright slug crosses the
// gap and throws a narrow spray of hot chips beyond its actual contact.
// Keep the charged shot a single, heavier impact without a blast ring.
function cannon(fx, event) {
  const { age, axis, id, from, end, hits, charged } = event;
  const { line, point, lerp, random } = fx;
  const travel = 0.071 + 0.055 * clamp(hypot(end[0] - from[0], end[1] - from[1]) / 4);
  const t = age / travel;
  const force = charged ? 1 : 0.63;
  if (age < 0.133) {
    const flash = (1 - age / 0.133) * force;
    for (const sign of [-1, 1]) {
      const spark = offset(from, axis, 0.32 * flash, sign * 0.29 * flash, 0.067);
      line(from, spark, straw, amber);
      line(from, offset(from, axis, 0.59 * flash, 0, sign * 0.083 * flash), white, straw);
    }
    point(from, '*', white, white);
  }
  for (let i = 0; i < 14; i++) {
    const seed = id * 17 + i;
    const u = age / (0.22 + random(seed) * 0.19);
    if (u >= 1) continue;
    const p = offset(from, axis, u * (random(seed + 21) - 0.26) * 0.78,
      (i % 2 ? 1 : -1) * (0.06 + 0.38 * u * force), 0.47 * u * random(seed + 40));
    point(p, u < 0.25 ? '+' : u < 0.61 ? '~' : ',', u < 0.25 ? white : 0xcac7b4, u < 0.42 ? 0x847465 : undefined);
  }
  if (t < 1) {
    const head = lerp(from, end, t);
    const heel = lerp(from, end, max(0, t - 0.25 * force));
    const tail = lerp(from, end, max(0, t - 0.54 * force));
    line(tail, heel, amber, rust);
    if (fx.d === 6) {
      const tip = lerp(heel, head, 0.84);
      const w = 0.044 * force;
      // A banded iron jacket beneath the tracer, with a bright
      // collar behind the heavier charged penetrator.
      for (const s of [-1, 1]) {
        line(offset(heel, axis, 0, 0, s * w), offset(tip, axis, 0, 0, s * w), straw, rust);
        if (charged) {
          const chip = offset(heel, axis, 0, s * 0.078, s * w);
          line(chip, offset(heel, axis, -t * 0.127, s * (0.068 + t * 0.155), s * w), amber);
          point(chip, '•', white, rust);
        }
      }
    }
    for (const sign of [-1, 1]) {
      const outer = offset(head, axis, 0, 0, sign * 0.084 * force);
      line(heel, outer, straw, amber);
    }
    line(heel, head, white, charged ? white : straw);
    point(head, '\u25c6', white, straw);
  }
  const elapsed = age - travel;
  strike(fx, hits[0], elapsed, axis, id * 31, false, true);
  if (elapsed < 0 || elapsed > 0.33) return;
  const blocked = hits[0].hit === 'shield' || hits[0].hit === 'break';
  for (let i = 0; i < (charged ? 11 : 5); i++) {
    const seed = id * 57 + i;
    const u = elapsed / (0.186 + random(seed) * 0.144);
    if (u > 1) continue;
    const chip = (f) => offset(end, axis, f * force * (0.19 + 0.65 * random(seed + 13)),
      f * (random(seed + 30) - 0.5) * 0.81, 0.13 + 0.36 * sin(f * 3.14) * random(seed + 55));
    const tint = blocked ? shield : u < 0.33 ? straw : amber;
    line(chip(max(0, u - 0.22)), chip(u), u < 0.54 ? white : tint, u < 0.46 ? tint : undefined);
  }
}

// Lay a continuous pale core down the long screen axis. A narrow green
// sheath thickens at the travelling pressure front and cools from the
// emitter outwards. Small open strokes soften the outer silhouette.
function lance(fx, event, front) {
  const { age, branch, from, end } = event;
  const [x, y] = fx.screen(from);
  const [u, v] = fx.screen(end);
  const dx = u - x,
    dy = v - y;
  const horizontal = abs(dx) > abs(dy);
  const length = max(1, ceil(max(abs(dx), abs(dy))));
  const glyph = abs(dx) > 2 * abs(dy) ? '━' : abs(dy) > 2 * abs(dx) ? '┃' : dx * dy > 0 ? '╲' : '╱';
  const focus = branch === 'focus';
  const extent = (1 + 0.5 * fx.d) * (focus ? 0.51 : 0.68);
  const start = fx.depth(...from);
  const span = fx.depth(...end) - start;
  for (let i = 0; i <= length * front; i++) {
    const t = i / length;
    const z = start + t * span;
    const a = x + t * dx,
      b = y + t * dy;
    const time = age - 0.052 * t;
    const release = clamp((time - 0.152) / 0.165);
    const hump = clamp(1 - abs(t - 4.8 * age) * 7);
    const glow = (1 - release) * (0.93 + 0.46 * hump + 0.2 * clamp(1 - t * 6));
    if (time > 0.32) {
      if (time < 0.427 && fx.random(i + 13) < (0.427 - time) * 8)
        fx.put(a, b, glyph, time < 0.363 ? emerald : cool, undefined, z);
      continue;
    }
    const radius = extent * glow;
    const row = horizontal ? b : a;
    const j = floor(row);
    const left = min(j, floor(row - radius + 0.5));
    const right = max(j, floor(row + radius - 0.5));
    for (let k = left; k <= right; k++) {
      const dist = abs(k + 0.5 - row);
      const core = dist < 0.44 * radius || k === j;
      const paper = core ? (hump > 0.54 ? hot : release < 0.54 ? mint : emerald)
        : dist < radius * 0.8 ? emerald : jade;
      fx.put(
        horizontal ? a : k,
        horizontal ? k : b,
        glyph,
        release > 0.88 ? emerald : core ? hot : mint,
        release > 0.88 ? undefined : paper,
        z,
      );
    }
    if (release < 0.6 && i % 4 === 0) {
      const r = i % 8 ? left - 1 : right + 1;
      fx.put(horizontal ? a : r, horizontal ? r : b, glyph, hump > 0.5 ? mint : emerald, undefined, z);
    }
    if (fx.d === 6 && release < 0.4) {
      // A strand winds along the emitter axis and collapses into the
      // moving front. Leave clear gaps in the green corona between turns.
      const wave = sin(t * (focus ? 44 : 28) - age * 26);
      const bright = abs(wave) > 0.74;
      if (bright) {
        const r = row + wave * (radius + (focus ? 1.5 : 2.38));
        fx.put(horizontal ? a : r, horizontal ? r : b, glyph, mint, hump > 0.12 ? jade : undefined, z);
      }
    }
  }
}

function beam(fx, event) {
  const { age, from, end, axis, id, branch, hits } = event;
  if (age > 0.5) return;
  const front = clamp(age / 0.052);
  if (branch === 'sweep' && age < 0.25) {
    // The wings open just past the outer lenses, then run parallel to
    // the central beam, tracing the two edges of Sweep's wider strip.
    for (const side of [-1, 1]) {
      const start = offset(from, axis, -0.07, side * (0.437 + 0.071) * 0.735, 0);
      const wing = (t) => offset(fx.lerp(from, end, t), axis, 0, side, 0);
      const edge = wing(0.12);
      const tint = age < 0.14 ? mint : jade;
      fx.line(start, fx.lerp(start, edge, min(1, front / 0.12)), tint);
      for (let n = 0; n < 4; n++) {
        const part = (n * 0.25 + age * 1.3) % 1;
        if (part < front && part >= 0.12)
          fx.line(wing(part), wing(min(front, part + 0.122)), tint);
      }
    }
  }
  lance(fx, event, front);
  if (age < 0.225) {
    const span = (1 - age / 0.225) * 0.34;
    for (const side of [-1, 1]) {
      fx.line(from, offset(from, axis, 0, side * span, 0), mint);
      fx.line(from, offset(from, axis, 0, 0, side * span), emerald);
    }
    fx.point(from, '✧', hot, mint);
  }
  // Ionised fragments slide off the pulse, then separate and cool.
  for (let i = 0; i < 9; i++) {
    const n = id * 17 + i;
    const start = fx.random(n) * 0.8;
    const t = (age - start * 0.05 - fx.random(n + 25) * 0.19) / 0.23;
    if (t < 0 || t >= 1) continue;
    const p = fx.lerp(from, end, start + 0.19 * t);
    const pos = offset(p, axis, 0, (i % 2 ? 1 : -1) * (0.093 + 0.25 * t), 0.19 * t);
    fx.point(pos, t < 0.42 ? '✧' : '·', t < 0.3 ? hot : t < 0.61 ? emerald : cool);
  }
  const distance = max(0.1, hypot(end[0] - from[0], end[1] - from[1]));
  for (let i = 0; i < hits.length; i++) {
    const hit = hits[i];
    const primary = i === (event.primary ?? 0);
    const pos = clamp(((hit.to[0] - from[0]) * axis[0] + (hit.to[1] - from[1]) * axis[1]) / distance);
    const contact = age - pos * 0.052;
    if (contact >= 0 && contact < 0.165) {
      // A bright notch on the raised beam vents towards each actual
      // contact. Focus pinches two strands onto its one amplified hit.
      const p = fx.lerp(from, end, pos);
      const top = offset(hit.to, axis, 0, 0, 0.14);
      const focus = primary && branch === 'focus';
      const u = contact / 0.165;
      const source = fx.lerp(p, top, u * u);
      const span = (focus ? 0.25 : 0.136) * (1 - u);
      for (const side of [-1, 1]) {
        const lip = offset(p, axis, 0, span * side, 0.06 * side * (1 - u));
        fx.line(p, lip, u < 0.42 ? hot : mint);
        if (focus) fx.line(lip, top, mint, u < 0.56 ? jade : undefined);
      }
      fx.line(source, top, u < 0.5 ? hot : mint, u < 0.48 ? emerald : undefined);
      fx.point(p, focus ? '◆' : '✧', hot, u < 0.63 ? jade : undefined, fx.d / 2);
    }
    strike(fx, hit, contact, axis, id * 37 + i, true, primary);
  }
}

export function ray(fx, event) {
  if (event.age < 0) return;
  if (event.kind === 'gun') round(fx, event);
  if (event.kind === 'cannon') cannon(fx, event);
  if (event.kind === 'laser') beam(fx, event);
}
