/** Run from repo root with Playwright Chromium installed.
 * Dev-only instrumentation gives us cell centres and immutable snapshots.
 * Browser events drive every action, including purchases across the worker.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const server = await createServer({
  root: 'packages/app',
  server: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch();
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
  const { rough, road } = await page.evaluate(() => {
    const m = globalThis.__crossing.island;
    return { rough: m.cells.indexOf('rough'), road: m.routes[0][2] };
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
  const [x, y] = await point(98);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 51, y + 32, { steps: 4 });
  await page.mouse.up();
  assert.equal((await state()).guns.length, 0);
  await click('plus');
  await select(98);
  await page.waitForFunction(() => globalThis.__crossing.frame.guns[0]?.cell === 98);
  await click('fit');
  await place('power', 97);
  await select(97);
  await click('move');
  await select(76);
  await page.waitForFunction(() => globalThis.__crossing.frame.relics.power === 76);
  await select(76);
  await click('return');
  await page.waitForFunction(() => globalThis.__crossing.frame.relics.power === -1);
  await place('haste', 76);
  await place('power', 97);
  await place('range', 118);
  await page.waitForFunction(() => globalThis.__crossing.frame.guns[0].relics.length === 3);
  const gun = (await state()).guns[0];
  assert.deepEqual([gun.damage, gun.rate, gun.range], [12, 2.5, 5]);
  await select(98);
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
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await click('fit');
  await place('gun', 98);
  await page.waitForFunction(() => globalThis.__crossing.frame.guns[0]?.cell === 98);
  await click('plus');
  const before = await point(98);
  await select(98);
  await page.waitForSelector('[data-act=shatter]');
  await page.waitForTimeout(100);
  assert.deepEqual(await point(98), before, 'Opening the inspector must preserve the portrait camera');
  await click('shatter');
  await page.waitForFunction(() => globalThis.__crossing.frame.guns[0].branch === 'shatter');
  // Opt-in generator uses the same worker, commands and encounter. Exact
  // topology survives retry and orientation, including the camera's picking.
  await page.goto(server.resolvedUrls.local[0] + '?map=cells&seed=1');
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
  const site = sample.cells.indexOf('ready');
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
  assert.deepEqual(errors, []);
  console.log('The Crossing browser checks passed');
} finally {
  await browser?.close();
  await server.close();
}
