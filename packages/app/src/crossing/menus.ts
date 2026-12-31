import { TOWERS, type Frame } from '@ascii-defense/engine';
import { button, nameOf, toolKeys } from './hud';
import { actionIcon, lettering, icon } from './icons';

export type Screen = 'menu' | 'manual' | 'new' | 'end' | 'error';
const back = () => button('back', 'Back', actionIcon('previous') + 'Back', 'secondary');
const retry = () => button('retry', 'Retry same island', actionIcon('retry') + 'Retry same island', 'secondary');
const shuffle = () => button('shuffle', 'Start a new island', actionIcon('shuffle') + 'New island', 'secondary');
function panel(title: string, emblem: string, content: string) {
  return `<h1 id="headline">${emblem}${lettering(title)}</h1>${content}`;
}

export function screen(mode: Screen, frame: Frame | undefined, seed: string) {
  if (mode === 'error' || !frame) return panel('Island unavailable', icon('foe'), '<p id="error"></p>' + shuffle());
  const run = `<div class="kicker">Island ${seed}<span>Wave ${frame.wave} / ${frame.waves}</span></div>`;
  if (mode === 'new')
    return (
      run +
      panel(
        'Leave this island',
        icon('flag'),
        '<p>Starting a new island will end this battle.</p>' +
          button('resume', 'Stay here', icon('keep', true) + 'Stay here', 'primary') +
          shuffle(),
      )
    );
  if (mode === 'end')
    return (
      run +
      panel(
        frame.phase === 'won' ? 'Core defended' : 'Core breached',
        frame.phase === 'won' ? icon('keep') : icon('foe'),
        `<p>${frame.kills} defeated \u00b7 ${frame.hp} Core HP</p>` + retry() + shuffle(),
      )
    );
  if (mode === 'manual')
    return (
      run +
      panel(
        'Field manual',
        actionIcon('manual'),
        `
    <div class="manual">
      <p>${icon('flag')}<span>Defend the blue Core for ${frame.waves} waves. Tap a road to see groups and arrival times from wave start.</span></p>
      <p>${icon('gun', true)}<span>Choose a tool and site in either order. Tap Confirm or press Enter to build. Invalid ground clears the target.</span></p>
      <p>${icon('base', true)}<span>Build on green. Foundations open rough ground. Tap a tower to sell or pick one permanent upgrade if offered.</span></p>
      <p>${icon('mortar', true)}<span>Aim Mortar, Laser or Pressure Pump before confirming. Rotate freely.</span></p>
      <p>${icon('cannon', true)}<span><b>8 Cannon.</b> ${TOWERS.cannon.description}</span></p>
      <p>${icon('pump', true)}<span><b>9 Pressure Pump.</b> ${TOWERS.pump.description}</span></p>
      <p>${icon('foe')}<span>Waves follow automatically. Pause stops building. Drag to pan and pinch or scroll to zoom.</span></p>
    </div>
    <p class="shortcuts">Space launch / pause \u00b7 F fit \u00b7 R rotate \u00b7 Esc back<br>${Object.entries(toolKeys).map(([key, tool]) => key + ' ' + nameOf(tool)).join(' / ')}</p>` +
          back(),
      )
    );
  const planning = frame.phase === 'planning';
  return (
    run +
    panel(
      planning ? 'ASCII Defence' : 'Paused',
      planning ? icon('keep') : actionIcon('pause'),
      button('resume', 'Return to game', planning ? icon('flag') + 'Back to island' : actionIcon('resume') + 'Resume', 'primary') +
        button('manual', 'Field manual', actionIcon('manual') + 'Field manual', 'secondary') +
        retry() +
        shuffle(),
    )
  );
}
