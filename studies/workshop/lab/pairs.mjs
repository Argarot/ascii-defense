// Paired sandbox experiments. Always construct islands through the public replay API.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { argv, stdout } from 'node:process';
import { pathToFileURL } from 'node:url';
import { builds, family, part } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { armyName } from '../enemies.mjs';
import { start, act, encode, decode, LATEST } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';

const maps = Array.from({length: 8}, (_, i) => 8001 + i);
const armies = Array.from({length: 8}, (_, i) => 8101 + i);

function attempt(base, ids, mask) {
  let s = base;
  for (const t of base.towers) {
    if (!t.parts.length) continue;
    for (const [index, id] of ids.entries()) {
      if (mask & (1 << index)) continue;
      const next = act(s, ['fit', t.site, id]);
      assert.notEqual(next, s);
      s = next;
    }
  }
  const b = finish(createBattle({ ...s, map: island(s.seed), version: s.config.version, visual: false }));
  assert.ok(!b.timeout && b.hp >= 0 && b.hp <= s.hp);
  const result = act(s, ['wave'], b);
  assert.ok(result.complete && result.hp === b.hp);
  return { hp: b.hp, marks: ids.map(id => b.stats[id] ?? 0) };
}

// A demonstration should show both behaviours. Prefer wins beating all alternatives,
// then the largest margin over the best alternative. Ties keep the earliest seed.
const margin = r => r.hp[3] - Math.max(...r.hp.slice(0, 3));
const joint = r => r.triggers.every(n => n > 0);
const rank = r => 100 * Number(joint(r)) + 40 * Number(r.hp[3] > 0) + margin(r);
const total = values => values.reduce((a, b) => a + b, 0);

function trialsFor(build, version, fields, opponents) {
  const rows = [];
  const partner = version >= 2 && build.family === 'dynamo' ? 'wheel' : build.family;
  for (const seed of fields) for (const army of opponents) {
    const s = start({ seed, army, build: build.id, version });
    assert.deepEqual(s.towers.map(t => t.family), [build.family, partner]);
    for (const t of s.towers) {
      assert.deepEqual(t.parts, t.family === build.family ? build.parts : []);
    }
    const trials = [0, 1, 2, 3].map(mask => attempt(s, build.parts, mask));
    rows.push({ seed, army, hp: trials.map(t => t.hp), triggers: trials[3].marks,
      singles: [trials[1].marks[0], trials[2].marks[1]] });
  }
  return { partner, rows };
}

function summarize(build, { partner, rows }) {
  const byTreatment = f => [0, 1, 2, 3].map(i => rows.filter(r => f(r.hp[i])).length);
  const demo = rows.reduce((a, b) => rank(b) > rank(a) ? b : a);
  const worst = rows.reduce((a, b) => margin(b) < margin(a) ? b : a);
  const without = rows.map(r => r.hp[0]);
  const both = rows.map(r => r.hp[3]);
  return {
    build: build.id,
    parts: build.parts,
    partner,
    wins: byTreatment(hp => hp > 0),
    clean: byTreatment(hp => hp === 15),
    hpDelta: total(both) - total(without),
    gained: rows.filter(r => r.hp[3] && !r.hp[0]).length,
    lost: rows.filter(r => !r.hp[3] && r.hp[0]).length,
    pairOnly: rows.filter(r => r.hp[3] && !r.hp.slice(0, 3).some(Boolean)).length,
    ahead: rows.filter(r => margin(r) > 0).length,
    behind: rows.filter(r => margin(r) < 0).length,
    active: [0,1].map(i => rows.filter(r => r.triggers[i] > 0).length),
    triggers: [0,1].map(i => total(rows.map(r => r.triggers[i]))),
    singles: [0,1].map(i => total(rows.map(r => r.singles[i]))),
    joint: rows.filter(joint).length,
    demo,
    counter: margin(worst) < 0 ? worst : null,
  };
}

export function runPairs(version = LATEST) {
  const sample = start({ seed: maps[0], army: armies[0], build: builds[0].id, version });
  assert.equal(sample.hp, 15);
  const roster = ['wheel', 'toss', 'kiln', 'escapement', 'morel', 'retort', 'dynamo', 'yoke', 'fold', 'wager'];
  assert.deepEqual(new Set(builds.map(b => b.family)), new Set(roster));
  assert.equal(new Set(builds.map(b => b.id)).size, builds.length);
  for (const build of builds) {
    assert.equal(new Set(build.parts).size, 2);
    assert.ok(build.parts.every(id => part(id).family === build.family));
  }
  return { version, wave: sample.wave, maps, armies, cases: maps.length * armies.length,
    order: ['neither', 'first', 'second', 'both'],
    builds: builds.map(b => summarize(b, trialsFor(b, version, maps, armies))) };
}

// These opponents and islands were held back from the intervention pilots.
export function confirmChanges() {
  const fields = Array.from({length: 6}, (_, i) => 8401 + i);
  const opponents = Array.from({length: 8}, (_, i) => 8501 + i);
  const results = ['retort2', 'yoke2'].map(id => {
    const build = builds.find(b => b.id === id);
    const old = trialsFor(build, 2, fields, opponents);
    const revised = trialsFor(build, 3, fields, opponents);
    const delta = old.rows.map((r, i) => {
      const other = revised.rows[i];
      assert.equal(r.seed, other.seed);
      assert.equal(r.army, other.army);
      assert.deepEqual(r.hp.slice(0, 2), other.hp.slice(0, 2));
      return other.hp[3] - r.hp[3];
    });
    return {
      id, v2: summarize(build, old), v3: summarize(build, revised),
      higher: delta.filter(d => d > 0).length, lower: delta.filter(d => d < 0).length,
      equal: delta.filter(d => !d).length,
    };
  });
  return { fields, opponents, cases: fields.length * opponents.length, results };
}

function example(row, build, version) {
  if (!row) return '—';
  const { seed, army, hp } = row;
  const s = start({ seed, army, build, version });
  const hash = encode(s);
  assert.deepEqual(decode(hash), s);
  const result = act(s, ['wave']);
  assert.equal(result.hp, hp[3]);
  return '[' + seed + '/' + army + '](https://argarot.github.io/ascii-defense/' + hash + ') ' +
    armyName(army) + ' ' + hp.join('/');
}

export function notes(panel) {
  const lines = [
    '# Matched workshop encounters · generation ' + panel.version,
    '',
    'Wave ' + panel.wave + ' on ' + panel.cases + ' matched island and army pairs per build. Change fittings on every matching tower.',
    panel.version >= 2 ? 'A plain Skipper partners each Dynamo. Other builds put the same family on both sites.' :
      'Both towers carry the same fittings.',
    'Four numbers give results with neither part, the first, the second and both. HP begins at 15.',
    'Ahead and behind compare final HP against the strongest of the other three results on each field.',
    'Pair only counts fields won exclusively by the combination. Marks count activations with both fitted.',
    'Joint counts fields with both effects marked.',
    'Each link opens a selected example before launch. The last column shows the biggest drop against a simpler fit.',
    '',
    '| Build | Parts | Wins | Pair only | Ahead / behind | Marks | Joint | Demonstration and HP | Counterexample and HP |',
    '|---|---|---|---|---|---|---|---|---|',
  ];
  for (const row of panel.builds) {
    const build = builds.find(b => b.id === row.build);
    lines.push('| ' + [family(build.family).name + ' · ' + build.name,
      row.parts.map(id => part(id).name).join(' + '), row.wins.join('/'), row.pairOnly,
      row.ahead + ' / ' + row.behind, row.triggers.join('/'), row.joint,
      example(row.demo, row.build, panel.version), example(row.counter, row.build, panel.version),
    ].join(' | ') + ' |');
  }
  return lines.join('\n') + '\n';
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  mkdirSync('out/workshop', { recursive: true });
  if (argv[2] === '--confirm') {
    const file = 'out/workshop/pairs-confirm.json';
    writeFileSync(file, JSON.stringify(confirmChanges()) + '\n');
    stdout.write(file + '\n');
  } else {
    const panel = runPairs(Number(argv[2] ?? LATEST));
    const dest = 'out/workshop/pairs-v' + panel.version;
    writeFileSync(dest + '.json', JSON.stringify(panel) + '\n');
    writeFileSync(dest + '.md', notes(panel));
    stdout.write(dest + '.json and .md · ' + panel.builds.length + ' builds × ' + panel.cases + ' fields × 4 treatments\n');
  }
}
