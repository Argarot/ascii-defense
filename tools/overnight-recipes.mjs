// Run from the repository root. --json includes each staged firing and
// the change in remaining hull + shields against the plain volley.
import { build } from 'esbuild';

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== '--json')) throw Error('Expected optional --json');
const { outputFiles } = await build({
  entryPoints: ['packages/harness/src/lab/overnight/recipes.ts'],
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { audit, hosts } = await import('data:text/javascript;base64,' +
  Buffer.from(outputFiles[0].contents).toString('base64'));
const rows = audit();
const missing = rows.filter(row => !row.results.length);
const unknown = missing.filter(row => !row.reason);
if (args.length) console.log(JSON.stringify(rows));
else {
  console.log(hosts.length, 'hosts,', rows.length, 'casing checks,', missing.length - unknown.length,
    'excluded,', unknown.length, 'unresolved');
  console.table(missing.map(({ family, branch, casing, reason }) =>
    ({ family, branch: branch ?? '-', casing, reason: reason ?? 'no witness' })));
  const results = rows.flatMap(row => row.results);
  const fillings = [...new Set(results.map(r => r.filling))];
  console.log(results.length, 'witnessed releases,', missing.length * fillings.length,
    'without a witness. Change in hull + shield removed on these fixtures only');
  const counts = sample => ({
    more: sample.filter(r => r.gain > 0).length, same: sample.filter(r => !r.gain).length,
    less: sample.filter(r => r.gain < 0).length,
  });
  console.table([...fillings.map(filling => ({ filling, ...counts(results.filter(r => r.filling === filling)) })),
    { filling: 'Total', ...counts(results) }]);
  // Equality here ignores control, environment and future attacks.
  const hits = rows.filter(r => r.results.length);
  const profiles = new Set(fillings.map((_, i) => hits.map(r => r.results[i].gain).join(',')));
  console.log(profiles.size, 'distinct sequences of hull + shield changes among', fillings.length, 'fillings');
}
if (unknown.length) process.exitCode = 1;
