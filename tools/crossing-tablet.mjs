// After npm run build, run locally or pass the exact public game URL.
// Exercise production controls in fresh, signed-out contexts.
// All nine sizes by default. CI splits WebKit across two runners:
// node tools/crossing-tablet.mjs [URL] --webkit --group=phone-laptop
// node tools/crossing-tablet.mjs [URL] --webkit --group=tablet
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, webkit, devices } from 'playwright';
import { preview } from 'vite';
import { PLAYABLE_TOWERS, TOWERS } from './crossing-registry.mjs';
import { deviceRun } from './device-cases.mjs';
import { verifyRelease } from './release-info.mjs';
import { webkitOptions } from './cloud-webkit.mjs';

const { url, useWebKit, cases } = deviceRun(process.argv.slice(2), process.env);
const engine = useWebKit ? webkit : chromium;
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
  browser = await engine.launch({
    ...(useWebKit ? webkitOptions(engine) : { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined }),
    proxy: proxy ? { server: proxy } : undefined,
  });
  const target = url ?? server.resolvedUrls.local[0] + '?seed=1';
  // Set the viewport before navigation. With a height-only resize WebKit
  // can keep the original layout viewport and centre native dialogs in the new one.
  const profiles = {
    laptop: {},
    phone: engine === chromium ? devices['Pixel 7'] : devices['iPhone 13'],
    tablet: devices['iPad (gen 7)'],
  };
  for (const [profile, width, height, resize] of cases) {
    const started = performance.now();
    const viewport = { width, height };
    const page = await browser.newPage({ ...profiles[profile], viewport, screen: viewport });
    page.setDefaultTimeout(10000);
    const errors = [];
    const diagnostics = [];
    const report = { engine: engine.name(), version: browser.version(), profile, target, errors, diagnostics, step: 'load' };
    page.on('pageerror', (e) => errors.push(e.stack || e.message));
    page.on('console', msg => { if (msg.type() === 'error') diagnostics.push(msg.location().url + ' ' + msg.text()); });
    page.on('requestfailed', req => diagnostics.push(req.url() + ' ' + req.failure()?.errorText));
    const tracing = page.context().tracing;
    await tracing.start({ snapshots: true });
    try {
      await exercise(page, target, profile, resize, report);
      assert.deepEqual(errors, []);
    } catch (error) {
      const dir = 'out/qa/' + engine.name() + '-' + profile;
      await mkdir(dir, { recursive: true });
      const failure = { ...report, viewport: page.viewportSize(), error: error.stack };
      console.error(failure);
      if (process.env.GITHUB_ACTIONS === 'true') {
        const summary = [engine.name(), profile, report.step, error.actual && JSON.stringify(error.actual), error.message]
          .filter(Boolean).join(' · ').slice(0, 800).replaceAll('%', '%25').replace(/[\r\n]+/g, ' ');
        console.error('::error::' + summary);
      }
      await writeFile(dir + '/failure.json', JSON.stringify(failure, null, 2));
      await page.screenshot({ path: dir + '/failure.png', timeout: 5000 }).catch(console.error);
      await tracing.stop({ path: dir + '/trace.zip' }).catch(console.error);
      throw error;
    }
    await tracing.stop();
    await page.context().close();
    console.log('Passed', width, height, Math.round(performance.now() - started), 'ms');
  }
} finally {
  await browser?.close();
  await server?.close();
}

async function exercise(page, target, profile, resize, report) {
  const phone = profile === 'phone';
  const laptop = profile === 'laptop';
  // A bare visit and a saved Crossing island share an entry module. Exercise
  // both in the existing device matrix, including the deployed revision.
  report.step = 'launch the Workshop at the public root';
  const home = new URL(target);
  home.searchParams.delete('seed');
  home.searchParams.delete('classic');
  const workshop = await page.goto(home.href, { timeout: 40000 });
  assert.equal(workshop.status(), 200);
  await page.locator('#board').waitFor();
  await verifyRelease(page);
  await page.locator('#field #board[data-detail="1"]').waitFor();
  await page.locator('#wave').filter({ hasText: /^1\s*\/\s*6$/ }).waitFor();
  const press = key => {
    report.step = 'Workshop ' + key;
    const button = page.locator('[data-act="' + key + '"]:visible').first();
    return laptop ? button.click() : button.tap();
  };
  assert.equal(await page.locator('#cash').textContent(), '100');
  assert.ok(await page.locator('#launch').isDisabled());
  await press('wheel');
  await press('sites');
  await press('pick-site');
  assert.equal(await page.locator('#cash').textContent(), '100');
  await press('confirm');
  assert.equal(await page.locator('#cash').textContent(), '50');
  await press('launch');
  await press('pause');
  await press('finish');
  await page.locator('#dialog[open] [data-act="choose"]').first().waitFor();
  assert.equal(await page.locator('#cash').textContent(), '90');
  report.step = 'open the seeded Crossing battle';
  const response = await page.goto(target, { timeout: 40000 });
  assert.equal(response.status(), 200);
  assert.equal(page.url(), target);
  await verifyRelease(page);
  report.bundle = await page.locator('script[type=module][src]').first().getAttribute('src');
  console.log('Loaded', profile, report.bundle);
  const activate = (el) => laptop ? el.click() : el.tap();
  const tap = (id) => {
    report.step = 'activate ' + id;
    return activate(page.locator('[data-act="' + id + '"]'));
  };
  const point = (x, y) => laptop ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
  // The empty launch button exists before the worker responds on a cold load.
  // Wait for both an island code and the planning frame, including on retry.
  const ready = async () => {
    await page.locator('#island').filter({ hasText: /^ISLAND C[0-9]{6}$/ }).waitFor();
    await page.locator('#launch:enabled').filter({ hasText: 'Launch wave' }).waitFor();
  };
  const counters = () => page.locator('#island, #cash, #hp, #wave').allTextContents();
  const dialog = page.locator('#dialog[open]');
  // Compare the public build with the approved cut, independently of the
  // catalogue. Test hidden buttons too, since keyboard handlers can reach them.
  const checkRetirements = async () => {
    const retired = ['forge', 'haste', 'power', 'range', 'frost', 'missile'];
    const controls = await page.locator('[data-act]').evaluateAll(els => els.map(el => el.dataset.act));
    assert.deepEqual(controls.filter(id => retired.includes(id)), []);
    assert.equal(await page.locator('[data-blueprint]').count(), 0);
    assert.doesNotMatch(await page.locator('#app').innerText(), /\b(relics?|forge|overclock|ember|prism|frost|missile)\b/i);
  };

  const checkTray = async () => {
    await checkRetirements();
    const actions = await page.locator('#tools .tile').evaluateAll(els => els.map(el => el.dataset.act));
    assert.deepEqual(actions, [...PLAYABLE_TOWERS, 'base']);
  };

  // Exercise pointer hit-testing in the production bundle. An armed
  // Mortar safely rejects rough ground and opens a preview on a valid pad.
  // No development-only projection API or hard-coded camera coordinates.
  async function purchase() {
    const board = await page.locator('#board').boundingBox();
    const confirm = page.locator('[data-act=confirm]');
    const cash = page.locator('#cash');
    assert.equal(await cash.innerText(), '180');
    if (laptop) await page.keyboard.press('4');
    else await tap('mortar');
    const offsets = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74];
    for (const u of offsets) {
      for (const v of offsets) {
        const x = Math.round(board.x + u * board.width);
        const y = Math.round(board.y + v * board.height);
        report.step = 'preview mortar at ' + x + ',' + y;
        await point(x, y);
        if (!(await confirm.isVisible())) continue;
        assert.equal(await cash.innerText(), '180');
        if (laptop) {
          const direction = page.locator('.compass button[aria-pressed=true]');
          const old = await direction.getAttribute('data-act');
          await page.keyboard.press('r');
          assert.notEqual(await direction.getAttribute('data-act'), old);
          await page.keyboard.press('Enter');
        } else {
          await page.locator('.compass button[aria-pressed=false]').first().tap();
          await confirm.tap();
        }
        await cash.filter({ hasText: /^100$/ }).waitFor();
        await point(x, y);
        await tap('siege');
        await cash.filter({ hasText: /^60$/ }).waitFor();
        await tap('sell');
        await cash.filter({ hasText: /^144$/ }).waitFor();
        let balance = 144;
        for (const kind of ['cannon', 'pump']) {
          const def = TOWERS[kind];
          await tap(kind);
          await point(x, y);
          await confirm.waitFor();
          await point(x, y);
          await confirm.waitFor();
          assert.equal(await cash.innerText(), String(balance));
          await checkLayout('#tools button');
          if (def.directional) await activate(page.locator('.compass button[aria-pressed=false]').first());
          await activate(confirm);
          balance -= def.cost;
          await cash.filter({ hasText: new RegExp('^' + balance + '$') }).waitFor();
          await point(x, y);
          await page.locator('[data-act=sell]').waitFor();
          await checkLayout('#tools button');
          assert.equal(await page.locator('.upgrade').count(), def.branches.length);
          if (def.directional) {
            await activate(page.locator('.compass button[aria-pressed=false]').first());
            assert.equal(await cash.innerText(), String(balance));
          }
          await tap('sell');
          balance += Math.round(0.7 * def.cost);
          await cash.filter({ hasText: new RegExp('^' + balance + '$') }).waitFor();
        }
        return;
      }
    }
    assert.fail('No buildable site responded to input');
  }

  async function interruptDrag() {
    report.step = 'lose focus during drag';
    const board = await page.locator('#board').boundingBox();
    const x = board.x + board.width / 2;
    const y = board.y + board.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 32, y);
    await page.locator('#board.moving').waitFor();
    // Headless tabs do not consistently cause window blur. Exercise the
    // production listener with a synthetic interruption during a real drag.
    await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));
    await page.locator('#board.moving').waitFor({ state: 'hidden' });
    await page.mouse.up();
    await page.keyboard.press('f');
  }

  // Check before tapping. Playwright otherwise scrolls a clipped button into view.
  async function checkLayout(scope) {
    report.step = 'check ' + scope + ' after ' + report.step;
    // After changing a dialog or rotating, let WebKit paint the new hit map.
    // A synchronous layout read alone can still hit the preceding screen.
    await page.evaluate(() => new Promise(resolve => {
      globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(() => resolve()));
    }));
    const clipped = await page.locator(scope).evaluateAll((elements, allowScroll) =>
      elements.flatMap((el) => {
        // Phones have intentionally scrollable inspectors and dialogs.
        // Only allow vertical movement within those panels.
        const panel = allowScroll && el.parentElement.closest('#tools, #dialog');
        if (panel && panel.scrollHeight > panel.clientHeight) {
          panel.scrollTop += el.getBoundingClientRect().top - panel.getBoundingClientRect().top - 4;
        }
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return [];
        const center = el.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const viewport = el.ownerDocument.documentElement;
        const obscured = (
          r.left < 0 ||
          r.top < 0 ||
          r.right > viewport.clientWidth ||
          r.bottom > viewport.clientHeight ||
          el.scrollWidth > el.clientWidth + 1 ||
          !el.contains(center)
        );
        return obscured ? [{
          control: el.dataset.act || el.id || el.tagName,
          viewport: [viewport.clientWidth, viewport.clientHeight],
          widths: [el.scrollWidth, el.clientWidth],
          hit: center?.dataset.act || center?.id || center?.tagName || 'none',
          containsHit: el.contains(center),
          bounds: [r.left, r.top, r.right, r.bottom],
        }] : [];
      }), phone,
    );
    assert.deepEqual(clipped, [], 'Clipped or obscured controls in ' + scope);
    assert.equal(await page.locator('#app svg').count(), 0, 'Pixel stamps returned');
  }

  const { width, height } = page.viewportSize();
  report.step = 'planning';
  assert.deepEqual(await page.evaluate(() => {
    const root = globalThis.document.documentElement;
    return [root.clientWidth, root.clientHeight];
  }), [width, height], 'Unexpected game viewport');
  await ready();
  await page.locator('#board[data-detail="1"]').waitFor({ timeout: 30000 });
  await page.screenshot({ path: 'out/qa/' + engine.name() + '-' + profile + '-' + width + 'x' + height + '.png', scale: 'css' });
  const before = await counters();
  if (!phone) assert((await page.locator('#tools .stamp[data-glyph]:visible').count()) > 0);
  if (!phone && width > height) assert(await page.locator('.wordmark[data-glyph]').isVisible());
  await checkLayout('header, #board, #app button');
  await checkTray();
  if (!phone) assert.equal(await page.locator('#tools').evaluate(el=>el.scrollHeight-el.clientHeight), 0);
  await tap('forecast');
  await checkLayout('#tools button');
  await tap('road-1');
  await tap('later');
  await activate(page.locator('.pack').first());
  assert((await page.locator('#dossier').innerText()).includes('HP'));
  assert.equal(await dialog.count(),0);
  await tap('cancel');
  await tap('menu');
  await checkLayout('#dialog, #dialog button');
  await checkRetirements();
  await tap('manual');
  await checkLayout('#dialog, #dialog button');
  await checkRetirements();
  await tap('back');
  await tap('resume');
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await counters(), before, 'The manual changed battle state');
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
  if (laptop) await interruptDrag();
  await purchase();
  report.step = 'launch wave';
  if (laptop) await page.keyboard.press('Space');
  else await tap('launch');
  await page.locator('[data-act=pause]:enabled').waitFor();
  await checkLayout('header, #app button');
  if (resize) {
    const resized = laptop ? { width: 1440, height: 900 } : { width: height, height: width };
    report.step = 'resize during combat';
    const island = await page.locator('#island').textContent();
    await page.setViewportSize(resized);
    await checkLayout('header, #board, #app button');
    await tap('two');
    assert.equal(await page.locator('[data-act=two]').getAttribute('aria-pressed'), 'true');
    await page.setViewportSize({ width, height });
    await tap('one');
    assert.equal(await page.locator('#island').textContent(), island);
  }
  await tap('forecast');
  assert.equal(await dialog.count(),0);
  assert.equal(await page.locator('[data-act=pause]').isEnabled(),true);
  await tap('cancel');
  report.step = 'pause and resume';
  if (laptop) await page.keyboard.press('Space');
  else await tap('pause');
  await dialog.waitFor();
  if (laptop) {
    assert.equal(await dialog.locator(':focus').getAttribute('data-act'), 'resume');
    await page.keyboard.press('Escape');
  } else await tap('resume');
  await dialog.waitFor({ state: 'hidden' });
  await tap('menu');
  await tap('retry');
  await ready();
  await checkTray();
  assert.deepEqual(await counters(), before, 'Retry should reset the same island');
  await tap('gun');
  assert.equal(await page.locator('[data-act=gun]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-act=confirm]').count(), 0);
  assert.deepEqual(await counters(), before, 'Retry must not retain a target');
}
