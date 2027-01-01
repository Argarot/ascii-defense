// Keep earlier campaigns and replay links on their own rules. Switching
// between rule sets by pasting only a hash must remount the right game.
const params = new globalThis.URLSearchParams(globalThis.location.search);
function route() {
  const hash=globalThis.location.hash;
  if (/^#(?:try\/|build\/|forge1\.)/.test(hash)) return 'workshop';
  if (/^#field/.test(hash)) return 'field';
  if (/^#arsenal/.test(hash)) return 'arsenal';
  if (params.get('workshop')==='1') return 'workshop';
  return params.has('field') && !params.has('arsenal')?'field':'arsenal';
}
if (params.get('classic') === '1' || params.has('seed')) {
  globalThis.document.title = 'ASCII Defence · The Crossing';
  await import('./crossing/main.ts');
} else {
  const current = route();
  globalThis.addEventListener('hashchange', event => {
    if (route() === current) return;
    event.stopImmediatePropagation();
    globalThis.location.reload();
  });
  const games = {
    workshop:['Forge Workshop',()=>import('../../../studies/workshop/ui/main.mjs')],
    field:['Field Workshop',()=>import('../../../studies/field/ui/main.mjs')],
    arsenal:['Arsenal',()=>import('../../../studies/arsenal/ui/main.mjs')],
  };
  const [title,load]=games[current];
  globalThis.document.title='ASCII Defence · '+title;
  const {mount}=await load();
  mount(globalThis.document.getElementById('app'));
}
