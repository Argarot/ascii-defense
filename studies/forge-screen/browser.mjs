/* global document, innerWidth */
import console from 'node:console';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';
import { webkitOptions } from '../../tools/cloud-webkit.mjs';

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === webkit ? webkitOptions(webkit) : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1140, height: 930 }, hasTouch: true });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL('out/forge-screen/play.html').href);
    const check = async (id, expected) => assert.equal(await page.textContent('#' + id), expected);
    await check('status', 'Drop earned');
    await check('scrap', '60');
    await page.click('#opening');
    await page.click('#contact');
    await check('phase', '1 / 2');
    await page.click('#end');
    await check('scrap', '60');
    for (const [part, leaks] of [
      ['Skip', [4, 5]],
      ['Echo', [4, 0]],
      ['Imprint', [0, 0]],
    ]) {
      for (const [i, id] of ['press', 'bell'].entries()) {
        await page.locator('#hands button').getByText(part, { exact: true }).click();
        await page.click('#' + id);
        await page.click('#contact');
        await check('phase', '2 / 2');
        await check('scrap', '0');
        if (id === 'bell' && part === 'Echo') {
          await page.click('#burst');
          await check('clock', '19.90 s');
          await page.screenshot({ path: 'out/forge-screen/' + engine.name() + '.png' });
        }
        await page.click('#end');
        await check('leaks', String(leaks[i]));
        await check('status', leaks[i] >= 4 ? 'Core lost' : 'Core held');
      }
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page.selectOption('#seed', '44');
    await page.tap('#comparison summary');
    await page.tap('[data-key="rivetsbell"]');
    await page.tap('#end');
    await check('leaks', '2');
    await page.tap('[data-key="bothbell"]');
    await page.tap('#end');
    await check('leaks', '0');
    await page.selectOption('#threat', 'bolter');
    await page.tap('#reset');
    await check('status', 'Drop earned');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: 'out/forge-screen/' + engine.name() + '-phone.png', fullPage: true });
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'passed opening, matched outcomes, retry, touch and width');
  } finally {
    await browser.close();
  }
}
