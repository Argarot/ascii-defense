// Keep the dock, road inspector and draft on the very same spawn queue.
import '../../field/ui/scout.css';
import './scout.css';
import { actionIcon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { armyName, equipment, foe, formation, health, waveName } from '../enemies.mjs';
import { waveCount } from '../replay.mjs';
import { enemyPortrait } from './enemy-models.mjs';

const pad = n => String(n).padStart(2, '0');
const road = lane => String.fromCharCode(65 + lane);
const clamp = (n, lo, hi) => Number.isInteger(n) ? Math.max(lo, Math.min(hi, n)) : lo;

// Replay advances even on defeat. A finished run only shows its last battle.
export const waveOf = s => clamp(s.complete ? s.wave - 1 : s.wave, 1, waveCount);
const last = s => Math.min(waveCount, waveOf(s) + (s.complete ? 0 : 1));

function portrait(kind, gear) {
  const { url, width, height } = enemyPortrait(kind, 1, gear);
  const detailed = enemyPortrait(kind, 2, gear);
  return `<img class="portrait" alt="" width="${width}" height="${height}" src="${url}" srcset="${detailed.url} 2x">`;
}

// Keep carriers separate from ordinary members of the same unit type.
// Both rosters and gear counts are in order of first appearance.
function groups(arrivals) {
  const packs = new Map();
  for (const { kind, gear, at } of arrivals) {
    const key = kind + '/' + gear;
    if (!packs.has(key)) packs.set(key, { kind, gear, seconds: [] });
    packs.get(key).seconds.push(at / 20);
  }
  return [...packs.values()];
}

function loadout(arrivals) {
  const counts = new Map();
  for (const { gear } of arrivals) if (gear) counts.set(gear, (counts.get(gear) ?? 0) + 1);
  return [...counts].map(([id, n]) => ({ item: equipment(id), label: `${equipment(id).name} ×${n}` }));
}

export function overview(s, running = false) {
  const wave = waveOf(s);
  const arrivals = formation(s.map, s.army, wave);
  const kits = loadout(arrivals);
  const label = running || s.complete ? 'Wave' : 'Next';
  // Keep the 23-character phone dock legible. Tap for the full list.
  const roster = groups(arrivals).map(g => `${g.kind === 'bike' ? 'Bike' : foe(g.kind).name} ×${g.seconds.length}`).join(' · ');
  const lanes = s.map.roads.map((_, i) => `${road(i)} ×${arrivals.filter(u => u.lane === i).length}`);
  let summary = roster.length <= 23 ? roster : lanes.join(' · ');
  if (kits.length === 1) summary = kits[0].label;
  if (kits.length > 1) summary = kits[0].item.name + ' +' + (kits.length - 1) + ' more';
  return `<span class="forecast-label">${lettering(armyName(s.army))}<strong>${label} ${pad(wave)} &gt;</strong></span>
    <span class="foes">${summary}</span>`;
}

function counter(item) {
  return `<p><b class="gear-name">${item.name}</b> · ${item.description} ${item.weakness}</p>`;
}

const entry = label => `<span>${label}</span>`;

// A draft covers the board. Keep both waves' gear visible before the
// choice, with per-road manifests and practical answers one tap away.
function report(s, wave) {
  const arrivals = formation(s.map, s.army, wave);
  const kits = loadout(arrivals);
  const roads = s.map.roads.map((_, i) => {
    const packs = groups(arrivals.filter(u => u.lane === i));
    const units = packs.map(({ kind, gear, seconds }) =>
      foe(kind).name + (gear ? ' + ' + equipment(gear).name : '') + ' ×' + seconds.length);
    return `<p><b>Road ${road(i)}</b> · ${units.map(entry).join(' · ') || 'No arrivals'}</p>`;
  });
  const threats = kits.length ? kits.map(k => entry(k.label)).join(' · ') : 'No gear';
  const answers = kits.length ? kits.map(k => counter(k.item)).join('') :
    groups(arrivals).sort((a, b) => b.seconds.length - a.seconds.length).slice(0, 2)
      .map(({ kind }) => `<p><b>${foe(kind).name}</b> · ${foe(kind).weakness}</p>`).join('');
  return `<details><summary><b>Wave ${pad(wave)} · ${waveName(s.army, wave)}</b> · ${threats}</summary>
    ${roads.join('')}${answers}</details>`;
}

export function intel(s) {
  const first = waveOf(s);
  return `<div class="army-intel"><strong>${armyName(s.army)}</strong> · Tap for roads and counters
    ${report(s, first)}${first < last(s) ? report(s, first + 1) : ''}</div>`;
}

function dossier({ kind, gear, seconds }, wave) {
  const unit = foe(kind);
  return `<div id="dossier" aria-live="polite"><strong>${unit.name}</strong> · ${health(kind, wave)} HP${unit.metal ? ' · Metal' : ''}
    ${gear ? counter(equipment(gear)) : ''}
    <p>${unit.description}</p>
    <p>${unit.weakness}</p>
    <p>${(unit.speed * 20).toFixed(1)} tiles/s · ${unit.leak} Core damage</p>
    <p>Entry times from launch<br>${seconds.map(t => t + 's').join(', ')}</p></div>`;
}

export function briefing(s, route = {}) {
  const wave = clamp(route.wave, waveOf(s), last(s));
  const arrivals = formation(s.map, s.army, wave);
  const lanes = s.map.roads.map((_, i) => arrivals.filter(u => u.lane === i));
  const lane = clamp(route.lane, 0, lanes.length - 1);
  const packs = groups(lanes[lane]);
  const current = packs[clamp(route.group, 0, packs.length - 1)];
  return `<div class="report field-scout arsenal-scout">
    <div class="browsing"><button data-act="earlier" aria-label="Earlier wave" ${wave === waveOf(s) ? 'disabled' : ''}>${actionIcon('previous')}</button>
      <b>Wave ${pad(wave)} / ${waveCount}</b>
      <button data-act="later" aria-label="Later wave" ${wave === last(s) ? 'disabled' : ''}>${actionIcon('next')}</button>
      <button data-act="cancel" aria-label="Back to build menu" class="close-btn">${actionIcon('close')}</button></div>
    <div class="route-choice">${lanes.map((units, i) => `<button data-act="road-${i}" aria-pressed="${i === lane}" aria-label="Road ${road(i)}, ${units.length} enemies"><span>Road ${road(i)}</span> ×${units.length}</button>`).join('')}</div>
    <div class="manifest">
      <div class="groups">${packs.map((g, i) => `<button class="pack" data-act="group-${i}" aria-pressed="${g === current}">
        <span>+${g.seconds[0]}s</span>${portrait(g.kind, g.gear)}<b>${foe(g.kind).name}${g.gear ? `<small class="gear-name">${equipment(g.gear).name}</small>` : ''}</b><span>×${g.seconds.length}</span></button>`).join('') || '<small>No arrivals on this road.</small>'}</div>
      <div class="notes"><b>${waveName(s.army, wave)}</b> · ${s.map.roads[lane].length - 1} tiles to Core
        ${current ? dossier(current, wave) : ''}</div>
    </div></div>`;
}
