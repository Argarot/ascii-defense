import { button } from '../../../packages/app/src/crossing/hud.ts';
import { actionIcon, icon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { part, tagName, validKit, coord } from '../catalog.mjs';
import { foes } from '../enemies.mjs';
import { stamp } from './stamps.mjs';
import '../../workshop/ui/dialogs.css';

const line = (action, label, image = '', cls = 'secondary') => button(action, label, image + label, cls);
const back = () => line('back', 'Back', actionIcon('previous'));
const retry = () => line('retry', 'Retry same island', actionIcon('retry'));
const shuffle = () => line('shuffle', 'New island', actionIcon('shuffle'));
const title = (label, image) => `<h1 id="headline">${image}${lettering(label)}</h1>`;
const pair = (...items) => `<div class="forge-row">${items.join('')}</div>`;
const list = items => `<div class="forge-list">${items.join('')}</div>`;
function menu(s, running) {
  const available = s.actions.length && !running;
  return title(running ? 'Paused' : 'ASCII Defence', running ? actionIcon('pause') : icon('keep')) +
    line('resume', running ? 'Resume' : 'Back to island', running ? actionIcon('resume') : icon('flag'), 'primary') +
    line('manual', 'Field manual', actionIcon('manual')) +
    (running ? pair(line('finish', 'Finish wave'), line('stop', 'Edit before wave')) : '') +
    pair(retry(), shuffle()) +
    pair(line('known','Your parts',icon('forge',true)),line('share','Share run')) +
    (available ? pair(line('undo', 'Undo last action'), s.actions.some(a => a[0] === 'wave') ?
      line('rewind', 'Rewind wave') : '') : '') +
    line('draw','Restart with new draws') +
    '<p>Try the same wave with two different weapons in a new tab.</p>' +
    '<div class="forge-links"><a target="_blank" rel="noopener" href="#field/fire">Gas and fire</a><a target="_blank" rel="noopener" href="#field/grenade">Gas and grenades</a></div>' +
    `<p class="shortcuts">${s.map.name} · Army ${s.army} · Draw ${s.draw}</p>
    <div class="forge-links"><a href="./?workshop=1">Previous workshop</a><a href="./?classic=1">The Crossing</a></div>`;
}

function manual() {
  return title('Field manual',actionIcon('manual')) +
    `<div class="manual">
      <p>${icon('flag')}<span>Keep the blue Core alive for six waves. Tap any road to scout enemies and see what stops them.</span></p>
      <p>${stamp('mg')}<span>Pick a weapon and open ground in either order. Check the ring, then Confirm build. Rough ground needs a foundation.</span></p>
      <p>${actionIcon('launch')}<span>Launch when ready. Weapons aim automatically. Pause to edit before the wave or finish it instantly.</span></p>
      <p>${icon('forge')}<span>Choose a part after a wave. Tap a tower to fit it for free. Use the same part on every compatible weapon. Each holds three.</span></p>
      <p>${stamp('explosive')}<span>Explosive rounds let bullets take parts for explosions. Gas replaces the explosion with a cloud. Any fire can ignite it.</span></p>
      <p>${icon('scrap')}<span>Each clear before the last earns 40 Scrap. Selling returns 70% of the weapon price, rounded down.</span></p>
      <p>${actionIcon('fit')}<span>Drag to pan. Pinch or scroll to zoom. Fit restores the whole island.</span></p>
    </div>
    <p class="shortcuts">1–6 weapons · B foundation · C coordinates · Space launch / pause · Enter confirm · Esc back</p>` + back();
}

function summary(s, score) {
  if (!score) return '';
  const escaped = Object.entries(score.escaped).map(([id, n]) =>
    foes.find(f => f.id === id).name + ' ×' + n).join(', ');
  const triggers = Object.entries(score.stats).filter(([id,n]) => n && part(id))
    .map(([id,n]) => `${part(id).name} ×${n}`);
  if (score.stats.ignite) triggers.unshift('Gas ignitions ×'+score.stats.ignite);
  return `<p>Wave ${score.wave} · ${score.kills} defeated · ${score.lost} HP lost${s.draft ? ' · +40 Scrap' : ''}
    ${escaped ? '<br>Got through · ' + escaped : ''}</p>
    ${score.base ? `<div class="comparison">This wave · With parts <strong>${s.hp} HP</strong> · Without parts <strong>${score.base.hp} HP</strong></div>` : ''}
    ${triggers.length ? '<small>' + triggers.join(' · ') + '</small>' : ''}`;
}

function draft(s,score) {
  return title('Choose a part',icon('forge')) + summary(s,score) +
    '<p>Save one design. Then tap any compatible tower to fit it for free.</p>' +
    list(s.cards.map((id,index)=>{
      const p=part(id);
      const n=s.towers.filter(t=>validKit(t.family,[...t.parts,id])).length;
      return `<button class="upgrade" data-act="choose" data-id="${index}">
        <b>${stamp(id,true)}${p.name}</b>
        <small>${p.description}<em>${tagName[p.requires]} · ${n?'Fits '+n+' now':'Save for later'}</em></small>
        </button>`;
    }))+
    '<button class="secondary" data-act="choose" data-id="-1">Skip part</button>'+
    line('rewind','Rewind wave',actionIcon('previous'));
}

export function contents(mode, s, score, running) {
  const wave = s.complete ? s.wave - 1 : s.wave;
  const run = `<div class="kicker">Island C${String(s.seed).padStart(6, '0')}<span>Wave ${wave} / 6</span></div>`;
  switch (mode) {
    case 'menu': return run + menu(s, running);
    case 'new': return run + title('Leave this island', icon('flag')) +
      '<p>Starting a new island will end this battle.</p>' +
      line('resume', 'Stay here', icon('keep', true), 'primary') + shuffle();
    case 'end': return run + title(s.hp ? 'Core defended' : 'Core breached', icon(s.hp ? 'keep' : 'foe')) +
      summary(s, score) +
      line('rewind', 'Rewind wave', actionIcon('previous'), 'primary') +
      retry() +
      pair(line('menu', 'Menu', actionIcon('menu')), line('share', 'Share run'));
    case 'manual': return run + manual();
    case 'draft': return draft(s,score);
    case 'sites': return title('Choose tile',icon('flag')) +
      '<p>Choose a coordinate, preview its range, then confirm on the island.</p>' +
      '<select id="coordinate" aria-label="Tile coordinate">' +
      s.map.sites.map((pos,i)=>{
        const kind=s.towers.some(t=>t.site===i)?'Tower':s.foundations.includes(i)?'Foundation':pos.terrain;
        return `<option value="${i}">${coord(pos)} · ${kind}</option>`;
      }).join('')+'</select>' +
      line('pick-site','Preview tile','','primary')+line('resume','Back to island');
    case 'known': return title('Your parts',icon('forge')) +
      '<p>Each design is reusable. Tap a weapon to fit or remove parts between waves.</p>' +
      line('resume','Back to island',actionIcon('previous')) +
      (s.known.length?s.known.map(part).map(p=>
        `<p><b>${p.name} · ${tagName[p.requires]}</b><br>${p.description}</p>`).join(''):'<p>Survive the first wave to earn a part.</p>');
    case 'share': return title('Share a run', icon('flag')) +
      '<p>The link restores this island, your purchases and your choices. A wave in progress opens before launch.</p>' +
      '<input id="url" aria-label="Run link" readonly>' +
      line('copy', 'Copy link', '', 'primary') + line('resume', 'Back to island');
    default: throw Error('Unknown island dialog');
  }
}
