import { actionIcon, icon } from '../../../packages/app/src/crossing/icons.ts';
import { part, tagName, validKit, coord } from '../catalog.mjs';
import { foes } from '../enemies.mjs';
import { stamp } from './stamps.mjs';
import { line, back, retry, shuffle, title, pair, list, dialogScreens } from './screens.mjs';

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

export const contents = dialogScreens({menu, manual, draft, summary, part, tagName, coord, waveCount:6});
