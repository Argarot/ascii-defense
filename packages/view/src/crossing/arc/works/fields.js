import { impact } from './impact';

const { sin, cos, PI, min, hypot } = Math;
const offset = ([x, y, z], angle, r, h) => [x + cos(angle) * r, y + sin(angle) * r, z + h];
const ice = [0xdcffff, 0x8eeafb, 0x55bfcf, 0x4989a3];
const hoar = [0x5bb4d7, 0x4397b7, 0x37768b];

// Place drifting flakes in equal-area bands. Each has its own clock,
// including a short rest on the ground. The three lifetimes divide
// the fourteen-second reel so a scrub or a loop gives the same snow.
export function frostAura({ under, random, d }, centre, radius, time, branch) {
  const [x, y, z] = centre;
  const seed = x * 53 + y * 193;
  const count = Math.round(radius * radius * (branch === 'deep' ? 9 : 7));
  for (let i = 0; i < count; i++) {
    const repeats = 6 + (i % 3);
    const clock = (time * repeats) / 14 + random(seed + i);
    const cycle = Math.floor(clock);
    const t = clock - cycle;
    if (t < 0.045 || t > 0.94) continue;
    const key = seed + i * 173 + (cycle % repeats) * 13;
    const distance = (radius - 0.04) * Math.sqrt((i + random(key + 1)) / count);
    const angle = 2 * PI * random(key + 2);
    const fall = min(1, t / 0.76);
    const swaying = sin(5.2 * fall + 6 * random(key + 3));
    const drift = min(0.23, radius - distance - 0.04) * (fall - 0.4 + 0.34 * swaying);
    const u = x + distance * cos(angle) + drift;
    const v = y + distance * sin(angle) + 0.2 * drift;
    const h = 0.028 + z * (1 - distance / radius) + (1 - fall) * (0.52 + 0.62 * random(key + 4));
    const faint = t < 0.14 || t > 0.81;
    const main = i % 4 === 0;
    const glyph = faint ? '·' : fall === 1 ? '_' : main ? '*' : i % 3 ? '+' : '.';
    const tint = faint ? ice[2] : main ? ice[0] : ice[1];
    under([u, v, h], glyph, tint);
    // Wider crystals gain side branches at high density.
    if (main && d > 2 && !faint && fall < 1) {
      under([u - 0.027, v + 0.011, h], '·', ice[1]);
      under([u + 0.027, v - 0.011, h], '·', ice[1]);
      if (d === 6) {
        const wing = 0.024 * swaying;
        under([u - wing, v, h + 0.037], wing < 0 ? '/' : '\\', ice[1]);
        under([u + wing, v, h - 0.037], wing < 0 ? '/' : '\\', ice[2]);
      }
    } else if (d === 6 && main && fall === 1 && !faint) {
      under([u - 0.021, v, h], '·', ice[2]);
      under([u + 0.028, v, h], '_', ice[3]);
    }
  }
}

// Ice forms on the road at each actual contact. Grow short, forked
// needles from the shaded foot, leaving the moving enemy unobscured.
function frost(fx, event) {
  const { under, mark, random } = fx;
  const { hits, age, branch, id } = event;
  for (let i = 0; i < hits.length; i++) {
    const [x, y] = hits[i].to;
    const seed = id * 137 + i * 23;
    const t = age - 0.035 * random(seed + 8);
    impact(fx, hits[i], t, seed);
    if (t < 0) continue;
    const duration = (branch === 'deep' ? 0.44 : 0.35) + 0.09 * random(seed);
    const u = t / duration;
    if (u >= 1) continue;
    if (t < 0.11) mark([x, y, 0.42 + 1.5 * t], '*', ice[0]);
    const size = min(1, 0.52 + 6 * u);
    const tier = Math.floor(3 * u);
    const grain = random(seed + 1) * PI;
    for (let k = 0; k < 5; k++) {
      const angle = grain + (k * 2 * PI) / 5;
      const foot = [x, y, 0.03];
      const r = (0.19 + 0.16 * random(seed + k + 2)) * size;
      const first = offset(foot, angle, r * 0.53, 0);
      const second = offset(foot, angle, r, 0);
      under(first, k % 2 ? '_' : '/', ice[tier + 1], u < 0.72 ? hoar[tier] : undefined);
      under(second, k % 2 ? '\\' : '/', ice[tier], u < 0.38 ? hoar[tier] : undefined);
      if (k % 2 === 0 && u < 0.65) {
        const h = branch === 'shards' ? 0.27 : 0.13;
        under(offset(second, angle, 0.043, h * size), '^', ice[tier]);
        if (fx.d === 6) {
          // Distinct facets on the short-lived needles. A darker
          // return edge anchors them to the same point on the road.
          const n = branch === 'shards' ? 9 : 5;
          for (let v = 1; v < n; v++) {
            const q = v / n;
            const centre = offset(second, angle, 0.043 * q, h * size * q);
            under(centre, '/', ice[tier], u < 0.54 ? hoar[tier] : undefined);
            under(offset(centre, angle + PI / 2, 0.061 * (1 - q), 0), '|', ice[tier + 1],
              u < 0.4 ? hoar[tier + 1] : undefined);
          }
        }
      }
    }
  }
}

// A discharge follows a single stable, kinked channel. The bright
// leader crosses each gap first, then the filament drains to purple.
function channel({ d, screen, put, line, lerp, random, depth }, start, to, seed, age, hop, surge) {
  if (age < 0 || age >= 0.38) return;
  const dx = to[0] - start[0],
    dy = to[1] - start[1];
  const bearing = Math.atan2(dy, dx) + PI / 2;
  const span = hypot(dx, dy);
  const amp = min(0.32, 0.078 + 0.087 * span);
  // Short jumps arch over tightly packed targets.
  const lift = hop ? 0.74 : 0.38;
  const steps = span > 2 ? 7 : 5;
  const sign = random(seed) > 0.5 ? 1 : -1;
  const charge = age < 0.21;
  const core = charge ? 0xffffff : age < 0.3 ? 0xf5daff : 0xc3a2ef;
  const plasma = charge ? 0xffecff : age < 0.3 ? 0xcd8aff : undefined;
  const corona = surge ? 0xdf84ff : 0xb472ff;
  const path = [start];
  let prev = start;
  for (let n = 1; n <= steps; n++) {
    const t = n / steps;
    const lead = age * 21 + 0.12;
    if (lead < (n - 1) / steps) break;
    const side = sign * (n % 2 ? 1 : -1);
    const reach = amp * (0.42 + 0.65 * random(seed + n));
    const next = n === steps ? to : offset(lerp(start, to, t), bearing, reach * side, lift * sin(t * PI));
    if ((n === 2 || n === 5) && t < lead && charge && span > 1) {
      const spur = offset(next, bearing, side * reach * 0.87, 0.13);
      const tip = offset(spur, bearing - PI * 0.42, side * 0.21, 0.08);
      line(next, spur, 0xe5b6ff);
      line(spur, tip, 0xb06af7);
      if (d === 6) {
        const split = offset(spur, bearing + PI * 0.28, side * 0.125, -0.065);
        line(spur, split, 0xe9bfff);
        line(split, offset(split, bearing, 0.097 * side, 0.052), 0xab60de);
      }
    }
    path.push(t <= lead ? next : lerp(prev, next, lead * steps - n + 1));
    prev = next;
  }

  // Outline the whole stroke before filling its centre. Otherwise a
  // sharp bend can overwrite its own white filament. Dark outer ink
  // separates the discharge from both pale roads and saturated grass.
  if (age < 0.3) {
    const width = charge && !hop ? Math.ceil(d / 2) : 1;
    let [x, y] = screen(path[0]);
    for (let i = 1; i < path.length; i++) {
      const [u, v] = screen(path[i]);
      const dx = u - x;
      const dy = v - y;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      const length = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
      const from = depth(...path[i - 1]);
      const span = depth(...path[i]) - from;
      for (let k = 0; k < length; k++) {
        const a = x + (dx * k) / length;
        const b = y + (dy * k) / length;
        const z = from + (span * k) / length;
        for (let w = 1; w <= width; w++) {
          const ox = horizontal ? 0 : w;
          const oy = horizontal ? w : 0;
          const bg = charge ? (w === 1 ? 0x9546f7 : 0x4c209b) : 0x634496;
          put(a - ox, b - oy, horizontal ? '_' : '|', corona, bg, z);
          put(a + ox, b + oy, horizontal ? '─' : '|', corona, bg, z);
        }
        if (d === 6 && charge && k % 6 === 0) {
          const side = k % 12 ? 1 : -1;
          const edge = side * (width + 1);
          put(a + (horizontal ? 0 : edge), b + (horizontal ? edge : 0), '✧', corona, undefined, z);
        }
      }
      x = u;
      y = v;
    }
  }
  for (let i = 1; i < path.length; i++) line(path[i - 1], path[i], core, plasma);
}

function tesla(fx, { hits, from, age, id, branch }) {
  const { mark, random } = fx;
  for (let i = 0; i < hits.length; i++) {
    const { start, to, hit } = hits[i];
    const t = age - 0.044 * i;
    const seed = id * 89 + i * 19;
    channel(fx, i ? start : from, to, seed, t, i, branch === 'surge' && !i);
    impact(fx, hits[i], t - 0.04, seed);
    const u = (t - 0.04) / 0.24;
    if (u < 0 || u >= 1) continue;
    const flare = hit === 'shield' || hit === 'break' ? 0x91e2ff : 0xf6d6ff;
    if (u < 0.29) mark(to, '*', 0xfff8ef, 0xc381ff);
    for (let j = 0; j < 3; j++) {
      const a = (random(seed + j + 10) + j) * 2.08;
      const pos = offset(to, a, (0.38 + 0.18 * random(seed + j + 14)) * u, 0.46 * sin(PI * u));
      if (fx.d === 6 && u < 0.565) {
        const kink = offset(pos, a + 0.96, u * 0.063, -0.062);
        fx.line(kink, pos, flare);
        fx.line(offset(kink, a - 0.57, u * 0.081, -0.073), kink, 0xb691ff);
      }
      mark(pos, u < 0.47 ? '+' : '.', u < 0.47 ? flare : 0xb691ff);
    }
  }
}

export function field(fx, event) {
  if (event.kind === 'frost') frost(fx, event);
  if (event.kind === 'tesla') tesla(fx, event);
}
