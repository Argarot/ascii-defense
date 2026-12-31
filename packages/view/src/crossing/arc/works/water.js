import { PUMP_SPREAD } from '@ascii-defense/engine';
import { impact } from './impact';

const { PI, cos, sin, min, max, abs } = Math;

// A banded accumulator and a smaller working cylinder feed the same
// manifold. The plunging crosshead drops the needle and opens both
// lips of the fan. Nozzle and mount stay on the chosen compass bearing.
export function pump({ box, tube, rod, mark, panel, detail, close, kick, time }) {
  const cycle = 0.5 + 0.5 * cos(time * PI);
  const pressure = (0.71 + 0.29 * cycle) * (1 - kick);
  const tank = (a, b, r, metal, top = r) =>
    tube([-0.2, -0.116, a], [-0.2, -0.116, b], r, metal, top, detail ? 14 : 8);
  box([0, 0, 0.104], [0.673, 0.645, 0.195], 'dark');
  tank(0.11, 0.24, 0.207, 'steel', 0.264);
  tank(0.24, 0.862, 0.247, 'body');
  tank(0.28, 0.342, 0.262, 'trim');
  tank(0.713, 0.789, 0.259, 'trim');
  tank(0.85, 0.944, 0.247, 'body', 0.146);
  tank(0.934, 0.996, 0.174, 'dark');
  tank(0.996, 1.004, 0.135, 'ceramic');
  const needle = 1.21 * PI + 1.5 * PI * pressure;
  rod([-0.2, -0.116, 1.02], [-0.2 + 0.11 * cos(needle), -0.116 + 0.11 * sin(needle), 1.02], 0.024, 'bore');
  const head = 0.554 + pressure * 0.345;
  const piston = (a, b, r, metal) => tube([-0.115, 0.251, a], [-0.115, 0.251, b], r, metal, r, 8);
  piston(0.156, 0.48, 0.151, 'body');
  piston(0.439, 0.515, 0.157, 'dark');
  piston(0.51, head, 0.078, 'silver');
  piston(head - 0.03, head + 0.041, 0.153, 'copper');
  piston(head + 0.04, head + 0.076, 0.132, kick > 0.46 ? 'hot' : 'energy');
  for (const y of [-0.25, 0.25]) {
    rod([-0.086, y, 0.276], [0.267, y, 0.276], 0.058, 'trim');
    rod([0.267, y, 0.276], [0.298, 0, 0.432], 0.061, 'trim');
    if (detail) {
      rod([0.19, y, 0.276], [0.241, y, 0.276], 0.072, 'dark');
      mark([0.245, y, 0.345], '+', 'ceramic');
    }
  }
  if (detail) {
    // Sight glass on the tank's far wall.
    box([-0.435, -0.116, 0.521], [0.053, 0.122, 0.386], 'dark');
    box([-0.467, -0.116, 0.365 + 0.15 * pressure], [0.025, 0.064, 0.05 + 0.3 * pressure], 'energy');
    mark([-0.2, -0.116, 1.05], 'o', 'copper');
  }
  if (close) {
    // The large dial gets a calibrated arc and a redline. Copper
    // return pipe on the tank and guides either side of the plunger.
    for (let i = 0; i <= 6; i++) {
      const a = PI * (1.21 + i * 0.25);
      mark([-0.2 + 0.14 * cos(a), -0.116 + 0.14 * sin(a), 1.012], i === 6 ? '!' : '·', i === 6 ? 'amber' : 'silver');
    }
    const valve = [-0.194, -0.373, 0.729];
    rod(valve, [-0.194, -0.373, 0.348], 0.032, 'copper');
    rod(valve, [-0.194, -0.304, 0.834], 0.032, 'copper');
    for (const s of [-1, 1]) {
      const x = -0.115 + s * 0.127;
      rod([x, 0.313, 0.482], [x, 0.313, head], 0.023, 'silver');
      mark([x, 0.313, head + 0.08], '+', 'dark');
      rod([-0.182, -0.116 + s * 0.243, 0.39], [-0.182, -0.116 + s * 0.243, 0.676], 0.024, 'dark');
      rod([0.174, s * 0.182, 0.612], [0.421, s * 0.138, 0.573], 0.032, 'copper');
      rod([0.421, s * 0.138, 0.573], [0.717, s * 0.255, 0.557 + kick * 0.05], 0.025, 'copper');
      rod([-0.105, 0.25 + s * 0.089, head + 0.059],
        [-0.105, 0.25 + s * 0.134, head + 0.059], 0.063, 'dark');
    }
    tank(0.922, 0.948, 0.193, 'copper');
    box([-0.1, 0.411, 0.324], [0.083, 0.039, 0.17], 'dark');
    box([-0.1, 0.433, 0.246 + pressure * 0.078], [0.053, 0.022, pressure * 0.159 + 0.007], 'energy');
    for (let i = -3; i <= 3; i++) {
      const y = 0.093 * i;
      mark([0.765, y, 0.599 + kick * 0.043], i % 3 === 0 ? '+' : '·', 'dark');
      mark([0.828, y, 0.477], '|', 'trim');
    }
  }

  tube([0, 0, 0.477], [0.49, 0, 0.477], 0.223, 'body', 0.12);
  tube([0.182, 0, 0.477], [0.274, 0, 0.477], 0.208, 'dark');
  tube([0.357, 0, 0.477], [0.452, 0, 0.477], 0.18, 'trim');
  const gap = 0.043 + kick * 0.043;
  for (const sign of [-1, 1]) {
    const lip = 0.477 + sign * gap;
    panel([[0.42, -0.113, lip], [0.42, 0.113, lip], [0.764, 0.345, lip], [0.764, -0.345, lip]], 'body');
    box([0.764, 0, lip + 0.037 * sign], [0.107, 0.698, 0.074], 'ceramic');
    box([0.593, 0.224 * sign, 0.477], [0.437, 0.062, 0.165], 'body', 0, sign * 0.58);
    if (detail) box([0.596, 0.121 * sign, lip], [0.316, 0.047, 0.041], 'silver', 0, sign * 0.39);
  }
  box([0.769, 0, 0.477], [0.092, 0.653, 2 * gap], 'bore');
  box([0.816, 0, 0.477], [0.015, 0.589, 1.53 * gap], kick > 0.28 ? 'hot' : 'energy');
  return [0.824, 0, 0.477];
}

const foam = 0xeaffff, spray = 0x67deff, water = 0x278ffa, deep = 0x1e5ab8;

// A single flaring sheet per firing tick. Streaks leave across the
// slot, bow forwards and break into beads. Width at the far edge is
// measured from the pad centre, never from an individual victim.
export function jet(fx, { axis: [dx, dy], end, radius, age, from, hits, id }) {
  const { random, line, point, mark } = fx;
  const width = radius * PUMP_SPREAD;
  const travel = 0.125;
  const front = min(1, age / travel);
  const tail = max(0, (age - 0.154) / 0.157);
  function stream(t, lane, lift) {
    const spread = lane * (0.208 + (width - 0.208) * t);
    return [
      from[0] + (end[0] - from[0]) * t - dy * spread,
      from[1] + (end[1] - from[1]) * t + dx * spread,
      from[2] + (0.11 - from[2]) * t * t + lift * sin(PI * t),
    ];
  }
  if (tail < 1) {
    for (let i = -6; i <= 6; i++) {
      const lane = i / 6;
      const ridge = 0.03 + 0.1 * random(id * 23 + i);
      const arc = (t) => stream(t, lane, ridge);
      for (let j = -1; j < 5; j++) {
        const start = (j + (age * 29 + random(i + id)) % 1) * 0.217;
        const a = max(start, tail), b = min(start + 0.205 - 0.094 * abs(lane), front);
        if (b <= a) continue;
        const pulse = b - a > 0.14 || b === front;
        const dense = a < 0.36 || i % 2 === 0;
        if (dense && fx.d > 2 && a < 0.67)
          line(stream(a, lane, ridge - 0.049), stream(b, lane, ridge - 0.049), water, deep);
        if (fx.d === 6 && pulse) {
          // Fine secondary streaks turn out of each ribbon rather than
          // filling the gaps in the fan with a solid wash.
          const side = lane < 0 ? -1 : 1;
          const lip = stream(b, lane + side * 0.049, ridge + 0.043);
          line(arc(a + (b - a) * 0.57), lip, spray);
          point(lip, '·', foam);
        }
        line(arc(a), arc(b), pulse ? foam : spray, dense ? (pulse ? water : deep) : undefined);
        point(arc(b), 'o', foam, dense ? spray : undefined);
      }
      // A scalloped head of foam rolls across the fan. Break it up
      // before the jet settles to avoid drawing a second range guide.
      if (age < 0.204) {
        const crest = front * (0.93 + 0.07 * random(id + i));
        const span = 0.076 * (1 - age / 0.204);
        const top = arc(crest);
        for (const side of [-1, 1]) {
          const edge = stream(crest * 0.955, lane + side * span, ridge + 0.037);
          line(edge, top, foam, i % 2 ? water : spray);
          point(edge, 'o', foam);
          if (fx.d === 6) {
            const curl = stream(crest * 0.911, lane + side * span, ridge + 0.077);
            line(edge, curl, spray);
            point(curl, '~', foam);
          }
        }
      }
    }
  }
  for (let i = 0; i < 45; i++) {
    const seed = id * 71 + i;
    const t = (age - 0.156 * random(seed)) / (0.137 + 0.116 * random(seed + 91));
    if (t < 0 || t > 1) continue;
    const p = stream(t, 2 * random(seed + 135) - 1, 0.1 + 0.39 * random(seed + 183));
    point(p, t > 0.73 ? ',' : i % 2 ? 'o' : '.', i % 3 ? foam : spray, t < 0.89 && i % 2 === 0 ? water : undefined);
  }
  for (const [i, hit] of hits.entries()) {
    const [x, y] = hit.to;
    const distance = (end[0] - x) * dx + (end[1] - y) * dy;
    const contact = age - travel * max(0, 1 - distance / radius);
    impact(fx, hit, contact, id * 47 + i);
    const t = contact / 0.29;
    if (t < 0 || t > 1) continue;
    if (t < 0.24) mark([x, y, 0.346], '*', foam, hit.hit === 'break' ? 0xb285ff : water);
    if (fx.d === 6 && t < 0.66) {
      for (const s of [-1, 1]) {
        const v = s * 0.23 * t;
        const edge = [x - dy * v - dx * t * 0.092, y + dx * v - dy * t * 0.092, 0.112];
        const top = [edge[0] - dy * v, edge[1] + dx * v, 0.146 + (1 - t) * 0.119];
        line(edge, top, spray);
        point(top, '~', foam);
      }
    }
    for (let j = 0; j < 8; j++) {
      const seed = id * 47 + i * 13 + j;
      const v = (random(seed) - 0.5) * 0.96 * t;
      const u = (random(seed + 33) - 0.36) * 0.67 * t;
      const h = 0.18 * (1 - t) + (0.173 + random(seed + 68) * 0.453) * sin(PI * t);
      const p = [x + dx * u - dy * v, y + dy * u + dx * v, h];
      (j % 3 ? point : mark)(p, t < 0.54 ? 'o' : ',', t < 0.63 ? foam : spray);
    }
  }
}
