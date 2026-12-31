// Keep old seeded links reproducible. The unqualified Pages URL opens the workshop.
const params = new globalThis.URLSearchParams(globalThis.location.search);
if (params.get('classic') === '1' || params.has('seed')) {
  globalThis.document.title = 'ASCII Defence · The Crossing';
  await import('./crossing/main.ts');
} else {
  const { mount } = await import('../../../studies/workshop/ui/main.mjs');
  mount(globalThis.document.getElementById('app'));
}
