import { MAX_HP, TOWERS, type TowerKind } from '@ascii-defense/engine';
import { armies, checkPanel, orders, type Panel, type Row } from './panel';

const families = (Object.keys(TOWERS) as TowerKind[]).sort();
const forks = families.flatMap(k => TOWERS[k].branches.map(b => b.id));
const cuts = new Set<string>([...families, ...forks, 'upgrades']);

// Exclude the whole strategy, including any unpaid intent. Even the first
// firing position can depend on the branch the buyer plans to take.
export function legal(drop: string[]) {
  const exclusions = new Set(drop);
  if (drop.some(id => !cuts.has(id))) throw Error('Expected cuts from: ' + [...cuts].join(', '));
  const allowed = orders.flatMap(({ opening, repeat }, i) =>
    [...opening, repeat].some(({ kind, branch }) => exclusions.has(kind) ||
      (branch && (exclusions.has(branch) || exclusions.has('upgrades')))) ? [] : [i]);
  if (!allowed.length) throw Error('No legal purchases left');
  return allowed;
}

// Precommit a strategy by training wins, flawless wins, then HP. Prefer
// the cheaper winner on ties. Registry order supplies the final tie break.
export function pick(train: Row[], allowed: number[]) {
  const score = allowed.map(i => {
    let wins = 0, full = 0, hp = 0, cost = 0;
    for (const row of train) {
      const r = row.fights[i];
      if (!r.won) continue;
      wins++;
      full += Number(r.hp === MAX_HP);
      hp += r.hp;
      cost += r.spent;
    }
    return { i, wins, full, hp, cost };
  });
  return score.sort((a, b) => b.wins - a.wins || b.full - a.full || b.hp - a.hp ||
    a.cost - b.cost || a.i - b.i)[0].i;
}

export function compare(train: Row[], test: Row[], drop: string[]) {
  const allowed = legal(drop);
  const fixed = pick(train, allowed);
  const byArmy = new Map(armies.map(army => [army, pick(train.filter(r => r.army === army), allowed)]));
  const readings = test.map(({ seed, army, fights }) => {
    const best = Math.max(...allowed.map(i => fights[i].hp));
    return { seed, army, best, fixed: fights[fixed], informed: fights[byArmy.get(army)!] };
  });
  return { fixed: orders[fixed].id, byArmy, readings, count: allowed.length };
}

type Reading = ReturnType<typeof compare>['readings'][number];

function stats(values: number[]) {
  const wins = values.filter(hp => hp > 0).length;
  const perfect = values.filter(hp => hp === MAX_HP).length;
  return wins + '/' + perfect;
}

// All comparisons run on exactly the same ordered test rows.
function swings(rows: Reading[], before: Reading[]) {
  const gains: string[] = [], losses: string[] = [];
  for (const [i, r] of rows.entries()) {
    const a = before[i].fixed.won;
    if (r.fixed.won !== a) (a ? losses : gains).push(r.seed + '/' + r.army);
  }
  return '+' + gains.length + ' -' + losses.length + ' ' + [gains[0], losses[0]].filter(Boolean).join(' ');
}

// A branch can matter even if some unrelated shopping list wins every map.
// Vary the first purchase only. Allow the buyer to aim the new weapon and
// let its price delay later purchases. Same tail, same island, same army.
export function forkEffects(rows: Row[]) {
  const pairs = orders.flatMap(({ opening, repeat }, i) =>
    opening.length <= 1 && !repeat.branch ? [{ first: opening[0] ?? repeat, tail: repeat.kind, i }] : []);
  const changes = [];
  for (const kind of families) {
    for (const { id } of TOWERS[kind].branches) {
      let gained = 0, lost = 0, funded = 0;
      const unique: string[] = [];
      for (const tail of families) {
        const group = pairs.filter(p => p.first.kind === kind && p.tail === tail);
        const base = group.find(p => !p.first.branch)!;
        const choice = group.find(p => p.first.branch === id)!;
        for (const { seed, army, fights } of rows) {
          const r = fights[choice.i];
          if (r.buys[0]?.branch !== id) continue;
          funded++;
          if (r.won && !fights[base.i].won) {
            gained++;
            if (!group.some(p => p !== choice && fights[p.i].won)) unique.push([seed, army, tail].join('/'));
          }
          if (!r.won && fights[base.i].won) lost++;
        }
      }
      changes.push({ kind, id, gained, lost, unique, funded });
    }
  }
  return changes;
}

export function report(panel: Panel, extra?: string[]) {
  checkPanel(panel);
  const { settings, rows } = panel;
  const split = settings.start + settings.train;
  const train = rows.filter(r => r.seed < split);
  const test = rows.filter(r => r.seed >= split);
  const baseline = compare(train, test, []);
  const text = [
    panel.revision + ' ' + JSON.stringify(settings),
    orders.length * rows.length + ' battles. Held out ' + test.length + ' fights on ' + settings.test +
      ' islands from ' + split + '. All result pairs are wins/flawless.',
    'Fixed picks one plan before validation. Army picks one per army. Best sees the outcome of every legal plan.',
    'Cut | plans | frozen shopping list | fixed | army | best | changes to fixed wins vs intact (first gained/lost)',
  ];
  function line(drop: string[], detailed = false) {
    const { fixed, byArmy, readings, count } = drop.length ? compare(train, test, drop) : baseline;
    text.push([drop.join('+') || 'none', count, fixed,
      stats(readings.map(r => r.fixed.hp)), stats(readings.map(r => r.informed.hp)),
      stats(readings.map(r => r.best)), swings(readings, baseline.readings)].join(' | ').trim());
    if (detailed) {
      for (const [army, plan] of byArmy) {
        const subset = readings.filter(r => r.army === army);
        text.push('  ' + army + ' ' + orders[plan].id + ' ' + stats(subset.map(r => r.informed.hp)));
      }
    }
  }
  line([], true);
  if (extra) line(extra, true);
  else {
    for (const id of cuts) line([id]);
    for (const group of [['frost', 'pump'], ['frost', 'relay'], ['frost', 'pump', 'upgrades']]) {
      if (group.every(id => cuts.has(id))) line(group);
    }
    text.push('', 'Use only the named base weapon, no specialisation.',
      'Repeat | wins/flawless | ' + armies.join(' | ') + ' | first loss');
    for (const { id, repeat } of orders.filter(o => o.opening.length === 0 && !o.repeat.branch)) {
      const i = panel.orderIds.indexOf(id);
      const first = test.find(r => !r.fights[i].won);
      text.push([repeat.kind, stats(test.map(r => r.fights[i].hp)),
        ...armies.map(a => stats(test.filter(r => r.army === a).map(r => r.fights[i].hp))),
        first ? first.seed + '/' + first.army : '-'].join(' | '));
    }
    text.push('', 'Change only the opening branch. Repeat each base family in turn.',
      'Branch | bought | gained vs base | lost vs base | only winning fork incl. base | example seed/army/tail');
    for (const { kind, id, gained, lost, unique, funded } of forkEffects(test)) {
      text.push([kind + '.' + id, funded, gained, lost, unique.length, unique[0] ?? '-'].join(' | '));
    }
  }
  return text.join('\n');
}
