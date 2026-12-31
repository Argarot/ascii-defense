// One prechosen kit per host. Reuse the ten mirror teams across all 45
// comparisons on the same encounter. Every setup is a legal workshop replay.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { builds, families } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { act, start, encode, decode } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';

const hosts = ['wheel','toss','kiln','escapement','morel','retort','dynamo','yoke','fold','wager'];
const kits = new Map(hosts.map(id => [id, builds.find(b => b.family === id)]));

function place(map) {
  const choices = map.sites.map((p,site) => ({...p,site}));
  function nearest(column, sites) {
    const d = p => (p.x-column)**2 + (p.y-6)**2;
    return sites.sort((a,b) => d(a)-d(b) || a.site-b.site)[0];
  }
  const a = nearest(10,choices);
  const others = choices.filter(p => p !== a);
  const close = others.filter(p => Math.hypot(a.x-p.x,a.y-p.y)<=6);
  return [a.site,nearest(15,close.length ? close : others).site];
}

function encounter(seed) {
  const army = seed + 800;
  const map = island(seed);
  const sites = place(map);
  const empty = act(start({seed,army,version:4,build:'wheel1'}),['reset']);
  assert.equal(empty.wave,5);
  assert.equal(empty.towers.length,0);
  const cache = new Map();
  function run(a,b,skip = []) {
    const key = [a,b,...skip].join('/');
    if (cache.has(key)) return cache.get(key);
    let s = empty;
    for(const [i,id] of [a,b].entries()) {
      s = act(s,['buy',sites[i],id]);
      const parts = kits.get(id).parts.filter(p => !skip.includes(p));
      for(const p of parts) s = act(s,['fit',sites[i],p]);
      assert.deepEqual(s.towers[i],{site:sites[i],family:id,parts});
    }
    assert.equal(s.scrap,300);
    const fight = finish(createBattle({...s,map,visual:false}));
    assert.ok(!fight.timeout);
    const result = {s,hp:fight.hp,stats:fight.stats};
    cache.set(key,result);
    return result;
  }
  return {seed,army,sites,run};
}

const hp = ({run},a,b) => [run(a,a),run(b,b),run(a,b),run(b,a)].map(r=>r.hp);
const margin = ([aa,bb,ab]) => ab - Math.max(aa,bb);
function compare(fields,a,b) {
  const rows = fields.map(field => hp(field,a,b));
  const count = fn => rows.filter(fn).length;
  return {
    a,b,
    wins: [0,1,2,3].map(i=>count(r=>r[i]>0)),
    clean:[0,1,2,3].map(i=>count(r=>r[i]===15)),
    gain:count(([aa,bb,ab])=>!aa && !bb && ab>0),
    loss:count(([aa,bb,ab])=>!ab && (aa || bb)),
    ahead:count(r=>margin(r)>0), behind:count(r=>margin(r)<0),
    delta:rows.reduce((n,r)=>n+margin(r),0),
  };
}

const links = s => {
  const code = encode(s);
  assert.deepEqual(decode(code),s);
  return code;
};

function examine(field,a,b,values) {
  const {seed,army,sites,run} = field;
  const {stats} = run(a,b);
  return {
    seed,army,sites,hp:values,stats,
    replay:[run(a,a), run(b,b), run(a,b), run(b,a)].map(r=>links(r.s)),
  };
}

const sequence = (base,size) => Array.from({length:size},(_,i)=>encounter(base+i));

export function screen() {
  assert.deepEqual(new Set(families.map(f=>f.id)),new Set(hosts));
  for(const [id,b] of kits) assert.equal(b.id,id+'1');
  const fields = sequence(37001,16);
  const rankings = [];
  for(const a of hosts) for(const b of hosts) if(a!==b) rankings.push(compare(fields,a,b));
  rankings.sort((x,y)=>y.gain-x.gain || y.delta-x.delta || x.loss-y.loss);
  const {a,b} = rankings[0];
  const fresh = sequence(38001,48);
  const confirmation = compare(fresh,a,b);
  const observations = fresh.map(f=>({f,hp:hp(f,a,b)}));
  observations.sort((x,y)=>margin(y.hp)-margin(x.hp));
  const best = observations[0], worst = observations.at(-1);
  const describe = row => examine(row.f,a,b,row.hp);
  const parts = [...kits.get(a).parts,...kits.get(b).parts];
  const drop = parts.concat([a,b,'all']).map(id=>{
    const skip = id==='all' ? parts : kits.get(id)?.parts ?? [id];
    const hp = observations.map(({f})=>f.run(a,b,skip).hp);
    return {
      without:id, wins:hp.filter(v=>v>0).length, clean:hp.filter(v=>v===15).length,
      lost:hp.filter((v,i)=>!v && observations[i].hp[2]).length,
      gained:hp.filter((v,i)=>v && !observations[i].hp[2]).length,
      best:hp[0], worst:hp.at(-1),
    };
  });
  return {rankings,confirmation,drop,best:describe(best),worst:describe(worst),
    rows:observations.map(({f:{seed,army,sites},hp})=>({seed,army,sites,hp}))};
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const result = screen();
  mkdirSync('out/workshop',{recursive:true});
  writeFileSync('out/workshop/partners.json',JSON.stringify(result)+'\n');
  globalThis.console.table(result.rankings.slice(0,8));
  globalThis.console.log(result.confirmation);
  globalThis.console.table(result.drop);
  for (const {seed,sites,hp,stats} of [result.best,result.worst]) globalThis.console.log(seed,sites,hp,stats);
}
