import type { Gun } from '@ascii-defense/engine';
import { mix } from '../glyphs';
import type { Site } from '../landscape';
import { gunner } from '../machines';
import { depth, ring, type World, type Paint, type Point } from '../projection';

const { sin, cos, exp } = Math;
const deck: Paint = [0x213549, 0x233e51, 0x0d192a, 0x90a9b9, 0x446377];
const bronze: Paint = [0x985e37, 0x834331, 0x3c2429, 0xffca75, 0xc27a44];
const ruby: Paint = [0xb54b40, 0x7c3738, 0x421f32, 0xff9c6a, 0xd76148];
const jade: Paint = [0x2d8b73, 0x15705d, 0x183449, 0x82ffaf, 0x399883];
const ink = 0x091528,
  white = 0xfaffff,
  ice = 0x75efff,
  arc = 0xc69aff;

/** Each weapon returns its actual emission point on the same grid as its targets.
 * Retain the Gunner for pre-roster replays. */
export function turret(w: World, site: Site, gun: Gun, age: number, ms: number): Point {
  const { x, y, z } = site;
  const { kind, branch, angle } = gun;
  if (!kind || kind === 'gun') return gunner(w, site, gun, age, gun.relics.length > 0);

  const h = z + (branch ? 0.21 : 0.15);
  const kick = exp(-age * 0.64);
  const beat = ms * 0.003 + site.id;
  const c = cos(angle),
    s = sin(angle);
  const aim = (d: number, side: number, height: number): Point => [
    x + d * c - side * s,
    y + d * s + side * c,
    h + height,
  ];
  w.prism(x, y, z, 0.37, h - z, deck, kind === 'missile' ? 4 : 8, 0, 0.31);
  if (gun.relics.length) w.trace(ring(x, y, h, 0.31, 8), white);

  if (kind === 'frost') {
    // A suspended ice crystal with a crown that opens on discharge.
    const shards = branch === 'shards';
    const lift = 0.04 * sin(beat) + 0.095 * kick;
    const tip: Point = [x, y, h + lift + (branch === 'deep' ? 0.88 : 0.65)];
    const waist = ring(x, y, h + lift + 0.34, branch === 'deep' ? 0.225 : 0.16, 4, 0.15);
    for (const p of ring(x, y, h + 0.23, 0.31 + kick * 0.07, shards ? 8 : 4, 0.18)) {
      w.line([x, y, h], p, 0x429ab9);
      w.token(p, shards ? '*' : '+', ice, ink);
    }
    for (let i = 0; i < 2; i++) {
      const a = waist[i],
        b = waist[(i + 3) % 4];
      w.poly([a, b, [x, y, h]], i ? 0x155078 : 0x2089a2);
      w.poly([a, b, tip], i ? 0x4ebedc : 0xcafaff);
      w.line(a, tip, white);
      w.line(a, [x, y, h], ice);
    }
    w.token(tip, '*', white, 0x339abe);
    return tip;
  }
  if (kind === 'tesla') {
    // Tapered insulators and a travelling charge on the windings.
    const count = branch === 'surge' ? 5 : 3;
    const tip: Point = [x, y, h + count * 0.119 + 0.25];
    w.line([x, y, h], tip, white);
    for (let i = 0; i < count; i++) {
      const hot = 0.5 + sin(beat * 2 - i) * 0.5;
      w.plate(x, y, h + 0.07 + i * 0.119, 0.244 - i * 0.027, 0x422763, mix(0x9358bb, arc, hot), 8);
    }
    for (let i = 0; i < count; i++) {
      w.token([x, y + 0.08, h + 0.07 + i * 0.119], '|', mix(arc, white, 0.5 + 0.5 * sin(beat - i)));
    }
    if (branch === 'relay') {
      for (const side of [-1, 1]) {
        const fork: Point = [x + side * 0.24, y, tip[2] + 0.11];
        w.line([x, y, tip[2] - 0.13], fork, arc);
        w.token(fork, 'o', white, 0x9348f0);
      }
    } else w.plate(...tip, 0.155, 0x803ec2, arc, 8);
    w.token(tip, age < 2 ? '*' : 'O', white, 0x9348f0);
    return tip;
  }
  if (kind === 'mortar') {
    // Slung howitzer. Two offset hoops expose the black face of the bore.
    const wide = branch === 'wide';
    const r = wide ? 0.312 : 0.23;
    const tip = aim(0.21 - kick * 0.07, 0, (branch === 'siege' ? 0.78 : 0.59) - kick * 0.12);
    w.prism(x, y, h, 0.265, 0.24, bronze, 8);
    for (const f of [0.55, 1]) {
      const p = aim((0.21 - kick * 0.07) * f, 0, (tip[2] - h) * f - 0.14);
      w.prism(...p, r * 0.9, 0.14, bronze, 8, 0, r);
    }
    w.plate(...tip, r * 0.69, ink, 0x562f26, 8);
    w.token(tip, age < 2 ? '*' : 'o', mix(0x7d4c36, white, kick), mix(ink, 0xff8620, kick));
    return tip;
  }
  if (kind === 'missile') {
    // Box launchers tilt into the firing direction. Each tube has its own cap.
    const cluster = branch === 'cluster',
      heavy = branch === 'warhead';
    w.prism(x, y, h, 0.18, 0.19, deck);
    const rack = aim(0, 0, 0.16 - 0.08 * kick);
    const span = cluster ? 0.39 : 0.29;
    w.prism(...rack, 0.245, 0.31, ruby, 4, angle, 0.245, span);
    for (const side of [-1, 1]) {
      // Reinforcing ribs on the exposed faces.
      const front = depth(c, s) > 0 ? 0.245 : -0.245;
      const near = depth(-s, c) > 0 ? span : -span;
      for (const [d, offset] of [
        [front, side * span * 0.65],
        [side * 0.145, near],
      ]) {
        const base = aim(d, offset, 0.18 - 0.08 * kick);
        w.line(base, [base[0], base[1], base[2] + 0.21], ruby[3]);
      }
    }
    const tip = aim(0.15, 0, 0.51 - 0.08 * kick);
    for (const d of heavy ? [0] : [-0.125, 0.125]) {
      for (const side of cluster ? [-0.245, 0, 0.245] : [-0.145, 0.145]) {
        const cap = aim(d, side, 0.48 - 0.08 * kick);
        if (heavy) w.prism(...cap, 0.118, 0.17, ruby, 6, 0, 0.07);
        w.token([cap[0], cap[1], cap[2] + (heavy ? 0.17 : 0)], heavy ? 'O' : '^', white, ink);
      }
    }
    if (age < 2) w.token(tip, '*', white, 0xff6331);
    return tip;
  }

  // Laser. Twin rails focus into a bright moving aperture.
  const reach = branch === 'focus' ? 0.81 : 0.62;
  const tip = aim(reach, 0, 0.38);
  const rails = () => {
    for (const side of [-1, 1]) {
      const width = branch === 'sweep' ? 0.24 : 0.105;
      const end = aim(reach - 0.08, width * side, 0.38);
      w.line(aim(0, side * 0.13, 0.38), end, jade[3]);
      w.line(end, tip, white);
      if (branch === 'sweep') w.token(end, '+', jade[3], ink);
    }
    if (branch === 'focus') w.line(aim(0.15, 0, 0.38), tip, 0x49e28c, '=');
    w.token(tip, age < 2 ? '*' : 'O', white, 0x169b65);
  };
  if (depth(c, s) < 0) rails();
  w.prism(x, y, h, 0.22, 0.44, jade, 6, angle, 0.165);
  w.token(aim(-0.07, 0, 0.46), '+', white, ink);
  if (depth(c, s) >= 0) rails();
  return tip;
}
