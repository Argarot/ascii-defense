/** Run from repo root with Playwright Chromium installed.
 * Dev-only instrumentation gives us cell centres and immutable snapshots.
 * Browser events drive every action, including purchases across the worker.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { TOWERS } from './crossing-registry.mjs';
const server = await createServer({
  root: 'packages/app',
  server: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0] + '?seed=1');
  const state = () => page.evaluate(() => globalThis.__crossing.frame);
  const click = (id) => page.locator('[data-act="' + id + '"]').click();
  const board = page.locator('#board');
  const point = async (cell) => {
    const rect = await board.boundingBox();
    const p = await page.evaluate((id) => globalThis.__crossing.center(id), cell);
    return [p.x + rect.x, p.y + rect.y];
  };
  const select = async (cell) => page.mouse.click(...(await point(cell)));
  const place = async (tool, cell) => {
    await click(tool);
    await select(cell);
  };
  const ready = () => page.waitForFunction(() => globalThis.__crossing?.frame?.phase === 'planning');
  await ready();
  // Deliver both inputs in the same task. Otherwise the worker can post
  // its first frame between clicks and mask a lost pause or resume.
  const burst = (...actions) => page.evaluate((ids) => {
    for (const action of ids) globalThis.document.querySelector('[data-act="' + action + '"]').click();
  }, actions);
  await burst('launch', 'menu', 'manual');
  await page.waitForFunction(() => globalThis.__crossing.frame.phase === 'paused');
  assert.equal(await page.locator('#dialog[open]').count(), 1);
  const pausedWave = await state();
  assert.equal(
    await page.locator('.kicker span').textContent(),
    'Wave ' + pausedWave.wave + ' / ' + pausedWave.waves,
  );
  await click('back');
  await click('resume');
  await page.waitForFunction(() => globalThis.__crossing.frame.phase === 'running');
  const tick = (await state()).tick;
  await burst('menu', 'resume');
  await page.waitForFunction((t) => globalThis.__crossing.frame.tick > t + 2, tick);
  assert.equal(await page.locator('#dialog[open]').count(), 0);
  await click('menu');
  await click('retry');
  await ready();
  await page.evaluate(() => {
    const { document } = globalThis;
    document.querySelector('#launch').click();
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  await page.waitForFunction(() => globalThis.__crossing.frame.phase === 'paused');
  await click('retry');
  await ready();
  await click('forecast');
  await page.locator('.pack').last().click();
  assert.deepEqual(await page.locator('.pack[aria-pressed=true] span:first-child').allTextContents(), ['+11s']);
  await page.locator('[data-act=later]').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.dataset.act), 'later');
  await click('cancel');
  const { rough, road, cluster: [site, ember, clock, prism] } = await page.evaluate(() => {
    const m = globalThis.__crossing.island;
    const ready = m.cells.flatMap((kind, i) => kind === 'ready' ? [i] : []);
    const dx = (i) => i % m.width, dy = (i) => Math.floor(i / m.width);
    const distance = (i, j) => Math.max(Math.abs(dx(i) - dx(j)), Math.abs(dy(i) - dy(j)));
    const middle = Math.floor(m.cells.length / 2);
    ready.sort((i, j) => distance(i, middle) - distance(j, middle));
    const cluster = ready.map(i => [i, ...ready.filter(j => distance(i, j) === 1)])
      .find(group => group.length >= 4);
    return { rough: m.cells.indexOf('rough'), road: m.routes[0][2], cluster };
  });
  await place('gun', road);
  await page.waitForSelector('#message:not([hidden])');
  assert.equal((await state()).scrap, 180);
  await page.keyboard.press('Escape');
  await select(rough);
  await click('base');
  await page.waitForFunction(() => globalThis.__crossing.frame.foundations.length === 1);
  assert.equal((await state()).scrap, 160);
  await place('gun', rough);
  await page.waitForFunction(() => globalThis.__crossing.frame.guns.length === 1);
  await select(rough);
  await click('sell');
  await page.waitForFunction(() => globalThis.__crossing.frame.guns.length === 0);
  assert.equal((await state()).scrap, 142);
  await click('menu');
  await click('retry');
  await page.waitForFunction(() => globalThis.__crossing.frame.scrap === 180);
  await click('gun');
  const [x, y] = await point(site);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));
  await page.mouse.up();
  // A cancelled tap keeps the tool armed for an intentional placement.
  assert.equal((await state()).guns.length, 0, 'A cancelled tap placed a tower');
  assert.equal(await board.evaluate(el => el.classList.contains('placing')), true);
  await page.mouse.down();
  await page.mouse.move(x - 51, y + 32, { steps: 4 });
  await page.mouse.up();
  assert.equal((await state()).guns.length, 0);
  await click('plus');
  await select(site);
  await page.waitForFunction(id => globalThis.__crossing.frame.guns[0]?.cell === id, site);
  await click('fit');
  await place('power', ember);
  await select(ember);
  await click('move');
  await select(clock);
  await page.waitForFunction(id => globalThis.__crossing.frame.relics.power === id, clock);
  await select(clock);
  await click('return');
  await page.waitForFunction(() => globalThis.__crossing.frame.relics.power === -1);
  await place('haste', clock);
  await place('power', ember);
  await place('range', prism);
  await page.waitForFunction(() => globalThis.__crossing.frame.guns[0].relics.length === 3);
  const gun = (await state()).guns[0];
  assert.deepEqual([gun.damage, gun.rate, gun.range], [12, 2.5, 5]);
  await select(site);
  await click('pierce');
  await click('launch');
  await page.waitForFunction(() => globalThis.__crossing.frame.enemies.length >= 4);
  for (const speed of ['one', 'two']) {
    await click(speed);
    const times = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const timestamps = [];
          function sample(t) {
            timestamps.push(t);
            if (timestamps.length === 91) resolve(timestamps);
            else globalThis.requestAnimationFrame(sample);
          }
          globalThis.requestAnimationFrame(sample);
        }),
    );
    const fps = 90000 / (times[90] - times[0]);
    const tail = times
      .slice(1)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b)[85];
    console.log(speed, 'speed', fps.toFixed(1), 'frames/s, p95', tail.toFixed(1), 'ms');
  }
  await click('pause');
  await page.waitForFunction(() => globalThis.__crossing.frame.phase === 'paused');
  const paused = await state();
  await page.waitForTimeout(120);
  assert.deepEqual(await state(), paused);
  await click('resume');
  await page.waitForFunction((t) => globalThis.__crossing.frame.tick > t, paused.tick);
  await click('menu');
  await click('retry');
  await ready();
  assert.equal((await state()).tick, 0);
  for (const [width, height] of [[320, 568], [568, 320], [390, 844]]) {
    await page.setViewportSize({ width, height });
    // A resize restores Fit. Check actual visibility before Playwright can
    // scroll a clipped button into view or manually reset the camera.
    await page.waitForFunction(() => {
      const { document, __crossing: { island, center, pick } } = globalThis;
      const board = document.querySelector('#board');
      const rect = board.getBoundingClientRect();
      for (const id of [...island.entries, island.core]) {
        const { x, y } = center(id);
        if (pick(x, y) !== id || document.elementFromPoint(rect.x + x, rect.y + y) !== board) return false;
      }
      return [...document.querySelectorAll('.map-dock button')].every((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
    });
  }
  await click('fit');
  await click('gun');
  // Move one finger while the other stays put. The point originally
  // between them must follow the moving midpoint, even across a LOD switch.
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  const [tx, ty] = await point(site);
  const left = { x: tx - 24, y: ty, id: 1 };
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', left, { x: tx + 24, y: ty, id: 2 });
  await touch('touchMove', left, { x: tx + 80, y: ty - 20, id: 2 });
  await touch('touchEnd');
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await client.detach();
  const [px, py] = await point(site);
  assert(Math.abs(px - tx - 28) < 2 && Math.abs(py - ty + 10) < 2, 'Pinch shifted the selected ground');
  assert.equal(await board.evaluate(el => el.classList.contains('placing')), true);
  assert.equal((await state()).scrap, 180, 'A pinch placed a tower');
  await select(site);
  await page.waitForFunction(id => globalThis.__crossing.frame.guns[0]?.cell === id, site);
  await click('plus');
  const before = await point(site);
  await select(site);
  await page.waitForSelector('[data-act=shatter]');
  await page.waitForTimeout(100);
  assert.deepEqual(await point(site), before, 'Opening the inspector must preserve the portrait camera');
  await click('shatter');
  await page.waitForFunction(() => globalThis.__crossing.frame.guns[0].branch === 'shatter');
  // The default island survives retry and orientation, including camera picking.
  await page.goto(server.resolvedUrls.local[0] + '?seed=1');
  await ready();
  const island = () => page.evaluate(() => globalThis.__crossing.island);
  const sample = await island();
  assert.equal(sample.entries.length, 2);
  assert.equal(await page.locator('#island').innerText(), 'ISLAND C000001');
  for (const [width, height] of [[1180, 820], [820, 1180]]) {
    await page.setViewportSize({ width, height });
    await click('fit');
    const wrong = await page.evaluate(() => {
      const { island, center, pick } = globalThis.__crossing;
      return island.cells.flatMap((kind, id) => {
        if (kind === 'void') return [];
        const p = center(id);
        return pick(p.x, p.y) === id ? [] : [id];
      });
    });
    assert.deepEqual(wrong, [], 'Picking a cell centre at fit');
    assert.deepEqual(await island(), sample);
  }
  for (const lane of [0,1]) {
    await select(sample.entries[lane]);
    assert.equal(await page.locator('[data-act=road-'+lane+']').getAttribute('aria-pressed'),'true');
    await click('later');
    assert.match(await page.locator('.manifest').innerText(),lane?/Guard/:/Hinge/);
    assert.equal(await page.locator('dialog[open]').count(),0);
    await click('cancel');
  }
  for (const [kind, { cost, directional: fixed, branches }] of Object.entries(TOWERS)) {
    const branch = branches[0]?.id;
    await select(site);
    await click(kind);
    // Check the real worker and the same inspector players use.
    if(fixed) {
      await page.waitForSelector('.aiming');
      await click('aim-1');
      assert.equal((await state()).scrap,180);
      assert.equal((await state()).guns.length,0);
      await click('confirm');
    }
    await page.waitForFunction(k => globalThis.__crossing.frame.guns[0]?.kind === k, kind);
    assert.equal((await state()).scrap, 180 - cost);
    await place('power', ember);
    await page.waitForFunction(() => globalThis.__crossing.frame.guns[0].relics.includes('power'));
    await select(site);
    if (fixed) {
      assert.equal((await state()).guns[0].facing,1);
      await click('aim-2');
      await page.waitForFunction(()=>globalThis.__crossing.frame.guns[0].facing===2);
      assert.equal((await state()).scrap,180-cost);
    }
    assert.equal(await page.locator('.upgrade').count(), branches.length);
    if (branch) {
      if (cost + 40 > 180) {
        // Begin a press before kill income makes this branch affordable.
        // Replacing the inspector during the press loses its pointer-up.
        await click('two');
        await click('launch');
        await page.locator('[data-act="' + branch + '"]').hover();
        await page.mouse.down();
        await page.waitForFunction(() => globalThis.__crossing.frame.scrap >= 40, null, { timeout: 25000 });
        await page.mouse.up();
      } else await click(branch);
      await page.waitForFunction(b => globalThis.__crossing.frame.guns[0].branch === b, branch);
    }
    const refund = (await state()).guns[0].refund;
    await click('sell');
    await page.waitForFunction(() => globalThis.__crossing.frame.guns.length === 0);
    const spend = cost + (branch ? 40 : 0);
    if(spend<=180)assert.equal((await state()).scrap, 180 - spend + refund);
    else assert((await state()).scrap>=refund);
    await click('menu');
    await click('retry');
    await page.waitForFunction(() => globalThis.__crossing.frame.scrap === 180);
  }
  await place('gun', site);
  await page.waitForFunction((id) => globalThis.__crossing.frame.guns[0]?.cell === id, site);
  await click('launch');
  await page.waitForFunction(() => globalThis.__crossing.frame.enemies.length >= 2);
  await click('menu');
  await click('retry');
  await ready();
  assert.deepEqual(await island(), sample);
  assert.equal((await state()).scrap, 180);
  await click('menu');
  await click('shuffle');
  await page.waitForFunction(() => globalThis.document.getElementById('island')?.textContent.startsWith('ISLAND C'));
  assert.equal((await island()).entries.length, 2);
  assert.match(await page.locator('#island').innerText(), /^ISLAND C\d{6}$/);
  // A failed worker cannot answer a second request. New island must
  // create a healthy worker rather than leaving the player in Surveying.
  await page.route('**/src/crossing/worker.ts*', (route) => route.abort(), { times: 1 });
  await page.reload();
  await page.waitForSelector('dialog[data-screen=error][open]');
  await click('shuffle');
  await ready();
  assert.deepEqual(errors, []);
  console.log('The Crossing browser checks passed');
} finally {
  await browser?.close();
  await server.close();
}
