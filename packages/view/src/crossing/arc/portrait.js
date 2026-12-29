import { Sheet } from '../glyphs';
import { relief } from './characters/relief';

// Close forecast pennants have enough space to show the very same hardware
// as the moving column. Measure the whole hull including the shield halo.
export function modelPortrait(body) {
  const pose = { i: 40, j: 40, u: 40.5, v: 40.5, body: { ...body, distance: 0 } };
  const { cells } = relief([pose], 0, false, 'machine', []);
  const parts = [...cells.values()];
  const xs = parts.map(p => p.x);
  const ys = parts.map(p => p.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const sheet = new Sheet(Math.max(...xs) - left + 3, Math.max(...ys) - top + 1);
  for (const p of parts) sheet.put(1 + p.x - left, p.y - top, p.ch, p.fg, p.bg);
  return sheet;
}
