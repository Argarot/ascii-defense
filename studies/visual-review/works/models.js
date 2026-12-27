import { foundry } from './metal';
import { gun, mortar } from './ballistics';
import { laser, missile } from './launch';
import { frost, tesla } from './radial';
import { TOWERS } from '../../../packages/engine/src/crossing/towers';

const weapons = { gun, mortar, laser, tesla, frost, missile };
export const kinds = Object.keys(weapons);
const cache = new Map();
export const size = 0.735;
// Only animate the idle part at a low rate. Recoil and tracking use
// the shot clock independently. Stagger the six idle cycles.
const periods = { gun: 3, mortar: 1.5, laser: 3, tesla: 2, frost: 3, missile: 6 };
function carriage({ box, tube, mark, rod }, branch, style, high, detail) {
  const rail = style === 'forge' ? 'trim' : 'silver';
  const ring = (z, h, r, m, end = r) => tube([0, 0, z], [0, 0, z + h], r, m, end, 8);
  ring(-high, 0.09, 0.48, 'dark', 0.46);
  if (branch) ring(-high + 0.08, 0.11, 0.434, 'body', 0.43);
  ring(-0.117, 0.084, 0.43, 'steel', 0.41);
  ring(-0.033, 0.033, 0.39, rail);
  // A heavy carriage sits one course higher. Lugs and running lights
  // are fixed to the ground even while the head traverses.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4,
      u = Math.cos(a),
      v = Math.sin(a);
    box([u * 0.4, v * 0.4, -high * 0.59], [0.18, 0.19, high * 0.82], 'dark', 0, a);
    box([u * 0.41, v * 0.41, -high * 0.23], [0.17, 0.186, 0.055], branch ? rail : 'steel', 0, a);
    if (detail) mark([u * 0.43, v * 0.43, -high * 0.23 + 0.039], 'o', 'silver');
  }
  if (branch)
    for (const s of [-1, 1]) rod([0.04 * s, 0.408, -0.162], [0.11 * s, 0.408, -0.162], 0.03, 'amber');
}
export function model(kind, branch, style, angle, kick, time, density) {
  const radial = kind === 'tesla' || kind === 'frost';
  const bearing = radial ? 0 : Math.round((angle * 128) / Math.PI);
  const t = Math.floor(time * 8 + kinds.indexOf(kind) / 6) % (periods[kind] * 8);
  const recoil = Math.round(kick * 12);
  const key = [kind, branch, style, bearing, recoil, t, density].join('/');
  if (cache.has(key)) return cache.get(key);
  const machine = foundry(kind, style, density, 0, size);
  const height = branch ? 0.3 : 0.2,
    detail = density > 2;
  carriage(machine, branch, style, height, detail);
  machine.rotate((bearing * Math.PI) / 128);
  const tip = machine
    .orient(weapons[kind]({ ...machine, style, detail, kick: recoil / 12, time: t / 8, branch }))
    .map((v) => v * size);
  const value = { tip, height: height * size, cells: machine.finish() };
  if (cache.size >= 120) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}
export function branchAt(kind, n) {
  return TOWERS[kind].branches[n - 1]?.id ?? null;
}
