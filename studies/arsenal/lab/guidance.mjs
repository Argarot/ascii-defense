// Manual bench test for Smart guidance on bullet weapons. Use real waves,
// scripted purchases, one fitted part and extra Core HP to count every leak.
// Hold siting and support fire fixed within each pair. These are isolated
// encounters, including late weapons with no blueprint or draw constraints.
import assert from 'node:assert/strict';
import console from 'node:console';
import { island } from '../../field/islands.mjs';
import { family, validKit } from '../catalog.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { site } from './harness.mjs';

const hosts = ['gun','mg','sniper','shotgun','rail','swarm'];
const support = ['gun','grenade','sniper','mg','foam','acid','flame','fence'];

function compare(id,seed,army,wave) {
  const map = island(seed), towers = [];
  let scrap = 100 + 40*(wave-1);
  for (const weapon of [id,...support]) {
    const cost = family(weapon).cost;
    if (cost > scrap) continue;
    const cell = site({map,towers,foundations:[]},weapon);
    assert.ok(cell >= 0 && map.sites[cell].terrain === 'ready');
    towers.push({family:weapon,site:cell,parts:[]});
    scrap -= cost;
  }
  const battle = () => createBattle({map,army,wave,towers,hp:300,visual:false});
  const stock = finish(battle());
  assert.ok(validKit(id,['smart']) && towers[0].family === id);
  towers[0].parts = ['smart'];
  const guided = finish(battle());
  assert.deepEqual(stock.queue,guided.queue);
  assert.ok(stock.hp && guided.hp && !stock.gearStats.decoy);
  const row = {id,seed,army,wave,stock:300-stock.hp,guided:300-guided.hp,
    saved:guided.hp-stock.hp,diverted:guided.gearStats.decoy ?? 0};
  if (stock.queue.some(o => o.gear === 'decoy')) {
    // Remove only decoys from the same guided encounter. All other gear,
    // routes, enemy stats and departure ticks stay exactly as forecast.
    const clone = battle();
    clone.queue = clone.queue.map(o => o.gear === 'decoy' ? {...o,gear:null} : o);
    finish(clone);
    assert.ok(clone.hp && !clone.gearStats.decoy);
    row.decoyCost = clone.hp-guided.hp;
  }
  return row;
}

const rows = [];
for (const id of hosts) {
  for (const seed of [3100,3101,3102,3103,3104]) {
    for (const army of [3130,3131,3132]) {
      for (const wave of [6,11,15]) rows.push(compare(id,seed,army,wave));
    }
  }
}

function summary(group,pairs) {
  const sum = k => pairs.reduce((n,row) => n+row[k],0);
  return {group,pairs:pairs.length,stockLoss:sum('stock'),guidedLoss:sum('guided'),
    saved:sum('saved'),better:pairs.filter(r => r.saved > 0).length,
    worse:pairs.filter(r => r.saved < 0).length,diverted:sum('diverted')};
}
const exposed = rows.filter(r => r.decoyCost !== undefined);
assert.ok(exposed.some(r => r.diverted));
console.table([...hosts.map(id => summary(id,rows.filter(r => r.id === id))),
  summary('No decoys',rows.filter(r => r.decoyCost === undefined)),
  summary('Decoys',exposed),summary('All',rows)]);
console.log('Removing only decoys on guided boards saved Core HP',
  exposed.reduce((n,r) => n+r.decoyCost,0));
console.log('Largest decoy penalty',exposed.sort((a,b) => b.decoyCost-a.decoyCost)[0]);
