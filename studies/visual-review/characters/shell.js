import { depth, ring } from '../../../packages/view/src/crossing/projection';
import { paint, iron } from './machine';

export const studies = {
  scout: ['Firefly', 'Amber lantern'],
  guard: ['Belfry', 'Suspended crystal'],
  heavy: ['Stag', 'Forked mandibles'],
  carrier: ['Nautilus', 'Spiral armour'],
  courser: ['Skimmer', 'Paired wings'],
  drummer: ['Bloom', 'Articulated petals'],
};
const { sin, cos, PI, atan2 } = Math;
const gold = 0xf5ba62,
  ivory = 0xffeff0,
  ink = 0x111d2e;

// Independent designs. Bind them to paths and colours solely to match the
// two replays. Their moving parts are driven by gait and time alone.
export function shell(w, b, ms, detail) {
  const { dx, dy, kind } = b;
  const t = ms * 0.001,
    beat = t * 3 + b.id;
  const a = atan2(dy, dx);
  const p = (x, y, z) => [x * dx - y * dy, x * dy + y * dx, z];
  const near = depth(-dy, dx) > 0 ? 1 : -1;
  const enamel = paint[kind],
    [top, side, base, rim] = enamel;
  const small = kind === 'scout';
  const fly = kind === 'courser';
  const step = b.distance * 15 + b.id;
  const r = small ? 0.071 : kind === 'heavy' ? 0.127 : 0.101;
  const h = (fly ? 0.154 : small ? 0.086 : 0.101) + (fly ? 0.022 * sin(beat * 2) : 0.008 * cos(step * 2));
  const gem = (x, y, z, r, ht) => {
    const mid = ring(...p(x, y, z), r, 6, a);
    const point = p(x, y, z + ht);
    const bottom = p(x, y, z - ht * 0.74);
    for (let i = 0; i < 6; i++) {
      const m = mid[i],
        n = mid[(i + 1) % 6];
      if (depth(m[0] + n[0] - 2 * point[0], m[1] + n[1] - 2 * point[1]) < 0) continue;
      w.poly([m, n, bottom], base);
      w.poly([m, n, point], (m[0] - point[0]) * dy > (m[1] - point[1]) * dx ? side : top);
      w.line(m, point, rim);
    }
    w.trace(mid, top);
    w.mark(point, '+', ivory, top);
  };
  function feet(s) {
    for (const end of [-1, 0, 1]) {
      const ph = step + (end ? PI : 0) + (s > 0 ? PI : 0);
      const knee = p(end * r * 0.81, s * r * 1.1, h * 0.82);
      const foot = p(end * r * 1.15 + 0.024 * cos(ph), s * r * 1.34, 0.009 + 0.025 * Math.max(0, sin(ph)));
      w.line(p(end * r * 0.66, s * r * 0.55, h * 0.48), knee, iron[3]);
      w.line(knee, foot, ink);
      if (!detail && end) w.token(knee, 'o', gold);
      if (detail) {
        w.token(knee, 'o', gold, iron[1]);
        w.token(foot, '_', iron[3], ink);
      }
    }
  }
  if (!fly) feet(-near);
  w.prism(0, 0, h - 0.057, r, 0.056, iron, 8, a, r * 0.9, r * 0.83);
  if (!fly) feet(near);
  const head = p(r, 0, h - 0.015);
  w.prism(...head, r * 0.51, 0.042, iron, 6, a, r * 0.4);
  if (detail) {
    for (const s of [-1, 1]) w.token(p(r * 1.27, s * r * 0.2, h + 0.008), 'o', gold, ink);
  } else w.token(p(r * 1.2, 0, h + 0.013), 'o', gold, ink);

  switch (kind) {
    case 'scout': {
      w.prism(...p(-0.025, 0, h - 0.042), 0.079, 0.063, enamel, 8, a, 0.047, 0.065);
      w.plate(...p(-0.025, 0, h + 0.023), 0.044, rim, top, 6);
      for (const s of [-1, 1]) {
        const tip = p(0.112, s * 0.081, h + 0.064);
        w.line(head, tip, gold);
        if (detail) w.token(tip, 'o', rim);
      }
      if (detail) w.line(p(-0.083, 0, h + 0.018), p(0.023, 0, h + 0.03), base);
      w.mark(p(-0.083, 0, h), sin(beat * 2) > 0.15 ? '*' : 'o', ivory, side);
      break;
    }
    case 'guard': {
      // A hanging cut stone, framed by a pair of curved brass supports.
      w.plate(0, 0, h, 0.099, ink, top, 8);
      const arm = (s) => {
        const tip = p(0, s * 0.04, h + 0.117);
        w.line(p(0, s * 0.116, h - 0.02), p(0, s * 0.111, h + 0.075), iron[3]);
        w.line(p(0, s * 0.111, h + 0.075), tip, gold);
        if (detail) w.token(tip, 'o', ivory, side);
      };
      arm(-near);
      gem(0, 0, h + 0.066 + 0.015 * sin(beat), 0.097, 0.077);
      arm(near);
      if (detail) {
        for (const s of [-1, 1]) w.token(p(s * 0.078, 0, h + 0.063), '*', ivory, top);
      }
      break;
    }
    case 'heavy': {
      w.prism(...p(-0.03, 0, h - 0.043), 0.14, 0.103, enamel, 8, a, 0.089, 0.12);
      w.line(p(-0.116, 0, h + 0.063), p(0.044, 0, h + 0.071), gold);
      for (const s of [-1, 1]) {
        const pivot = p(0.093, s * 0.074, h);
        const elbow = p(0.154, s * (0.092 + 0.014 * cos(step * 0.5)), h + 0.038);
        const tip = p(0.201, s * (0.059 + 0.028 * cos(step * 0.5)), h + 0.146);
        w.poly([pivot, elbow, p(0.153, s * 0.047, h + 0.024)], base);
        w.line(pivot, elbow, top);
        w.line(elbow, tip, rim);
        w.token(tip, '^', ivory, side);
        w.line(p(0.153, s * 0.047, h + 0.024), tip, gold);
        w.token(p(-0.068, s * 0.083, h + 0.028), '/', gold, base);
        if (detail) {
          w.token(pivot, 'O', gold, ink);
          w.line(p(-0.059, s * 0.105, h + 0.009), p(-0.035, s * 0.059, h + 0.064), rim);
          w.token(p(-0.036, s * 0.088, h + 0.028), '=', gold, base);
        }
      }
      break;
    }
    case 'carrier': {
      const spiral = (s) => {
        const at = (q, r) => p(-0.023 + r * cos(q), s * 0.074, h + 0.027 + r * sin(q));
        let last = at(0, 0.093);
        for (let i = 1; i <= 22; i++) {
          const next = at(i * 0.39, 0.093 - 0.0036 * i);
          w.line(last, next, i < 15 ? rim : gold);
          last = next;
        }
        w.mark(last, 'o', gold, ink);
      };
      w.prism(...p(-0.035, 0, h - 0.03), 0.133, 0.105, enamel, 10, a, 0.091, 0.091);
      w.prism(...p(-0.035, 0, h + 0.075), 0.092, 0.047, enamel, 8, a, 0.053, 0.068);
      if (detail) {
        for (let i = -1; i <= 1; i++)
          w.line(p(-0.04 + i * 0.045, -0.044, h + 0.119), p(-0.04 + i * 0.045, 0.044, h + 0.119), base);
        spiral(near);
      } else w.mark(p(-0.03, near * 0.08, h + 0.042), 'O', gold, base);
      break;
    }
    case 'courser': {
      for (const s of [-near, near]) {
        for (const i of [-1, 1]) {
          const joint = p(0.015, 0, h + 0.014);
          const tip = p(
            -0.075 + 0.064 * i,
            s * (0.148 + 0.024 * i),
            h + 0.035 + 0.062 * sin(beat * 3 + 0.5 * i),
          );
          const mid = p(-0.116 + 0.058 * i, s * 0.078, h + 0.036);
          w.poly([joint, mid, tip], s === near ? side : top);
          w.line(joint, tip, rim);
          w.line(mid, tip, top);
          w.token(tip, 'o', rim, side);
          if (detail) w.line(joint, mid, base);
        }
      }
      w.line(p(-0.164, 0, h - 0.031), p(0.095, 0, h + 0.023), gold);
      w.prism(0, 0, h, 0.085, 0.042, enamel, 6, a, 0.057, 0.045);
      if (detail) for (const j of [1, 2, 3]) w.token(p(-0.035 * j, 0, h + 0.05), '=', rim, base);
      break;
    }
    case 'drummer': {
      const bloom = 0.5 + 0.5 * sin(beat);
      const petals = Array.from({ length: 6 }, (_, i) => a + (i * PI) / 3).sort(
        (a, b) => depth(cos(a), sin(a)) - depth(cos(b), sin(b)),
      );
      for (const q of petals) {
        const tip = [
          (0.092 + 0.065 * bloom) * cos(q),
          (0.092 + 0.065 * bloom) * sin(q),
          h + 0.13 - 0.059 * bloom,
        ];
        const L = [0.07 * cos(q - 0.52), 0.07 * sin(q - 0.52), h + 0.028];
        const R = [0.07 * cos(q + 0.52), 0.07 * sin(q + 0.52), h + 0.028];
        w.poly([L, R, tip], depth(cos(q), sin(q)) > 0 ? side : top);
        w.line(L, tip, top);
        w.line(R, tip, rim);
        if (detail) w.token(tip, 'o', ivory, side);
      }
      w.plate(0, 0, h + 0.092, 0.045, base, gold, 8);
      w.mark([0, 0, h + 0.096], '*', ivory, top);
      break;
    }
  }
}
