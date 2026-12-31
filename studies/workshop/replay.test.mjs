import test from 'node:test';
import assert from 'node:assert/strict';
import { families, builds, parts } from './catalog.mjs';
import { modes, offers, withheld, abundant } from './forge.mjs';
import { island, terrain } from './islands.mjs';
import { formation, foes } from './enemies.mjs';
import { start, replay, act, encode, decode, atEditLimit, LATEST } from './replay.mjs';
import { createBattle, finish } from './simulation.mjs';
import { demos } from './demos.mjs';
import { informed } from './lab/player.mjs';

function play(s, action) {
  const next = act(s, action);
  assert.notEqual(next, s, JSON.stringify(action));
  return next;
}

test('workshop inputs include the new roster only, across formations and discoveries', () => {
  assert.deepEqual(families.map(f=>f.id).sort(),
    ['dynamo','escapement','fold','kiln','morel','retort','toss','wager','wheel','yoke']);
  assert.equal(new Set(parts.map(p=>p.id)).size,40);
  assert.equal(new Set(builds.map(p=>p.id)).size,20);
  assert.equal(terrain.length,6);
  const ids = new Set(foes.map(f=>f.id));
  assert.equal(ids.size,16);
  assert.ok(!ids.has('hinge'));
  for (let version=1;version<=LATEST;version++) {
    const seen = new Set();
    for (let army=1;army<=8;army++) for(let wave=1;wave<=6;wave++) {
      for(const enemy of formation(army,wave,version)) seen.add(enemy.kind);
    }
    assert.deepEqual(seen,ids);
  }
  const s = start();
  for (const id of ['frost','missile','cannon','gunner','mortar','pump','tesla','laser']) {
    assert.equal(act(s,['buy',0,id]),s);
  }
  for (const op of [['relic',0],['specialise',0],['wave'],['clear'],['reset'],['buy',0,'wheel',true]]) {
    assert.equal(act(s,op),s);
  }
});

test('all suggested encounters replay through real-time and headless combat identically', () => {
  for (const {id,parts} of builds) {
    const s = start({...demos[id],build:id});
    const b = finish(createBattle({...s,map:island(s.seed)}));
    assert.ok(!b.timeout);
    for (const p of parts) assert.ok(b.stats[p]>0,p);
    const scored = act(s,['wave'],b);
    assert.deepEqual(scored,play(s,['wave']));
    assert.deepEqual(decode(encode(scored)),scored);
    assert.deepEqual(replay(s.config,scored.actions.slice(0,-1)),s);
  }
});

test('position, not invisible purchase order, breaks ties', () => {
  function defend(order) {
    let s=start({version:1,seed:318,army:98,draw:2378,starter:'dynamo'});
    for (const site of order) s=play(s,['buy',site,'dynamo']);
    const hp=[];
    while(!s.complete) {
      if (s.draft) s=play(s,['choose',-1]);
      s=play(s,['wave']);
      hp.push(s.hp);
    }
    return hp;
  }
  assert.deepEqual(defend([7,9]),[15,15,15,15,15,12]);
  assert.deepEqual(defend([9,7]),defend([7,9]));
});

test('invalid histories cannot grant money, own unknown parts or freeze the board', () => {
  const s=start();
  const fake = (config,actions) => '#forge1.' + globalThis.btoa(JSON.stringify([config,actions]));
  for (const code of ['#forge1.!', '#forge1.'+'A'.repeat(33000),fake({...s.config,version:999},[]),
    fake({...s.config,seed:-1},[]),fake(s.config,[['buy',1,'wheel'],['fit',1,'wheel-bank']]),
    fake(s.config,[['choose',0]]),fake(s.config,[['buy',-1,'wheel']])]) assert.equal(decode(code),null);
  let free = start({build:'wheel1'});
  const fit = ['fit',free.towers[0].site,'wheel-bank'];
  for(let i=0;i<513;i++) free=act(free,fit);
  assert.ok(atEditLimit(free));
  assert.equal(act(free,fit),free);
  const result=play(free,['wave']);
  assert.deepEqual(decode(encode(result)),result);
});

test('every mode can play a real campaign, reveal stock and preserve it on retries', () => {
  for(const {id:mode} of modes) {
    let s = start({version:4,seed:26,army:7,draw:18,mode});
    const excluded = withheld(s);
    assert.equal(excluded.length,22);
    assert.deepEqual(abundant(s),[]);
    let draftCount=0;
    while(!s.complete) {
      if(s.draft) {
        draftCount++;
        assert.equal(abundant(s).length,4);
        assert.deepEqual(withheld(s),excluded);
        for(const card of offers(s)) for(const id of card.parts) assert.ok(!excluded.includes(id));
      }
      s=informed(s).reduce(play,s);
      s=play(s,['wave']);
    }
    assert.ok(draftCount>0);
    assert.deepEqual(decode(encode(s)),s);
  }
});

test('short decision links reproduce the real offer and let you take either path', async () => {
  const evidence = (await import('./evidence/pivot-v4.json',{with:{type:'json'}})).default;
  for(const [code,record] of [['retort',evidence.rescue],['skipper',evidence.counter]]) {
    const s = decode('#try/'+code);
    assert.deepEqual(s,decode(record.offer));
    assert.ok(s.draft && s.wave===3 && s.scrap===80);
    assert.ok(offers(s).length>=2);
    assert.deepEqual(play(decode(record.pivot.finalLaunch),['wave']).hp,record.hp[4]);
    for(const index of [-1,0,1]) assert.equal(play(s,['choose',index]).draft,false);
  }
  assert.equal(decode('#build/fold2').config.build,'fold2');
  assert.equal(decode('#build/void'),null);
});
