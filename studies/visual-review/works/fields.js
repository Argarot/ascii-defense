const { sin, cos, PI, min, hypot } = Math;
const offset = ([x, y, z], angle, r, h) => [x + cos(angle) * r, y + sin(angle) * r, z + h];
const ice = [0xdcffff, 0x8eeafb, 0x55bfcf, 0x4989a3];
const hoar = [0x5bb4d7, 0x4397b7, 0x37768b];

// Each gust has its own speed and curl. Frost settles in its wake and
// a few snow crystals peel away, hang for a moment, then fall.
function gusts({ under, random, d }, { id, end, age, radius, branch }) {
  const count = d > 2 ? 14 : 11;
  const start = random(id) * 2 * PI;
  for (let i = 0; i < count; i++) {
    const seed = id * 113 + i * 13;
    const angle = start + i * 2.4;
    const outer = radius * (0.72 + 0.26 * random(seed + 1));
    const twist = (random(seed + 2) - 0.5) * 0.68;
    const steps = d > 2 ? 14 : 10;
    for (let n = 0; n < steps; n++) {
      const t = n / steps;
      const wait = age - (0.18 + 0.086 * random(seed + 3)) * t;
      if (wait < 0 || wait > 0.16) continue;
      const a = angle + twist * t;
      const lane = 0.42 + (outer - 0.42) * t;
      const [x, y] = offset(end, a, lane, 0);
      const z = end[2] * (1 - t) + 0.04;
      const ch = branch === 'shards' ? '^' : n % 4 === 0 ? '+' : n % 2 ? ',' : '~';
      under([x, y, z], ch, ice[min(3, 1 + Math.floor(wait * 18))]);
    }
    for (let n = 0; n < 3; n++) {
      const r = 0.43 + (outer - 0.43) * random(seed + n + 6);
      const t = (age - (0.19 * r) / radius) / (0.32 + 0.12 * random(seed + n + 9));
      if (t < 0 || t >= 1) continue;
      const a = angle + (twist * r) / radius + 0.13 * t;
      const up = 0.36 * sin(PI * t);
      const [x, y] = offset(end, a, r + 0.12 * t, 0);
      const z = end[2] * (1 - r / radius) + up + 0.08;
      under([x, y, z], t < 0.65 ? (n ? '*' : '+') : '.', ice[Math.floor(t * 4)]);
    }
  }
}

// Ice forms on the road at each actual contact. Grow short, forked
// needles from the shaded foot, leaving the moving enemy unobscured.
function frost(fx, event) {
  const { under, mark, random } = fx;
  const { hits, end, age, radius, branch, id } = event;
  gusts(fx, event);
  for (let i = 0; i < hits.length; i++) {
    const [x, y] = hits[i].to;
    const t = age - (0.185 * hypot(x - end[0], y - end[1])) / radius;
    if (t < 0) continue;
    const seed = id * 137 + i * 23;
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
      }
    }
  }
}

// A discharge follows a single stable, kinked channel. The bright
// leader crosses each gap first, then the filament drains to purple.
function channel({ line, lerp, random }, start, to, seed, age, hop, surge) {
  if (age < 0 || age >= 0.25) return;
  const dx = to[0] - start[0],
    dy = to[1] - start[1];
  const bearing = Math.atan2(dy, dx) + PI / 2;
  const span = hypot(dx, dy);
  const amp = min(0.245, 0.063 + 0.068 * span);
  // Short jumps arch over tightly packed targets.
  const lift = hop ? 0.61 : 0.33;
  const steps = span > 2 ? 7 : 5;
  const sign = random(seed) > 0.5 ? 1 : -1;
  const charge = age < 0.12;
  const core = charge ? 0xfff2ff : age < 0.185 ? 0xdcb3ff : 0xab76ea;
  const corona = charge ? (surge ? 0xd376ff : 0xa04fff) : age < 0.185 ? 0x7044bf : undefined;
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
    }
    line(prev, t <= lead ? next : lerp(prev, next, lead * steps - n + 1), core, corona);
    prev = next;
  }
}

function tesla(fx, { hits, from, age, id, branch }) {
  const { mark, random } = fx;
  for (let i = 0; i < hits.length; i++) {
    const { start, to, hit } = hits[i];
    const t = age - 0.044 * i;
    const seed = id * 89 + i * 19;
    channel(fx, i ? start : from, to, seed, t, i, branch === 'surge' && !i);
    const u = (t - 0.04) / 0.24;
    if (u < 0 || u >= 1) continue;
    const flare = hit === 'shield' || hit === 'break' ? 0x91e2ff : 0xf6d6ff;
    if (u < 0.29) mark(to, '*', 0xfff8ef, 0xc381ff);
    for (let j = 0; j < (hit === 'break' ? 6 : 3); j++) {
      const a = (random(seed + j + 10) + j) * 2.08;
      const pos = offset(to, a, (0.38 + 0.18 * random(seed + j + 14)) * u, 0.46 * sin(PI * u));
      mark(pos, u < 0.47 ? '+' : '.', u < 0.47 ? flare : 0xb691ff);
    }
  }
}

export function field(fx, event) {
  if (event.kind === 'frost') frost(fx, event);
  if (event.kind === 'tesla') tesla(fx, event);
}
