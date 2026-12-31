// Blind selection from the screen, validation on a second island bank,
// then comparisons on a third. Only the first bank contributes to estimates.
import { readFileSync, writeFileSync } from 'node:fs';

// Keep estimates derived from older rosters out of host selection and controls.
const home = 'node_modules/.cache/lab/forge-base-';
const read = stage => JSON.parse(readFileSync(home + stage + '.json', 'utf8'));
const save = (stage, rows) => writeFileSync(home + stage + '.json', JSON.stringify(rows));
const sum = rows => rows.reduce((a, b) => a + b, 0);
const avg = rows => rows.length ? sum(rows) / rows.length : 0;
const mean = rows => +avg(rows).toFixed(2);
const wins = rows => rows.filter(r => r.hp > 0).length;
const by = (rows, key) => Object.groupBy(rows, r => r[key]);
const top = (rows, score, n = 1) => rows.slice().sort((a, b) => score(b) - score(a)).slice(0, n);
const best = (rows, score) => top(rows, score)[0];
const label = p => p.kind + (p.recipe ? '/' + p.recipe.casing + '/' + p.recipe.filling : '');
const value = r => (r.hp > 0 ? 22 + r.hp : r.tick / 2400);
const key = r => [r.seed, r.army, r.kind].join(':');
const rank = rows => wins(rows) * 100 + avg(rows.map(value));

// Add the mean change for each part relative to the same board, army and
// family. This leaves combination-specific surprises for the test, so an
// unrepeatable outlier cannot become the agent's playbook.
function estimates(rows) {
  const { bare, tests } = rows;
  const baseline = new Map(bare.map(r => [key(r), r]));
  const grouped = by(tests, 'kind');
  const parts = (list, key) => Object.fromEntries(Object.entries(by(list, key))
    .map(([id, sample]) => [id, avg(sample.map(r => r.delta))]));
  const table = {};
  for (const [kind, sample] of Object.entries(grouped)) {
    for (const r of sample) r.delta = value(r) - value(baseline.get(key(r)));
    table[kind] = {
      raw: avg(bare.filter(r => r.kind === kind).map(value)),
      overall: avg(sample.map(r => r.delta)),
      c: parts(sample, 'casing'), f: parts(sample, 'filling'),
    };
  }
  return function prediction(kind, recipe, weight = 1) {
    const { raw, overall, c, f } = table[kind];
    return weight * raw + c[recipe.casing] + f[recipe.filling] - overall;
  };
}

function describe(rows) {
  return {
    games: rows.length, wins: wins(rows), hp: mean(rows.map(r => r.hp)),
    triggers: mean(rows.map(r => r.triggers)), inactive: rows.filter(r => !r.triggers).length,
    fit: mean(rows.map(r => r.copies)), towers: mean(rows.map(r => r.towers)),
  };
}

function overview() {
  const { tests, bare } = read('screen');
  const controls = new Map(bare.map(r => [key(r), r]));
  console.log('screen', describe(tests), 'control', describe(bare));
  const groups = by(tests, 'kind');
  for (const [kind, sample] of Object.entries(groups)) {
    const controlsHere = sample.map(r => controls.get(key(r)));
    console.log(kind, JSON.stringify({ ...describe(sample), baselineWins: wins(controlsHere),
      saved: sample.filter((r, i) => r.hp && !controlsHere[i].hp).length,
      lost: sample.filter((r, i) => !r.hp && controlsHere[i].hp).length }));
  }
  console.log('longest cascade', best(tests, r => r.chain));
  for (const keyName of ['casing', 'filling']) {
    const report = Object.entries(by(tests, keyName)).map(([name, sample]) => ({
      name, n: sample.length, net: wins(sample) - wins(sample.map(r => controls.get(key(r)))),
      idle: sample.filter(r => !r.triggers).length,
    }));
    console.log(keyName, report.sort((a, b) => b.net - a.net));
  }
}

export function experiments({ stockFamilies, branches, maps, families, recipes, armies, encounter, salvage, forgeTrial, pressure, route, record, blind }) {
  function sample(start, count, variants = true) {
    return maps(start, count).flatMap(m => armies.map(army =>
      ({ m, scenario: encounter(army, m.island.seed, variants) })));
  }

  function validate() {
    const predict = estimates(read('screen'));
    const pool = sample(61000, 8);
    const checks = [];
    const spam = [];
    for (const kind of families) {
      const selected = top(recipes, r => predict(kind, r), 3);
      for (const recipe of [undefined, ...selected]) {
        const arm = { kind, recipe };
        const rows = pool.map(({ m, scenario }) =>
          ({ army: scenario.army, ...record(forgeTrial(m, scenario, route(kind, recipe), { pressure })) }));
        checks.push({ ...arm, rows });
      }
    }
    for (const recipe of [
      { casing: 'contact', filling: 'gas' }, { casing: 'contact', filling: 'pitch' },
      { casing: 'contact', filling: 'beacon' }, { casing: 'traffic', filling: 'fuse' },
    ]) {
      for (const kind of ['gun', 'laser', 'pump', 'tesla', 'rattle', 'lens', 'gavel']) {
        for (const perContact of [false, true]) {
          const plan = route(kind, recipe);
          const rows = pool.map(({ m, scenario }) =>
            record(forgeTrial(m, scenario, plan, { pressure, perContact })));
          spam.push({ kind, recipe, perContact, rows });
        }
      }
    }
    save('validate', { checks, spam });
    reportValidation();
  }

  function reportValidation() {
    const { checks, spam } = read('validate');
    for (const crafted of [false, true]) {
      for (const r of top(checks.filter(r => !!r.recipe === crafted), r => rank(r.rows), 6)) {
        console.log('validated', label(r), describe(r.rows));
      }
    }
    const effects = [];
    for (let i = 0; i < spam.length; i += 2) {
      const a = spam[i], b = spam[i + 1];
      effects.push({ id: label(a), extra: wins(b.rows) - wins(a.rows),
        capped: wins(a.rows), unbounded: wins(b.rows),
        contacts: [a, b].map(p => mean(p.rows.map(r => r.triggers))) });
    }
    console.log('extra wins when lifting cap', top(effects, r => r.extra, 6));
  }

  function holdout(count) {
    const rows = [];
    const predict = estimates(read('screen'));
    const { checks } = read('validate');
    const pick = (crafted, army) => best(checks.filter(r => !!r.recipe === crafted),
      p => rank(p.rows.filter(r => !army || r.army === army)));
    const bare = pick(false), fixed = pick(true);
    const armyChoice = Object.fromEntries(armies.map(army => [army, pick(false, army).kind]));
    const production = route(bare.kind);
    const fixedPlan = route(fixed.kind, fixed.recipe);
    const exact = choices => choices.find(r => r.casing === fixed.recipe.casing && r.filling === fixed.recipe.filling);

    // Only the salvage and optional forecast reach the decision policy.
    // Any recommendation stays hypothetical until the qualifying kill.
    function choose(drop, available = families, weight = 1) {
      return best(available.flatMap(kind => drop.choices.map(recipe => ({ kind, recipe }))),
        c => predict(c.kind, c.recipe, weight));
    }
    function forge(drops, decision, pivot = false) {
      return {
        ...production, salvage: pivot ? drops : drops.slice(0, 1),
        choose(choices, learned) {
          let { kind, recipe } = decision;
          if (learned.length) {
            const prev = learned.at(-1);
            const legal = families.filter(k => learned.every(i => i.family !== k));
            const alt = choose({ choices }, legal);
            if (predict(alt.kind, alt.recipe) <= predict(prev.family, prev.recipe)) return;
            kind = alt.kind;
            recipe = alt.recipe;
          }
          return { make: { family: kind, recipe }, next: { repeat: [kind] } };
        },
      };
    }
    function run(m, scenario, policy, plan, rules = {}) {
      const r = forgeTrial(m, scenario, plan, { pressure, ...rules });
      const made = r.learned[0];
      const actual = r.kinds.slice(2);
      const popular = best(actual, k => actual.filter(t => t === k).length);
      const entry = {
        policy, seed: m.island.seed, army: scenario.army, ...record(r),
        built: popular, family: made?.family, recipe: made?.recipe,
        at: r.assembled[0], first: r.kinds[2], last: r.kinds.at(-1),
        changed: r.learned.length > 1, site: r.sites[2], sites: r.sites.join(','),
      };
      rows.push(entry);
      return entry;
    }

    for (const { m, scenario } of sample(62000, count)) {
      const seed = m.island.seed;
      const trial = (policy, plan, rules) => run(m, scenario, policy, plan, rules);
      const a = salvage(seed), b = salvage(seed + 100000).map((d, i) => ({ ...d, kills: a[i].kills }));
      const pa = choose(a[0]), pb = choose(b[0]);
      const adapt = forge(a, pa);
      const wait = {
        ...route(fixed.kind), salvage: a,
        choose(choices, learned) {
          const recipe = exact(choices);
          if (!learned.length && recipe) return { make: { family: fixed.kind, recipe } };
        },
      };
      trial('blind', blind.trio);
      trial('bare', production);
      trial('forecast', route(armyChoice[scenario.army]));
      trial('guaranteed', fixedPlan);
      trial('wait', wait);
      trial('random', forge(a, { kind: bare.kind, recipe: a[0].choices[0] }));
      trial('committed', forge(a, choose(a[0], [bare.kind])));
      trial('adaptive', adapt);
      trial('inert', adapt, { inert: true });
      trial('adaptiveB', forge(b, pb));
      trial('swapA', forge(a, { ...pa, kind: pb.kind }));
      trial('swapB', forge(b, { ...pb, kind: pa.kind }));
      trial('chaseLift', forge(a, choose(a[0], families, 0)));
      trial('pivot', forge(a, pa, true));
      trial('single', adapt, { single: true });
      trial('fee', adapt, { fit: 20 });
      trial('drought', forge(salvage(seed, 0.018), pa));
      trial('perContact', adapt, { perContact: true });
      trial('freePower', adapt, { bonus: true });
      trial('noCascade', adapt, { noSpread: true });
      for (const [name, rule] of [['basic', 1], ['stress', 2]]) {
        trial(name + 'Bare', production, { pressure: rule });
        trial(name + 'Blind', blind.trio, { pressure: rule });
        trial(name + 'Adapt', adapt, { pressure: rule });
      }
      const plain = encounter(scenario.army, seed, false);
      run(m, plain, 'plainBare', production);
      run(m, plain, 'plainAdapt', adapt);
    }
    const summary = { bare: bare.kind, fixed: label(fixed), armyChoice };
    save('held', { rows, summary });
    report();
  }

  function report() {
    const { rows, summary } = read('held');
    const grouped = by(rows, 'policy');
    console.log('Frozen controls', summary, rows.length, 'held battles');
    for (const [id, runs] of Object.entries(grouped)) {
      console.log(id, JSON.stringify({ ...describe(runs), byArmy: armies.map(a => wins(runs.filter(r => r.army === a))),
        flipsVsBare: [
          runs.filter((r, i) => r.hp && !grouped.bare[i].hp).length,
          runs.filter((r, i) => !r.hp && grouped.bare[i].hp).length,
        ],
      }));
    }
    for (const choice of ['adaptive', 'adaptiveB', 'chaseLift', 'pivot']) {
      console.log(choice, 'most purchased after opening', Object.fromEntries(
        Object.entries(by(grouped[choice], 'built')).map(([k, rows]) => [k, rows.length])),
      'pivots', grouped[choice].filter(r => r.changed).length);
    }
    const paired = grouped.adaptive.map((a, i) => {
      const b = grouped.adaptiveB[i], x = grouped.swapA[i], y = grouped.swapB[i];
      return { a, b, x, y, inversion: (a.hp - x.hp) * (y.hp - b.hp) < 0 };
    });
    for (const army of armies) {
      const group = paired.filter(r => r.a.army === army);
      const swaps = group.filter(({ a, b }) => a.family !== b.family);
      const change = swaps.filter(r => r.inversion);
      console.log(army, {
        decisions: swaps.length,
        thirdSite: swaps.filter(({ a, b }) => a.site !== b.site).length,
        mostPurchased: swaps.filter(({ a, b }) => a.built !== b.built).length,
        hpReversals: change.length,
        predicted: change.filter(({ a, b, x, y }) => a.hp > x.hp && b.hp > y.hp).length,
        bothSwitchWinners: change.filter(({ a, b, x, y }) => !!a.hp !== !!x.hp && !!b.hp !== !!y.hp).length,
      });
      const example = best(change, ({ a, b, x, y }) => a.hp + b.hp - x.hp - y.hp);
      if (example) console.log(JSON.stringify(example));
    }
  }

  function forks(count) {
    const predict = estimates(read('screen'));
    const results = [];
    for (const { m, scenario } of sample(63000, count)) {
      const [drop] = salvage(m.island.seed);
      for (const [family, both] of Object.entries(by(branches, 'family'))) {
        const recipe = best(drop.choices, r => predict(family, r));
        const plan = {
          ...route(family), salvage: [drop],
          choose: () => ({ make: { family, recipe } }),
        };
        const run = (gear, rule = {}) => {
          const result = forgeTrial(m, scenario, gear, { pressure, ...rule });
          return { ...record(result), forks: result.upgrades.filter(t => t >= 0).length };
        };
        const bare = run(route(family));
        const forge = run(plan);
        const fee = run(plan, { fit: 40 });
        for (const b of both) {
          const rule = { specialise: { ...b, kills: drop.kills } };
          results.push({ seed: m.island.seed, army: scenario.army, family, branch: b.branch, recipe, bare, forge, fee,
            branchOnly: run(route(family), rule), combined: run(plan, rule) });
        }
      }
    }
    save('forks', results);
    reportForks();
  }

  function reportForks() {
    const results = read('forks');
    for (const [branch, rows] of Object.entries(by(results, 'branch'))) {
      const count = id => wins(rows.map(r => r[id]));
      console.log(branch, {
        n: rows.length, baseline: count('bare'), branch: count('branchOnly'), forge: count('forge'),
        fee: count('fee'), both: count('combined'),
        gain: rows.filter(r => r.combined.hp && !r.forge.hp).length,
        cost: rows.filter(r => !r.combined.hp && r.forge.hp).length,
        withoutExtraCost: rows.filter(r => r.combined.hp && !r.fee.hp).length,
        copiesLost: mean(rows.map(r => r.forge.towers - r.combined.towers)),
      });
    }
  }

  // Follow up the selected universal order and recipient swap on fresh
  // islands. The two named recipes are guaranteed here to isolate the
  // mechanism. Random salvage is tested separately on exactly these roads.
  function challenge(count) {
    const predict = estimates(read('screen'));
    const rows = [];
    for (const { m, scenario } of sample(65000, count)) {
      const seed = m.island.seed;
      const [drop] = salvage(seed);
      const choices = families.map(kind => {
        const recipe = best(drop.choices, r => predict(kind, r));
        return { kind, recipe, score: predict(kind, recipe) };
      });
      function run(id, plan, settings = {}) {
        const r = forgeTrial(m, scenario, plan, { pressure, ...settings });
        rows.push({ id, seed, army: scenario.army, family: r.learned[0]?.family, ...record(r) });
      }
      for (const { kind, recipe } of choices) {
        const plan = {
          ...route('lens'), salvage: [drop],
          choose: () => ({ make: { family: kind, recipe }, next: { repeat: [kind] } }),
        };
        run(kind, plan);
        if (kind === 'iris') run('irisFirst', { ...plan, choose: () => ({
          make: { family: kind, recipe: drop.choices[0] }, next: { repeat: [kind] },
        }) });
      }
      const last = rows.slice(-families.length - 1);
      for (const [id, pool] of [
        ['adaptive', choices], ['sansIris', choices.filter(p => p.kind !== 'iris')],
        ['stock', choices.filter(p => stockFamilies.includes(p.kind))],
      ]) {
        const pick = best(pool, r => r.score);
        rows.push({ ...last.find(r => r.id === pick.kind), id });
      }
      const spam = route('gun', { casing: 'handoff', filling: 'dust' });
      run('blindPair', { repeat: ['pendulum', 'lock'] });
      run('spam', spam);
      run('otherFamily', spam, { crossFamily: true });
      run('triadDust', route('gun', { casing: 'triad', filling: 'dust' }));
      run('teslaPitch', route('tesla', { casing: 'handoff', filling: 'pitch' }));
      run('pressSlag', route('press', { casing: 'near', filling: 'slag' }));
      run('alternateSites', { ...spam, rank: 'upstream' });
      run('bendSites', { ...spam, rank: 'bend' });
      run('half', spam, { power: 0.5 });
      run('one', spam, { single: true });
      run('tax', spam, { fit: 20 });
      run('extraHull', spam, { pressure: 2 });
      run('noConversion', route('gun'));
      for (const [id, casing] of [['cold', 'ice'], ['contact', 'contact']]) {
        const kit = route('gun', { casing, filling: 'pitch' });
        run(id, kit);
      }
      if (scenario.army === 'convoy') {
        for (const kind of ['iris', 'repeater']) {
          run(kind + 'Glass', route(kind, { casing: 'glass', filling: 'skip' }));
          run(kind + 'Grip', route(kind, { casing: 'grip', filling: 'dust' }));
        }
      }
    }
    save('challenge', rows);
    reportChallenge();
  }

  function reportChallenge() {
    const rows = read('challenge');
    const cases = by(rows, 'id');
    const summary = runs => ({ id: runs[0].id, ...describe(runs),
      byArmy: armies.map(a => wins(runs.filter(r => r.army === a))),
    });
    const leaders = top(families.map(k => cases[k]), rank, 6);
    for (const entries of leaders) console.log('committed', JSON.stringify(summary(entries)));
    for (const [id, entries] of Object.entries(cases)) {
      if (!families.includes(id)) console.log(JSON.stringify(summary(entries)));
    }
    for (const id of ['adaptive', 'sansIris', 'stock']) {
      console.log(id, Object.fromEntries(Object.entries(by(cases[id], 'family')).map(([k, r]) => [k, r.length])));
    }
    const crossed = cases.irisGlass.map((a, i) => ({
      a, b: cases.repeaterGrip[i], x: cases.repeaterGlass[i], y: cases.irisGrip[i],
    }));
    console.log('reciprocal Convoy reversals on transfer', {
      n: crossed.length,
      hp: crossed.filter(({ a, b, x, y }) => a.hp > x.hp && b.hp > y.hp).length,
      win: crossed.filter(({ a, b, x, y }) => a.hp && b.hp && !x.hp && !y.hp).length,
    });
  }

  return { validate, reportValidation, overview, holdout, report, forks, reportForks, challenge, reportChallenge };
}
