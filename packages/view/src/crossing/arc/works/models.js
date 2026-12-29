import { foundry } from './metal';
import { cannon, gun, mortar } from './ballistics';
import { pump } from './water';
import { laser, missile } from './launch';
import { frost, tesla } from './radial';
import { TOWERS } from '@ascii-defense/engine';

const weapons = { gun, mortar, laser, tesla, frost, missile, cannon, pump };
export const kinds = Object.keys(weapons);
const cache = new Map();
export const size = 0.735;
// Idle sweep only applies to tracking mounts at rest. No offset on a
// firing tick, no drift from the chosen facing on fixed mounts.
export function sweep(kind, seconds) {
  const a = seconds * Math.PI / 7;
  if (kind === 'gun') return 0.73 * Math.sin(4 * a);
  if (kind === 'cannon') return 0.42 * Math.sin(2 * a);
  if (kind === 'missile') return 0.52 * Math.sin(2 * a);
  return 0;
}

// Stagger idle parts independently of aim and recoil.
const periods = { gun: 3, mortar: 1.5, laser: 3, tesla: 2, frost: 3, missile: 6, cannon: 3, pump: 2 };
function carriage({ box, tube, mark, rod }, branch, style, high, density) {
  const rail = style === 'forge' ? 'trim' : 'silver';
  const ring = (z, h, r, m, end = r) => tube([0, 0, z], [0, 0, z + h], r, m, end, 8);
  ring(-high, 0.09, 0.48, 'dark', 0.46);
  if (branch) ring(-high + 0.08, 0.11, 0.434, 'body', 0.43);
  ring(-0.117, 0.084, 0.43, 'steel', 0.41);
  ring(-0.033, 0.033, 0.39, rail);
  if (density === 6) {
    // A toothed traverse ring inside the fixed retaining clamps. A second
    // band of inset vents on the deep skirt belongs to specialised towers.
    ring(-0.009, 0.018, 0.359, 'dark');
    ring(0.009, 0.012, 0.301, 'steel');
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12;
      const u = Math.cos(a), v = Math.sin(a);
      mark([u * 0.334, v * 0.334, 0.012], k % 3 ? '·' : '+', rail);
      if (branch && k % 6 !== 3) mark([u * 0.435, v * 0.435, -0.172], '|', 'bore');
    }
  }
  // A heavy carriage sits one course higher. Lugs and running lights
  // are fixed to the ground even while the head traverses.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4,
      u = Math.cos(a),
      v = Math.sin(a);
    box([u * 0.4, v * 0.4, -high * 0.59], [0.18, 0.19, high * 0.82], 'dark', 0, a);
    box([u * 0.41, v * 0.41, -high * 0.23], [0.17, 0.186, 0.055], branch ? rail : 'steel', 0, a);
    if (density > 2) mark([u * 0.43, v * 0.43, -high * 0.23 + 0.039], 'o', 'silver');
    if (density === 6) {
      const z = -high * 0.23 + 0.034;
      tube([u * 0.43, v * 0.43, z], [u * 0.43, v * 0.43, z + 0.04], 0.054, 'dark', 0.043, 6);
      mark([u * 0.43, v * 0.43, z + 0.044], '+', 'trim');
    }
  }
  if (branch)
    for (const s of [-1, 1]) rod([0.04 * s, 0.408, -0.162], [0.11 * s, 0.408, -0.162], 0.03, 'amber');
}
export function model(kind, branch, style, angle, kick, time, density, charge = 0) {
  const radial = kind === 'tesla' || kind === 'frost';
  const bearing = radial ? 0 : Math.round((angle * 128) / Math.PI);
  const t = Math.floor(time * 12 + kinds.indexOf(kind) / 6) % (periods[kind] * 12);
  const recoil = Math.round(kick * 12);
  const key = [kind, branch, style, bearing, recoil, t, density, charge].join('/');
  if (cache.has(key)) return cache.get(key);
  const scale = kind === 'missile' ? 0.84 : size;
  const machine = foundry(kind, style, density, 0, scale);
  const height = branch ? 0.3 : 0.2,
    detail = density > 2;
  carriage(machine, branch, style, height, density);
  machine.rotate((bearing * Math.PI) / 128);
  const tip = machine
    .orient(weapons[kind]({
      ...machine, style, detail, close: density === 6, kick: recoil / 12, time: t / 12, branch, charge,
    }))
    .map((v) => v * scale);
  const value = machine.finish(height * scale, tip);
  if (cache.size >= 120) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}
export function branchAt(kind, n) {
  return TOWERS[kind].branches[n - 1]?.id ?? null;
}
