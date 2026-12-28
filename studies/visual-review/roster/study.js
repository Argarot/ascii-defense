/* global document,location,matchMedia,requestAnimationFrame,addEventListener,innerWidth,innerHeight,performance */
import { TICK_HZ, ENEMY } from '@ascii-defense/engine';
import { StudyView } from '../../../packages/view/src/crossing/study/StudyView';
import { enemyPortrait, headingRows, glyphImage } from '@ascii-defense/view';
import { stance } from '../../../packages/view/src/crossing/traffic';
import { first, last, sample, island, duration } from './film';
import { inks, Typesetter, creatures, portrait } from './ink';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const labels = {
  brood: ['Brood', 'Legs, wings and shells. The lime centipede opens at the bend.'],
  foundry: ['Foundry', 'Tracks, freight cars and pistons. Shields enclose the chassis.'],
  cipher: ['Cipher', 'Walking symbols. Watch for the drummer’s ! and the heavy’s #.'],
  live: ['Current', 'The seven enemy sprites from the playable game.'],
};
const actions = {
  scout: 'Fast in packs',
  guard: 'Shield recharge',
  heavy: 'Heavy armour',
  carrier: 'Spills Scouts',
  hinge: 'Opens at turns',
  courser: 'Break its sprint',
  drummer: 'Speeds allies',
};
const modeAtLink = () => (Object.hasOwn(labels, location.hash.slice(1)) ? location.hash.slice(1) : 'brood');
let mode = modeAtLink(),
  speed = 1,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const turn = (Number($('[data-tick]').dataset.tick) - first) / TICK_HZ;
const startTurn = turn - 1.05,
  endTurn = turn + 1.13;
let time = startTurn,
  looping = false;
const field = $('#field');
const view = new StudyView(field, island);
const page = new Typesetter();
const logo = glyphImage(headingRows('ASCII Defence'), 0x8af0d6);
$('#logo').innerHTML = `<img alt="ASCII Defence" src="${logo.url}">`;
const swatches = Object.keys(inks).map((kind) => {
  const node = document.createElement('div');
  node.className = 'unit';
  node.innerHTML = `<canvas width="156" height="105" aria-hidden="true"></canvas><div><b>${ENEMY[kind].name}</b><small>${actions[kind]}</small></div>`;
  $('.roster').append(node);
  const ctx = node.querySelector('canvas').getContext('2d');
  const live = document.createElement('img');
  live.src = enemyPortrait(kind).url;
  live.onload = () => {
    if (mode === 'live') drawLegend();
  };
  return { kind, node, ctx, live };
});

function drawLegend() {
  for (const { kind, node, ctx, live } of swatches) {
    node.style.setProperty('--ink', mode === 'live' ? '#ebf5ff' : '#' + inks[kind].toString(16));
    ctx.clearRect(0, 0, 156, 105);
    if (mode === 'live') {
      ctx.imageSmoothingEnabled = false;
      if (live.complete) ctx.drawImage(live, 24, 7, 108, 90);
    } else {
      portrait(page, mode, kind, 0);
      page.key(ctx);
    }
  }
}

// Use the shipping camera, terrain, tower and fire passes. All variants read
// the same recording. Only the walkers are typeset differently for the proof.
const fire = view.traffic.draw.bind(view.traffic);
view.traffic.draw = (world, map, bodies, shots, tips, ms, tick, ...rest) => {
  if (mode === 'live') return fire(world, map, bodies, shots, tips, ms, tick, ...rest);
  // Preserve hits at the current animated target, even when the normal
  // character pass is skipped. Keep the simulation fully independent.
  if (tick < view.traffic.lastTick) {
    view.traffic.ends.clear();
    view.traffic.launches.clear();
  }
  view.traffic.lastTick = tick;
  for (const b of bodies) view.traffic.ends.set(b.id, stance(map, b));
  fire(world, map, [], shots, tips, ms, tick, ...rest);
  creatures(page, mode, world, bodies, ms);
  page.print(world);
};
function draw() {
  const tick = first + Math.min(time * TICK_HZ, last - first - 0.001);
  const f = sample(tick);
  const ms = (tick * 1000) / TICK_HZ;
  view.render(f, ms);
  $('#time').textContent = time.toFixed(1) + 's';
  $('#scrub').value = time;
}
function fit() {
  // Crop the edges of the ordinary Fit view. No zoom or per-enemy scaling.
  const w = Math.max(740, Math.min(884, innerWidth >= 981 ? innerWidth - 296 : innerWidth));
  const h =
    innerHeight > innerWidth
      ? Math.min(755, Math.max(620, innerHeight - 425))
      : Math.max(658, Math.min(705, innerHeight - 115));
  view.resize(w, h);
  field.style.width = w + 'px';
  field.style.height = h + 'px';
  draw();
}
function style(next) {
  mode = next;
  for (const button of all('[data-mode]'))
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  $('#title').textContent = labels[mode][0];
  $('#idea').textContent = labels[mode][1];
  drawLegend();
  draw();
}
function pause(value) {
  playing = !value;
  $('#run').textContent = value ? 'Play' : 'Pause';
  $('#run').setAttribute('aria-label', value ? 'Play animation' : 'Pause animation');
}
function loopTurn(on) {
  looping = on;
  $('#loop').setAttribute('aria-pressed', String(on));
}
$('#loop').onclick = () => {
  loopTurn(!looping);
  if (looping) {
    time = startTurn;
    pause(false);
    draw();
  }
};
function jump(seconds) {
  loopTurn(false);
  pause(true);
  time = Math.min(duration, Math.max(0, seconds));
  draw();
}
for (const b of all('[data-mode]')) b.onclick = () => style(b.dataset.mode);
for (const b of all('[data-tick]')) b.onclick = () => jump((Number(b.dataset.tick) - first) / TICK_HZ);
$('#run').onclick = () => pause(playing);
$('#speed').onclick = () => {
  speed = speed === 1 ? 0.5 : speed === 0.5 ? 2 : 1;
  $('#speed').textContent = speed + '×';
};
$('#mono').onclick = () =>
  $('#mono').setAttribute('aria-pressed', String(document.body.classList.toggle('mono')));
$('#scrub').max = duration;
$('#scrub').oninput = (e) => jump(Number(e.target.value));
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  const key = event.key.toLowerCase();
  const name = { a: 'brood', b: 'foundry', c: 'cipher', o: 'live' }[key];
  if (name) style(name);
  if (key === ' ' && !event.target.closest('button,input')) {
    event.preventDefault();
    pause(playing);
  }
});
addEventListener('hashchange', () => style(modeAtLink()));
addEventListener('resize', fit);
fit();
style(mode);
pause(!playing);
let previous = performance.now();
function animate(now) {
  if (playing && !document.hidden) {
    time = (time + Math.min(100, now - previous) * 0.001 * speed) % duration;
    if (looping && time >= endTurn) time = startTurn + (time - endTurn);
    draw();
  }
  previous = now;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
