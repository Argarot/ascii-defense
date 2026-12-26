import {
  GUN_COST,
  BRANCH_COST,
  RELIC_BONUS,
  TICK_HZ,
  gunStats,
  type Island,
  type Frame,
  type Relic,
  type Gun,
  type Terrain,
} from '@ascii-defense/engine';
import { icon, lettering } from './icons';

export const relicNames = { haste: 'Overclock', power: 'Ember', range: 'Prism' };
const effects = { haste: 'fire rate', power: 'damage', range: 'range' };
export const relics = Object.keys(relicNames) as Relic[];
export const tools = ['gun', 'base', ...relics] as const;
export type Tool = (typeof tools)[number];
export const names = { gun: 'Gunner', base: 'Foundation', ...relicNames };
const landNames: Record<Terrain, string> = {
  ready: 'Buildable ground',
  rough: 'Rough ground',
  road: 'Road',
  bridge: 'Bridge',
  water: 'Water',
  forest: 'Forest',
  mountain: 'Mountain',
  core: 'Core',
  void: 'Ocean',
};
const toolKeys = ['1', '2', 'Q', 'W', 'E'];
const numeral = (n: number) => String(n).padStart(2, '0');
export const $ = (id: string) => document.getElementById(id)!;
export const slotAt = (frame: Frame, cell: number) =>
  cell < 0 ? undefined : relics.find((r) => frame.relics[r] === cell);
export const gunAt = (frame: Frame, cell: number) => frame.guns.find((g) => g.cell === cell);
export const money = (n: number) => `<span class="price">${icon('scrap', true)}${n}</span>`;
export const button = (action: string, label: string, text: string, cls = '') =>
  `<button data-act="${action}" aria-label="${label}" title="${label}" class="${cls}">${text}</button>`;
const back = () => button('cancel', 'Back to build menu (Esc)', '[x]', 'close-btn');
const cap = (s: string, note = '') => `<h2>${lettering(s)}${note}</h2>`;
export const desc = (r: Relic) => '+' + Math.round(RELIC_BONUS[r] * 100) + '% ' + effects[r];
const tip = (r: Relic) => desc(r) + ' for adjacent Gunners';
export function shell() {
  return `
  <header>
    <div class="brand">${icon('keep')}${lettering('ASCII Defence', true)}</div>
    <div class="counters">
      <div class="counter" aria-label="Core health">${icon('heart')}
        <div><label>Core</label><strong id="hp"></strong><div id="meter" aria-hidden="true"></div></div></div>
      <div class="counter">${icon('scrap')}<div><label>Scrap</label><strong id="cash"></strong></div></div>
      <div class="counter">${icon('wave')}<div><label>Wave</label><strong id="wave"></strong></div></div>
    </div>
    <nav>
      <div class="speed">${button('pause', 'Pause (Space)', '<span aria-hidden="true">||</span>')}${button('one', 'Normal speed', '1x')}${button('two', 'Double speed', '2x')}</div>
      ${button('menu', 'Game menu', 'Menu', 'square')}
    </nav>
  </header>
  <section id="field">
    <canvas id="board" aria-label="Island. Drag to pan. Scroll to zoom. Click a cell to inspect or place."></canvas>
    <div class="map-label"><span class="seed">${icon('flag')}<span id="island">SURVEYING</span></span>
      ${button('new', 'New island', 'Shuffle', 'map-action')}
    </div>
    <div id="tip" role="status"></div>
    <div class="view-buttons">
      ${button('minus', 'Zoom out', '-')}${button('plus', 'Zoom in', '+')}${button('fit', 'Fit island (F)', 'Fit')}
    </div>
    <div id="message" role="alert" hidden></div>
  </section>
  <aside>
    <div id="tools"></div>
    <div id="encounter">
      <div id="forecast"></div>
      <button id="launch" data-act="launch"></button>
    </div>
  </aside>
  <dialog id="dialog" aria-labelledby="headline"></dialog>`;
}

export function inspector(frame: Frame, island: Island, selected: number, tool: Tool | null) {
  const gun = gunAt(frame, selected);
  const relic = slotAt(frame, selected);
  const price = (id: Tool) => (id === 'gun' ? GUN_COST : id === 'base' ? frame.foundationCost : 0);
  function tile(id: Tool) {
    const cost = price(id);
    const effect = id === 'gun' ? 'Single target' : id === 'base' ? 'Open rough land' : desc(id);
    const active = tool === id;
    const deployed = id !== 'base' && id !== 'gun' && frame.relics[id] !== -1;
    const help =
      id === 'gun'
        ? 'Place a Gunner on green ground'
        : id === 'base'
          ? 'Make a rough cell buildable'
          : tip(id);
    const key = toolKeys[tools.indexOf(id)];
    return `<button class="tile ${id} ${active ? 'chosen' : ''} ${frame.scrap < cost ? 'poor' : ''}" data-act="${id}" aria-label="${names[id]}" title="${help} (${key})" aria-pressed="${active}">
      <span class="badge">${icon(id)}</span>
      <span class="tile-text"><b>${names[id]}</b><small>${effect}</small></span>
      ${cost ? money(cost) : deployed ? '<em>Move</em>' : '<kbd>' + key + '</kbd>'}</button>`;
  }
  function section(title: string, body: string) {
    return `<section class="detail"><div class="backline">${cap(title)}${back()}</div>${body}</section>`;
  }
  if (gun) return section('Gunner', gunInfo(gun, frame.scrap));
  if (relic) {
    const linked = frame.guns.filter((g) => g.relics.includes(relic)).length;
    return section(
      'Relic',
      `<div class="featured">${icon(relic)}<strong>${names[relic]}</strong></div>
      <p>${tip(relic)}. Covers all eight neighbouring cells, including diagonals.</p>
      <div class="stat"><span>Linked Gunners</span><b>${linked}</b></div>
      ${button('move', 'Move relic', 'Move relic', 'primary')}
      ${button('return', 'Pick up relic', 'Pick up', 'secondary')}`,
    );
  }
  const isRough = island.cells[selected] === 'rough' && !frame.foundations.includes(selected);
  const picked = selected >= 0 && (island.cells[selected] === 'ready' || island.cells[selected] === 'rough');
  const title = picked ? cap('Build', coordinate(island, selected)) : cap('Build');
  return `<section>${title}${tile('gun')}${tile('base')}</section>
    <section>${cap('Relics')}${relics.map(tile).join('')}</section>
    <div class="guidance">${
      tool
        ? button('cancel', 'Cancel placement', 'Cancel  [Esc]', 'text-button')
        : isRough
          ? 'Place a foundation here to open a build site.'
          : 'Relics boost all eight neighbours. Move them freely.'
    }</div>`;
}

function gunInfo(gun: Gun, scrap: number) {
  const fork = gun.branch === 'pierce' ? 'Pierce' : gun.branch === 'shatter' ? 'Shatter' : 'Gunner';
  const special = gun.branch ? '<small>Specialised Gunner</small>' : '<small>Standard</small>';
  const fact = (key: string, value: string | number) =>
    `<div class="stat"><span>${key}</span><b>${value}</b></div>`;
  const upgrade = (
    id: string,
    name: string,
    what: string,
  ) => `<button class="upgrade ${scrap < BRANCH_COST ? 'poor' : ''}" data-act="${id}">
    <b>${name}</b>${money(BRANCH_COST)}<small>${what}</small></button>`;
  const benefits = gun.relics
    .map((r) => `<span title="${tip(r)}">${icon(r, true)} ${desc(r)}</span>`)
    .join('');
  const pierce = 'Hits up to two more foes at half damage.';
  const shatter = 'Triple damage to shields.';
  return `<div class="featured">${icon('gun')}<div><strong>${fork}</strong>${special}</div></div>
    <div class="stats">${fact('Damage', gun.damage)}${fact('Rate', gun.rate + ' / s')}${fact('Range', gun.range)}${fact('Kills', gun.kills)}</div>
    <div class="benefits">${benefits || 'No linked relics'}</div>
    ${
      gun.branch
        ? '<p>' + (gun.branch === 'pierce' ? pierce : shatter) + '</p>'
        : cap('Specialise once') +
          upgrade('pierce', 'Pierce', pierce) +
          upgrade('shatter', 'Shatter', shatter)
    }
    ${button('sell', 'Sell Gunner', 'Sell Gunner ' + money(gun.refund), 'secondary')}`;
}

function coordinate(island: Island, cell: number) {
  return String.fromCharCode(65 + (cell % island.width)) + (1 + Math.floor(cell / island.width));
}

export function hint(frame: Frame, island: Island, hover: number, selected: number, tool: Tool | null) {
  const cell = hover >= 0 ? hover : selected;
  const r = slotAt(frame, cell);
  const gun = gunAt(frame, cell);
  const base = frame.foundations.includes(cell);
  const terrain = island.cells[cell];
  const ready = base || terrain === 'ready';
  const coords = cell < 0 ? '' : coordinate(island, cell) + ' \u00b7 ';
  if (tool) {
    const verb = 'Place ' + names[tool];
    if (cell < 0)
      return (
        verb +
        ' \u00b7 ' +
        (tool === 'base'
          ? 'Select rough ground'
          : tool === 'gun'
            ? 'Select green ground'
            : 'Select ground next to a Gunner')
      );
    if (gun || r) return coords + 'Occupied';
    if (tool === 'base') return coords + (!base && terrain === 'rough' ? verb : 'Requires rough ground');
    if (!ready)
      return (
        coords + (terrain === 'rough' ? 'Needs a foundation' : landNames[terrain] + ' \u00b7 No building')
      );
    if (tool === 'gun')
      return coords + verb + ' \u00b7 ' + gunStats(cell, island.width, frame.relics).range + ' range';
    return coords + verb + ' \u00b7 ' + desc(tool);
  }
  if (gun) return coords + 'Gunner \u00b7 ' + gun.damage + ' damage \u00b7 ' + gun.kills + ' kills';
  if (r) return coords + relicNames[r] + ' \u00b7 ' + desc(r);
  if (cell < 0)
    return frame.phase === 'planning'
      ? 'Choose a Gunner or tap green ground to build.'
      : 'Drag to pan \u00b7 Pinch or scroll to zoom';
  const active = island.routes.findIndex((path) => path[0] === cell);
  return (
    coords +
    (active >= 0
      ? 'Enemy entry ' + (active ? 'B' : 'A')
      : base
        ? 'Foundation \u00b7 Ready to build'
        : landNames[terrain])
  );
}

export function refresh(frame: Frame) {
  const pair = (a: number, b: number) => a + '<span> / ' + b + '</span>';
  $('hp').innerHTML = pair(frame.hp, frame.maxHp);
  const hp = Math.ceil((10 * frame.hp) / frame.maxHp);
  $('meter').textContent = '|'.repeat(hp) + '.'.repeat(10 - hp);
  $('cash').textContent = String(frame.scrap);
  $('wave').innerHTML = pair(frame.wave, frame.waves);
  const setup = frame.phase === 'planning';
  const action = $('launch') as HTMLButtonElement;
  const forecast = $('forecast');
  const time = Math.ceil(frame.nextIn / TICK_HZ);
  const next = frame.wave + 1;
  const left = next > frame.waves ? 'Final wave' : 'Wave ' + numeral(next);
  forecast.innerHTML = `<div class="forecast-label">${lettering(setup ? 'Incoming' : next > frame.waves ? 'Holding' : 'Next up')}<strong>${left}</strong></div>
    <div class="foes">${icon('foe')}${frame.upcoming || frame.remaining + ' remaining'}</div>`;
  action.classList.toggle('progress', !setup);
  action.innerHTML = setup
    ? '&gt;&gt; Launch wave'
    : next > frame.waves
      ? 'Defend the Core'
      : frame.remaining + ' left \u00b7 Next in ' + time + 's';
  action.disabled = !setup;
}
