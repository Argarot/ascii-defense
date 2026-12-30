// Verify the public studies as a signed-out player or use the production build locally.
import { chromium, devices } from 'playwright';
import { preview } from 'vite';
import assert from 'node:assert/strict';

const url = process.argv[2];
const server = url
  ? null
  : await preview({ root: 'packages/app', preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const target = url ?? server.resolvedUrls.local[0] + 'visual-review/';
const proxy = url && process.env.HTTPS_PROXY;
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    proxy: proxy ? { server: proxy } : undefined,
  });
  const page = await browser.newPage(devices['iPad (gen 7)']);
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.setDefaultTimeout(6000);
  const response = await page.goto(target, { timeout: 40000 });
  assert.equal(response.status(), 200);
  assert.equal(page.url(), target);
  for (const [width, height] of [
    [1180, 820],
    [820, 1180],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ['enemies', 'terrain', 'towers']) {
      await page.locator('nav a[href="#' + name + '"]').tap();
      await page.locator('nav [aria-current][href="#' + name + '"]').waitFor();
      if (name === 'enemies' && (await page.locator('#motion').innerText()) === 'Pause')
        await page.locator('#motion').tap();
      const [before, after] = await page.locator('canvas').evaluateAll((cs) => cs.map((c) => c.toDataURL()));
      assert.notEqual(before, after, name + ' must show two different renders');
      assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth), width);
      if (name === 'enemies') {
        await page.locator('#scale').tap();
        assert.equal(await page.locator('canvas').first().getAttribute('width'), '540');
        await page.locator('#scale').tap();
      }
      if (process.env.CAPTURE)
        await page.screenshot({ scale: 'css', path: '/tmp/AD-' + width + name + '.png', fullPage: true });
    }
    console.log('Visual review passed', width);
  }
  // Archived character comparisons replace the walker pass of StudyView.
  // Switching style must repaint the same paused battle in each one.
  await page.setViewportSize({ width: 1180, height: 820 });
  for (const [route, a, b] of [
    ['roster/', 'live', 'cipher'],
    ['characters/', 'live', 'shape'],
    ['characters/?ink', 'compact', 'ink'],
    ['characters/?volume', 'machine', 'shell'],
  ]) {
    const response = await page.goto(new URL(route, target).href, { timeout: 40000 });
    assert.equal(response.status(), 200);
    await page.locator('[data-tick]').first().tap();
    const frame = async (mode) => {
      await page.locator('[data-mode="' + mode + '"]').tap();
      return page.locator('#field').evaluate((canvas) => canvas.toDataURL());
    };
    const first = await frame(a);
    assert.notEqual(first, await frame(b), route + ' must change sprites');
    assert.equal(first, await frame(a), route + ' must stay on the same tick');
  }
  // A camera shortcut must work before any Fit landscape is attached.
  for (const camera of ['grove', 'peaks', 'bend', 'shore']) {
    const link = new URL('./highlands/?look=terrace&camera=' + camera, target).href;
    const response = await page.goto(link, { timeout: 40000 });
    assert.equal(response.status(), 200);
    await page.locator('[data-camera="' + camera + '"][aria-pressed=true]').waitFor();
    assert.equal(await page.locator('#lod').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-camera=fit]').tap();
    assert.equal(await page.locator('#lod').isDisabled(), true);
  }
  const final = new URL('./highlands/?final&camera=peaks&rough=pits', target).href;
  assert.equal((await page.goto(final, { timeout: 40000 })).status(), 200);
  await page.locator('[data-kind=pits][aria-pressed=true]').waitFor();
  await page.locator('[data-camera=peaks][aria-pressed=true]').waitFor();
  await page.locator('[data-kind=mixed]').tap();
  const joined = page.locator('#joined');
  assert.equal(await joined.getAttribute('aria-pressed'), 'true');
  await joined.tap();
  assert.equal(await joined.getAttribute('aria-pressed'), 'false');
  await joined.tap();
  await page.locator('#build').tap();
  assert.match(await page.locator('#caption').innerText(), /Needs foundation/);
  await page.locator('#relief').tap();
  assert.equal(await page.locator('#relief').getAttribute('aria-pressed'), 'false');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server?.close();
}
