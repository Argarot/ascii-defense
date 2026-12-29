import { depth, ring } from '../../projection';
import { cast } from './cast';

const { cos, sin, atan2, PI } = Math;
export const iron = [0x436477, 0x274657, 0x101e31, 0x91b8c7, 0x43637d];
const dark = 0x0b192a,
  hot = 0xf6ffff;
export const paint = {
  scout: [0xffc21c, 0xb66417, 0x6b331f, 0xffef84, 0xffb72c],
  guard: [0x16c8fc, 0x127bae, 0x104578, 0x99ffff, 0x19bbf4],
  heavy: [0xff5730, 0xb53b2b, 0x692138, 0xffb36f, 0xfc4424],
  carrier: [0xb076ff, 0x8140cd, 0x442377, 0xe0beff, 0xb278ff],
  courser: [0x1aec8b, 0x07876b, 0x055047, 0xb2ffba, 0x50ffc0],
  drummer: [0xf73687, 0xb62263, 0x671e4a, 0xffb1cf, 0xff63ab],
};
const size = { hinge: 0.156, scout: 0.094, guard: 0.134, heavy: 0.17, carrier: 0.156, courser: 0.11, drummer: 0.115 };
export function shadow(w, b, ms, detail) {
  const r = size[b.kind];
  if (detail === 2) {
    const angle = atan2(b.dy, b.dx);
    const long = b.kind === 'heavy' || b.kind === 'courser';
    const spread = b.open || b.sprinting;
    const x = 0.024 - (long ? b.dx * 0.028 : 0);
    const y = 0.029 - (long ? b.dy * 0.028 : 0);
    w.plate(x, y, 0, r * (long ? 1.095 : 1.03), 0x453838, 0x564338, 10, r * (spread ? 1.14 : 0.85), angle);
    w.plate(x, y, 0, r * 0.84, 0x2e282f, undefined, 10, r * 0.682, angle);
    return;
  }
  w.plate(0.019, 0.022, 0, r, 0x382f32, undefined, 8, r * 0.84, atan2(b.dy, b.dx));
}

// Local axes point along the road and across it. Put the far suspension
// behind the hull, then bring the near parts forward.
export function machine(w, b, ms, detail) {
  const { kind, dx, dy, distance = 0 } = b;
  const t = ms * 0.001,
    step = distance * 15 + b.id;
  const a = atan2(dy, dx);
  const close = detail === 2;
  const near = depth(-dy, dx) > 0 ? 1 : -1;
  const p = (f, s, z) => [dx * f - dy * s, dy * f + dx * s, z];
  const hull = paint[kind],
    [rim, colour] = cast[kind] ?? [0xfff5c2, 0xffb185];
  const accent = detail ? (q, ch, fg, bg) => w.mark(q, ch, fg, bg, close ? 3 : 2) : w.token.bind(w);
  function legs(side, r, reach = 0.12) {
    for (const end of [-1, 1]) {
      const k = sin(step) * side * end;
      const hip = p(r * end, side * reach * 0.45, 0.071);
      const joint = p((r + 0.027) * end, side * reach, 0.069);
      const foot = p(
        (r + 0.042) * end + 0.034 * k,
        side * reach,
        0.009 + 0.021 * Math.max(0, cos(step) * side * end),
      );
      w.line(hip, joint, iron[3]);
      w.line(joint, foot, dark);
      if (detail) w.line([joint[0] - 0.012, joint[1], joint[2]], foot, iron[3]);
      if (detail) w.token(joint, 'o', iron[3], iron[2]);
      if (close) {
        const piston = p((r + 0.013) * end, side * (reach - 0.022), 0.087);
        w.line(hip, piston, iron[4]);
        w.line(piston, joint, rim);
        w.line(p((r + 0.052) * end + 0.034 * k, side * (reach + 0.018), 0.017), foot, iron[4]);
        w.mark(joint, 'o', iron[3], iron[2]);
        w.token(piston, '/', colour, iron[0]);
      }
      w.token(foot, '_', iron[3], dark);
    }
  }
  switch (kind) {
    case 'hinge': {
      // Preserve the live bend tell while the broader enemy pass is open.
      const gap = b.open ? 0.124 : 0.061;
      if (close) {
        for (const s of [-1, 1])
          w.line(p(s * 0.057, -gap, 0.113), p(s * 0.057, gap, 0.113), iron[3]);
        w.prism(0, 0, 0.055, 0.074, 0.098, iron, 8, a, 0.061);
      }
      for (const s of [-near, near]) {
        const [x, y] = p(0, s * gap, 0);
        w.prism(x, y, 0.028, 0.135, 0.114, iron, 6, a, 0.048);
        if (close) {
          // Hinged armour slides apart on bends, exposing the hot shaft.
          const edge = s * (gap + 0.083);
          for (const k of [-1, 1]) {
            const shoulder = p(k * 0.093, edge, 0.083);
            const clip = p(k * 0.084, s * gap, 0.151);
            w.poly([p(0, edge, 0.05), shoulder, clip, p(0, s * gap, 0.158)], k > 0 ? 0x9e5438 : 0x733844);
            w.line(shoulder, clip, colour);
            w.token(clip, '+', rim, dark);
          }
          w.line(p(-0.117, s * gap, 0.041), p(0.117, s * gap, 0.041), iron[4]);
          w.line(p(-0.077, edge, 0.09), p(0.077, edge, 0.09), colour);
          w.token(p(0, edge, 0.096), '#', iron[3], dark);
        }
        w.line(p(-0.09, s * gap, 0.15), p(0.09, s * gap, 0.15), colour);
        if (detail) w.token(p(0, s * gap, 0.162), s > 0 ? ']' : '[', rim, 0x90364d);
      }
      if (close && b.open) {
        w.line(p(0, -gap, 0.138), p(0, gap, 0.138), colour, '=');
        w.plate(0, 0, 0.143, 0.064, 0xd05525, rim, 6);
      }
      accent([0, 0, 0.147], b.open ? '◆' : '=', b.open ? hot : colour, b.open ? 0xff6028 : dark);
      break;
    }
    case 'scout': {
      const bounce = 0.014 * sin(step);
      legs(-near, 0.024, 0.068);
      w.prism(0, 0, 0.033 + bounce, 0.088, 0.071, hull, 6, a, 0.056, 0.07);
      legs(near, 0.024, 0.068);
      if (detail) {
        w.line(p(-0.046, 0, 0.107 + bounce), p(-0.098, 0, 0.157 + bounce), iron[3]);
        w.token(p(-0.098, 0, 0.157 + bounce), 'O', hot, colour);
        for (const s of [-1, 1])
          w.token(p(0, s * 0.06, 0.07 + bounce), s < 0 ? '/' : '\\', rim, paint.scout[1]);
        w.plate(0, 0, 0.105 + bounce, 0.032, dark, colour, 6);
      }
      if (close) {
        const z = 0.105 + bounce;
        w.line(p(-0.042, 0, z), p(-0.097, 0, z + 0.055), rim);
        w.mark(p(-0.098, 0, 0.157 + bounce), 'o', hot, hull[1]);
        for (const s of [-1, 1]) {
          w.poly([p(-0.061, 0.021 * s, z), p(0.014, 0.085 * s, z), p(0.061, 0.032 * s, z)], hull[0]);
          w.line(p(-0.061, 0.021 * s, z), p(0.045, 0.031 * s, z), rim);
          w.token(p(0.021, 0.065 * s, z), s > 0 ? '/' : '\\', hull[1], hull[0]);
        }
        w.line(p(0.053, 0.045, z), p(0.053, -0.045, z), dark);
      }
      accent(p(0.044, 0, 0.09 + bounce), 'O', hot, paint.scout[2]);
      break;
    }
    case 'guard': {
      const live = b.shield > 0;
      legs(-near, 0.042, 0.097);
      w.prism(0, 0, 0.025, 0.093, 0.078, iron, 8, a, 0.068);
      legs(near, 0.042, 0.097);
      w.plate(0, 0, 0.104, 0.055, paint.guard[2], colour, 8);
      if (close) {
        for (const s of [-1, 1]) {
          const pod = p(-0.027, s * 0.069, 0.067);
          w.prism(...pod, 0.034, 0.037, hull, 6, a, 0.031);
          w.token(p(-0.027, s * 0.069, 0.106), live ? '+' : '-', rim, hull[2]);
        }
      }
      accent(p(0.026, 0, 0.106), 'O', hot, paint.guard[1]);
      if (!live) break;
      const full = b.shield > b.maxShield * 0.4;
      // A raised, open cage around the same walker, hollow on the near side.
      const belt = ring(0, 0, 0.057, 0.157, 10, a),
        crown = ring(0, 0, 0.182, 0.095, 10, a);
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10;
        if (depth(belt[i][0], belt[i][1]) < -0.02) continue;
        w.line(belt[i], belt[j], hull[1]);
        if (!full && i % 2 === 0) continue;
        w.line(belt[i], crown[i], colour);
        if (detail)
          w.line([belt[i][0] - 0.018, belt[i][1], 0.057], [crown[i][0] - 0.018, crown[i][1], 0.182], hull[1]);
        if (detail) w.token(belt[i], '+', rim, hull[2]);
      }
      if (full) w.poly(crown, hull[0]);
      w.trace(crown, rim);
      if (close) {
        // Below 40%, broken crown segments expose the armoured walker.
        if (full) w.plate(0, 0, 0.187, 0.056, hull[1], colour, 10);
        for (let i = 0; i < 10; i++) {
          if (!full && i % 2 === 0) {
            w.token(crown[i], 'x', hull[1], dark);
            continue;
          }
          const lit = sin(t * 4 + b.id + i * 0.628) > 0.61;
          w.token(crown[i], lit ? '✧' : '·', lit ? hot : rim, hull[1]);
          if (depth(belt[i][0], belt[i][1]) > -0.02)
            w.line(crown[i], belt[(i + 1) % 10], full && lit ? rim : hull[1]);
        }
      }
      if (detail && full) {
        for (let n = 0; n < 3; n++) {
          const q = t * 2 + (n * PI * 2) / 3;
          w.line([0, 0, 0.21], [cos(q) * 0.088, sin(q) * 0.088, 0.183], hull[2]);
          w.token([cos(q) * 0.082, sin(q) * 0.082, 0.185], 'o', hot, hull[1]);
        }
      }
      accent([0, 0, 0.19], full ? '+' : 'o', hot, hull[1]);
      break;
    }
    case 'heavy': {
      // Twin crawlers straddle a low wedge. One track is always visible.
      const tread = (side) => {
        w.prism(...p(0, side * 0.112, 0.009), 0.119, 0.077, iron, 8, a, 0.111, 0.052);
        if (detail) {
          for (let i = -1; i <= 1; i++) {
            const x = 0.073 * i + 0.012 * sin(step);
            w.line(p(x, side * 0.092, 0.092), p(x, side * 0.148, 0.092), iron[3]);
            w.mark(p(0.066 * i, side * 0.156, 0.045), 'O', iron[3], dark);
          }
        }
        if (close) {
          // Links walk backwards at road speed while the hubs stay fixed.
          const pitch = 0.044;
          for (let i = 0; i < 5; i++) {
            const f = 0.109 - i * pitch - distance % pitch;
            w.line(p(f, side * 0.096, 0.091), p(f, side * 0.144, 0.091), iron[2], '=');
          }
          w.line(p(-0.098, side * 0.153, 0.065), p(0.098, side * 0.153, 0.065), iron[3]);
          for (const k of [-1, 0, 1]) {
            const hub = p(k * 0.074, side * 0.156, 0.042);
            w.mark(hub, k === 0 ? 'o' : 'O', k === 0 ? rim : iron[3], dark);
          }
        }
      };
      tread(-near);
      w.prism(0, 0, 0.045, 0.15, 0.086, hull, 6, a, 0.119, 0.118);
      tread(near);
      const back = p(-0.064, 0, 0.147),
        tip = p(0.171, 0, 0.069);
      for (const s of [-1, 1]) {
        const wing = p(0.062, s * 0.118, 0.129);
        w.poly([back, wing, tip], s === near ? hull[1] : hull[0]);
        w.line(wing, tip, colour);
        if (detail) w.line(p(-0.085, s * 0.062, 0.135), wing, rim);
      }
      w.line(back, tip, rim);
      if (close) {
        for (const s of [-1, 1]) {
          const bevel = p(0.091, s * 0.079, 0.115);
          w.poly([p(-0.061, 0, 0.153), p(0.035, s * 0.089, 0.14), bevel, tip],
            s === near ? hull[0] : hull[1]);
          w.line(bevel, p(0.048, 0, 0.132), hull[2]);
          w.token(bevel, '+', rim, hull[1]);
          w.line(p(0.036, s * 0.096, 0.139), p(-0.093, s * 0.077, 0.157), rim);
        }
        w.line(p(-0.061, 0, 0.156), tip, rim);
      }
      if (detail) {
        w.prism(...p(-0.065, 0, 0.148), 0.06, 0.024, hull, 6, a, 0.046, 0.072);
        for (const s of [-1, 1]) {
          w.mark(p(-0.061, 0.051 * s, 0.177), '=', hot, hull[2]);
          w.line(p(0.064, s * 0.098, 0.068), p(0.163, s * 0.034, 0.05), hull[2]);
          if (close) {
            w.line(p(-0.096, 0.033 * s, 0.179), p(-0.024, 0.033 * s, 0.179), dark);
            w.token(p(-0.124, 0.071 * s, 0.125), '#', iron[3], dark);
          }
        }
      }
      w.token(tip, 'v', hot, hull[1]);
      break;
    }
    case 'carrier': {
      legs(-near, 0.07, 0.13);
      w.prism(0, 0, 0.036, 0.157, 0.058, hull, 8, a, 0.168, 0.108);
      w.plate(0, 0, 0.096, 0.121, dark, colour, 8, 0.076, a);
      legs(near, 0.07, 0.136);
      const rail = (s) => {
        const pane = [p(-0.123, s * 0.08, 0.102), p(0, s * 0.127, 0.163),
          p(0.123, s * 0.08, 0.102), p(0, s * 0.126, 0.074)];
        w.poly(pane, s === near ? hull[0] : hull[1]);
        w.trace(pane, rim);
        w.mark(p(0, s * 0.136, 0.115), '◇', rim, hull[2]);
      };
      if (close) rail(-near);
      // The third hatchling sits above the central cradle. Leave the
      // purple outer rails exposed even from the end of a column.
      for (const i of close ? [-1, 1, 0] : [-1, 1]) {
        const f = i * (close ? 0.096 : 0.078);
        const z = 0.101 + 0.012 * sin(step * 0.5 + i) + (i === 0 ? 0.052 : 0);
        if (detail) {
          w.prism(...p(f, 0, 0.094), close ? 0.053 : 0.068, i === 0 ? 0.088 : 0.036, iron, 8, a, 0.057);
          w.prism(...p(f, 0, z + 0.028), close ? 0.045 : 0.051, 0.042, paint.scout, 6, a, 0.039);
          w.mark(p(f, 0, z + 0.061), 'O', hot, paint.scout[1]);
          w.line(p(f - 0.021, 0, z + 0.075), p(f - 0.045, 0, z + 0.12), paint.scout[3]);
        } else w.mark(p(f, 0, z + 0.034), 'O', paint.scout[3], paint.scout[1]);
      }
      for (const s of [-1, 1]) {
        if (close && s !== near) continue;
        w.line(p(-0.102, 0.083 * s, 0.099), p(0, 0.127 * s, 0.146), rim);
        w.line(p(0, 0.127 * s, 0.146), p(0.102, 0.083 * s, 0.099), colour);
        if (close) rail(s);
      }
      break;
    }
    case 'courser': {
      // A swept pair of vanes folds against the spine on a hit.
      const span = b.sprinting ? 0.14 : 0.076;
      const tip = p(0.153, 0, 0.074);
      if (close && b.sprinting) {
        // The short wash disappears the instant the wings fold.
        for (const s of [-1, 1]) {
          const h = 0.105 + 0.008 * sin(step * 1.4 + s);
          const end = p(-0.206 - 0.026 * cos(step * 2 + s), s * 0.043, h);
          w.line(p(-0.114, s * 0.034, h), end, colour);
          w.line(p(-0.114, s * 0.034, h), p(-0.164, s * 0.038, h), hot, '=');
          w.token(end, '·', rim);
        }
      }
      for (const s of [-near, near]) {
        const wing = p(-0.123, s * span, 0.106);
        const root = p(-0.035, 0, 0.164);
        const keel = p(-0.094, 0, 0.047);
        w.poly([keel, wing, tip], hull[2]);
        w.poly([root, wing, tip], s === near ? hull[1] : hull[0]);
        w.line(wing, tip, colour);
        w.line(wing, root, rim);
        if (close) {
          const flap = p(-0.07, s * span * 0.61, 0.134);
          w.poly([root, flap, p(0.081, 0, 0.111)], s === near ? hull[0] : rim);
          w.line(wing, flap, dark);
          w.line(flap, p(0.052, s * 0.028, 0.106), hull[2]);
          w.token(flap, 'o', hot, dark);
        }
        if (detail && b.sprinting) {
          w.line(p(-0.08, s * span * 0.72, 0.117), p(-0.164, s * span, 0.134), colour);
          w.token(p(-0.08, s * span * 0.72, 0.117), 'o', hot, dark);
        }
      }
      w.prism(...p(-0.076, 0, 0.054), 0.061, 0.067, hull, 6, a, 0.044, 0.056);
      if (detail) {
        w.mark(p(-0.114, 0, 0.102), b.sprinting ? '*' : 'o', hot, paint.courser[2]);
        w.token(p(-0.054, 0, 0.135), '+', hot, paint.courser[2]);
      }
      w.line(p(-0.028, 0, 0.134), tip, hot);
      if (close) {
        w.prism(...p(0.014, 0, 0.117), 0.052, 0.034, iron, 6, a, 0.03, 0.031);
        w.mark(p(0.013, 0, 0.155), '◇', rim, hull[2]);
        w.line(p(0.039, 0, 0.139), tip, colour);
      }
      for (const s of [-1, 1]) {
        w.line(p(-0.085, s * 0.041, 0.091), p(-0.153, s * span, 0.136), hull[0]);
        w.token(p(-0.153, s * span, 0.136), s === 1 ? '/' : '\\', rim, hull[1]);
      }
      w.token(tip, '+', hot, hull[1]);
      break;
    }
    case 'drummer': {
      // A kettle on a pair of moving struts. Both sticks follow the real pulse.
      legs(-near, 0.047, 0.107);
      w.prism(0, 0, 0.026, 0.081, 0.107, hull, 10, a, 0.121);
      legs(near, 0.047, 0.106);
      w.plate(0, 0, 0.136, 0.117, b.pulse ? rim : hull[0], rim, 10);
      if (detail) {
        w.plate(0, 0, 0.14, 0.078, b.pulse ? hot : hull[1], colour, 10);
        for (const sign of [-1, 1]) {
          w.line([sign * 0.066, 0.06, 0.038], [sign * 0.093, 0.065, 0.128], rim);
        }
      }
      const up = b.pulse ? 0 : 0.34 + 0.66 * (b.windup || 0);
      if (close) {
        // Laces disappear behind the drumhead. Its ring tightens before
        // a strike, in step with the real wind-up.
        const top = ring(0, 0, 0.128, 0.122, 10, a);
        const lo = ring(0, 0, 0.047, 0.092, 10, a);
        for (let i = 0; i < 10; i++) {
          if (depth(top[i][0], top[i][1]) <= 0.031) continue;
          w.line(top[i], lo[(i + 1) % 10], hull[2]);
          w.token(top[i], 'o', rim, hull[1]);
        }
        const radius = 0.097 - up * 0.049;
        w.trace(ring(0, 0, 0.146, radius, 10), b.pulse ? hot : rim);
        if (up > 0.8) w.mark([0, 0, 0.149], '!', hot, hull[2]);
      }
      for (const s of [-1, 1]) {
        const arm = [s * 0.124, 0, 0.114],
          tip = [s * (0.04 + up * 0.111), 0, 0.146 + up * 0.137];
        w.line(arm, tip, rim);
        if (detail) {
          w.line([arm[0] + 0.022, arm[1], arm[2]], [tip[0] + 0.022, tip[1], tip[2]], colour);
          w.prism(...tip, 0.034, 0.032, hull, 8, 0, 0.031);
        }
        if (detail) w.token(arm, 'o', hot, hull[2]);
        if (close) {
          w.mark(arm, 'o', hull[3], iron[2]);
          w.line([arm[0], arm[1], arm[2] + 0.018], [tip[0], tip[1], tip[2] + 0.018], hot);
        }
        w.mark(tip, 'O', hot, hull[1]);
      }
      if (b.pulse) w.mark([0, 0, 0.156], '*', hot, hull[1]);
      break;
    }
  }
  if (close) {
    if (b.chilled) accent([0.043, 0.175, 0.013], '*', 0xc2f5ff, dark);
    if (b.boosted) accent([b.chilled ? 0.106 : 0.043, 0.175, 0.013], '^', 0xff8fd1, dark);
  } else if (b.chilled || b.boosted)
    w.mark([0.043, 0.175, 0.013], b.chilled ? '*' : '^', b.chilled ? 0xc2f5ff : 0xff8fd1, dark);
}
