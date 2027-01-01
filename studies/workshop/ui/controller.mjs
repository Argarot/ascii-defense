import '../../../packages/app/src/crossing/style.css';

import { shell } from '../../../packages/app/src/crossing/hud.ts';
import { installFrames } from '../../../packages/app/src/crossing/icons.ts';
import { listenForSelection } from './select.mjs';
const fresh = () => 1 + globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % 999999;
const frameMs = 50;
const pair = (n,max) => n+'<span> / '+max+'</span>';
const hashLink = (win,s,encode) => {
  const url = new win.URL(win.location.href);
  url.search = '';
  url.hash = encode(s);
  return url.href;
};

// The trials share camera gestures, confirmation, clocks and replay controls.
export function mountIsland(root, {
  families, family, View, mapFor, createBattle, step, finish, start, act, replay, decode, encode,
  atEditLimit, overview, briefing, waveOf, hint, inspector, launchLabel, contents,
  afterChoice, initial, extraCommand, emptySite, invalidLink, foundation=false,
  waveCount=6, scoutAhead, historyTicks=18,
}) {

  const doc = root.ownerDocument, win = doc.defaultView;
  const controller = new win.AbortController();
  const { signal } = controller;
  installFrames();
  root.innerHTML = shell();
  const $ = id => doc.getElementById(id);
  const board = $('board'), dialog = $('dialog'), tools = $('tools');
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const pause = root.querySelector('[data-act="pause"]');
  const launch = $('launch');
  const foreground = () => !dialog.open && !doc.hidden;
  let s, map, view, battle, score, route, tool, messageTimer, request, lastPress;
  const freshIsland = (arsenal=s?.arsenal) => start({ seed:fresh(), army:fresh(), draw:fresh(), arsenal });
  let selected = -1, hover = -1, speed = 1, time = 0, partial = 0, previous = 0;
  let running = false, effects = [], lastHealth, lastLaunch;
  const locked = () => running || s.complete || s.draft;
  const phase = () => running ? (dialog.open ? 'paused' : 'running') :
    s.complete ? (s.hp ? 'won' : 'lost') : 'planning';
  const gun = site => s.towers.find(t=>t.site===site);

  function notice(text) {
    win.clearTimeout(messageTimer);
    $('message').textContent = text;
    $('message').hidden = !text;
    if (text) messageTimer = win.setTimeout(()=>{ $('message').hidden = true; },3000);
  }
  function help() {
    const text = hint(s,map,selected,hover,tool,running,route);
    if ($('tip').textContent !== text) $('tip').textContent = text;
  }
  function counters() {
    if (battle.hp !== lastHealth) {
      $('hp').innerHTML = pair(battle.hp,15);
      const count = Math.ceil(10*battle.hp/15);
      $('meter').textContent = '|'.repeat(count)+'.'.repeat(10-count);
      lastHealth = battle.hp;
    }
    const label = launchLabel(s,battle,running);
    if (lastLaunch !== label) launch.innerHTML = lastLaunch = label;
    launch.classList.toggle('progress',running);
    launch.disabled = running || !s.towers.length && !s.draft;
    pause.disabled = !running;
  }
  function draw() {
    view.render(battle,{ foundations:s.foundations,selected,hover,tool,events:effects,phase:phase(),time,
      now:battle.tick+partial/frameMs,
      lane:route?.lane ?? (!running && !tool && selected<0 && !s.complete ? 'both':undefined) });
  }
  function update() {
    const focus = doc.activeElement;
    const action = tools.contains(focus) ? focus.dataset.act : undefined;
    const id = focus?.dataset?.id;
    const top = tools.scrollTop;
    tools.innerHTML = route ? briefing(s,route) : inspector(s,map,selected,tool,locked());
    if (action) {
      const restored = [...tools.querySelectorAll('button:enabled')].find(el=>el.dataset.act===action && el.dataset.id===id);
      restored?.focus({preventScroll:true});
      if (restored) {
        tools.scrollTop = top;
        if(s.available) restored.scrollIntoView({block:'nearest'});
      }
    }
    $('island').textContent = 'C'+String(s.seed).padStart(6,'0');
    $('wave').innerHTML = pair(waveOf(s),waveCount);
    $('cash').textContent = s.scrap;
    $('forecast').innerHTML = overview(s,running);
    for (const key of ['one','two']) root.querySelector('[data-act="'+key+'"]').setAttribute('aria-pressed',String(speed===(key==='one'?1:2)));
    board.classList.toggle('placing',!!tool);
    counters();
    help();
    draw();
  }
  function select(site=-1, next=null, road) {
    selected=site;
    tool=next;
    route=road;
    hover=-1;
    tools.scrollTop=0;
    notice('');
    update();
  }
  function disarm() {
    if (selected>=0 && !gun(selected)) select(-1,tool);
  }
  function visible(site) {
    const p = view.project(site);
    return p.x>=0 && p.x<board.clientWidth && p.y>=0 && p.y<board.clientHeight &&
      view.pick(p.x,p.y)===site;
  }
  function tap(site) {
    if (site<0) return select(-1,tool);
    if (gun(site)) return select(site===selected?-1:site);
    if (locked()) return select();
    if (!visible(site)) return disarm();
    select(site===selected?-1:site,tool);
  }
  function road(lane) {
    if (tool) {
      disarm();
      return notice(emptySite);
    }
    select(-1,null,{wave:waveOf(s),lane,group:0});
  }
  const gesture = listenForSelection(board,{
    view:()=>view, interactive:foreground, disarm, tap, road,
    hover:value=>{ if (hover!==value) {hover=value;help();} },
  },signal);

  function close() {
    if (dialog.open) dialog.close();
    dialog.innerHTML='';
    previous=win.performance.now();
  }
  function show(mode) {
    if (gesture.active()) gesture.interrupt();
    if (mode!=='sites') disarm();
    dialog.dataset.screen=mode;
    dialog.innerHTML=contents(mode,s,score,running);
    if (mode==='share') $('url').value=hashLink(win,s,encode);
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('select,button:enabled')?.focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function back() {
    if (['manual','rules','versions','gallery','share','known'].includes(dialog.dataset.screen)) return show('menu');
    close();
  }
  function makeBattle(state,visual=true) {
    return createBattle({...state,map,visual,wave:waveOf(state)});
  }
  function summary(before,b) {
    const { stats,kills,leaks,escaped,gearStats }=b;
    const result={stats,gearStats,kills,leaks,escaped,completed:before.project,wave:before.wave,lost:before.hp-b.hp};
    if (before.towers.some(t=>t.parts.length)) {
      const towers=before.towers.map(t=>({...t,parts:[]}));
      result.base=finish(makeBattle({...before,towers},false));
    }
    if (before.links?.length) result.unwired=finish(makeBattle({...before,links:[]},false)).hp;
    return result;
  }
  function restoreSummary() {
    if (!s.complete && !s.draft) return;
    const before=replay(s.config,s.actions.slice(0,-1));
    return summary(before,finish(makeBattle(before,false)));
  }
  function load(next,report,focus) {
    close();
    if (gesture.active()) gesture.interrupt();
    const change=!s || s.seed!==next.seed;
    s=next;
    map=mapFor(s);
    if (change) {
      view?.destroy();
      view=new View(board,map,s.seed);
    }
    running=false;
    effects=[];
    partial=0;
    battle=makeBattle(s);
    score=report??restoreSummary();
    select(focus??(s.config.build && s.towers.length ? s.towers[0].site : -1));
    if (s.complete) show('end');
    else if (s.draft) show('draft');
  }
  function restoreLink() {
    const hash=win.location.hash;
    const restored=decode(hash);
    load(restored??initial(win,freshIsland));
    if (!restored && invalidLink.test(hash)) notice('Invalid replay. Started a fresh island.');
  }
  function edit(action) {
    if (running || s.complete) return;
    const old=s;
    const next=act(s,action);
    if (next===s) return notice(atEditLimit(s) ? 'Use Undo or Retry to make more edits.' : 'Cannot do that here.');
    const [op,site]=action;
    if (op==='choose') {
      afterChoice(old,next,score,load,notice);
      return;
    }
    load(next,undefined,op==='fit'?site:-1);
  }
  function undo(wave) {
    const pos=wave ? s.actions.findLastIndex(a=>a[0]==='wave') : s.actions.length-1;
    if (pos<0) return;
    const [kind,site]=s.actions[pos];
    load(replay(s.config,s.actions.slice(0,pos)),undefined,['fit','sell'].includes(kind)?site:undefined);
  }
  function endWave() {
    const next=act(s,['wave'],battle);
    load(next,summary(s,battle),-1);
    if (!next.draft && !next.complete) notice('Wave '+score.wave+' clear · '+score.lost+' HP lost · +40 Scrap');
  }
  function updateFrame(now) {
    const ms=Math.max(0,Math.min(now-previous,200))*speed;
    previous=now;
    if (foreground()) {
      if (!s.complete) time+=ms;
      if (running) {
        partial+=ms;
        while (partial>=frameMs && !battle.done) {
          step(battle);
          effects.push(...battle.events);
          partial-=frameMs;
        }
        effects=effects.filter(e=>e.tick+historyTicks>battle.tick);
        counters();
        if (battle.done && (reduced.matches || partial>=frameMs*5)) endWave();
      }
      if (!dialog.open) draw();
    }
    request=win.requestAnimationFrame(updateFrame);
  }
  function startWave() {
    if (s.draft) return show('draft');
    if (s.complete) return show('end');
    if (!s.towers.length) return notice(emptySite);
    if (running) return;
    running=true;
    partial=0;
    previous=win.performance.now();
    select();
  }
  async function copy(el) {
    const input=$('url');
    input.select();
    try { await win.navigator.clipboard.writeText(input.value); el.textContent='Copied'; }
    catch { el.textContent='Select link'; }
  }
  function chooseTool(id) {
    if (locked() || (s.available && id!=='base' && !s.available.includes(id))) return;
    if (tool===id) return select();
    const site=selected>=0 && !gun(selected) && visible(selected) ? selected : -1;
    select(site,id);
  }
  function confirm() {
    if (!tool || locked() || selected<0) return;
    if (!visible(selected) || gun(selected)) return disarm();
    edit(foundation && tool==='base'?['base',selected]:['buy',selected,tool]);
  }
  function camera(key) {
    gesture.interrupt();
    if (key==='fit') view.reset();
    else if (key==='plus' || key==='minus') view.zoom(key==='plus'?1.2:1/1.2,board.clientWidth/2,board.clientHeight/2);
    else view.pan(key==='arrowleft'?60:key==='arrowright'?-60:0,key==='arrowup'?60:key==='arrowdown'?-60:0);
    draw();
  }

  function command(key,id,button) {
    if (gesture.active()) {
      gesture.interrupt();
      if (key==='confirm') return;
    }
    if (family(key) || (foundation && key==='base')) return chooseTool(key);
    if (['plus','minus','fit'].includes(key)) return camera(key);
    if (['menu','manual','rules','versions','known','share','sites','gallery'].includes(key)) return show(key);
    if (route && /^(earlier|later|road-[012]|group-\d+)$/.test(key)) {
      if (key==='earlier' || key==='later') {
        const first=scoutAhead===undefined ? 1 : waveOf(s);
        const last=scoutAhead===undefined ? waveCount : Math.min(waveCount,first+(s.complete?0:scoutAhead));
        route.wave=Math.max(first,Math.min(last,route.wave+(key==='earlier'?-1:1)));
        route.group=0;
      }
      if (key.startsWith('road-') && Number(key.slice(5))<map.roads.length) { route.lane=Number(key.slice(5)); route.group=0; }
      if (key.startsWith('group-')) route.group=Number(key.slice(6));
      update();
      if (key.startsWith('group-')) tools.querySelector('.arsenal-scout #dossier')?.scrollIntoView({block:'nearest'});
      return;
    }
    switch (key) {
      case 'back': return back();
      case 'resume': return close();
      case 'pause': if (running) show('menu'); return;
      case 'one': case 'two': speed=key==='one'?1:2; return update();
      case 'new': if (s.actions.length || s.config.build || running) return show('new');
        return load(freshIsland());
      case 'shuffle': return load(freshIsland());
      case 'forecast': return route ? select() : select(-1,null,{wave:waveOf(s),lane:0,group:0});
      case 'confirm': return confirm();
      case 'cancel': return select();
      case 'inspect': return select(Number(id));
      case 'pick-site': {
        if (id===undefined) id=$('coordinate')?.value;
        close();
        if (!visible(Number(id))) { view.reset(); draw(); }
        const site=Number(id);
        if (!visible(site)) return disarm();
        return select(site,gun(site)?null:tool);
      }
      case 'sell': return edit(['sell',selected]);
      case 'part': return edit(['fit',selected,id]);
      case 'launch': return startWave();
      case 'stop': return load(s);
      case 'finish': if (running) { finish(battle); endWave(); } return;
      case 'choose': return edit(['choose',Number(id)]);
      case 'copy': return copy(button);
      case 'undo': case 'rewind': return undo(key==='rewind');
      case 'clear': case 'reset': return edit([key]);
      case 'retry': view.reset(); return load(start(s.config));
      case 'version': return load(start({...s.config,version:Number(id)}));
      case 'draw': return load(start({...s.config,draw:fresh()}));
      default: return extraCommand?.(key,id,s,load);
    }
  }

  // Describe a weapon before arming it, using the original help line.
  function describe(target) {
    const help = tools.querySelector('.guidance');
    if (!help) return;
    const tile = target?.closest?.('.arsenal .tile');
    help.textContent = tile?.getAttribute('aria-description') ?? help.dataset.default;
  }
  for (const name of ['pointerover','focusin']) {
    tools.addEventListener(name,e=>describe(e.target),{signal});
  }
  for (const name of ['pointerleave','focusout']) {
    tools.addEventListener(name,()=>describe(),{signal});
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('button[data-act]');
    if (!button || button.disabled) return;
    const key=button.dataset.act;
    if (e.detail) {
      button.blur();
      const {clientX:x,clientY:y,timeStamp:t}=e;
      if (lastPress && (lastPress.key!==key || key==='part') && t-lastPress.t<400 &&
          Math.hypot(lastPress.x-x,lastPress.y-y)<10 &&
          ['sell','confirm','choose','rewind','undo','shuffle','launch','arsenal','part'].includes(key)) return;
      lastPress={key,x,y,t};
    }
    command(key,button.dataset.id,button);
  },{signal});
  dialog.addEventListener('cancel',e=>{ e.preventDefault(); back(); },{signal});
  win.addEventListener('keydown',e=>{
    if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    const k=e.key.toLowerCase();
    if (k==='escape') {
      gesture.interrupt();
      select();
      return;
    }
    if (k.startsWith('arrow')) {
      camera(k);
      e.preventDefault();
      return;
    }
    if (e.target.closest?.('button') && (k==='enter' || k===' ')) return;
    const slot=(Number(k)+9)%10;
    const action = {c:foundation && tool ? 'sites':undefined, f:'fit', '+':'plus', '=':'plus', '-':'minus',
      ' ':running?'pause':'launch', enter:'confirm'}[k] ??
      (foundation && k==='b' ? 'base' : /^[0-9]$/.test(k) ? (s.available ? s.available[slot] : families[slot]?.id) : undefined);
    if (action) { e.preventDefault(); command(action); }
  },{signal});
  doc.addEventListener('visibilitychange',()=>{
    if (doc.hidden) {
      gesture.interrupt();
      if (running && !dialog.open) show('menu');
    }
  },{signal});
  win.addEventListener('hashchange',restoreLink,{signal});
  const observer=new win.ResizeObserver(()=>{
    gesture.interrupt();
    view.resize(board.clientWidth,board.clientHeight);
    draw();
  });
  restoreLink();
  observer.observe(board);
  request=win.requestAnimationFrame(updateFrame);
  return ()=>{
    controller.abort();
    observer.disconnect();
    win.clearTimeout(messageTimer);
    win.cancelAnimationFrame(request);
    view.destroy();
    root.replaceChildren();
  };
}
