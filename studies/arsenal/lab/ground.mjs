// Paired player actions on five terrain layouts. The harness checks the
// eligible roster on import. No free towers, extra HP, injected cards or bots.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { argv } from 'node:process';
import { coord, family } from '../catalog.mjs';
import { formation } from '../enemies.mjs';
import { act, decode, encode, start } from '../replay.mjs';
import { createBattle, step } from '../simulation.mjs';
import { site as cover } from './harness.mjs';

const seeds = [41000,41001,41002,41004,41008]; // first of each layout from 41000
const armies = [777,778,779];
const field = (seed,army) => start({seed,army,draw:4,arsenal:'full'});
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const best = (items,score) => items.reduce((a,b) => score(b)>score(a) ? b : a);
const free = s => s.map.sites.map((p,site) => ({...p,site}))
  .filter(p => p.terrain==='ready' && !s.towers.some(t => t.site===p.site));

function move(s,...action) {
  const next=act(s,action);
  assert.notEqual(s,next,action.join(' '));
  return next;
}

function opening(s) {
  const cells=s.map.roads.flatMap(road => road.slice(0,-1));
  const sees=(p,q) => distance(p,q)<=family('mg').range;
  const tiles=free(s).map(p => ({...p,views:cells.filter(q => sees(p,q))}));
  const one=best(tiles,p => p.views.length);
  const others=tiles.filter(p => p!==one);
  const overlap=best(others,p => p.views.filter(q => sees(one,q)).length);
  const spread=best(others,p => p.views.filter(q => !sees(one,q)).length);
  assert.notEqual(overlap,spread);

  // Reserve both candidate cells on a planning copy. The two branches
  // must buy the same support weapons on exactly the same tiles.
  const reserved=[one,overlap,spread].map(p => ({site:p.site,family:'mg'}));
  const support=['gun','gun','grenade'].map(id => {
    const site=cover({...s,towers:reserved},id);
    reserved.push({site,family:id});
    return [site,id];
  });
  return {one:one.site,overlap:overlap.site,spread:spread.site,support};
}

function defend(s,plan,second,tracer=false) {
  s=move(move(s,'buy',plan.one,'mg'),'buy',plan[second],'mg');
  const hp=[];
  while(!s.complete && s.wave<=8) {
    const buy=plan.support[s.wave-2];
    if(buy) s=move(s,'buy',...buy);
    s=move(s,'wave');
    hp.push(s.hp);
    if(!s.draft) continue;
    const part=({2:'ghost',4:'explosive',6:tracer?'tracer':null})[s.wave];
    const pick=s.cards.indexOf(part);
    if(part) assert.ok(pick>=0);
    s=move(s,'choose',pick);
    if(part && part!=='ghost') for(const t of s.towers) {
      if(t.family!=='grenade') s=move(s,'fit',t.site,part);
    }
  }
  return {s,hp};
}

// Longest straight feeding into the muzzle versus most nearby corners.
// Count shared cells once per incoming road. Break ties by total reach.
function placements(s) {
  const range=family('rail').range;
  const options=free(s).map(p => {
    let straight=0, turns=0, reach=0;
    for(const road of s.map.roads) {
      let run=0;
      for(let i=0;i<road.length-1;i++) {
        const q=road[i], next=road[i+1], d=distance(p,q);
        if(d<=range) reach++;
        const dot=(p.x-q.x)*(next.x-q.x)+(p.y-q.y)*(next.y-q.y);
        run=dot===d && d<=range ? run+1 : 0;
        straight=Math.max(straight,run);
        if(i && d<=4 && road[i-1].x!==next.x && road[i-1].y!==next.y) turns++;
      }
    }
    return {site:p.site,tile:coord(p),straight,turns,reach};
  });
  return [best(options,p => p.straight*1000+p.reach),
    best(options.filter(p => p.straight<=2),p => p.turns*1000+p.reach)];
}

function install(s,p) {
  return move(move(s,'buy',p.site,'rail'),'fit',p.site,'explosive');
}

function run(s) {
  const hp=[];
  while(!s.complete && s.wave<=12) {
    s=move(s,'wave');
    hp.push(s.hp);
    if(s.draft) s=move(s,'choose',-1);
  }
  return hp;
}

function witness(s,plan) {
  const {s:before}=defend(s,plan,'overlap',true);
  const positions=placements(before);
  const ranges=positions.map(p => before.map.roads.map(road => road.slice(0,-1)
    .filter(q => distance(before.map.sites[p.site],q)<=family('rail').range).length));
  assert.deepEqual(ranges[0],ranges[1]);
  const matches=positions.map(p => {
    const ready=move(move(install(before,p),'wave'),'choose',-1);
    assert.equal(ready.wave,10);
    const hash=encode(ready);
    assert.deepEqual(decode(hash),ready);
    if(argv.includes('--links')) log('['+p.tile+']: https://argarot.github.io/ascii-defense/'+hash);
    function test(state) {
      const b=createBattle(state);
      let hits=0;
      while(!b.done) {
        step(b);
        for(const e of b.events) if(e.type==='rail') hits+=e.hits;
      }
      return {hp:b.hp,hits,extra:b.stats.ghost??0,damage:b.damageByFamily.rail,leaks:b.escaped};
    }
    return {...p,start:ready.hp,cash:ready.scrap,
      normal:test(ready),ghost:test(move(ready,'fit',p.site,'ghost'))};
  });
  assert.equal(matches[0].start,matches[1].start);
  assert.equal(matches[0].cash,matches[1].cash);
  assert.equal(matches[0].reach,matches[1].reach);
  log(JSON.stringify({witness:matches,perLane:ranges[0]}));
}

const openings=[], purchases=[], refits=[];
assert.equal(new Set(seeds.map(seed => field(seed,777).map.layout)).size,5);
for(const seed of seeds) {
  const plan=opening(field(seed,777));
  for(const army of armies) {
    const s=field(seed,army);
    const order=(map,wave) => formation(map,army,wave).map(({at,kind,gear}) => [at,kind,gear]);
    for(let wave=1;wave<=12;wave++) assert.deepEqual(order(s.map,wave),order(field(seeds[0],army).map,wave));
    const {s:before,hp:overlap}=defend(s,plan,'overlap');
    const {hp:spread}=defend(s,plan,'spread');
    const heavy=before.complete ? [] : placements(before).map(p => {
      const ready=install(before,p);
      return {...p,normal:run(ready),ghost:run(move(ready,'fit',p.site,'ghost'))};
    });
    openings.push([overlap,spread]);
    if(heavy.length) {
      purchases.push(heavy.map(p => p.normal));
      for(const p of heavy) refits.push([p.normal,p.ghost]);
    }
    log(JSON.stringify({seed,army,map:s.map.layout,overlap,spread,heavy}));
    if(seed===41001 && army===778) witness(s,plan);
  }
}

// Report dead branches as zero even if they stopped in an earlier wave.
function compare(pairs,index) {
  const counts={left:0,right:0,tie:0};
  for(const [one,two] of pairs) {
    const delta=(one[index] ?? 0)-(two[index] ?? 0);
    counts[delta>0?'left':delta<0?'right':'tie']++;
  }
  return counts;
}
log('Wave 8, overlap and spread',compare(openings,7));
for(const wave of [11,12]) {
  log('Wave',wave,'straight and corner',compare(purchases,wave-9));
  log('Wave',wave,'normal and Ghost',compare(refits,wave-9));
}
