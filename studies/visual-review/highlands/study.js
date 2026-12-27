/* global document, addEventListener, requestAnimationFrame, location, URLSearchParams, matchMedia, performance */
import { TICK_HZ } from '@ascii-defense/engine';
import { GW, GH } from '../../../packages/view/src/crossing/glyphs';
import { stage } from '../characters/render';
import { sample, first, duration } from '../characters/reel';
import { hills } from './land';
import { renderer } from './scene';
import { treatments } from './landforms';

const $ = (q) => document.querySelector(q);
const canvas = $('canvas'),
  play = $('#play'),
  scrub = $('input');
const player = stage(canvas),
  { view } = player,
  base = view.land;
view.bounds.y -= 38;
view.bounds.h += 48;
const scene = renderer(player, base);
const params = new URLSearchParams(location.search);
const finalPass = params.has('final');
let joined = finalPass && !params.has('separate');
const crops = {
  fit: null,
  peaks: finalPass ? [10, 10, 2.85, 0.95] : [10, 10, 3.35],
  grove: [6, 6, 2.9, 0.75], // Centre the upper shelf, clear of the exposed drop.
  bend: [11, 13, 2.25],
  shore: finalPass ? [10, 21, 2.55, 0.36] : [10, 22, 2.8],
};
const descriptions = finalPass
  ? treatments
  : { scree: 'Stone slabs', briar: 'Thorny briars', cracks: 'Open fissures' };
if (finalPass) {
  document.title = 'ASCII Defence · Ranges and hollows';
  $('header p').lastChild.textContent = ' TERRAIN III';
  $('header a').textContent = 'Previous ↗';
  $('header a').href = './';
  const toggle = document.createElement('button');
  toggle.id = 'joined';
  toggle.textContent = 'Joined';
  toggle.title = 'Combine rough sites into lower banks of debris or eroded hollows';
  $('header a').after(toggle);
  const labels = { mixed: 'Mixed', piles: 'Piles', pits: 'Pits' };
  const keys = Object.keys(labels);
  for (const b of document.querySelectorAll('[data-kind]')) {
    b.dataset.kind = keys.shift();
    b.textContent = labels[b.dataset.kind];
  }
  $('#relief').textContent = 'Edge cliffs';
  $('#relief').title = 'Move more cliffs towards the coast';
}
const choice = (key, options) => options.find((k) => k === params.get(key)) ?? options[0];
let look = choice('look', ['meadow', 'terrace', 'ruins']),
  kind = choice('rough', Object.keys(descriptions));
let camera = choice('camera', Object.keys(crops)),
  battle = params.has('combat'),
  focus = -1;
let raised = !finalPass || !params.has('inland'),
  grid = false,
  detail = true,
  time = 6000,
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now(),
  pointer;
const cache = new Map();
scrub.max = duration * 1000 - 1;

function draw() {
  const tick = first + (time * TICK_HZ) / 1000;
  let frame = sample(tick);
  if (!battle)
    frame = { ...frame, guns: [], shots: [], projectiles: [], enemies: [], relics: {}, foundations: [] };
  scene.draw(frame, (tick * 1000) / TICK_HZ, grid, focus);
  const p = base.sites[focus];
  const occupied =
    p && (frame.guns.some((g) => g.cell === p.id) || Object.values(frame.relics).includes(p.id));
  $('#tip').textContent = p
    ? `${Math.floor(p.x)}, ${Math.floor(p.y)} · ${occupied ? 'occupied' : p.terrain === 'rough' ? 'needs foundation' : p.terrain}`
    : 'Drag to pan · Tap a site to inspect';
  $('output').textContent = (time / 1000).toFixed(1) + 's';
  scrub.value = time;
}

const press = (b, active) => b.setAttribute('aria-pressed', String(active));
function update() {
  const close = view.scale > view.fit * 1.1;
  const density = detail && close ? 2 : 1;
  const key = [look, kind, density, raised, joined].join('-');
  let land = cache.get(key);
  if (!land) {
    // Keep only the recent comparisons, especially on tablets.
    while (cache.size >= 3) cache.delete(cache.keys().next().value);
    land = hills(base, look, kind, density, raised, false, joined);
    cache.set(key, land);
  }
  scene.set(land);
  for (const [id, value] of Object.entries({ camera, kind, look, scene: battle ? 'battle' : 'quiet' }))
    for (const b of document.querySelectorAll('[data-' + id + ']')) press(b, b.dataset[id] === value);
  press($('#build'), grid);
  press($('#relief'), raised);
  if (finalPass) press($('#joined'), joined);
  press($('#lod'), detail && close);
  $('#lod').disabled = !close;
  $('#lod').textContent = close ? 'Fine detail' : 'Zoom for detail';
  play.textContent = paused ? 'Play' : 'Pause';
  $('#caption').textContent = grid
    ? '+ Ready    # Needs foundation'
    : descriptions[kind] + (finalPass ? ' · Foundation required' : ' · Needs foundation');
  draw();
}
function aim(lens) {
  camera = lens;
  view.reset();
  const crop = crops[lens];
  if (crop) {
    const [x, y, zoom, height = 0] = crop;
    view.zoom(zoom, 0, 0);
    // Aim from a fixed point on the island. A direct link has no painted
    // landscape yet, and a change of biome must preserve the same crop.
    const [u, v] = base.world.screen([x + 0.5, y + 0.5, height]);
    view.pan(
      view.width / 2 - view.left - u * GW * view.scale,
      view.height / 2 - view.top - v * GH * view.scale,
    );
  }
  update();
}
function fit() {
  player.fit(canvas.parentNode.clientWidth, canvas.parentNode.clientHeight);
  aim(camera || 'fit');
}
const controls = {
  look: (v) => (look = v),
  kind: (v) => (kind = v),
  scene: (v) => (battle = v === 'battle'),
  joined: () => (joined = !joined),
  relief: () => (raised = !raised),
  build: () => (grid = !grid),
  lod: () => (detail = !detail),
  play: () => {
    paused = !paused;
    last = performance.now();
  },
};
for (const button of document.querySelectorAll('button')) {
  button.onclick = () => {
    if (button.dataset.camera) return aim(button.dataset.camera);
    const name = button.id || Object.keys(button.dataset)[0];
    controls[name](button.dataset[name]);
    update();
  };
}
scrub.oninput = () => {
  paused = true;
  time = Number(scrub.value);
  update();
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
};
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return;
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  if (!pointer.moved && Math.hypot(dx, dy) < 5) return;
  view.pan(dx, dy);
  camera = '';
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.moved = true;
  update();
};
canvas.onpointerup = (e) => {
  if (pointer?.id !== e.pointerId) return;
  if (!pointer.moved) {
    const rect = canvas.getBoundingClientRect();
    const id = scene.pick(e.clientX - rect.left, e.clientY - rect.top);
    focus = id === focus ? -1 : id;
    update();
  }
  pointer = null;
};
canvas.onpointercancel = () => {
  pointer = null;
};
function loop(now) {
  if (!paused && now - last >= 1000 / 60 - 1) {
    time = (time + Math.min(100, now - last)) % (duration * 1000);
    last = now;
    draw();
  }
  requestAnimationFrame(loop);
}
fit();
addEventListener('resize', fit);
requestAnimationFrame(loop);
