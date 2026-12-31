import console from 'node:console';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildSync } from 'esbuild';

const dir = 'studies/forge-screen/';
const out = 'out/forge-screen/';
mkdirSync(out, { recursive: true });
const compile = (name, platform, format) =>
  buildSync({
    entryPoints: [dir + name + '.mjs'],
    platform,
    format,
    bundle: true,
    write: false,
    minify: true,
  }).outputFiles[0].text;
const code = compile('model', 'node', 'esm');
const { board, run, seeds, threats, hands, purchases, price, core, hz } = await import(
  'data:text/javascript,' + encodeURIComponent(code)
);

assert.deepEqual(purchases, ['press', 'bell']);
assert.deepEqual(hands, ['skip', 'rivets', 'extractor', 'both', 'echo', 'imprint']);
assert.deepEqual(threats, ['mender', 'bolter']);
assert.deepEqual(seeds, [41, 42, 43, 44]);
assert.equal(hz, 20);
const rows = [],
  traces = [];
for (const seed of seeds) {
  const map = board(seed),
    cells = map.pads.map((p) => p.cell);
  assert.ok(cells.length === 2 && cells[0] !== cells[1] && cells.every((c) => map.cells[c] === 'ready'));
  let opening;
  for (const t of threats) {
    for (const p of purchases) {
      let bare;
      for (const h of hands) {
        const { events, decision, result: r } = run(map, t, p, h);
        const before = events.filter((e) => e.tick < decision);
        opening ??= before;
        assert.deepEqual(before, opening);
        assert.deepEqual(
          events.filter((e) => e.action === 'buy').map((e) => [e.kind, e.cell, e.scrap]),
          [
            ['press', cells[0], 0],
            [p, cells[1], 0],
          ],
        );
        assert.deepEqual(
          before.filter((e) => e.action === 'earn').map((e) => e.scrap),
          [20, 40, price],
        );
        assert.deepEqual(
          events.filter((e) => e.action === 'offer'),
          [{ action: 'offer', tick: decision, hand: h, scrap: price }],
        );
        const units = events.filter((e) => e.action === 'spawn').map((e) => e.kind);
        assert.deepEqual(units, [
          'shell',
          'shell',
          'shell',
          ...Array.from({ length: 4 }, () => ['shell', t, t, t]).flat(),
        ]);
        assert.equal(r.breaches + events.filter((e) => e.action === 'kill').length, units.length);
        const lost = events.filter((e) => e.action === 'breach').reduce((n, e) => n + e.lost, 0);
        assert.equal(r.embedded, r.pulled + r.released + lost);
        assert.equal(r.held, r.breaches < core);
        const actions = events.filter((e) => e.action !== 'offer');
        if (h === 'skip') bare = actions;
        if (h === 'extractor') assert.deepEqual(actions, bare);
        if (h !== 'both') assert.equal(r.pulled, 0);
        if (h !== 'echo' && h !== 'imprint') assert.equal(r.echoHits, 0);
        rows.push({ seed, ...r });
        traces.push({ seed, decision, cells, ...r, events });
      }
    }
  }
}
for (const invalid of [
  ['shell', 'press', 'skip'],
  ['mender', 'other', 'echo'],
  ['bolter', 'bell', 'free'],
])
  assert.throws(() => run(board(41), ...invalid), /Unknown candidate/);
const leaks = (seed, threat, hand) =>
  rows.filter((r) => r.seed === seed && r.threat === threat && r.hand === hand).map((r) => r.breaches);
assert.deepEqual(leaks(43, 'mender', 'skip'), [4, 5]);
assert.deepEqual(leaks(43, 'mender', 'echo'), [4, 0]);
assert.deepEqual(leaks(43, 'mender', 'imprint'), [0, 0]);
assert.equal(rows.filter((r) => r.seed < 43 && r.hand !== 'imprint' && r.breaches === 0).length, 38);
assert.deepEqual(leaks(44, 'mender', 'rivets'), [0, 2]);
assert.deepEqual(leaks(44, 'mender', 'both'), [0, 0]);
assert.equal(rows.filter((r) => r.hand === 'rivets' && r.purchase === 'press' && r.breaches === 0).length, 8);
const sample = run(board(43), 'mender', 'bell', 'echo', true);
assert.deepEqual(
  sample.events,
  traces.find((t) => t.seed === 43 && t.threat === 'mender' && t.purchase === 'bell' && t.hand === 'echo')
    .events,
);
assert.equal(sample.decision, 207);
assert.equal(sample.events.find((e) => e.action === 'echo').tick, 398);
assert.deepEqual(
  sample.events.filter((e) => e.tick === 398 && e.source === 'echo').map((e) => e.hp),
  [12, 0, 26],
);
assert.equal(sample.frames[sample.decision - 1].scrap, 60);
assert.equal(sample.frames[sample.decision].scrap, 0);
const html = readFileSync(dir + 'index.html', 'utf8').replace(
  '<!--SCRIPT-->',
  () => '<script>' + compile('view', 'browser', 'iife') + '</script>',
);
writeFileSync(out + 'play.html', html);
writeFileSync(
  out + 'results.csv',
  [Object.keys(rows[0]), ...rows.map((r) => Object.values(r))].map((row) => row.join(',')).join('\n') + '\n',
);
writeFileSync(out + 'events.json', JSON.stringify(traces));
for (const seed of seeds)
  for (const t of threats) console.log(seed, t, ...hands.map((h) => h + ' ' + leaks(seed, t, h).join('/')));
console.log('Opening, eligibility, traces, outcomes and accounting verified. Open ' + out + 'play.html');
