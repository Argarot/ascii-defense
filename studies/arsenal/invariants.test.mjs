import assert from 'node:assert/strict';
import test from 'node:test';
import { family, validKit } from './catalog.mjs';
import { act, atEditLimit, decode, encode, foundationCost, refund, start } from './replay.mjs';
import { createBattle, step } from './simulation.mjs';

function move(s,...action) {
  const next = act(s,action);
  assert.notEqual(next,s,'Rejected '+action.join(' '));
  return next;
}

test('neither foundations nor repeated sales can strand a player with an empty board', () => {
  const fresh = start();
  const floor = family('gun').cost;
  let s = fresh;
  for (const [site,tile] of s.map.sites.entries()) {
    if (tile.terrain !== 'rough') continue;
    if (s.scrap-foundationCost < floor) {
      assert.equal(act(s,['base',site]),s);
      break;
    }
    s = move(s,'base',site);
    assert.equal(act(s,['base',site]),s);
  }
  assert.ok(s.scrap >= floor && s.scrap < floor+foundationCost);
  const site = s.foundations[0];
  assert.ok(move(s,'buy',site,'gun').towers.length);

  s = fresh;
  const ready = s.map.sites.findIndex(p => p.terrain === 'ready');
  const loss = floor-refund('gun');
  assert.ok(loss > 0);
  while (s.scrap >= floor) {
    const before = s.scrap;
    s = move(s,'buy',ready,'gun');
    if (before-loss < floor) {
      assert.equal(act(s,['sell',ready]),s);
      assert.ok(move(s,'wave').wave > 1);
      break;
    }
    s = move(s,'sell',ready);
    assert.equal(s.scrap,before-loss);
    assert.equal(act(s,['sell',ready]),s);
  }
  assert.deepEqual(decode(encode(s)),s);
});

test('exhausting free refits cannot duplicate scrap, prevent a wave or break its replay', () => {
  let s = move(start({seed:1,draw:16}),'buy',110,'gun');
  s = move(s,'wave');
  assert.ok(s.cards.includes('incendiary'));
  s = move(s,'choose',s.cards.indexOf('incendiary'));
  const before = s.scrap;
  while (!atEditLimit(s)) {
    assert.ok(s.actions.length < 1200,'Refitting should stop before the replay limit');
    s = move(s,'fit',110,'incendiary');
  }
  assert.equal(act(s,['fit',110,'incendiary']),s);
  assert.equal(s.scrap,before);
  s = move(s,'sell',110);
  assert.equal(s.scrap,before+refund('gun'));
  s = move(s,'buy',110,'gun');
  assert.deepEqual(s.towers[0].parts,[]);
  s = move(s,'wave');
  assert.deepEqual(decode(encode(s)),s);
});

test('a shotgun pellet can split only once and each resulting cloud can ignite only once', () => {
  const towers = [
    {site:44,family:'shotgun',parts:['split','explosive','gas']},
    {site:45,family:'flame',parts:['napalm']},
  ];
  for (const t of towers) assert.ok(validKit(t.family,t.parts));
  const b = createBattle({...start({seed:9,army:3,arsenal:'full'}),wave:9,towers,visual:false});
  let expired = 0;
  while (!b.done) {
    // Only the Shotgun fires delayed projectiles in this pair.
    const pellets = b.impacts.get(b.tick)?.length ?? 0;
    const before = b.stats.split ?? 0, blasts = b.stats.explosive ?? 0;
    expired += b.clouds.filter(c => c.until <= b.tick).length;
    step(b);
    const {gas=0, ignite=0, split=0, explosive=0} = b.stats;
    assert.ok(split-before <= 2*pellets);
    assert.ok(explosive-blasts <= pellets+(split-before));
    assert.equal(gas,explosive);
    assert.equal(ignite+expired+b.clouds.length,gas);
    assert.ok(b.clouds.every(c => c.until >= b.tick));
    assert.ok(b.fires.every(p => p.until >= b.tick));
  }
  assert.ok(b.stats.split > 0 && b.stats.ignite > 0);
});
