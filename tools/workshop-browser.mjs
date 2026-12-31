// node tools/workshop-browser.mjs [--smoke] [--dev | https://argarot.github.io/ascii-defense/]
// The default tests the production build under the Pages prefix, signed out.
// See release-info.mjs for EXPECT_RELEASE and the matching build-info.json.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { chromium, devices, webkit } from 'playwright';
import { createServer, preview } from 'vite';
import { webkitOptions } from './cloud-webkit.mjs';
import { verifyRelease } from './release-info.mjs';
import { builds, families } from '../studies/workshop/catalog.mjs';
import { island } from '../studies/workshop/islands.mjs';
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

const bind = { host: '127.0.0.1', port: 0 };
const config = { root: 'packages/app', server: { ...bind, watch: null, hmr: false }, preview: bind, logLevel: 'error' };
const server = remote ? null : dev ? await createServer(config) : await preview(config);
try {
  if (dev) await server.listen();
  const home = remote?.href ?? server.resolvedUrls.local[0];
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
          await page.locator('#board').waitFor();
          assert.equal(page.url().split('#')[0], home);
          if (!dev) await verifyRelease(page);
          await exercise(page, home, !!device.hasTouch, path);
          if (profile === 'laptop') await examples(page, home);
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
    return [doc.documentElement, ...doc.querySelectorAll('.hud, #transport, #rail, dialog[open]')]
      .filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => el.id || el.className || el.tagName);
  });
  assert.deepEqual(clipped, [], 'Viewport or controls overflow');
}

// Use the actual site centres and the rendered canvas box, never debug hooks.
async function testPlacement(page, touch, seed, press) {
  const map = island(seed);
  const board = page.locator('#board');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  const point = i => ({
    x: box.x + box.width * (map.sites[i].x + .5) / map.width,
    y: box.y + box.height * (map.sites[i].y + .5) / map.height,
  });
  const a = point(0), b = point(1);
  const tap = ({x, y}) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  const confirm = page.locator('[data-do="buy"]');
  const funds = () => page.locator('#scrap').textContent().then(Number);
  const initial = await funds();

  await tap(a);
  assert.equal(await confirm.getAttribute('data-id'), '0');
  if (!touch) {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up();
    assert.equal(await confirm.count(), 0, 'Dragging left a purchase armed');
    await page.mouse.down();
    await page.keyboard.press('Escape');
    await page.mouse.up();
  } else {
    // Simulate the browser taking over a touch. The release after a cancel is stale.
    await board.evaluate(el => el.addEventListener('pointerdown', event => {
      el.dispatchEvent(new globalThis.PointerEvent('pointercancel', { pointerId: event.pointerId }));
    }, { once: true }));
    await tap(b);
  }
  assert.equal(await confirm.count(), 0, 'An interrupted gesture left a purchase armed');
  assert.equal(await funds(), initial);
  await tap(a);
  assert.equal(await confirm.getAttribute('data-id'), '0');
  await tap(b);
  assert.equal(await confirm.getAttribute('data-id'), '1');
  assert.equal(await funds(), initial);
  if (touch) await press('cancel');
  else await page.keyboard.press('Escape');
  assert.equal(await confirm.count(), 0);
  assert.equal(await funds(), initial);
  await board.scrollIntoViewIfNeeded();
  if (touch) {
    await press('sites');
    assert.equal(await page.locator('[data-do="pick-site"]').count(), map.sites.length);
    await press('pick-site', '[data-id="0"]');
  } else {
    await board.focus();
    await page.keyboard.press('ArrowRight');
  }
  assert.equal(await confirm.getAttribute('data-id'), '0');
  assert.equal(await funds(), initial);
  await press('buy');
  assert.equal(await funds(), initial - PRICE);
  assert.equal(await confirm.count(), 0);
}

async function exercise(page, home, touch, path) {
  const button = (name, extra = '') => page.locator('[data-do="' + name + '"]' + extra + ':visible').first();
  const press = async (name, extra) => {
    const el = button(name, extra);
    if (touch) await el.tap();
    else await el.click();
  };
  const text = selector => page.locator(selector).innerText();
  const fitted = () => page.locator('[data-do="fit"][aria-pressed="true"]').count();
  const board = page.locator('#board');
  assert.equal(await button('sandbox').getAttribute('aria-pressed'), 'true');
  assert.equal(await fitted(), 2);
  assert.equal(await page.locator('footer a[href="./?classic=1"]').count(), 1);
  assert.equal(await board.evaluate(el => {
    const pixels = el.getContext('2d').getImageData(0, 0, el.width, el.height).data;
    return new Set(new Uint32Array(pixels.buffer)).size > 50;
  }), true, 'Island is blank');
  await layout(page);
  await page.screenshot({ path: path + '.png' });

  // A public verification can reuse the detailed checks from the same artifact.
  if (smoke) {
    await press('play');
    await press('finish');
    await page.locator('.report .comparison').waitFor();
    await press('rewind');
    assert.equal(await fitted(), 2);
    await press('run');
    const initial = Number(await text('#scrap'));
    await press('next-site');
    assert.equal(Number(await text('#scrap')), initial);
    await press('buy');
    assert.equal(Number(await text('#scrap')), initial - PRICE);
    return;
  }
  await press('browse');
  const catalogue = await page.locator('[data-do="build"]').evaluateAll(items => items.map(el => el.dataset.id));
  assert.deepEqual(catalogue, builds.map(b => b.id));
  await layout(page);
  await press('build', '[data-id="toss1"]');
  const original = await text('#location');
  await press('fit', '[aria-pressed="true"]');
  assert.equal(await fitted(), 1);
  await press('undo');
  assert.equal(await fitted(), 2);
  await press('clear');
  assert.equal(await fitted(), 0);
  await press('retry');
  assert.equal(await fitted(), 2);
  await press('fit', '[aria-pressed="false"]');
  assert.equal(await fitted(), 3);
  await press('share');
  const link = new URL(await page.locator('#url').inputValue());
  assert.equal(link.origin + link.pathname, new URL(home).origin + new URL(home).pathname);
  const stored = decode(link.hash);
  assert.equal(stored.config.build, 'toss1');
  assert.equal(stored.towers[0].parts.length, 3);
  await layout(page);
  await press('copy');
  await page.getByRole('button', { name: /^(Copied|Select link)$/ }).waitFor();
  await press('close');
  await page.goto(link.href);
  await page.reload();
  await button('play').waitFor();
  assert.equal(await fitted(), 3);
  assert.equal(await text('#location'), original);

  await press('speed');
  assert.equal(await button('speed').textContent(), '2×');
  await press('play');
  await page.waitForFunction(() => parseFloat(globalThis.document.querySelector('#elapsed')?.textContent) > 1);
  await press('play');
  assert.match(await button('play').innerText(), /Resume/);
  if (touch) await press('finish');
  else {
    // A second click may land on Undo as playback controls change.
    const end = await button('finish').boundingBox();
    await page.mouse.dblclick(end.x + end.width / 2, end.y + end.height / 2);
    assert.match(await button('play').innerText(), /Replay wave/);
  }
  const expected = act(stored, ['wave']);
  assert.equal(Number(await text('#hp')), expected.hp);
  assert.equal(await page.locator('.report .comparison strong').count(), 2);
  await press('rewind');
  assert.equal(await fitted(), 3);
  assert.equal(Number(await text('#hp')), stored.hp);
  if (LATEST > 1) {
    for (const version of [1, LATEST]) {
      await press('settings');
      await page.selectOption('#version', String(version));
      assert.equal(await fitted(), 2);
      assert.ok((await text('#location')).endsWith('v' + version));
    }
  }

  await press('run');
  await press('mode');
  const choices = await page.locator('[data-do="pick-mode"]').evaluateAll(items => items.map(el => el.dataset.id));
  assert.deepEqual(choices, modes.map(m => m.id));
  await press('pick-mode', '[data-id="direct"]');
  assert.ok(await button('play').isDisabled());
  assert.equal(await page.locator('#machine option').count(), families.length);
  await page.selectOption('#machine', 'wheel');
  await testPlacement(page, touch, stored.seed, press);
  const balance = Number(await text('#scrap'));
  await press('play');
  await press('finish');
  await page.locator('dialog[open] .cards').waitFor();
  await layout(page);
  assert.equal(Number(await text('#scrap')), balance + INCOME);
  await press('close');
  assert.match(await button('play').innerText(), /Open Forge/);
  await press('play');
  const host = page.locator('.cards button').filter({ hasText: families.find(f => f.id === 'wheel').name }).first();
  if (touch) await host.tap();
  else await host.click();
  assert.equal(await fitted(), 0);
  await press('fit');
  assert.equal(await fitted(), 1);
  await press('undo');
  assert.equal(await fitted(), 0);
  await press('undo');
  await press('choose', '[data-id="-1"]');
  assert.match(await button('known').textContent(), /\(0\)/);
  await press('retry');
  assert.ok(await button('play').isDisabled());
  assert.equal(Number(await text('#scrap')), balance + PRICE);
  if (touch) {
    const { width, height } = page.viewportSize();
    await page.setViewportSize({ width: height, height: width });
    await layout(page);
  }
}

async function examples(page, home) {
  const press = selector => page.locator('[data-do="' + selector + '"]:visible').first().click();
  // Links on the same page exercise the hash listener as well as decoding.
  for (const name of ['retort', 'skipper']) {
    await page.goto(home + '#try/' + name);
    await page.locator('dialog[open] .cards').waitFor();
    assert.equal(await page.locator('#scrap').textContent(), '80');
    await press('close');
  }
  const resolve = async hp => {
    await press('play');
    await press('finish');
    await page.locator('.report .wire').waitFor();
    assert.equal(Number(await page.locator('#hp').innerText()), hp);
    await layout(page);
  };
  await press('settings');
  await page.locator('[data-do="try"][data-id="switchboard"]').click();
  await resolve(10);
  assert.equal(await page.locator('.report .wire strong').innerText(), '0 HP');
  await page.goto(home + '#try/lanterns');
  await page.locator('#location').filter({ hasText: '41029' }).waitFor();
  await resolve(0);
  assert.equal(await page.locator('.report .wire strong').innerText(), '7 HP');
  await press('rewind');
  await press('sites');
  await page.locator('[data-do="pick-site"][data-id="2"]').click();
  await page.locator('[data-do="fit"][data-id="escapement-throw"]').click();
  await resolve(10);
}
