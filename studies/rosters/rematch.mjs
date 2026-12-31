import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import console from 'node:console';
import { train, attack } from './attack.mjs';
import { revised, alternate } from './editions.mjs';
import { health, waves, resolve, encode } from './run.mjs';
import oldPlans from './evidence/plans.json' with { type: 'json' };

const root = 'out/rosters/';
mkdirSync(root, { recursive: true });
const variants = {},
  panels = {},
  csv = [],
  plans = {};
for (const v of revised) plans[v.id] = train(v);
for (const v of revised) {
  const g = alternate(v),
    data = [];
  assert.deepEqual(v.roster.towers, g.roster.towers);
  const old = (p, o) => attack(oldPlans[g.id], p, o),
    fresh = (p, o) => attack(plans[v.id], p, o);
  for (let m = 3001; m <= 3024; m++)
    for (let d = 4001; d <= 4012; d++) {
      const states = [g.create(m, d), v.create(m, d)];
      const first = states[0].offer([]).choices.map((c) => c.id);
      const cache = [new Map(), new Map()];
      const ids = [],
        row = { map: m, deal: d };
      function play(game, key, pick) {
        const i = game === g ? 0 : 1;
        const sim = states[i];
        const path = [],
          records = [];
        let hp = health;
        for (let w = 0; w < waves; w++) {
          const o = sim.offer(path);
          ids[w] ??= o.choices.map((c) => c.id);
          assert.deepEqual(
            o.choices.map((c) => c.id),
            ids[w],
          );
          const id = pick(path, o);
          const token = JSON.stringify([...path, id]);
          if (hp > 0) {
            if (!cache[i].has(token)) cache[i].set(token, resolve(sim, path, id));
            const r = cache[i].get(token);
            records.push(r);
            hp -= r.damage;
          }
          // Supply a six-decision policy even on death for the other edition.
          // Never credit a defeated run with unplayed purchases or kills.
          path.push(id);
        }
        const r = {
          win: hp > 0,
          clean: hp === health,
          hp: Math.max(0, hp),
          wave: records.length,
          code: encode(game, m, d, records),
          opening: records[0].damage < health,
        };
        row[key] = r;
        csv.push([game.id, m, d, key, r.code, +r.win, r.hp, r.wave, records.map((x) => x.damage).join('/')]);
        return path;
      }
      const a = play(g, 'original', g.pick),
        b = play(v, 'revised', v.pick);
      play(g, 'oldBlind', old);
      play(v, 'transferred', old);
      play(v, 'retrained', fresh);
      play(v, 'originalPicks', (p) => a[p.length]);
      play(g, 'revisedPicks', (p) => b[p.length]);
      for (const starter of first) {
        const plain = (p) => (p.length ? 'plain' : starter);
        play(g, 'plain-' + starter, plain);
        play(v, 'standard-' + starter, plain);
      }
      data.push(row);
    }
  function count(fn) {
    return data.filter(fn).length;
  }
  const pair = (a, b) => ({
    gained: count((r) => !r[a].win && r[b].win),
    lost: count((r) => r[a].win && !r[b].win),
  });
  const scores = {};
  for (const key of Object.keys(data[0]).slice(2)) {
    scores[key] = {
      wins: count((r) => r[key].win),
      clean: count((r) => r[key].clean),
      diedAtStart: count((r) => !r[key].opening),
    };
  }
  const plainMaps = (pre) => [
    ...new Set(
      data.filter((r) => Object.keys(scores).some((k) => k.startsWith(pre) && r[k].win)).map((r) => r.map),
    ),
  ];
  const example = (r) => (r ? { before: r.original, after: r.originalPicks, revised: r.revised } : null);
  panels[v.id] = {
    n: data.length,
    scores,
    originalPlainMaps: plainMaps('plain-'),
    revisedPlainMaps: plainMaps('standard-'),
    changedRuleOnly: pair('original', 'originalPicks'),
    changedRuleAndPicks: pair('original', 'revised'),
    informedOverRetrained: pair('retrained', 'revised'),
    plan: plans[v.id],
    rescued: example(data.find((r) => r.originalPicks.win && !r.original.win)),
    regression: example(data.find((r) => !r.originalPicks.win && r.original.win)),
    example: data.find((r) => r.revised.win && !r.retrained.win) ?? data[0],
  };
  const main = panels[v.id].example;
  const loss = data.find((r) => !r.revised.win && r.retrained.win) || data.find((r) => !r.revised.win);
  variants[v.id] = {
    informed: main.revised,
    fixed: main.retrained,
    loss: loss?.revised,
    counter: loss?.retrained,
  };
  console.log(v.id, scores, panels[v.id].changedRuleAndPicks);
}
writeFileSync(root + 'rematch.json', JSON.stringify(panels, null, 2) + '\n');
writeFileSync(
  root + 'rematch.csv',
  'game,map,deal,policy,code,win,hp,wave,damageByWave\n' + csv.map((r) => r.join(',')).join('\n') + '\n',
);
writeFileSync(root + 'variants.json', JSON.stringify(variants, null, 2) + '\n');
