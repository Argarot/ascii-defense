import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { docsOnly, jobScope } from './ci-scope.mjs';
import { describeBuild, verifyRelease } from './release-info.mjs';

test('only prose PRs take the fast path, including both sides of renames', () => {
  const docs = ['docs/PRD.md', 'README.md', '.agents/skills/triage/SKILL.md', 'docs/design/add-tower.md'];
  assert.equal(docsOnly(docs), true);
  assert.equal(docsOnly([]), false);
  for (const file of ['tools/run.mjs', 'docs/asset.js', 'package-lock.json', '.github/workflows/ci.yml',
    '.agents/skills/triage/script.sh', 'packages/app/src/intro.md', 'docs/x.js\ny.md']) {
    assert.equal(docsOnly([...docs, file]), false);
  }
});

test('desktop checks cover toolchain changes and unknown scope, with full game checks on main', () => {
  const all = { docs: false, desktop: true };
  for (const path of ['.nvmrc', 'package-lock.json', 'packages/view/package.json', '.npmrc',
    '.github/actions/prepare/action.yml', '.github/workflows/ci.yml', 'packages/app/vite.config.ts',
    'vitest.config.ts', 'tsconfig.base.json', 'tools/candidate.mjs', 'tools/setup-smoke.mjs']) {
    assert.deepEqual(jobScope('pull_request', ['docs/PRD.md', path]), all, path);
    assert.deepEqual(jobScope('push', [path]), all, path);
  }
  assert.deepEqual(jobScope('pull_request', ['README.md']), { docs: true, desktop: false });
  assert.deepEqual(jobScope('push', ['README.md']), { docs: false, desktop: false });
  assert.deepEqual(jobScope('pull_request', ['packages/app/src/crossing/hud.ts']), { docs: false, desktop: false });
  assert.deepEqual(jobScope('workflow_dispatch', ['README.md']), all);
  assert.deepEqual(jobScope('pull_request', undefined), all);
  assert.deepEqual(jobScope('pull_request', []), all);
});

test('tool dependencies remain direct and Vitest matches its browser adapter', () => {
  const { devDependencies } = JSON.parse(readFileSync('package.json'));
  const { packages } = JSON.parse(readFileSync('package-lock.json'));
  for (const name of ['esbuild', 'vitest', '@vitest/browser-playwright']) {
    assert.ok(devDependencies[name], 'Missing direct dependency ' + name);
    assert.equal(devDependencies[name], packages[''].devDependencies[name]);
  }
  assert.equal(packages['node_modules/vitest'].version, packages['node_modules/@vitest/browser-playwright'].version);
});

const sha = 'a'.repeat(40);
const entry = '/ascii-defense/build/index-123.js';
const html = '<script type="module" crossorigin src="' + entry + '"></script>';
test('a release needs a full revision and one Pages game bundle', () => {
  assert.deepEqual(describeBuild(sha, html), { revision: sha, entry });
  assert.throws(() => describeBuild('main', html));
  assert.throws(() => describeBuild(sha, html + html));
  assert.throws(() => describeBuild(sha, html.replace(entry, '/dev.js')));
  assert.throws(() => describeBuild(sha, ''));
});

test('reject stale local artifacts, public HTML and release metadata independently', async () => {
  const origin = 'https://example.org/ascii-defense/';
  const info = { revision: sha, entry };
  let served = info;
  let bundle = entry;
  let status = 200;
  const page = {
    url: () => origin + '?seed=1',
    locator: () => ({ first: () => ({ getAttribute: () => bundle }) }),
    request: { get: url => {
      assert.equal(url, origin + 'build-info.json?cb=' + sha);
      return { status: () => status, json: () => served };
    } },
  };
  const check = (revision = sha) => verifyRelease(page, revision, () => info);
  await check();
  await assert.rejects(check('b'.repeat(40)), /Wrong CI artifact/);
  bundle = '/ascii-defense/build/old.js';
  await assert.rejects(check(), /different game bundle/);
  bundle = entry;
  served = { ...info, revision: 'c'.repeat(40) };
  await assert.rejects(check(), /Stale or incorrect/);
  status = 404;
  await assert.rejects(check(), /Missing release metadata/);
});
