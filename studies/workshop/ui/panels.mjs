// The same frame, buttons, counters and tool layout as The Crossing. Only the
// weapon descriptions, discovery choices and costs belong to the experiment.
import { button } from '../../../packages/app/src/crossing/hud.ts';
import { icon, actionIcon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { families, family, part } from '../catalog.mjs';
import { terrain } from '../islands.mjs';
import { PRICE, REFUND } from '../forge.mjs';
import { foldHint } from './crossing-view-fold.mjs';
import { stamp } from './stamps.mjs';

const name = index => 'Site ' + String(index + 1).padStart(2,'0');
const ground = (map,index) => terrain.find(t => t.id === map.sites[index]?.terrain);
const price = (n, scrap) => `<span class="price${scrap < n ? ' poor' : ''}">${icon('scrap',true)}${n}</span>`;
const cap = (title, note = '') => `<h2>${lettering(title)}${note}</h2>`;
const close = () => button('cancel','Back to build menu (Esc)',actionIcon('close'),'close-btn');
const attack = {
  wheel: 'Hits two in a line',
  toss: 'Throws enemies back',
  kiln: 'Kills leave hot plates',
  escapement: 'Cuts between shots',
  morel: 'Spreads spores',
  retort: 'Ignites amber pools',
  dynamo: 'Every third hit shocks a group',
  yoke: 'Shares damage across roads',
  fold: 'Moves enemies to the other road',
  wager: 'Double damage near the Core',
};
const power = {
  wheel: '13 hit + 8 skip',
  toss: '18 hit + 10 collision',
  kiln: '15 hit + 14 plate',
  escapement: '14 pin or 14 per cut target',
  morel: '8 hit + 6 per bloom',
  retort: '9 hit + 10 per ignition target',
  dynamo: '6 bolt + 8 per shock target',
  yoke: '11 hit + up to 18 transferred',
  fold: '14 hit + one crossing',
  wager: '16 delayed or 32 near Core',
};

function description(item,s) {
  if (s.config.version === 1 && item.legacyDescription) return item.legacyDescription;
  return s.config.version >= 3 && item.description3 || item.description;
}

export function hint(s,map,selected,hover,tool,active,route) {
  if (route) return 'Tap a group for details. Times from wave start.';
  if (s.draft) return 'Open the Forge to choose a part, then fit it on a tower.';
  if (active) return 'Your towers fire automatically. Defend the blue Core.';
  const site = tool && selected >= 0 ? selected : hover < 0 ? selected : hover;
  if (site < 0) return tool ? attack[tool] + '. Pick a numbered site.'
    : !s.towers.length ? 'Defend the Core. Pick a tower and a numbered site.'
    : 'Tap a tower to inspect it or a road to scout.';
  const tower = s.towers.find(t=>t.site===site);
  const where = name(site) + ' · ' + ground(map,site).name;
  if (tower) return where + ' · ' + family(tower.family).name;
  if (site===selected) return where + (tool ? ' · Confirm to build' : ' · Pick a tower');
  return where + ' · ' + ground(map,site).description;
}

function buildMenu(s,map,selected,tool) {
  const tile = (f,i) => `<button class="tile" data-act="${f.id}" aria-label="${f.name}"
    aria-pressed="${tool===f.id}" aria-description="${description(f,s)}" title="${description(f,s)} (${(i+1)%10})">
    <span class="badge">${stamp(f.id)}${stamp(f.id,true)}</span>
    <span class="tile-text"><b>${f.name}</b></span>${price(PRICE,s.scrap)}</button>`;
  const picked = selected >= 0;
  const help = tool ? description(family(tool),s) : picked ? ground(map,selected).description :
    s.towers.length ? 'Tap a tower to fit parts. Launch when ready.' :
      'Cover both roads to the blue Core. Check the range, then confirm to build.';
  const label = picked ? name(selected) + ' · ' + ground(map,selected).name :
    tool ? 'Choose a site' : 'Build sites';
  return `<section class="forge-build">${cap('Build',picked ? name(selected) : '')}
    <div class="arsenal">${families.map(tile).join('')}
      ${button('sites','Choose a numbered site',icon('flag',true)+label,'site-list')}
    </div>
    <div class="guidance" data-default="${help}">${help}</div>
    ${tool || picked ? button('cancel','Cancel placement','Cancel [Esc]','text-button') : ''}
    ${s.known.length && !s.config.build ? button('known','Known parts',icon('forge',true)+'Forge · '+s.known.length+' parts','secondary') : ''}
    </section>`;
}

function preview(s,map,site,f) {
  const land = ground(map,site);
  const count = new Set(map.roads.flat().filter(p=>Math.hypot(p.x-map.sites[site].x,p.y-map.sites[site].y)<=f.range)
    .map(p=>p.y*map.width+p.x)).size;
  const enough = s.scrap >= PRICE;
  return `<section class="detail aiming">
    <div class="backline">${cap('Preview')}${close()}</div>
    <div class="featured">${stamp(f.id)}<strong>${f.name} / ${name(site)}</strong></div>
    <p>${description(f,s)}</p>
    <p><span>${land.name} · ${land.description}</span></p>
    <div class="aim-status">Range ${f.range} · ${count} road cells covered</div>
    <button class="primary commit" data-act="confirm" ${enough?'':'disabled'}
      aria-label="Confirm build of ${f.name} at ${name(site)} for ${PRICE} Scrap">
      ${enough?'Confirm build':'Need'}${price(PRICE,s.scrap)}</button>
    ${button('cancel','Cancel placement','Cancel','secondary abandon')}</section>`;
}

function inspect(s,map,tower,locked) {
  const f = family(tower.family), land = ground(map,tower.site);
  const available = f.parts.filter(p=>s.known.includes(p.id));
  const fitting = item => {
    const on = tower.parts.includes(item.id);
    return `<button class="upgrade" data-act="part" data-id="${item.id}" aria-pressed="${on}"
      ${locked || (!on && tower.parts.length===3)?'disabled':''}>
      <b>${item.name}</b><span>${on?'Remove':'Fit'}</span>
      <small>${description(item,s)}</small></button>`;
  };
  return `<section class="detail installed">
    <div class="backline">${cap(name(tower.site))}${close()}</div>
    <div class="featured">${stamp(f.id)}<strong>${f.name}</strong></div>
    <div class="stats"><div class="stat">Range <b>${f.range}</b></div>
      <div class="stat">Fires every <b>${f.period/20}s</b></div>
      <div class="stat">Parts <b>${tower.parts.length} / 3</b></div></div>
    ${available.map(fitting).join('') || '<p>Survive a wave to discover parts for your towers.</p>'}
    <p>${description(f,s)} ${power[f.id]}.</p>
    <p>${land.name} · ${land.description}</p>
    ${f.id==='fold' ? '<p>'+foldHint(map,tower.site,tower.parts)+'</p>' : ''}
    ${locked?'':button('sell','Sell '+f.name,'Sell '+f.name+price(REFUND),'secondary')}
    </section>`;
}

export function inspector(s,map,selected,tool,locked) {
  const tower = s.towers.find(t=>t.site===selected);
  if (tower) return inspect(s,map,tower,locked);
  if (locked) return `<section>${cap(s.draft?'Forge':'Defence')}
      <p>${s.draft?'Open the Forge to choose your next part.':s.complete?'Open the result to rewind or retry.':'Your towers fire automatically. Choose a part after the wave.'}</p>
      ${s.towers.map(t=>`<button data-act="inspect" data-id="${t.site}" class="tile">${stamp(t.family,true)}${family(t.family).name} / ${name(t.site)}</button>`).join('')}
    </section>`;
  if (tool && selected>=0) return preview(s,map,selected,family(tool));
  return buildMenu(s,map,selected,tool);
}

export function launchLabel(s,b,running) {
  if (running) return Math.max(0,b.queue.length-b.cursor+b.enemies.length)+' left · Defend the Core';
  if (s.complete) return 'View result';
  if (s.draft) return icon('forge',true)+'Open Forge';
  return actionIcon('launch')+'Launch wave';
}

export function changedParts(before,after,score) {
  const added = [...after.known.filter(id=>!before.known.includes(id)), ...(score?.completed??[])];
  const wire = after.links?.find(link=>added.includes(link.receiver));
  const sources = wire ? after.towers.filter(t=>t.parts.includes(wire.source)) : [];
  const hosts = wire ? [part(wire.receiver).family] : added.map(id=>part(id).family);
  const tower = after.towers.find(t=>hosts.includes(t.family) && t.parts.length<3 &&
    (!sources.length || sources.some(other=>t.site!==other.site)));
  const target = tower ?? after.towers.find(t=>hosts.includes(t.family));
  const host = target?.family ?? hosts[0];
  const label = added.map(part).filter(p=>p.family===host).map(p=>p.name).join(' + ');
  return { tower:target, host, label };
}
