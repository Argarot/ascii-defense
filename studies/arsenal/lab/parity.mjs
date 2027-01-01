// Manual integration check. Scripted fittings and extra Core HP keep every
// arrival observable. This tests the battle loop, not campaign purchases,
// renderer performance or how often a player sees these combinations.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { island, point } from '../../field/islands.mjs';
import { families, parts, validKit } from '../catalog.mjs';
import { gear } from '../enemies.mjs';
import { createBattle, finish, step } from '../simulation.mjs';

const map = island(1);
const sites = [110,112,131,145,130,79];
const scenes = [
  [15,[3],[
    'rail ghost ricochet conductor','swarm burst smart tracer','shotgun ghost ap ricochet',
    'gun explosive split emp','mg magnet tracer optic','sniper explosive ricochet split',
  ]],
  [15,[4],[
    'harpoon burst smart emp','acid wide residue jet','microwave plasma napalm capacitor',
    'foam corrosive residue conductor','flame plasma residue wide','fence conductor capacitor emp',
  ]],
  [15,[5],[
    'artillery burst tandem smart','grenade incendiary plasma gas','mine tandem gas shock',
    'bomber airburst corrosive magnet','gun ap tracer split','shotgun explosive tandem airburst',
  ]],
  [14,[3,4,5],[
    'rail burst capacitor optic','swarm burst smart emp','grenade burst gas napalm',
    'flame wide residue jet','mine shock airburst tandem','fence conductor capacitor optic',
  ]],
  [15,[9,15],[
    'grenade gas smart','mine','mine gas shock','artillery smart','mg smart',
  ]],
];

function mount(text,i) {
  const [family,...parts] = text.split(' ');
  assert.ok(validKit(family,parts),text);
  assert.equal(map.sites[sites[i]].terrain,'ready');
  return {site:sites[i],family,parts};
}

const weapons = new Set(), activations = new Set(), equipment = new Set();
let pairs = 0, ticks = 0, peak = 0;

function compare(wave,army,towers) {
  const options = {map,army,wave,hp:300};
  const live = createBattle({...options,towers});
  let damage = 0;
  while (!live.done) {
    step(live);
    peak = Math.max(peak,live.events.length);
    assert.equal(live.enemies.length+live.kills+live.leaks,live.cursor);
    for (const e of live.enemies) {
      const p = point(map,e.lane,e.p);
      assert.equal(e.x,p.x);
      assert.equal(e.y,p.y);
      assert.ok(e.hp > 0 && e.hp <= e.maxHp && e.pushBudget >= 0 && e.p >= 0);
    }
    for (const tick of live.impacts.keys()) assert.ok(tick >= live.tick);
    for (const e of live.events) {
      assert.ok(e.glyph && e.type && e.color);
      assert.ok([e.x,e.y,e.tx,e.ty].every(Number.isFinite));
      assert.equal(e.tick,live.tick-1);
      if (e.type === 'hit' || e.type === 'death') damage += e.damage;
    }
  }
  assert.equal(live.cursor,live.queue.length);
  assert.equal(damage,Object.values(live.damageByFamily).reduce((a,b) => a+b,0));
  const instant = finish(createBattle({...options,towers:towers.toReversed(),visual:false}));
  assert.deepEqual({...live,visual:false,events:[]},instant);
  for (const [counts,set] of [[live.damageByFamily,weapons],[live.stats,activations],[live.gearStats,equipment]]) {
    for (const [id,n] of Object.entries(counts)) if (n > 0) set.add(id);
  }
  pairs++;
  ticks += live.tick;
}

for (const [wave,armies,group] of scenes) {
  for (const army of armies) compare(wave,army,group.map(mount));
}
for (const [roster,seen] of [[families,weapons],[parts,activations],[gear,equipment]]) {
  assert.deepEqual(roster.filter(item => !seen.has(item.id)).map(item => item.id),[]);
}
log(pairs,'paired encounters,',ticks,'ticks, peak',peak,'events in one tick');
log('Covered',families.length,'weapons,',parts.length,'parts and',gear.length,'enemy modifications');
