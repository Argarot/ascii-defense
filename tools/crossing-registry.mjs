// Smoke-test the production bundle against the authored roster. This also
// catches an old Pages bundle, where looking only at the DOM could pass.
import { buildSync } from 'esbuild';

buildSync({
  entryPoints: ['packages/engine/src/crossing/towers.ts'],
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-registry.mjs',
});
export const { PLAYABLE_TOWERS, TOWERS } = await import('../node_modules/.cache/lab/crossing-registry.mjs');
