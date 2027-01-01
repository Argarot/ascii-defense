// Use the original Crossing forecast control and road inspector. Both read
// the same arrivals as combat, including the original armies in quick builds.
import { actionIcon, lettering } from '../../../packages/app/src/crossing/icons.ts';
import { armyName, foeDescription, foes, formation } from '../enemies.mjs';
import { spawnHealth } from '../simulation.mjs';
import { enemyPortrait } from './crossing-actors-enemies.mjs';

const pad = n => String(n).padStart(2, '0');
const waveName = (s, wave) => armyName(wave === 1 ? 0 : s.army);
const version = s => s.config.build ? 1 : s.config.version;
const byId = new Map(foes.map(foe => [foe.id, foe]));

// On both defeat and victory, a campaign has advanced past its final
// encounter. A prepared build keeps its single wave number.
export const waveOf = s => s.complete && !s.config.build ? s.wave - 1 : s.wave;

function portrait(kind) {
  const { url, width, height } = enemyPortrait(kind);
  const detailed = enemyPortrait(kind, 2);
  return `<img class="portrait" alt="" width="${width}" height="${height}" src="${url}" srcset="${detailed.url} 2x">`;
}

// The Workshop has individual arrival times. Keep one button per enemy
// type in first-arrival order and give its exact times in the dossier.
function groups(arrivals) {
  const times = new Map();
  for (const { kind, at } of arrivals) {
    if (!times.has(kind)) times.set(kind, []);
    times.get(kind).push(at / 20);
  }
  return [...times].map(([kind, seconds]) => ({ kind, seconds, name: byId.get(kind).name }));
}

export function overview(s, running = false) {
  const wave = waveOf(s);
  const arrivals = formation(s.army, wave, version(s));
  const units = groups(arrivals);
  const label = running || s.complete ? 'Wave' : 'Next';
  const roster = units.map(g => g.name + ' ×' + g.seconds.length).join(' + ');
  // The original portrait dock fits 23 characters at a 320px viewport.
  // For longer rosters, show the two road counts. Tap to see all units.
  const summary = roster.length <= 23 ? roster : [0, 1]
    .map(i => 'Road ' + (i ? 'B' : 'A') + ' ×' + arrivals.filter(u => u.lane === i).length)
    .join(' + ');
  return `<span class="forecast-label">${lettering(waveName(s, wave))}<strong>${label} ${pad(wave)} &gt;</strong></span>
    <span class="foes">${summary}</span>`;
}

export function briefing(s, { wave, lane = 0, group = 0 }) {
  const single = !!s.config.build;
  const index = single ? waveOf(s) : wave;
  const rule = version(s);
  const arrivals = formation(s.army, index, rule);
  const packs = groups(arrivals.filter(u => u.lane === lane));
  const current = packs[group] ?? packs[0];
  return `<div class="report">
    <div class="browsing"><button data-act="earlier" aria-label="Earlier wave" ${single || index === 1 ? 'disabled' : ''}>${actionIcon('previous')}</button>
      <b>Wave ${pad(index)}${single ? '' : ' / 06'}</b>
      <button data-act="later" aria-label="Later wave" ${single || index === 6 ? 'disabled' : ''}>${actionIcon('next')}</button>
      <button data-act="cancel" aria-label="Back to build menu" class="close-btn">${actionIcon('close')}</button></div>
    <div class="route-choice">${[0, 1].map(i => `<button data-act="road-${i}" aria-pressed="${i === lane}">Road ${i ? 'B' : 'A'} / ${arrivals.filter(u => u.lane === i).length}</button>`).join('')}</div>
    <div class="manifest">
      <div class="groups">${packs.map((g, i) => `<button class="pack" data-act="group-${i}" aria-pressed="${g === current}">
        <span style="width:auto;min-width:4ch">+${g.seconds[0]}s</span>${portrait(g.kind)}<b>${g.name}</b><span>x${g.seconds.length}</span></button>`).join('') || '<small>No arrivals on this road.</small>'}</div>
      <div class="notes"><b>${waveName(s, index)}</b>
        ${current ? `<div id="dossier" aria-live="polite"><strong>${current.name}</strong> · ${spawnHealth(current.kind, index, rule)} HP
          <p>${foeDescription(current.kind, rule, index)}</p>
          <p>Arrives at ${current.seconds.map(t => t + 's').join(', ')}.</p></div>` : ''}
        <small>Times start when the wave launches.</small></div>
    </div></div>`;
}
