// Owner-run only. Never log GitHub responses, credentials or CLI diagnostics.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';

const repo = 'Argarot/ascii-defense';
const settings = {
  allow_squash_merge: true, allow_merge_commit: false,
  allow_rebase_merge: false, delete_branch_on_merge: true,
};
export const protection = {
  name: 'Protect main', target: 'branch', enforcement: 'active', bypass_actors: [],
  conditions: { ref_name: { include: ['refs/heads/main'], exclude: [] } },
  rules: [
    { type: 'deletion' }, { type: 'non_fast_forward' }, { type: 'required_linear_history' },
    { type: 'pull_request', parameters: {
      required_approving_review_count: 0, required_review_thread_resolution: true,
      dismiss_stale_reviews_on_push: false, require_code_owner_review: false,
      require_last_push_approval: false, allowed_merge_methods: ['squash'],
    } },
    { type: 'required_status_checks', parameters: {
      strict_required_status_checks_policy: true,
      required_status_checks: [{ context: 'checks', integration_id: 15368 }],
    } },
  ],
};

class Stop extends Error {}

function gh(path, method = 'GET', body) {
  const args = ['api', '--hostname', 'github.com', 'repos/' + repo + path, '--method', method];
  if (body) args.push('--input', '-');
  const result = spawnSync('gh', args, {
    encoding: 'utf8', timeout: 30000, input: JSON.stringify(body),
    env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
  });
  if (result.status !== 0) {
    const code = /HTTP (\d{3})/.exec(result.stderr)?.[1];
    throw new Stop('GitHub ' + method + ' ' + (path || 'repository') + ' failed' +
      (code ? ' (HTTP ' + code + ')' : '') + '. Check gh, permissions and policy.');
  }
  try { return JSON.parse(result.stdout); }
  catch { throw new Stop('Unexpected GitHub response.'); }
}

function requireState(ok, message) {
  if (!ok) throw new Stop(message);
}

// GitHub adds IDs and defaults, and may reorder rules.
function matches(actual, expected) {
  if (!expected || typeof expected !== 'object' || Array.isArray(expected))
    return isDeepStrictEqual(actual, expected);
  return Object.entries(expected).every(([key, value]) => matches(actual?.[key], value));
}

function inspect(api) {
  const info = api('');
  requireState(info.full_name === repo && info.default_branch === 'main' && !info.archived &&
    !info.disabled && info.permissions?.admin === true, 'Expected active repository, main and admin access.');
  const patch = {};
  for (const [key, desired] of Object.entries(settings)) {
    requireState(typeof info[key] === 'boolean', 'Missing repository settings.');
    if (info[key] !== desired) patch[key] = desired;
  }
  const workflow = '/actions/workflows/ci.yml';
  requireState(api(workflow).state === 'active', 'CI is inactive.');
  const run = api(workflow + '/runs?event=pull_request&status=success&per_page=1').workflow_runs[0];
  requireState(Number.isSafeInteger(run?.check_suite_id), 'Missing successful PR workflow.');
  const age = Date.now() - Date.parse(run.updated_at);
  requireState(age >= 0 && age < 7 * 86400000 && /^[0-9a-f]{40}$/.test(run.head_sha),
    'Need a successful PR check from the past seven days.');
  const file = '/contents/.github/workflows/ci.yml?ref=';
  const current = api(file + 'main').sha;
  requireState(current && current === api(file + run.head_sha).sha,
    'Latest successful PR used a different CI workflow. Verify a PR against current main.');
  const checks = api('/check-suites/' + run.check_suite_id + '/check-runs').check_runs;
  requireState(checks.some(check => check.name === 'checks' && check.conclusion === 'success' &&
    check.app?.id === 15368 && check.app.slug === 'github-actions'), 'Missing verified GitHub Actions check.');

  const sets = api('/rulesets?includes_parents=true&per_page=100');
  const named = sets.filter(set => set.name === protection.name);
  const active = api('/rules/branches/main');
  const branch = api('/branches/main');
  requireState(sets.length < 100 && named.length <= 1 && Array.isArray(active) &&
    typeof branch.protected === 'boolean', 'Incomplete or ambiguous protection information.');
  if (!named.length) {
    requireState(!branch.protected && !active.length, 'Existing main protection. Review manually.');
  } else {
    const { id, source, source_type } = named[0];
    requireState(Number.isSafeInteger(id) && source === repo && source_type === 'Repository',
      'Inherited or unknown ruleset. Review manually.');
    const detail = api('/rulesets/' + id);
    const { rules, ...fields } = protection;
    requireState(matches(detail, fields) && detail.rules?.length === rules.length &&
      rules.every(rule => detail.rules.some(actual => matches(actual, rule))) &&
      active.length === rules.length && active.every(rule => rule.ruleset_id === id) &&
      rules.every(rule => active.some(actual => actual.type === rule.type)),
      'Protection differs or another policy applies. Existing rules will not be edited.');
  }
  return { create: !named.length, patch };
}

export function configure(api, apply = false, log = console.log) {
  const plan = inspect(api);
  log(repo + ' · verified CI checks (GitHub Actions 15368)');
  log(plan.create ? 'Create Protect main (active, no bypass, squash PR, 0 approvals, resolved threads, strict checks, linear history, no force push/deletion).' :
    'Protect main verified.');
  log('Repository changes ' + JSON.stringify(plan.patch));
  if (!apply || (!plan.create && !Object.keys(plan.patch).length)) return plan;
  if (plan.create) {
    api('/rulesets', 'POST', protection);
    const next = inspect(api);
    requireState(!next.create && isDeepStrictEqual(next.patch, plan.patch),
      'Rules not yet verified or settings changed. Recheck before continuing.');
    log('Verified Protect main.');
  }
  if (Object.keys(plan.patch).length) {
    api('', 'PATCH', plan.patch);
    const final = inspect(api);
    requireState(!final.create && !Object.keys(final.patch).length, 'Settings readback failed.');
  }
  log('All requested settings verified.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    requireState(!args.length || (args.length === 1 && args[0] === '--apply'),
      'Usage: node tools/github-settings.mjs [--apply]');
    if (!args.length) console.log('Read-only plan. No changes will be made.');
    configure(gh, args.length === 1);
  } catch (error) {
    console.error(error instanceof Stop ? error.message : 'Incomplete GitHub data.', 'Stop and recheck status. See docs/development/github.md.');
    process.exitCode = 1;
  }
}
