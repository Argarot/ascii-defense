import { RELIC_BONUS } from '@ascii-defense/engine';
import { World } from '../../projection';
import { foundry, light } from './metal';

const { sin, cos, PI, floor, min, max, abs, round } = Math;
const tau = 2 * PI;
const polar = (a, r, z) => [r * cos(a), r * sin(a), z];
const cache = new Map();
export const jewels = ['power', 'range', 'haste'];
export const titles = { power: 'Ember', range: 'Prism', haste: 'Overclock' };
export function benefit(k, mortar = false) {
  const stat = k === 'power' ? 'damage' : k === 'haste' ? 'fire rate' : mortar ? 'blast radius' : 'range';
  return '+' + round(100 * RELIC_BONUS[k]) + '% ' + stat;
}

// A low hexagonal socket and three latches distinguish a relic from
// a weapon carriage. Keep the centre open for the airborne parts.
function socket({ tube, box, mark }, detail) {
  const disc = (z, h, r, material, top = r) =>
    tube([0, 0, z], [0, 0, z + h], r, material, top, 6);
  disc(0, 0.1, 0.427, 'dark', 0.38);
  disc(0.105, 0.042, 0.35, 'silver');
  disc(0.15, 0.049, 0.31, 'body', 0.25);
  disc(0.2, 0.045, 0.21, 'bore');
  disc(0.246, 0.033, 0.156, 'energy');
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + 0.39;
    box(polar(a, 0.324, 0.14), [0.22, 0.14, 0.15], 'steel', 0.22, a);
    if (detail) mark(polar(a, 0.345, 0.23), 'o', 'hot');
  }
}

function gem({ panel, rod }, z, r, h, angle) {
  const tip = [0, 0, z + h], heel = [0, 0, z - h];
  for (let i = 0; i < 5; i++) {
    const a = angle + (tau * i) / 5;
    const p = polar(a, r, z), q = polar(a + tau / 5, r, z);
    panel([p, q, tip], i === 1 || i === 3 ? 'body' : 'energy');
    panel([p, heel, q], 'body');
    rod(p, tip, 0.013, 'hot');
    rod(p, heel, 0.011, 'energy');
  }
}

// Ember hangs inside a split induction furnace. Lift the two jaws
// against the crystal and let the embers drift up from the socket.
function furnace(m, a, detail) {
  const z = 0.816 + 0.132 * sin(a);
  gem(m, z, 0.257, 0.364, a * 0.4);
  for (const s of [-1, 1]) {
    const v = s * (0.34 - 0.037 * sin(a));
    m.box([v * 0.78, 0, 0.39], [0.16, 0.24, 0.43], 'dark', -s * 0.31);
    m.box([v, 0, 0.64], [0.132, 0.201, 0.245], 'copper', -s * 0.15);
    m.box([v, 0, 0.78], [0.1, 0.142, 0.093], 'energy', s * 0.26);
    if (detail) m.rod([v, 0.097, 0.66], [v * 0.77, 0.11, 0.325], 0.019, 'trim');
  }
  for (let i = 0; i < 5; i++) {
    const t = (a / tau + i / 5) % 1;
    m.mark(polar(2.4 * i + t, 0.25 + 0.09 * t, 0.37 + 0.87 * t), t < 0.66 ? '+' : '·', 'hot');
  }
}

// Prism is an open sight. A suspended lens turns on two bearings,
// with small facets orbiting on the other side of the gimbal.
function lens(m, a, detail) {
  const z = 0.838, yaw = 0.56 * sin(a) - 0.4;
  const circle = (u, r) => polar(yaw, cos(u) * r, z + sin(u) * r);
  for (let i = 0; i < 12; i++) {
    const t = (tau * i) / 12, u = t + tau / 12;
    m.rod(circle(t, 0.405), circle(u, 0.405), 0.049, i % 3 ? 'body' : 'silver');
    if (detail) m.rod(circle(t, 0.343), circle(u, 0.343), 0.013, 'energy');
  }
  for (const s of [-1, 1]) {
    m.rod([s * 0.192, 0, 0.15], polar(yaw, s * 0.4, z), 0.049, 'steel');
    m.box(polar(yaw, s * 0.41, z), [0.113, 0.185, 0.13], 'trim', 0, yaw);
    m.box(circle(a + s * PI / 2, 0.413), [0.09, 0.13, 0.102], 'hot', 0, yaw);
  }
  gem(m, z, 0.134, 0.231, a);
}

// Overclock is the only low, wide rotor. Three swept flyweights
// leave open air between them so direction reads in the moving scene.
function flywheel(m, a, detail) {
  const z = 0.705 + 0.068 * cos(3 * a);
  m.tube([0, 0, 0.27], [0, 0, z], 0.085, 'body', 0.127, 6);
  for (let i = 0; i < 3; i++) {
    const t = a + (tau * i) / 3;
    m.rod([0, 0, z], polar(t, 0.356, z), 0.056, 'steel');
    for (let k = 0; k < 3; k++) {
      const u = t - 0.33 * k;
      const p = polar(u, 0.402, z + k * 0.033), q = polar(u - 0.34, 0.4, z + (k + 1) * 0.033);
      m.tube(p, q, 0.105 - k * 0.021, k === 0 ? 'energy' : 'body', 0.087 - k * 0.02, 6);
      if (detail) m.rod(polar(u, 0.42, z + 0.093), polar(u - 0.29, 0.42, z + 0.096), 0.017, 'hot');
    }
  }
  m.tube([0, 0, z - 0.11], [0, 0, z + 0.13], 0.175, 'silver', 0.118, 6);
  m.tube([0, 0, z + 0.132], [0, 0, z + 0.28], 0.118, 'energy', 0.046, 6);
  m.mark([0, 0, z + 0.289], '*', 'hot');
  for (let i = 0; i < 3; i++) {
    const t = -a + i * tau / 3;
    m.rod(polar(t, 0.094, z - 0.19), polar(t, 0.31, z - 0.22), 0.053, 'trim');
    m.tube(polar(t, 0.31, z - 0.22), polar(t + 0.54, 0.31, z - 0.24), 0.056, 'energy', 0.032, 6);
  }
}

// Local discharges share neither a clock edge nor a full-field flash.
// Keep a coherent jagged channel for the strike, then shed sparks.
const camera = new World(2, 2);
const [u0, v0] = camera.screen([0, 0, 0]);
function crackle(key, time, d, phase, size, image) {
  const clock = (time + jewels.indexOf(key) * 1.12) % 7;
  const second = clock >= 3.5;
  const age = second ? clock - 3.5 : clock;
  if (age > 0.61) return image;
  const side = second ? -1 : 1;
  const project = (p) => {
    const [u, v] = camera.screen(p.map((n) => n * size));
    return [(u - u0) * d, (v - v0) * d];
  };
  const start = project(key === 'power' ? [0, 0, 1.12]
    : key === 'range' ? [0, 0, 0.85] : polar(phase, 0.41, 0.76));
  const end = project(key === 'power' ? [side * 0.345, 0, 0.775]
    : key === 'range' ? polar(0.56 * sin(phase) - 0.4, side * 0.41, 0.84)
    : polar(phase - 0.9, 0.54, 1.09));
  const cells = image.cells.slice();
  const ink = light[key];
  // Local sparks sit on the visible side of this relic, behind nearer
  // hardware. Give the overlay the depth of the front of the flywheel.
  const mark = (x, y, ch, fg, bg) =>
    cells.push({ x: floor(x), y: floor(y), ch, fg, bg, depth: size });
  if (age < 0.32) {
    let [x, y] = start;
    for (let n = 1; n <= 6; n++) {
      const t = n / 6;
      const kink = n === 6 ? 0 : (n % 2 ? 0.68 : -0.61) * d;
      const u = start[0] * (1 - t) + end[0] * t + kink * 0.47;
      const v = start[1] * (1 - t) + end[1] * t - kink - sin(t * PI) * d;
      const steps = max(1, Math.ceil(max(abs(u - x), abs(v - y))));
      const ch = (u - x) * (v - y) < 0 ? '╱' : '╲';
      for (let i = 0; i <= steps; i++)
        mark(x + (u - x) * i / steps, y + (v - y) * i / steps, ch, 0xfffff7, age < 0.19 ? ink : undefined);
      x = u;
      y = v;
    }
    mark(x, y, '✧', 0xfffce4, ink);
  }
  for (let i = 0; i < 8; i++) {
    const t = (age - 0.061 - 0.01 * i) / (0.31 + 0.022 * i);
    if (t < 0 || t > 1) continue;
    const u = end[0] + side * t * (2.25 + 1.9 * cos(2.4 * i)) * d;
    const v = end[1] - t * (4.4 + 3 * sin(i * 1.4) - 3 * t) * d;
    mark(u, v, t < 0.28 ? '+' : t < 0.67 ? '•' : '·', t < 0.33 ? 0xfffbec : ink);
  }
  return { ...image, cells };
}

export function artifact(key, time, density) {
  const count = key === 'haste' ? 28 : 56;
  const index = floor(time * 16) % count;
  const id = [key, index, density].join('/');
  const phase = tau * index / count;
  const scale = key === 'haste' ? 1.09 : 1.02;
  if (!cache.has(id)) {
    const m = foundry(key, 'arc', density, 0, scale);
    socket(m, density > 2);
    const draw = { power: furnace, range: lens, haste: flywheel }[key];
    draw(m, phase, density > 2);
    if (cache.size >= 168) cache.delete(cache.keys().next().value);
    cache.set(id, { cells: m.finish(), height: 0 });
  }
  return crackle(key, time, density, phase, scale, cache.get(id));
}

// Ground conduits are permanent. Only the inspected network gets
// corner marks and bright contacts. Preserve the biome under it.
function corners(fx, site, ink, size, lit) {
  const width = lit ? 0.24 : 0.13;
  const n = fx.d * 3;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const u = size - (width * i) / n;
      fx.under([site.x + a * u, site.y + b * size, site.z + 0.04], '─', ink, lit ? ink : undefined);
      fx.under([site.x + a * size, site.y + b * u, site.z + 0.04], '/', ink, lit ? ink : undefined);
    }
  }
}

export function network(fx, land, frame, focus, time) {
  const { sites } = land;
  const selected = sites[frame.relics[focus]];
  if (selected) {
    const ink = light[focus];
    for (const p of sites) {
      if (abs(p.x - selected.x) > 1 || abs(p.y - selected.y) > 1) continue;
      if (p.terrain !== 'rough' && p.terrain !== 'ready') continue;
      const lit = p === selected || frame.guns.some((g) => g.cell === p.id && g.relics.includes(focus));
      corners(fx, p, ink, 0.466, lit);
    }
  }
  for (const gun of frame.guns) {
    const s = sites[gun.cell];
    for (const key of gun.relics) {
      const r = sites[frame.relics[key]];
      const lit = selected ? key === focus : gun.cell === focus || gun.kind === focus;
      const colour = light[key];
      const ink = lit ? colour : fx.mix(0x284452, colour, 0.74);
      const dist = Math.hypot(s.x - r.x, s.y - r.y);
      const start = 0.26 / dist, stop = 1 - 0.235 / dist;
      const port = (f) => [
        r.x + (s.x - r.x) * f,
        r.y + (s.y - r.y) * f,
        r.z + (s.z - r.z) * f + 0.103 + 0.046 * sin(PI * f),
      ];
      const n = round(16 * fx.d * dist);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = port(start + t * (stop - start));
        fx.under([p[0], p[1], p[2] - 0.061], '─', 0x304156, 0x101a2c);
        fx.under(p, '·', ink, ink);
      }
      const t = (0.5 * time + r.id * 0.36) % 1;
      fx.under(port(start + t * (stop - start)), '◆', 0xfffbee, ink);
    }
  }
}

// Small inlaid pins on the exposed forward rim carry the actual stack
// even when short or steep wires disappear behind the machines.
export function pins(fx, s, gun, focus) {
  const d = fx.d;
  const [x, y] = fx.screen([s.x, s.y, s.z]);
  const span = max(1, round(0.65 * d));
  gun.relics.forEach((key, i) => {
    const cx = round(x + (i - (gun.relics.length - 1) * 0.5) * 2 * d);
    const cy = round(y + 2 * d);
    const colour = light[key];
    for (let n = -span; n <= span; n++) {
      const h = min(span - abs(n), round(d * 0.46));
      for (let v = -h; v <= h; v++) {
        const rim = abs(v) === h;
        // The front lip is just ahead of the carriage. Pins are hardware,
        // never hit feedback over an enemy or a neighbouring tower.
        fx.back.push({
          x: cx + n, y: cy + v, ch: rim ? '─' : '◆',
          depth: fx.depth(s.x, s.y, s.z) + 0.48,
          fg: rim ? 0x192437 : key === focus ? 0xffffff : colour,
          bg: rim ? 0x192437 : colour,
        });
      }
    }
  });
}
