import { mountIsland } from '../../workshop/ui/controller.mjs';
import './style.css';
import { families, family, part, tagName } from '../catalog.mjs';
import { createBattle, step, finish } from '../simulation.mjs';
import { start, act, replay, decode, encode, atEditLimit } from '../replay.mjs';
import { FieldView } from './view.mjs';
import { overview, briefing, waveOf } from './scout.mjs';
import { hint, inspector, launchLabel } from './panels.mjs';
import { contents } from './dialogs.mjs';

export function mount(root) {
  return mountIsland(root,{
    families, family, View:FieldView, mapFor:s=>s.map, createBattle, step, finish,
    start, act, replay, decode, encode, atEditLimit, overview, briefing, waveOf, hint, inspector,
    launchLabel, contents, foundation:true, emptySite:'Choose open ground beside the road.',
    invalidLink:/^#field/,
    initial(win,freshIsland) {
      const key=new win.URL(win.location.href).searchParams.get('field');
      return /^[1-9][0-9]{0,5}$/.test(key)?start({seed:Number(key)}):freshIsland();
    },
    afterChoice(old,next,score,load,notice) {
      load(next);
      if(next.known.length===old.known.length) return;
      const p=part(next.known.at(-1));
      notice(p.name+' saved. Tap a tower to fit it. Needs '+tagName[p.requires].toLowerCase()+'.');
    },
  });
}
