import { ENEMY, WAVES, TICK_HZ, type EnemyKind, type Frame, type Population } from '@ascii-defense/engine';
import { enemyPortrait } from '@ascii-defense/view';
import { actionIcon, lettering } from './icons';

export const themes: Record<Population, { title: string; note: string }> = {
  convoy: {
    title: 'Convoy',
    note: 'Armoured columns with shielded escorts. Look for corners where Hinges expose their machinery.',
  },
  swarm: {
    title: 'Swarm',
    note: 'Dense packs and scout carriers. Plan a second line for the Scouts that escape a wreck.',
  },
  raid: {
    title: 'Raid',
    note: 'Fast attacks from both roads. Hit Coursers along the way to break their sprint.',
  },
};

type Schedule = (typeof WAVES)[Population][number];
const number = (n: number) => String(n).padStart(2, '0');
function portrait(kind: EnemyKind) {
  const { url, width, height } = enemyPortrait(kind);
  const detailed = enemyPortrait(kind, 2);
  return `<img class="portrait" alt="" width="${width}" height="${height}" src="${url}" srcset="${detailed.url} 2x">`;
}

export function overview(frame: Frame) {
  const waves = WAVES[frame.population];
  const next = waves[frame.wave];
  const title = themes[frame.population].title;
  const label = next ? 'Next ' + number(frame.wave + 1) : 'Final wave';
  const status = next ? next.forecast : frame.remaining + ' remaining';
  return `<span class="forecast-label">${lettering(title)}<strong>${label} &gt;</strong></span>
    <span class="foes">${status}</span>`;
}

// Group the actual queued arrivals so the forecast stays accurate if formations change.
export function laneGroups(wave: Schedule, lane: number) {
  const groups: { at: number; kind: EnemyKind; count: number }[] = [];
  for (const unit of wave.arrivals) {
    if (unit.lane !== lane) continue;
    const group = groups.find((g) => g.kind === unit.kind && g.at === unit.groupAt);
    if (group) group.count++;
    else groups.push({ at: unit.groupAt, kind: unit.kind, count: 1 });
  }
  return groups;
}
export type RoadPreview = { wave: number; lane?: 0 | 1; group?: number };
export function briefing(frame: Frame, preview: RoadPreview) {
  const { wave: index, lane = 0, group = 0 } = preview;
  const waves = WAVES[frame.population],
    wave = waves[index];
  const groups = laneGroups(wave, lane);
  // A road can send the same kind of enemy in several separate packs.
  const current = groups[group] ?? groups[0];
  const enemy = current && ENEMY[current.kind];
  return `<div class="report">
      <div class="browsing"><button data-act="earlier" aria-label="Earlier wave" ${index === 0 ? 'disabled' : ''}>${actionIcon('previous')}</button>
      <b>Wave ${number(index + 1)} / ${number(waves.length)}</b>
      <button data-act="later" aria-label="Later wave" ${index === waves.length - 1 ? 'disabled' : ''}>${actionIcon('next')}</button>
      <button data-act="cancel" aria-label="Back to build menu" class="close-btn">${actionIcon('close')}</button></div>
      <div class="route-choice">${[0, 1].map((i) => `<button data-act="road-${i}" aria-pressed="${i === lane}">Road ${i ? 'B' : 'A'} / ${wave.arrivals.filter((g) => g.lane === i).length}</button>`).join('')}</div>
      <div class="manifest">
      <div class="groups">${groups.map((g, i) => `<button class="pack" data-act="group-${i}" aria-pressed="${g === current}"><span>+${g.at / TICK_HZ}s</span>${portrait(g.kind)}<b>${ENEMY[g.kind].name}</b><span>x${g.count}</span></button>`).join('') || '<small>No arrivals on this road.</small>'}</div>
      <div class="notes"><b>${wave.title}</b>
      ${enemy ? `<div id="dossier" aria-live="polite"><strong>${enemy.name}</strong> · ${enemy.hp} HP${enemy.shield ? ' + ' + enemy.shield + ' shield' : ''}<p>${enemy.description}</p></div>` : ''}
      <small>${themes[frame.population].note}</small></div>
      </div></div>`;
}
