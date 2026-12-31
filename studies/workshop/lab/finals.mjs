// Last, untouched inputs. The early and confirmed buyers share every rule
// except the opportunity to reconsider at the second reveal.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { act, start, encode, decode } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { modes, supplySignal } from '../forge.mjs';
import { families } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { engineer, engineerStarter } from './engineer.mjs';
import { manifestVariant } from './manifest.mjs';
import { blind, train } from './rival.mjs';

const order = ['escapement','yoke','wheel','dynamo','retort','morel','kiln','toss','fold','wager'];
assert.deepEqual(new Set(order),new Set(families.map(f=>f.id)));
const treatments = ['early','confirmed','engineer','plain'];
const dir = 'out/workshop';
mkdirSync(dir,{recursive:true});

function play(s,a) {
  const next = act(s,a);
  assert.notEqual(s,next);
  return next;
}

function run(config, line, cache, list) {
  let target = engineerStarter(config);
  let s = start({...config, starter: line === 'trained' ? list.starter : target});
  const waves = [], kits = new Set();
  let pulses = 0;
  while(!s.complete) {
    if(s.wave === 2 || (s.wave === 3 && line === 'confirmed')) {
      const hints = supplySignal(s).flat();
      target = order.find(f=>hints.includes(f));
      assert.ok(target);
    }
    let actions;
    if(line === 'engineer' || line === 'plain') {
      if(line === 'plain' && s.draft) s=play(s,['choose',-1]);
      actions=engineer(s);
    } else if(line === 'trained') actions = blind(s,list);
    else actions = manifestVariant(s,'stock',target);
    s = actions.reduce(play,s);
    for(const t of s.towers) if(t.parts.length>=2) kits.add(t.family);
    const key = JSON.stringify(s.actions);
    if(!cache.has(key)) {
      const b = finish(createBattle({...s,map:island(s.seed),visual:false}));
      assert.ok(!b.timeout);
      cache.set(key,{ next: act(s,['wave'],b), pulses: b.stats.relay ?? 0 });
    }
    const outcome=cache.get(key);
    s=outcome.next;
    pulses+=outcome.pulses;
    waves.push(s.hp);
  }
  return { s, hp:s.hp, waves, pulses, kits:[...kits] };
}

function compare(rows, a, b) {
  const count = fn => rows.filter(r=>fn(r[a],r[b])).length;
  return {
    gained:count((x,y)=>x.hp && !y.hp), lost:count((x,y)=>!x.hp && y.hp),
    up:count((x,y)=>x.hp>y.hp), down:count((x,y)=>x.hp<y.hp),
  };
}

const stats = {}, cases = {}, csv = [['mode','map','army','draw','policy','hp','endHPbyWave','wires','hostsWithTwoParts']];
const plan = train(5,'direct');
const n=64;
const archive={};
for(const {id} of modes) {
  const rows = [];
  const policies = id === 'direct' ? [...treatments,'trained'] : treatments;
  for(let i=0;i<n;++i) {
    const config = {seed:41001+i,army:42001+i,draw:43001+i,version:5,mode:id};
    const cache = new Map(), row = {};
    for (const k of policies) {
      const p = row[k] = run(config,k,cache,plan);
      csv.push([id,config.seed,config.army,config.draw,k,p.hp,p.waves.join('/'),p.pulses,p.kits.join('+')]);
    }
    rows.push(row);
  }
  archive[id]=rows;
  stats[id] = Object.fromEntries(policies.map(k => [k,{
    w2:rows.filter(r=>r[k].waves[1]>0).length,
    won:rows.filter(r=>r[k].hp>0).length,
    clean:rows.filter(r=>r[k].hp===15).length,
    kits:rows.filter(r=>r[k].kits.length>0).length,
    pulses:rows.filter(r=>r[k].pulses).length,
  }]));
  stats[id].second=compare(rows,'confirmed','early');
  stats[id].board=compare(rows,'engineer','confirmed');
  globalThis.console.log(id,stats[id]);
}

// Direct and Switchboard share every offered part and player rule. Verify the
// command prefix before attributing a difference to an activated wire.
for(const k of ['early','confirmed','engineer']) {
  const rows=archive.direct.map((r,i)=>({off:r[k],on:archive.relay[i][k]}));
  for(const {off,on} of rows) {
    const n=Math.min(off.s.actions.length,on.s.actions.length);
    assert.deepEqual(off.s.actions.slice(0,n),on.s.actions.slice(0,n));
  }
  const pairs = compare(rows,'on','off');
  const example = rows.find(({off,on})=>!off.hp && on.hp) ??
    rows.find(({off,on})=>on.hp>off.hp);
  if(example) {
    const states = {};
    for(const [key,x] of Object.entries(example)) {
      const code = encode(x.s);
      assert.deepEqual(decode(code),x.s);
      states[key] = {hp:x.hp,pulses:x.pulses,code};
    }
    cases[k]=states;
  }
  stats.relay[k].vsDirect=pairs;
}
writeFileSync(dir+'/finals.json',JSON.stringify({n,plan,stats,cases},null,2)+'\n');
writeFileSync(dir+'/finals.csv',csv.map(row=>row.join(',')).join('\n')+'\n');
