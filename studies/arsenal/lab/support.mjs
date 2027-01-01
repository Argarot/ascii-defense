// One late purchase, identical tile and budget. No confirmation campaigns.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { argv } from 'node:process';
import { coord, family } from '../catalog.mjs';
import { act, decode, encode, start } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { kit, pilot, policies, site } from './harness.mjs';
import { adaptivePriority } from './strategies.mjs';

const pairs = [['harpoon','sniper'],['foam','mg'],['mine','acid']];
const transfer = [51000,51001,51002,51004,51013].flatMap((seed,i) =>
  [32103,32104,32105].map((army,j) => ({seed,army,draw:51100+3*i+j})));
assert.equal(new Set(transfer.map(c=>start(c).map.layout)).size,5);

function move(s,action) {
  const next = act(s,action);
  assert.notEqual(s,next);
  return next;
}

function save(config) {
  let s = start({...config,arsenal:'full'});
  while (!s.complete && s.wave <= 13) {
    policies.adapt(s,action => (s=move(s,action)));
    s = move(s,['wave']);
  }
  if (s.complete) return;
  // Take the left card twice, keeping the earlier defence untouched.
  s = move(move(s,['choose',0]),['wave']);
  if (!s.complete) return move(s,['choose',0]);
}

function fight(s,cell,id,fitted,counter) {
  let before = move(s,['buy',cell,id]);
  const parts = fitted ? kit(id,s.known,adaptivePriority(before.towers.at(-1),before)) : [];
  for (const part of parts) before = move(before,['fit',cell,part]);
  const b = finish(createBattle({...before,visual:false}));
  const activations = b.gearStats[counter] ?? 0;
  let without = b.hp;
  if (activations) {
    const stripped = createBattle({...before,visual:false});
    stripped.queue = stripped.queue.map(e => e.gear===counter ? {...e,gear:null} : e);
    without = finish(stripped).hp;
  }
  return {before,parts,hp:b.hp,escaped:b.escaped,activations,without};
}

// Follow-up on observed Minelayer losses. Force a trap by the entry of
// the first road or by the last step into the Core, whichever is requested.
function endSites(s) {
  const road = s.map.roads[0];
  const free = s.map.sites.map((p,i)=>({...p,i})).filter(p=>
    p.terrain==='ready' && !s.towers.some(t=>t.site===p.i));
  return [road[0],road.at(-2)].map(p=>{
    const distance = q => Math.hypot(p.x-q.x,p.y-q.y);
    const nearest = free.toSorted((a,b)=>distance(a)-distance(b))[0];
    assert.ok(distance(nearest)<=family('mine').range);
    return nearest.i;
  });
}

function compare(cases) {
  const saved = cases.map(save).filter(Boolean);
  const rows = [];
  for (const s of saved) {
    for (const [support,alternative] of pairs) {
      if (argv[3] && argv[3]!==support) continue;
      const cell = site(s,support);
      const counter = support==='mine'?'sweeper':'tracks';
      const purchase = id => {
        const bare = fight(s,cell,id,false,counter);
        const fitted = kit(id,s.known).length ? fight(s,cell,id,true,counter) : bare;
        return {bare,fitted};
      };
      assert.equal(family(support).cost,family(alternative).cost);
      const a=purchase(support), b=purchase(alternative);
      if (support==='mine' && !a.bare.hp && b.bare.hp) {
        const results = endSites(s).map(i => [coord(s.map.sites[i]),
          fight(s,i,'mine',false,counter).hp, fight(s,i,'acid',false,counter).hp]);
        log('Minelayer vs Acid at entry and exit',s.draw,results);
      }
      for (const mode of ['bare','fitted']) {
        const left = a[mode], right = b[mode];
        assert.equal(left.before.scrap,right.before.scrap);
        rows.push({support,alternative,mode,s,cell:coord(s.map.sites[cell]),left,right});
      }
    }
  }
  log('Reached wave 15',saved.length,'of',cases.length);
  for (const [support] of pairs) for (const mode of ['bare','fitted']) {
    const group = rows.filter(r=>r.support===support && r.mode===mode);
    if (!group.length) continue;
    const n = test => group.filter(({left,right})=>test(left,right)).length;
    log(support,mode,JSON.stringify({
      fitted:n(a=>a.parts.length),otherFitted:n((a,b)=>b.parts.length),
      wins:n(a=>a.hp),otherWins:n((a,b)=>b.hp),
      gains:n((a,b)=>a.hp&&!b.hp),losses:n((a,b)=>!a.hp&&b.hp),
      better:n((a,b)=>a.hp>b.hp),worse:n((a,b)=>a.hp<b.hp),
      active:n(a=>a.activations),blocked:n(a=>a.without>a.hp),helped:n(a=>a.without<a.hp),
    }));
  }
  for (const {support,mode,s,cell,left,right} of rows) {
    const describe = ({parts,hp,escaped,activations,without})=>({parts,hp,escaped,activations,without});
    if (argv.includes('--detail') && (left.hp!==right.hp || left.activations)) {
      log(s.draw,support,cell,mode,s.hp,JSON.stringify([describe(left),describe(right)]));
    }
    if (argv[2]===String(s.draw) && argv[3]===support && argv[4]===mode) {
      log(s.config,s.scrap,cell,s.hp);
      for (const row of [left,right]) {
        const hash = encode(row.before);
        assert.equal(move(decode(hash),['wave']).hp,row.hp);
        log(describe(row),'https://argarot.github.io/ascii-defense/'+hash);
      }
    }
  }
}

if (argv[3]) {
  const cases = [...pilot,...transfer].filter(c=>c.draw===Number(argv[2]));
  assert.equal(cases.length,1);
  compare(cases);
} else {
  compare(pilot);
  compare(transfer);
}
