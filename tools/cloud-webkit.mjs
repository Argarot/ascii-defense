// Debian 13 Cloud images can lack WebKit libraries and have no root access.
// Only setup fetches files. A normal launch must work from the restored cache.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, linkSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Package hashes from Debian's signed trixie 13.8 amd64 index. Pin the
// extracted shared objects as well, so a stale cache cannot pass verification.
const libraries = JSON.parse(readFileSync(new URL('./cloud-webkit.json', import.meta.url)));
const headless = ['libharfbuzz-icu.so.0', 'libhyphen.so.0', 'libGLESv2.so.2'];

function verify(data, digest, name) {
  if (createHash('sha256').update(data).digest('hex') !== digest)
    throw new Error('SHA-256 mismatch for ' + name);
}

function fetchLibrary(name) {
  const { path, packageSha256 } = libraries[name];
  const maxBuffer = 32 * 1024 * 1024;
  const deb = execFileSync('curl', ['-fsS', '--retry', '2', '--max-time', '60',
    'https://deb.debian.org/debian/' + path], { maxBuffer });
  verify(deb, packageSha256, path);
  // Read one file to stdout. Never unpack a package tree or run maintainer scripts.
  const input = execFileSync('dpkg-deb', ['--fsys-tarfile', '-'], { input: deb, maxBuffer });
  return execFileSync('tar', ['-xOf', '-', '--wildcards',
    './usr/lib/x86_64-linux-gnu/' + name + '*'], { input, maxBuffer });
}

function publish(file, data) {
  // An interrupted or concurrent setup must not leave a partial library.
  const temp = mkdtempSync(join(dirname(file), '.install-'));
  try {
    const staged = join(temp, 'library');
    writeFileSync(staged, data);
    try { linkSync(staged, file); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

export function prepareLibraries(root, system, fetch) {
  const cache = new Map();
  for (const variant of ['minibrowser-gtk', 'minibrowser-wpe']) {
    const names = variant === 'minibrowser-gtk' ? Object.keys(libraries) : headless;
    for (const name of names) {
      const file = join(root, variant, 'sys/lib', name);
      if (!existsSync(file)) {
        if (system.has(name)) continue;
        if (!fetch) throw new Error('Missing ' + name + '. Run sh tools/cloud.sh setup.');
        const data = cache.get(name) ?? fetch(name);
        verify(data, libraries[name].librarySha256, name);
        publish(file, data);
      }
      const data = readFileSync(file);
      verify(data, libraries[name].librarySha256, file);
      cache.set(name, data);
    }
  }
}

function checkRuntime(root) {
  // Match MiniBrowser's own loader paths. Playwright normally looks up GLES
  // only in the system cache, which cannot see a browser-local copy.
  const env = { ...process.env, LC_ALL: 'C', LD_LIBRARY_PATH: join(root, 'lib') + ':' + join(root, 'sys/lib') };
  const files = ['bin', 'lib', 'sys/lib'].flatMap(dir =>
    readdirSync(join(root, dir)).filter(name => dir === 'bin' || name.includes('.so'))
      .map(name => join(root, dir, name)));
  const result = execFileSync('ldd', files, { env, encoding: 'utf8' });
  const missing = result.split('\n').filter(line => line.includes('not found'));
  if (missing.length) throw new Error('Missing WebKit dependencies ' + missing.join(', '));
  execFileSync('python3', ['-c', [
    'from ctypes import CDLL',
    'CDLL("libGLESv2.so.2").glGetString',
    'CDLL("libx264.so.164").x264_param_default',
  ].join('\n')], { env });
}

function localRuntime(webkit, install) {
  if (process.env.ASCII_CLOUD_WEBKIT !== '1') return;
  const system = new Set(execFileSync('/sbin/ldconfig', ['-p'], { encoding: 'utf8' })
    .split('\n').map(line => line.trim().split(' ')[0]));
  if (Object.keys(libraries).every(name => system.has(name))) return;
  const path = webkit.executablePath();
  if (path !== join(process.env.PLAYWRIGHT_BROWSERS_PATH, 'webkit-2336/pw_run.sh'))
    throw new Error('Unexpected WebKit revision. Review the Cloud WebKit library pins.');
  if (!existsSync(path)) throw new Error('Missing managed WebKit. Run sh tools/cloud.sh setup.');
  const root = dirname(path);
  if (install) console.log('Preparing verified WebKit libraries in the Cloud browser cache');
  prepareLibraries(root, system, install ? fetchLibrary : undefined);
  if (install) return;
  checkRuntime(join(root, 'minibrowser-gtk'));
  checkRuntime(join(root, 'minibrowser-wpe'));
  console.log('Verified managed WebKit with browser-local libraries');
  return path;
}

// Only this verified WebKit launch needs an explicit managed path. Leave
// Chromium and native Playwright host validation on other machines unchanged.
export function webkitOptions(webkit) {
  const executablePath = localRuntime(webkit, false);
  return executablePath ? { executablePath } : {};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { webkit } = await import('playwright');
  localRuntime(webkit, true);
}
