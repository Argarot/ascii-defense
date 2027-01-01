import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aid, armyName, equipment, foe, foes, formation, gear, health, kit, waveName } from './enemies.mjs';

const roads = [Array(26), Array(47), Array(58)];
const armies = [0, 1, 2, 32100, 32101, 32102, 0xffffffff];
const waves = Array.from({ length: 15 }, (_, i) => i + 1);
const kinds = orders => new Set(orders.map(e => e.kind));
const mods = orders => new Set(orders.map(e => e.gear).filter(Boolean));
const campaign = army => waves.map(wave => formation({ roads }, army, wave));

test('every unit and modification has a distinct, inspectable identity', () => {
  for (const entries of [foes, gear]) {
    for (const field of ['id', 'glyph', 'color', 'name']) {
      assert.equal(new Set(entries.map(e => e[field])).size, entries.length);
    }
    assert.ok(entries.every(e => e.description && e.weakness));
  }
  for (const g of gear) {
    assert.equal(equipment(g.id), g);
    assert.equal(g.electronic, ['repair', 'interceptor', 'decoy', 'sweeper'].includes(g.id));
  }
  assert.deepEqual(foes.map(f => f.id), ['infantry', 'bike', 'truck', 'armoured', 'tank', 'medic', 'drone']);
  for (const f of foes) {
    assert.equal(foe(f.id), f);
    assert.equal(f.airborne, f.id === 'drone');
    assert.equal(f.metal, !['infantry', 'medic'].includes(f.id));
    assert.equal(f.armour > 0, ['armoured', 'tank'].includes(f.id));
    assert.equal(health(f.id, 1), f.hp);
  }
  for (const wave of waves) {
    const hp = ['bike', 'infantry', 'drone', 'truck', 'armoured', 'tank'].map(kind => health(kind, wave));
    assert.ok(hp.every((n, i) => Number.isInteger(n) && n > (hp[i - 1] ?? 0)));
  }
});

test('opening always reaches the first part and forecasts a change in threats', () => {
  for (const army of armies) {
    const run = campaign(army);
    assert.deepEqual(kinds(run[0]), new Set(['infantry', 'bike']));
    assert.ok(run[0].reduce((n, e) => n + foe(e.kind).leak, 0) < 15);
    assert.deepEqual(kinds(run[1]), new Set(['infantry', 'bike', 'truck']));
    assert.ok(kinds(run[2]).has('medic') && kinds(run[2]).has('armoured'));
    assert.equal(run.findIndex(q => kinds(q).has('drone')) + 1, 5);
    assert.equal(run.findIndex(q => kinds(q).has('tank')) + 1, 6);
    assert.deepEqual(kinds(run.flat()), new Set(foes.map(f => f.id)));
  }
});

test('each protection debuts alone at a draft, then returns in a mixed wave', () => {
  const all = new Set();
  for (const army of armies) {
    const run = campaign(army);
    const seen = new Set();
    const introductions = [];
    for (const [i, orders] of run.entries()) {
      const types = mods(orders);
      assert.ok(types.size <= 4 && orders.some(e => e.gear === null));
      for (const id of types) {
        if (seen.has(id)) continue;
        introductions.push(i + 1);
        assert.equal(types.size, 1);
        assert.ok(run.slice(i + 1).some(q => mods(q).has(id) && mods(q).size > 1));
        seen.add(id);
        all.add(id);
      }
    }
    assert.deepEqual(introductions, [4, 6, 8, 10, 12]);
  }
  assert.equal(all.size, 10);
  assert.deepEqual(all, new Set(gear.map(g => g.id)));
  // Within one army style, different seeds still bring different escorts.
  assert.notDeepEqual(mods(campaign(0).flat()), mods(campaign(32100).flat()));
});

test('only appropriate hosts carry gear, with ordinary guards alongside', () => {
  for (const army of armies) {
    for (const orders of campaign(army)) {
      for (const [i, e] of orders.entries()) {
        if (e.kind === 'medic') {
          const near = orders[i - 1];
          assert.equal(near.kind, 'infantry');
          assert.equal(near.lane, e.lane);
          assert.ok((e.at - near.at) * foe('infantry').speed <= aid.range);
        }
        if (e.gear === null) continue;
        const g = equipment(e.gear);
        assert.ok(g);
        if (g.id === 'mask') assert.equal(e.kind, 'infantry');
        if (g.id === 'reactive') assert.ok(foe(e.kind).armour > 0);
        if (g.id === 'tracks') assert.ok(foe(e.kind).metal && !foe(e.kind).airborne);
        if (g.electronic) {
          assert.equal(e.kind, 'truck');
          // An undamaged escort has a partner travelling at the same
          // speed, in reach even after a long approach.
          const partner = orders.find(other => other.gear === null && other.kind === 'truck' &&
            e.lane === other.lane && Math.abs(e.at - other.at) * foe('truck').speed <= kit.repair.range);
          assert.ok(partner);
        }
      }
    }
  }
});

test('the same island can face three distinct late armies', () => {
  const seeds = [0, 1, 2];
  const finals = seeds.map(army => campaign(army).at(-1));
  assert.equal(new Set(seeds.map(armyName)).size, 3);
  assert.equal(new Set(seeds.map(army => waveName(army, 15))).size, 3);
  for (const [index, kind] of ['infantry', 'bike', 'tank'].entries()) {
    const counts = finals.map(q => q.filter(e => e.kind === kind).length);
    assert.ok(counts.every((n, i) => i === index || n < counts[index]));
  }
});

test('seeded waves keep the same timing and gear across road counts and builds', () => {
  for (const army of armies) {
    for (const wave of waves) {
      const expected = formation({ roads }, army, wave);
      assert.ok(waveName(army, wave).length);
      for (const count of [1, 2, 3]) {
        const map = { roads: roads.slice(0, count) };
        const q = formation(map, army, wave);
        assert.deepEqual(q, formation({ ...map, towers: [{ family: 'mine' }] }, army, wave));
        assert.deepEqual(new Set(q.map(e => e.lane)), new Set(map.roads.keys()));
        assert.equal(q[0].at, 0);
        for (const [i, e] of q.entries()) {
          assert.ok(Number.isInteger(e.at) && (!i || q[i - 1].at < e.at));
          assert.deepEqual(e, { ...expected[i], lane: e.lane });
        }
      }
    }
  }
});
