// One controller owns preview, playback and replay. All committed decisions go
// through the same validated action path as the headless research panels.
import './style.css';
import { builds, family, part } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { demos } from '../demos.mjs';
import { createBattle, step, finish } from '../simulation.mjs';
import { start, act, replay, decode, encode, atEditLimit } from '../replay.mjs';
import { render, siteAt } from './board.mjs';
import { listenForSelection } from './select.mjs';
import * as panels from './panels.mjs';

const freshSeed = () => (globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % 999999) + 1;
const defaultSetup = { ...demos.fold2, build: 'fold2', starter: 'fold' };
const frameMs = 1000 / 20;

export function mount(root) {
  const win = root.ownerDocument.defaultView;
  const doc = root.ownerDocument;
  const controller = new win.AbortController();
  const { signal } = controller;
  root.innerHTML = panels.shell;
  const $ = selector => root.querySelector(selector);
  const board = $('#board');
  const dialog = $('dialog');
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let noticeTimer;
  let frameId;
  let speed = 1;
  let status = 'ready';
  let selected = -1;
  let pending, s, map, battle, score;
  let time, partial;
  let effects = [];
  const tabs = new Map();
  let randomDiscovery;

  function toast(text) {
    const notice = $('.notice');
    win.clearTimeout(noticeTimer);
    notice.textContent = text;
    noticeTimer = win.setTimeout(() => { notice.textContent = ''; }, 3400);
  }

  function show(title, body, type = '') {
    if (clearTouches()) pick(-1);
    if (status === 'play') pause();
    dialog.className = type;
    dialog.innerHTML = `<div class="modal-header"><h2 id="sheet-title">${title}</h2>
      <button class="icon" data-do="close" aria-label="Close">×</button></div>
      <div class="sheet">${body}</div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function draft() {
    if (s.draft) show('Choose a discovery', panels.draft(s, score), 'wide');
  }

  function share() {
    const value = new win.URL(win.location.href);
    value.search = '';
    value.hash = encode(s);
    show('Share a run', `<p>The link restores your island, purchases and completed waves. A fight in progress opens at the start of that wave.</p>
      <div class="copy"><input id="url" aria-label="Link to current setup" readonly>
      <button data-do="copy" class="primary">Copy link</button></div>`);
    $('#url').value = value.href;
  }

  async function copy(button) {
    const field = $('#url');
    field.select();
    try {
      await win.navigator.clipboard.writeText(field.value);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Select link';
      if (!dialog.querySelector('.hint')) {
        dialog.querySelector('.sheet').insertAdjacentHTML('beforeend',
          '<p class="hint">Use the copy command on the selected link.</p>');
      }
    }
  }

  function paint() {
    const tower = s.towers.find(t => t.site === selected);
    const id = tower?.family ?? pending;
    const preview = status === 'ready' && !s.complete && !s.draft;
    render(board, battle, {
      selected: preview ? selected : -1,
      range: family(id).range,
      ghost: preview && selected >= 0 && !tower ? id : undefined,
      events: effects,
      now: battle.tick + partial / frameMs,
      reduced: reduced.matches,
    });
  }

  function restoreFocus(doKey, id) {
    if (!doKey) return;
    const target = [...root.querySelectorAll('button[data-do]')].find(b =>
      b.dataset.do === doKey && b.dataset.id === id && !b.disabled);
    target?.focus({ preventScroll: true });
  }

  function transport() {
    $('#transport').innerHTML = panels.transport(s, status, speed);
  }

  function drawUI() {
    const focus = doc.activeElement?.dataset;
    panels.hud(root, s, battle.hp);
    $('#rail').innerHTML = panels.rail(s, map, selected, pending, status !== 'ready', score);
    if (status !== 'ready') panels.updateLive(root, battle);
    transport();
    $('#manifest').innerHTML = panels.forecast(s);
    $('#location').textContent = map.name + ' · ' + s.seed + ' · v' + s.config.version;
    $('[data-do="run"]').setAttribute('aria-pressed', String(!s.config.build));
    $('[data-do="sandbox"]').setAttribute('aria-pressed', String(!!s.config.build));
    restoreFocus(focus?.do, focus?.id);
    paint();
  }

  function makeBattle(state, visual = true) {
    return createBattle({ ...state, wave: panels.waveOf(state), map,
      version: state.config.version, visual });
  }

  function summary(before, completed) {
    const { stats, kills, leaks, escaped } = completed;
    const result = {
      stats, kills, leaks, escaped, completed: before.project,
      wave: before.wave, lost: before.hp - completed.hp,
    };
    if (before.towers.some(t => t.parts.length)) {
      const stripped = before.towers.map(t => ({ ...t, parts: [] }));
      result.base = finish(makeBattle({ ...before, towers: stripped }, false));
    }
    if (before.links?.length) {
      result.unwired = finish(makeBattle({ ...before, links: [] }, false)).hp;
    }
    return result;
  }

  // Restoring a finished result also restores the matched comparison.
  function restoreSummary() {
    if (!s.complete && !s.draft) return;
    const before = replay(s.config, s.actions.slice(0, -1));
    return summary(before, finish(makeBattle(before, false)));
  }

  function ready() {
    win.cancelAnimationFrame(frameId);
    status = 'ready';
    partial = 0;
    effects = [];
    battle = makeBattle(s);
    drawUI();
  }

  function load(next, report) {
    if (dialog.open) dialog.close();
    win.clearTimeout(noticeTimer);
    $('.notice').textContent = '';
    clearTouches();
    map = island(next.seed);
    s = next;
    selected = s.config.build && s.towers.length ? s.towers[0].site : -1;
    pending = s.towers[0]?.family ?? s.starter;
    score = report ?? restoreSummary();
    ready();
  }

  function loadLink() {
    const { hash } = win.location;
    const stored = decode(hash);
    tabs.clear();
    randomDiscovery = !stored;
    load(stored ?? start(defaultSetup));
    if (s.draft) draft();
    if (/^#(?:forge|try\/|build\/)/.test(hash) && !stored) toast('Run link unavailable. Opened a fresh setup.');
  }

  function switchMode(sandbox) {
    if (!!s.config.build === sandbox) return;
    tabs.set(!sandbox, s);
    const build = sandbox ? builds[0].id : '';
    // The first trial island stays comparable. A new visit still gets fresh
    // offers. Switching back to a run, retrying and sharing retain its draw.
    const draw = !sandbox && randomDiscovery && !tabs.has(false) ? freshSeed() : s.draw;
    load(tabs.get(sandbox) ?? start({ ...s.config, build, draw }));
    if (s.draft) draft();
  }

  function chooseBuild(id) {
    if (!s.config.build) tabs.set(false, s);
    const build = builds.find(x => x.id === id);
    load(start({ ...s.config, starter: build.family, build: id }));
  }

  function cycleBuild(delta) {
    const index = builds.findIndex(b => b.id === s.config.build);
    chooseBuild(builds[(index + delta + builds.length) % builds.length].id);
  }

  function pick(site) {
    if (status !== 'ready' || s.complete || s.draft) return;
    selected = map.sites[site] ? site : -1;
    drawUI();
  }

  function navigate(delta) {
    const count = map.sites.length;
    pick(selected < 0 ? (delta > 0 ? 0 : count - 1) : (selected + delta + count) % count);
  }

  const clearTouches = listenForSelection(board,
    (x, y) => siteAt(board, map, x, y), pick, navigate, signal);

  function edit(action) {
    if (status !== 'ready') return;
    const next = act(s, action);
    if (next === s) {
      if (atEditLimit(s)) toast('Replay edit limit reached. Use Undo or Retry to make changes.');
      return;
    }
    const changed = action[0];
    if (changed === 'choose') {
      const added = [...next.known.filter(id => !s.known.includes(id)), ...(score?.completed ?? [])];
      const hosts = added.map(id => part(id).family);
      const wire = next.links?.find(link => added.includes(link.receiver));
      const sources = wire ? s.towers.filter(t => t.parts.includes(wire.source)) : [];
      const receiver = wire && part(wire.receiver).family;
      // Prefer a receiver at a different site from the source. The player
      // still explicitly chooses whether to fit either end of the link.
      const tower = s.towers.find(t => (receiver ? t.family === receiver : hosts.includes(t.family)) &&
        (!sources.length || sources.some(source => source.site !== t.site)));
      selected = tower?.site ?? -1;
      if (hosts.length) {
        pending = receiver || hosts[0];
        toast(tower ? 'New part ready. Fit it on the selected tower.' : 'Saved for your next ' + family(pending).name + '.');
      }
      score = undefined;
      dialog.close();
    }
    if (changed === 'reset' || changed === 'sell') selected = -1;
    s = next;
    ready();
  }

  function undo(wave = false) {
    const index = wave ? s.actions.findLastIndex(a => a[0] === 'wave') : s.actions.length - 1;
    if (index >= 0) {
      const [kind, site] = s.actions[index];
      load(replay(s.config, s.actions.slice(0, index)));
      if (kind === 'fit' || kind === 'sell') pick(site);
      if (s.draft) draft();
    }
  }

  function endWave() {
    const completed = battle;
    const next = act(s, ['wave'], completed);
    const report = summary(s, completed);
    load(next, report);
    if (s.draft) draft();
  }

  function animate(now) {
    if (status !== 'play') return;
    partial += Math.min(now - time, 200) * speed;
    time = now;
    const before = battle.tick;
    while (partial >= frameMs && !battle.done) {
      step(battle);
      effects.push(...battle.events);
      partial -= frameMs;
    }
    // Show the final impact before replacing the scene with the debrief.
    // This tail consumes presentation time only. Finish still skips it.
    if (battle.done && (reduced.matches || partial >= frameMs * 5)) {
      endWave();
      return;
    }
    if (battle.tick !== before) {
      effects = effects.filter(event => event.tick + 18 > battle.tick);
      panels.hud(root, s, battle.hp);
      if (Math.floor(battle.tick / 4) !== Math.floor(before / 4)) panels.updateLive(root, battle);
    }
    paint();
    frameId = win.requestAnimationFrame(animate);
  }

  function pause() {
    win.cancelAnimationFrame(frameId);
    status = 'pause';
    drawUI();
  }

  function play() {
    if (s.draft) return draft();
    if (s.complete) undo(true);
    if (!s.towers.length) return toast('Choose a site and confirm a tower first.');
    if (status === 'play') return pause();
    if (status === 'ready') {
      clearTouches();
      selected = -1;
    }
    status = 'play';
    drawUI();
    // The workbench is shorter during battle. Align the whole play area after
    // that change so the HUD and both entrances stay visible on landscape phones.
    const playArea = $('.play');
    if (playArea.getBoundingClientRect().top < 0 ||
        $('#transport').getBoundingClientRect().bottom > win.innerHeight) {
      playArea.scrollIntoView({ block: 'start' });
    }
    time = win.performance.now();
    frameId = win.requestAnimationFrame(animate);
  }

  function command(button) {
    const id = button.dataset.id;
    switch (button.dataset.do) {
      case 'run': return switchMode(false);
      case 'sandbox': return switchMode(true);
      case 'settings': return show('Game menu', panels.settings(s));
      case 'try': {
        const checkpoint = decode('#try/' + id);
        if (!checkpoint) {
          dialog.close();
          return toast('This example is unavailable. Your run is unchanged.');
        }
        if (s.config.build) tabs.set(true, s);
        load(checkpoint);
        return draft();
      }
      case 'guide': return show('Field guide', panels.fieldGuide());
      case 'share': return share();
      case 'copy': return copy(button);
      case 'close': return dialog.close();
      case 'browse': return show('Build catalogue', panels.gallery(s), 'wide');
      case 'build': return chooseBuild(id);
      case 'demo': return load(start({ ...s.config, ...demos[s.config.build] }));
      case 'prev-build': return cycleBuild(-1);
      case 'next-build': return cycleBuild(1);
      case 'starters': return show('Compare starters', panels.starters(pending), 'wide');
      case 'starter':
        dialog.close();
        pending = id;
        return drawUI();
      case 'sites': return show('Building sites', panels.siteList(s, map, selected), 'wide');
      case 'pick-site':
        dialog.close();
        return pick(Number(id));
      case 'prev-site': return navigate(-1);
      case 'next-site': return navigate(1);
      case 'cancel': return pick(-1);
      case 'buy': return Number(id) === selected && edit(['buy', selected, pending]);
      case 'sell': return edit(['sell', selected]);
      case 'fit': return edit(['fit', selected, id]);
      case 'clear': case 'reset': return edit([button.dataset.do]);
      case 'undo': return undo();
      case 'rewind': return undo(true);
      case 'retry': return load(start(s.config));
      case 'island': return load(start({ ...s.config, seed: freshSeed(), army: freshSeed(), draw: freshSeed() }));
      case 'draw': return load(start({ ...s.config, draw: freshSeed() }));
      case 'mode': return show('Forge rules', panels.rulebook(s));
      case 'pick-mode': return load(start({ ...s.config, mode: id }));
      case 'known': return show('Discoveries', panels.discoveries(s));
      case 'threats': return show('Incoming raiders', panels.bestiary(s));
      case 'choose': return edit(['choose', Number(id)]);
      case 'play': return play();
      case 'stop': return ready();
      case 'speed':
        speed = speed === 4 ? 1 : speed * 2;
        button.textContent = speed + '×';
        return;
      case 'finish':
        finish(battle);
        return endWave();
    }
  }

  // A wave can replace Finish with Undo between clicks of the same double tap.
  // Guard the spot, not the interface. Keyboard shortcuts and taps elsewhere
  // remain immediate, as do repeated presses on the same control.
  let lastPress;
  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-do]');
    if (!button || button.disabled) return;
    const op = button.dataset.do;
    if (event.detail > 0) {
      const { clientX: x, clientY: y, timeStamp: time } = event;
      if (lastPress && op !== lastPress.op && time - lastPress.time < 400 &&
          Math.hypot(x - lastPress.x, y - lastPress.y) < 10) return;
      lastPress = { x, y, time, op };
    }
    command(button);
  }, { signal });

  root.addEventListener('change', event => {
    const { id, value } = event.target;
    if (id === 'machine') {
      pending = value;
      drawUI();
      $('#machine').focus({ preventScroll: true });
    }
    if (id === 'version') load(start({ ...s.config, version: Number(value) }));
  }, { signal });

  win.addEventListener('keydown', event => {
    if (dialog.open || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      clearTouches();
      pick(-1);
    }
    if (event.code !== 'Space' || event.target.closest('input,select,button,a')) return;
    event.preventDefault();
    play();
  }, { signal });

  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) {
      if (clearTouches()) pick(-1);
      if (status === 'play') pause();
    }
  }, { signal });
  win.addEventListener('hashchange', loadLink, { signal });
  reduced.addEventListener('change', paint, { signal });
  const observer = new win.ResizeObserver(paint);
  observer.observe(board);
  loadLink();

  return () => {
    controller.abort();
    win.clearTimeout(noticeTimer);
    win.cancelAnimationFrame(frameId);
    observer.disconnect();
    root.replaceChildren();
  };
}
