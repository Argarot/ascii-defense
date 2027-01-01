// Use the existing island menus, glyphs and button frames. Recorded runs and
// rule comparisons live behind the menu so a new player can start on the field.
import { button } from '../../../packages/app/src/crossing/hud.ts';
import { actionIcon, icon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { builds, family, part } from '../catalog.mjs';
import { foes } from '../enemies.mjs';
import { modes, offers, supplySignal, ruleText, PRICE, INCOME } from '../forge.mjs';
import { island, terrain } from '../islands.mjs';
import { linkText, pendingText } from '../relay.mjs';
import { LATEST } from '../replay.mjs';
import { stamp } from './stamps.mjs';
import './dialogs.css';

const pad = n => String(n).padStart(2, '0');
const line = (action, label, image = '', cls = 'secondary') => button(action, label, image + label, cls);
const back = () => line('back', 'Back', actionIcon('previous'));
const retry = () => line('retry', 'Retry same island', actionIcon('retry'));
const shuffle = () => line('shuffle', 'New island', actionIcon('shuffle'));
const title = (label, image) => `<h1 id="headline">${image}${lettering(label)}</h1>`;
const pair = (...items) => `<div class="forge-row">${items.join('')}</div>`;
const list = items => `<div class="forge-list">${items.join('')}</div>`;
const selected = (on) => on == null ? '' : ` aria-pressed="${on}"`;
const choice = (action, id, label, description, image = '', on) =>
  `<button class="upgrade" data-act="${action}" data-id="${id}"${selected(on)}>
    <b>${image}${label}</b><small>${description}</small></button>`;
const modeName = s => modes.find(m => m.id === s.mode).name;

function menu(s, running) {
  const example = !!s.config.build;
  const canEdit = !running && !s.complete;
  const available = s.actions.length && !running;
  return title(running ? 'Paused' : 'ASCII Defence', running ? actionIcon('pause') : icon('keep')) +
    line('resume', running ? 'Resume' : 'Back to island', running ? actionIcon('resume') : icon('flag'), 'primary') +
    line('manual', 'Field manual', actionIcon('manual')) +
    (running ? pair(line('finish', 'Finish wave'), line('stop', 'Edit before wave')) : '') +
    pair(retry(), shuffle()) +
    (example ? '<small>Retry, New island, Load demo and Discovery run replace this battle.</small>' :
      '<small>Retry and New island restart the battle.</small>') +
    pair(line('gallery', 'Try a build', icon('forge', true)), line('share', 'Share run')) +
    (available ? pair(line('undo', 'Undo last action'), s.actions.some(a => a[0] === 'wave') ?
      line('rewind', 'Rewind wave') : '') : '') +
    (example ?
      (canEdit ? pair(line('clear', 'Remove all parts'), line('reset', 'Empty board')) : '') +
      pair(line('demo', 'Load demo island'), line('run', 'Discovery run')) :
      pair(line('known', 'Your parts'), line('draw', 'Restart with new draws'))) +
    pair(line('rules', 'Forge rules'), line('versions', 'Versions')) +
    `<p class="shortcuts">${example ? 'Single wave' : modeName(s)} · v${s.config.version} · Army ${s.army} · Draw ${s.draw}</p>
    <div class="forge-links"><a href="./?classic=1">The Crossing</a><a href="./rosters/">Earlier trials</a></div>`;
}

function manual(s) {
  const lead = s.config.build
    ? 'Test one wave with a prepared defence. Select a tower to change its parts. Rewind the wave to try again. Choose Discovery run from the menu for a new six-wave battle.'
    : 'Defend the blue Core for six waves. Tap a road to inspect its enemies. You have enough Scrap for two towers to start.';
  return title('Field manual', actionIcon('manual')) +
    `<div class="manual">
      <p>${icon('flag')}<span>${lead}</span></p>
      <p>${stamp('wheel')}<span>Choose a tower and a numbered site in either order. Check its range, then Confirm build. Tap another site to move the preview.</span></p>
      <p>${actionIcon('launch')}<span>Launch wave when ready. Use Pause to stop the battle or Finish wave to see the result immediately.</span></p>
      <p>${icon('forge')}<span>${s.config.build ? 'All parts are unlocked.' : 'After a wave, choose a part.'} Select a matching tower and fit it for free. You can fit up to three parts per tower and reuse them on every copy.</span></p>
      <p>${icon('scrap')}<span>Towers cost ${PRICE} Scrap. ${s.config.build ? 'Use Empty board in the menu to build from scratch.' : 'Each clear before the last wave earns ' + INCOME + ' Scrap.'}</span></p>
      <p>${actionIcon('fit')}<span>Drag to pan. Pinch or scroll to zoom. Fit restores the whole island.</span></p>
    </div>
    <p class="shortcuts">Space launch / pause · Enter confirm · F fit · Esc back</p>` + back();
}

function partInfo(id, s) {
  const p = part(id);
  const effect = (s.config.version === 1 && p.legacyDescription) ||
    (s.config.version >= 3 && p.description3) || p.description;
  return `<strong>${p.name}</strong> · ${effect}`;
}

function supply(s) {
  const stock = supplySignal(s);
  if (!stock.length) return '';
  const names = (ids, join = ', ') => ids.map(id => family(id).name).join(join);
  if (Array.isArray(stock[0])) return `<p><b>Supplier clues</b> · ${stock.map(group => names(group, ' or ')).join(' · ')}.
    One in each pair has three parts available. The other has one.</p>`;
  return `<p><b>${stock.length === 2 ? 'Confirmed' : 'Full stock'}</b> · ${names(stock)} have three parts available.
    ${stock.length === 2 ? 'Two more names appear next wave.' : 'Each other family has one.'}</p>`;
}

function wires(s) {
  if (s.mode !== 'relay') return '';
  const hint = !s.complete && (s.pending || s.draft) ? pendingText(s) : '';
  return (hint ? `<p>${hint}</p>` : '') + (s.links ?? []).map(link => {
    const sources = s.towers.filter(t => t.parts.includes(link.source));
    const receivers = s.towers.filter(t => t.parts.includes(link.receiver));
    const instruction = !sources.length ? 'Fit ' + part(link.source).name
      : !receivers.length ? 'Fit ' + part(link.receiver).name
      : sources.some(a => receivers.some(b => a.site !== b.site)) ? 'Linked' : 'Use different towers';
    return `<p><b>${instruction}</b> · ${linkText(link)}</p>`;
  }).join('');
}

function summary(s, score) {
  if (!score) return '';
  const escaped = Object.entries(score.escaped).map(([id, n]) =>
    foes.find(f => f.id === id).name + ' ×' + n).join(', ');
  const triggers = Object.entries(score.stats).filter(([id,n]) => n && part(id))
    .map(([id,n]) => `${part(id).name} ×${n}`);
  if (s.links?.length) triggers.unshift('Switchboard pulses ×' + (score.stats.relay ?? 0));
  return `<p>Wave ${score.wave} · ${score.kills} defeated · ${score.lost} HP lost${s.draft ? ' · +' + INCOME + ' Scrap' : ''}
    ${escaped ? '<br>Got through · ' + escaped : ''}</p>
    ${score.base ? `<div class="comparison">With parts <strong>${s.hp} HP</strong> · Without parts <strong>${score.base.hp} HP</strong></div>` : ''}
    ${score.unwired == null ? '' : '<div class="wire">Same parts with wires off · <strong>' + score.unwired + ' HP</strong></div>'}
    ${triggers.length ? '<small>' + triggers.join(' · ') + '</small>' : ''}`;
}

function draft(s, score) {
  const cards = offers(s).map((card, i) => {
    const types = [...new Set(card.parts.map(id => part(id).family))];
    const missing = types.find(id => !s.towers.some(t => t.family === id));
    const full = types.find(id => !s.towers.some(t => t.family === id && t.parts.length < 3));
    const label = card.delayed ? 'Ready after wave ' + s.wave : missing ?
      'Needs ' + family(missing).name + ' · ' + PRICE + ' Scrap' : full ?
      'Remove a part from ' + family(full).name + ' first' : 'Compatible · Fit after choosing';
    const hosts = types.map(id => family(id).name).join(' + ');
    const name = card.name.endsWith(hosts) ? card.name : card.name + ' · ' + hosts;
    const item = card.parts.map(id => partInfo(id, s)).join('<br>');
    // Keep special sourcing and wiring details. Ordinary cards already say
    // exactly which host can use the part and whether it is available.
    const detail = s.mode === 'relay' || s.mode === 'harvest' || card.name.startsWith('Evolve')
      ? '<br>' + card.description : '';
    return choice('choose', i, name, item + detail + `<em>${label}</em>`, stamp(types[0], true));
  });
  const ready = score?.completed?.map(id => part(id).name).join(' + ');
  return title('Choose a discovery', icon('forge')) +
    summary(s, score) +
    (ready ? `<p>Ready to fit · ${ready}</p>` : '') +
    '<p>Choose one offer. Tap a matching tower to fit your new parts for free.</p>' +
    list(cards) +
    pair('<button class="secondary" data-act="choose" data-id="-1">Skip discovery</button>',
      line('resume', 'Inspect island')) +
    supply(s) + wires(s);
}

function gallery() {
  const demos = [['retort','Retort · Wave 3'],['skipper','Skipper · Wave 3'],
    ['switchboard','Kiln wire · Wave 6'],['lanterns','Lanterns · Wave 6']];
  return title('Try a build', icon('forge')) +
    '<p>Take over a recorded run or test one wave with a pair of parts. Starting an example replaces your current battle.</p>' +
    back() +
    '<h2>' + lettering('Recorded runs') + '</h2>' +
    pair(...demos.map(([id,label]) => `<button class="secondary" data-act="try" data-id="${id}">${label}</button>`)) +
    '<h2>' + lettering('Single wave') + '</h2>' +
    list(builds.map(b => choice('build', b.id, b.name,
      family(b.family).name + ' · ' + b.parts.map(id => part(id).name).join(' + '), stamp(b.family, true))));
}

function sites(s) {
  const points = island(s.seed).sites;
  return title('Choose a site', icon('flag')) +
    line('resume', 'Back to island', actionIcon('previous')) +
    list(points.map((p, index) => {
      const tile = terrain.find(t => t.id === p.terrain);
      const tower = s.towers.find(t => t.site === index);
      return choice('pick-site', index,
        pad(index + 1) + ' · ' + tile.name + (tower ? ' · ' + family(tower.family).name : ''),
        tile.description, tower ? stamp(tower.family, true) : '');
    }));
}

export function contents(mode, s, score, running) {
  const wave = s.complete && !s.config.build ? s.wave - 1 : s.wave;
  const run = `<div class="kicker">Island C${String(s.seed).padStart(6, '0')}<span>Wave ${wave} / 6</span></div>`;
  switch (mode) {
    case 'menu': return run + menu(s, running);
    case 'new': return run + title('Leave this island', icon('flag')) +
      '<p>Starting a new island will end this battle.</p>' +
      line('resume', 'Stay here', icon('keep', true), 'primary') + shuffle();
    case 'end': return run + title(s.hp ? 'Core defended' : 'Core breached', icon(s.hp ? 'keep' : 'foe')) +
      summary(s, score) +
      line('rewind', 'Rewind wave', actionIcon('previous'), 'primary') +
      (s.config.build ? line('gallery', 'Try a build', icon('forge', true)) : retry()) +
      pair(line('menu', 'Menu', actionIcon('menu')), line('share', 'Share run'));
    case 'manual': return run + manual(s);
    case 'gallery': return gallery();
    case 'sites': return sites(s);
    case 'draft': return draft(s, score);
    case 'rules': return title('Forge rules', icon('forge')) +
      '<p>Choosing a rule starts a new six-wave battle on this island.</p>' +
      list(modes.map(m => choice('pick-mode', m.id, m.name, m.description, '', s.mode === m.id))) + back();
    case 'versions': return title('Versions', icon('forge')) +
      '<p>Changing version restarts this setup. Supply rules apply to discovery runs.</p>' +
      list(Array.from({ length: LATEST }, (_, i) =>
        choice('version', i+1, 'Generation ' + (i+1), ruleText(i+1), '', s.config.version === i+1))) +
      '<small>From v2, Carbon brush needs a different weapon and Mordant leaves a trail. From v3, Old debts inherits earlier wounds and Rupture seal can reignite a trail.</small>' + back();
    case 'known': return title('Your parts', icon('forge')) +
      '<p>Fit up to three parts per tower. Each design is available to every matching tower for this battle.</p>' +
      line('resume', 'Back to island', actionIcon('previous')) +
      (s.project.length ? '<p>In the press · ' + s.project.map(id => part(id).name).join(' + ') + '</p>' : '') +
      supply(s) + wires(s) +
      (s.known.length ? s.known.map(id =>
        `<p>${family(part(id).family).name} · ${partInfo(id, s)}</p>`).join('') : '<p>Survive the first wave to earn a part.</p>');
    case 'share': return title('Share a run', icon('flag')) +
      '<p>The link restores this island, your purchases and your choices. A wave in progress opens before launch.</p>' +
      '<input id="url" aria-label="Run link" readonly>' +
      line('copy', 'Copy link', '', 'primary') + line('resume', 'Back to island');
    default: throw Error('Unknown island dialog');
  }
}
