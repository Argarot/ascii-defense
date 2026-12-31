// Summarise the already measured lines without replaying the study.
import { readFileSync, writeFileSync } from 'node:fs';
import console from 'node:console';
const out = 'out/rosters/';
const read = (file) => JSON.parse(readFileSync(out + file + '.json', 'utf8'));
const rows = read('runs'),
  examples = read('examples'),
  trees = read('trees');
const selected = {};
for (const [game, cases] of Object.entries(examples)) {
  const all = rows.filter((r) => r.game === game);
  const pairs = trees.filter((t) => t.game === game).map((t) => t.result);
  const tally = new Map();
  const builds = all.map((r) => r.line[0]).filter((w) => w.win);
  for (const row of all)
    for (const sub of row.subs.filter((v) => !v.win)) {
      const x = tally.get(sub.id) || { count: 0, early: 0 };
      x.count++;
      if (sub.wave <= 4) x.early++;
      tally.set(sub.id, x);
    }
  const needed = [...tally.entries()].sort((a, b) => b[1].count - a[1].count);
  const shared = builds.length
    ? builds[0].path.slice(1).filter((id) => id !== 'plain' && builds.every((t) => t.path.includes(id)))
    : [];
  const withAlternatives = pairs.filter((r) => r.viableStarters > 1).length;
  const byPick = pairs.map((t) => ({
    map: t.map,
    deal: t.deal,
    wins: t.wins,
    lists: t.lists,
    earliest: t.earliestTerminal,
    byThird: t.depths[2].viable,
    allThird: t.depths[2].lists,
    forced: t.depths[2].forced,
  }));
  const keys = all.filter((r) => Object.values(cases).some((c) => c.code === r.line[0].code));
  const example = keys.find((r) => r.line[0].code === cases.informed.code);
  const countAll = all.filter((r) => r.subs.some((v) => !v.win && v.wave <= 4)).length;
  const countMulti = all.filter(
    (r) => new Set(r.subs.filter((v) => !v.win && v.wave <= 4).map((v) => v.id)).size > 1,
  ).length;
  selected[game] = {
    informedWins: builds.length,
    earlyDependence: countAll,
    twoEarly: countMulti,
    needed,
    shared,
    withAlternatives,
    byPick,
    examples: keys.map(({ map, deal, line, subs }) => ({ map, deal, informed: line[0], subs })),
  };
  console.log(
    game,
    'winning lines with vulnerable early picks',
    countAll,
    countMulti,
    'shared',
    shared,
    'top',
    needed[0],
  );
  console.log(
    'recorded',
    example.line[0].code,
    example.line[0].steps.map((s) => s.name).join(' / '),
    example.line[0].steps.at(-1).stats,
  );
  console.log(
    'trees',
    byPick.map((p) => [p.wins, p.lists, p.earliest, p.byThird, p.allThird].join('/')).join(' '),
  );
}
writeFileSync(out + 'insights.json', JSON.stringify(selected, null, 2) + '\n');
