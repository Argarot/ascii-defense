import { hills } from './land';

const profile = { coastalScale: 0.73, pit: (p) => p.salt < 0.2 };

// The live island and the worker must agree on every height and crater.
export function meadow(base, density) {
  return hills(base, 'meadow', 'mixed', density, true, false, true, profile);
}
