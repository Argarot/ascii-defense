// Pure markup for the workshop. Only catalogue data and validated numeric fields enter
// these templates. User-pasted codes, messages and generated URLs use DOM text/value.
import { builds, families, family, part } from '../catalog.mjs';
import { foes, formation, armyName, foeDescription } from '../enemies.mjs';
import { modes, offers, PRICE, REFUND, INCOME, ruleText, supplySignal } from '../forge.mjs';
import { terrain } from '../islands.mjs';
import { LATEST } from '../replay.mjs';
import { demos } from '../demos.mjs';
import { linkText, pendingText } from '../relay.mjs';
import { turrets, foldHint } from './board.mjs';

const glyphs = {
  mark: '  ┏━╸\n╻╻┃╻╻\n┣━┻━┫\n┃┌╥┐┃\n┻┛╨┗┻',
  heart: '╭╮╭╮\n╲╰╯╱\n ╲╱ ',
  coin: ' ┏━┓\n┏━┓┫\n┗━┛ ',
  flag: '┏━━╮\n┣━━╯\n┃   ',
  ...Object.fromEntries(Object.entries(turrets).map(([id, lines]) => [id, lines.join('\n')])),
};
const pad = n => String(n).padStart(2, '0');
const glyph = id => `<span class="glyph" aria-hidden="true">${glyphs[id] || ''}</span>`;
const symbol = (sign, text) => `<span aria-hidden="true">${sign}</span><span>${text}</span>`;
const mast = (color, id) => `<span class="mast" style="--tone:${color}">${glyph(id)}</span>`;
const icon = (id, label, sign) => `<button class="icon" data-do="${id}" aria-label="${label}" title="${label}">${sign}</button>`;
function description(item, s) {
  if (s.config.version === 1 && item.legacyDescription) return item.legacyDescription;
  if (s.config.version >= 3 && item.description3) return item.description3;
  return item.description;
}
// A failed natural run has already advanced its draft counter. Report the
// encounter that actually defeated the player and retain the correct forecast.
export const waveOf = s => s.complete && !s.config.build ? s.wave - 1 : s.wave;
const columnName = s => armyName(waveOf(s) === 1 ? 0 : s.army);
const modeOf = s => modes.find(m => m.id === s.mode);
const recipe = s => builds.find(m => m.id === s.config.build);
const row = (label, text) => `<div class="row"><h3>${label}</h3>${text}</div>`;

export const shell = `<header>
  <div class="logo">${glyph('mark')}<h1>ASCII<span> DEFENCE</span></h1></div>
  <nav aria-label="Game mode">
    <button data-do="sandbox">Workshop</button>
    <button data-do="run">Discovery run</button>
  </nav>
  <div class="tools">
    <button data-do="guide" aria-label="Field guide" title="Field guide">${symbol('?', 'Guide')}</button>
    <button data-do="share" aria-label="Share current setup" title="Share current setup">${symbol('↗', 'Share')}</button>
    ${icon('settings', 'Game menu', '☰')}
  </div>
</header>
<div class="play">
  <section class="chart" aria-label="Encounter">
    <div class="hud">
      <div class="core">${glyph('heart')}<span>Core</span><strong id="hp"></strong><span id="meter" aria-hidden="true"></span></div>
      <div class="money">${glyph('coin')}<span>Scrap</span><strong id="scrap"></strong></div>
      <div>${glyph('flag')}<span>Wave</span><strong id="wave"></strong></div>
    </div>
    <div class="viewport">
      <canvas tabindex="0" id="board" aria-label="Island. Choose a numbered site or use the arrow keys to cycle sites."></canvas>
      <span class="reticle" aria-hidden="true"></span>
    </div>
    <div id="transport"></div>
    <div id="manifest"></div>
  </section>
  <aside aria-label="Workbench" id="rail"></aside>
</div>
<footer><span id="location"></span><button data-do="island">New island</button><span class="spacer"></span>
<a href="./?classic=1">The Crossing</a><a href="./rosters/">Earlier trials</a></footer>
<dialog aria-labelledby="sheet-title"></dialog>
<div class="notice" role="status"></div>`;

export function hud(root, s, hp) {
  root.querySelector('#hp').textContent = hp;
  root.querySelector('#meter').style.setProperty('--core', Math.min(100, Math.max(hp, 0) / 15 * 100) + '%');
  root.querySelector('#scrap').textContent = s.scrap;
  root.querySelector('#wave').textContent = pad(waveOf(s)) + (s.config.build ? '' : ' / 06');
}

export function transport(s, status, speed) {
  const live = status !== 'ready';
  const launch = s.config.build ? 'Test build' : 'Launch wave';
  const label = live ? (status === 'play' ? 'Pause' : 'Resume') :
    s.complete ? 'Replay wave' : s.draft ? 'Open Forge' : launch;
  return `<div class="controls">
    <button data-do="play" class="primary" ${!s.towers.length && !s.draft ? 'disabled' : ''}>
      ${symbol(status === 'play' ? 'Ⅱ' : '▶', label)}<kbd>Space</kbd>
    </button>
    <button data-do="speed" class="speed" aria-label="Change speed" title="Change speed">${speed}×</button>
    ${live ?
      `<button data-do="finish" aria-label="Finish wave">${symbol('≫', 'Finish')}</button>${icon('stop', 'Stop wave and edit', '■')}` :
      `<button data-do="undo" aria-label="Undo last action" title="Undo last action" ${s.actions.length ? '' : 'disabled'}>${symbol('↶', 'Undo')}</button>
       <button data-do="retry" aria-label="Retry original setup" title="Restart with original setup">${symbol('⟳', 'Retry')}</button>`}
    </div>`;
}

function threats(s) {
  const counts = new Map();
  for (const { kind } of formation(s.army, waveOf(s), s.config.build ? 1 : s.config.version)) {
    counts.set(kind, (counts.get(kind) || 0) + 1);
  }
  return [...counts].map(([id, n]) => ({ ...foes.find(e => e.id === id), n }));
}

export function forecast(s) {
  const troops = threats(s);
  const tags = troops.map(e => `<span><b style="color:${e.color}">${e.glyph}</b> ${e.name} ×${e.n}</span>`);
  return `<button data-do="threats" class="forecast" title="Inspect incoming raiders">
    <span class="label">${columnName(s)}</span>
    <span class="troops">${tags.join('')}</span>
    <span aria-hidden="true">›</span>
    </button>`;
}

function readout(stats, wired) {
  const pulses = wired ? `<div class="row gold"><span>Switchboard pulses</span><b>×${stats.relay ?? 0}</b></div>` : '';
  return `<div class="rows">${pulses}${Object.entries(stats).filter(([id, n]) =>
    n > 0 && part(id))
    .map(([id, n]) => `<div class="row"><span>${part(id).name}</span><b>×${n}</b></div>`).join('')}</div>`;
}

function leaked(escaped) {
  return Object.entries(escaped).map(([id, n]) => foes.find(e => e.id === id).name + ' ×' + n).join(', ');
}

function recap(score) {
  if (!score) return '';
  const delta = score.base ? ' · Without parts, ' + score.base.hp + ' HP would remain' : '';
  const pulses = score.stats.relay ? ' · ' + score.stats.relay + ' pulses' : '';
  const wire = score.unwired == null ? '' : '<p>Same parts with wires off · ' + score.unwired + ' HP left</p>';
  return `<div class="recap">
    <p>Wave ${score.wave} · ${score.lost} HP lost${delta}${pulses}</p>${wire}
    <p class="${score.leaks ? 'coral' : 'mint'}">${score.leaks ? 'Got through · ' + leaked(score.escaped) : 'No raiders through'}</p>
  </div>`;
}

export function debrief(s, score) {
  const victory = s.hp > 0;
  return `<section class="report" role="status">
    <div class="label">${s.complete ? 'Result' : 'Wave cleared'}</div>
    <h2 class="${victory ? 'mint' : 'coral'}">${s.complete ?
      (victory ? 'Core defended' : 'Core lost') : '+' + INCOME + ' Scrap'}</h2>
    ${score ? `<p>${score.kills} destroyed · ${score.leaks} through · ${score.lost} HP lost</p>
      ${score.leaks ? `<p class="coral">${leaked(score.escaped)}</p>` : ''}
      ${score.base ? `<div class="comparison"><div>With parts<strong>${s.hp} HP</strong></div>
      <div>Base towers<strong>${score.base.hp} HP</strong></div></div>
      <p class="hint">The base comparison replays this wave at the same positions without parts.</p>` : ''}
      ${score.unwired == null ? '' : '<p class="wire">Same parts with wires off · <strong>' + score.unwired + ' HP</strong></p>'}
      ${readout(score.stats, s.links?.length)}` : ''}
    <div class="group"><button data-do="rewind">Rewind wave</button>
    ${s.config.build ? '<button data-do="next-build">Next build →</button>' : ''}</div>
    </section>`;
}

function workshop(s) {
  const build = recipe(s);
  const custom = s.actions.some(([op]) => op === 'reset');
  const demo = demos[build.id];
  const showcase = demo.seed === s.seed && demo.army === s.army;
  return `<section class="blueprint">
    ${row('Quick encounter', `<button data-do="browse" class="link">All ${builds.length} builds ↗</button>`)}
    <div class="row cycle">${icon('prev-build', 'Previous build', '‹')}
      <button class="title" data-do="browse"><h2>${custom ? 'Custom workshop' : build.name}</h2></button>
      ${icon('next-build', 'Next build', '›')}
    </div>
    <p>${custom ? 'Choose any site or tower. Experiment with up to three free fittings per weapon.' : build.tip}</p>
    ${showcase || custom ? '' : '<button class="example" data-do="demo">Load demo island →</button>'}
  </section>`;
}

function manifest(s) {
  const stock = supplySignal(s);
  if (!stock.length) return '';
  const names = (ids, separator) => ids.map(id => family(id).name).join(separator);
  if (Array.isArray(stock[0])) {
    const pairs = stock.map(pair => names(pair, ' or ')).join(' · ');
    return `<p class="manifest"><b class="gold">Supplier clues</b> · ${pairs}. One in each pair has three parts in the draw. The other has one.</p>`;
  }
  if (stock.length === 2) {
    return `<p class="manifest"><b class="gold">Confirmed</b> · ${names(stock, ' and ')} have three parts each. Two more suppliers will be revealed next wave.</p>`;
  }
  return `<p class="manifest"><b class="gold">Manifest</b> · ${names(stock, ', ')} have three parts in the draw. Other families have one.</p>`;
}

function wires(s) {
  if (s.mode !== 'relay') return '';
  const pending = !s.complete && (s.pending || s.draft) ? pendingText(s) : '';
  const links = (s.links ?? []).map(link => {
    const sources = s.towers.filter(t => t.parts.includes(link.source));
    const receivers = s.towers.filter(t => t.parts.includes(link.receiver));
    const connected = sources.some(a => receivers.some(b => a.site !== b.site));
    const hint = !sources.length ? 'Fit ' + part(link.source).name :
      !receivers.length ? 'Fit ' + part(link.receiver).name : 'Separate the two parts';
    return `<p class="wire"><b class="${connected ? 'mint' : 'gold'}">${connected ? 'Linked' : hint}</b>
      · ${linkText(link)}</p>`;
  });
  return (pending ? `<p class="mint">${pending}</p>` : '') + links.join('');
}

function discovery(s) {
  const mode = modeOf(s);
  return `<section class="blueprint">
    ${row('Forge rules', '<button class="link" data-do="mode">Change ↗</button>')}
    <h2>${mode.name}</h2><p>${mode.description}</p>
    ${manifest(s) || `<p class="hint">${ruleText(s.config.version)}</p>`}
    ${wires(s)}
    ${s.project?.length ? `<p class="gold">In the press · ${s.project.map(id => part(id).name).join(' + ')}</p>` : ''}
  </section>`;
}

// These describe conditional damage on the unmodified weapons. A single DPS
// figure would hide the distinction between a wire cut and a delayed wager.
const power = {
  wheel: '13 hit + 8 skip',
  toss: '18 hit + 10 collision',
  kiln: '15 hit + 14 plate',
  escapement: '14 pin or 14 per cut target',
  morel: '8 hit + 6 per bloom',
  retort: '9 hit + 10 per ignition target',
  dynamo: '6 bolt + 8 per shock target',
  yoke: '11 hit + up to 18 transferred',
  fold: '14 hit + one crossing',
  wager: '16 delayed or 32 near Core',
};

export function starters(pending) {
  return `<p>Every tower costs ${PRICE} Scrap. Damage below assumes unarmoured targets and no components. Select a weapon to preview it.</p>
    <div class="collection">${families.map(f =>
      `<button data-do="starter" data-id="${f.id}" aria-pressed="${pending === f.id}">
        ${mast(f.color, f.id)}
        <span><strong>${f.name}</strong>
          <small class="gold">${power[f.id]}</small>
          <small>Range ${f.range} · ${f.period / 20}s per shot</small>
          <small>${f.description}</small></span>
      </button>`).join('')}</div>`;
}

function blueprint(s, pending) {
  const weapon = family(pending);
  return `<div class="row machine">
    ${mast(weapon.color, weapon.id)}
    <label><span class="label">Choose tower</span>
    <select id="machine">${families.map(f =>
      `<option value="${f.id}" ${pending === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select></label>
    </div>
    <p>${description(weapon, s)}</p>
    <div class="numbers">${power[pending]} · Range ${weapon.range} · ${weapon.period / 20}s</div>
    <button data-do="starters" class="link">Compare ${families.length} starters ↗</button>
    ${s.known.some(id => part(id).family === weapon.id) && !s.config.build ?
      `<p class="mint">${s.known.filter(id => part(id).family === weapon.id).map(id => part(id).name).join(' + ')} available</p>` : ''}`;
}

function fittings(s, tower) {
  const weapon = family(tower.family);
  const available = weapon.parts.filter(p => s.known.includes(p.id));
  return `<div class="machine">
    ${mast(weapon.color, weapon.id)}
    <div><h2>${weapon.name}</h2>
    <div class="numbers">Range ${weapon.range} · ${weapon.period / 20}s per shot</div></div>
    </div><p>${description(weapon, s)}</p>
    ${row('Components', `<b class="mint slots">${tower.parts.length} / 3 fitted</b>`)}
    ${available.length ? `<div class="sockets">${available.map(p => {
      const active = tower.parts.includes(p.id);
      return `<button data-do="fit" data-id="${p.id}" aria-pressed="${active}" ${!active && tower.parts.length === 3 ? 'disabled' : ''}>
        <span aria-hidden="true">${active ? '✓' : '+'}</span>
        <span><strong>${p.name}</strong><small>${description(p, s)}</small></span>
      </button>`;
    }).join('')}</div><p class="hint">Tap to fit or remove a part for free.</p>` :
    '<p>Survive a wave to discover new parts. Fit them here before launching.</p>'}
    <div class="group">
      <button data-do="sell" class="danger">Sell +${REFUND}</button>
      <button data-do="cancel">Deselect</button>
    </div>`;
}

export function siteList(s, map, selected) {
  return `<p>Choose a site to inspect it. Confirm a purchase separately.</p>
    <div class="collection">${map.sites.map((site, i) => {
      const ground = terrain.find(t => t.id === site.terrain);
      const tower = s.towers.find(t => t.site === i);
      return `<button data-do="pick-site" data-id="${i}" aria-pressed="${i === selected}">
        <span><strong>${pad(i + 1)} · ${ground.name}</strong>
          <span style="color:${ground.color}">${tower ? family(tower.family).name : 'Open site'}</span>
          <small>${ground.description}</small>
        </span>
      </button>`;
    }).join('')}</div>`;
}

function inspector(s, map, selected, pending) {
  const site = map.sites[selected];
  const ground = site && terrain.find(t => t.id === site.terrain);
  const tower = s.towers.find(t => t.site === selected);
  const fold = site && (tower?.family ?? pending) === 'fold' ? foldHint(map, selected, tower?.parts) : '';
  return `<section class="inspector">
    <div class="row site">
      ${icon('prev-site', 'Previous site', '‹')}
      <button class="locations" data-do="sites" title="Inspect all building sites">
        <span>${site ? `Site ${pad(selected + 1)} · ${ground.name}` : 'Choose a site'}</span> ▾
      </button>
      ${icon('next-site', 'Next site', '›')}
    </div>
    ${site ? `<p class="ground">${ground.description}${fold ? `<span class="fold">${fold}</span>` : ''}</p>` : ''}
    ${tower ? fittings(s, tower) :
      `${blueprint(s, pending)}
       ${site ? `<div class="group">
        <button data-do="buy" data-id="${selected}" class="primary" aria-label="Confirm build ${family(pending).name} on site ${selected+1} for ${PRICE} Scrap" ${s.scrap < PRICE ? 'disabled' : ''}>Confirm build · ${PRICE}</button>
        <button data-do="cancel">Cancel</button>
        </div>
        <p class="hint">${s.scrap < PRICE ? 'Not enough scrap for this site.' : 'Only Confirm spends Scrap. Escape cancels.'}</p>` :
        `<p class="guide">Select a site on the island to preview a tower. Building costs ${PRICE} Scrap.</p>`}
       ${!s.towers.length ? '<p class="mint">Build at least one tower to launch.</p>' : ''}`}
    </section>`;
}

export function rail(s, map, selected, pending, live, score) {
  if (live) return `<section class="combat">
    ${row('In combat', '<span id="elapsed"></span>')}
    <h2>${columnName(s)}</h2>
    <p>Keep the raiders away from the Core.</p>
    <div class="comparison"><div>Destroyed<strong id="kills"></strong></div><div>Through<strong id="leaks"></strong></div></div>
    <p id="breaches" class="coral"></p>
    <h3>Component triggers</h3><div id="triggers"></div>
    <p class="hint">Stop the wave to change your defence.</p>
  </section>`;
  return (s.complete || s.draft ? debrief(s, score) : '') +
    (s.config.build ? workshop(s) : discovery(s)) +
    (s.complete || s.draft ? '' : inspector(s, map, selected, pending)) +
    `<section class="strip">${s.config.build ? `
      <button data-do="clear" ${s.towers.some(t => t.parts.length) && !s.complete ? '' : 'disabled'}>Strip parts</button>
      <button data-do="reset" ${s.towers.length && !s.complete ? '' : 'disabled'}>Clear sites</button>` :
      `<button data-do="known">Discoveries (${s.known.length})</button>
       <button data-do="draw">Restart with new draws</button>`}
    </section>`;
}

export function updateLive(root, b) {
  root.querySelector('#elapsed').textContent = (b.tick / 20).toFixed(1) + 's';
  root.querySelector('#kills').textContent = b.kills;
  root.querySelector('#leaks').textContent = b.leaks;
  root.querySelector('#breaches').textContent = leaked(b.escaped);
  root.querySelector('#triggers').innerHTML = readout(b.stats, b.links?.length);
}

export function gallery(s) {
  return `<p>Pick a pair for this island or use Load demo island to see it on a hand-picked field. Each new setup starts fresh.</p>
    <div class="collection">${builds.map((item, i) => {
      const f = family(item.family);
      return `<button data-do="build" data-id="${item.id}" aria-pressed="${s.config.build === item.id}">
        ${mast(f.color, f.id)}
        <span><small>${pad(i + 1)} · ${f.name}</small><strong>${item.name}</strong>
          <small>${item.parts.map(id => part(id).name).join(' + ')}</small>
        </span>
      </button>`;
    }).join('')}</div>`;
}

export function rulebook(s) {
  return `<p>Start a six-wave discovery run on this island. Earn parts, fit individual towers and keep discoveries between waves.</p>
    <div class="choices">${modes.map(m =>
      `<button data-do="pick-mode" data-id="${m.id}" aria-pressed="${s.mode === m.id}">
       <strong>${m.name}</strong><small>${m.description}</small></button>`).join('')}</div>`;
}

function knownPart(id, s) {
  const item = part(id);
  return `<span class="component"><strong>${item.name}</strong>
    <small>${family(item.family).name} · ${description(item, s)}</small>
  </span>`;
}

export function discoveries(s) {
  return s.known.length ?
    `<p>Choose a tower to install its parts. Fit up to three per tower. You can use each discovery on every copy.</p>
      <div class="choices">${s.known.map(id => knownPart(id, s)).join('')}</div>` :
    '<p>Survive a wave to earn your first choice.</p>';
}

export function draft(s, score) {
  const completed = score?.completed;
  const hosts = new Map();
  for (const t of s.towers) hosts.set(t.family, (hosts.get(t.family) ?? 0) + 1);
  const defence = [...hosts].map(([id, n]) => family(id).name + ' ×' + n).join(', ');
  return `${recap(score)}
    <p class="gold">Wave ${s.wave} · ${s.hp} HP · ${s.scrap} Scrap · ${defence}</p>
    ${completed?.length ? `<p class="mint">Ready to fit · ${completed.map(id => part(id).name).join(' + ')}</p>` : ''}
    <p>Choose a discovery, then select a tower to fit it. You can use each design on future towers too.</p>
    ${manifest(s)}
    ${wires(s)}
    <div class="cards">${offers(s).map((offer, index) =>
      `<button data-do="choose" data-id="${index}">
      <span class="label">${offer.delayed ? 'Delayed' : 'Discovery'} ${pad(index + 1)}</span>
      <strong>${offer.name}</strong><small>${offer.description}</small>
      ${offer.parts.map(id => knownPart(id, s)).join('')}
      </button>`).join('')}</div>
    <div class="group"><button data-do="choose" data-id="-1">Skip discovery</button>
    <button data-do="close">Inspect island</button></div>`;
}

export function fieldGuide() {
  return `<div class="manual">
    <h3>Hold the island</h3>
    <p>Two roads meet at your Core. Spend Scrap on towers at numbered sites to catch the raiders before they reach it. A site changes how its tower fights.</p>
    <h3>Workshop</h3>
    <p>Test one encounter with a prepared pair. Select your tower to change its parts. Compare Core health against the same defence without parts. Undo restores a choice, Retry restores the original setup.</p>
    <h3>Discovery run</h3>
    <p>Hold for six waves. Build up to two towers before wave one. A clear pays ${INCOME} Scrap. Choose a discovery and fit it to a compatible tower. Your Forge remembers the design for every copy bought this run.</p>
    <h3>Switchboard</h3>
    <p>Fit a source on one tower and its receiver on a different tower. Each source activation can send a pulse to the nearest equipped receiver. Copies share a 0.6s cooldown. A receiver needs a target or an active reload.</p>
    <h3>Supplier clues</h3>
    <p>In generation 5, one weapon in each pair has three parts in the draw. The other has only one. After wave two, learn which of each pair has three. After wave three, see all four well-stocked families. You may still miss a part.</p>
    <h3>Controls</h3>
    <p>Tap a numbered site to preview. Tap the site name for the full list or cycle with ‹ and ›. Only Confirm build spends Scrap. Tab to the island and use the arrows to cycle sites. Escape cancels. Space launches, pauses or resumes when a button is not focused.</p>
    <h3>Site effects</h3>
    ${terrain.map(t => `<p><b class="gold">${t.name}</b> · ${t.description}</p>`).join('')}
    </div>`;
}

export function bestiary(s) {
  return `<div class="manual"><h3>Wave ${waveOf(s)} · ${columnName(s)}</h3>
    ${threats(s).map(e => `<p><b style="color:${e.color}">${e.glyph} ${e.name} ×${e.n}</b> · ${foeDescription(e.id, s.config.build ? 1 : s.config.version, waveOf(s))}</p>`).join('')}
    </div>`;
}

export function settings(s) {
  return `<p>Island ${s.seed} · Army ${s.army} · Draw ${s.draw}</p>
    <div class="choices">
      <button data-do="retry">Retry same setup</button>
      <button data-do="island">New island</button>
      <h3>Try a decision</h3>
      <p>Take over a recorded run at the Forge or before the last wave. This replaces your discovery run.</p>
      <div class="group">
        <button data-do="try" data-id="retort">Retort · Wave 3</button>
        <button data-do="try" data-id="skipper">Skipper · Wave 3</button>
      </div>
      <div class="group">
        <button data-do="try" data-id="switchboard">Kiln wire · Wave 6</button>
        <button data-do="try" data-id="lanterns">Lanterns · Wave 6</button>
      </div>
      ${LATEST > 1 ? `<label>Rules version <select id="version">${Array.from({ length: LATEST }, (_, i) =>
        `<option value="${i + 1}" ${s.config.version === i + 1 ? 'selected' : ''}>Generation ${i + 1}</option>`).join('')}</select></label>
        <p>Changing version restarts the same setup. The draw rules below only affect discovery runs.</p>
        <div class="manual">
          <h3>Combat changes</h3>
          <p>From v2, Carbon brush needs a different weapon and Mordant leaves a trail. From v3, Old debts can inherit earlier wounds and Rupture seal can reignite a trail.</p>
          <h3>Discovery draws</h3>
          ${Array.from({ length: LATEST }, (_, i) => `<p><b class="mint">v${i + 1}</b> · ${ruleText(i + 1)}</p>`).join('')}
        </div>` : ''}
      <a href="./?classic=1">Play The Crossing ↗</a>
      <a href="./rosters/">Earlier roster trials ↗</a>
    </div>`;
}
