import { stamp as fieldStamp, renderStamp } from '../../field/ui/stamps.mjs';
import { family, part } from '../catalog.mjs';
import { weaponStamps } from './weapon-stamps.mjs';
import { partStamps } from './part-stamps.mjs';

export function stamp(id, mini = false) {
  const art = weaponStamps[id] ?? partStamps[id];
  return art ? renderStamp(id, mini, art, (family(id) ?? part(id)).color) : fieldStamp(id, mini);
}
