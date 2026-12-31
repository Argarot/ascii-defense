import { families as kinetic } from './weapons/kinetic.mjs';
import { families as industry } from './weapons/industry.mjs';
import { families as wild } from './weapons/wild.mjs';
import { families as signal } from './weapons/signal.mjs';
import { families as space } from './weapons/space.mjs';

export const families = [...kinetic, ...industry, ...wild, ...signal, ...space];
export const parts = families.flatMap(f => f.parts.map(p => ({ ...p, family: f.id })));
export const builds = families.flatMap(f => f.builds.map((pair, i) => ({
  ...pair, id: f.id + (i + 1), family: f.id, parts: f.parts.slice(2*i, 2*i+2).map(p => p.id),
})));
const weapons = new Map(families.map(f => [f.id, f]));
const components = new Map(parts.map(p => [p.id, p]));
export const family = id => weapons.get(id);
export const part = id => components.get(id);
