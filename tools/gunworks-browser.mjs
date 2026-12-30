// Exercise the production build locally or pass the deployed review URL.
// Set WEBKIT=1 for the WebKit touch pass.
import { chromium, webkit, devices } from 'playwright';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { webkitOptions } from './cloud-webkit.mjs';
const url = process.argv[2],
  isW = !!process.env.WEBKIT;
const server = url
  ? null
  : await preview({ root: 'packages/app', preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const proxy = url && process.env.HTTPS_PROXY;
const target = url ?? server.resolvedUrls.local[0] + 'visual-review/works/';
const engine = isW ? webkit : chromium;
const browser = await engine.launch({
  ...(isW ? webkitOptions(engine) : { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || engine.executablePath() }),
  proxy: proxy ? { server: proxy } : undefined,
});
const errors = [];
try {
  const page = await browser.newPage({ ...devices['iPad (gen 7)'], viewport: { width: 1180, height: 820 } });
  page.on('pageerror', (err) => {
    console.error(err);
    errors.push(err.message);
  });
  page.setDefaultTimeout(23000);
  const r = await page.goto(target, { timeout: 38000 });
  console.log(r.status(), page.url());
  assert.equal(r.status(), 200);
  assert.equal(page.url(), target);
  const hit = (sel) => page.locator(sel).tap({ timeout: 18000 });

  const base = target.split('?')[0];
  const selected = async (s) => assert.equal(await page.locator(s).getAttribute('aria-pressed'), 'true', s);
  const text = (s) => page.locator(s).innerText();
  const check = async () => {
    await page.waitForTimeout(220);
    const [overflow, clipped] = await page.evaluate(() => [
      globalThis.document.documentElement.scrollWidth - globalThis.innerWidth,
      [...globalThis.document.querySelectorAll('button')]
        .filter(
          (e) => e.clientWidth && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2),
        )
        .map((e) => e.innerText),
    ]);
    assert.ok(overflow <= 1);
    assert.deepEqual(clipped, []);
  };
  const pause = async () => {
    // Both banks stay mounted. On a relic deep link the first button
    // in the DOM belongs to the hidden tower bank.
    await page.locator('nav button[aria-pressed="true"]:visible').waitFor();
    if ((await text('#play')) === 'Pause') await hit('#play');
  };
  await pause();
  await check();
  await hit('[data-rate="0.25"]');
  await hit('#shot');
  assert.match(await text('#shot'), /Impact/);
  const launch = await text('output');
  await hit('#shot');
  assert.notEqual(await text('output'), launch);
  assert.match(await text('#shot'), /Next shot/);
  await hit('#turn');
  await hit('#turn');
  await selected('#turn');
  await hit('[data-cam=fit]');
  assert.ok(await page.locator('#detail').isDisabled());
  await hit('[data-cam=junction]');
  await hit('[data-look=terrace]');
  await hit('button[data-bank=relics]');
  for (const k of ['power', 'range', 'haste']) {
    await hit('nav [data-relic=' + k + ']');
    await selected('nav [data-relic=' + k + ']');
    await selected('[data-cam=close]');
    assert.ok(await page.locator('#parts [data-inspect]').count());
    await check();
  }
  await hit('button[data-mode=lineup]');
  await hit('#rack [data-relic=power]');
  await hit('#shot');
  await selected('button[data-mode=field]');
  await page.locator('#parts button').first().tap();
  await selected('button[data-bank=towers]');
  await hit('#idle');
  await selected('#idle');
  await hit('#idle');
  await hit('#detail');
  await hit('#detail');
  await selected('#detail');
  for (const k of ['gun', 'laser', 'missile', 'tesla', 'frost', 'mortar']) {
    await hit('[data-tower=' + k + ']');
    await selected('[data-cam=close]');
    await hit('#parts [data-branch="1"]');
    await hit('#shot');
    await hit('#shot');
    await hit('#parts [data-branch="2"]');
    await check();
  }
  await hit('button[data-mode=lineup]');
  await hit('#right');
  assert.equal(await text('#bearing'), 'South');
  await hit('#right');
  await page.setViewportSize({ width: 820, height: 1180 });
  await check();
  await hit('button[data-bank=relics]');
  await hit('nav [data-relic=range]');
  await check();
  await hit('button[data-bank=towers]');
  await hit('[data-tower=tesla]');
  assert.ok(await page.locator('#right').isDisabled());
  await hit('#shot');
  await pause();
  await hit('button[data-mode=field]');
  await hit('[data-look=ruins]');
  await hit('#shot');
  await check();
  await page.setViewportSize({ width: 390, height: 844 });
  await check();
  await hit('[data-tower=missile]');
  await check();
  await hit('button[data-mode=lineup]');
  await check();
  await page.setViewportSize({ width: 1180, height: 820 });
  for (const q of [
    '?view=lineup&tower=mortar',
    '?view=lineup&bank=relics',
    '?camera=close&relic=power',
    '?camera=close&tower=laser&style=arc&t=5.95&rate=0.25',
    '?camera=close&tower=mortar&t=3.22&still',
  ]) {
    const response = await page.goto(base + q, { timeout: 45000 });
    assert.equal(response.status(), 200);
    assert.equal(page.url(), base + q);
    await pause();
    await check();
    if (q.includes('relic')) await selected('button[data-bank=relics]');
    else await selected(q.includes('laser') ? '[data-tower=laser]' : '[data-tower=mortar]');
    await selected(q.includes('lineup') ? 'button[data-mode=lineup]' : '[data-cam=close]');
  }
  assert.deepEqual(errors, []);
  console.log('Review entry and deep links, shot/impact, 6 families, both upgrades, 3 viewports OK');
} finally {
  await browser.close();
  await server?.close();
}
