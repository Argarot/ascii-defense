import {
  CANNON_MULTIPLIER,
  towerStats,
  TOWERS,
  type TowerKind,
  type Frame,
  type Relic,
} from '@ascii-defense/engine';
import { button, desc, relicNames, relics } from './hud';
import { actionIcon, lettering, icon } from './icons';

export type Screen = 'menu' | 'manual' | 'forge' | 'new' | 'end' | 'error';
const back = () => button('back', 'Back', actionIcon('previous') + 'Back', 'secondary');
const retry = () => button('retry', 'Retry same island', actionIcon('retry') + 'Retry same island', 'secondary');
const shuffle = () => button('shuffle', 'Start a new island', actionIcon('shuffle') + 'New island', 'secondary');
const forge = () => button('forge', 'Forge', icon('forge', true) + 'Forge', 'secondary');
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
        `<p>${frame.kills} defeated \u00b7 ${frame.hp} Core HP</p>` + retry() + shuffle() + forge(),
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
      <p>${icon('gun', true)}<span>Choose a tool and site in either order. Tap Confirm or press Enter to build, place or move a relic. Invalid ground clears the target.</span></p>
      <p>${icon('base', true)}<span>Build on green. Foundations open rough ground. Tap a tower to sell or pick one permanent upgrade if offered.</span></p>
      <p>${icon('mortar', true)}<span>Aim Mortar, Laser or Pressure Pump before confirming. Rotate freely. Missile cannot lock inside the orange ring.</span></p>
      <p>${icon('cannon', true)}<span><b>8 Cannon.</b> ${TOWERS.cannon.description}</span></p>
      <p>${icon('pump', true)}<span><b>9 Pressure Pump.</b> ${TOWERS.pump.description}</span></p>
      <p>${icon('range', true)}<span>Place a relic beside your towers. Diagonals count. Move freely in combat. Prism expands the Mortar blast.</span></p>
      <p>${icon('foe')}<span>Waves follow automatically. Pause stops building. Drag to pan and pinch or scroll to zoom.</span></p>
    </div>
    <p class="shortcuts">Space launch / pause \u00b7 F fit \u00b7 R rotate \u00b7 Esc back<br>1 Gunner / 2 Foundation / 3-9 towers \u00b7 Q / W / E relics</p>` +
          back(),
      )
    );
  if (mode === 'forge')
    return panel(
      'Relic Forge',
      icon('forge'),
      `
    <p>Tap relics to compare their effects on each tower. Your island stays unchanged.</p>
    <div class="recipes">${relics
      .map(
        (r) =>
          `<button data-blueprint="${r}" aria-pressed="false" class="${r}">${icon(r)}<b>${relicNames[r]}</b><small>${desc(r)}</small></button>`,
      )
      .join('')}</div>
    <div id="blueprint" aria-live="polite"></div>
    <div class="activities">${button('previous', 'Previous tower', actionIcon('previous') + 'Previous', 'secondary')}${button('forward', 'Next tower', 'Next' + actionIcon('next'), 'secondary')}</div>` +
        back(),
    );
  const planning = frame.phase === 'planning';
  return (
    run +
    panel(
      planning ? 'ASCII Defence' : 'Paused',
      planning ? icon('keep') : actionIcon('pause'),
      button('resume', 'Return to game', planning ? icon('flag') + 'Back to island' : actionIcon('resume') + 'Resume', 'primary') +
        '<div class="activities">' +
        button('manual', 'Field manual', actionIcon('manual') + 'Field manual', 'secondary') +
        forge() +
        '</div>' +
        retry() +
        shuffle(),
    )
  );
}

// A scratch layout on a 3x3 grid. Only the three existing relics are
// available. Read the actual combat rules without sending a battle command.
export function preview(linked: ReadonlySet<Relic>, kind: TowerKind = 'gun') {
  const positions = { haste: -1, power: -1, range: -1 };
  const base = towerStats(kind, 4, 3, positions);
  relics.forEach((r, i) => {
    if (linked.has(r)) positions[r] = i;
  });
  const gun = towerStats(kind, 4, 3, positions);
  const stat = (label: string, before: number, after: number) =>
    `<div class="stat"><span>${label}</span><span>${before} -&gt; <b class="${before === after ? '' : 'boost'}">${after}</b></span></div>`;
  const charged = kind === 'cannon'
    ? stat('Charged hit', base.damage * CANNON_MULTIPLIER, gun.damage * CANNON_MULTIPLIER)
    : '';
  return `<div class="wiring" aria-hidden="true">${relics
    .map(
      (r) =>
        `<span class="${linked.has(r) ? 'lit' : ''}">${r === 'haste' ? '\\' : r === 'range' ? '/' : '|'}</span>`,
    )
    .join('')}</div>
    <div class="bench">
      <div>${icon(kind)}<b>${TOWERS[kind].name}</b><small>${linked.size} linked</small></div>
      <div>${stat('Damage', base.damage, gun.damage)}${charged}${stat('Shots / s', base.rate, gun.rate)}${kind === 'mortar' ? stat('Blast radius', base.radius!, gun.radius!) : stat('Max range', base.range, gun.range)}</div>
    </div><p class="tower-note">${TOWERS[kind].description}</p>`;
}
