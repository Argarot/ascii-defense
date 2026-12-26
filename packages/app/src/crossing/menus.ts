import { gunStats, type Frame, type Relic } from '@ascii-defense/engine';
import { button, desc, relicNames, relics } from './hud';
import { lettering, icon } from './icons';

export type Screen = 'menu' | 'manual' | 'forge' | 'new' | 'end' | 'error';
const back = () => button('back', 'Back', '&lt; Back', 'secondary');
const retry = () => button('retry', 'Retry same island', 'Retry same island', 'secondary');
const shuffle = () => button('shuffle', 'Start a new island', 'New island', 'secondary');
const forge = () => button('forge', 'Forge', icon('forge', true) + 'Forge', 'secondary');
function panel(title: string, content: string) {
  return `<h1 id="headline">${lettering(title)}</h1>${content}`;
}

export function screen(mode: Screen, frame: Frame | undefined, seed: string) {
  if (mode === 'error' || !frame) return panel('Island unavailable', '<p id="error"></p>' + shuffle());
  const run = `<div class="kicker">Island ${seed}<span>Wave ${frame.wave} / ${frame.waves}</span></div>`;
  if (mode === 'new')
    return (
      run +
      panel(
        'Leave this island',
        '<p>Starting a new island will end this battle.</p>' +
          button('resume', 'Stay here', 'Stay here', 'primary') +
          shuffle(),
      )
    );
  if (mode === 'end')
    return (
      run +
      panel(
        frame.phase === 'won' ? 'Core defended' : 'Core breached',
        `<p>${frame.kills} defeated \u00b7 ${frame.hp} Core HP</p>` + retry() + shuffle() + forge(),
      )
    );
  if (mode === 'manual')
    return (
      run +
      panel(
        'Field manual',
        `
    <div class="manual">
      <p>${icon('flag')}<span>Defend the blue Core for ${frame.waves} waves. Follow the roads from both orange flags.</span></p>
      <p>${icon('gun', true)}<span>Build on green ground. A foundation opens rough earth. Select a Gunner to specialise or sell it.</span></p>
      <p>${icon('range', true)}<span>Place a relic beside your Gunners. Diagonals count. Move relics freely, even in combat.</span></p>
      <p>${icon('foe')}<span>Waves follow automatically. Pause stops building. Drag to pan and pinch or scroll to zoom.</span></p>
    </div>
    <p class="shortcuts">Space launch / pause \u00b7 F fit \u00b7 Esc back<br>1 / 2 build \u00b7 Q / W / E relics</p>` +
          back(),
      )
    );
  if (mode === 'forge')
    return panel(
      'Relic Forge',
      `
    <p>Test relics beside a Gunner. Tap to link or unlink. Preview only. Your island stays unchanged.</p>
    <div class="recipes">${relics
      .map(
        (r) =>
          `<button data-blueprint="${r}" aria-pressed="false" class="${r}">${icon(r)}<b>${relicNames[r]}</b><small>${desc(r)}</small></button>`,
      )
      .join('')}</div>
    <div id="blueprint" aria-live="polite"></div>` + back(),
    );
  const planning = frame.phase === 'planning';
  return (
    run +
    panel(
      planning ? 'The Crossing' : 'Paused',
      button('resume', 'Return to game', planning ? 'Back to island' : 'Resume', 'primary') +
        '<div class="activities">' +
        button('manual', 'Field manual', icon('flag', true) + 'Field manual', 'secondary') +
        forge() +
        '</div>' +
        retry() +
        shuffle(),
    )
  );
}

// A scratch layout on a 3x3 grid. Only the three existing relics are
// available. Read the actual combat rules without sending a battle command.
export function preview(linked: ReadonlySet<Relic>) {
  const positions = { haste: -1, power: -1, range: -1 };
  const base = gunStats(4, 3, positions);
  relics.forEach((r, i) => {
    if (linked.has(r)) positions[r] = i;
  });
  const gun = gunStats(4, 3, positions);
  const stat = (label: string, before: number, after: number) =>
    `<div class="stat"><span>${label}</span><span>${before} -&gt; <b class="${before === after ? '' : 'boost'}">${after}</b></span></div>`;
  return `<div class="wiring" aria-hidden="true">${relics
    .map(
      (r) =>
        `<span class="${linked.has(r) ? 'lit' : ''}">${r === 'haste' ? '\\' : r === 'range' ? '/' : '|'}</span>`,
    )
    .join('')}</div>
    <div class="bench">
      <div>${icon('gun')}<b>Gunner</b><small>${linked.size} linked</small></div>
      <div>${stat('Damage', base.damage, gun.damage)}${stat('Shots / s', base.rate, gun.rate)}${stat('Range', base.range, gun.range)}</div>
    </div>`;
}
