import { button } from '../../../packages/app/src/crossing/hud.ts';
import { actionIcon, icon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import '../../workshop/ui/dialogs.css';

export const line = (action, label, image = '', cls = 'secondary') => button(action, label, image + label, cls);
export const back = () => line('back', 'Back', actionIcon('previous'));
export const retry = () => line('retry', 'Retry same island', actionIcon('retry'));
export const shuffle = () => line('shuffle', 'New island', actionIcon('shuffle'));
export const title = (label, image) => `<h1 id="headline">${image}${lettering(label)}</h1>`;
export const pair = (...items) => `<div class="forge-row">${items.join('')}</div>`;
export const list = items => `<div class="forge-list">${items.join('')}</div>`;
// The two open-terrain trials share all replay, tile and result controls.
export function dialogScreens({menu, manual, draft, summary, part, tagName, coord, waveCount}) {
  return function contents(mode, s, score, running) {
    const wave = s.complete ? s.wave - 1 : s.wave;
    const run = `<div class="kicker">Island C${String(s.seed).padStart(6, '0')}<span>Wave ${wave} / ${waveCount}</span></div>`;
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
      case 'manual': return run + manual(s);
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
  };
}
