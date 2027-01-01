import test from 'node:test';
import assert from 'node:assert/strict';
import {act, arsenals, start, replay, encode, decode, waveCount} from './replay.mjs';
import {families, family, parts, validKit} from './catalog.mjs';
import {formation} from './enemies.mjs';

const go=(s,...args)=>{
  const next=act(s,args);
  assert.notEqual(s,next,'Expected a legal action '+args.join(' '));
  return next;
};

test('the three shops share their islands, enemy orders and early drop streams',()=>{
  const layouts=new Set(), shelves=new Set();
  for(let seed=1;seed<=60;seed++) {
    const [full,rotating,discovery]=arsenals.map(arsenal=>start({seed,arsenal}));
    assert.deepEqual([full,rotating,discovery].map(s=>s.available.length),[16,9,4]);
    assert.deepEqual(rotating.available.slice(0,4),discovery.available);
    assert.equal(rotating.available.filter(id=>family(id).tier==='heavy').length,1);
    assert.equal(new Set(rotating.available).size,9);
    const locked=full.available.find(id=>!rotating.available.includes(id));
    const site=rotating.map.sites.findIndex(pos=>pos.terrain==='ready');
    assert.equal(act(rotating,['buy',site,locked]),rotating);
    const wave=s=>go(go(s,'buy',site,'gun'),'wave');
    const a=wave(full), b=wave(discovery);
    assert.equal(a.draft,'part');
    assert.equal(new Set(a.cards).size,3);
    const c=wave(rotating);
    for(const state of [a,b,c]) {
      assert.ok(state.cards.every(id=>state.available.some(f=>validKit(f,[id]))));
    }
    if(!a.cards.includes('capacitor')) assert.deepEqual(a.cards,b.cards);
    if(seed===58) assert.ok(!c.cards.includes('capacitor'));
    assert.ok(a.cards.some(key=>discovery.available.some(id=>validKit(id,[key]))));
    assert.deepEqual(formation(a.map,a.army,14),formation(b.map,b.army,14));
    layouts.add(a.map.layout);
    shelves.add(rotating.available.join('/'));
  }
  assert.equal(layouts.size,5);
  assert.ok(shelves.size>15);
});

test('every part has several native hosts and the three stages of a conversion stay removable',()=>{
  for(const p of parts) assert.ok(families.filter(f=>validKit(f.id,[p.id])).length>=2,p.id);
  assert.ok(validKit('gun',['gas','split','explosive']));
  assert.ok(!validKit('gun',['gas','split']));
  assert.ok(validKit('mine',['napalm','plasma']));
  assert.ok(!validKit('gun',['napalm','plasma']));
  assert.ok(!validKit('gun',['explosive','gas','split','ap']));
});

test('discovery unlocks a shop entry, keeps the money and round-trips both draft screens',()=>{
  let s=start({seed:1,arsenal:'discovery'});
  s=go(go(s,'buy',110,'gun'),'wave');
  assert.equal(s.draft,'part');
  assert.deepEqual(decode(encode(s)),s);
  s=go(go(s,'choose',-1),'wave');
  assert.equal(s.draft,'weapon');
  assert.equal(s.cards.length,2);
  assert.ok(!s.available.includes(s.cards[0]));
  assert.equal(act(s,['choose',-1]),s);
  assert.equal(act(s,['buy',111,s.cards[0]]),s);
  assert.deepEqual(decode(encode(s)),s);
  const next=go(s,'choose',0);
  assert.equal(next.scrap,s.scrap);
  assert.equal(next.towers.length,1);
  assert.equal(next.known.length,0);
  assert.ok(next.available.includes(s.cards[0]));
  assert.deepEqual(replay(next.config,next.actions.slice(0,-1)),s);
});

test('closed runs reject edits and invalid links cannot grant weapons or change combat',()=>{
  let s=go(start({arsenal:'discovery'}),'buy',110,'gun');
  while(!s.complete) {
    if(s.draft) s=go(s,'choose',s.draft==='part'?-1:0);
    s=go(s,'wave');
  }
  assert.ok(s.wave<=waveCount+1);
  assert.equal(s.hp,0);
  assert.equal(act(s,['wave']),s);
  assert.deepEqual(decode(encode(s)),s);
  assert.equal(decode(encode({...s,actions:[['buy',110,'rail']]})),null);
  assert.equal(decode(encode({...s,config:{...s.config,army:0}})),null);
  assert.equal(decode(encode(start({frequency:'often'}))),null);
  assert.equal(decode('#field/fire'),null);
  assert.equal(decode('#arsenal1.bad'),null);
  assert.throws(()=>replay(s.config,[['buy',110,'frost']]));
  assert.throws(()=>replay(s.config,[['buy',110,'missile']]));
});
test('saved decisions reproduce the earned drops, the one-slot rescue and the late change of plan',()=>{
  const load=id=>decode('#arsenal/'+id);
  const decision=load('choice');
  assert.equal(decision.wave,10);
  assert.deepEqual(decision.cards,['shock','burst','residue']);
  const [repeat,refit,commit,pivot]=['repeat','refit','commit','pivot'].map(load);
  assert.deepEqual(refit.actions.slice(0,-2),repeat.actions);
  for(const s of [commit,pivot]) {
    assert.deepEqual(s.actions.slice(0,decision.actions.length),decision.actions);
    assert.equal(s.hp,15);
  }
  assert.deepEqual(commit.known,pivot.known);
  assert.deepEqual([repeat,refit,commit,pivot].map(s=>go(s,'wave').hp),[0,9,0,15]);
  assert.equal(load('constructor'),null);
});
