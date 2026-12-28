/** A translated formation, a sequence of recharge ticks and a fractional
 * reload can all drift either side of an exact boundary. Snap
 * the difference at comparisons only, preserving all other fractions.
 * Even the smallest squared-distance step is 1 / 500^2 = 0.000004. */
export function delta(a: number, b: number): number {
  const d = a - b;
  return Math.abs(d) < 1e-9 ? 0 : d;
}
