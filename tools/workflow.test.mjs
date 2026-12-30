import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { docsOnly } from './ci-scope.mjs';
import { describeBuild, verifyRelease } from './release-info.mjs';

test('only prose PRs take the fast path, including both sides of renames', () => {
  const docs = ['docs/PRD.md', 'README.md', '.agents/skills/triage/SKILL.md', 'docs/design/add-tower.md'];
  assert.equal(docsOnly(docs), true);
  assert.equal(docsOnly([]), false);
  assert.equal(docsOnly(undefined), false);
  for (const file of ['tools/run.mjs', 'docs/asset.js', 'package-lock.json', '.github/workflows/ci.yml',
    '.agents/skills/triage/script.sh', 'packages/app/src/intro.md', 'docs/x.js\ny.md']) {
    assert.equal(docsOnly([...docs, file]), false);
  }
});

const workflow = name => load(readFileSync(`.github/workflows/${name}.yml`, 'utf8'));

test('only deployment can publish and external actions stay pinned', () => {
  for (const name of ['ci', 'pages', 'maintenance']) {
    const { permissions, jobs } = workflow(name);
    assert.deepEqual(permissions, { contents: 'read' });
    for (const [id, job] of Object.entries(jobs)) {
      if (name === 'pages' && id === 'deploy') {
        assert.deepEqual(job.permissions, { pages: 'write', 'id-token': 'write' });
      } else {
        assert.equal(job.permissions, undefined);
      }
      for (const step of job.steps) {
        if (!step.uses || step.uses.startsWith('./')) continue;
        assert.match(step.uses, /@[a-f0-9]{40}$/);
        if (step.uses.startsWith('actions/checkout@')) assert.equal(step.with['persist-credentials'], false);
      }
    }
  }
});

test('PRs retain one read-only required check and no release or simulation jobs', () => {
  const ci = workflow('ci');
  assert.ok(Object.hasOwn(ci.on, 'pull_request'));
  assert.deepEqual(Object.keys(ci.jobs), ['checks']);
  const job = ci.jobs.checks;
  assert.equal(job['runs-on'], 'ubuntu-latest');
  assert.equal(job.if, undefined);
  const commands = job.steps.map(step => step.run).join('\n');
  for (const command of ['check', 'test:node', 'test:browser']) {
    assert.ok(commands.includes('npm run ' + command));
  }
  assert.doesNotMatch(commands, /playwright install|test:devices|npm run balance/);
});

test('desktop and balance jobs run only by manual request', () => {
  const { on, jobs } = workflow('maintenance');
  assert.deepEqual(Object.keys(on), ['workflow_dispatch']);
  assert.deepEqual(jobs.desktop.strategy.matrix.os, ['windows-latest', 'macos-latest']);
  assert.ok(jobs.balance.steps.some(step => step.run === 'npm run balance'));
});

test('Pages can publish only after both engines test the same build', () => {
  const { on, jobs } = workflow('pages');
  assert.deepEqual(on.push.branches, ['main']);
  assert.equal(jobs.build.if, "github.ref == 'refs/heads/main'");
  assert.equal(jobs.browsers.needs, 'build');
  assert.deepEqual(jobs.browsers.strategy.matrix.include, [
    { engine: 'chromium', group: 'all' },
    { engine: 'webkit', group: 'phone-laptop' },
    { engine: 'webkit', group: 'tablet' },
  ]);
  assert.ok(jobs.browsers.steps.some(step =>
    step.run?.includes('npm run test:devices') && step.env?.EXPECT_RELEASE === '${{ github.sha }}'));
  assert.equal(jobs.package.needs, 'browsers');
  assert.equal(jobs.deploy.needs, 'package');
  assert.equal(jobs.deploy.environment.name, 'github-pages');
  for (const job of [jobs.build, jobs.browsers, jobs.package, jobs.playtest]) {
    assert.ok(job.steps.some(step => step.with?.name === 'site-${{ github.sha }}'));
  }
});

test('tool dependencies remain direct and Vitest matches its browser adapter', () => {
  const { devDependencies } = JSON.parse(readFileSync('package.json'));
  const { packages } = JSON.parse(readFileSync('package-lock.json'));
  for (const name of ['esbuild', 'js-yaml', 'vitest', '@vitest/browser-playwright']) {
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
