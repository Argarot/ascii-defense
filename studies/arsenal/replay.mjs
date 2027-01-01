import { shuffle } from '../workshop/rng.mjs';
import { families, family, parts, validKit } from './catalog.mjs';
import { examples } from './encounters.mjs';
import { island } from '../field/islands.mjs';
import { createBattle, finish } from './simulation.mjs';

export const foundationCost = 20;
export const refund = id => Math.floor(family(id).cost * 0.7);
export const waveCount = 15;
export const arsenals = ['full','rotating','discovery'];
export const defaultArsenal = 'rotating';
const prefix = '#arsenal1.';
const invalid = () => { throw new Error('Invalid arsenal replay'); };
const validSeed = n => Number.isInteger(n) && n > 0 && n <= 999999;
const starters = families.filter(f=>f.tier==='starter').map(f=>f.id);
const ordered = ids => families.filter(f=>ids.includes(f.id)).map(f=>f.id);
const weapons = (draw,tier) => shuffle(families.filter(f=>f.tier===tier),draw,tier).map(f=>f.id);

export function start({seed=1,army=seed,draw=seed,arsenal=defaultArsenal,frequency='normal'}={}) {
  if (![seed, army, draw].every(validSeed) || !arsenals.includes(arsenal) ||
      (frequency!=='normal' && (frequency!=='often' || arsenal==='discovery'))) invalid();
  const config = {seed, army, draw, arsenal};
  if (frequency==='often') config.frequency=frequency; // paired lab control
  let available;
  if (arsenal==='full') available=families.map(f=>f.id);
  else if (arsenal==='discovery') available=[...starters];
  else available=ordered([...starters,...weapons(draw,'specialist').slice(0,4),weapons(draw,'heavy')[0]]);
  return {
    ...config, config, map:island(seed), actions:[], towers:[], known:[], foundations:[], available,
    draft:false, cards:[], complete:false, wave:1, hp:15, scrap:100,
  };
}

// Draw streams depend on the run and wave, never on the player's purchases.
// At least one card works on a starter. A skipped card can come back.
function offer(s) {
  if (s.arsenal==='discovery' && [2,4,6,8,10].includes(s.wave)) {
    const cards=s.wave===10?weapons(s.draw,'heavy').slice(0,2)
      :weapons(s.draw,'specialist').slice(s.wave-2,s.wave);
    return {draft:'weapon',cards};
  }
  if ([1,3,5,7,9,11,13,14].includes(s.wave) || (s.frequency==='often' && [2,4,6,8].includes(s.wave))) {
    // The draw can invite a new purchase, but it must have a host in this shop.
    const pool=shuffle(parts,s.draw,'drop'+s.wave).map(p=>p.id)
      .filter(id=>!s.known.includes(id) && s.available.some(f=>validKit(f,[id])));
    const usable=id=>starters.some(f=>validKit(f,[id]));
    const cards=pool.slice(0,3);
    if(!cards.some(usable)) cards[2]=pool.find(usable);
    return {draft:'part',cards};
  }
  return {draft:false,cards:[]};
}

function apply(s,[op,site,id],battle) {
  if(s.draft) {
    if(op!=='choose' || !Number.isInteger(site) || site < -1 || site>=s.cards.length) return s;
    const chosen=s.cards[site];
    if(s.draft==='weapon') {
      if(!chosen) return s;
      return {...s,draft:false,cards:[],available:ordered([...s.available,chosen])};
    }
    return {...s,draft:false,cards:[],known:chosen?[...s.known,chosen]:s.known};
  }
  if(op==='wave') {
    if(!s.towers.length) return s;
    const b=battle ?? finish(createBattle({...s,visual:false}));
    if(!b.done || b.wave!==s.wave || b.map!==s.map || b.army!==s.army) return s;
    const complete=b.hp<=0 || s.wave===waveCount;
    return {...s,wave:s.wave+1,hp:b.hp,scrap:s.scrap+(complete?0:40),
      complete,...(complete?{}:offer(s))};
  }
  if(!Number.isInteger(site) || !s.map.sites[site]) return s;
  const found=s.towers.find(t=>t.site===site);
  const ready=s.map.sites[site].terrain==='ready' || s.foundations.includes(site);
  switch(op) {
    case 'base':
      if(ready || s.scrap<foundationCost+(!s.towers.length?family('gun').cost:0)) return s;
      return {...s,foundations:[...s.foundations,site],scrap:s.scrap-foundationCost};
    case 'buy':
      if(!ready || found || !s.available.includes(id) || s.scrap<family(id).cost) return s;
      return {...s,scrap:s.scrap-family(id).cost,towers:[...s.towers,{site,family:id,parts:[]}]};
    case 'sell':
      if(!found || (s.towers.length===1 && s.scrap+refund(found.family)<family('gun').cost)) return s;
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
export const atEditLimit=s=>s.actions.length>=1000;
export function act(s,action,battle) {
  if(s.complete || !Array.isArray(action) || sizes.get(action[0])!==action.length ||
     (atEditLimit(s) && action[0]==='fit')) return s;
  const next=apply(s,action,battle);
  return next===s?s:{...next,actions:[...s.actions,[...action]]};
}

export function replay(config,actions) {
  if(!Array.isArray(actions) || actions.length>1200) invalid();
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

export function decode(hash) {
  if(typeof hash!=='string' || hash.length>65536) return null;
  try {
    const alias=hash.slice('#arsenal/'.length);
    if(hash.startsWith('#arsenal/') && Object.hasOwn(examples,alias)) return replay(...examples[alias]);
    if(!hash.startsWith(prefix)) return null;
    const data=JSON.parse(globalThis.atob(hash.slice(prefix.length).replaceAll('-','+').replaceAll('_','/')));
    if(!Array.isArray(data) || !arsenals.includes(data[0]?.arsenal) || data[0]?.frequency || data.length!==2 || !['seed','army','draw'].every(key=>validSeed(data[0]?.[key]))) return null;
    return replay(...data);
  } catch {
    return null;
  }
}
