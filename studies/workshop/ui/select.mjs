import { BoardGesture } from '../../../packages/app/src/crossing/gesture.ts';

// Keep the same thresholds, cancellation and local coordinates as The Crossing.
// A gesture stores a site id, never screen pixels to spend at a later time.
export function listenForSelection(board, api, signal) {
  const gesture = new BoardGesture();
  const on = (target, name, fn, options) => target.addEventListener(name,fn,{signal,...options});
  const doc = board.ownerDocument, win = doc.defaultView;
  function interrupt() {
    for (const id of gesture.ids()) {
      gesture.cancel(id);
      if (board.hasPointerCapture(id)) board.releasePointerCapture(id);
    }
    board.classList.remove('moving');
    api.disarm();
    api.hover(-1);
  }
  function pointer(e) {
    const rect = board.getBoundingClientRect();
    return { x:(e.clientX-rect.left)*board.clientWidth/rect.width,
      y:(e.clientY-rect.top)*board.clientHeight/rect.height };
  }
  // Negative values below -1 identify roads, which are only scouted.
  function cell(p) {
    const site = api.view().pick(p.x,p.y);
    if (site >= 0) return site;
    const lane = api.view().road(p.x,p.y);
    return lane >= 0 ? -2-lane : -1;
  }
  on(doc,'pointerdown',e=>{
    if (e.target !== board && (gesture.active || !e.isPrimary)) interrupt();
  },{capture:true});
  on(board,'contextmenu',e=>{
    e.preventDefault();
    if (api.interactive()) { interrupt(); api.tap(-1); }
  });
  on(board,'pointerdown',e=>{
    if (e.button !== 0 || !api.interactive()) return;
    const p = pointer(e);
    if (gesture.active || !e.isPrimary) api.disarm();
    board.setPointerCapture(e.pointerId);
    gesture.start(e.pointerId,p,cell(p),e.isPrimary);
  });
  on(board,'pointermove',e=>{
    if (!api.interactive()) return;
    const p = pointer(e);
    if (!gesture.active) return api.hover(e.buttons || e.pointerType === 'touch' ? -1 : api.view().pick(p.x,p.y));
    const move = gesture.move(e.pointerId,p);
    if (!move) return;
    api.disarm();
    api.hover(-1);
    if (move.zoom) api.view().zoom(move.zoom.factor,move.zoom.x,move.zoom.y);
    api.view().pan(move.dx,move.dy);
    board.classList.add('moving');
  });
  function abandon(e) {
    if (gesture.cancel(e.pointerId)) interrupt();
  }
  on(board,'pointerup',e=>{
    if (!gesture.active) return;
    if (!api.interactive() || e.button !== 0) return abandon(e);
    const p = pointer(e);
    const target = gesture.end(e.pointerId,p,cell(p));
    if (!gesture.active) board.classList.remove('moving');
    api.hover(-1);
    if (target === undefined) return api.disarm();
    if (target < -1) return api.road(-2-target);
    api.tap(target);
  });
  on(board,'pointercancel',abandon);
  on(board,'lostpointercapture',abandon);
  on(board,'pointerleave',()=>api.hover(-1));
  on(board,'wheel',e=>{
    e.preventDefault();
    if (!api.interactive()) return;
    interrupt();
    const p = pointer(e);
    api.view().zoom(Math.exp(-Math.sign(e.deltaY)*.12),p.x,p.y);
    api.hover(api.view().pick(p.x,p.y));
  },{passive:false});
  on(win,'blur',interrupt);
  return {interrupt, active:()=>gesture.active};
}
