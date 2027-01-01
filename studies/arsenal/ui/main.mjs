import { mountIsland } from '../../workshop/ui/controller.mjs';
import './style.css';
import { families, family, effective, part, tagName } from '../catalog.mjs';
import { createBattle, step, finish } from '../simulation.mjs';
import { start, act, replay, decode, encode, atEditLimit, waveCount, arsenals, defaultArsenal } from '../replay.mjs';
import { FieldView } from '../../field/ui/view.mjs';
import { renderActors } from './actors.mjs';
import { railLine, drawRailLine } from './rail-preview.mjs';
import { overview, briefing, waveOf } from './scout.mjs';
import { hint, inspector, launchLabel } from './panels.mjs';
import { contents } from './dialogs.mjs';

class ArsenalView extends FieldView {
  constructor(board,map,seed) {
    super(board,map,seed,effective,renderActors);
  }

  scene(b,opts) {
    const layers=super.scene(b,opts);
    if(opts.phase!=='planning' || opts.selected<0 || layers.weapon?.id!=='rail') return layers;
    const tower=b.towers.find(t=>t.site===opts.selected);
    const line=railLine(b.map,opts.selected,layers.weapon.range,!!tower?.parts.includes('ghost'));
    const ground=layers.ground;
    layers.ground=(land,ms)=>{
      ground(land,ms);
      drawRailLine(land.world,line);
    };
    return layers;
  }
}

export function mount(root) {
  return mountIsland(root,{
    families, family, View:ArsenalView, mapFor:s=>s.map, createBattle, step, finish,
    start, act, replay, decode, encode, atEditLimit, overview, briefing, waveOf, hint, inspector,
    launchLabel, contents, foundation:true, emptySite:'Choose open ground beside the road.',
    waveCount, scoutAhead:1, historyTicks:24, invalidLink:/^#arsenal/,
    initial(win,freshIsland) {
      const params=new win.URL(win.location.href).searchParams;
      const key=params.get('field'), mode=params.get('arsenal');
      const arsenal=arsenals.includes(mode)?mode:defaultArsenal;
      return /^[1-9][0-9]{0,5}$/.test(key)?start({seed:Number(key),arsenal}):freshIsland(arsenal);
    },
    afterChoice(old,next,score,load,notice) {
      load(next);
      if(old.draft==='weapon') {
        const unlocked=next.available.find(id=>!old.available.includes(id));
        const f=family(unlocked);
        return notice(f.name+' unlocked. Build for '+f.cost+' Scrap.');
      }
      if(next.known.length===old.known.length) return;
      const p=part(next.known.at(-1));
      notice(p.name+' saved. Tap a tower to fit it. Needs '+tagName[p.requires].toLowerCase()+'.');
    },
    extraCommand(key,id,s,load) {
      if(key==='arsenal' && arsenals.includes(id)) load(start({...s.config,arsenal:id}));
    },
  });
}
