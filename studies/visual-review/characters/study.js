/* global document,matchMedia,innerWidth,innerHeight,requestAnimationFrame,performance,addEventListener */
import { TICK_HZ, ENEMY } from '@ascii-defense/engine';
import { sample, duration, first, last } from './reel';
import { stage } from './render';
import { cast, guidePose } from './cast';

const $ = (s) => document.querySelector(s);
const field = stage($('#field'));
const guide = Object.keys(cast).map((kind) => {
  const node = document.createElement('div');
  node.className = 'portrait';
  const [ink, caption] = cast[kind];
  node.style.setProperty('--ink', ink);
  node.innerHTML =
    '<pre aria-hidden="true"></pre><div><b>' + ENEMY[kind].name + '</b><small>' + caption + '</small></div>';
  $('aside').append(node);
  return { kind, pre: node.querySelector('pre') };
});
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let white = false,
  dusk = true,
  speed = 1,
  time = (338 - first) / TICK_HZ;
const markers = [...document.querySelectorAll('[data-tick]')];
function draw() {
  const tick = Math.min(first + time * TICK_HZ, last - 0.001);
  const frame = sample(tick);
  field.draw(frame, (tick * 1000) / TICK_HZ, white, dusk);
  for (const { kind, pre } of guide) {
    const rows = guidePose(kind, frame.enemies);
    const text = rows.map((line) => line.padStart(Math.floor((11 + line.length) / 2))).join('\n');
    if (pre.textContent !== text) pre.textContent = text;
  }
  $('#scrub').value = time;
  $('#time').textContent = time.toFixed(1) + 's';
}
function fit() {
  const width = Math.max(740, Math.min(884, innerWidth >= 981 ? innerWidth - 296 : innerWidth));
  const height =
    innerHeight > innerWidth
      ? Math.min(755, Math.max(620, innerHeight - 425))
      : Math.max(658, Math.min(705, innerHeight - 115));
  field.fit(width, height);
  draw();
}
function refresh() {
  for (const [id, value] of Object.entries({ white, colour: !white, day: !dusk, dusk })) {
    $('#' + id).setAttribute('aria-pressed', String(value));
  }
  document.body.classList.toggle('white', white);
  $('#run').textContent = playing ? 'Pause' : 'Play';
  $('#speed').textContent = speed + '×';
  draw();
}
function seek(seconds) {
  playing = false;
  time = seconds;
  refresh();
}
$('#scrub').max = duration;
$('#scrub').oninput = (e) => seek(Number(e.target.value));
for (const btn of markers) btn.onclick = () => seek((Number(btn.dataset.tick) - first) / TICK_HZ);
$('#run').onclick = () => {
  playing = !playing;
  refresh();
};
$('#speed').onclick = () => {
  speed = speed === 1 ? 0.5 : speed === 0.5 ? 2 : 1;
  refresh();
};
for (const key of ['white', 'colour'])
  $('#' + key).onclick = () => {
    white = key === 'white';
    refresh();
  };
for (const key of ['dusk', 'day'])
  $('#' + key).onclick = () => {
    dusk = key === 'dusk';
    refresh();
  };
addEventListener('resize', fit);
fit();
refresh();
let then = performance.now();
function animate(now) {
  if (playing && !document.hidden) {
    time = (time + (Math.min(100, now - then) * speed) / 1000) % duration;
    draw();
  }
  then = now;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
