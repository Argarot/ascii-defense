// Paired acquisition stress test. No training table or retail changes.
import { strict as assert } from 'node:assert';
import { writeFileSync } from 'node:fs';
import { buildSync } from 'esbuild';

const path = 'node_modules/.cache/lab/crossing-salvage';
buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { START_SCRAP, TICK_HZ, WAVE_INCOME, WAVE_TICKS } from '@ascii-defense/engine';
      export { board } from './packages/harness/src/lab/forge/board.ts';
      export { encounter } from './packages/harness/src/lab/forge/encounter.ts';
      export { forgeTrial, salvage } from './packages/harness/src/lab/forge/trial.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm', outfile: path + '.mjs',
});
const { board, encounter, forgeTrial, salvage, START_SCRAP, TICK_HZ, WAVE_INCOME, WAVE_TICKS } =
  await import('../' + path + '.mjs');

// Use simple visible preferences, breaking ties by offer order.
function choose(choices, auto) {
  if (auto) return choices[0];
  const casing = ['handoff', 'triad'].find(c => choices.some(r => r.casing === c))
    ?? choices.find(r => r.casing !== 'ice').casing;
  const filling = ['dust', 'pitch'].find(f => choices.some(r => r.filling === f)) ?? choices[0].filling;
  return choices.find(r => r.casing === casing && r.filling === filling);
}

const armies = ['convoy', 'swarm', 'raid'];
const rows = [];
for (const start of [62000, 65000]) for (let seed = start; seed < start + 32; seed++) {
  const map = board(seed);
  const kills = salvage(seed, 0.12, 2), dry = salvage(seed, 0.018, 2);
  const waves = kills.map(({ choices }, i) => ({ choices, at: (1 + 2 * i) * WAVE_TICKS }));
  assert.deepEqual(dry.map(d => d.choices), waves.map(d => d.choices));
  for (const army of armies) {
    const scenario = encounter(army, seed);
    function run(offers, action = 'keep') {
      const r = forgeTrial(map, scenario, {
        opening: ['tesla', 'gun'], repeat: ['gun'], salvage: offers,
        choose(choices, learned) {
          const family = learned.length ? 'tesla' : 'gun';
          const recipe = choose(choices, action === 'auto');
          const next = learned.length && action === 'pivot' ? { repeat: ['tesla'] } : undefined;
          return { make: { family, recipe }, next };
        },
      }, { pressure: 1.5 });
      return {
        hp: r.hp, kills: r.kills, bounty: r.bounty, leak: r.firstLeak / TICK_HZ,
        at: r.assembled.map(t => t / TICK_HZ), towers: r.kinds.length,
        builtByFour: r.times.filter(t => t <= 3 * WAVE_TICKS).length,
        teslas: r.kinds.filter(k => k === 'tesla').length,
      };
    }
    const games = { bare: run([]), auto: run([waves[0]], 'auto') };
    for (const [id, drops] of Object.entries({ kills, waves, dry })) {
      games[id + '1'] = run([drops[0]]);
      games[id + '2'] = run(drops);
      if (id !== 'dry') games[id + 'Pivot'] = run(drops, 'pivot');
    }
    // Keep the first reward at wave two and vary only the second clock.
    games.mixed = run([waves[0], kills[1]]);
    rows.push({ army, seed, kills, dry, games });
  }
}
writeFileSync(path + '.json', JSON.stringify(rows));

const count = (rows, test) => rows.filter(test).length;
const median = values => {
  const a = values.sort((x, y) => x - y);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
};
function timing(games, i) {
  const times = games.flatMap(g => g.at.slice(i, i + 1));
  const due = (1 + i * 2) * WAVE_TICKS / TICK_HZ;
  return times.length ? [times.length, median(times), count(times, t => t <= due)].join('/') : '-';
}
for (const army of armies) {
  const group = rows.filter(r => r.army === army);
  const perfect = group.flatMap(r => Object.values(r.games)).find(g => g.hp === 20);
  console.log(army, group.length, 'islands');
  if (perfect) console.log('Perfect defence kills / total Scrap', perfect.kills,
    START_SCRAP + perfect.bounty + 7 * WAVE_INCOME);
  const missed = group.filter(r => r.kills.every(d => d.choices.every(c => c.filling !== 'dust')));
  console.log('Neither offer contains Dust on', missed.length, 'islands');
  console.log('Timing = earned / median second / earned by wave two or four');
  console.table(Object.keys(group[0].games).map(id => {
    const games = group.map(r => r.games[id]);
    return {
      id, wins: count(games, g => g.hp), full: count(games, g => g.hp === 20),
      missedWins: count(missed, r => r.games[id].hp),
      first: timing(games, 0), second: timing(games, 1),
      builtByFour: median(games.map(g => g.builtByFour)),
    };
  }));
  for (const [a, b] of [
    ['bare', 'waves1'], ['auto', 'waves1'], ['kills1', 'waves1'], ['kills2', 'waves2'],
    ['kills1', 'kills2'], ['waves1', 'waves2'], ['mixed', 'waves2'],
    ['kills2', 'killsPivot'], ['waves2', 'wavesPivot'], ['dry1', 'dry2'],
  ]) {
    const gains = group.filter(r => !r.games[a].hp && r.games[b].hp);
    const losses = group.filter(r => r.games[a].hp && !r.games[b].hp);
    console.log(a, 'to', b, 'won / lost', gains.length, losses.length,
      'changed HP', count(group, r => r.games[a].hp !== r.games[b].hp));
    if (a === 'mixed') console.log('Islands won / lost', gains.map(r => r.seed), losses.map(r => r.seed));
  }
}
