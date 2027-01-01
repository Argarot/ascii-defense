// node tools/arsenal-browser.mjs [--smoke] [--dev | https://argarot.github.io/ascii-defense/]
// The Pages device jobs exercise only the public opening. The dedicated suite
// also plays a campaign using real controls on each engine.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { compatible, coord, family, part } from '../studies/arsenal/catalog.mjs';
import { equipment, formation } from '../studies/arsenal/enemies.mjs';
import { act, decode, defaultArsenal, start, waveCount } from '../studies/arsenal/replay.mjs';
import { layout, targets, trialBrowsers } from './field-browser.mjs';
import { verifyRelease } from './release-info.mjs';

export async function exerciseArsenal(page, home, { touch, dev, smoke, path, report }) {
  const activate = el => touch ? el.tap() : el.click();
  const button = (act, id) => page.locator('[data-act="' + act + '"]' +
    (id === undefined ? '' : '[data-id="' + id + '"]') + ':visible').first();
  const press = (key, id) => {
    report.step = 'Arsenal ' + key + (id === undefined ? '' : ' ' + id);
    return activate(button(key, id));
  };
  const board = page.locator('#board[data-detail="1"]');
  const dialog = page.locator('#dialog[open]');
  const cash = () => page.locator('#cash').textContent().then(Number);
  const menu = async (key, id) => { await press('menu'); await press(key, id); };
  const shop = () => page.locator('#tools .arsenal button').evaluateAll(els => els.map(el => el.dataset.act));
  async function preview({ x, y, label }) {
    report.step = 'Preview ' + label;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    const target = await button('confirm').getAttribute('aria-label');
    assert.ok(target.includes(' at ' + label + ' '), 'Expected ' + label + ', saw ' + target);
  }
  async function battle() {
    await press('launch');
    await press('pause');
    await press('finish');
  }

  const response = await page.goto(home, { timeout: 40000 });
  assert.equal(response.status(), 200);
  // Loading the entry HTML precedes the dynamic import and first painted
  // terrain. Use the same cold-start allowance as the Crossing board.
  await board.waitFor({ timeout: 30000 });
  await page.locator('.loadout').waitFor();
  assert.equal(page.url(), home);
  if (!dev) await verifyRelease(page);
  const query = new URL(home).searchParams;
  const arsenal = query.get('arsenal') ?? defaultArsenal;
  report.island = await page.locator('#island').textContent();
  assert.match(report.island, /C\d{6}$/);
  const seed = Number(report.island.slice(-6));
  if (!smoke) assert.equal(seed, Number(query.get('field')));
  let s = start({ seed, arsenal });
  const advance = (...action) => {
    const next = act(s, action);
    assert.notEqual(s, next, 'Invalid fixture action ' + action);
    s = next;
  };
  const opening = await shop();
  // Fresh islands randomise the draw independently of the island number.
  assert.equal(opening.length, s.available.length);
  assert.deepEqual(opening.slice(0, 4), ['gun', 'mg', 'grenade', 'flame']);
  if (!smoke) assert.deepEqual(opening, s.available);
  assert.doesNotMatch(await page.locator('#app').innerText(), /\b(frost|missile|relics?|hinge)\b/i);
  assert.equal(await page.locator('#wave').textContent(), '1 / 15');
  assert.equal(await page.locator('#hp').textContent(), '15 / 15');
  assert.ok(await button('launch').isDisabled());
  assert.equal(await dialog.count(), 0);
  await layout(page);
  if (path) await page.screenshot({ path: path + '.png' });

  const [first, second] = await targets(board, s.map);
  if (!smoke) {
    if (arsenal === 'discovery') {
      await page.keyboard.press('5');
      assert.equal(await board.evaluate(el => el.classList.contains('placing')), false, 'Locked blueprint armed');
    }
    await press('forecast');
    assert.ok(await button('earlier').isDisabled());
    await press('later');
    assert.ok(await button('later').isDisabled());
    assert.equal(await page.locator('.browsing b').textContent(), 'Wave 02 / 15');
    await press('road-' + (s.map.roads.length - 1));
    assert.match(await page.locator('#dossier').textContent(), /HP/);
    await layout(page);
    await press('cancel');
    await press('gun');
    await preview(first);
    await preview(second);
    if (touch) {
      await board.evaluate(el => el.addEventListener('pointerdown', e => {
        el.dispatchEvent(new globalThis.PointerEvent('pointercancel', {pointerId: e.pointerId}));
      }, {once: true}));
      await page.touchscreen.tap(first.x, first.y);
    } else {
      await page.mouse.move(second.x, second.y);
      await page.mouse.down();
      await page.mouse.move(first.x, first.y, { steps: 4 });
      await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));
      await page.mouse.up();
      await page.keyboard.press('Enter');
    }
    assert.equal(await button('confirm').count(), 0, 'Interrupted gesture left a site armed');
    if (await button('cancel').count()) await press('cancel');
    await press('fit');
  }
  await press('gun');
  await preview(first);
  assert.equal(await cash(), 100);
  await press('confirm');
  assert.equal(await cash(), 65);
  await battle();
  await button('choose', 0).waitFor();
  assert.equal(await cash(), 105);
  assert.equal(await dialog.locator('[data-act=choose]:not([data-id="-1"])').count(), 3);
  assert.equal(await dialog.locator('.army-intel details').count(), 2);
  await layout(page);
  if (smoke) return;

  advance('buy', first.index, 'gun');
  advance('wave');
  async function draft(id) {
    assert.ok(s.cards.includes(id), 'Expected ' + id + ' among ' + s.cards);
    for (const [i, card] of s.cards.entries()) {
      const data = s.draft === 'part' ? part(card) : family(card);
      assert.ok((await button('choose', i).textContent()).includes(data.name));
    }
    const index = s.cards.indexOf(id);
    await press('choose', index);
    advance('choose', index);
    assert.deepEqual(await shop(), s.available);
  }
  async function fit(site, id) {
    await press('inspect', site);
    const fitted = () => button('part', id).getAttribute('aria-pressed');
    assert.equal(await fitted(), 'false');
    await press('part', id);
    advance('fit', site, id);
    assert.equal(await fitted(), 'true');
    await layout(page);
    await press('cancel');
  }

  const choice = s.cards.find(id => compatible('gun', [], id));
  await draft(choice);
  await fit(first.index, choice);
  await press('mg');
  await preview(second);
  await press('confirm');
  advance('buy', second.index, 'mg');
  await fit(second.index, choice);
  assert.equal(await cash(), s.scrap);
  await menu('share');
  const link = new URL(await page.locator('#url').inputValue());
  assert.equal(link.origin + link.pathname, new URL(home).origin + new URL(home).pathname);
  assert.match(link.hash, /^#arsenal1\./);
  assert.deepEqual(decode(link.hash).actions, s.actions);
  await page.goto(link.href);
  await button('inspect', second.index).waitFor();
  assert.deepEqual(await shop(), s.available);
  await menu('undo');
  assert.equal(await button('part', choice).getAttribute('aria-pressed'), 'false');
  await press('part', choice);
  await press('cancel');

  if (!touch) {
    // Discovery island 9 has an opening for burst fire and a late Railgun.
    // Follow the same decisions in the public replay engine to check each wave.
    const sites = [120, 98, 139, 140, 37, 42].filter(i => !s.towers.some(t => t.site === i));
    while (!s.complete) {
      if (s.draft) {
        const carrier = s.wave === 3 && formation(s.map, s.army, 4).find(e => e.gear);
        if (carrier) {
          const mod = equipment(carrier.gear);
          const summary = dialog.locator('.army-intel details').last();
          assert.ok((await summary.locator('summary').innerText()).includes(mod.name));
          await activate(summary.locator('summary'));
          assert.ok((await summary.innerText()).includes(mod.weakness));
          await page.screenshot({ path: path + '-blueprint.png' });
        }
        await draft(s.cards.find(k => k === 'explosive' || k === 'rail') ?? s.cards[0]);
        if (carrier) {
          await press('forecast');
          await press('later');
          await press('road-' + carrier.lane);
          const mod = equipment(carrier.gear);
          await activate(page.locator('.pack').filter({ hasText: mod.name }).first());
          const dossier = await page.locator('#dossier').innerText();
          assert.ok(dossier.includes(mod.description) && dossier.includes(mod.weakness));
          await press('cancel');
        }
      }
      const heavy = { 11: 51, 14: 82 }[s.wave];
      if (s.wave >= 3 && (s.wave <= 6 || heavy)) {
        const site = heavy ?? sites.shift();
        const id = heavy ? 'rail' : 'gun';
        if (heavy) await press(id);
        else await page.keyboard.press('1');
        await page.keyboard.press('c');
        await dialog.locator('#coordinate').selectOption(String(site));
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        assert.ok((await button('confirm').getAttribute('aria-label')).includes(coord(s.map.sites[site])));
        assert.equal(await cash(), s.scrap);
        await page.keyboard.press('Enter');
        advance('buy', site, id);
        assert.equal(await cash(), s.scrap);
      }
      for (const t of s.towers) for (const id of ['burst', 'explosive']) {
        if (s.known.includes(id) && !t.parts.includes(id)) await fit(t.site, id);
      }
      if (s.wave === waveCount) await page.screenshot({ path: path + '-final.png' });
      await battle();
      advance('wave');
      assert.equal(await cash(), s.scrap);
      assert.equal(await page.locator('#hp').textContent(), s.hp + ' / 15');
    }
    assert.equal(s.wave - 1, waveCount);
    await press('rewind');
    assert.equal(await page.locator('#wave').textContent(), '15 / 15');
    await menu('retry');
    // Paste an older replay, then restore this run without intervening navigation.
    await page.evaluate(() => { globalThis.location.hash = '#field/fire'; });
    await button('inspect', 110).waitFor({ timeout: 30000 });
    assert.equal(await page.locator('#wave').textContent(), '6 / 6');
    await page.evaluate(hash => { globalThis.location.hash = hash; }, link.hash);
    await page.locator('.loadout').waitFor({ timeout: 30000 });
    assert.equal(await page.locator('#wave').textContent(), '2 / 15');
  }

  await menu('retry');
  assert.equal(await cash(), 100);
  const next = arsenal === 'full' ? 'rotating' : arsenal === 'rotating' ? 'discovery' : 'full';
  await menu('arsenal', next);
  assert.equal(await page.locator('#island').textContent(), report.island);
  assert.deepEqual(await shop(), start({ seed, arsenal: next }).available);
  assert.ok(await button('launch').isDisabled());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await trialBrowsers('arsenal', exerciseArsenal, (url, profile, seed, smoke) => {
    if (smoke) return;
    const [mode, island] = { laptop: ['discovery', 9], phone: ['rotating', 1], tablet: ['full', 6] }[profile];
    url.searchParams.set('arsenal', mode);
    url.searchParams.set('field', island);
  });
}
