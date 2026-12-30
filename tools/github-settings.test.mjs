import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, protection } from './github-settings.mjs';

function fixture() {
  const data = {
    '': {
      full_name: 'Argarot/ascii-defense', default_branch: 'main', permissions: { admin: true },
      allow_squash_merge: true, allow_merge_commit: true, allow_rebase_merge: true,
      delete_branch_on_merge: false, unrelated: 'preserve',
    },
    '/contents/.github/workflows/ci.yml?ref=main': { sha: 'ci' },
    ['/contents/.github/workflows/ci.yml?ref=' + 'a'.repeat(40)]: { sha: 'ci' },
    '/actions/workflows/ci.yml': { state: 'active' },
    '/actions/workflows/ci.yml/runs?event=pull_request&status=success&per_page=1': {
      workflow_runs: [{ check_suite_id: 234, head_sha: 'a'.repeat(40), updated_at: new Date().toISOString() }],
    },
    '/check-suites/234/check-runs': { check_runs: [
      { name: 'checks', conclusion: 'success', app: { id: 15368, slug: 'github-actions' } },
    ] },
    '/rulesets?includes_parents=true&per_page=100': [],
    '/rules/branches/main': [],
    '/branches/main': { protected: false },
  };
  const writes = [];
  function api(path, method, body) {
    if (!method) return structuredClone(data[path]);
    writes.push([method, path, body]);
    if (method === 'PATCH') Object.assign(data[''], body);
    if (method === 'POST') {
      data['/rulesets?includes_parents=true&per_page=100'].push({
        id: 7, source: data[''].full_name, source_type: 'Repository', name: body.name,
      });
      data['/rulesets/7'] = structuredClone(body);
      data['/rules/branches/main'] = body.rules.map(rule => ({ type: rule.type, ruleset_id: 7 }));
      data['/branches/main'].protected = true;
    }
  }
  return { api, data, writes };
}
const quiet = () => {};

test('plan is read-only and repeat application writes nothing', () => {
  const { api, data, writes } = fixture();
  assert.equal(configure(api, undefined, quiet).create, true);
  assert.equal(writes.length, 0);
  configure(api, true, quiet);
  data['/rulesets/7'].rules.reverse();
  configure(api, true, quiet);
  assert.deepEqual(writes, [
    ['POST', '/rulesets', protection],
    ['PATCH', '', { allow_merge_commit: false, allow_rebase_merge: false, delete_branch_on_merge: true }],
  ]);
  assert.equal(data[''].unrelated, 'preserve');
  assert.deepEqual(protection.conditions.ref_name.include, ['refs/heads/main']);
  assert.deepEqual(protection.rules.find(r => r.type === 'required_status_checks').parameters,
    { strict_required_status_checks_policy: true, required_status_checks: [{ context: 'checks', integration_id: 15368 }] });
});

test('wrong destination, missing admin, conflicting rules and unverified checks block every write', () => {
  for (const change of [
    d => d[''].full_name = 'other/project',
    d => d[''].permissions.admin = false,
    d => d['/branches/main'].protected = true,
    d => d['/rules/branches/main'].push({ ruleset_id: 9 }),
    d => d['/actions/workflows/ci.yml'].state = 'disabled',
    d => d['/contents/.github/workflows/ci.yml?ref=main'].sha = 'other',
    d => d['/actions/workflows/ci.yml/runs?event=pull_request&status=success&per_page=1'].workflow_runs[0].updated_at = '2000-01-01',
    d => d['/check-suites/234/check-runs'].check_runs[0].app.id = 42,
  ]) {
    const { api, data, writes } = fixture();
    change(data);
    assert.throws(() => configure(api, true, quiet));
    assert.equal(writes.length, 0);
  }
});

test('readback mismatch leaves settings alone and subsequent attempts preserve the conflicting policy', () => {
  const { api, data, writes } = fixture();
  const changed = (path, method, body) => {
    const result = api(path, method, body);
    if (method === 'POST') data['/rulesets/7'].bypass_actors.push({ actor_id: 1 });
    return result;
  };
  assert.throws(() => configure(changed, true, quiet), /another policy/);
  assert.throws(() => configure(api, true, quiet), /another policy/);
  assert.equal(writes.length, 1);
});
