import { button } from '../../../packages/app/src/crossing/hud.ts';
import { icon, actionIcon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { family, part, coord, tagName, validKit, compatible, payload, effective, tags } from '../catalog.mjs';
import { foundationCost, refund } from '../replay.mjs';
import { stamp } from './stamps.mjs';

const price = (n, cash) =>
  `<span class="price${cash < n ? ' poor' : ''}">${icon('scrap', true)}${n}</span>`;
const heading = (title, note = '') => `<h2>${lettering(title)}${note}</h2>`;
const cancel = () => button('cancel', 'Back to build menu (Esc)', actionIcon('close'), 'close-btn');
const back = title => `<div class="backline">${heading(title)}${cancel()}</div>`;
const base = {
  id: 'base', name: 'Foundation', cost: foundationCost, role: 'Open rough ground',
  description: 'Level one rough tile. The foundation stays if you sell the tower.',
};
const weapon = id => id === 'base' ? base : family(id);
const badge = f => `<span class="badge">${f === base ? icon('base') + icon('base', true) : stamp(f.id) + stamp(f.id, true)}</span>`;
const reserve = family('gun').cost;
const spendable = (s, f) => s.scrap - (f === base && !s.towers.length ? reserve : 0);
const rough = (s, site) => s.map.sites[site]?.terrain === 'rough' && !s.foundations.includes(site);
const terrain = (s, site) => rough(s, site) ? 'Rough ground' :
  s.foundations.includes(site) ? 'Foundation' : 'Open ground';
const shortName = { grenade: 'Grenade', flame: 'Flame' };
const range = f => 'Range ' + (f.minRange ? f.minRange + '–' : '') + f.range;
const spec = f => f.damage + ' damage every ' + f.period / 20 + ' s · ' + range(f);
const info = f => f === base ? f.description : `${f.role}. ${f.weakness} ${range(f)}.`;
const railHint = (f, kit = []) => f.id !== 'rail' ? '' :
  '<p>Gold dots show one possible shot. Auto-aim follows ' +
  (kit.includes('smart') ? 'the earliest arrival.' : 'the enemy closest to the Core.') + '</p>';
const draftHint = s => 'Open the Forge to choose a ' + (s.draft === 'weapon' ? 'weapon.' : 'part.');

export function hint(s, map, selected, hover, tool, active, route) {
  if (route) return 'Tap a group to see what stops it.';
  if (s.draft) return draftHint(s);
  if (active) return 'Your towers fire automatically. Defend the blue Core.';
  if (s.complete) return 'View results to rewind or retry.';
  const site = tool && selected >= 0 ? selected : hover < 0 ? selected : hover;
  if (site < 0) return tool ? weapon(tool).role + ' · ' + (tool === 'base' ? 'Pick rough ground.' : 'Pick open ground.')
    : !s.towers.length ? 'Defend the blue Core. Pick a weapon and a tile.' : 'Tap a tower to inspect or a road to scout.';
  const tower = s.towers.find(t => t.site === site);
  return coord(map.sites[site]) + ' · ' + (tower ? family(tower.family).name : terrain(s, site));
}

function towers(s, locked = false) {
  return s.towers.map(t => {
    const can = !locked && s.known.filter(id => validKit(t.family, [...t.parts, id])).length;
    return `<button data-act="inspect" data-id="${t.site}" class="tile field-host">
      ${stamp(t.family, true)}<span>${family(t.family).name} · ${coord(s.map.sites[t.site])}</span>
      <small>${t.parts.length}/3${can ? ' · ' + can + ' fit' : ''}</small></button>`;
  }).join('');
}

function compatibleParts(s, f) {
  const fits = s.known.filter(id => validKit(f.id, [id])).map(id => part(id).name);
  return `<small>${f.tags.map(tag => tagName[tag]).join(' · ')}</small>` +
    (fits.length ? `<small>Fits ${fits.join(', ')}</small>` : '');
}

// Show the armed tool above the shop, even when it was below the fold.
// Selecting any tool or tile is reversible until the separate preview.
function selectedTool(s, f) {
  return `<div class="selected-tool">
    <div>${badge(f)}<strong>${f.name}</strong>${price(f.cost, spendable(s, f))}${cancel()}</div>
    <small>${f === base ? 'Pick rough ground.' : 'Pick open ground. ' + spec(f)}</small>
    ${button('sites', 'Choose tile by coordinates (C)', 'Choose tile [C]', 'secondary')}
    <small>${f.description} ${f.weakness ?? ''}</small>${f === base ? '' : compatibleParts(s, f)}
  </div>`;
}

function buildMenu(s, selected, tool) {
  const picked = selected >= 0;
  function tile(f) {
    const index = s.available.indexOf(f.id);
    const key = f === base ? 'B' : index < 10 ? String((index + 1) % 10) : '';
    const label = info(f);
    return `<button class="tile ${f.id}" data-act="${f.id}" aria-label="${f.name}, ${f.cost} Scrap" aria-pressed="${tool === f.id}"
      aria-description="${label}" title="${label}${key ? ' (' + key + ')' : ''}" ${key ? 'aria-keyshortcuts="' + key + '"' : ''}>
      ${badge(f)}
      <span class="tile-text"><b>${shortName[f.id] ?? f.name}</b><small>${f.role}</small></span>${price(f.cost, spendable(s, f))}</button>`;
  }
  const help = !s.towers.length ? 'Cover the roads to the blue Core. Pick a weapon, tap open ground and confirm.' :
    s.known.length ? 'Tap a tower to fit saved parts for free.' :
      'Tap a road to scout. Launch when ready.';
  const top = tool ? selectedTool(s, weapon(tool)) : picked ?
    `<div class="picked">${coord(s.map.sites[selected])} · ${terrain(s, selected)}${cancel()}</div>` :
    heading('Build', s.map.name) + `<div class="guidance" data-default="${help}">${help}</div>`;
  const needBase = picked && rough(s, selected);
  function group(name, list) {
    return list.length ? `<div class="rack-label">${name}</div>
      <div class="arsenal" role="group" aria-label="${name}">${list.map(tile).join('')}</div>` : '';
  }
  const weapons = s.available.map(family);
  const heavy = weapons.filter(f => f.tier === 'heavy');
  const lastRow = heavy.length === 1 && !needBase ?
    `<div class="heavy-pair">${group('Heavy weapon', heavy)}
      <div class="rack-label terrain-label">Terrain</div>${tile(base)}</div>` :
    group('Heavy weapons', heavy) + (needBase ? '' : tile(base));
  return `<section class="field-build loadout">${top}
    ${needBase ? tile(base) : ''}
    ${group('Starters', weapons.filter(f => f.tier === 'starter'))}
    ${group('Specialists', weapons.filter(f => f.tier === 'specialist'))}
    ${lastRow}
    ${!tool && !picked && s.towers.length ? heading('Defence') + towers(s) : ''}
  </section>`;
}

function preview(s, site, f) {
  const pos = s.map.sites[site], name = coord(pos);
  const needsBase = rough(s, site);
  const blocked = needsBase !== (f === base);
  // Merged roads share cells. Arrival at the Core costs HP before weapons fire.
  const cells = new Set();
  if (f !== base) for (const road of s.map.roads) for (const p of road.slice(0, -1)) {
    const d = Math.hypot(p.x - pos.x, p.y - pos.y);
    if (d >= f.minRange && d <= f.range) cells.add(p.y * s.map.width + p.x);
  }
  const enough = spendable(s, f) >= f.cost;
  let why;
  if (blocked) why = needsBase ? 'Rough ground. Build a foundation first.' : 'Already open. Pick rough ground.';
  else if (f === base && !s.towers.length && !enough) why = `Keep ${reserve} Scrap for your first tower.`;
  else if (f === base) why = 'Opens this tile for a weapon.';
  else if (cells.size) why = cells.size + ' road tile' + (cells.size === 1 ? '' : 's') + ' in range';
  else why = f.id === 'mine' ? 'No road in reach. Mines cannot be planted here.' : 'No road tiles in range. Try another spot.';
  if (!blocked && s.scrap < f.cost) why += ' · Need ' + (f.cost - s.scrap) + ' more Scrap';
  return `<section class="detail aiming placement">
    ${back('Preview')}
    <div class="featured">${f === base ? icon('base') : stamp(f.id)}<strong>${f.name} / ${name}</strong></div>
    <div class="aim-status${blocked || !enough || (!cells.size && f !== base) ? ' warning' : ''}">${why}</div>
    <button class="primary commit" data-act="confirm" ${blocked || !enough ? 'disabled' : ''}
      aria-label="Confirm build of ${f.name} at ${name} for ${f.cost} Scrap">
      ${enough ? 'Confirm build' : 'Cost'}${price(f.cost, spendable(s, f))}</button>
    ${button('cancel', 'Cancel placement', 'Cancel', 'secondary abandon')}
    ${blocked && needsBase ? button('base', 'Preview a foundation', 'Preview foundation', 'secondary') : ''}
    ${!blocked && cells.size ? railHint(f) : ''}
    ${f === base ? '' : `<p>${spec(f)}</p>${compatibleParts(s, f)}`}<p>${f.description} ${f.weakness ?? ''}</p>
  </section>`;
}

function sell(s, f) {
  const value = refund(f.id);
  const preserve = s.towers.length === 1 && s.scrap + value < reserve;
  return `<button data-act="sell" class="secondary" ${preserve ? 'disabled' : ''}
    aria-label="Sell ${f.name} for ${value} Scrap">Sell ${f.name}${price(value)}</button>` +
    (preserve ? `<p>Selling your last tower would leave less than ${reserve} Scrap for a new one.</p>` : '');
}

function inspect(s, t, locked) {
  const f = family(t.family);
  const kit = t.parts;
  const active = tags(f.id, kit);
  const fitted = [], open = [], unavailable = [];
  for (const p of s.known.map(part)) {
    const on = kit.includes(p.id);
    const next = on ? kit.filter(id => id !== p.id) : [...kit, p.id];
    const valid = validKit(f.id, next);
    const dependents = on && !valid ? next.filter(id => !compatible(f.id, next.filter(k => k !== id), id)) : [];
    const detail = dependents.length ? 'Remove ' + dependents.map(id => part(id).name).join(' and ') + ' first.' : p.description;
    const label = on ? (locked || !valid ? 'Fitted' : 'Remove') :
      !compatible(f.id, kit, p.id) ? 'Needs ' + tagName[p.requires].toLowerCase() :
        !valid ? 'Full' : locked ? 'Locked' : 'Fit';
    const list = on ? fitted : valid ? open : unavailable;
    list.push(`<button class="upgrade" data-act="part" data-id="${p.id}" aria-pressed="${on}"
      ${locked || !valid ? 'disabled' : ''}>
      <b>${stamp(p.id, true)}${p.name}</b><span>${label}</span>
      <small>${detail}</small></button>`);
  }
  return `<section class="detail installed fittings">
    ${back(coord(s.map.sites[t.site]))}
    <div class="featured">${stamp(f.id)}<strong>${f.name}<span class="site-name"> / ${coord(s.map.sites[t.site])}</span></strong></div>
    <p>${kit.length ? 'Base ' + f.damage + ' damage / ' + f.period / 20 + ' s · ' + range(effective(f.id, kit)) : spec(f)}</p>
    ${locked ? '' : railHint(f, kit)}
    <p>${payload(f.id, kit)}</p>
    <p class="part-count">${kit.length} / 3 parts · ${active.map(tag => tagName[tag]).join(' · ')}</p>
    ${[...fitted, ...open, ...unavailable].join('') || '<p>Survive a wave to find a part.</p>'}
    ${locked ? '' : sell(s, f)}
  </section>`;
}

export function inspector(s, map, selected, tool, locked) {
  const tower = s.towers.find(t => t.site === selected);
  if (tower) return inspect(s, tower, locked);
  if (locked) return `<section>${heading(s.draft ? 'Forge' : 'Defence')}
    <p>${s.draft ? draftHint(s) : s.complete ? 'Open the result to rewind or retry.' :
      'Tap a tower to inspect it. Fits are locked during combat.'}</p>
    ${towers(s, true)}</section>`;
  if (tool && selected >= 0) return preview(s, selected, weapon(tool));
  return buildMenu(s, selected, tool);
}

export function launchLabel(s, b, running) {
  if (running) return Math.max(0, b.queue.length - b.cursor + b.enemies.length) + ' left · Defend the Core';
  if (s.complete) return 'View result';
  if (s.draft) return icon('forge', true) + 'Open Forge';
  return actionIcon('launch') + 'Launch wave';
}
