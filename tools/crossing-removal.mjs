/** Run from the repository root. See docs/lab/removal.md.
 * run --train=4 --test=8 --start=821000 [--cap=420] [--links] [--jobs=2] [--out=...]
 * report <file> [--drop=frost,pump,upgrades]
 */
import { buildSync } from 'esbuild';
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

function bundle(entry) {
  const { outputFiles } = buildSync({
    entryPoints: ['packages/harness/src/lab/removal/' + entry + '.ts'],
    platform: 'node', format: 'esm', bundle: true, write: false,
  });
  return 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64');
}

if (!isMainThread) {
  const { url, settings, shard, jobs } = workerData;
  const { measure } = await import(url);
  for (let i = shard; i < settings.train + settings.test; i += jobs) {
    parentPort.postMessage(measure(settings.start + i, settings));
  }
} else if (process.argv[2] === 'run') {
  const { values } = parseArgs({ args: process.argv.slice(3), options: {
    train: { type: 'string', default: '4' }, test: { type: 'string', default: '8' },
    start: { type: 'string', default: '821000' }, cap: { type: 'string' },
    out: { type: 'string', default: 'node_modules/.cache/lab/removal.json' },
    links: { type: 'boolean', default: false }, jobs: { type: 'string', default: '2' },
  } });
  const settings = { start: +values.start, train: +values.train, test: +values.test,
    cap: values.cap === undefined ? null : +values.cap, links: values.links };
  const url = bundle('panel');
  const { checkSettings, checkPanel, orders, armies } = await import(url);
  checkSettings(settings);
  const jobs = Number(values.jobs);
  if (!Number.isInteger(jobs) || jobs < 1 || jobs > 32) throw Error('Use 1 to 32 workers');
  const git = async (...args) => (await promisify(execFile)('git', args)).stdout.trim();
  const revision = await git('rev-parse', 'HEAD') + (await git('status', '--porcelain') ? '+local' : '');
  const rows = [];
  const total = settings.train + settings.test;
  console.log({ revision, settings, total, battles: total * orders.length * armies.length });
  await Promise.all(Array.from({ length: Math.min(jobs, total) }, (_, shard) =>
    new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { url, shard, jobs, settings } });
      worker.on('message', (bank) => {
        rows.push(...bank);
        console.log('Islands', rows.length / armies.length, '/', total);
      });
      worker.on('error', reject);
      worker.on('exit', code => code ? reject(Error('Worker failed: ' + code)) : resolve());
    })));
  rows.sort((a, b) => a.seed - b.seed || armies.indexOf(a.army) - armies.indexOf(b.army));
  const result = { revision, settings, orderIds: orders.map(p => p.id), rows };
  checkPanel(result);
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, JSON.stringify(result) + '\n');
  console.log('Saved', values.out);
} else if (process.argv[2] === 'report') {
  const { values } = parseArgs({ args: process.argv.slice(4), options: { drop: { type: 'string' } } });
  const { report } = await import(bundle('review'));
  const panel = JSON.parse(readFileSync(process.argv[3], 'utf8'));
  console.log(report(panel, values.drop?.split(',')));
} else {
  throw Error('Use run or report <file>. See docs/lab/removal.md');
}
