/** node tools/crossing-footprint.mjs [seed count, default 200] */
import { buildSync } from 'esbuild';

const count = Number(process.argv[2] ?? 200);
if (!Number.isSafeInteger(count) || count < 1) {
  console.error('Usage: node tools/crossing-footprint.mjs [positive integer seed count]');
  process.exit(1);
}

// Bundle the same headless generator, projection and camera as the browser.
const bundle = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { BASE_RANGE, TileLibrary, generateIsland, generateCellIsland } from '@ascii-defense/engine';
      export { default as tiles } from '@ascii-defense/content/assets/tiles/library.json';
      export { Landscape } from './packages/view/src/crossing/landscape';
      export { GW, GH } from './packages/view/src/crossing/glyphs';
      export { islandBounds, fitIsland } from './packages/view/src/crossing/CrossingView';
    `,
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { BASE_RANGE, TileLibrary, generateIsland, generateCellIsland, tiles, Landscape, GW, GH, islandBounds, fitIsland } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const library = new TileLibrary(tiles.tiles);
// #board CSS dimensions at 1180x820, 820x1180 and 1440x900, before reserving the 45px dock.
const boards = [[884, 750], [820, 800], [1109, 830]];
const mean = values => (values.reduce((sum, n) => sum + n, 0) / values.length).toFixed(2);
function median(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  return ((sorted[Math.floor((values.length - 1) / 2)] + sorted[Math.floor(values.length / 2)]) / 2).toFixed(2);
}

function measure(map) {
  const land = new Landscape(map);
  const bounds = islandBounds(land);
  // Each shared road centre counts once per approach. Ignore the Core.
  const roads = map.routes.flat().filter(cell => cell !== map.core);
  const ready = [], rough = [];
  let surface = 0, buildable = 0, useful = 0;
  for (const site of land.sites) {
    // Ground ownership already excludes sea, cliffs and hidden terrain.
    const area = land.cells[site.id].length * GW * GH;
    surface += area;
    if (site.terrain !== 'ready' && site.terrain !== 'rough') continue;
    buildable += area;
    const score = roads.filter(id => {
      const p = land.sites[id];
      return (site.x - p.x) ** 2 + (site.y - p.y) ** 2 <= BASE_RANGE ** 2;
    }).length;
    if (site.terrain === 'ready') {
      ready.push(score);
      if (score > 0) useful += area;
    } else rough.push(score);
  }
  const best = Math.max(0, ...ready);
  return {
    fractions: boards.map(([w, h]) => {
      const percent = fitIsland(bounds, w, h - 45) ** 2 * 100 / (w * h);
      return [surface, buildable, useful].map(area => area * percent);
    }),
    useful: ready.filter(score => score > 0).length,
    near: ready.filter(score => score > 0 && score * 10 >= best * 9).length,
    roughBetter: Math.max(0, ...rough) > best,
    steps: map.routes.map(route => route.length - 1),
  };
}

console.log('Seeds 0–' + (count - 1) + '. Useful = ready with an active road centre in base range (' + BASE_RANGE + ').');
console.log('Area = % of the whole field including the dock at fit, mean / median. Path lengths in steps. Near best = at least 90% of best ready coverage.');
for (const [label, generate] of [['Tiles', seed => generateIsland(seed, library)], ['Cells', generateCellIsland]]) {
  const rows = Array.from({ length: count }, (_, seed) => measure(generate(seed)));
  console.log('\n' + label + ' | Board | All ground | Ready + rough | Useful ready');
  for (const [index, [w, h]] of boards.entries()) {
    const stats = [0, 1, 2].map(metric => {
      const values = rows.map(row => row.fractions[index][metric]);
      return mean(values) + ' / ' + median(values);
    });
    console.log([label, w + 'x' + h, ...stats].join(' | '));
  }
  console.log('Mean useful sites', mean(rows.map(row => row.useful)), '· Near best', mean(rows.map(row => row.near)),
    '· Best rough beats best ready', rows.filter(row => row.roughBetter).length + '/' + count,
    '· Mean paths A/B', [0, 1].map(i => mean(rows.map(row => row.steps[i]))).join(' / '));
}
