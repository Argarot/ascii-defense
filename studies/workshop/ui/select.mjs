// A build always needs a separate, labelled confirmation. A drag, pinch, lost
// capture or interrupted tap must never leave that button armed at an old site.
export function listenForSelection(canvas, hit, select, navigate, signal) {
  const contacts = new Set();
  let tap;
  const clear = () => {
    const interrupted = !!tap;
    contacts.clear();
    tap = null;
    return interrupted;
  };
  function cancel() {
    select(-1);
    tap = null;
  }
  function moved(event) {
    return Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8;
  }
  function down(event) {
    contacts.add(event.pointerId);
    if (contacts.size > 1 || event.isPrimary === false || event.button !== 0) {
      cancel();
      return;
    }
    const { pointerId, clientX: x, clientY: y } = event;
    tap = { pointerId, x, y, site: hit(x, y) };
    canvas.setPointerCapture(pointerId);
  }
  function move(event) {
    if (tap?.pointerId === event.pointerId && moved(event)) cancel();
  }
  function up(event) {
    contacts.delete(event.pointerId);
    if (tap?.pointerId !== event.pointerId) return;
    const site = hit(event.clientX, event.clientY);
    const valid = !moved(event) && tap.site === site;
    tap = null;
    select(valid ? site : -1);
  }
  function interrupt(event) {
    contacts.delete(event.pointerId);
    if (event.pointerId === tap?.pointerId) cancel();
  }
  const arrow = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
  canvas.addEventListener('keydown', event => {
    if (arrow[event.key]) {
      event.preventDefault();
      navigate(arrow[event.key]);
    }
  }, { signal });
  const bindings = { pointerdown: down, pointermove: move, pointerup: up,
    pointercancel: interrupt, lostpointercapture: interrupt };
  for (const [type, handler] of Object.entries(bindings)) {
    canvas.addEventListener(type, handler, { signal });
  }
  // A second finger may land on the confirmation panel outside the canvas.
  // Disarm the preview before its pointer can reach that control.
  globalThis.addEventListener('pointerdown', event => {
    if (event.target !== canvas && tap && event.pointerId !== tap.pointerId) cancel();
  }, { signal, capture: true });
  globalThis.addEventListener('blur', () => {
    if (clear()) select(-1);
  }, { signal });
  return clear;
}
