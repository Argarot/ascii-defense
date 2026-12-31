import { expect, it } from 'vitest';
import { families } from '../forge/catalogue';
import { cases, loads, recipes } from '../forge/parts';
import { audit, exclusion, hosts, probe, type Host } from './recipes';

it('only audits unbranched families by default and excludes parked weapons', () => {
  expect(hosts).toEqual(families.map(family => ({ family })));
  expect(hosts.map(h => h.family)).not.toContain('frost');
  expect(hosts.map(h => h.family)).not.toContain('missile');
  expect(new Set(hosts.map(h => JSON.stringify(h))).size).toBe(hosts.length);
  expect(recipes).toHaveLength(cases.length * loads.length);
  expect(hosts.flatMap(h => cases.filter(c => exclusion(h, c))
    .map(c => (h.branch ?? h.family) + '/' + c)).sort()).toEqual([
    'gavel/near', 'hook/far', 'mine/far', 'press/far', 'toll/grip', 'watch/near',
  ]);
});

it('compares Repeater Grip to one plain burst, including delayed effects', () => {
  const rows = audit([{ family: 'repeater' }]);
  expect(rows.every(row => row.results.length === loads.length)).toBe(true);
  const grip = rows.find(r => r.casing === 'grip');
  if (!grip || !('scene' in grip)) throw Error('Missing Repeater Grip witness');
  expect(grip.volleys).toBe(1);
  expect(grip.plain).toBe(probe({ family: 'repeater' }, grip.scene, 'contact').remaining);
});

it('checks Near against the real Mortar blast and follows unbranched shell impacts', () => {
  const scene = { column: 2, offset: -0.84 };
  const mortar: Host = { family: 'mortar' };
  expect(probe(mortar, scene, 'near', 'dust').activations).toBe(1);
  expect(probe({ ...mortar, branch: 'wide' }, scene, 'near', 'dust').activations).toBe(1);
  expect(probe({ ...mortar, branch: 'siege' }, scene, 'near', 'dust').activations).toBe(0);
  expect(exclusion({ ...mortar, branch: 'siege' }, 'near')).toBeTruthy();
  const rows = audit([mortar]);
  expect(rows.every(row => row.results.length === loads.length)).toBe(true);
  for (const row of rows) {
    if (!('scene' in row)) throw Error('Missing Mortar witness for ' + row.casing);
    expect(row.scene.assistInFlight ?? false).toBe(row.casing === 'double');
  }
});

it('pays for redirecting shield damage, even on a fully legal fit', () => {
  const scene = { column: 2, kind: 'guard' } as const;
  const gun: Host = { family: 'gun', branch: 'shatter' };
  const plain = probe(gun, scene, 'static');
  const stitch = probe(gun, scene, 'static', 'stitch');
  const drain = probe(gun, scene, 'static', 'drain');
  expect([plain.remaining, stitch.remaining, drain.remaining]).toEqual([40, 44, 12]);
  expect(stitch.targets[0].marked).toBe(stitch.impact + 60);
});

it('separates identical direct hits from different kill propagation', () => {
  const gun: Host = { family: 'cannon' };
  const scene = { column: 2, kind: 'scout', gaps: [1.6] } as const;
  const fuse = probe(gun, scene, 'duel', 'fuse');
  const embers = probe(gun, scene, 'duel', 'embers');
  expect([fuse.activations, embers.activations]).toEqual([1, 1]);
  expect([fuse.cascades, embers.cascades]).toEqual([0, 1]);
  expect(probe(gun, { ...scene, gaps: [1.2] }, 'contact', 'fuse').cascades).toBe(1);
});

it('requires a second source of chill even with Relay', () => {
  const host: Host = { family: 'tesla', branch: 'relay' };
  const alone = probe(host, { column: 2 }, 'ice', 'pitch', 2);
  expect(alone.volleys).toBe(2);
  expect(alone.activations).toBe(0);
  const assisted = probe(host, { column: 2, prepared: true }, 'ice', 'pitch');
  expect(assisted.activations).toBe(1);
});

it('reveals native actions superseded by the payload or vice versa', () => {
  const scene = { column: 2, kind: 'guard' } as const;
  const hook: Host = { family: 'hook' };
  expect(probe(hook, scene, 'contact').targets[0].hooked).toBe(true);
  const wire = probe(hook, scene, 'contact', 'hookwire');
  expect(wire.targets[0].hooked).toBe(false);
  expect(wire.targets[0].bracedUntil).toBe(wire.impact + 30);
  const ink = probe({ family: 'lock' }, scene, 'contact', 'stitch');
  expect(ink.targets[0].marked).toBe(ink.impact + 20);
  const bore = probe({ family: 'auger' }, { column: 2 }, 'contact', 'acid');
  expect(bore.targets[0].exposed).toBe(bore.impact + 32);
});
