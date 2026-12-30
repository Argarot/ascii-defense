import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Allowlist prose only. A rename out of a code directory includes the deletion.
export function docsOnly(paths) {
  return paths.length > 0 && paths.every(path =>
    /^(?:(?:README|CONTRIBUTING|AGENTS)|docs\/.+|\.agents\/skills\/[^/]+\/SKILL|\.github\/pull_request_template)\.md$/.test(path));
}

// Run every job when Git cannot establish the change set.
export function jobScope(event, paths) {
  if (!paths?.length || !['pull_request', 'push'].includes(event)) return { docs: false, desktop: true };
  const desktop = paths.some(path =>
    /(^|\/)(package(-lock)?\.json|\.npmrc|\.nvmrc|tsconfig[^/]*\.json|vi(te|test)\.config\.[^/]+)$/.test(path) ||
    /^(\.github\/(workflows|actions)\/|\.github\/dependabot\.yml$|tools\/[^/]+\.mjs$)/.test(path));
  return { docs: event === 'pull_request' && docsOnly(paths), desktop };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.env.DIFF_BASE;
  let paths;
  if (/^[0-9a-f]{40}$/.test(base)) {
    const diff = spawnSync('git', ['diff', '--no-renames', '--name-only', '-z', base, 'HEAD'], { encoding: 'utf8' });
    if (diff.status === 0) paths = diff.stdout.split('\0').filter(Boolean);
  }
  const { docs, desktop } = jobScope(process.env.GITHUB_EVENT_NAME, paths);
  console.log('docs=' + docs);
  console.log('desktop=' + desktop);
}
