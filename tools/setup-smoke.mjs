// Confirm a local production build serves real files under the Pages prefix.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preview } from 'vite';
import { gameEntry } from './release-info.mjs';

const pin = readFileSync('.nvmrc', 'utf8').trim();
const npm = /^npm\/([^ ]+)/.exec(process.env.npm_config_user_agent)?.[1];
assert.equal(process.versions.node, pin, 'Select Node ' + pin + ' from .nvmrc');
assert.match(npm ?? '', /^10\./, 'Run npm run smoke:setup with npm 10');

const base = '/ascii-defense/';
const server = await preview({
  root: 'packages/app',
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
try {
  const home = new URL(server.resolvedUrls.local[0]);
  assert.equal(home.pathname, base);
  async function check(path, type) {
    const response = await fetch(new URL(path, home), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type') ?? '', type, 'Unexpected content type for ' + path);
    const data = Buffer.from(await response.arrayBuffer());
    const file = 'dist/' + (path.slice(base.length) || 'index.html');
    assert.ok(data.length && data.equals(readFileSync(file)), 'Preview differs from ' + file);
    return data.toString('utf8');
  }
  const html = await check(base, /^text\/html\b/i);
  const entry = gameEntry(html);
  await check(entry, /^(?:application|text)\/javascript\b/i);
  const glyphs = await check(base + 'assets/glyphset-spleen.json', /^application\/json\b/i);
  assert.ok(JSON.parse(glyphs).codepoints?.length, 'Expected a populated glyph atlas');
  console.log('Verified', process.platform, 'Node', pin, 'npm', npm, base, entry, 'and glyph atlas');
} finally {
  await server.close();
}
