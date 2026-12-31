#!/usr/bin/env node
// Offline checks for the Markdown conventions used by the contributor guides.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { baseline, commissions } from './session-records.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = file => readFileSync(resolve(root, file), 'utf8').replaceAll('\r\n', '\n');
const { scripts } = JSON.parse(read('package.json'));
const problems = [];
// Validate the input to the live tracker check even on CI without credentials.
commissions(read('docs/ROADMAP.md'));
const guides = ['README.md', 'AGENTS.md', 'CONTRIBUTING.md', '.github/pull_request_template.md'];
for (const file of readdirSync(resolve(root, 'docs/lab'))) {
  if (file === 'workshop.md' || /^overnight(-[a-z]+)?\.md$/.test(file)) guides.push('docs/lab/' + file);
}
for (const name of ['project-start', 'design-review', 'playtest', 'overnight', 'triage', 'release', 'wrap']) {
  const file = '.agents/skills/' + name + '/SKILL.md';
  if (!existsSync(resolve(root, file))) {
    problems.push('Missing ' + file);
    continue;
  }
  guides.push(file);
  const header = /^---\n([\s\S]*?)\n---\n/.exec(read(file))?.[1];
  if (header?.match(/^name: (.+)$/m)?.[1] !== name || !/^description: \S/m.test(header))
    problems.push(file + ' needs its directory name and a description in front matter');
  if (!read('AGENTS.md').includes('[`$' + name + '`](' + file + ')'))
    problems.push('AGENTS.md needs the matching $' + name + ' skill link');
}
for (const dir of ['docs', 'docs/development', 'docs/workflow', 'docs/design']) {
  for (const name of readdirSync(resolve(root, dir))) {
    if (name.endsWith('.md') && !/^(CATALOGUE|rework-)/.test(name)) guides.push(dir + '/' + name);
  }
}

const prose = text => text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '');
const anchors = new Map();
function headings(file) {
  if (anchors.has(file)) return anchors.get(file);
  const ids = new Set();
  const body = prose(read(file));
  for (const [, heading] of body.matchAll(/^#{1,6} +(.+)$/gm)) {
    // GitHub removes punctuation but preserves both spaces around a middle dot.
    const slug = heading.trim().toLowerCase().replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').replaceAll(' ', '-');
    let id = slug;
    for (let n = 1; ids.has(id); n++) id = slug + '-' + n;
    ids.add(id);
  }
  for (const [, id] of body.matchAll(/<a\s+(?:id|name)="([^"]+)"/gi)) ids.add(id);
  anchors.set(file, ids);
  return ids;
}

for (const file of guides) {
  const text = read(file);
  for (const [, script] of text.matchAll(/\bnpm run +([\w:-]+)/g)) {
    if (!Object.hasOwn(scripts, script)) problems.push(file + ' unknown npm script ' + script);
  }
  for (const [tool] of text.matchAll(/\btools\/[\w./-]+\.mjs\b/g)) {
    if (!existsSync(resolve(root, tool))) problems.push(file + ' missing ' + tool);
  }
  for (const [, link] of prose(text).matchAll(/\]\(<?([^\s)>]+)>?(?: +"[^"]*")?\)/g)) {
    if (/^(?:[a-z]+:|\/\/)/i.test(link)) continue;
    let path, anchor;
    try {
      [path, anchor] = link.split('#').map(decodeURIComponent);
    } catch {
      problems.push(file + ' invalid URL ' + link);
      continue;
    }
    const target = resolve(root, dirname(file), path.split('?')[0] || file.split('/').at(-1));
    const local = relative(root, target);
    if (isAbsolute(local) || local === '..' || local.startsWith('..' + sep) || !existsSync(target)) {
      problems.push(file + ' broken link ' + link);
    } else if (anchor && target.endsWith('.md') && !headings(target).has(anchor)) {
      problems.push(file + ' missing heading ' + link);
    }
  }
}

const sha = baseline(read('docs/HANDOFF.md'));
const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
if (!sha) problems.push('HANDOFF needs a matching short SHA and full gameplay commit link');
else if (git('rev-parse', '--is-shallow-repository').stdout?.trim() !== 'false') {
  console.warn('Skipping baseline ancestry check without full Git history.');
} else if (git('merge-base', '--is-ancestor', sha, 'HEAD').status !== 0) {
  problems.push('HANDOFF baseline missing from HEAD history: ' + sha);
}
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exitCode = 1;
} else console.log('Verified links, commands and handoff references in ' + guides.length + ' guides.');
