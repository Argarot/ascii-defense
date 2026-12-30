import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareLibraries, webkitOptions } from './cloud-webkit.mjs';

const pins = JSON.parse(readFileSync(new URL('./cloud-webkit.json', import.meta.url)));
const gles = 'libGLESv2.so.2';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'cloud-webkit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const lib = join(root, 'minibrowser-gtk/sys/lib');
  mkdirSync(lib, { recursive: true });
  return { root, file: join(lib, gles), system: new Set(Object.keys(pins).filter(name => name !== gles)) };
}

test('desktop WebKit keeps Playwright defaults and needs no Linux utilities', t => {
  const previous = process.env.ASCII_CLOUD_WEBKIT;
  t.after(() => { if (previous !== undefined) process.env.ASCII_CLOUD_WEBKIT = previous; });
  delete process.env.ASCII_CLOUD_WEBKIT;
  assert.deepEqual(webkitOptions({ executablePath: () => assert.fail('unexpected override') }), {});
});

test('a complete system needs no downloads or local libraries', t => {
  const { root, file } = fixture(t);
  prepareLibraries(root, new Set(Object.keys(pins)), () => assert.fail('unexpected download'));
  assert.equal(existsSync(file), false);
});

test('diagnosis is offline and a corrupt download is never published', t => {
  const { root, system, file } = fixture(t);
  assert.throws(() => prepareLibraries(root, system), /Missing libGLESv2/);
  assert.throws(() => prepareLibraries(root, system, name => {
    assert.equal(name, gles);
    return Buffer.from('wrong bytes');
  }), /SHA-256 mismatch/);
  assert.equal(existsSync(file), false);
});

test('a modified cache fails closed without overwriting the existing file', t => {
  const { root, system, file } = fixture(t);
  writeFileSync(file, 'unexpected');
  assert.throws(() => prepareLibraries(root, system, () => assert.fail('unexpected download')), /SHA-256 mismatch/);
  assert.equal(readFileSync(file, 'utf8'), 'unexpected');
});
