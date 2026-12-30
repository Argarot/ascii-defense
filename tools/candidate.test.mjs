import assert from 'node:assert/strict';
import test from 'node:test';
import { candidateInfo, previewHost, verifyCandidate } from './candidate.mjs';

test('limit preview to loopback by default and one local private address with --lan', () => {
  const ip = address => ({ family: 'IPv4', internal: false, address });
  const wifi = '192.168.1.12';
  const lan = { lan: true };
  const interfaces = () => ({
    home: [ip(wifi), ip('203.0.113.1'), ip('172.32.0.1'), ip('172.15.0.1')],
    internal: [{ ...ip('10.1.2.3'), internal: true }],
  });
  assert.equal(previewHost({}, interfaces), '127.0.0.1');
  assert.throws(() => previewHost({ address: wifi }, interfaces), /requires --lan/);
  assert.throws(() => previewHost(lan, () => ({})), /No private/);
  assert.equal(previewHost(lan, interfaces), wifi);
  const multi = () => ({ ...interfaces(), vpn: [ip('172.16.0.2')], vm: [ip('10.0.0.3')] });
  assert.throws(() => previewHost(lan, multi), /--address/);
  assert.equal(previewHost({ ...lan, address: wifi }, multi), wifi);
  for (const address of ['0.0.0.0', '203.0.113.1', '192.168.1.99'])
    assert.throws(() => previewHost({ ...lan, address }, interfaces), /--address/);
});

const clean = { revision: 'a'.repeat(40), dirty: false };
const dirty = { ...clean, dirty: true };
const entry = '/ascii-defense/build/index-123.js';
const html = '<script type="module" src="' + entry + '"></script>';

test('only a stable clean checkout identifies a candidate by commit', () => {
  assert.deepEqual(candidateInfo(clean, clean, html), { revision: clean.revision, entry });
  for (const [before, after] of [[dirty, clean], [clean, dirty], [dirty, dirty]])
    assert.deepEqual(candidateInfo(before, after, html), { revision: null, entry });
  assert.throws(() => candidateInfo(clean, { revision: 'b'.repeat(40) }, html), /HEAD changed/);
});

test('verify the seeded page, build record and actual bundle bytes before printing the link', async () => {
  const origin = 'http://127.0.0.1:4040';
  const info = candidateInfo(clean, clean, html);
  const bundle = Buffer.from('play()');
  const paths = {
    '/ascii-defense/': html,
    '/ascii-defense/build-info.json': JSON.stringify(info),
    [entry]: bundle,
  };
  const check = overrides => verifyCandidate(origin, info, html, bundle, async (url, options) => {
    assert.equal(url.origin, origin);
    assert.equal(options.redirect, 'error');
    return new Response({ ...paths, ...overrides }[url.pathname]);
  });
  assert.equal(await check(), origin + '/ascii-defense/?seed=1&cb=' + clean.revision);
  await assert.rejects(check({ '/ascii-defense/': 'stale' }), /HTML changed/);
  await assert.rejects(check({ '/ascii-defense/build-info.json': '{}' }), /metadata changed/);
  await assert.rejects(check({ [entry]: html }), /entry bundle changed/);
});
