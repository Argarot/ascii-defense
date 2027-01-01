// Keep the Crossing dock and road inspector. Both use the actual combat queue.
import './scout.css';
import { actionIcon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { foe, formation, health, waveName } from '../enemies.mjs';
import { enemyPortrait } from './enemy-models.mjs';

const pad = n => String(n).padStart(2, '0');
const road = lane => String.fromCharCode(65 + lane);

// The replay advances even when the last encounter ended in defeat.
export const waveOf = s => s.complete ? s.wave - 1 : s.wave;

function portrait(kind) {
  const { url, width, height } = enemyPortrait(kind);
  const detailed = enemyPortrait(kind, 2);
  return `<img class="portrait" alt="" width="${width}" height="${height}" src="${url}" srcset="${detailed.url} 2x">`;
}

// Order by first entry, keeping every spawn time for the selected unit.
function groups(arrivals) {
  const times = new Map();
  for (const { kind, at } of arrivals) {
    if (!times.has(kind)) times.set(kind, []);
    times.get(kind).push(at / 20);
  }
  return [...times].map(([kind, seconds]) => ({ kind, seconds, name: foe(kind).name }));
}

export function overview(s, running = false) {
  const wave = waveOf(s);
  const arrivals = formation(s.map, s.army, wave);
  const label = running || s.complete ? 'Wave' : 'Next';
  const roster = groups(arrivals).map(g => `${g.kind === 'bike' ? 'Bike' : g.name} ×${g.seconds.length}`).join(' · ');
  // The phone dock fits 23 characters. Longer lists expand in the inspector.
  const prefix = s.map.roads.length < 3 ? 'Road ' : '';
  const summary = roster.length <= 23 ? roster : s.map.roads
    .map((_, i) => `${prefix}${road(i)} ×${arrivals.filter(u => u.lane === i).length}`).join(' · ');
  return `<span class="forecast-label">${lettering(waveName(s.army, wave))}<strong>${label} ${pad(wave)} &gt;</strong></span>
    <span class="foes">${summary}</span>`;
}

function dossier({ kind, seconds }, wave) {
  const unit = foe(kind);
  return `<div id="dossier" aria-live="polite"><strong>${unit.name}</strong> · ${health(kind, wave)} HP${unit.metal ? ' · Metal' : ''}
    <p>${unit.weakness}</p>
    <p>${unit.description}</p>
    <p>${(unit.speed * 20).toFixed(1)} tiles/s · ${unit.leak} Core damage</p>
    <p>Entry times from launch<br>${seconds.map(t => t + 's').join(', ')}</p></div>`;
}

export function briefing(s, { wave = waveOf(s), lane = 0, group = 0 }) {
  const arrivals = formation(s.map, s.army, wave);
  const lanes = s.map.roads.map((_, i) => arrivals.filter(u => u.lane === i));
  const packs = groups(lanes[lane]);
  const current = packs[group] ?? packs[0];
  return `<div class="report field-scout">
    <div class="browsing"><button data-act="earlier" aria-label="Earlier wave" ${wave === 1 ? 'disabled' : ''}>${actionIcon('previous')}</button>
      <b>Wave ${pad(wave)} / 06</b>
      <button data-act="later" aria-label="Later wave" ${wave === 6 ? 'disabled' : ''}>${actionIcon('next')}</button>
      <button data-act="cancel" aria-label="Back to build menu" class="close-btn">${actionIcon('close')}</button></div>
    <div class="route-choice">${lanes.map((units, i) => `<button data-act="road-${i}" aria-pressed="${i === lane}" aria-label="Road ${road(i)}, ${units.length} enemies"><span>Road ${road(i)}</span> ×${units.length}</button>`).join('')}</div>
    <div class="manifest">
      <div class="groups">${packs.map((g, i) => `<button class="pack" data-act="group-${i}" aria-pressed="${g === current}">
        <span>+${g.seconds[0]}s</span>${portrait(g.kind)}<b>${g.name}</b><span>×${g.seconds.length}</span></button>`).join('') || '<small>No arrivals on this road.</small>'}</div>
      <div class="notes"><b>${waveName(s.army, wave)}</b> · ${s.map.roads[lane].length - 1} tiles to Core
        ${current ? dossier(current, wave) : ''}</div>
    </div></div>`;
}
