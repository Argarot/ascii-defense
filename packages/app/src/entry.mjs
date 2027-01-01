// Seeded Crossing links always keep their original game. A bare visit opens
// the field trial. Old Workshop replays can also arrive via a hash-only change.
const params = new globalThis.URLSearchParams(globalThis.location.search);
const workshop = () => params.get('workshop') === '1' ||
  /^#(?:try\/|build\/|forge1\.)/.test(globalThis.location.hash);
if (params.get('classic') === '1' || params.has('seed')) {
  globalThis.document.title = 'ASCII Defence · The Crossing';
  await import('./crossing/main.ts');
} else {
  const legacy = workshop();
  globalThis.addEventListener('hashchange', event => {
    if (workshop() === legacy) return;
    event.stopImmediatePropagation();
    globalThis.location.reload();
  });
  globalThis.document.title = legacy ? 'ASCII Defence · Forge Workshop' : 'ASCII Defence · Field Workshop';
  const { mount } = legacy
    ? await import('../../../studies/workshop/ui/main.mjs')
    : await import('../../../studies/field/ui/main.mjs');
  mount(globalThis.document.getElementById('app'));
}
