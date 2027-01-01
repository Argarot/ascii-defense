// Manual, bounded design study. See campaign.md for policy and case selection.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { argv, stdout } from 'node:process';
import { island } from '../../field/islands.mjs';
import { family, parts } from '../catalog.mjs';
import { shuffle } from '../../workshop/rng.mjs';
import { arsenals, decode, encode } from '../replay.mjs';
import { heavies, pilot, play, policies } from './harness.mjs';
import { spam } from './spam.mjs';
import { route } from './strategies.mjs';

const plans = {...policies,spam};
const print = data => stdout.write(JSON.stringify(data)+'\n');
const total = values => values.reduce((n,v) => n+v,0);
const tally = (runs,test) => runs.filter(test).length;
const unique = values => [...new Set(values)];
const count = values => Object.fromEntries(unique(values).map(v => [v,tally(values,x => x === v)]));
const sumField = (trace,field) => {
  const result = {};
  for (const row of trace) for (const [key,v] of Object.entries(row[field])) result[key] = (result[key] ?? 0)+v;
  return result;
};

function confirmation() {
  const used = new Map(), cases = [];
  for (let seed=61000; seed<62000 && cases.length<60; seed++) {
    const layout = island(seed).layout;
    const group = used.get(layout) ?? 0;
    if (group === 4) continue;
    for (const i of [0,1,2]) cases.push({seed,army:62010+group*3+i,draw:63000+cases.length});
    used.set(layout,group+1);
  }
  assert.deepEqual([...used.values()],[4,4,4,4,4]);
  return cases;
}

// Match the unfiltered stream. A different earned kit can remove a card.
function verify({trace}) {
  for (const {entry,wave,draft,cards} of trace) {
    if (draft !== 'part') continue;
    const raw = shuffle(parts,entry.draw,'drop'+(wave-1)).map(p => p.id);
    const expected = raw.filter(id => !entry.known.includes(id));
    assert.deepEqual(cards.slice(0,2),expected.slice(0,2));
  }
}

function measure(name,{config,trace,hp,state}) {
  const damage = sumField(trace,'damageByFamily');
  const ordered = Object.keys(damage).sort((a,b) => damage[b]-damage[a]);
  const fitted = trace.flatMap(w => w.before.towers);
  const used = unique(fitted.flatMap(t => t.parts));
  const shared = used.filter(key => unique(fitted.filter(t => t.parts.includes(key)).map(t => t.family)).length > 1);
  const heavy = trace.find(w => w.before.towers.some(t => heavies.includes(t.family)));
  const branch = name === 'pivot' && trace.find(w => route(w.before.known));
  const spend = total(state.towers.map(t => family(t.family).cost));
  assert.equal(spend+state.scrap,100+40*(trace.length-1));
  return {
    ...config,layout:state.map.layout,name,hp,last:trace.length,life:trace.map(w => w.hp),
    ticks:total(trace.map(w => w.ticks)),spend,scrap:state.scrap,
    lead:ordered[0],main:ordered.filter(id => damage[id]*10 >= total(Object.values(damage))),
    damage,stats:sumField(trace,'stats'),gear:sumField(trace,'gearStats'),
    families:state.towers.map(t => t.family),known:state.known,used,shared,
    heavy:heavy?.wave,branch:branch?.wave,pair:branch ? route(branch.before.known).pair : undefined,
    drafts:tally(trace,w => w.draft === 'part'),
    declined:tally(trace,w => w.draft === 'part' && !w.choice),
  };
}

function summary(runs) {
  const mean = f => Math.round(10*total(runs.map(f))/runs.length)/10;
  return {
    n:runs.length,wins:tally(runs,r => r.hp),perfect:tally(runs,r => r.hp===15),
    hp:mean(r => r.hp),wavesCleared:mean(r => r.last - Number(!r.hp)),
    earlyDefeat:tally(runs,r => r.last<5),spend:mean(r => r.spend),
    offers:mean(r => r.drafts),declined:mean(r => r.declined),fitted:mean(r => r.used.length),
    shared:tally(runs,r => r.shared.length),heavy:tally(runs,r => r.heavy),
    routed:tally(runs,r => r.branch),leaders:count(runs.map(r => r.lead)),
    main:mean(r => r.main.length),uniquePartners:unique(runs.map(r => r.main.slice(0,2).join('+'))).length,
    activated:count(runs.flatMap(r => Object.keys(r.stats))),
    encountered:count(runs.flatMap(r => Object.keys(r.gear))),
  };
}
function paired(base,next) {
  assert.deepEqual(base.map(r => r.draw),next.map(r => r.draw));
  return {
    gain:next.filter((r,i) => r.hp && !base[i].hp).map(r => r.draw),
    loss:next.filter((r,i) => !r.hp && base[i].hp).map(r => r.draw),
    better:tally(next,(r,i) => r.hp>base[i].hp),
    worse:tally(next,(r,i) => r.hp<base[i].hp),
    totalHP:total(next.map((r,i) => r.hp-base[i].hp)),
  };
}

function report(rows) {
  const get = (mode,name) => rows.filter(r => r.arsenal===mode && r.name===name);
  for (const arsenal of arsenals) {
    for (const name of Object.keys(plans)) {
      const runs = get(arsenal,name);
      print({arsenal,name,...summary(runs)});
      if (arsenal!=='full') print({arsenal,vs:'full',name,...paired(get('full',name),runs)});
      const comparison = {commit:'skip',adapt:'commit',heavy:'adapt',pivot:'commit',spam:'adapt'}[name];
      if (comparison) print({arsenal,name,vs:comparison,...paired(get(arsenal,comparison),runs)});
    }
  }
}

function simple(s) {
  const state = {...s};
  delete state.map;
  return state;
}

function example(arsenal,name,seed,army,draw) {
  const config = {arsenal,seed:Number(seed),army:Number(army),draw:Number(draw)};
  const result = play(config,plans[name]);
  verify(result);
  const before = result.trace.at(-1).before;
  const hash = encode(before);
  assert.deepEqual(decode(hash),before);
  print({summary:measure(name,result),actions:result.state.actions,hash});
  for (const row of result.trace) {
    const {entry,before,...other} = row;
    print({...other,available:entry.available,known:before.known,towers:before.towers});
  }
}

const [cmd,...args] = argv.slice(2);
if (cmd === '--example') example(...args);
else {
  if (!['--pilot','--confirm'].includes(cmd)) throw new Error('Select --pilot, --confirm or --example mode policy seed army draw');
  const cases = cmd === '--pilot' ? pilot : confirmation();
  const rows = [], traces = {adapt:[],heavy:[]};
  let uniqueBattles = 0, waves = 0;
  for (const c of cases) {
    const memo = new Map();
    for (const arsenal of arsenals) {
      let controls;
      for (const [name,policy] of Object.entries(plans)) {
        const result = play({...c,arsenal},policy,{memo});
        verify(result);
        const sites = result.trace.map(w => w.before.towers.map(t => [t.family,t.site]));
        if (name === 'skip') controls = sites;
        if (name === 'commit') {
          const n = Math.min(sites.length,controls.length);
          assert.deepEqual(sites.slice(0,n),controls.slice(0,n));
        }
        if (traces[name] && args.includes('--traces')) {
          const trace = result.trace.map(({entry,before,...w}) => ({
            ...w,entry:simple(entry),before:simple(before),
            towers:before.towers,available:before.available,known:before.known,
          }));
          traces[name].push({config:result.config,hp:result.hp,trace});
        }
        const row = measure(name,result);
        rows.push(row);
        if (args.includes('--rows')) print({row});
        waves += result.trace.length;
      }
    }
    uniqueBattles += memo.size;
  }
  if (args.includes('--traces')) for (const [name,runs] of Object.entries(traces)) {
    writeFileSync('out/arsenal/'+name+'.json',JSON.stringify(runs));
  }
  print({runs:rows.length,waves,uniqueBattles});
  report(rows);
}
