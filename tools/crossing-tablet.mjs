// After npm run build, run locally or pass the exact public game URL.
// Exercise production controls with touch in a fresh, signed-out context.
import assert from 'node:assert/strict';
import { chromium, webkit, devices } from 'playwright';
import { preview } from 'vite';
import { TOWERS } from './crossing-registry.mjs';

const url = process.argv[2];
const server = url
  ? null
  : await preview({
      root: 'packages/app',
      preview: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    });
let browser;
try {
  const proxy = url && process.env.HTTPS_PROXY;
  const engine = process.env.WEBKIT === '1' ? webkit : chromium;
  browser = await engine.launch({
    executablePath: (engine === chromium && process.env.CHROMIUM_EXECUTABLE_PATH) || undefined,
    proxy: proxy ? { server: proxy } : undefined,
  });
  const page = await browser.newPage(devices['iPad (gen 7)']);
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const target = url ?? server.resolvedUrls.local[0] + '?seed=1';
  const response = await page.goto(target, { timeout: 40000 });
  assert.equal(response.status(), 200);
  assert.equal(page.url(), target);
  console.log('Loaded', await page.locator('script[type=module][src]').first().getAttribute('src'));
  const tap = (id) => page.locator('[data-act="' + id + '"]').tap();
  // The empty launch button exists before the worker responds on a cold load.
  // Wait for both an island code and the planning frame, including on retry.
  const ready = async () => {
    await page.locator('#island').filter({ hasText: /^ISLAND C[0-9]{6}$/ }).waitFor();
    await page.locator('#launch:enabled').filter({ hasText: 'Launch wave' }).waitFor();
  };
  const counters = () => page.locator('#island, #cash, #hp, #wave').allTextContents();
  const dialog = page.locator('#dialog[open]');

  // Exercise real touch hit-testing in the production bundle. An armed
  // Mortar safely rejects rough ground and opens a preview on a valid pad.
  // No development-only projection API or hard-coded camera coordinates.
  async function purchase() {
    const board = await page.locator('#board').boundingBox();
    const confirm = page.locator('[data-act=confirm]');
    const cash = page.locator('#cash');
    assert.equal(await cash.innerText(), '180');
    await tap('mortar');
    const offsets = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74];
    for (const u of offsets) {
      for (const v of offsets) {
        const x = Math.round(board.x + u * board.width);
        const y = Math.round(board.y + v * board.height);
        await page.touchscreen.tap(x, y);
        if (!(await confirm.isVisible())) continue;
        await page.locator('.compass button[aria-pressed=false]').first().tap();
        await confirm.tap();
        await cash.filter({ hasText: /^100$/ }).waitFor();
        await page.touchscreen.tap(x, y);
        await tap('siege');
        await cash.filter({ hasText: /^60$/ }).waitFor();
        await tap('sell');
        await cash.filter({ hasText: /^144$/ }).waitFor();
        let balance = 144;
        for (const kind of ['cannon', 'pump']) {
          const def = TOWERS[kind];
          await tap(kind);
          await page.touchscreen.tap(x, y);
          if (def.directional) {
            await confirm.waitFor();
            await checkLayout('#tools button');
            await page.locator('.compass button[aria-pressed=false]').first().tap();
            await confirm.tap();
          }
          balance -= def.cost;
          await cash.filter({ hasText: new RegExp('^' + balance + '$') }).waitFor();
          await page.touchscreen.tap(x, y);
          await page.locator('[data-act=sell]').waitFor();
          await checkLayout('#tools button');
          assert.equal(await page.locator('.upgrade').count(), def.branches.length);
          if (def.directional) {
            await page.locator('.compass button[aria-pressed=false]').first().tap();
            assert.equal(await cash.innerText(), String(balance));
          }
          await tap('sell');
          balance += Math.round(0.7 * def.cost);
          await cash.filter({ hasText: new RegExp('^' + balance + '$') }).waitFor();
        }
        return;
      }
    }
    assert.fail('No buildable site responded to touch');
  }

  // Check before tapping. Playwright otherwise scrolls a clipped button into view.
  async function checkLayout(scope) {
    const clipped = await page.locator(scope).evaluateAll((elements) =>
      elements
        .filter((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          const center = el.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          const viewport = el.ownerDocument.documentElement;
          return (
            r.left < 0 ||
            r.top < 0 ||
            r.right > viewport.clientWidth ||
            r.bottom > viewport.clientHeight ||
            el.scrollWidth > el.clientWidth + 1 ||
            !el.contains(center)
          );
        })
        .map((el) => el.dataset.act || el.dataset.blueprint || el.id || el.tagName),
    );
    assert.deepEqual(clipped, [], 'Clipped or obscured controls in ' + scope);
    assert.equal(await page.locator('#app svg').count(), 0, 'Pixel stamps returned');
  }

  for (const [width, height] of [
    [1180, 820],
    [820, 1180],
    [1024, 768],
    [768, 1024],
    [744, 1133],
  ]) {
    await page.setViewportSize({ width, height });
    await ready();
    const before = await counters();
    assert((await page.locator('#tools .stamp[data-glyph]:visible').count()) > 0);
    if (width > height) assert(await page.locator('.wordmark[data-glyph]').isVisible());
    await checkLayout('header, #board, #app button');
    assert.deepEqual(await page.locator('.arsenal button').evaluateAll(els => els.map(el => el.dataset.act)), Object.keys(TOWERS));
    assert.equal(await page.locator('#tools').evaluate(el=>el.scrollHeight-el.clientHeight), 0);
    await tap('forecast');
    await checkLayout('#tools button');
    await tap('road-1');
    await tap('later');
    await page.locator('.pack').first().tap();
    assert((await page.locator('#dossier').innerText()).includes('HP'));
    assert.equal(await dialog.count(),0);
    await tap('cancel');
    await tap('menu');
    await checkLayout('#dialog, #dialog button');
    await tap('forge');
    await checkLayout('#dialog, #dialog button');
    const choices = dialog.locator('button[data-blueprint]');
    const blueprint = dialog.locator('#blueprint');
    assert.equal(await choices.count(), 3);
    for (let step = 0; step < 3; step++) {
      const choice = choices.nth((step + 1) % 3);
      if ((await choice.getAttribute('aria-pressed')) === 'true') continue;
      const old = await blueprint.innerText();
      await choice.tap();
      assert.equal(await choice.getAttribute('aria-pressed'), 'true');
      assert.equal(await dialog.locator('[data-blueprint][aria-pressed=true]').count(), step + 1);
      assert.notEqual(await blueprint.innerText(), old);
    }
    assert.match(await blueprint.innerText(), /3 linked/);
    assert.deepEqual(await blueprint.locator('.stat b').allTextContents(), ['12', '2.5', '5']);
    for (const [kind, def] of Object.entries(TOWERS).slice(1)) {
      await tap('forward');
      assert((await blueprint.innerText()).toLowerCase().includes(def.name.toLowerCase()));
      const stats = await blueprint.locator('.stat b').allTextContents();
      if (kind === 'frost') assert.deepEqual(stats, ['6', '1.25', '3.75']);
      if (kind === 'cannon') assert.deepEqual(stats, ['45', '90', '1.25', '5']);
      if (kind === 'pump') assert.deepEqual(stats, ['15', '1.25', '3.75']);
      await checkLayout('#dialog, #dialog button');
    }
    await tap('forward'); // wrap back to Gunner
    await choices.first().tap();
    assert.match(await blueprint.innerText(), /2 linked/);
    assert.deepEqual(await blueprint.locator('.stat b').allTextContents(), ['12', '2', '5']);
    await tap('back');
    await tap('manual');
    await checkLayout('#dialog, #dialog button');
    await tap('back');
    await tap('resume');
    await dialog.waitFor({ state: 'hidden' });
    assert.deepEqual(await counters(), before, 'The Forge changed battle state');
    if (width === 1180 || width === 820) {
      // Wait for each real sheet in the production bundle. A magnified
      // fallback can look convincing while a worker or one model fails.
      const detail = (n) => page.locator('#board[data-detail="' + n + '"]').waitFor({ timeout: 30000 });
      await detail(1);
      for (let i = 0; i < 4; i++) await tap('plus');
      await detail(2);
      for (let i = 0; i < 3; i++) await tap('plus');
      await detail(3);
      await tap('fit');
      await detail(1);
      assert.deepEqual(await counters(), before, 'Zoom changed the battle');
    }
    await purchase();
    await tap('launch');
    await page.locator('[data-act=pause]:enabled').waitFor();
    await checkLayout('header, #app button');
    await tap('forecast');
    assert.equal(await dialog.count(),0);
    assert.equal(await page.locator('[data-act=pause]').isEnabled(),true);
    await tap('cancel');
    await tap('pause');
    await dialog.waitFor();
    await tap('resume');
    await dialog.waitFor({ state: 'hidden' });
    await tap('menu');
    await tap('retry');
    await ready();
    assert.deepEqual(await counters(), before, 'Retry should reset the same island');
    console.log('Passed', width, height);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server?.close();
}
