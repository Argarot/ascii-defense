import { fileURLToPath, URL } from 'node:url';
const input = [
  'index.html',
  'roster/index.html',
  'characters/index.html',
  'terrain/index.html',
  'highlands/index.html',
  'works/index.html',
].map((file) => fileURLToPath(new URL(file, import.meta.url)));
export default { build: { rollupOptions: { input } } };
