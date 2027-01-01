// node tools/workshop-browser.mjs [--smoke] [--dev | https://argarot.github.io/ascii-defense/]
// The default tests the production build under the Pages prefix, signed out.
// See release-info.mjs for EXPECT_RELEASE and the matching build-info.json.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { chromium, devices, webkit } from 'playwright';
import { buildSync } from 'esbuild';
import { createServer, preview } from 'vite';
import { webkitOptions } from './cloud-webkit.mjs';
import { verifyRelease } from './release-info.mjs';
import { builds, families } from '../studies/workshop/catalog.mjs';
import { island } from '../studies/workshop/islands.mjs';
import { address, crossingIsland } from '../studies/workshop/ui/crossing-view-map.mjs';
import { modes, PRICE, INCOME } from '../studies/workshop/forge.mjs';
import { decode, act, LATEST } from '../studies/workshop/replay.mjs';

const { values: { dev, smoke }, positionals } = parseArgs({
  allowPositionals: true, options: { dev: { type: 'boolean' }, smoke: { type: 'boolean' } },
});
const remote = positionals[0] && new URL(positionals[0]);
if (positionals.length > 1 || (remote && (dev || remote.username || remote.password ||
  remote.origin !== 'https://argarot.github.io' || remote.pathname !== '/ascii-defense/' ||
  remote.hash || [...remote.searchParams.keys()].some(k => k !== 'cb')))) {
  throw Error('Pass the public Pages root or omit it to test the local build.');
}

const geometry = smoke ? null : await loadGeometry();
const bind = { host: '127.0.0.1', port: 0 };
const config = { root: 'packages/app', server: { ...bind, watch: null, hmr: false }, preview: bind, logLevel: 'error' };
const server = remote ? null : dev ? await createServer(config) : await preview(config);
try {
  if (dev) await server.listen();
  const url = new URL(remote?.href ?? server.resolvedUrls.local[0]);
  url.searchParams.set('workshop', '1');
  const home = url.href;
  await mkdir('out/qa', { recursive: true });
  for (const engine of [chromium, webkit]) {
    const chrome = engine === chromium;
    const browser = await engine.launch({
      ...(chrome ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined } : webkitOptions(engine)),
      proxy: remote && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined,
    });
    try {
      for (const [profile, width, height, device] of [
        ['laptop', 1366, 768, {}],
        ['phone', 390, 844, devices[chrome ? 'Pixel 7' : 'iPhone 13']],
        ['tablet', 1180, 820, devices['iPad (gen 7)']],
      ]) {
        if (smoke && profile === 'tablet') continue;
        const viewport = { width, height };
        const page = await browser.newPage({
          ...device, viewport, screen: viewport, reducedMotion: profile === 'tablet' ? 'reduce' : 'no-preference',
        });
        page.setDefaultTimeout(10000);
        page.setDefaultNavigationTimeout(40000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const path = 'out/qa/workshop-' + engine.name() + '-' + profile + (smoke ? '-smoke' : '');
        const started = Date.now();
        try {
          const response = await page.goto(home);
          assert.equal(response.status(), 200);
          await page.locator('#field #board[data-detail]').waitFor();
          assert.equal(page.url().split('#')[0], home);
          if (!dev) await verifyRelease(page);
          await exercise(page, home, !!device.hasTouch, path);
          assert.deepEqual(errors, []);
          console.log('Passed workshop', smoke ? 'smoke' : 'full', engine.name(), browser.version(), profile, width, height, Date.now() - started, 'ms');
        } catch (error) {
          console.error('Failed', profile, page.viewportSize(), errors);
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

async function layout(page) {
  const clipped = await page.evaluate(() => {
    const doc = globalThis.document;
    return [doc.documentElement, ...doc.querySelectorAll('header, .map-dock, #tools, #encounter, dialog[open]')]
      .filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => el.id || el.className || el.tagName);
  });
  assert.deepEqual(clipped, [], 'Viewport or controls overflow');
}

// Compute the two tap targets from the authored island at Fit. This runs
// outside the browser. A public build never needs test hooks or a debug picker.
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
    outfile: 'node_modules/.cache/lab/workshop-geometry.mjs',
  });
  return import('../node_modules/.cache/lab/workshop-geometry.mjs');
}

async function centres(board, seed) {
  const { Landscape, meadow, crossingBounds, fitIsland, GW, GH } = geometry;
  const map = island(seed);
  const land = meadow(new Landscape(crossingIsland(map, seed), false), 1);
  const bounds = crossingBounds(land);
  const box = await board.boundingBox();
  const [width, height] = await board.evaluate(el => [el.clientWidth, el.clientHeight]);
  const scale = fitIsland(bounds, width, height);
  const left = Math.round((width - bounds.w * scale) / 2 - bounds.x * scale);
  const top = Math.round((height - bounds.h * scale) / 2 - bounds.y * scale);
  return map.sites.slice(0, 2).map(site => {
    const p = land.sites[address(map.width)(site)];
    const [u, v] = land.world.screen([p.x, p.y, p.z]);
    return {
      x: box.x + (left + u * GW * scale) * box.width / width,
      y: box.y + (top + v * GH * scale) * box.height / height,
    };
  });
}

async function exercise(page, home, touch, path) {
  const board = page.locator('#board');
  const dialog = page.locator('#dialog[open]');
  const control = (act, id) => '[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]');
  const button = (act, id) => page.locator(control(act, id) + ':visible').first();
  const activate = el => touch ? el.tap() : el.click();
  const press = (act, id) => activate(button(act, id));
  const menu = async act => {
    await press('menu');
    await activate(dialog.locator(control(act)).first());
  };
  const value = id => page.locator('#' + id).textContent().then(text => Number.parseInt(text, 10));
  const fitted = () => page.locator('#tools [data-act="part"][aria-pressed="true"]').count();
  const counters = () => page.locator('#hp, #cash, #wave, #island').allTextContents();
  const collect = (selector, attr) => page.locator(selector).evaluateAll(
    (buttons, key) => buttons.map(el => el.dataset[key]), attr);
  const initial = await counters();
  const islandCode = await page.locator('#island').textContent();
  assert.match(islandCode, /C\d{6}$/);
  assert.match(await page.locator('#hp').textContent(), /^15\s*\/\s*15$/);
  assert.match(await page.locator('#wave').textContent(), /^1\s*\/\s*6$/);
  assert.equal(await value('cash'), 100);
  assert.ok(await button('launch').isDisabled());
  assert.equal(await dialog.count(), 0);
  assert.ok(await page.locator('#tip').isVisible(), 'Opening guidance missing');
  assert.match(await page.locator('#tip').textContent(), /Core.*tower.*numbered site/);
  if (!touch) {
    const wheel = button('wheel');
    await wheel.hover();
    assert.equal(await page.locator('.guidance').textContent(), await wheel.getAttribute('aria-description'));
    await page.mouse.move(1, 1);
  }
  assert.equal(await page.locator('[data-do]').count(), 0, 'Retired study controls');
  assert.equal(await page.locator('header .brand .wordmark[alt="ASCII Defence"]').count(), 1);
  assert.equal(await page.locator('header .counters .counter').count(), 3);
  assert.deepEqual(await collect('header .speed button', 'act'), ['pause', 'one', 'two']);
  assert.deepEqual(await collect('#field .map-dock .view-buttons button', 'act'), ['minus', 'plus', 'fit']);
  const arsenal = await collect('#tools .arsenal .tile', 'act');
  assert.deepEqual(arsenal.sort(), families.map(f => f.id).sort());
  assert.doesNotMatch(await page.locator('#app').innerText(), /\b(frost|missile|relics?|hinge)\b/i);
  await page.waitForFunction(() => {
    const canvas = globalThis.document.querySelector('#board');
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const pixels = new Uint32Array(data.buffer);
    const colors = new Set();
    for (let i = 0; i < pixels.length; i += 17) {
      colors.add(pixels[i]);
      if (colors.size > 50) return true;
    }
    return false;
  });
  await layout(page);
  await page.screenshot({ path: path + '.png' });

  if (!smoke) {
    await menu('manual');
    await layout(page);
    await press('back');
    await press('resume');
    await press('forecast');
    await press('road-1');
    assert.equal(await button('road-1').getAttribute('aria-pressed'), 'true');
    await press('later');
    await press('earlier');
    await press('cancel');
    await press('two');
    assert.equal(await button('two').getAttribute('aria-pressed'), 'true');
    await press('one');
    for (let i = 0; i < 4; i++) await press('plus');
    await page.locator('#board[data-detail="2"]').waitFor({ timeout: 30000 });
    await press('fit');
    await page.locator('#board[data-detail="1"]').waitFor();
    assert.deepEqual(await counters(), initial);
    await placement();
  }

  // Site first through the ordinary list. Confirm once. The opening
  // discovery is earned in play and must still be fitted by the player.
  await press('sites');
  assert.equal(await dialog.locator('[data-act="pick-site"]').count(), 12);
  await press('pick-site', 0);
  await press('wheel');
  assert.equal(await value('cash'), 100);
  await button('confirm').waitFor();
  if (touch) await press('confirm');
  else {
    await board.focus();
    await page.keyboard.press('Enter');
  }
  assert.equal(await value('cash'), 100 - PRICE);
  assert.equal(await button('confirm').count(), 0);
  await fight(!touch);
  await dialog.locator('[data-act="choose"]').first().waitFor();
  await layout(page);
  assert.equal(await value('cash'), 100 - PRICE + INCOME);
  await press('resume');
  await press('launch');
  const host = dialog.locator('[data-act="choose"]').filter({ hasText: /Skipper/i }).first();
  await activate(host);
  assert.equal(await fitted(), 0);
  await press('part');
  assert.equal(await fitted(), 1);
  assert.equal(await value('cash'), 100 - PRICE + INCOME);
  if (!smoke) {
    await menu('undo');
    assert.equal(await fitted(), 0);
    await menu('undo');
    await press('choose', -1);
    await menu('retry');
    assert.deepEqual(await counters(), initial);
    assert.ok(await button('launch').isDisabled());
    await preparedBuild();
    if (touch) {
      const { width, height } = page.viewportSize();
      await page.setViewportSize({ width: height, height: width });
      await layout(page);
    }
  }
  if (!touch) await examples();

  async function placement() {
    // Tool first through the rendered board, including stale input.
    const [a, b] = await centres(board, Number(islandCode.slice(-6)));
    const tap = p => touch ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y);
    await press('wheel');
    await tap(a);
    const confirm = button('confirm');
    await confirm.waitFor();
    const first = await confirm.getAttribute('aria-label');
    assert.ok(first);
    await tap(b);
    assert.notEqual(await confirm.getAttribute('aria-label'), first, 'Second site failed to replace preview');
    if (touch) {
      await board.evaluate(el => el.addEventListener('pointerdown', e => {
        el.dispatchEvent(new globalThis.PointerEvent('pointercancel', { pointerId: e.pointerId }));
      }, { once: true }));
      await tap(a);
    } else {
      await page.mouse.move(b.x, b.y);
      await page.mouse.down();
      await page.mouse.move(a.x, a.y, { steps: 4 });
      await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));
      await page.mouse.up();
      await page.keyboard.press('Enter');
    }
    assert.equal(await confirm.count(), 0, 'Interrupted contact left the previous site armed');
    assert.deepEqual(await counters(), initial);
    if (touch) {
      if (await button('cancel').count()) await press('cancel');
    } else await page.keyboard.press('Escape');
    await press('fit');
  }

  async function fight(keyboard = false) {
    if (keyboard) {
      await page.keyboard.press('Space');
      await page.keyboard.press('Space');
    } else {
      await press('launch');
      await press('pause');
    }
    await dialog.locator('[data-act="finish"]').waitFor();
    await press('finish');
  }

  async function preparedBuild() {
    await menu('gallery');
    const catalogue = await collect('#dialog [data-act="build"]', 'id');
    assert.deepEqual(catalogue.sort(), builds.map(b => b.id).sort());
    await layout(page);
    await press('build', 'toss1');
    const original = await counters();
    assert.equal(await fitted(), 2);
    await activate(page.locator('[data-act="part"][aria-pressed="true"]').first());
    assert.equal(await fitted(), 1);
    await menu('undo');
    assert.equal(await fitted(), 2);
    await menu('clear');
    assert.equal(await fitted(), 0);
    await menu('retry');
    assert.equal(await fitted(), 2);
    await activate(page.locator('[data-act="part"][aria-pressed="false"]').first());
    assert.equal(await fitted(), 3);
    await menu('share');
    const link = new URL(await page.locator('#url').inputValue());
    assert.equal(link.origin + link.pathname, new URL(home).origin + new URL(home).pathname);
    const stored = decode(link.hash);
    assert.equal(stored.config.build, 'toss1');
    assert.equal(stored.towers[0].parts.length, 3);
    await layout(page);
    await press('copy');
    await press('resume');
    await page.goto(link.href);
    await page.reload();
    await button('part').waitFor();
    assert.equal(await fitted(), 3);
    assert.deepEqual(await counters(), original);
    await fight();
    await dialog.locator('.comparison').waitFor();
    assert.equal(await value('hp'), act(stored, ['wave']).hp);
    assert.equal(await dialog.locator('.comparison strong').count(), 2);
    await press('rewind');
    assert.equal(await fitted(), 3);
    assert.equal(await value('hp'), stored.hp);
    await menu('versions');
    assert.deepEqual(await collect('#dialog [data-act="version"]', 'id'),
      Array.from({ length: LATEST }, (_, i) => String(i + 1)));
    await press('version', 1);
    await menu('versions');
    await press('version', LATEST);
    await menu('run');
    await menu('rules');
    assert.deepEqual((await collect('#dialog [data-act="pick-mode"]', 'id')).sort(), modes.map(m => m.id).sort());
    await press('pick-mode', 'direct');
    assert.ok(await button('launch').isDisabled());
  }

  async function examples() {
    // Short links must work through hash navigation as well as on reload.
    if (!smoke) {
      await page.goto(home + '#build/fold2');
      const fold = decode('#build/fold2');
      await button('part', fold.towers[0].parts[0]).waitFor();
      assert.equal(await fitted(), 2);
      await fight();
      await dialog.locator('.comparison').waitFor();
      assert.equal(await value('hp'), act(fold, ['wave']).hp);
    }
    for (const name of ['retort', 'skipper']) {
      await page.goto(home + '#try/' + name);
      await dialog.locator('[data-act="choose"]').first().waitFor();
      assert.equal(await value('cash'), 80);
      await press('resume');
    }
    const resolve = async hp => {
      await fight();
      await dialog.locator('.wire').waitFor();
      assert.equal(await value('hp'), hp);
      await layout(page);
    };
    await menu('gallery');
    await press('try', 'switchboard');
    await resolve(10);
    assert.equal(await dialog.locator('.wire strong').innerText(), '0 HP');
    await page.goto(home + '#try/lanterns');
    await page.locator('#island').filter({ hasText: '41029' }).waitFor();
    await resolve(0);
    assert.equal(await dialog.locator('.wire strong').innerText(), '7 HP');
    await press('rewind');
    await press('sites');
    await press('pick-site', 2);
    await press('part', 'escapement-throw');
    await resolve(10);
  }
}
