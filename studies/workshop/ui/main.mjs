import { mountIsland } from './controller.mjs';
import './style.css';
import { families, family, builds } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { demos } from '../demos.mjs';
import { createBattle, step, finish } from '../simulation.mjs';
import { start, act, replay, decode, encode, atEditLimit } from '../replay.mjs';
import { WorkshopView } from './crossing-view.mjs';
import { overview, briefing, waveOf } from './scout.mjs';
import { hint, inspector, changedParts, launchLabel } from './panels.mjs';
import { contents } from './dialogs.mjs';

export function mount(root) {
  let savedRun;
  return mountIsland(root,{
    families, family, View:WorkshopView, mapFor:s=>island(s.seed), createBattle, step, finish,
    start, act, replay, decode, encode, atEditLimit, overview, briefing, waveOf, hint, inspector,
    launchLabel, contents, emptySite:'Choose a numbered site beside the road.',
    invalidLink:/^#(?:forge|try\/|build\/)/,
    initial(win,freshIsland) { savedRun=undefined; return freshIsland(); },
    afterChoice(old,next,score,load,notice) {
      const {tower,host,label}=changedParts(old,next,score);
      load(next,undefined,tower?.site??-1);
      if (tower) notice(tower.parts.length===3 ? 'Remove one part before fitting another.'
        : 'Fit '+label+' on the selected '+family(tower.family).name+'.');
      else if (host) notice(label+' saved. Build a '+family(host).name+' to use it.');
      else if (next.project.length) notice('Your pair will be ready after this wave.');
    },
    extraCommand(key,id,s,load) {
      switch(key) {
        case 'pick-mode': return load(start({...s.config,build:'',mode:id}));
        case 'try': {
          const example=decode('#try/'+id);
          if (example) load(example);
          return;
        }
        case 'build': {
          if (!s.config.build) savedRun=s;
          const preset=builds.find(b=>b.id===id);
          return load(start({...s.config,build:id,starter:preset.family}));
        }
        case 'demo': return load(start({...s.config,...demos[s.config.build]}));
        case 'run': return load(savedRun??start({...s.config,build:''}));
      }
    },
  });
}
