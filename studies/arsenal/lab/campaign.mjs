// Manual, bounded design study. See campaign.md for policy and case selection.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { argv, stdout } from 'node:process';
import { island } from '../../field/islands.mjs';
import { coord, family, parts, validKit } from '../catalog.mjs';
import { shuffle } from '../../workshop/rng.mjs';
import { act, arsenals, decode, encode } from '../replay.mjs';
import { heavies, pilot, play, policies, starters } from './harness.mjs';
import { spam } from './spam.mjs';
import { route, routes } from './strategies.mjs';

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
    const expected = raw.filter(id => !entry.known.includes(id) && entry.available.some(f => validKit(f,[id])));
    const usable = key => starters.some(id => validKit(id,[key]));
    const shown = expected.slice(0,3);
    if (!shown.some(usable)) shown[2] = expected.find(usable);
    assert.deepEqual(cards,shown);
  }
}

function measure(name,{config,trace,hp,state}) {
  const damage = sumField(trace,'damageByFamily');
  const ordered = Object.keys(damage).sort((a,b) => damage[b]-damage[a]);
  const main = ordered.filter(id => damage[id]*10 >= total(Object.values(damage)));
  const fitted = trace.flatMap(w => w.before.towers);
  const used = unique(fitted.flatMap(t => t.parts));
  const shared = used.filter(key => unique(fitted.filter(t => t.parts.includes(key)).map(t => t.family)).length > 1);
  const heavy = trace.find(w => w.before.towers.some(t => heavies.includes(t.family)));
  const branch = name === 'pivot' && trace.find(w => route(w.before.known));
  // Both effects must fire in a wave with at least one joint fitting.
  // Counts are wave-wide, so this cannot prove a particular hit combined them.
  const pairs = routes.filter(({pair}) => trace.some(w =>
    w.before.towers.some(t => pair.every(key => t.parts.includes(key))) &&
    pair.every(key => w.stats[key] > 0))).map(r => r.pair.join('+'));
  const spend = total(state.towers.map(t => family(t.family).cost));
  assert.equal(spend+state.scrap,100+40*(trace.length-1));
  return {
    ...config,layout:state.map.layout,name,hp,last:trace.length,life:trace.map(w => w.hp),
    ticks:total(trace.map(w => w.ticks)),spend,scrap:state.scrap,
    lead:ordered[0],main,pairs,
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
    joint:count(runs.flatMap(r => r.pairs)),
    mainTypes:count(runs.flatMap(r => unique(r.main.map(id => family(id).tags[0])))),
    main:mean(r => r.main.length),uniquePartners:unique(runs.map(r => r.main.slice(0,2).sort().join('+'))).length,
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

// Only the draw changes. Full access removes blueprint availability as a confound.
function turns({commit,pivot}) {
  return {
    draws:commit.map(r => r.draw),
    wins:commit.map((r,i) => Number(pivot[i].hp>0)-Number(r.hp>0)),
    hp:commit.map((r,i) => pivot[i].hp-r.hp),
  };
}
function alternate(rows,second) {
  const full = name => rows.filter(r => r.arsenal==='full' && r.name===name);
  const a = {commit:full('commit'),pivot:full('pivot')};
  const b = {commit:second.filter(r => r.name==='commit'),pivot:second.filter(r => r.name==='pivot')};
  for (const name of ['commit','pivot']) {
    const fixtures = cases => cases.map(r => [r.seed,r.army]);
    assert.deepEqual(fixtures(a[name]),fixtures(b[name]));
  }
  const x = turns(a), y = turns(b);
  function reverse(field) {
    return x.draws.filter((_,i) => x[field][i]*y[field][i]<0);
  }
  print({alternate:paired(b.commit,b.pivot),winReversal:reverse('wins'),hpReversal:reverse('hp')});
}

function simple(s) {
  const state = {...s};
  delete state.map;
  return state;
}

// A selected counterexample. Fix the entering board and compare each copy
// independently, including removal alone. Never feed this into the policies.
function refits(before,id,remove,add) {
  const launch = state => {
    const {hp,trace} = play(state.config,() => {},{state});
    assert.equal(trace.length,1);
    const {kills,escaped} = trace[0];
    return {hp,kills,escaped};
  };
  for (const t of before.towers.filter(t => t.family === id)) {
    assert.ok(t.parts.includes(remove) && !t.parts.includes(add));
    const off = act(before,['fit',t.site,remove]);
    assert.notEqual(off,before);
    const on = act(off,['fit',t.site,add]);
    assert.notEqual(on,off);
    print({site:t.site,cell:coord(before.map.sites[t.site]),empty:launch(off),refit:launch(on),hash:encode(on)});
  }
}

function example(arsenal,name,seed,army,draw,id,remove,add) {
  const config = {arsenal,seed:Number(seed),army:Number(army),draw:Number(draw)};
  const result = play(config,plans[name]);
  verify(result);
  const before = result.trace.at(-1).before;
  const hash = encode(before);
  assert.deepEqual(decode(hash),before);
  print({summary:measure(name,result),actions:result.state.actions,hash});
  if (id) refits(before,id,remove,add);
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
  const rows = [], second = [], traces = {adapt:[],heavy:[],commit:[]};
  let uniqueBattles = 0, waves = 0;
  for (const c of cases) {
    const memo = new Map();
    for (const arsenal of arsenals) {
      let controls,commit,adapt;
      for (const [name,policy] of Object.entries(plans)) {
        const result = play({...c,arsenal},policy,{memo});
        verify(result);
        const sites = result.trace.map(w => w.before.towers.map(t => [t.family,t.site]));
        if (name === 'skip') controls = sites;
        if (name === 'commit') {
          const n = Math.min(sites.length,controls.length);
          assert.deepEqual(sites.slice(0,n),controls.slice(0,n));
          commit = result.trace;
        }
        if (name === 'adapt') adapt = result.trace;
        if (name === 'heavy' || name === 'pivot') {
          const baseline = name === 'heavy' ? adapt : commit;
          for (const w of result.trace) {
            const ref = baseline[w.wave-1];
            assert.deepEqual(w.entry.actions,ref.entry.actions);
            if (name === 'heavy' ? w.wave === 8 : route(w.before.known)) break;
            assert.deepEqual(w.before.actions,ref.before.actions);
          }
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
    if (cmd === '--confirm') {
      for (const name of ['commit','pivot']) {
        const result = play({...c,arsenal:'full',draw:c.draw+1000},plans[name],{memo});
        verify(result);
        const row = measure(name,result);
        second.push(row);
        if (args.includes('--rows')) print({alternateRow:row});
        waves += result.trace.length;
      }
    }
    uniqueBattles += memo.size;
  }
  if (args.includes('--traces')) for (const [name,runs] of Object.entries(traces)) {
    writeFileSync('out/arsenal/'+name+'.json',JSON.stringify(runs));
  }
  print({runs:rows.length,alternateRuns:second.length,waves,uniqueBattles});
  report(rows);
  if (second.length) alternate(rows,second);
}
