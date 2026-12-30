import assert from 'node:assert/strict';
import test from 'node:test';
import { deviceRun } from './device-cases.mjs';

test('full Chromium and WebKit runs keep all viewports and combat resizes', () => {
  const full = deviceRun([], {});
  assert.equal(full.useWebKit, false);
  assert.deepEqual(full.cases.map(([profile, w, h]) => profile + ' ' + w + 'x' + h), [
    'laptop 1366x768', 'phone 390x844', 'phone 844x390', 'phone 390x664',
    'tablet 1180x820', 'tablet 820x1180', 'tablet 1024x768', 'tablet 768x1024', 'tablet 744x1133',
  ]);
  assert.deepEqual(full.cases.filter(([, , , resize]) => resize).map(([, width]) => width), [1366, 390, 1180]);
  for (const run of [deviceRun(['--webkit'], {}), deviceRun([], { WEBKIT: '1' })]) {
    assert.deepEqual(run, { ...full, useWebKit: true });
  }
});

test('both WebKit groups together run every case exactly once against the requested URL', () => {
  const url = 'https://example.org/ascii-defense/?seed=1';
  const first = deviceRun([url, '--webkit', '--group=phone-laptop'], {});
  const second = deviceRun(['--webkit', '--group=tablet', url], {});
  for (const run of [first, second]) {
    assert.equal(run.useWebKit, true);
    assert.equal(run.url, url);
  }
  assert.equal(first.cases.length, 4);
  assert.equal(second.cases.length, 5);
  assert.deepEqual([...first.cases, ...second.cases], deviceRun(['--webkit'], {}).cases);
});

test('unknown groups fail instead of silently skipping checks', () => {
  for (const name of ['tablets', 'constructor', '']) {
    assert.throws(() => deviceRun(['--group=' + name], {}), /Usage/);
  }
});
