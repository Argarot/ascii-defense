import { shuffle } from '../workshop/rng.mjs';
import { family, parts, validKit } from './catalog.mjs';
import { island } from './islands.mjs';
import { createBattle, finish } from './simulation.mjs';

export const foundationCost = 20;
export const refund = id => Math.floor(family(id).cost * 0.7);
const prefix = '#field1.';
const invalid = () => { throw new Error('Invalid field replay'); };
const validSeed = n => Number.isInteger(n) && n > 0 && n <= 999999;
export function start({seed = 1, army = seed, draw = seed} = {}) {
  if (![seed, army, draw].every(validSeed)) invalid();
  const config = {seed, army, draw};
  return {
    ...config, config, map:island(seed), actions:[], towers:[], known:[], foundations:[],
    draft:false, cards:[], complete:false, wave:1, hp:15, scrap:100,
  };
}

// Two random discoveries per clear. Keep at least one usable right now if
// possible. The other can be a reason to change weapons or build a chain.
function offer(s) {
  const missing=shuffle(parts,s.draw,'supply')[0].id;
  const candidates=parts.map(p=>p.id).filter(id=>id!==missing && !s.known.includes(id));
  const pool=shuffle(candidates,s.draw,'drop'+s.wave);
  const usable=id=>s.towers.some(t=>validKit(t.family,[...t.parts,id]));
  const cards=pool.slice(0,2);
  if(!cards.some(usable)) {
    const pick=pool.find(usable);
    if(pick) cards[1]=pick;
  }
  return cards;
}

function apply(s,[op,site,id],battle) {
  if(s.draft) {
    if(op!=='choose' || !Number.isInteger(site) || site < -1 || site>=s.cards.length) return s;
    return {...s,draft:false,cards:[],known:site<0?s.known:[...s.known,s.cards[site]]};
  }
  if(op==='wave') {
    if(!s.towers.length) return s;
    const b=battle ?? finish(createBattle({...s,visual:false}));
    if(!b.done || b.wave!==s.wave || b.map!==s.map || b.army!==s.army) return s;
    const complete=b.hp<=0 || s.wave===6;
    return {...s,wave:s.wave+1,hp:b.hp,scrap:s.scrap+(complete?0:40),
      complete,draft:!complete,cards:complete?[]:offer(s)};
  }
  if(!Number.isInteger(site) || !s.map.sites[site]) return s;
  const found=s.towers.find(t=>t.site===site);
  const ready=s.map.sites[site].terrain==='ready' || s.foundations.includes(site);
  switch(op) {
    case 'base':
      if(ready || s.scrap<foundationCost) return s;
      return {...s,foundations:[...s.foundations,site],scrap:s.scrap-foundationCost};
    case 'buy':
      if(!ready || found || !family(id) || s.scrap<family(id).cost) return s;
      return {...s,scrap:s.scrap-family(id).cost,towers:[...s.towers,{site,family:id,parts:[]}]};
    case 'sell':
      if(!found) return s;
      return {...s,scrap:s.scrap+refund(found.family),towers:s.towers.filter(t=>t!==found)};
    case 'fit': {
      if(!found || !s.known.includes(id)) return s;
      const kit=found.parts.includes(id)?found.parts.filter(k=>k!==id):[...found.parts,id];
      if(!validKit(found.family,kit)) return s;
      return {...s,towers:s.towers.map(t=>t===found?{...t,parts:kit}:t)};
    }
    default: return s;
  }
}

// Bound free edits. Reserve enough room to spend all remaining Scrap and
// resolve the campaign even if every further purchase is resold.
const sizes=new Map([['buy',3],['sell',2],['base',2],['fit',3],['wave',1],['choose',2]]);
export const atEditLimit=s=>s.actions.length>=440;
export function act(s,action,battle) {
  if(s.complete || !Array.isArray(action) || sizes.get(action[0])!==action.length ||
     (atEditLimit(s) && action[0]==='fit')) return s;
  const next=apply(s,action,battle);
  return next===s?s:{...next,actions:[...s.actions,[...action]]};
}

export function replay(config,actions) {
  if(!Array.isArray(actions) || actions.length>512) invalid();
  let s=start(config);
  for(const action of actions) {
    const next=act(s,action);
    if(next===s) invalid();
    s=next;
  }
  return s;
}

export function encode(s) {
  return prefix+globalThis.btoa(JSON.stringify([s.config,s.actions])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

// Short links to the matched Drift Shoals encounters. The same actions are
// independently reconstructed and checked in lab/ignition.mjs.
function driftShoals(partner) {
  const rifle=site=>['buy',site,'gun'];
  const both=(index,id)=>[['wave'],['choose',index],['fit',110,id],['fit',131,id]];
  const ap=site=>['fit',site,'ap'];
  return replay({seed:1,army:5,draw:32},[
    rifle(110),rifle(131),...both(1,'explosive'),...both(0,'split'),...both(0,'gas'),
    ['buy',130,partner],rifle(145),['wave'],['choose',0],rifle(79),rifle(94),
    ap(145),ap(79),ap(94),['wave'],['choose',-1],rifle(95),rifle(111),ap(95),ap(111),
  ]);
}

export function decode(hash) {
  if(hash==='#field/fire' || hash==='#field/grenade') return driftShoals(hash==='#field/fire'?'flame':'grenade');
  if(typeof hash!=='string' || !hash.startsWith(prefix) || hash.length>32768) return null;
  try {
    const data=JSON.parse(globalThis.atob(hash.slice(prefix.length).replaceAll('-','+').replaceAll('_','/')));
    if(!Array.isArray(data) || data.length!==2 || !['seed','army','draw'].every(key=>validSeed(data[0]?.[key]))) return null;
    return replay(...data);
  } catch {
    return null;
  }
}
