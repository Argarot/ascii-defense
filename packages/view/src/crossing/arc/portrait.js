import { Sheet } from '../glyphs';
import { relief } from './characters/relief';

// Close forecast pennants have enough space to show the very same hardware
// as the moving column. Measure the whole hull including the shield halo.
export function modelPortrait(body, dense = false) {
  // Show the hinge open at a bend. Its dark closed plates disappear
  // against the navy sidebar and hide the vulnerable centre.
  const bend = dense && body.kind === 'hinge';
  const pose = { i: 40, j: 40, u: 40.5, v: 40.5,
    body: { ...body, open: bend || body.open, distance: 0 } };
  // The forecast HUD fits a three-glyph projection without cropping the
  // shield or drummer. Board pennants keep their original compact model.
  const { cells } = relief([pose], 0, bend ? 2 : dense, 'machine', [], dense ? 3 : 2);
  const parts = [...cells.values()];
  const xs = parts.map(p => p.x);
  const ys = parts.map(p => p.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const sheet = new Sheet(Math.max(...xs) - left + 3, Math.max(...ys) - top + 1);
  for (const p of parts) sheet.put(1 + p.x - left, p.y - top, p.ch, p.fg, p.bg);
  return sheet;
}
