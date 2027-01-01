import test from 'node:test';
import assert from 'node:assert/strict';
import { island, point } from './islands.mjs';

const seeds = Array.from({ length: 300 }, (_, i) => i + 1);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('roads form a directed tree with no hidden shortcuts or eastern spawns', () => {
  for (const seed of seeds) {
    const { width, height, roads, tiles } = island(seed);
    const cell = ({ x, y }) => y * width + x;
    const next = new Map();
    const core = roads[0].at(-1);
    assert.equal(core.x, width - 2);
    assert.ok(roads.length >= 1 && roads.length <= 3);
    for (const road of roads) {
      assert.deepEqual(road.at(-1), core);
      const { x, y } = road[0];
      assert.ok(x === 1 || y === 1 || y === height - 2);
      assert.ok(x < width - 2);
      assert.ok(road.length >= 20 && road.length <= 60);
      assert.equal(new Set(road.map(cell)).size, road.length, 'roads never loop');
      for (const [i, pos] of road.entries()) {
        assert.equal(tiles[pos.y][pos.x], '=');
        if (i) assert.equal(distance(road[i - 1], pos), 1);
        const here = cell(pos);
        const to = i === road.length - 1 ? null : cell(road[i + 1]);
        if (next.has(here)) assert.equal(next.get(here), to, 'merged roads stay together');
        next.set(here, to);
      }
    }
    assert.equal(tiles.join('').split('=').length - 1, next.size);
    const destinations = new Set(next.values());
    const origins = [...next.keys()].filter(key => !destinations.has(key));
    assert.deepEqual(origins, roads.map(road => cell(road[0])));
    for (const [here, to] of next) {
      for (const d of [1, -1, width, -width]) {
        const beside = here + d;
        if (next.has(beside)) assert.ok(to === beside || next.get(beside) === here, 'false road junction');
      }
    }
  }
});

test('every clear and rough cell can be selected, including remote ground', () => {
  for (const seed of seeds) {
    const { width, height, roads, sites, tiles } = island(seed);
    assert.ok(width >= 29 && width <= 35 && height >= 23 && height <= 29);
    assert.equal(tiles.length, height);
    assert.ok(tiles.every(row => row.length === width && /^~[~=:.*^]+~$/.test(row)));
    assert.equal(tiles[0], '~'.repeat(width));
    assert.equal(tiles.at(-1), '~'.repeat(width));
    const grid = tiles.join('');
    for (const tile of '.:*^') assert.ok(grid.includes(tile));
    let index = 0;
    for (let i = 0; i < grid.length; ++i) {
      if (grid[i] !== '.' && grid[i] !== ':') continue;
      assert.deepEqual(sites[index++], {
        x: i % width, y: Math.floor(i / width), terrain: grid[i] === '.' ? 'ready' : 'rough',
      });
    }
    assert.equal(sites.length, index);
    assert.ok(sites.length >= 100);
    const { x, y } = roads[0][0];
    const land = new Set([y * width + x]);
    for (const key of land) {
      for (const d of [1, -1, width, -width]) if (grid[key + d] !== '~') land.add(key + d);
    }
    assert.equal(land.size, grid.replaceAll('~', '').length);
  }
});

// How much of its least-covered approach can a single gun see? Exclude
// the Core itself, which enemies reach only after the last firing chance.
function coverage(map) {
  let best = 0;
  for (const site of map.sites) {
    if (site.terrain !== 'ready') continue;
    const hits = map.roads.map(road => {
      let cells = 0;
      for (let i = 0; i < road.length - 1; ++i) {
        if ((road[i].x - site.x) ** 2 + (road[i].y - site.y) ** 2 <= 4.5 ** 2) ++cells;
      }
      return cells;
    });
    best = Math.max(best, Math.min(...hits));
  }
  return best;
}

test('five distinct defence problems survive changes in dimensions and coast', () => {
  const shapes = new Set(), layouts = new Map();
  let unequal = 0;
  for (const seed of seeds) {
    const map = island(seed);
    const { layout, roads } = map;
    shapes.add(JSON.stringify(roads));
    if (roads.some(r => r.length !== roads[0].length)) ++unequal;
    if (!layouts.has(layout)) layouts.set(layout, []);
    layouts.get(layout).push(coverage(map));
    const [a, b, c] = roads;
    const suffix = (p, q) => {
      let k = 0;
      while (distance(p.at(-1 - k), q.at(-1 - k)) === 0) ++k;
      return k;
    };
    switch (layout) {
      case 'Switchback':
        assert.equal(roads.length, 1);
        assert.ok(a.some((pos, i) => i && pos.x < a[i - 1].x));
        break;
      case 'Pincer':
        assert.equal(roads.length, 2);
        assert.equal(a[0].y, 1);
        assert.equal(b[0].y, map.height - 2);
        assert.equal(suffix(a, b), 1);
        break;
      case 'Fork':
        assert.equal(roads.length, 2);
        assert.ok(suffix(a, b) >= 20);
        break;
      case 'Narrows':
        assert.equal(roads.length, 2);
        assert.equal(a[0].x, 1);
        assert.equal(b[0].x, 1);
        assert.ok(suffix(a, b) <= 7);
        break;
      case 'Three fronts':
        assert.equal(roads.length, 3);
        assert.equal(a[0].y, 1);
        assert.equal(b[0].x, 1);
        assert.equal(c[0].y, map.height - 2);
        assert.notEqual(suffix(a, b), suffix(b, c));
        break;
      default: assert.fail('unexpected layout ' + layout);
    }
  }
  assert.equal(layouts.size, 5);
  assert.ok(shapes.size > 290 && unequal > 180);
  const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
  assert.ok(mean(layouts.get('Fork')) > 2 * mean(layouts.get('Pincer')));
});

test('retries reproduce immutable terrain and fractional steps stay on the selected road', () => {
  const map = island(6);
  assert.equal(island(map.seed), map);
  assert.throws(() => { map.tiles[0] = ''; }, TypeError);
  assert.throws(() => { map.sites[0].terrain = 'rough'; }, TypeError);
  assert.throws(() => { map.roads[0][0].y = 9; }, TypeError);
  for (let i = 10; i < 50; ++i) island(i);
  assert.deepEqual(island(map.seed), map);
  for (const [lane, road] of map.roads.entries()) {
    assert.deepEqual(point(map, lane, -1), road[0]);
    assert.deepEqual(point(map, lane, 999), road.at(-1));
    for (let i = 1; i < road.length; ++i) {
      const pos = point(map, lane, i - 0.25);
      assert.equal(distance(pos, road[i]), 0.25);
      assert.equal(distance(pos, road[i - 1]), 0.75);
    }
  }
});
