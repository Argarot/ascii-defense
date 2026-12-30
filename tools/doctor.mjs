// Diagnose a checkout without reinstalling, rebuilding dist or changing Git.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { repository } from './session-records.mjs';
import { webkitOptions } from './cloud-webkit.mjs';

const { values } = parseArgs({ options: {
  offline: { type: 'boolean' }, strict: { type: 'boolean' }, 'require-chromium': { type: 'boolean' },
  'require-webkit': { type: 'boolean' },
} });
function report(ok, label, required = true) {
  const fail = !ok && (required || values.strict);
  console.log(ok ? 'OK  ' : fail ? 'FAIL' : 'WARN', label);
  if (fail) process.exitCode = 1;
}
const read = file => readFileSync(file, 'utf8').trim();
const json = file => JSON.parse(read(file));
const git = spawnSync('git', ['--no-optional-locks', 'status', '--short', '--branch'], { encoding: 'utf8' });
report(git.status === 0, git.stdout?.split('\n')[0] || 'Git checkout unavailable');
const pin = read('.nvmrc');
report(process.versions.node === pin, 'Node ' + process.versions.node + ' (project ' + pin + ')', false);
const npm = /^npm\/([^ ]+)/.exec(process.env.npm_config_user_agent)?.[1];
report(npm?.startsWith('10.'), 'npm ' + (npm || 'unknown') + ' (project 10.x)', false);

function dependencies() {
  const { packages } = json('package-lock.json');
  const stale = [];
  for (const [path, dep] of Object.entries(packages)) {
    if (dep.optional || dep.link) continue;
    try {
      const installed = json(join(path, 'package.json'));
      if (installed.version !== dep.version) stale.push(path || '.');
      if (!path.includes('node_modules')) {
        for (const field of ['dependencies', 'devDependencies']) {
          if (!isDeepStrictEqual(installed[field], dep[field])) stale.push((path || '.') + ' ' + field);
        }
      }
    } catch { stale.push(path || '.'); }
  }
  return stale;
}
const stale = dependencies();
report(!stale.length, stale.length ? 'Run npm run setup. Missing or changed packages include ' +
  stale.slice(0, 3).join(', ') : 'Required package versions match the lockfile');

async function checkVite() {
  const { createServer, resolveConfig } = await import('vite');
  const cacheDir = mkdtempSync(join(tmpdir(), 'ascii-doctor-'));
  let server;
  try {
    const options = { root: 'packages/app', cacheDir, logLevel: 'silent', configLoader: 'runner' };
    const config = await resolveConfig(options, 'build', 'production');
    report(config.base === '/ascii-defense/' && resolve(config.root, config.build.outDir) === resolve('dist'),
      'Production path /ascii-defense/ and output dist');
    server = await createServer({ ...options, server: { host: '127.0.0.1', port: 0, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] } });
    await server.listen();
    const response = await fetch(server.resolvedUrls.local[0], { signal: AbortSignal.timeout(5000) });
    report(response.ok && (await response.text()).includes('/src/crossing/main.ts'), 'Vite serves The Crossing');
  } finally {
    await server?.close();
    rmSync(cacheDir, { recursive: true, force: true });
  }
}

async function checkBrowser(name) {
  const executablePath = name === 'chromium' && process.env.CHROMIUM_EXECUTABLE_PATH || undefined;
  const required = Boolean(values['require-' + name]);
  let browser;
  try {
    const engine = (await import('playwright'))[name];
    const options = name === 'webkit' ? webkitOptions(engine) : { executablePath };
    browser = await engine.launch({ ...options, timeout: 15000 });
    const page = await browser.newPage();
    const context = name === 'chromium' ? 'webgl2' : '2d';
    const available = await page.evaluate(kind => !!globalThis.document.createElement('canvas').getContext(kind), context);
    report(available, name + ' ' + browser.version() + ' canvas ' + context, required);
    if (executablePath) report(false, 'Using system Chromium override. Release checks use managed Chromium.', false);
  } catch (error) {
    const setup = process.env.ASCII_CLOUD_WEBKIT ? 'sh tools/cloud.sh setup' : 'npm run setup:browser';
    report(false, name + ' unavailable. Run ' + setup + '. ' + error.message.split('\n')[0], required);
  } finally { await browser?.close(); }
}

if (!stale.length) {
  try { await checkVite(); } catch (error) { report(false, 'Vite failed. ' + error.message.split('\n')[0]); }
  await checkBrowser('chromium');
  await checkBrowser('webkit');
}
if (!values.offline) {
  const result = spawnSync('gh', ['api', 'repos/' + repository, '--jq', '.full_name'], {
    encoding: 'utf8', timeout: 10000, env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
  });
  report(result.status === 0 && result.stdout.trim() === repository, 'GitHub CLI read access to ' + repository, false);
} else if (values.strict) report(false, 'GitHub access cannot be verified offline');
