// Independent attack. Learn an opening pair, repeat it unchanged, and keep
// buying only copies. No starter outside the pair or forecast information.
import { writeFileSync, readFileSync } from 'node:fs';

const cache = 'node_modules/.cache/lab/forge-base-pairs.json';
const won = row => Number(row.hp > 0);
const sum = list => list.reduce((a, b) => a + b, 0);
const wins = list => sum(list.map(won));
const mean = list => +(sum(list) / list.length).toFixed(2);
const score = rows => 100 * wins(rows) + mean(rows.map(r => r.hp));
const strongest = (list, k) => list.slice().sort((a, b) => b.score - a.score).slice(0, k);
const summarize = list => ({
  n: list.length, wins: wins(list), hp: mean(list.map(r => r.hp)), towers: mean(list.map(r => r.towers)),
});

export function attacks({ families, maps, armies, stockFamilies, encounter, forgeTrial, record, pressure, salvage }) {
  const retail = pair => pair.every(k => stockFamilies.includes(k));
  const pool = (first, count) => maps(first, count).flatMap(m =>
    armies.map(a => ({ m, s: encounter(a, m.island.seed) })));

  function pairs(count) {
    const training = pool(64000, 4);
    const validation = pool(64100, 16);
    const unseen = pool(64200, count);
    function measure(order, sample) {
      const rows = sample.map(({ m, s }) => forgeTrial(m, s, { repeat: order }, { pressure }));
      return { order, score: score(rows), wins: wins(rows) };
    }
    const rounds = [];
    for (const left of families) {
      for (const right of families) rounds.push(measure([left, right], training));
      console.log('screened', rounds.length, 'pairs');
    }
    const shortlist = new Set([...strongest(rounds, 12), ...strongest(rounds.filter(p => retail(p.order)), 6)]);
    const validated = [...shortlist].map(p => measure(p.order, validation));
    const open = strongest(validated, 1)[0];
    const stock = strongest(validated.filter(p => retail(p.order)), 1)[0];
    const samples = [], exclusions = [];
    for (const [league, { order }] of Object.entries({ open, stock })) {
      for (const { m, s } of unseen) {
        const seed = m.island.seed;
        const run = (mode, scenario = s, rule = {}, plan = { repeat: order }) => {
          const r = forgeTrial(m, scenario, plan, { pressure, ...rule });
          const row = { league, seed, army: s.army, mode, ...record(r) };
          samples.push(row);
          return row;
        };
        const reference = run('pair');
        run('leftOnly', s, {}, { repeat: [order[0]] });
        run('rightOnly', s, {}, { repeat: [order[1]] });
        run('reverse', s, {}, { repeat: order.slice().reverse() });
        run('stockBodies', encounter(s.army, seed, false));
        run('noRamp', s, { pressure: 1 });
        run('harder', s, { pressure: 2 });
        run('total', s, {}, { repeat: order, rank: 'total' });
        run('noChoice', s, {}, {
          repeat: order, salvage: salvage(seed).slice(0, 1),
          choose: choices => ({ make: { family: order[0], recipe: choices[0] } }),
        });
        const traits = new Set(s.arrivals.filter(a => a.trait !== a.kind).map(a => a.trait));
        for (const trait of traits) {
          // Keep the same bodies and packs. Revert only this behaviour.
          const arrivals = s.arrivals.map(a => a.trait === trait ? { ...a, trait: a.kind } : a);
          const clean = forgeTrial(m, { ...s, arrivals }, { repeat: order }, { pressure });
          exclusions.push({
            league, army: s.army, seed, trait,
            gained: won(clean) - won(reference), hp: clean.hp - reference.hp,
          });
        }
      }
    }
    writeFileSync(cache, JSON.stringify({ rounds, validated, open, stock, samples, exclusions }));
    reportPairs();
  }

  function reportPairs() {
    const { validated, open, stock, samples, exclusions } = JSON.parse(readFileSync(cache, 'utf8'));
    console.log('validated', validated);
    for (const [league, champ] of Object.entries({ open, stock })) {
      const leagueRows = samples.filter(r => r.league === league);
      console.log(league, champ, 'validation on 48 battles');
      for (const [mode, rows] of Object.entries(Object.groupBy(leagueRows, r => r.mode))) {
        console.log(mode, summarize(rows), armies.map(a => wins(rows.filter(r => r.army === a))));
      }
      const excluded = Object.groupBy(exclusions.filter(r => r.league === league), r => r.trait);
      const deltas = Object.entries(excluded).map(([trait, rows]) => ({
        trait, n: rows.length, wins: sum(rows.map(r => r.gained)), hp: mean(rows.map(r => r.hp)),
        any: rows.filter(r => r.hp).length,
      }));
      console.log('single-trait removals', deltas.sort((a, b) => b.wins - a.wins || b.hp - a.hp));
    }
  }
  return { pairs, reportPairs };
}
