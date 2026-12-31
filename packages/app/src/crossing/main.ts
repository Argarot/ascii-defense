import {
  towerStats,
  TOWERS,
  TICK_HZ,
  type Island,
  type Frame,
  type Facing,
  type Relic,
} from '@ascii-defense/engine';
import { CrossingView } from '@ascii-defense/view';
import {
  $,
  shell,
  desc,
  toolCost,
  inspector,
  refresh,
  refreshGun,
  hint,
  gunAt,
  slotAt,
  tools,
  toolKeys,
  isTower,
  weapons,
  type Tool,
} from './hud';
import { directional, initialFacing } from './aim';
import { briefing, type RoadPreview } from './forecast';
import { BoardGesture } from './gesture';
import { installFrames } from './icons';
import { preview, screen, type Screen } from './menus';
import { Motion } from './motion';
import type { Request, Update } from './protocol';
import './style.css';

installFrames();
$('app').innerHTML = shell();
const board = $('board') as HTMLCanvasElement;
const gesture = new BoardGesture();
const dialog = $('dialog') as HTMLDialogElement;
let worker: Worker | undefined;
const send = (data: Request) => worker?.postMessage(data);
// A player can open the menu or switch tabs before the worker responds
// to launch or resume. Queue clock commands in input order, independent
// of the last painted frame. The worker still owns all battle state.
let clock: 'planning' | 'running' | 'paused' = 'planning';
let frame: Frame, island: Island, view: CrossingView;
let motion = new Motion();
let tool: Tool | null = null;
let facing: Facing = 0;
let route: RoadPreview | undefined;
let selected = -1,
  hover = -1,
  speed: 1 | 2 = 1;
let opener: MouseEvent | undefined;
let messageTimer = 0,
  busy = false;
let lastPanel = '',
  lastHud = '';
let time = 0;
let last = performance.now();
const fresh = () => crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
const query = new URLSearchParams(location.search);
const mapId = () => 'C' + String(island.seed).padStart(6, '0');
const done = () => frame?.phase === 'lost' || frame?.phase === 'won';

function notice(message: string) {
  $('message').textContent = message;
  $('message').hidden = false;
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => {
    $('message').hidden = true;
  }, 2200);
}
function close() {
  dialog.close();
  dialog.innerHTML = '';
}
function freeze() {
  if (busy || done() || clock !== 'running') return;
  clock = 'paused';
  send({ type: 'pause' });
}
let currentScreen: Screen = 'menu';
let bench = 0;
const linked = new Set<Relic>();

function showDialog(mode: Screen, error = '') {
  interrupt();
  currentScreen = mode;
  dialog.dataset.screen = mode;
  dialog.innerHTML = screen(mode, frame, island ? mapId() : '');
  if (mode === 'error') $('error').textContent = error;
  if (mode === 'forge') {
    linked.clear();
    bench = 0;
    $('blueprint').innerHTML = preview(linked, weapons[bench]);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('button')?.focus({ preventScroll: true });
}

function back() {
  if (currentScreen === 'forge' || currentScreen === 'manual') showDialog(done() ? 'end' : 'menu');
  else if (frame && !done() && currentScreen !== 'error') resume();
}
function start(seed: number) {
  close();
  cancelGesture();
  clock = 'planning';
  busy = true;
  $('island').textContent = 'SURVEYING';
  $('message').hidden = true;
  if (!worker) {
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return fail('The browser could not start the battle engine. Reload the page or try again.');
    }
    worker.onerror = () => fail('The battle engine stopped. Try a new island or reload the page.');
    worker.onmessageerror = () => fail('Battle update unavailable. Try a new island.');
    worker.onmessage = receive;
  }
  send({ type: 'new', seed });
  if (speed !== 1) send({ type: 'speed', speed });
}
function resume() {
  close();
  if (clock === 'paused') {
    clock = 'running';
    send({ type: 'resume' });
  }
}
function help() {
  const text = route
    ? 'Tap a group for details. Times from wave start.'
    : hint(frame, island, hover, selected, tool);
  if ($('tip').textContent !== text) $('tip').textContent = text;
}
function update() {
  if (!frame) return;
  const hud = [
    frame.phase,
    frame.hp,
    frame.scrap,
    frame.wave,
    frame.remaining,
    Math.ceil(frame.nextIn / TICK_HZ),
  ].join('/');
  if (hud !== lastHud) {
    lastHud = hud;
    refresh(frame);
    const pause = $('app').querySelector<HTMLButtonElement>('[data-act=pause]')!;
    pause.disabled = frame.phase === 'planning';
  }
  const detail = gunAt(frame, selected);
  const relic = slotAt(frame, selected);
  const key = route
    ? ['road', route.wave, route.lane, route.group].join('/')
    : [
        selected,
        tool,
        frame.foundationCost,
        detail?.branch,
        detail?.facing,
        facing,
        detail?.kind,
        detail?.cell,
        ...Object.values(frame.relics),
        relic && frame.guns.length,
      ].join('/');
  if (lastPanel !== key) {
    const next = route ? briefing(frame, route) : inspector(frame, island, selected, tool, facing);
    const panel = $('tools');
    const focus = document.activeElement;
    const action = focus instanceof HTMLButtonElement && panel.contains(focus) ? focus.dataset.act : undefined;
    panel.innerHTML = next;
    if (action) {
      // Keep keyboard navigation on the same control across a panel change.
      panel.querySelector<HTMLButtonElement>(`[data-act="${action}"]:enabled`)?.focus({ preventScroll: true });
    }
    lastPanel = key;
  }
  if (detail && !tool) refreshGun(detail);
  board.classList.toggle('placing', tool !== null);
  help();
}
function resize() {
  if (!view) return;
  if (gesture.active) interrupt();
  else hover = -1;
  view.resize(board.clientWidth, board.clientHeight);
}
new ResizeObserver(resize).observe(board);
function render(now: number) {
  const delta = Math.max(0, Math.min(100, now - last));
  last = now;
  if (view && !busy) {
    if (frame.phase === 'planning' || frame.phase === 'running') time += delta * speed;
    const sampled = motion.sample(frame, now, speed);
    const pinned = selected >= 0 && (tool !== null || directional(gunAt(frame, selected)?.kind));
    const target = pinned || hover < 0 ? selected : hover;
    const kind = tool && isTower(tool) ? tool : undefined;
    const carried = tool && !isTower(tool) && tool !== 'base' ? tool : undefined;
    const stats = kind && target >= 0 ? towerStats(kind, target, island.width, frame.relics) : undefined;
    const announce =
      frame.phase === 'planning' ||
      (frame.phase === 'running' && frame.wave < frame.waves && frame.nextIn <= 5 * TICK_HZ);
    view.render(
      sampled,
      time,
      pinned ? -1 : hover,
      selected,
      stats?.range ?? (carried ? -1 : 0),
      carried,
      kind,
      stats?.minRange,
      facing,
      stats?.radius,
      route ?? (announce && !tool && selected < 0 ? { wave: frame.wave } : undefined),
      tool !== null,
    );
  }
  requestAnimationFrame(render);
}
function fail(message: string) {
  busy = true;
  worker?.terminate();
  worker = undefined;
  showDialog('error', message);
}
function receive({ data }: MessageEvent<Update>) {
  if (data.type === 'reject') {
    notice(data.message);
    return;
  }
  if (data.type === 'error') {
    fail(data.message);
    return;
  }
  if (data.type === 'ready') {
    busy = false;
    island = data.island;
    motion = new Motion();
    time = 0;
    view?.destroy();
    view = new CrossingView(board, island);
    resize();
    hover = selected = -1;
    route = undefined;
    tool = null;
    facing = 0;
    lastPanel = lastHud = '';
    $('island').textContent = 'ISLAND ' + mapId();
    $('tools').scrollTop = 0;
    frame = data.frame;
  }
  if (data.type !== 'ready' && data.type !== 'tick') return;
  if (busy) return;
  const previous = frame;
  frame = data.frame;
  motion.accept(previous, frame, performance.now());
  if (frame.phase === 'paused' && clock === 'paused' && !dialog.open) showDialog('menu');
  else if (done() && previous.phase !== frame.phase) showDialog('end');
  else if (dialog.open && frame.wave !== previous.wave && ['menu', 'manual', 'new'].includes(currentScreen))
    showDialog(currentScreen);
  update();
}
function select(cell = -1, id: Tool | null = null) {
  opener = undefined;
  selected = cell;
  tool = id;
  const routeWave = route?.wave;
  route = undefined;
  if (!tool && cell >= 0 && cell !== island.core) {
    const lane = island.routes.findIndex((path) => path.includes(cell));
    if (lane === 0 || lane === 1) {
      route = { wave: routeWave ?? Math.min(frame.wave, frame.waves - 1), lane };
      selected = -1;
    }
  }
  $('tools').scrollTop = 0;
  update();
}
function visible(cell: number) {
  const { x, y } = view.project(cell);
  return x >= 0 && y >= 0 && x < board.clientWidth && y < board.clientHeight;
}
function siteError(id: Tool, cell: number) {
  if (gunAt(frame, cell) || slotAt(frame, cell)) return 'Site occupied';
  const land = island.cells[cell];
  const ready = land === 'ready' || frame.foundations.includes(cell);
  if (id === 'base') return land === 'rough' && !ready ? undefined : 'Choose vacant rough ground';
  if (!ready) return land === 'rough' ? 'Build a foundation first' : 'Choose open ground';
}
// Site-first and tool-first both pin a preview. A failed retarget must
// remove the old confirm action, including the Enter shortcut.
function target(id: Tool, cell: number) {
  if (cell < 0 || !visible(cell)) return select(-1, id);
  const error = siteError(id, cell);
  if (error) {
    select(-1, id);
    return notice(error);
  }
  if (directional(id) && (cell !== selected || tool !== id)) facing = initialFacing(island, frame, cell, id);
  $('message').hidden = true;
  select(cell, id);
}
function commit(id: Tool, cell: number) {
  if (!visible(cell) || siteError(id, cell)) return select(-1, id);
  if (frame.scrap < toolCost(id, frame)) return notice('Not enough Scrap');
  if (isTower(id)) send({ type: 'build', cell, kind: id, ...(directional(id) ? { facing } : {}) });
  else if (id === 'base') send({ type: 'foundation', cell });
  else send({ type: 'relic', relic: id, cell });
  $('message').hidden = true;
  select();
}
function choose(id: Tool) {
  if (tool === id) {
    select();
    return;
  }
  const land = island.cells[selected];
  if ((land === 'ready' || land === 'rough') && !gunAt(frame, selected) && !slotAt(frame, selected)) {
    target(id, selected);
  } else select(-1, id);
}
function command(action: string) {
  if (action === 'shuffle') return start(fresh());
  if (!frame || busy) return;
  if (action === 'back') return back();
  if (action === 'manual' || action === 'forge') return showDialog(action);
  if (action === 'retry') return start(island.seed);
  if (action === 'resume') return resume();
  if (dialog.open && currentScreen === 'forge' && (action === 'forward' || action === 'previous')) {
    bench = (bench + (action === 'forward' ? 1 : -1) + weapons.length) % weapons.length;
    dialog.querySelector('[data-blueprint=range] small')!.textContent = desc('range', weapons[bench]);
    $('blueprint').innerHTML = preview(linked, weapons[bench]);
    return;
  }
  if (dialog.open || done() || clock === 'paused') return;
  if (gesture.active) {
    // A fresh press may be retargeting. Never apply a command to the
    // previous ground while the intended replacement is still held.
    interrupt();
    if (action === 'confirm') return;
  }
  if (action === 'forecast') {
    if (route) return select();
    opener = undefined;
    selected = -1;
    tool = null;
    route = { wave: Math.min(frame.wave, frame.waves - 1), lane: 0 };
    $('tools').scrollTop = 0;
    return update();
  }
  if (route) {
    if (action === 'earlier' || action === 'later') {
      route.wave = Math.max(0, Math.min(frame.waves - 1, route.wave + (action === 'earlier' ? -1 : 1)));
      route.group = undefined;
    } else if (action === 'road-0' || action === 'road-1') {
      route.lane = action === 'road-0' ? 0 : 1;
      route.group = undefined;
    } else if (/^group-\d+$/.test(action)) {
      route.group = Number(action.slice(6));
    }
    update();
  }
  if (tools.includes(action as Tool)) return choose(action as Tool);
  const r = slotAt(frame, selected);
  const tower = gunAt(frame, selected);
  if (action === 'confirm' && tool && selected >= 0) return commit(tool, selected);
  if (action === 'turn' || /^aim-[0-3]$/.test(action)) {
    const next = (
      action === 'turn' ? ((tower?.facing ?? facing) + 1) % 4 : Number(action.slice(-1))
    ) as Facing;
    if (tower?.facing !== undefined) send({ type: 'rotate', cell: selected, facing: next });
    else if (directional(tool)) {
      facing = next;
      update();
    }
    return;
  }
  const branch = tower && TOWERS[tower.kind].branches.find((b) => b.id === action);
  if (branch) return send({ type: 'specialise', cell: selected, branch: branch.id });
  switch (action) {
    case 'pause':
      if (clock === 'running') {
        freeze();
        showDialog('menu');
      }
      break;
    case 'menu':
      freeze();
      showDialog('menu');
      break;
    case 'new':
      if (
        clock === 'planning' &&
        !frame.guns.length &&
        !frame.foundations.length &&
        Object.values(frame.relics).every((cell) => cell < 0)
      )
        start(fresh());
      else {
        freeze();
        showDialog('new');
      }
      break;
    case 'launch':
      if (clock !== 'planning') return;
      clock = 'running';
      send({ type: 'start' });
      break;
    case 'one':
    case 'two':
      speed = action === 'one' ? 1 : 2;
      send({ type: 'speed', speed });
      document
        .querySelectorAll('.speed button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-act') === action)));
      break;
    case 'fit':
      view.reset();
      cameraChanged();
      break;
    case 'plus':
    case 'minus':
      view.zoom(action === 'plus' ? 1.2 : 1 / 1.2, board.clientWidth / 2, board.clientHeight / 2);
      cameraChanged();
      break;
    case 'sell':
      send({ type: 'sell', cell: selected });
      select();
      break;
    case 'move':
      if (r) select(-1, r);
      break;
    case 'return':
      if (r) send({ type: 'relic', cell: -1, relic: r });
      select();
      break;
    case 'cancel':
      select();
      break;
  }
}
$('app').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button');
  const r = b?.dataset.blueprint as Relic | undefined;
  if (b && r) {
    if (linked.has(r)) linked.delete(r);
    else linked.add(r);
    b.setAttribute('aria-pressed', String(linked.has(r)));
    $('blueprint').innerHTML = preview(linked, weapons[bench]);
    return;
  }
  if (b && !b.disabled) {
    if (e.detail) b.blur();
    const action = b.dataset.act!;
    // A second click on a tool can hit the button replacing it. Touch
    // clicks on different DOM nodes can both have detail === 1.
    if (action === 'confirm' && opener && e.detail && e.timeStamp - opener.timeStamp < 400 &&
      Math.hypot(e.clientX - opener.clientX, e.clientY - opener.clientY) < 10) {
      opener = e;
      return;
    }
    command(action);
    if (e.detail && action === tool && selected >= 0) opener = e;
  }
});
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  back();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    interrupt();
    freeze();
  }
});
window.addEventListener('blur', interrupt);
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !frame || busy) return;
  // The dialog gives focus to its first action. Native Space activates
  // that button, or a different action when the player tabs to it.
  if (dialog.open || clock === 'paused' || done()) return;
  if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
  const k = e.key.toLowerCase();
  const short: Record<string, string> = {
    ...toolKeys,
    f: 'fit',
    r: 'turn',
    ...(tool && selected >= 0 && !(e.target instanceof HTMLButtonElement)
      ? { enter: 'confirm' }
      : {}),
    escape: 'cancel',
    '+': 'plus',
    '=': 'plus',
    '-': 'minus',
    ' ': clock === 'planning' ? 'launch' : 'pause',
  };
  if (short[k]) {
    e.preventDefault();
    command(short[k]);
  }
  if (k.startsWith('arrow')) {
    if (gesture.active) interrupt();
    view.pan(
      k === 'arrowleft' ? 60 : k === 'arrowright' ? -60 : 0,
      k === 'arrowup' ? 60 : k === 'arrowdown' ? -60 : 0,
    );
    cameraChanged();
    e.preventDefault();
  }
});

function cancelGesture() {
  for (const id of gesture.ids()) {
    gesture.cancel(id);
    if (board.hasPointerCapture(id)) board.releasePointerCapture(id);
  }
  hover = -1;
  board.classList.remove('moving');
}
function clearSite() {
  if (selected >= 0 && !gunAt(frame, selected) && !slotAt(frame, selected)) select(-1, tool);
}
function interrupt() {
  cancelGesture();
  clearSite();
  if (frame) help();
}
function cameraChanged(nextHover = -1) {
  hover = nextHover;
  if (selected >= 0 && !visible(selected)) clearSite();
  help();
}
function pointer(e: MouseEvent) {
  // The camera uses integer client dimensions. CSS grid can stretch
  // that canvas to fractional dimensions, especially on narrow screens.
  const rect = board.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * board.clientWidth) / rect.width,
    y: ((e.clientY - rect.top) * board.clientHeight) / rect.height,
  };
}
function interactive() {
  return view && !busy && !dialog.open && !done() && clock !== 'paused' && !document.hidden;
}
document.addEventListener('pointerdown', (e) => {
  // A gesture spanning the panel and map can start at either end. Drop
  // the preview before either release can click its Confirm button.
  if (e.target !== board && (gesture.active || !e.isPrimary)) interrupt();
});
board.oncontextmenu = (e) => {
  e.preventDefault();
  if (!interactive()) return;
  cancelGesture();
  select();
};
board.onpointerdown = (e) => {
  if (e.button !== 0 || !interactive()) return;
  if (!e.isPrimary && !gesture.active) interrupt();
  board.setPointerCapture(e.pointerId);
  const p = pointer(e);
  const cell = view.pick(p.x, p.y);
  hover = gesture.active ? -1 : cell;
  gesture.start(e.pointerId, p, cell, e.isPrimary);
  help();
};
board.onpointermove = (e) => {
  if (!interactive()) return;
  const p = pointer(e);
  if (!gesture.active) {
    hover = e.buttons || e.pointerType === 'touch' ? -1 : view.pick(p.x, p.y);
    help();
    return;
  }
  const move = gesture.move(e.pointerId, p);
  if (!move) return;
  const { dx, dy, zoom } = move;
  if (zoom) view.zoom(zoom.factor, zoom.x, zoom.y);
  view.pan(dx, dy);
  board.classList.add('moving');
  cameraChanged();
};
function abandonPointer(e: PointerEvent) {
  // Implicit capture loss also fires after a normal pointerup.
  if (gesture.cancel(e.pointerId) && !gesture.active) interrupt();
}
board.onpointerup = (e) => {
  if (!gesture.active) return;
  if (!interactive() || e.button !== 0) return abandonPointer(e);
  const p = pointer(e);
  const cell = gesture.end(e.pointerId, p, view.pick(p.x, p.y));
  if (!gesture.active) board.classList.remove('moving');
  hover = -1;
  if (cell === undefined) return help();
  if (tool) target(tool, cell);
  else select(cell === selected ? -1 : cell);
};
board.onpointercancel = board.onlostpointercapture = abandonPointer;
board.onpointerleave = () => {
  hover = -1;
  if (frame) help();
};
board.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (!interactive()) return;
    if (gesture.active) interrupt();
    const { x, y } = pointer(e);
    view.zoom(Math.exp(-Math.sign(e.deltaY) * 0.12), x, y);
    cameraChanged(view.pick(x, y));
  },
  { passive: false },
);

// Only the development server exposes read-only coordinates to the browser checks.
if (import.meta.env.DEV)
  Object.defineProperty(window, '__crossing', {
    get: () => ({
      island,
      frame,
      center: (cell: number) => view.project(cell),
      pick: (x: number, y: number) => view.pick(x, y),
    }),
  });
const requested = query.get('seed');
document.querySelector('[data-act=one]')!.setAttribute('aria-pressed', 'true');
start(requested && /^\d{1,6}$/.test(requested) ? Number(requested) : fresh());
requestAnimationFrame(render);
