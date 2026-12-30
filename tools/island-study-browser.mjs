// Run after npm run build. Pass the actual Pages URL to exercise the same
// flow in a clean browser with no workspace cookies or saved sign-in.
import { strict as assert } from 'node:assert';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';

const url = process.argv[2];
const server = url
  ? null
  : await preview({
      root: 'packages/app',
      preview: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    });
const target = url ?? new URL('island-study/', server.resolvedUrls.local[0]).href;
let browser;
try {
  const proxy = url && process.env.HTTPS_PROXY;
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    proxy: proxy ? { server: proxy } : undefined,
  });
  const page = await browser.newPage(devices['iPad (gen 7)']);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    console.log(r.status(), r.url());
    if (!r.ok()) errors.push(r.url());
  });
  const response = await page.goto(target);
  assert.equal(response.status(), 200);
  assert.equal(page.url(), target);
  assert.match(await page.title(), /Island 1 replay/);
  await page.waitForSelector('#a[aria-pressed=true]');
  const tap = (selector) => page.locator(selector).tap();
  const scene = () => page.locator('canvas').evaluate((c) => c.toDataURL());

  for (const [width, height] of [
    [1180, 820],
    [820, 1180],
    [1024, 768],
    [768, 1024],
    [744, 1133],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    assert(await page.locator('html').evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert(await page.locator('button').evaluateAll((list) => list.every((b) => b.clientHeight >= 44)));
    await tap('#p');
    const still = await scene();
    await page.waitForTimeout(150);
    assert(still === (await scene()), 'Pause should freeze the wave');
    await tap('#b');
    assert(still !== (await scene()), 'Switching letters should redraw even during pause');
    await tap('#m');
    assert.equal(await page.locator('#m').innerText(), 'Close menu');
    await tap('#native');
    assert(
      await page.locator('#viewport').evaluate((v) => v.scrollLeft > 0 && v.scrollWidth > v.clientWidth),
    );
    await tap('#a');
    await tap('#native');
    await tap('#m');
    for (const rate of [1, 2, 1.5]) {
      const control = page.locator('[data-rate="' + rate + '"]');
      await control.tap();
      assert.equal(await control.getAttribute('aria-pressed'), 'true');
    }
    await tap('#reset');
    const start = await scene();
    await page.waitForTimeout(250);
    assert(start !== (await scene()), 'Replay should restart the animation');
    console.log('Passed', width, height);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server?.close();
}
