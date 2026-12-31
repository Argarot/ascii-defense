/* global window, document, location, requestAnimationFrame, navigator, performance, history, crypto */
import games from './games.mjs';
import { alternate, editions } from './editions.mjs';
import variants from './evidence/variants.json';
import samples from './evidence/examples.json';
import { health, waves, resolve, encode, decode } from './run.mjs';

const el = (id) => document.getElementById(id);
const put = (id, copy) => {
  el(id).textContent = copy;
};
const button = (box, label, fn, cls = '') => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = label;
  b.onclick = fn;
  box.append(b);
  return b;
};
function span(dest, label) {
  const s = document.createElement('span');
  s.textContent = label;
  dest.append(s);
  return s;
}
const newSeed = () => (crypto.getRandomValues(new Uint32Array(1))[0] % 999999) + 1;
const ctx = el('screen').getContext('2d');
function field(context, game, frame) {
  context.save();
  context.setTransform(context.canvas.width / 640, 0, 0, context.canvas.height / 400, 0, 0);
  context.clearRect(0, 0, 640, 400);
  game.draw(context, frame);
  context.restore();
}

let game,
  g,
  map,
  deal,
  target = [],
  records = [],
  selected,
  active,
  saved,
  playing = false,
  cursor = 0,
  preview,
  handle;
const path = () => records.map((r) => r.id);
const life = () => Math.max(0, health - records.reduce((s, r) => s + r.damage, 0));
const complete = () => life() === 0 || records.length === waves;

function catalog() {
  playing = false;
  active = null;
  game = null;
  el('catalog').hidden = false;
  el('trial').hidden = el('home').hidden = true;
  document.documentElement.style.removeProperty('--accent');
  put('alert', '');
  window.scrollTo(0, 0);
}
function openGame(model, seed = newSeed(), draw = newSeed(), route = []) {
  playing = false;
  active = null;
  saved = null;
  preview = null;
  game = model;
  map = seed;
  deal = draw;
  target = route;
  g = game.create(map, deal);
  records = [];
  document.documentElement.style.setProperty('--accent', game.color);
  el('catalog').hidden = true;
  el('trial').hidden = el('home').hidden = false;
  put('title', game.title);
  const other = alternate(game);
  el('edition').hidden = !other;
  const change = {
    garden2: 'Weather changes the strength of nearby and distant hits. Check the forecast.',
    foundry2: 'An intact Kite breaks free on the first grab. Hit it before the jaws close.',
    wildcard2: 'Wave one teaches ink and splash on a smaller shipment. Other waves are unchanged.',
  }[game.id];
  el('variant').hidden = !change;
  put('variant', change || '');
  if (other) {
    put('edition', change ? 'Original rules' : 'Try revised rules');
    el('edition').onclick = () =>
      openGame(other, map, deal, target.length > records.length ? target : path());
  }
  put('seeds', 'Island ' + map + '  /  Draw ' + deal);
  put('guide', game.guide);
  put('copy', 'Copy run');
  el('examples').replaceChildren();
  const captions = {
    informed: 'Planned build',
    first: 'First offer',
    fixed: 'Fixed list',
    loss: 'Lost run',
    counter: 'Fixed on loss',
    redraw: 'Planned island, new draw',
  };
  for (const [k, v] of Object.entries(samples[game.id] ?? variants[game.id])) {
    button(el('examples'), captions[k], () => load(v.code));
  }
  el('recordings').open = false;
  el('parts').open = false;
  refresh();
  window.scrollTo(0, 0);
}
// Keep a shareable replay when changing models or branching. No saved game.
function bookmark() {
  const ids = target.length > records.length ? target : path();
  const digits = ids.map((id, i) => ({
    index: 1 + g.offer(ids.slice(0, i)).choices.findIndex((c) => c.id === id),
  }));
  const hash = '#' + encode(game, map, deal, digits);
  if (location.hash !== hash) history.replaceState(null, '', hash);
}
function load(code) {
  try {
    const r = decode(editions, code);
    openGame(r.game, r.map, r.deal, r.path);
  } catch (err) {
    catalog();
    put('alert', err.message);
  }
}

function hud() {
  const n = records.length;
  put('wave', complete() ? 'Wave ' + n + ' / ' + waves : 'Wave ' + (n + 1) + ' / ' + waves);
  put('core', 'Core ' + life() + ' / ' + health);
  el('pips').replaceChildren();
  for (let i = 0; i < waves; i++)
    span(el('pips'), '').className = i < n ? 'done' : i === n && !complete() ? 'active' : '';
  el('undo').disabled = !n || !!active;
  el('kit').replaceChildren();
  const bought = active && !active.replay ? [...records, active.r] : records;
  el('parts').hidden = bought.length === 0;
  el('effects').replaceChildren();
  for (const [i, r] of bought.entries()) {
    const c = g.offer(bought.slice(0, i).map((x) => x.id)).choices.find((x) => x.id === r.id);
    const name = document.createElement('b'),
      detail = document.createElement('p');
    name.textContent = i + 1 + ' · ' + c.name;
    detail.textContent = c.desc;
    el('effects').append(name, detail);
  }
  if (!n) span(el('kit'), 'No purchases yet');
  records.forEach((r, i) => span(el('kit'), i + 1 + ' · ' + r.name));
  put('code', encode(game, map, deal, records));
  put('copy', 'Copy run');
  const last = records.at(-1);
  put(
    'data',
    records
      .map(
        (r, i) =>
          'W' +
          (i + 1) +
          '   ' +
          r.name +
          '   −' +
          r.damage +
          ' HP   ·   ' +
          r.kills +
          '/' +
          r.spawned +
          ' stopped',
      )
      .join('\n') || 'Launch the first wave to record a result.',
  );
  put(
    'stats',
    last
      ? 'W' +
          n +
          ' · −' +
          last.damage +
          ' HP · ' +
          Object.entries(last.stats)
            .map(([k, v]) => k + ' ' + v)
            .join('   ·   ')
      : '',
  );
}
function previewPick(id) {
  const r = resolve(g, path(), id, true);
  preview = r.frames[0];
  field(ctx, game, preview);
  put('status', 'Preview · ' + r.name);
  put('time', '');
  el('timeline').disabled = true;
  el('timeline').value = 0;
}
function refresh(pending = null) {
  bookmark();
  el('choices').hidden = false;
  hud();
  const next = records.length;
  const finished = complete();
  selected = null;
  el('choices').replaceChildren();
  el('win').hidden = !finished;
  el('forecast').hidden = finished;
  el('start').disabled = !finished;
  el('end').disabled = true;
  el('pause').disabled = !saved;
  el('timeline').disabled = !saved;
  put('pause', 'Replay');
  if (saved) {
    cursor = saved.frames.length - 1;
    paint(saved);
    put('status', 'Wave ' + next + ' · ' + (saved.damage ? '−' + saved.damage + ' Core HP' : 'no leaks'));
  }
  if (finished) {
    put('stage', life() ? 'All six waves survived' : 'Defence breached');
    put(
      'win',
      life()
        ? life() === health
          ? 'Perfect hold'
          : 'Core held with ' + life() + ' HP'
        : 'Core fell on wave ' + next,
    );
    put('hint', 'Rewind a pick to change the build, or try the same island with a different draw.');
    put('start', 'Retry this run');
    return;
  }
  const { choices, forecast } = g.offer(path());
  put('stage', next ? 'Draft ' + next + ' of 5  /  Choose one' : 'Choose a starting layout');
  put('forecast', forecast);
  put(
    'hint',
    next ? 'Each pick lasts for the rest of this run.' : 'Select a layout for a preview, then launch.',
  );
  put('start', next ? 'Choose a part' : 'Choose a layout');
  const follow = target[next];
  for (const [i, c] of choices.entries()) {
    const b = button(
      el('choices'),
      '',
      () => {
        if (active) return;
        selected = c.id;
        for (const o of el('choices').children) o.setAttribute('aria-pressed', String(o === b));
        el('start').disabled = false;
        put('start', 'Launch wave ' + (next + 1) + '  →');
        if (follow)
          put(
            'hint',
            selected === follow
              ? 'Recorded pick selected.'
              : 'Launching this pick will branch from the recorded run.',
          );
        previewPick(c.id);
      },
      'choice',
    );
    b.setAttribute('aria-pressed', 'false');
    b.dataset.id = c.id;
    span(b, i + 1 + '  ' + c.name + (c.id === follow ? '  ◆' : ''));
    const small = document.createElement('small');
    small.textContent = c.desc;
    b.append(small);
  }
  if (!next) previewPick(choices[0].id);
  const chosen = pending ?? follow;
  if (chosen) el('choices').children[choices.findIndex((c) => c.id === chosen)].click();
}
function paint(run) {
  const index = Math.floor(cursor);
  const current = run.frames[index];
  if (active) {
    const previous = active.replay ? records.slice(0, -1) : records;
    const hp = previous.reduce((n, r) => n - r.damage, health);
    put('core', 'Core ' + Math.max(0, hp - current.damage) + ' / ' + health);
  }
  field(ctx, game, current);
  el('timeline').max = run.frames.length - 1;
  el('timeline').value = index;
  put('time', (index / 20).toFixed(1) + ' / ' + ((run.frames.length - 1) / 20).toFixed(1) + 's');
}
function startAnimation(r, replay = false) {
  active = { r, replay };
  cursor = 0;
  playing = true;
  preview = null;
  for (const b of el('choices').children) b.disabled = true;
  hud();
  if (!replay) {
    if (!records.length) el('kit').replaceChildren();
    span(el('kit'), records.length + 1 + ' · ' + r.name);
    put('stage', 'Equipped  /  ' + r.name);
    put('hint', 'Finish wave jumps to the outcome. No extra purchases are made.');
  } else {
    put('wave', 'Wave ' + records.length + ' / ' + waves);
    put('stage', 'Replay  /  ' + r.name);
    el('forecast').hidden = false;
    el('win').hidden = true;
    el('choices').hidden = true;
    put('forecast', r.forecast);
    put('hint', 'Reviewing the previous wave. Your next selection is preserved.');
  }
  put('status', replay ? 'Replaying · ' + r.name : 'In battle · ' + r.name);
  put('pause', 'Pause');
  el('start').disabled = true;
  el('timeline').disabled = el('pause').disabled = el('end').disabled = false;
  paint(r);
  el('battle').scrollIntoView({ block: 'nearest' });
  if (window.innerWidth <= 770) el('battleTitle').scrollIntoView({ block: 'start' });
  handle = performance.now();
}
function finish() {
  if (!active) return;
  const { r, replay } = active;
  saved = r;
  if (!replay) {
    const { frames, ...stats } = r;
    if (!frames.length) throw Error('Missing wave');
    records.push(stats);
  }
  active = null;
  playing = false;
  refresh(replay ? selected : null);
}
function pause() {
  if (!active) return;
  playing = false;
  put('pause', 'Resume');
}
function frame(now) {
  if (active && playing) {
    cursor = Math.min(
      active.r.frames.length - 1,
      cursor + Math.max(0, Math.min(150, now - handle)) * 0.02 * Number(el('speed').value),
    );
    if (cursor >= active.r.frames.length - 1) finish();
    else paint(active.r);
  }
  handle = now;
  requestAnimationFrame(frame);
}
function rewind() {
  if (active || !records.length) return;
  target = [];
  records.pop();
  const ids = path();
  saved = ids.length ? resolve(g, ids.slice(0, -1), ids.at(-1), true) : null;
  refresh();
}
el('start').onclick = () => {
  if (active) return;
  if (complete()) return openGame(game, map, deal);
  if (selected == null) return;
  if (selected !== target[records.length]) target = [];
  startAnimation(resolve(g, path(), selected, true));
};
el('pause').onclick = () => {
  if (!active && saved) startAnimation(saved, true);
  else if (playing) pause();
  else if (active) {
    playing = true;
    put('pause', 'Pause');
  }
};
el('timeline').oninput = (e) => {
  const value = +e.target.value;
  if (!active && saved) startAnimation(saved, true);
  if (active) {
    pause();
    cursor = value;
    paint(active.r);
  }
};
el('end').onclick = finish;
el('undo').onclick = rewind;
el('retry').onclick = () => openGame(game, map, deal);
el('redraw').onclick = () => openGame(game, map, newSeed());
el('shuffle').onclick = () => openGame(game);
el('home').onclick = el('logo').onclick = () => {
  catalog();
  if (location.hash) history.replaceState(null, '', location.href.split('#')[0]);
};
el('load').onsubmit = (e) => {
  e.preventDefault();
  load(el('entry').value.split('#').at(-1));
};
el('copy').onclick = async () => {
  const code = el('code').textContent;
  try {
    await navigator.clipboard.writeText(code);
    put('copy', 'Copied');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(el('code'));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    put('copy', 'Select & copy');
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
document.addEventListener('keydown', (e) => {
  if (!game || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,select')) return;
  if (!active && /^[1-4]$/.test(e.key)) el('choices').children[+e.key - 1]?.click();
  if (e.key === 'Escape' && active) pause();
});

for (const [i, m] of games.entries()) {
  const b = button(el('cards'), '', () => openGame(m), 'card');
  b.style.setProperty('--accent', m.color);
  b.dataset.game = m.id;
  const art = document.createElement('canvas');
  art.width = 640;
  art.height = 400;
  art.setAttribute('aria-hidden', 'true');
  b.append(art);
  const copy = span(b, '');
  copy.className = 'copy';
  span(copy, 'Trial 0' + (i + 1) + '   ↗').className = 'tag';
  const name = document.createElement('strong');
  name.textContent = m.title;
  copy.append(name);
  const pitch = document.createElement('small');
  pitch.textContent = m.pitch;
  copy.append(pitch);
  const g = m.create(7),
    picks = [];
  for (let j = 0; j < 4; j++) picks.push(m.pick(picks, g.offer(picks)));
  const frames = g.battle(picks, true).frames;
  field(art.getContext('2d'), m, frames[Math.floor(frames.length * 0.52)]);
}
el('download').hidden = location.protocol === 'file:';
window.onhashchange = () => (location.hash ? load(location.hash.slice(1)) : catalog());
window.onhashchange();
requestAnimationFrame(frame);
