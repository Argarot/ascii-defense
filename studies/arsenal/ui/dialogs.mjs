import {actionIcon, icon} from '../../../packages/app/src/crossing/icons.ts';
import {line, back, retry, shuffle, title, pair, list, dialogScreens} from '../../field/ui/screens.mjs';
import {family, part, tagName, validKit, coord} from '../catalog.mjs';
import {foe, equipment} from '../enemies.mjs';
import {waveCount, arsenals} from '../replay.mjs';
import {intel} from './scout.mjs';
import {stamp} from './stamps.mjs';

const plans={
  full:'Full · all 16 weapons',
  rotating:'Rotating · 9 weapons drawn for this run',
  discovery:'Discovery · start with 4, choose 5 more',
};

function menu(s,running) {
  const edits=s.actions.length && !running;
  const modes=arsenals.filter(id=>id!==s.arsenal).map(id=>
    `<button class="secondary" data-act="arsenal" data-id="${id}">${plans[id]}</button>`);
  return title(running?'Paused':'ASCII Defence',running?actionIcon('pause'):icon('keep'))+
    line('resume',running?'Resume':'Back to island',running?actionIcon('resume'):icon('flag'),'primary')+
    (running?pair(line('finish','Finish wave'),line('stop','Edit before wave')):'')+
    pair(line('manual','Field manual',actionIcon('manual')),line('known','Your parts',icon('forge',true)))+
    (edits?pair(line('undo','Undo last action'),s.actions.some(a=>a[0]==='wave')?line('rewind','Rewind wave'):''):'')+
    pair(retry(),shuffle())+
    pair(line('draw','Restart with new draws'),line('share','Share run'))+
    `<p>${plans[s.arsenal]}<br>${s.map.name} · Army ${s.army} · Draw ${s.draw}</p>`+
    '<p>Restart on this island with a different arsenal</p>'+list(modes)+
    '<p>Compare the same final wave in new tabs. Only one Rifle changes.</p>'+
    '<div class="forge-links"><a target="_blank" rel="noopener" href="#arsenal/repeat">Shattering rounds</a>'+
    '<a target="_blank" rel="noopener" href="#arsenal/refit">Corrosive mix</a></div>'+
    `<div class="forge-links"><a href="./?field=${s.seed}">Six waves</a><a href="./?workshop=1">Forge Workshop</a><a href="./?classic=1">The Crossing</a></div>`;
}

function manual(s) {
  return title('Field manual',actionIcon('manual'))+`<div class="manual">
    <p>${icon('flag')}<span>Keep the blue Core alive for 15 waves. ${plans[s.arsenal]}. Tap a road to scout this wave and the next.</span></p>
    <p>${stamp('mg')}<span>Pick a weapon and open ground in either order. Check the ring, then Confirm build. Rough ground needs a foundation.</span></p>
    <p>${actionIcon('launch')}<span>Launch when ready. Weapons aim automatically. Pause to edit before the wave or finish it instantly.</span></p>
    <p>${icon('foe')}<span>Each army brings its own gear regardless of what you build. A dark badge means recharging. ! marks disabled electronics.</span></p>
    <p>${icon('forge')}<span>Choose a part after waves 1, 3, 5, 7, 9, 11, 13 and 14. Tap a tower to fit it for free. Reuse it on any compatible weapon. Each holds three.</span></p>
    <p>${stamp('explosive',true)}<span>Explosive rounds let bullets use blast parts. Gas replaces a blast with a cloud. Fire ignites the cloud.</span></p>
    <p>${icon('scrap')}<span>Each clear before the last earns 40 Scrap. Selling returns 70%, rounded down. Save up for a heavy weapon.</span></p>
    <p>${actionIcon('fit')}<span>Drag to pan. Pinch or scroll to zoom. Fit restores the whole island.</span></p>
  </div><p class="shortcuts">1–9 and 0 first ten weapons · B foundation · C coordinates · Space launch / pause · Enter confirm · Esc back</p>`+back();
}

function summary(s,score) {
  if (!score) return '';
  const leaks=Object.entries(score.escaped).map(([id,n])=>foe(id).name+' ×'+n);
  const effects=Object.entries(score.stats).filter(([id])=>part(id)).map(([id,n])=>part(id).name+' ×'+n);
  if(score.stats.ignite) effects.unshift('Gas ignitions ×'+score.stats.ignite);
  const gear=Object.entries(score.gearStats).filter(([id])=>equipment(id)).map(([id,n])=>equipment(id).name+' ×'+n);
  return `<p>Wave ${score.wave} · ${score.kills} defeated · ${score.lost} HP lost${s.complete?'':' · +40 Scrap'}
    ${leaks.length?'<br>Got through · '+leaks.join(', '):''}</p>`+
    (score.base?`<div class="comparison">This wave · With parts <strong>${s.hp} HP</strong> · Without parts <strong>${score.base.hp} HP</strong></div>`:'')+
    (effects.length+gear.length?`<details><summary>Combat details</summary>
      ${effects.length?'<p>Your parts · '+effects.join(' · ')+'</p>':''}
      ${gear.length?'<p>Enemy gear · '+gear.join(' · ')+'</p>':''}</details>`:'');
}

function draft(s,score) {
  const blueprint=s.draft==='weapon';
  return title(blueprint?'Unlock a weapon':'Choose a part',icon('forge'))+summary(s,score)+intel(s)+
    (blueprint?'<p>Add one weapon to your shop. You still pay Scrap when you build it.</p>':
      '<p>Save one design. Tap any compatible tower to fit it for free.</p>')+
    list(s.cards.map((id,index)=>{
      const item=blueprint?family(id):part(id);
      const n=blueprint?0:s.towers.filter(t=>validKit(t.family,[...t.parts,id])).length;
      const detail=blueprint?item.cost+' Scrap · '+item.weakness:
        tagName[item.requires]+' · '+(n?'Fits '+n+' now':'Save for later');
      return `<button class="upgrade" data-act="choose" data-id="${index}">
        <b>${stamp(id,true)}${item.name}</b><small>${item.description}<em>${detail}</em></small></button>`;
    }))+
    (blueprint?'':'<button class="secondary" data-act="choose" data-id="-1">Skip part</button>')+
    line('rewind','Rewind wave',actionIcon('previous'));
}

export const contents=dialogScreens({menu,manual,draft,summary,part,tagName,coord,waveCount});
