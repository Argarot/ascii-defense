// Each flight, ejection and cloud is sampled from shot age. Pausing,
// seeking and changing glyph density all preserve particle trajectories.
const { min, max, floor, sin, cos, hypot, abs } = Math;
const clamp = (n) => min(1, max(0, n));
const soot = [0x293140, 0x495364, 0x7c8994, 0xaab5b4, 0xdce0d5];
const dust = [0x3d3035, 0x674b40, 0x9b7458, 0xc19d6e, 0xe9d2a3];
const powder = [0x743526, 0xc35f23, 0xff9932, 0xffd974, 0xfff7d5];
const jet = [0x702332, 0xc83430, 0xff633a, 0xffb34a, 0xfff8d4];

// Project one rolling billow. A lit shoulder and a dark return face
// break into sparse strokes as the smoke rises. Radius is in Fit glyphs.
function puff(fx, pos, radius, height, seed, heat, fade, fire, smoke) {
  const { d, screen, put } = fx;
  const [u, v] = screen(pos);
  const w = radius * d,
    h = height * d;
  if (w < 0.35 || h < 0.35 || fade >= 1) return;
  for (let j = floor(v - h); j <= v + h; j++) {
    const y = (j + 0.5 - v) / h;
    const roll = 0.12 * sin(6 * y + seed);
    for (let i = floor(u - w); i <= u + w; i++) {
      const x = (i + 0.5 - u) / w;
      const r = x * x + y * y + roll * x + 0.08 * sin(7 * x + seed);
      if (r > 1) continue;
      const grain = fx.random((i - floor(u)) * 37 + (j - floor(v)) * 839 + seed * 53);
      if (grain < fade * fade) continue;
      const flame = heat > 0 && r < heat + y * 0.23 + (grain - 0.5) * 0.21;
      const palette = flame ? fire : smoke;
      const tone = flame ? 0.96 - 0.79 * r + y * 0.12 : 0.52 - 0.34 * y - 0.23 * x - 0.23 * r;
      const level = min(3, max(0, floor(4 * tone + grain - 0.38)));
      const rim = r > 0.72;
      const ch = rim
        ? abs(x) > 0.42
          ? x * y < 0
            ? '\\'
            : '/'
          : y < 0
            ? '^'
            : '_'
        : flame
          ? grain > 0.72
            ? '*'
            : grain > 0.32
              ? '+'
              : '.'
          : grain > 0.72
            ? '~'
            : grain > 0.34
              ? ','
              : '.';
      put(
        i,
        j,
        ch,
        palette[level + 1],
        fade > grain * 0.63 + 0.26 || (rim && grain < 0.38) ? undefined : palette[level],
      );
    }
  }
}

function launch(fx, e, rocket) {
  const t = e.age / 0.29;
  if (t >= 1) return;
  const [x, y, z] = e.from,
    [a, b] = e.axis;
  const fire = rocket ? jet : powder;
  const smoke = rocket ? soot : dust;
  for (const side of [-1, 1]) {
    const along = rocket ? -0.22 * t : 0.19 * t;
    const out = (0.055 + 0.21 * t) * side;
    const centre = [x + along * a - b * out, y + along * b + a * out, z + 0.13 * t + (rocket ? -0.09 : 0.22)];
    puff(fx, centre, 0.64 + 1.15 * t, 0.53 + 0.66 * t, e.id + side, 1 - t * 3.6, t, fire, smoke);
  }
}

// Keep the launch bearing at the mouth of the rack. The nose turns
// towards the current interception point as the motor takes over.
function track(e, t, rocket) {
  const [x, y, z] = e.from,
    [u, v, w] = e.end;
  const k = t * (1 - t);
  const f = rocket ? t - 0.64 * k : t;
  const boost = rocket ? 0.98 * k : 0;
  return [
    x + (u - x) * f + boost * e.axis[0],
    y + (v - y) * f + boost * e.axis[1],
    z + (w - z) * t + k * (rocket ? 4.1 - 1.85 * t : 6.45),
  ];
}

function airborne(fx, e, t, rocket) {
  const { d, screen, point, put, random } = fx;
  const head = track(e, t, rocket);
  const [x, y] = screen(head);
  const [x0, y0] = screen(track(e, t - 0.025, rocket));
  const length = hypot(x - x0, y - y0) || 1;
  const a = (x - x0) / length,
    b = (y - y0) / length;
  const fire = rocket ? jet : powder;
  const pixel = (u, v, ...ink) => put(x + (a * u - b * v) * d, y + (b * u + a * v) * d, ...ink);
  // Dissipating exhaust. Small gaps reveal the action behind the trail.
  const n = rocket ? 16 : 6;
  for (let j = n; j > 0; j--) {
    const u = t - j * (rocket ? 0.023 : 0.018);
    if (u < 0) continue;
    const p = track(e, u, rocket);
    const grain = random(e.id + j * 27);
    p[2] += (grain - 0.4) * j * 0.011;
    if (rocket && j % 4 === 0)
      puff(fx, p, 0.52 + j * 0.035, 0.38 + j * 0.024, j, 0, 0.27 + j * 0.043, jet, soot);
    else point(p, j > n / 2 ? '.' : ',', rocket ? soot[3] : dust[3]);
  }
  if (rocket) {
    for (let i = 0; i < 2 * d; i++)
      pixel(-1.63 - i / d, 0, i > d ? '+' : '*', jet[4], i > d ? jet[1] : jet[3]);
    for (const side of [-1, 1]) {
      for (let i = 0; i <= d; i++)
        pixel(-0.9 - i / d, ((0.96 * i) / d) * side, side < 0 ? '/' : '\\', jet[2], jet[0]);
    }
    // Sample backwards through the rotation so a banking missile never
    // leaves gaps in its casing between two neighbouring glyphs.
    const axis = abs(a) > 0.78 ? '-' : abs(b) > 0.78 ? '|' : a * b < 0 ? '/' : '\\';
    for (let j = floor(y - 1.8 * d); j <= y + 1.8 * d; j++)
      for (let i = floor(x - 1.8 * d); i <= x + 1.8 * d; i++) {
        const along = (a * (i + 0.5 - x) + b * (j + 0.5 - y)) / d;
        const across = (a * (j + 0.5 - y) - b * (i + 0.5 - x)) / d;
        if (abs(across) > 0.59 || along < -1.45 || along > 1.67 - abs(across) * 1.61) continue;
        const nose = along > 0.49;
        put(i, j, axis, nose ? jet[3] : soot[4], nose ? jet[1] : across > 0.07 ? soot[1] : soot[3]);
      }
    pixel(1.6, 0, '*', jet[4]);
  } else {
    // A dark iron ball with a brass cap and a burning fuse.
    for (let j = -d; j <= d; j++)
      for (let i = -d; i <= d; i++) {
        const r = (i * i + j * j) / (d * d);
        if (r > 1) continue;
        const cap = a * i + b * j > 0.28 * d;
        put(
          x + i,
          y + j,
          r > 0.6 ? (i * j > 0 ? '\\' : '/') : cap ? 'O' : '.',
          cap ? fire[4] : soot[3],
          cap ? fire[2] : i + j < -0.33 * d ? soot[2] : soot[0],
        );
      }
    pixel(-1.13, 0, '*', fire[4], fire[1]);
  }
  fx.under([head[0], head[1], 0.025], '_', soot[0]);
}

function detonate(fx, e, dt, rocket) {
  const { random, point } = fx;
  const [x, y, z] = e.end;
  const fire = rocket ? jet : powder,
    smoke = rocket ? soot : dust;
  const t = clamp(dt / 0.65);
  const radius = e.radius;
  const seed = e.id * 13;
  const rise = rocket ? 1.39 : 0.86;
  // Loose debris starts low, leaves the hot core, and falls under gravity.
  // Its horizontal reach belongs to the actual hit area.
  for (let i = 0; i < 17; i++) {
    const angle = i * 2.4 + seed;
    const k = t / (0.38 + 0.5 * random(seed + i + 3));
    if (k >= 1) continue;
    const out = k * radius * (0.54 + 0.46 * random(seed + i));
    const height = 4 * k * (1 - k) * (0.09 + 0.81 * random(seed + i + 31)) * rise;
    const pos = [x + cos(angle) * out, y + sin(angle) * out, z + height];
    const c = k < 0.4 ? fire[4] : k < 0.65 ? fire[2] : smoke[1];
    point(pos, k > 0.62 ? ',' : i % 2 ? '/' : '\\', c);
    if (i % 3 === 0 && k < 0.43) {
      const tail = [x + cos(angle) * out * 0.57, y + sin(angle) * out * 0.57, z + height * 0.71];
      fx.line(tail, pos, k < 0.31 ? fire[3] : fire[1]);
    }
  }
  // Low secondary lobes are the mortar's broad pressure front. A
  // missile breaks upwards in a narrower, hotter column of exhaust.
  const swell = 1 - (1 - clamp(t * 4)) ** 3;
  const spread = min(1.35, radius) * (rocket ? 0.218 : 0.245) * swell;
  for (let i = 0; i < 4; i++) {
    const a = seed + i * 1.57 + random(seed + i * 9) * 0.31;
    const lift = t * (0.33 + random(seed + 9 * i) * 0.64) * rise;
    const r = (rocket ? 1.47 : 1.92) * (0.34 + 0.66 * swell) * (0.86 + 0.23 * random(seed + i * 12));
    puff(
      fx,
      [x + cos(a) * spread, y + sin(a) * spread, z + lift],
      r,
      r * (rocket ? 0.91 : 0.56),
      seed + i,
      0.99 - 2.6 * t,
      t * 1.32,
      fire,
      smoke,
    );
  }
  const w = (rocket ? 2.11 : 2.68) * (0.49 + 0.51 * swell);
  const h = (rocket ? 2.63 : 1.78) * (0.44 + 0.56 * swell);
  puff(fx, [x + 0.12 * t, y - 0.05 * t, z + 0.08 + rise * t], w, h, seed + 3, 1.2 - 2.14 * t, t, fire, smoke);
  if (t < 0.48) {
    puff(fx, [x, y, z + 0.08 + 0.32 * t], 1.09, 0.78, seed, 1.24 - t * 1.3, t * 2.08, fire, smoke);
  }
  if (dt > 0.18) return;
  for (const [i, hit] of e.hits.entries()) {
    const [u, v, w] = hit.to;
    const spark = hit.hit === 'shield' || hit.hit === 'break' ? 0xb2ebff : fire[4];
    fx.mark([u + sin(i) * dt, v + cos(i) * dt, w + 0.24 + dt], dt < 0.066 ? '*' : '+', spark);
  }
}

export function explosive(fx, event) {
  if (event.age < 0) return;
  const rocket = event.kind === 'missile';
  const dt = event.age - event.flight;
  if (dt < 0) {
    launch(fx, event, rocket);
    airborne(fx, event, event.age / event.flight, rocket);
  } else if (dt < 0.65) detonate(fx, event, dt, rocket);
}
