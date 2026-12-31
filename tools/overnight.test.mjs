import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('overnight isolates failures, deduplicates panels and preserves completed evidence', t => {
  const root = mkdtempSync(join(tmpdir(), 'overnight-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'tools'));
  const script = join(root, 'tools/overnight.mjs');
  copyFileSync(new URL('./overnight.mjs', import.meta.url), script);
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
  const implicit = run();
  assert.equal(implicit.status, 2);
  assert.match(implicit.stderr, /design-roster/);
  assert.deepEqual(readdirSync(root), ['tools']);
  assert.equal(run('adversary', '../other').status, 2);
  const write = (name, code) => writeFileSync(join(root, 'tools/overnight-' + name + '.mjs'), code);
  write('recipes', 'console.error("failed probe"); process.exitCode = 1;');
  write('adversary', 'console.log("completed probe");');
  assert.equal(run('adversary', 'recipes', 'adversary').status, 1);
  const out = join(root, 'out/overnight');
  const log = name => readFileSync(join(out, readdirSync(out)[0], name), 'utf8');
  assert.deepEqual(JSON.parse(log('status.json')).panels.map(p => [p.name, p.status]),
    [['recipes', 'failed'], ['adversary', 'passed']]);
  assert.equal(log('adversary.log').trim(), 'completed probe');
  assert.equal(log('recipes.log').trim(), 'failed probe');
  write('recipes', 'console.log("repaired probe");');
  assert.equal(run('recipes').status, 0);
  assert.equal(readdirSync(out).length, 2);
});
