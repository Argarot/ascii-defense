// Stamp CI's one production build and check that same build before and after deploy.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const file = 'dist/build-info.json';
export function gameEntry(html) {
  const modules = [...html.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/g)];
  assert.equal(modules.length, 1, 'Expected one game entry point');
  const entry = modules[0][1];
  assert.match(entry, /^\/ascii-defense\/build\/[\w.-]+\.js$/);
  return entry;
}

export function describeBuild(revision, html) {
  assert.match(revision, /^[a-f0-9]{40}$/);
  return { revision, entry: gameEntry(html) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const expected = describeBuild(process.argv[2], readFileSync('dist/index.html', 'utf8'));
  writeFileSync(file, JSON.stringify(expected) + '\n');
  console.log('Release', expected);
}

export async function verifyRelease(page, revision = process.env.EXPECT_RELEASE, metadata = () => JSON.parse(readFileSync(file, 'utf8'))) {
  if (!revision) return;
  const expected = metadata();
  assert.equal(expected.revision, revision, 'Wrong CI artifact');
  const moduleUrl = await page.locator('script[type=module][src]').first().getAttribute('src');
  assert.equal(moduleUrl, expected.entry, 'Served HTML references a different game bundle');
  const url = new URL('build-info.json', page.url());
  url.searchParams.set('cb', revision);
  const response = await page.request.get(url.href);
  assert.equal(response.status(), 200, 'Missing release metadata');
  assert.deepEqual(await response.json(), expected, 'Stale or incorrect deployment');
  console.log('Verified release', revision, moduleUrl);
}
