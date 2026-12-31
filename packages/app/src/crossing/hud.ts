import {
  TOWERS,
  type TowerKind,
  type Facing,
  BRANCH_COST,
  CANNON_MULTIPLIER,
  PLAYABLE_TOWERS,
  TICK_HZ,
  towerStats,
  type Island,
  type Frame,
  type Gun,
  type Terrain,
} from '@ascii-defense/engine';
import { compass, directional, roadCount } from './aim';
import { overview } from './forecast';
import { actionIcon, icon, lettering } from './icons';

export const weapons = PLAYABLE_TOWERS;
export const isTower = (key: string): key is TowerKind => weapons.includes(key as TowerKind);
export type Tool = TowerKind | 'base';
// Keep existing shortcuts stable. A retired key should never arm a different purchase.
export const toolKeys = {
  '1': 'gun',
  '2': 'base',
  '4': 'mortar',
  '5': 'tesla',
  '7': 'laser',
  '8': 'cannon',
  '9': 'pump',
} as const satisfies Record<string, Tool>;
export const tools: Tool[] = Object.values(toolKeys);
export const nameOf = (id: Tool) => (id === 'base' ? 'Foundation' : TOWERS[id].name);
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

export const $ = (id: string) => document.getElementById(id)!;
export const gunAt = (frame: Frame, cell: number) => frame.guns.find((g) => g.cell === cell);
export const toolCost = (id: Tool, frame: Frame) =>
  id === 'base' ? frame.foundationCost : TOWERS[id].cost;
// Sell shows a refund, so it has no affordability state.
const money = (n: number, scrap?: number) => {
  const amount = icon('scrap', true) + n;
  if (scrap === undefined) return `<span class="price">${amount}</span>`;
  return `<span class="price${scrap < n ? ' poor' : ''}" data-cost="${n}">${amount}</span>`;
};
export const button = (action: string, label: string, text: string, cls = '') =>
  `<button data-act="${action}" aria-label="${label}" title="${label}" class="${cls}">${text}</button>`;
const back = () => button('cancel', 'Back to build menu (Esc)', actionIcon('close'), 'close-btn');
const cap = (s: string, note = '') => `<h2>${lettering(s)}${note}</h2>`;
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
      <div class="speed">${button('pause', 'Pause (Space)', actionIcon('pause'))}${button('one', 'Normal speed', '1x')}${button('two', 'Double speed', '2x')}</div>
      ${button('menu', 'Game menu', actionIcon('menu') + 'Menu', 'square')}
    </nav>
  </header>
  <section id="field">
    <canvas id="board" aria-label="Island. Drag to pan. Scroll to zoom. Select a cell to inspect or preview. Confirm or press Enter to place."></canvas>
    <div class="map-dock"><div class="map-label"><span class="seed">${icon('flag')}<span id="island">SURVEYING</span></span>
      ${button('new', 'New island', actionIcon('shuffle') + 'Shuffle', 'map-action')}
    </div>
    <div id="tip" role="status"></div>
    <div class="view-buttons">
      ${button('minus', 'Zoom out', actionIcon('minus'))}${button('plus', 'Zoom in', actionIcon('plus'))}${button('fit', 'Fit island (F)', actionIcon('fit') + 'Fit')}
    </div>
    </div><div id="message" role="alert" hidden></div>
  </section>
  <aside>
    <div id="tools"></div>
    <div id="encounter">
      <button id="forecast" data-act="forecast" title="Inspect the attack schedule" aria-label="View formations and enemy details"></button>
      <button id="launch" data-act="launch"></button>
    </div>
  </aside>
  <dialog id="dialog" aria-labelledby="headline"></dialog>`;
}

export function inspector(
  frame: Frame,
  island: Island,
  selected: number,
  tool: Tool | null,
  facing: Facing = 0,
) {
  const gun = gunAt(frame, selected);
  function tile(id: Tool) {
    const cost = toolCost(id, frame);
    const effect = id === 'base' ? 'Open rough land' : TOWERS[id].summary;
    const active = tool === id;
    const help = id === 'base' ? 'Make a rough cell buildable' : TOWERS[id].description;
    const key = Object.keys(toolKeys)[tools.indexOf(id)].toUpperCase();
    return `<button class="tile ${id} ${active ? 'chosen' : ''}" data-act="${id}" aria-label="${nameOf(id)}" title="${help} (${key})" aria-pressed="${active}">
      <span class="badge">${icon(id)}${icon(id, true)}</span>
      <span class="tile-text"><b>${id === 'pump' ? 'Pump' : nameOf(id)}</b><small>${effect}</small></span>
      ${money(cost, frame.scrap)}</button>`;
  }
  function section(title: string, body: string) {
    return `<section class="detail ${tool && selected >= 0 ? 'aiming' : ''} ${gun?.facing !== undefined ? 'rotatable' : ''}"><div class="backline">${cap(title)}${back()}</div>${body}</section>`;
  }
  if (tool && selected >= 0 && !gun) {
    const site = coordinate(island, selected);
    const cost = toolCost(tool, frame);
    const name = nameOf(tool);
    let details: string;
    if (isTower(tool)) {
      const stats = towerStats(tool);
      const count = roadCount(island, selected, tool, stats, facing);
      const shape =
        tool === 'mortar'
          ? 'Impact 3 cells ahead. Blast radius ' + Number(stats.radius?.toFixed(2)) + '.'
          : tool === 'pump'
            ? 'Pushes light enemies back in a cone up to ' + stats.range + ' cells ahead.'
            : tool === 'laser'
              ? 'Pierces along a fixed line for ' + stats.range + ' cells.'
              : TOWERS[tool].summary + ' · Range ' + reach(stats) + '.';
      details = `<p>${shape} Tap another site to move the preview.</p>
        ${directional(tool) ? compass(facing) : ''}
        <div class="aim-status ${count ? '' : 'warning'}">${count ? count + ' road ' + (count === 1 ? 'centre' : 'centres') + ' covered' : 'No road centre in range'}</div>`;
    } else {
      details = '<p>Make this rough cell buildable. The tower costs extra.</p>';
    }
    return section(
      directional(tool) ? 'Aim' : 'Preview',
      `<div class="featured">${icon(tool)}<strong>${name} / ${site}</strong></div>
      ${details}
      ${button('confirm', 'Confirm build of ' + name + ' at ' + site + ' for ' + cost + ' Scrap', 'Confirm build' + money(cost, frame.scrap), 'primary commit')}
      ${button('cancel', 'Cancel placement', 'Cancel', 'secondary abandon')}`,
    );
  }
  if (gun) return section(TOWERS[gun.kind].name, gunInfo(gun, frame.scrap));
  const isRough = island.cells[selected] === 'rough' && !frame.foundations.includes(selected);
  const picked = selected >= 0 && (island.cells[selected] === 'ready' || island.cells[selected] === 'rough');
  const title = picked ? cap('Build', coordinate(island, selected)) : cap('Build');
  return `<section>${title}<div class="arsenal">${weapons.map(tile).join('')}</div>${tile('base')}</section>
    <div class="guidance">${
      tool
        ? button('cancel', 'Cancel placement', 'Cancel  [Esc]', 'text-button')
        : isRough
          ? 'Place a foundation here to open a build site.'
          : 'Choose a site and a tool in either order. Confirm to build.'
    }</div>`;
}

const nextDamage = (gun: Gun) => gun.damage * (gun.charged ? CANNON_MULTIPLIER : 1);
const nextHit = (gun: Gun) => (gun.charged ? 'Charged ' : 'Normal ') + nextDamage(gun);

// Keep the actual controls under the player's finger while income, kills
// and Cannon charge change independently of their selection.
export function refreshPrices(panel: HTMLElement, scrap: number) {
  panel.querySelectorAll<HTMLElement>('[data-cost]').forEach((label) => {
    label.classList.toggle('poor', scrap < Number(label.dataset.cost));
  });
}
export function refreshGun(gun: Gun) {
  const kills = $('kills');
  if (kills.textContent !== String(gun.kills)) kills.textContent = String(gun.kills);
  if (gun.kind === 'cannon') {
    const hit = $('next-hit');
    const text = nextHit(gun);
    if (hit.textContent !== text) hit.textContent = text;
    hit.classList.toggle('charged', !!gun.charged);
  }
}

function gunInfo(gun: Gun, scrap: number) {
  const def = TOWERS[gun.kind];
  const fork = def.branches.find((b) => b.id === gun.branch);
  const fact = (key: string, value: string | number) =>
    `<div class="stat"><span>${key}</span><b>${value}</b></div>`;
  const upgrade = (
    id: string,
    name: string,
    what: string,
  ) => `<button class="upgrade" data-act="${id}">
    <b>${name}</b>${money(BRANCH_COST, scrap)}<small>${what}</small></button>`;
  const damage = gun.kind === 'cannon'
    ? fact('Next hit', `<span id="next-hit" class="${gun.charged ? 'charged' : ''}">${nextHit(gun)}</span>`)
    : fact('Damage', gun.damage);
  return `<div class="featured">${icon(gun.kind)}<div><strong>${fork?.name ?? def.name}</strong>${fork ? '' : '<small>' + def.summary + '</small>'}</div></div>
    <div class="stats">${damage}${fact('Rate', +gun.rate.toFixed(3) + ' / s')}${fact(gun.kind === 'mortar' ? 'Blast radius' : 'Range', gun.kind === 'mortar' ? Number(gun.radius?.toFixed(2)) : reach(gun))}${fact('Kills', '<span id="kills">' + gun.kills + '</span>')}</div>
    ${gun.facing !== undefined ? compass(gun.facing) : ''}
    ${
      fork || !def.branches.length
        ? '<p>' + (fork ?? def).description + '</p>'
        : cap('Specialise once') + def.branches.map((b) => upgrade(b.id, b.name, b.description)).join('')
    }
    ${button('sell', 'Sell ' + def.name, 'Sell ' + def.name + ' ' + money(gun.refund), 'secondary')}`;
}
function reach(stats: Pick<Gun, 'minRange' | 'range'>) {
  return (stats.minRange ? stats.minRange + '-' : '') + stats.range;
}

function coordinate(island: Island, cell: number) {
  return String.fromCharCode(65 + (cell % island.width)) + (1 + Math.floor(cell / island.width));
}

export function hint(frame: Frame, island: Island, hover: number, selected: number, tool: Tool | null) {
  if (tool && selected >= 0) {
    const target = nameOf(tool) + ' / ' + coordinate(island, selected);
    return target + (directional(tool) ? ' · R to rotate · Enter to confirm' : ' · Confirm or press Enter');
  }
  const cell = hover >= 0 ? hover : selected;
  const gun = gunAt(frame, cell);
  const base = frame.foundations.includes(cell);
  const terrain = island.cells[cell];
  const ready = base || terrain === 'ready';
  const coords = cell < 0 ? '' : coordinate(island, cell) + ' \u00b7 ';
  if (tool) {
    const verb = 'Place ' + nameOf(tool);
    if (cell < 0)
      return (
        verb +
        ' \u00b7 ' +
        (tool === 'base'
          ? 'Select rough ground'
          : TOWERS[tool].summary + ' / range ' + reach(TOWERS[tool]))
      );
    if (gun) return coords + 'Occupied';
    if (tool === 'base') return coords + (!base && terrain === 'rough' ? verb : 'Requires rough ground');
    if (!ready)
      return (
        coords + (terrain === 'rough' ? 'Needs a foundation' : landNames[terrain] + ' \u00b7 No building')
      );
    return coords + verb + ' \u00b7 ' + reach(towerStats(tool)) + ' range';
  }
  if (gun)
    return (
      coords + TOWERS[gun.kind].name + ' \u00b7 ' + nextDamage(gun) + ' damage \u00b7 ' + gun.kills + ' kills'
    );
  if (cell < 0)
    return frame.phase === 'planning'
      ? 'Tap green to preview or a road to scout.'
      : 'Drag to pan \u00b7 Pinch or scroll to zoom';
  if (terrain === 'bridge' || (terrain === 'road' && !island.entries.includes(cell)))
    return coords + 'Tap road for incoming enemies';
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
  const cash = $('cash');
  if (cash.textContent !== String(frame.scrap)) {
    cash.textContent = String(frame.scrap);
    refreshPrices($('tools'), frame.scrap);
  }
  $('wave').innerHTML = pair(frame.wave, frame.waves);
  const setup = frame.phase === 'planning';
  const action = $('launch') as HTMLButtonElement;
  const forecast = $('forecast');
  const time = Math.ceil(frame.nextIn / TICK_HZ);
  const next = frame.wave + 1;
  const upcoming = overview(frame);
  if (forecast.innerHTML !== upcoming) forecast.innerHTML = upcoming;
  action.classList.toggle('progress', !setup);
  action.innerHTML = setup
    ? actionIcon('launch') + 'Launch wave'
    : next > frame.waves
      ? 'Defend the Core'
      : frame.remaining + ' left \u00b7 Next in ' + time + 's';
  action.disabled = !setup;
}
