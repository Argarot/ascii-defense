import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start, act, replay, encode, decode, atEditLimit} from './replay.mjs';
import {compatible, validKit, payload, families, parts, coord, family} from './catalog.mjs';
import {createBattle, finish} from './simulation.mjs';
import {foes} from './enemies.mjs';

test('only trial weapons and opponents enter play and each part fits multiple base families',()=>{
  assert.deepEqual(families.map(f=>f.id),['gun','mg','sniper','grenade','artillery','flame']);
  assert.deepEqual(foes.map(f=>f.id),['infantry','bike','truck','armoured','tank','medic']);
  for(const p of parts) {
    assert.ok(families.filter(f=>validKit(f.id,[p.id])).length>=2,p.name);
  }
  const s=start();
  const site=s.map.sites.findIndex(p=>p.terrain==='ready');
  for(const id of ['missile','frost','fold','wheel','constructor']) assert.equal(act(s,['buy',site,id]),s);
  for(const op of ['relic','upgrade','specialize']) assert.equal(act(s,[op,site,'mg']),s);
  assert.equal(coord({x:26,y:8}),'AA9');
});

test('any open ground, separate foundations, no double spending or upgrades through bad inputs',()=>{
  const s=start({seed:6});
  const site=s.map.sites.findIndex(t=>t.terrain==='rough');
  for(const [index,p] of s.map.sites.entries()) {
    assert.equal(act(s,['buy',index,'mg'])!==s,p.terrain==='ready');
    assert.equal(act(s,['base',index])!==s,p.terrain==='rough');
  }
  const base=act(s,['base',site]);
  assert.equal(base.scrap,80);
  assert.equal(act(base,['base',site]),base);
  const built=act(base,['buy',site,'gun']);
  assert.equal(built.scrap,45);
  assert.equal(act(built,['buy',site,'gun']),built);
  assert.equal(act(built,['fit',site,'ap']),built);
  const sold=act(built,['sell',site]);
  assert.equal(sold.scrap,69);
  assert.equal(act(sold,['sell',site]),sold);
  assert.equal(act(sold,['buy',site,'sniper']).scrap,4);
  assert.deepEqual(decode(encode(sold)),sold);
  assert.deepEqual(s.foundations,[]);
});

test('a discovery changes eligibility while preserving dependencies and removal order',()=>{
  assert.ok(!compatible('mg',[],'gas'));
  assert.ok(compatible('mg',['explosive'],'gas'));
  assert.ok(validKit('mg',['gas','split','explosive']));
  assert.ok(validKit('sniper',['napalm','incendiary']));
  assert.ok(!validKit('sniper',['gas','split','explosive','ap']));
  assert.ok(!validKit('flame',['napalm','napalm']));
  assert.ok(!validKit('grenade',['ap']));
  assert.match(payload('mg',['ap']),/ignore armour/);
  assert.match(payload('gun',['split','explosive','gas']),/fragments leave gas/);
  const s=decode('#field/fire');
  const first=s.towers[0].site;
  assert.equal(act(s,['fit',first,'explosive']),s);
  assert.equal(act(s,['fit',first,'ap']),s);
  const remove=act(s,['fit',first,'gas']);
  assert.deepEqual(act(remove,['fit',first,'explosive']).towers[0].parts,['split']);
  assert.equal(act(remove,['fit',first,'ap']).towers[0].parts.length,3);
});

test('first choice includes a usable offer, never auto-fits, and works across weapons for free',()=>{
  const offers=new Set();
  for(let draw=1;draw<=16;draw++) {
    const next=replay({seed:1,draw},[['buy',110,'gun'],['buy',131,'mg'],['wave']]);
    assert.equal(next.cards.length,2);
    assert.equal(new Set(next.cards).size,2);
    assert.equal(act(next,['wave']),next);
    assert.equal(act(next,['sell',110]),next);
    assert.equal(act(next,['choose',2]),next);
    offers.add(next.cards.join(','));
    const index=next.cards.findIndex(id=>compatible('gun',[],id));
    assert.ok(index>=0);
    const saved=act(next,['choose',index]);
    assert.ok(saved.towers.every(t=>!t.parts.length));
    const id=next.cards[index];
    const s=act(act(saved,['fit',110,id]),['fit',131,id]);
    assert.ok(s.towers.every(t=>t.parts.includes(id)));
    assert.equal(s.scrap,100-family('gun').cost-family('mg').cost+40);
    assert.deepEqual(decode(encode(s)),s);
  }
  assert.ok(offers.size>5);
});

test('matched wave-six shortcuts replay real purchases and test the contribution of gas',()=>{
  for(const [hash,hp] of [['#field/fire',12],['#field/grenade',6]]) {
    const s=decode(hash);
    assert.deepEqual([s.hp,s.scrap,s.wave],[15,10,6]);
    const b=finish(createBattle(s));
    const result=act(s,['wave'],b);
    assert.equal(result.hp,hp);
    assert.equal(result.complete,true);
    assert.equal(act(result,['wave']),result);
    assert.deepEqual(decode(encode(result)),result);
    const bare=act(act(s,['fit',110,'gas']),['fit',131,'gas']);
    assert.equal(act(bare,['wave']).hp,0);
  }
});

test('malformed links and commands are rejected, bounded free edits leave launches available',()=>{
  const s=start();
  for(const hash of [null,'#forge1.','#field1.+','#field1.'+'0'.repeat(32768),
    '#field1.'+globalThis.btoa('[{},[]]'),encode({...s,actions:[['choose',1]]})]) assert.equal(decode(hash),null);
  for(const action of [[],[null],['buy','0','gun'],['buy',-1,'mg'],['sell',0,1],['choose',0],['wave'],'wave']) {
    assert.throws(()=>replay(s.config,[action]));
  }
  assert.throws(()=>start({seed:0}));
  assert.throws(()=>start({army:1.2}));
  assert.throws(()=>start({draw:1000000}));
  let trial=decode('#field/fire');
  while(!atEditLimit(trial)) trial=act(trial,['fit',145,'ap']);
  assert.equal(act(trial,['fit',145,'ap']),trial);
  assert.deepEqual(decode(encode(trial)),trial);
  assert.ok(act(trial,['wave']).complete);
})
