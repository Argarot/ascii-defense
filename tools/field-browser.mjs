// node tools/field-browser.mjs [--smoke] [--dev | https://argarot.github.io/ascii-defense/]
// Exercise the Pages build at its real base by default, with no player data.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { buildSync } from 'esbuild';
import { chromium, devices, webkit } from 'playwright';
import { createServer, preview } from 'vite';
import { compatible, coord, families, family, parts } from '../studies/field/catalog.mjs';
import { foe, formation, health } from '../studies/field/enemies.mjs';
import { island } from '../studies/field/islands.mjs';
import { decode } from '../studies/field/replay.mjs';
import { address, crossingIsland } from '../studies/field/ui/view-map.mjs';
import { webkitOptions } from './cloud-webkit.mjs';
import { verifyRelease } from './release-info.mjs';

async function run() {
  const { values: { dev, smoke }, positionals } = parseArgs({
    allowPositionals: true, options: { dev: { type: 'boolean' }, smoke: { type: 'boolean' } },
  });
  const remote = positionals[0] && new URL(positionals[0]);
  if (positionals.length > 1 || (remote && (dev || remote.username || remote.password ||
    remote.origin !== 'https://argarot.github.io' || remote.pathname !== '/ascii-defense/' ||
    remote.hash || [...remote.searchParams.keys()].some(k => k !== 'cb')))) {
    throw Error('Pass the public Pages root or omit it to test the local build.');
  }
  const bind = { host: '127.0.0.1', port: 0 };
  const config = { root: 'packages/app', server: { ...bind, watch: null, hmr: false }, preview: bind, logLevel: 'error' };
  const server = remote ? null : dev ? await createServer(config) : await preview(config);
  try {
    if (dev) await server.listen();
    const home = remote ? remote.href : server.resolvedUrls.local[0];
    await mkdir('out/qa', { recursive: true });
    for (const engine of [chromium, webkit]) {
      const chrome = engine === chromium;
      const browser = await engine.launch({
        ...(chrome ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined } : webkitOptions(engine)),
        proxy: remote && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined,
      });
      try {
        for (const [profile, width, height, device, seed] of [
          ['laptop', 1366, 768, {}, 1],
          ['phone', 390, 844, devices[chrome ? 'Pixel 7' : 'iPhone 13'], 3],
          ['tablet', 820, 1180, devices['iPad (gen 7)'], 6],
        ]) {
          const url = new URL(home);
          if (!smoke) url.searchParams.set('field', seed);
          const viewport = { width, height };
          const page = await browser.newPage({
            ...device, viewport, screen: viewport, reducedMotion: profile === 'tablet' ? 'reduce' : 'no-preference',
          });
          page.setDefaultTimeout(10000);
          page.setDefaultNavigationTimeout(40000);
          const errors = [], report = {};
          page.on('pageerror', err => errors.push(err.message));
          const path = 'out/qa/field-' + engine.name() + '-' + profile + (smoke ? '-smoke' : '');
          const start = Date.now();
          try {
            await exerciseField(page, url.href, { touch: !!device.hasTouch, dev, smoke, report, path });
            assert.deepEqual(errors, []);
            console.log('Passed field', engine.name(), browser.version(), profile, report.island, Date.now() - start, 'ms');
          } catch (error) {
            console.error('Failed', engine.name(), profile, report, errors);
            await page.screenshot({ path: path + '-failure.png', timeout: 5000 }).catch(console.error);
            throw error;
          } finally {
            await page.context().close();
          }
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server?.close();
  }
}

async function layout(page) {
  const clipped = await page.evaluate(() => {
    const doc = globalThis.document;
    return [doc.documentElement, ...doc.querySelectorAll('header, .map-dock, #tools, #encounter, dialog[open]')]
      .filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => el.id || el.className || el.tagName);
  });
  assert.deepEqual(clipped, [], 'Viewport or controls overflow');
}

// Reconstruct the fitted island outside the page. Only real mouse/touch input
// reaches the game. A test-only board picker could hide coordinate mistakes.
let geometry;
async function loadGeometry() {
  buildSync({
    stdin: {
      contents: `
        export { GW, GH } from './glyphs';
        export { Landscape } from './landscape';
        export { fitIsland } from './camera';
        export { crossingBounds } from './CrossingView';
        export { meadow } from './arc/highlands/meadow';
      `,
      resolveDir: process.cwd() + '/packages/view/src/crossing',
    },
    bundle: true, platform: 'node', format: 'esm',
    outfile: 'node_modules/.cache/lab/field-geometry.mjs',
  });
  return import('../node_modules/.cache/lab/field-geometry.mjs');
}

// Reuse the projected coordinates on both engines without retaining the
// painted terrain or depending on a specific layout, viewport or site ID.
const projected = new WeakMap();
function projection(map) {
  if (projected.has(map)) return projected.get(map);
  const { Landscape, meadow, crossingBounds, GW, GH } = geometry;
  const land = meadow(new Landscape(crossingIsland(map), false), 1);
  const bounds = crossingBounds(land);
  const roads = map.roads.flat();
  const ready = [];
  for (const [index, site] of map.sites.entries()) {
    if (site.terrain !== 'ready') continue;
    const p = land.sites[address(map.width)(site)];
    const [u, v] = land.world.screen([p.x, p.y, p.z]);
    const coverage = roads.filter(r => Math.hypot(site.x - r.x, site.y - r.y) <= family('gun').range).length;
    ready.push({ index, label: coord(site), x: u * GW, y: v * GH, coverage });
  }
  ready.sort((a, b) => b.coverage - a.coverage);
  projected.set(map, { bounds, ready });
  return projected.get(map);
}

async function targets(board, map) {
  geometry ??= await loadGeometry();
  const { bounds, ready } = projection(map);
  const box = await board.boundingBox();
  const [width, height] = await board.evaluate(el => [el.clientWidth, el.clientHeight]);
  const scale = geometry.fitIsland(bounds, width, height);
  const left = Math.round((width - bounds.w * scale) / 2 - bounds.x * scale);
  const top = Math.round((height - bounds.h * scale) / 2 - bounds.y * scale);
  const first = ready[0];
  const second = ready.find(p => Math.hypot(p.x - first.x, p.y - first.y) * scale > 40);
  return [first, second].map(site => ({
    ...site,
    x: box.x + (left + site.x * scale) * box.width / width,
    y: box.y + (top + site.y * scale) * box.height / height,
  }));
}

// The existing device matrix also checks the randomized root up to the first
// choice. Keep the longer regression cases in this dedicated browser suite.
export async function exerciseField(page, home, { touch, dev, openingOnly, smoke, path, report }) {
  const response = await page.goto(home, { timeout: 40000 });
  assert.equal(response.status(), 200);
  const board = page.locator('#field #board');
  const dialog = page.locator('#dialog[open]');
  await page.locator('#field #board[data-detail="1"]').waitFor();
  assert.equal(page.url(), home);
  if (!dev) await verifyRelease(page);
  const button = (act, id) => page.locator('[data-act="' + act + '"]' +
    (id === undefined ? '' : '[data-id="' + id + '"]') + ':visible').first();
  const press = async (act, id) => {
    report.step = 'Field ' + act + (id === undefined ? '' : ' ' + id);
    return touch ? button(act, id).tap() : button(act, id).click();
  };
  const point = ({ x, y, label }) => {
    report.step = 'Field select ' + label;
    return touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  };
  const menu = async act => { await press('menu'); await press(act); };
  const cash = () => page.locator('#cash').textContent().then(Number);
  const counters = () => page.locator('#hp, #cash, #wave, #island').allTextContents();
  const initial = await counters();
  report.island = await page.locator('#island').textContent();
  assert.match(report.island, /C\d{6}$/);
  const seed = Number(report.island.slice(-6));
  const expected = new URL(home).searchParams.get('field');
  if (expected) assert.equal(seed, Number(expected));
  assert.match(await page.locator('#hp').textContent(), /^15\s*\/\s*15$/);
  assert.match(await page.locator('#wave').textContent(), /^1\s*\/\s*6$/);
  assert.equal(await cash(), 100);
  assert.ok(await button('launch').isDisabled());
  assert.equal(await dialog.count(), 0);
  assert.doesNotMatch(await page.locator('#app').innerText(), /\b(frost|missile|relics?)\b/i);
  for (const f of families) assert.ok(await button(f.id).isVisible(), 'Missing ' + f.name);
  assert.ok(await button('base').isVisible());
  await layout(page);
  if (path) await page.screenshot({ path: path + '.png' });

  const map = island(seed);
  const [first, second] = await targets(board, map);
  async function preview(site) {
    await point(site);
    await button('confirm').waitFor();
    const label = await button('confirm').getAttribute('aria-label');
    assert.ok(label?.includes(site.label), 'Expected ' + site.label + ', saw ' + label);
  }

  if (!openingOnly && !smoke) {
    await press('forecast');
    const lane = map.roads.length - 1;
    assert.equal(await page.locator('#tools .route-choice button').count(), map.roads.length);
    await press('road-' + lane);
    const { kind } = formation(map, seed, 1).find(unit => unit.lane === lane);
    const dossier = await page.locator('#dossier').textContent();
    assert.ok(dossier.includes(foe(kind).name) && dossier.includes(health(kind, 1) + ' HP'));
    assert.ok(dossier.includes(foe(kind).weakness));
    await layout(page);
    await press('cancel');
    await press('gun');
    await preview(first);
    await preview(second);
    if (touch) {
      await board.evaluate(el => el.addEventListener('pointerdown', event => {
        el.dispatchEvent(new globalThis.PointerEvent('pointercancel', { pointerId: event.pointerId }));
      }, { once: true }));
      await point(first);
    } else {
      await page.mouse.move(second.x, second.y);
      await page.mouse.down();
      await page.mouse.move(first.x, first.y, { steps: 4 });
      await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));
      await page.mouse.up();
      await page.keyboard.press('Enter');
    }
    assert.equal(await button('confirm').count(), 0, 'Interrupted contact left a site armed');
    assert.deepEqual(await counters(), initial);
    if (touch) {
      if (await button('cancel').count()) await press('cancel');
    } else await page.keyboard.press('Escape');
    await press('fit');
  }

  await press('gun');
  await preview(first);
  assert.equal(await cash(), 100);
  await press('confirm');
  assert.equal(await cash(), 65);
  assert.equal(await button('confirm').count(), 0);
  await press('launch');
  await press('pause');
  await dialog.locator('[data-act="finish"]').waitFor();
  await press('finish');
  const offers = dialog.locator('[data-act="choose"]');
  await offers.first().waitFor();
  assert.equal(await cash(), 105);
  await layout(page);
  if (openingOnly) return;

  // Choose by displayed component name, then fit it on two different
  // bullet weapons. Sharing a discovery must never auto-equip either gun.
  const names = await offers.allTextContents();
  const choice = parts.find(p => compatible('gun', [], p.id) && names.some(text => text.includes(p.name)));
  assert.ok(choice, 'No compatible discovery in ' + names);
  const index = await offers.filter({ hasText: choice.name }).first().getAttribute('data-id');
  await press('choose', index);
  async function install(site) {
    await point(site);
    const fitted = () => button('part', choice.id).getAttribute('aria-pressed');
    assert.equal(await fitted(), 'false');
    await press('part', choice.id);
    assert.equal(await fitted(), 'true');
    await layout(page);
  }
  await install(first);
  assert.equal(await cash(), 105);
  if (smoke) return;

  await press('cancel');
  await press('mg');
  await preview(second);
  await press('confirm');
  await install(second);
  assert.equal(await cash(), 55);
  // Test the full reload once per engine. On phones and tablets the
  // important second check is that a tap fits the same part on another gun.
  if (touch) return;
  const built = await counters();
  await menu('share');
  const link = new URL(await page.locator('#url').inputValue());
  assert.equal(link.origin + link.pathname, new URL(home).origin + new URL(home).pathname);
  assert.match(link.hash, /^#field1\./);
  const saved = decode(link.hash);
  assert.equal(saved.seed, seed);
  assert.deepEqual(saved.known, [choice.id]);
  assert.equal(saved.towers.length, 2);
  for (const [site, weapon] of [[first, 'gun'], [second, 'mg']]) {
    const tower = saved.towers.find(t => t.site === site.index);
    assert.equal(tower.family, weapon);
    assert.deepEqual(tower.parts, [choice.id]);
  }
  await page.goto(link.href);
  await button('inspect', second.index).waitFor();
  assert.deepEqual(await counters(), built);
  await press('inspect', second.index);
  assert.equal(await button('part', choice.id).getAttribute('aria-pressed'), 'true');
  await menu('undo');
  assert.equal(await button('part', choice.id).getAttribute('aria-pressed'), 'false');
  assert.deepEqual(await counters(), built);
  await menu('retry');
  assert.deepEqual(await counters(), initial);
  assert.ok(await button('launch').isDisabled());

  // Keyboard-only construction uses the same preview and spends nothing
  // until the player explicitly confirms. Keep rough ground as a separate buy.
  report.step = 'keyboard foundation';
  const rough = island(seed).sites.findIndex(p => p.terrain === 'rough');
  await page.keyboard.press('b');
  await page.keyboard.press('c');
  const select = dialog.locator('#coordinate');
  await select.waitFor();
  await select.selectOption(String(rough));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await button('confirm').waitFor();
  assert.equal(await cash(), 100);
  assert.ok((await button('confirm').getAttribute('aria-label')).includes(coord(island(seed).sites[rough])));
  await page.keyboard.press('Enter');
  assert.equal(await cash(), 80);
  await page.keyboard.press('1');
  await page.keyboard.press('c');
  await select.selectOption(String(rough));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await button('confirm').waitFor();
  await page.keyboard.press('Enter');
  assert.equal(await cash(), 45);

  // A pasted link on the same URL changes only the hash. Test dispatch in
  // both directions without navigating to an intermediate page.
  report.step = 'same-tab legacy and Field links';
  await page.evaluate(() => { globalThis.location.hash = '#try/lanterns'; });
  await button('wheel').waitFor({ timeout: 30000 });
  assert.equal(await page.locator('#wave').textContent(), '6 / 6');
  await page.evaluate(() => { globalThis.location.hash = '#field/fire'; });
  await button('gun').waitFor({ timeout: 30000 });
  await button('inspect',110).waitFor();
  assert.equal(await page.locator('#wave').textContent(), '6 / 6');
  await press('inspect',110);
  assert.match(await page.locator('#tools').innerText(), /fragments leave gas/i);
  if (path) await page.screenshot({ path: path + '-gas.png' });
  await press('launch');
  await press('pause');
  await press('finish');
  await dialog.locator('[data-act="rewind"]').waitFor();
  assert.equal(await page.locator('#hp').textContent(), '12 / 15');
  assert.match(await dialog.textContent(), /Gas ignitions ×159/);
  await press('rewind');
  assert.equal(await page.locator('#hp').textContent(), '15 / 15');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
