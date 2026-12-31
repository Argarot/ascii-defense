// Run from the repository root. Simulation code stays headless.
import { buildSync } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { catalogue } from './crossing-forge-catalogue.mjs';
import { experiments } from './crossing-forge-study.mjs';
import { attacks } from './crossing-forge-attack.mjs';

buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { Battle, PLAYABLE_TOWERS, TOWERS } from '@ascii-defense/engine';
      export * from './packages/harness/src/lab/forge/board.ts';
      export * from './packages/harness/src/lab/forge/catalogue.ts';
      export * from './packages/harness/src/lab/forge/encounter.ts';
      export * from './packages/harness/src/lab/forge/parts.ts';
      export * from './packages/harness/src/lab/forge/trial.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-forge.mjs',
});

const { board, Battle, PLAYABLE_TOWERS, TOWERS, encounter, weapons, soldiers, casings, fillings, forgeTrial, families, fixed, cases, loads, salvage, recipes } =
  await import('../node_modules/.cache/lab/crossing-forge.mjs');
const [mode = 'pilot', count = '8'] = process.argv.slice(2);
const n = Number(count);
if (!Number.isSafeInteger(n) || n < 1) throw new Error('Expected positive count');
const armies = ['convoy', 'swarm', 'raid'];
const blind = {
  total: { opening: ['tesla', 'gun'], repeat: ['cannon', 'tesla'], rank: 'total' },
  trio: { repeat: ['tesla', 'cannon', 'gun'] },
  tesla: { repeat: ['tesla'] }, cannon: { repeat: ['cannon'] },
};
const maps = (start, count) => Array.from({ length: count }, (_, i) => board(start + i));

function roster() {
  for (const [id, w] of Object.entries(weapons)) console.log(id, w.cost, w.description);
  for (const [body, group] of Object.entries(soldiers)) {
    for (const [id, trait] of Object.entries(group)) console.log(body, id, trait);
  }
  for (const [id, [gain, condition]] of Object.entries(casings)) console.log(id, gain, condition);
  for (const [id, effect] of Object.entries(fillings)) console.log(id, effect);
}

const branches = PLAYABLE_TOWERS.flatMap(family => TOWERS[family].branches.map(({ id: branch }) => ({ family, branch, kills: 10 })));

// Replay the exact ordinary placements and times in Battle. Check cash, health,
// victims and final tick. A matching win alone would miss drift in the model.
function mirror() {
  const orders = [blind.total, blind.trio, { repeat: ['pump', 'mortar'] },
    { repeat: ['gun', 'laser'] }, ...PLAYABLE_TOWERS.map(kind => ({ repeat: [kind] })),
    ...branches.map(specialise => ({ repeat: [specialise.family], specialise }))];
  const errors = [];
  let games = 0;
  for (const map of maps(0, n)) for (const army of armies) for (const order of orders) {
    const result = forgeTrial(map, encounter(army, 0, false), order, { specialise: order.specialise });
    const game = new Battle(map.island, army);
    let clock = 0;
    const actions = result.kinds.map((kind, i) => {
      const cell = result.sites[i];
      const { facing } = map.sites(kind, order.rank ?? 'balanced').find(s => s.cell === cell);
      return { at: result.times[i], command: { type: 'build', kind, cell, facing } };
    });
    result.upgrades.forEach((at, i) => {
      if (at >= 0) actions.push({ at, command: { type: 'specialise', cell: result.sites[i],
        branch: order.specialise.branch } });
    });
    for (const { at, command } of actions.sort((a, b) => a.at - b.at)) {
      while (clock < at) {
        if (!clock) game.command({ type: 'start' });
        game.step();
        clock++;
      }
      const message = game.command(command);
      if (message) errors.push({ seed: map.island.seed, army, order, message });
    }
    if (!clock) game.command({ type: 'start' });
    while (clock++ <= 7200) game.step();
    const actual = game.snapshot();
    for (const key of ['hp', 'tick', 'kills', 'scrap']) {
      if (actual[key] !== result[key]) errors.push({ seed: map.island.seed, army, order, key, lab: result[key], real: actual[key] });
    }
    games++;
  }
  console.log(JSON.stringify({ games, errors: errors.length, examples: errors.slice(0, 12) }));
  if (errors.length) process.exitCode = 1;
}

function pilot() {
  const sample = maps(0, n);
  for (const pressure of [1, 1.5, 2, 2.5]) {
    for (const [name, plan] of Object.entries(blind)) {
      const results = armies.map(army => sample.map(m => forgeTrial(m, encounter(army, m.island.seed),
        plan, { pressure })));
      console.log(pressure, name, results.map(row => row.filter(r => r.won).length), 'out of', n);
    }
  }
}

const pressure = 1.5;
const opener = ['tesla', 'gun'];
function route(kind, recipe) {
  // Until recovery #10, all policies spend the same 175 Scrap on two ready
  // cells. Repeat the chosen family from then on, including future copies.
  const order = { opening: opener, repeat: [kind] };
  return recipe ? { ...fixed(kind, recipe), ...order } : order;
}

function record(r) {
  return { hp: r.hp, tick: r.tick, kills: r.kills, earned: r.bounty, triggers: r.activations,
    copies: r.fits.length, towers: r.kinds.length, chain: r.longest };
}

function screen() {
  // One complete factorial of weapons by recipes. Rotate board + population
  // across cells, so every recipe sees every army. Comparisons after this
  // exploratory pass always use complete matched blocks.
  const pool = maps(60000, 8).flatMap(map => armies.map(army =>
    ({ map, scenario: encounter(army, map.island.seed) })));
  const tests = [], bare = [];
  for (const [i, kind] of families.entries()) {
    for (const { map, scenario } of pool) {
      bare.push({ kind, army: scenario.army, seed: map.island.seed,
        ...record(forgeTrial(map, scenario, route(kind), { pressure })) });
    }
    for (const [j, casing] of cases.entries()) {
      for (const [k, filling] of loads.entries()) {
        const { map, scenario } = pool[(i * 7 + j * 5 + k) % pool.length];
        const result = forgeTrial(map, scenario, route(kind, { casing, filling }), { pressure });
        tests.push({ kind, casing, filling, army: scenario.army, seed: map.island.seed, ...record(result) });
      }
    }
    console.log(kind, tests.length, tests.slice(-recipes.length).filter(r => r.hp).length, 'wins');
  }
  writeFileSync('node_modules/.cache/lab/forge-base-screen.json', JSON.stringify({ tests, bare }));
}

const study = experiments({ stockFamilies: PLAYABLE_TOWERS, branches, maps, families, recipes, armies, encounter, salvage, forgeTrial, pressure, route, record, blind });
const attack = attacks({ families, maps, armies, stockFamilies: PLAYABLE_TOWERS, encounter, forgeTrial, record, pressure, salvage });
const commands = {
  roster, pilot, mirror, screen, ...study, ...attack,
  catalogue() {
    const screen = JSON.parse(readFileSync('node_modules/.cache/lab/forge-base-screen.json', 'utf8'));
    catalogue({weapons, soldiers, casings, fillings, TOWERS, screen});
  },
  all() {
    screen();
    study.overview();
    study.validate();
    study.holdout(n);
    attack.pairs(n);
    study.challenge(n);
  },
};
if (!Object.hasOwn(commands, mode)) throw new Error('Expected ' + Object.keys(commands).join(', '));
commands[mode](n);
