// The expensive experiments stay opt-in. Every panel runs in a fresh process.
import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, mkdtempSync, openSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const panels = ['recipes', 'adversary', 'upgrades', 'inventions'];
const requested = process.argv.slice(2);
if (!requested.length || requested.some(name => !panels.includes(name))) {
  console.error('Choose an explicit panel after reviewing docs/PRD.md#design-roster.');
  console.error('Usage: npm run lab:overnight -- <' + panels.join('|') + '> ...');
  process.exitCode = 2;
} else {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const git = (...args) => spawnSync('git', args, { cwd, encoding: 'utf8' }).stdout?.trim() ?? null;
  const order = panels.filter(name => requested.includes(name));
  const root = cwd + 'out/overnight/';
  mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(root + 'run-');
  const report = {
    started: new Date().toISOString(), node: process.version, revision: git('rev-parse', 'HEAD'),
    pending: git('status', '--porcelain'), panels: order.map(name => ({ name, status: 'queued' })),
  };
  const save = () => writeFileSync(dir + '/status.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Evidence:', dir);
  for (const item of report.panels) {
    const { name } = item;
    const file = dir + '/' + name + '.log';
    const start = Date.now();
    item.status = 'running';
    save();
    console.log('Running', name);
    const log = openSync(file, 'wx');
    const result = spawnSync(process.execPath, ['tools/overnight-' + name + '.mjs'], {
      cwd, stdio: ['ignore', log, log], timeout: 15 * 60 * 1000,
    });
    closeSync(log);
    item.seconds = (Date.now() - start) / 1000;
    item.status = result.status === 0 ? 'passed' : 'failed';
    item.exit = result.status;
    item.error = result.error?.message ?? result.signal;
    save();
    console.log(name, item.status, item.seconds + 's', file);
    if (result.status !== 0) process.exitCode = 1;
    if (result.signal === 'SIGINT') break;
  }
}
