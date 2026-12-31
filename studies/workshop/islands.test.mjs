import test from 'node:test';
import assert from 'node:assert/strict';
import { island, point, terrain, applyTerrain } from './islands.mjs';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const cell = ({ x, y }) => y * 23 + x;

test('both approaches walk one tile per step and share only their final stretch', () => {
  const shapes = new Set();
  for (let seed = 1; seed <= 120; ++seed) {
    const { roads: [a, b], tiles, width, height } = island(seed);
    assert.equal(width, 23);
    assert.equal(height, 13);
    assert.equal(tiles.length, height);
    assert.ok(tiles.every(row => row.length === width));
    assert.equal(a.length, b.length);
    assert.ok(a.length - 1 >= 25 && a.length - 1 <= 32);
    assert.equal(a[0].x, 1);
    assert.equal(b[0].x, 1);
    assert.ok(a[0].y < b[0].y);
    assert.deepEqual(a.at(-1), { x: 21, y: 6 });
    assert.deepEqual(a.at(-1), b.at(-1));
    const merge = a.findIndex((s, i) => cell(s) === cell(b[i]));
    assert.ok(merge > 0 && merge <= a.length - 4);
    assert.deepEqual(a.slice(merge), b.slice(merge));
    const addresses = new Set([...a, ...b].map(cell));
    assert.equal(addresses.size, a.length + merge);
    for (const road of [a, b]) {
      for (const [step, s] of road.entries()) {
        assert.equal(tiles[s.y][s.x], '=');
        if (step) assert.equal(dist(s, road[step - 1]), 1);
        const branching = [1, -1, 23, -23].filter(d => addresses.has(cell(s) + d)).length;
        assert.equal(branching, step === merge ? 3 : step && step < road.length - 1 ? 2 : 1);
      }
    }
    shapes.add(a.map(cell).join('.') + '/' + b.map(cell).join('.'));
  }
  assert.ok(shapes.size > 100);
});

test('every pad supports a short weapon, includes paired terrain and has room for a pointer', () => {
  for (const seed of [1, 79, 268, 1826, 999999, ...Array.from({ length: 96 }, (_, i) => 700 + i)]) {
    const { sites, roads, tiles } = island(seed);
    assert.equal(sites.length, 12);
    for (const { id } of terrain) assert.equal(sites.filter(s => s.terrain === id).length, 2);
    for (const s of sites) {
      assert.equal(tiles[s.y][s.x], ':');
      assert.ok(sites.every(other => other === s || dist(s, other) >= 2));
      assert.ok(roads.flat().filter(v => dist(s, v) <= 3.5).length >= 5);
      if (s.terrain === 'bog') assert.ok(roads.flat().some(v => dist(s, v) <= 3));
      if (s.terrain === 'spring') assert.ok(roads.every(r => r.some(v => dist(s, v) <= 3.5)));
      if (s.terrain === 'copper') assert.ok(sites.some(o => o !== s && dist(s, o) <= 5));
    }
  }
});

test('retry sees immutable coordinates and interpolation cannot cut a corner', () => {
  const map = island(27);
  assert.throws(() => { map.sites[0].x += 1; }, TypeError);
  assert.throws(() => { map.roads[0][0].y -= 1; }, TypeError);
  for (let seed = 40; seed < 80; ++seed) island(seed);
  assert.deepEqual(island(27), map);
  for (const [lane, road] of map.roads.entries()) {
    assert.deepEqual(point(map, lane, -1), road[0]);
    assert.deepEqual(point(map, lane, 100), road.at(-1));
    for (let j = 1; j < road.length; ++j) {
      const x = point(map, lane, j - 0.25);
      assert.equal(dist(x, road[j]), 0.25);
      assert.equal(dist(x, road[j - 1]), 0.75);
    }
  }
});

function fixture(id) {
  const map = island(1);
  const site = map.sites.findIndex(s => s.terrain === id);
  const t = { site, ...map.sites[site], ready: 45, memory: {} };
  const e = { x: t.x + 1, y: t.y, lane: 0, p: 5, hp: 10, id: 1 };
  const triggers = [];
  const c = {
    b: { map }, tick: 20, enemies: [e], towers: [t], dist,
    mark: name => triggers.push(name),
    fx(type, from, to, glyph, color) {
      assert.ok(type && Number.isFinite(dist(from, to)) && glyph && color);
    },
  };
  return { c, t, e, triggers, fire: () => applyTerrain(c, t, e) };
}

test('reed beds need a close shot and scarps push every third shot', () => {
  const bog = fixture('bog');
  bog.c.slow = (enemy, n) => { enemy.ticks = n; };
  bog.e.x = bog.t.x + 3.01;
  bog.fire();
  assert.equal(bog.e.ticks, undefined);
  bog.e.x = bog.t.x + 3;
  bog.fire();
  assert.equal(bog.e.ticks, 11);
  const { c, e, fire, triggers } = fixture('cliff');
  c.push = (enemy, n) => { enemy.p -= n; };
  for (let i = 1; i <= 7; i++) {
    fire();
    assert.equal(e.p, 5 - Math.floor(i / 3));
  }
  assert.deepEqual(triggers, ['terrain-cliff', 'terrain-cliff']);
});

test('copper links the nearest cooling ally without an instant shot', () => {
  const { c, t, fire, triggers } = fixture('copper');
  c.towers.push({ ...t, x: t.x + 5.1 }, { ...t, x: t.x + 1, ready: 20 });
  fire();
  assert.deepEqual(triggers, []);
  c.towers.push({ ...t, x: t.x + 5 }, { ...t, x: t.x + 3, ready: 22 });
  fire();
  assert.deepEqual(c.towers.map(s => s.ready), [45, 45, 20, 45, 21]);
  fire();
  assert.deepEqual(c.towers.map(s => s.ready), [45, 45, 20, 42, 21]);
});

test('a spring shortens only the reload on a lane switch', () => {
  const { t, e, fire, triggers } = fixture('spring');
  fire();
  fire();
  assert.equal(t.ready, 45);
  e.lane = 1;
  fire();
  assert.equal(t.ready, 33);
  assert.deepEqual(triggers, ['terrain-spring']);
});

test('briars wait at the hit cell and catch one original follower', () => {
  const { c, e, fire, triggers } = fixture('grove');
  const follower = { ...e, id: 2, p: 4 };
  const opposite = { ...e, id: 3, lane: 1, p: 4 };
  const leader = { ...e, id: 4, p: 6 };
  c.enemies.push(opposite, leader, follower);
  let resolve;
  c.later = (ticks, fn) => {
    assert.equal(ticks, 10);
    resolve = fn;
  };
  c.hit = (enemy, n) => { enemy.hp -= n; };
  c.near = (origin, r) => c.enemies.filter(o => dist(o, origin) <= r);
  fire();
  e.x += 4;
  assert.equal(follower.hp, 10);
  resolve(c);
  assert.deepEqual(c.enemies.map(o => o.hp), [10, 10, 10, 6]);
  assert.deepEqual(triggers, ['terrain-grove']);
});

test('mirror salt finds a living opposite rank even across a wide gap', () => {
  const { c, e, fire, triggers } = fixture('prism');
  c.hit = (enemy, n) => { enemy.hp -= n; };
  c.enemies.push({ ...e, id: 2 }, { ...e, id: 3, lane: 1, leaked: true },
    { ...e, id: 4, lane: 1, p: 6.01 });
  fire();
  assert.deepEqual(triggers, []);
  c.enemies.push({ ...e, id: 5, lane: 1, y: e.y + 7, p: 6 });
  fire();
  assert.deepEqual(c.enemies.map(o => o.hp), [10, 10, 10, 10, 7]);
  assert.deepEqual(triggers, ['terrain-prism']);
});
