import { button } from '../../../packages/app/src/crossing/hud.ts';
import { icon, actionIcon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { families, family, part, coord, tagName, validKit, compatible, payload } from '../catalog.mjs';
import { foundationCost, refund } from '../replay.mjs';
import { stamp } from './stamps.mjs';

const price=(n,cash)=>`<span class="price${cash<n?' poor':''}">${icon('scrap',true)}${n}</span>`;
const heading=(title,note='')=>`<h2>${lettering(title)}${note}</h2>`;
const back=title=>`<div class="backline">${heading(title)}${button('cancel','Back to build menu (Esc)',actionIcon('close'),'close-btn')}</div>`;
const base={id:'base',name:'Foundation',cost:foundationCost,role:'Open rough ground',
  description:'Level one rough tile. The foundation stays if you sell the tower.'};
const weapon=id=>id==='base'?base:family(id);
const rough=(s,site)=>s.map.sites[site]?.terrain==='rough' && !s.foundations.includes(site);
const terrain=(s,site)=>rough(s,site)?'Rough ground':s.foundations.includes(site)?'Foundation':'Open ground';
const spec=f=>f.damage+' damage every '+f.period/20+' s · Range '+(f.minRange?f.minRange+'–':'')+f.range;
const shortName={grenade:'Grenade',flame:'Flame'};
const info=f=>f===base?f.description:`${f.role}. ${f.weakness} ${spec(f)}.`;

export function hint(s,map,selected,hover,tool,active,route) {
  if(route) return 'Select a group to see what stops it.';
  if(s.draft) return 'Open the Forge to choose a part.';
  if(active) return 'Your towers fire automatically. Defend the blue Core.';
  if(s.complete) return 'View results to rewind or retry.';
  const site=tool && selected>=0?selected:hover<0?selected:hover;
  if(site<0) return tool ? weapon(tool).role+' · '+(tool==='base'?'Pick rough ground.':'Pick open ground.')
    : !s.towers.length?'Defend the blue Core. Pick a weapon and a tile.':'Tap a tower to inspect or a road to scout.';
  const tower=s.towers.find(t=>t.site===site);
  return coord(map.sites[site])+' · '+(tower?family(tower.family).name:terrain(s,site));
}

function arsenal(s) {
  return s.towers.map(t=>{
    const can=s.known.filter(id=>validKit(t.family,[...t.parts,id])).length;
    return `<button data-act="inspect" data-id="${t.site}" class="tile field-host">
      ${stamp(t.family,true)}${family(t.family).name} · ${coord(s.map.sites[t.site])}
      <small>${can?'Fit '+can:t.parts.length+' / 3'}</small></button>`;
  }).join('');
}

function buildMenu(s,selected,tool) {
  const picked=selected>=0;
  const tile=(f,i)=>`<button class="tile ${f.id}${tool===f.id?' chosen':''}" data-act="${f.id}"
      aria-label="${f.name}" aria-pressed="${tool===f.id}" aria-description="${info(f)}" title="${info(f)} (${f===base?'B':i+1})">
    <span class="badge">${f===base?icon('base')+icon('base',true):stamp(f.id)+stamp(f.id,true)}</span>
    <span class="tile-text"><b>${shortName[f.id]??f.name}</b><small>${f.role}</small></span>${price(f.cost,s.scrap)}</button>`;
  const help=tool?info(weapon(tool)):picked?terrain(s,selected)+(rough(s,selected)?'. Build a foundation first.':'. Choose a weapon.')
    :s.known.length?'Select any tower below to fit parts for free.':s.towers.length?'Tap a road to scout. Launch when ready.':
      'Cover the roads to the blue Core. Pick a weapon, tap open ground and confirm.';
  return `<section class="field-build">${heading('Build',picked?coord(s.map.sites[selected]):s.map.name)}
    <div class="arsenal">${families.map(tile).join('')}</div>${tile(base)}
    <div class="guidance" data-default="${help}">${help}</div>
    ${tool?button('sites','Choose tile by coordinates (C)','Choose tile [C]','secondary'):''}
    ${tool||picked?button('cancel','Cancel placement','Cancel [Esc]','text-button'):
      s.known.length ? heading('Forge',s.known.length+' saved')+arsenal(s):''}
    </section>`;
}

function preview(s,site,f) {
  const pos=s.map.sites[site], name=coord(pos);
  const needsBase=rough(s,site);
  const blocked=needsBase!==(f===base);
  // Count each physical cell once, even after roads merge. Exclude the Core,
  // where arrival costs HP before weapons fire.
  const cells=new Set();
  if(f!==base) for(const road of s.map.roads) for(const p of road.slice(0,-1)) {
    const d=Math.hypot(p.x-pos.x,p.y-pos.y);
    if(d>=f.minRange && d<=f.range) cells.add(p.y*s.map.width+p.x);
  }
  const why=blocked?(needsBase?'Rough ground. Build a foundation first.':'Already open. Pick rough ground.')
    :f===base?'Opens this tile for a weapon.':cells.size?cells.size+' road tiles in range':'No road tiles in range. Try another spot.';
  const enough=s.scrap>=f.cost;
  return `<section class="detail aiming">
    ${back('Preview')}
    <div class="featured">${f===base?icon('base'):stamp(f.id)}<strong>${f.name} / ${name}</strong></div>
    <div class="aim-status${!cells.size && f!==base?' warning':''}">${why}</div>
    <button class="primary commit" data-act="confirm" ${blocked || !enough?'disabled':''}
      aria-label="Confirm build of ${f.name} at ${name} for ${f.cost} Scrap">
      ${enough?'Confirm build':'Need'}${price(f.cost,s.scrap)}</button>
    ${button('cancel','Cancel placement','Cancel','secondary abandon')}
    ${blocked && needsBase?button('base','Preview a foundation','Preview foundation','secondary'):''}
    ${f===base?'':`<p>${spec(f)}</p>`}<p>${f.description} ${f.weakness??''}</p>
    </section>`;
}

function inspect(s,t,locked) {
  const f=family(t.family);
  const fitting=p=>{
    const on=t.parts.includes(p.id);
    const kit=on?t.parts.filter(id=>id!==p.id):[...t.parts,p.id];
    const valid=validKit(f.id,kit);
    const dependents=on && !valid ? kit.filter(id=>!compatible(f.id,kit.filter(k=>k!==id),id)) : [];
    const detail=dependents.length?'Remove '+dependents.map(id=>part(id).name).join(' and ')+' first.':p.description;
    const label=valid?(on?'Remove':'Fit'):on?'In use':t.parts.length===3?'Full':'Needs '+tagName[p.requires].toLowerCase();
    return `<button class="upgrade" data-act="part" data-id="${p.id}" aria-pressed="${on}"
      ${locked || !valid?'disabled':''}>
      <b>${p.name}</b><span>${label}</span>
      <small>${detail}</small></button>`;
  };
  return `<section class="detail installed">
    ${back(coord(s.map.sites[t.site]))}
    <div class="featured">${stamp(f.id)}<strong>${f.name}</strong></div>
    <p>Base · ${spec(f)} · ${t.parts.length} / 3 parts</p>
    <p>${payload(f.id,t.parts)}</p>
    ${s.known.map(part).map(fitting).join('')||'<p>Survive a wave to find a part.</p>'}
    ${locked?'':button('sell','Sell '+f.name,'Sell '+f.name+price(refund(f.id)),'secondary')}
    </section>`;
}

export function inspector(s,map,selected,tool,locked) {
  const tower=s.towers.find(t=>t.site===selected);
  if(tower) return inspect(s,tower,locked);
  if(locked) return `<section>${heading(s.draft?'Forge':'Defence')}
    <p>${s.draft?'Open the Forge to choose a part.':s.complete?'Open the result to rewind or retry.':'Tap a tower to inspect it. Fits are locked during combat.'}</p>
    ${arsenal(s)}</section>`;
  if(tool && selected>=0) return preview(s,selected,weapon(tool));
  return buildMenu(s,selected,tool);
}

export function launchLabel(s,b,running) {
  if(running) return Math.max(0,b.queue.length-b.cursor+b.enemies.length)+' left · Defend the Core';
  if(s.complete) return 'View result';
  if(s.draft) return icon('forge',true)+'Open Forge';
  return actionIcon('launch')+'Launch wave';
}
