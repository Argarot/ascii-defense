/* global document,location,URLSearchParams,matchMedia,performance,requestAnimationFrame,addEventListener */
import { TICK_HZ as HZ } from '@ascii-defense/engine';
import { TOWERS } from '../../../packages/engine/src/crossing/towers';
import { GW, GH } from '../../../packages/view/src/crossing/glyphs';
import { stage } from '../characters/render';
import { hills } from '../highlands/land';
import { renderer } from '../highlands/scene';
import { replay, terrain } from './replay';
import { kinds, branchAt } from './models';
import { light } from './metal';
import { studyRelics, jewels, titles, benefit } from './relics';
import { display } from './gallery';
import { renderField, sparks } from './render';

const $ = (s) => document.querySelector(s);
const all = (q) => [...document.querySelectorAll(q)];
const { PI, min, max, round } = Math;
const params = new URLSearchParams(location.search);
const get = (name, choices) => choices.find((c) => params.get(name) === c) ?? choices[0];
const main = $('main'),
  canvas = $('#map');

const player = stage(canvas),
  { view } = player,
  base = view.land;
view.bounds.y -= 38;
view.bounds.h += 48;
let kind = get('tower', ['mortar', ...kinds]);
let jewel = get('relic', jewels);
let relics = params.has('relic') || params.get('bank') === 'relics';
let mode = get('view', ['field', 'lineup']),
  cam = get('camera', ['junction', 'fit', 'close']),
  look = get('look', ['meadow', 'terrace', 'ruins']);
const load = {};
const variant = TOWERS[kind].branches.find((b) => b.id === params.get('branch'));
if (variant) load[kind] = variant.id;
const state = {
  style: get('style', ['arc', 'forge']),
  live: !params.has('idle'),
  turn: !params.has('snap'),
  reel: replay(load),
  decorate: studyRelics,
  world: base.world,
  aim: (gun, tick, turn) => state.reel.pose(state.reel, gun, tick, turn),
};
const scene = renderer(player, base, (v, l) => renderField(v, l, state));
const cache = new Map();
const scrub = $('input');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let running = !reduced && !params.has('still'),
  rate = Number(get('rate', ['1', '0.5', '0.25'])),
  detail = !params.has('coarse');
let time = Number(params.get('t') ?? 3.22);
if (!Number.isFinite(time) || time < 0 || time >= state.reel.duration) time = 3.22;
let angle = 0;
const directions = ['East', 'South', 'West', 'North'];
const press = (b, v) => b.setAttribute('aria-pressed', String(v));
const selected = () => TOWERS[kind].branches.findIndex((b) => b.id === load[kind]) + 1;
const names = {
  gun: 'Gunner',
  mortar: 'Mortar',
  tesla: 'Tesla',
  missile: 'Missile',
  laser: 'Laser',
  frost: 'Frost',
};
const motion = {
  gun: 'Tracks targets',
  mortar: 'Fixed bearing',
  laser: 'Fixed bearing',
  tesla: 'Radial discharge',
  frost: 'Snow field',
  missile: 'Tracks targets',
};
const items = () => [{ name: 'Base', description: TOWERS[kind].description }, ...TOWERS[kind].branches];
function button(attr, value, label) {
  const b = document.createElement('button');
  b.dataset[attr] = value;
  b.textContent = label;
  return b;
}
for (const k of [...kinds, ...jewels]) {
  const b = jewels.includes(k) ? button('relic', k, titles[k]) : button('tower', k, names[k]);
  b.style.setProperty('--accent', '#' + light[k].toString(16).padStart(6, '0'));
  b.prepend(document.createElement('canvas'));
  $('nav').append(b);
}
function sources() {
  const frame = state.reel.sample(state.reel.first);
  return frame.guns.filter((gun) => gun.relics.includes(jewel));
}
function labels() {
  $('#parts').replaceChildren();
  $('#rack').replaceChildren();
  const lineup = relics
    ? jewels.map((key) => ({
        name: titles[key],
        description: benefit(key) + (key === 'range' ? '. Mortar gains blast radius.' : ' for adjacent towers.'),
      }))
    : items();
  if (relics) {
    for (const g of sources()) $('#parts').append(button('inspect', g.kind, names[g.kind] + ' ›'));
  }
  for (const [i, item] of lineup.entries()) {
    if (!relics) $('#parts').append(button('branch', i, item.name));
    const row = document.createElement('article'),
      frame = document.createElement('div'),
      title = document.createElement('small');
    title.textContent = relics ? '0' + (i + 1) + '  /  RELIC' : i ? 'II  /  ' + (i === 1 ? 'A' : 'B') : 'I  /  BASE';
    frame.append(document.createElement('canvas'), title);
    const b = relics ? button('relic', jewels[i], '') : button('branch', i, '');
    const strong = document.createElement('strong');
    strong.textContent = item.name === 'Base' ? names[kind] : item.name;
    const text = document.createElement('span');
    text.textContent = item.description;
    b.append(strong, text);
    row.append(frame, b);
    $('#rack').append(row);
  }
}
function icons() {
  main.dataset.bank = relics ? 'relics' : 'towers';
  for (const b of all('nav [data-relic]'))
    display(b.querySelector('canvas'), b.dataset.relic, 0, state.style, 2, 0, 1, true, true);
  for (const b of all('nav [data-tower]')) {
    const k = b.dataset.tower;
    const branch = TOWERS[k].branches.findIndex((a) => a.id === load[k]) + 1;
    display(b.querySelector('canvas'), k, branch, state.style, 2, 0, 1, true, true);
  }
}
function tick() {
  return state.reel.first + time * HZ;
}
function draw() {
  const { style, live, reel } = state;
  if (mode === 'lineup') {
    for (const [n, c] of all('#rack canvas').entries())
      display(c, relics ? jewels[n] : kind, n, style, detail ? 5 : 2,
        relics ? 0 : (angle * PI) / 2, time, !live);
  } else {
    const f = reel.sample(tick());
    state.frame = f;
    // Gunworks draws the relics, conduits and guns in one depth pass.
    // Leave the core and the infantry to the existing scene.
    const backdrop = {
      ...f, guns: [], relics: { haste: -1, power: -1, range: -1 },
      shots: [], projectiles: [], enemies: live ? f.enemies : [],
    };
    scene.draw(backdrop, (1000 * f.tick) / HZ, false, -1);
    sparks(view, state);
  }
  scrub.value = round(time * 1000);
  $('output').textContent = time.toFixed(2) + 's';
}
function locate() {
  view.reset();
  const frame = state.reel.sample(tick());
  const id = relics ? frame.relics[jewel] : frame.guns.find((g) => g.kind === kind).cell;
  const s = base.sites[id];
  if (cam === 'fit') return;
  const close = cam === 'close';
  const target = !close
    ? [12.55, 14.15, 0.5]
    : relics
      ? [s.x, s.y, 0.39]
      : [s.x - (kind === 'laser' ? 2.35 : 0), s.y + (kind === 'mortar' ? 1.08 : 0), 0.43];
  const aerial = kind === 'missile' || kind === 'mortar';
  const width = close ? (relics ? 255 : kind === 'laser' ? 345 : 275) : 653,
    height = close ? (relics ? 210 : aerial ? 246 : 196) : 368;
  const scale = min(view.width / width, view.height / height);
  view.zoom(max(1.05, scale / view.fit), 0, 0);
  const [u, v] = base.world.screen(target);
  view.pan(
    view.width / 2 - view.left - u * GW * view.scale,
    view.height / 2 - view.top - v * GH * view.scale,
  );
}
function terrainPass() {
  const level = cam === 'fit' ? 1 : 2;
  const key = look + level;
  if (!cache.has(key)) {
    if (cache.size >= 3) cache.delete(cache.keys().next().value);
    cache.set(key, hills(base, look, 'mixed', level, true, false, true, terrain));
  }
  scene.set(cache.get(key));
  state.density = cam === 'fit' || !detail ? 2 : 4;
}
function update(camera = false) {
  main.dataset.mode = mode;
  const bank = main.dataset.bank;
  state.focus = relics ? jewel : kind;
  if (mode === 'field') {
    if (camera) {
      player.fit($('#stage').clientWidth, $('#stage').clientHeight);
      locate();
    }
    terrainPass();
  }
  const props = { bank, relic: jewel, tower: kind, rate, cam, look, mode, branch: selected() };
  for (const [name, value] of Object.entries(props))
    for (const el of all('[data-' + name + ']'))
      if (el.tagName === 'BUTTON') press(el, el.dataset[name] === String(value));
  press($('#turn'), state.turn);
  press($('#idle'), !state.live);
  $('#detail').disabled = mode === 'field' && cam === 'fit';
  press($('#detail'), detail && !$('#detail').disabled);
  $('#play').textContent = running ? 'Pause' : 'Play';
  $('#shot').textContent =
    relics ? (mode === 'lineup' ? 'On map ›' : 'Next relic ›') : mode === 'lineup' ? 'Fire' : impactTime() !== undefined ? 'Impact ›' : 'Next shot ›';
  $('#shot').disabled =
    mode === 'field' && !relics &&
    !state.reel.tracks.get(state.reel.sample(tick()).guns.find((g) => g.kind === kind).cell).length;
  $('#method').textContent = relics ? 'Eight adjacent cells' : names[kind] + '  /  ' + motion[kind];
  const radial = kind === 'tesla' || kind === 'frost';
  $('#bearing').textContent = relics ? '8 cells' : radial ? '360°' : directions[angle];
  $('#left').disabled = $('#right').disabled = relics || radial;
  const frame = state.reel.sample(state.reel.first);
  const gun = frame.guns.find((g) => g.kind === kind);
  const links = gun.relics.map((k) => titles[k] + ' ' + benefit(k, kind === 'mortar'));
  $('#spec').textContent = relics
    ? titles[jewel] + ' ' + benefit(jewel) + (jewel === 'range' ? ' · Mortar gains blast radius' : '')
    : items()[selected()].description + (links.length ? ' · ' + links.join(' · ') : '');
  if (mode === 'field' && !camera &&
      (view.width !== $('#stage').clientWidth || view.height !== $('#stage').clientHeight)) {
    player.fit($('#stage').clientWidth, $('#stage').clientHeight);
    locate();
  }
  scrub.max = round(state.reel.duration * 1000) - 1;
  time = min(time, Number(scrub.max) / 1000);
  draw();
  last = performance.now();
}
function select(k) {
  kind = k;
  relics = false;
  labels();
  icons();
  if (mode === 'field') cam = 'close';
  update(true);
}
function choose(n) {
  const id = branchAt(kind, n);
  if (id) load[kind] = id;
  else delete load[kind];
  state.reel = replay(load);
  icons();
  update();
}
// Freeze the selected discharge, then offer the impact from the
// same volley. Scrubbing and branch changes can move both stops.
function stops() {
  const lag = kind === 'gun' ? 0.065 : kind === 'tesla' ? 0.13 : 0.1;
  return state.reel.events
    .filter((e) => e.kind === kind)
    .map((e) => {
      const t = (e.tick - state.reel.first) / HZ;
      return { fire: t + lag, hit: t + e.flight + (kind === 'gun' ? 0.162 : 0.193) };
    })
    .filter((s) => s.fire >= 0 && s.fire < state.reel.duration);
}
function impactTime() {
  if (running || !state.live) return;
  const selected = stops().find((s) => Math.abs(s.fire - time) < 0.001);
  if (selected && selected.hit < state.reel.duration) return selected.hit;
}
function inspectRelic(k) {
  jewel = k;
  relics = true;
  if (mode === 'field') cam = 'close';
  labels();
  icons();
  update(true);
}
function nextShot() {
  if (relics) {
    if (mode === 'lineup') {
      mode = 'field';
      inspectRelic(jewel);
    } else inspectRelic(jewels[(jewels.indexOf(jewel) + 1) % jewels.length]);
    return;
  }
  const hit = impactTime();
  state.live = true;
  if (mode === 'lineup') {
    time = 0;
    running = true;
  } else {
    const shots = stops();
    time = hit ?? shots.find((s) => s.fire > time + 0.015)?.fire ?? shots[0]?.fire ?? 0;
    running = false;
  }
  update();
}
const actions = {
  mode: (v) => {
    mode = v;
    update(true);
  },
  bank: (v) => {
    relics = v === 'relics';
    labels();
    icons();
    update(true);
  },
  relic: inspectRelic,
  inspect: select,
  look: (v) => {
    look = v;
    update();
  },
  cam: (v) => {
    cam = v;
    update(true);
  },
  rate: (v) => {
    rate = Number(v);
    update();
  },
  branch: (v) => choose(Number(v)),
  tower: select,
  idle: () => {
    state.live = !state.live;
    update();
  },
  turn: () => {
    state.turn = !state.turn;
    update();
  },
  detail: () => {
    detail = !detail;
    update();
  },
  play: () => {
    running = !running;
    update();
  },
  shot: nextShot,
  left: () => {
    angle = (angle + 3) % 4;
    update();
  },
  right: () => {
    angle = (angle + 1) % 4;
    update();
  },
};
main.onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const name = b.id || Object.keys(b.dataset)[0];
  actions[name](b.dataset[name]);
};
scrub.oninput = () => {
  time = Number(scrub.value) / 1000;
  running = false;
  update();
};
let drag;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0 };
};
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.distance += Math.hypot(dx, dy);
  if (drag.distance >= 4) {
    view.pan(dx, dy);
    draw();
  }
  drag.x = e.clientX;
  drag.y = e.clientY;
};
canvas.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.distance < 4) {
    const bounds = canvas.getBoundingClientRect();
    const k = scene.pick(e.clientX - bounds.x, e.clientY - bounds.y),
      g = state.frame.guns.find((g) => g.cell === k);
    const key = jewels.find((id) => state.frame.relics[id] === k);
    if (key) inspectRelic(key);
    else if (g) select(g.kind);
  }
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
let turnX;
$('#rack').onpointerdown = (e) => {
  if (e.target.tagName === 'CANVAS') {
    turnX = e.clientX;
    e.target.setPointerCapture(e.pointerId);
  }
};
$('#rack').onpointerup = (e) => {
  if (turnX !== undefined && Math.abs(e.clientX - turnX) > 24 && !relics && kind !== 'tesla' && kind !== 'frost') {
    if (e.clientX > turnX) actions.right();
    else actions.left();
  }
  turnX = undefined;
};
const resize = () => {
  icons();
  update(true);
};
addEventListener('resize', resize);
let last = performance.now();
function animate(now) {
  if (running && now - last >= 12) {
    time = (time + min(0.12, (now - last) / 1000) * rate) % state.reel.duration;
    last = now;
    draw();
  }
  requestAnimationFrame(animate);
}
labels();
resize();
requestAnimationFrame(animate);
