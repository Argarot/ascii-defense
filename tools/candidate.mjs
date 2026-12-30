// Build from this checkout and serve the Pages layout until Ctrl+C.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { describeBuild } from './release-info.mjs';

export function previewHost({ lan, address }, interfaces = networkInterfaces) {
  if (!lan) {
    if (address !== undefined) throw new Error('Choosing a network address requires --lan.');
    return '127.0.0.1';
  }
  // Never bind every interface. A VPN or VM can have its own private address.
  const hosts = new Set(Object.values(interfaces()).flat().filter(ip =>
    ip?.family === 'IPv4' && !ip.internal && /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(ip.address),
  ).map(ip => ip.address));
  if (!hosts.size) throw new Error('No private IPv4 address found. Check your Wi-Fi connection.');
  if (address && hosts.has(address)) return address;
  if (address === undefined && hosts.size === 1) return [...hosts][0];
  throw new Error('Select your trusted Wi-Fi address with --lan --address <IP> from ' + [...hosts].join(', '));
}

function checkout() {
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], { encoding: 'utf8' }).trim();
  const revision = git('rev-parse', 'HEAD');
  const dirty = Boolean(git('status', '--porcelain', '--untracked-files=normal'));
  return { revision, dirty };
}

export function candidateInfo(before, after, html) {
  assert.equal(before.revision, after.revision, 'HEAD changed during the build. Run npm run candidate again.');
  const info = describeBuild(before.revision, html);
  return before.dirty || after.dirty ? { ...info, revision: null } : info;
}

export async function verifyCandidate(origin, info, html, bundle, request = fetch) {
  const url = new URL('/ascii-defense/?seed=1', origin);
  url.searchParams.set('cb', info.revision || 'dirty-' + basename(info.entry));
  async function get(path) {
    const response = await request(new URL(path, url), { redirect: 'error', signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 200, 'Could not load ' + path);
    return response;
  }
  const page = await get(url);
  assert((await page.text()) === html, 'Preview HTML changed');
  const metadata = await get('build-info.json');
  assert.deepEqual(await metadata.json(), info, 'Preview metadata changed');
  const script = await get(info.entry);
  assert(bundle.equals(Buffer.from(await script.arrayBuffer())), 'Preview entry bundle changed');
  return url.href;
}

async function run() {
  const { values } = parseArgs({ options: { lan: { type: 'boolean' }, address: { type: 'string' } } });
  const host = previewHost(values);
  if (!process.env.npm_execpath) throw new Error('Start this preview with npm run candidate.');
  if (values.lan) console.warn('Anyone who can reach ' + host + ' can open this preview. Use trusted Wi-Fi only.');
  const before = checkout();
  execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], { stdio: 'inherit' });
  const html = readFileSync('dist/index.html', 'utf8');
  const info = candidateInfo(before, checkout(), html);
  const bundle = readFileSync('dist/' + info.entry.slice('/ascii-defense/'.length));
  writeFileSync('dist/build-info.json', JSON.stringify(info) + '\n');
  const { preview } = await import('vite');
  const server = await preview({
    root: 'packages/app', logLevel: 'error',
    preview: { host, port: 0, cors: false, headers: { 'Cache-Control': 'no-store' } },
  });
  try {
    const origin = 'http://' + host + ':' + server.httpServer.address().port;
    const url = await verifyCandidate(origin, info, html, bundle);
    console.log('Build', info.revision || 'DIRTY working tree, revision unverified', info.entry);
    console.log('Play', url);
    console.log('Stop with Ctrl+C before rebuilding.');
  } catch (error) {
    await server.close();
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
