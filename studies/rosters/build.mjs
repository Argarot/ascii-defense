// Inline the four trials and their small replay index. No screen or training during Pages builds.
import { buildSync } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { argv } from 'node:process';
const root = 'studies/rosters/';
const dir = argv.includes('--pages') ? 'dist/rosters/' : 'out/rosters/';
mkdirSync(dir, { recursive: true });
const js = buildSync({
  entryPoints: [root + 'play.mjs'],
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
  bundle: true,
}).outputFiles[0].text;
const html = readFileSync(root + 'index.html', 'utf8').replace(
  '<!--SCRIPT-->',
  () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
);
writeFileSync(dir + (argv.includes('--pages') ? 'index.html' : 'play.html'), html);
