// Run after build.mjs, optionally passing a signed-out Pages URL with a cache-busting query.
/* global document, requestAnimationFrame */
import assert from 'node:assert/strict';
import console from 'node:console';
import { argv, env } from 'node:process';
import { pathToFileURL, URL } from 'node:url';
import { chromium, devices, webkit } from 'playwright';
import { webkitOptions } from '../../tools/cloud-webkit.mjs';
import examples from './evidence/examples.json' with { type: 'json' };

import variants from './evidence/variants.json' with { type: 'json' };

const target = argv[2] ? new URL(argv[2]) : pathToFileURL('out/rosters/play.html');
if (argv[2] && (target.protocol !== 'https:' || target.username || target.password || target.hash))
  throw Error('Supply the public HTTPS catalogue URL without credentials or a replay fragment.');
const trials = ['garden', 'circuit', 'foundry', 'wildcard'];

for (const engine of [chromium, webkit]) {
  const chrome = engine === chromium;
  const browser = await engine.launch({
    ...(chrome ? { executablePath: env.CHROMIUM_EXECUTABLE_PATH || undefined } : webkitOptions(engine)),
    proxy: argv[2] && env.HTTPS_PROXY ? { server: env.HTTPS_PROXY } : undefined,
  });
  try {
    for (const [name, width, height] of [
      chrome ? ['Desktop Chrome', 1366, 768] : ['Desktop Safari', 1440, 900],
      [chrome ? 'Pixel 7' : 'iPhone 13', 375, 812],
      ['iPad (gen 7)', 820, 1180],
    ]) {
      const device = devices[name];
      const viewport = { width, height };
      const page = await browser.newPage({ ...device, viewport, screen: viewport, deviceScaleFactor: 1 });
      page.setDefaultTimeout(10000);
      page.setDefaultNavigationTimeout(40000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      console.log(engine.name(), browser.version(), name, width, height);
      try {
        const response = await page.goto(target.href);
        if (argv[2]) assert.equal(response.status(), 200);
        assert.equal(page.url(), target.href);
        await exercise(page, device.hasTouch, viewport);
        assert.deepEqual(errors, []);
        console.log('Passed all four trials, replay, losses and layout');
      } catch (error) {
        console.error('Failed at', page.url().split('#')[1], page.viewportSize(), errors);
        throw error;
      } finally {
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
  }
}

async function exercise(page, touch, viewport) {
  const press = (selector) => (touch ? page.tap(selector) : page.click(selector));
  const check = async (id, expected) => assert.equal(await page.textContent('#' + id), expected);
  const bookmark = (code) => assert.equal(page.url(), target.href + '#' + code);
  const layout = async () => {
    const overflow = await page.evaluate((width) => {
      const clipped = [...document.querySelectorAll('main,.card,.pane,.panel,.choice,#guide,#data')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.id || el.className || el.tagName);
      if (document.documentElement.scrollWidth > width) clipped.push('page');
      return clipped;
    }, page.viewportSize().width);
    assert.deepEqual(overflow, []);
  };
  const submit = async (code) => {
    await page.fill('#entry', code);
    await press('#load button');
  };
  // After exercising the pointer controls, skip each recording through the same
  // buttons in one event loop turn. Check the plan and committed prefix at every wave.
  const replay = async ({ code, wave, hp, win }) => {
    const prefix = code.slice(0, -wave);
    await check('code', prefix);
    await check('core', 'Core 10 / 10');
    bookmark(code);
    const log = await page.evaluate((count) => {
      const steps = [];
      const pick = (selector) => document.querySelector(selector);
      for (let i = 0; i < count; i++) {
        const choices = [...document.querySelectorAll('.choice')];
        const selected = choices.indexOf(pick('.choice[aria-pressed=true]')) + 1;
        pick('#start:enabled').click();
        pick('#end:enabled').click();
        steps.push([selected, pick('#code').textContent]);
      }
      return steps;
    }, wave);
    assert.deepEqual(
      log,
      [...code.slice(-wave)].map((d, i) => [+d, code.slice(0, prefix.length + i + 1)]),
    );
    await check('code', code);
    bookmark(code);
    await check('core', 'Core ' + hp + ' / 10');
    await check('wave', 'Wave ' + wave + ' / 6');
    await check('stage', win ? 'All six waves survived' : 'Defence breached');
    assert.equal(await page.locator('#pips .done').count(), wave);
    assert.ok(await page.isVisible('#win'));
    await layout();
  };

  assert.equal(await page.locator('#cards .card').count(), 4);
  await layout();
  await submit('invalid');
  assert.ok(await page.isVisible('#alert'));
  assert.ok(await page.isVisible('#catalog'));
  for (const id of trials) {
    const { informed, loss } = examples[id];
    assert.ok(informed.win && informed.wave === 6 && informed.hp > 0);
    assert.ok(!loss.win && loss.hp === 0);
    await press('[data-game="' + id + '"]');
    const fresh = await page.textContent('#code');
    assert.ok(fresh.startsWith(id + '.') && fresh.endsWith('.'));
    bookmark(fresh);

    // Some random layouts lose immediately. Use a known survivor for the draft checks.
    const empty = id + '.7.7.';
    await page.goto(target.href + '#' + empty);
    await page.waitForFunction((code) => document.querySelector('#code').textContent === code, empty);
    bookmark(empty);
    await check('core', 'Core 10 / 10');
    assert.ok(await page.isDisabled('#start'));
    const openingForecast = await page.textContent('#forecast');
    if (touch) await press('.choice:nth-child(2)');
    else await page.keyboard.press('2');
    assert.ok(await page.isEnabled('#start'));
    await check('code', empty);
    if (touch) await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await layout();
    assert.ok(await page.isVisible('.choice:nth-child(2)[aria-pressed=true]'));
    await press('#start');
    assert.ok(await page.isDisabled('#start'));
    assert.ok(await page.isDisabled('#undo'));
    if (touch) await press('#pause');
    else await page.keyboard.press('Escape');
    await check('pause', 'Resume');
    const paused = await page.inputValue('#timeline');
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    assert.equal(await page.inputValue('#timeline'), paused);
    await page.selectOption('#speed', '1');
    await press('#pause');
    await page.waitForFunction((n) => +document.querySelector('#timeline').value > n, Number(paused));
    await press('#end');
    await check('code', empty + '2');
    await check('pause', 'Replay');
    assert.ok(await page.isDisabled('#start'));
    await press('.choice:nth-child(4)');
    const draftForecast = await page.textContent('#forecast');
    await check('core', 'Core 10 / 10');
    await layout();
    await press('#pause');
    await check('wave', 'Wave 1 / 6');
    await check('forecast', openingForecast);
    assert.ok(await page.isHidden('#choices'));
    await press('#end');
    await check('wave', 'Wave 2 / 6');
    await check('forecast', draftForecast);
    await check('core', 'Core 10 / 10');
    assert.ok(await page.isVisible('.choice:nth-child(4)[aria-pressed=true]'));
    assert.ok(await page.isEnabled('#start'));
    await check('code', empty + '2');
    await press('#undo');
    await check('code', empty);
    bookmark(empty);
    assert.ok(await page.isDisabled('#undo'));
    if (variants[id + '2']) {
      await press('#edition');
      bookmark(id + '2.7.7.');
      assert.ok(await page.isVisible('#variant'));
      await press('#edition');
      bookmark(empty);
    } else assert.ok(await page.isHidden('#edition'));
    if (touch) await page.setViewportSize(viewport);

    // Reload the linked plan in a fresh document. Purchases still require confirmation.
    await press('#recordings summary');
    await press('#examples button:text-is("Planned build")');
    bookmark(informed.code);
    await page.reload();
    await replay(informed);
    await press('#start');
    const prefix = informed.code.slice(0, -6);
    await check('code', prefix);
    bookmark(prefix);
    assert.ok(await page.isDisabled('#start'));
    await press('#home');
    assert.equal(page.url(), target.href);

    await submit(loss.code);
    await replay(loss);
    await press('#undo');
    await check('code', loss.code.slice(0, -1));
    bookmark(loss.code.slice(0, -1));
    assert.ok(await page.isHidden('#win'));
    await press('#home');
    const revised = variants[id + '2'];
    if (revised) {
      for (const item of [revised.informed, revised.loss]) {
        await submit(item.code);
        await replay(item);
        await press('#home');
      }
    }
  }
}
