import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aid, foe, foes, formation, health, waveName } from './enemies.mjs';

const roads = [Array(31), Array(48), Array(40)];
const waves = [1, 2, 3, 4, 5, 6];
const types = queue => new Set(queue.map(e => e.kind));

test('metal vehicles, armour and vulnerability agree with the scout', () => {
  assert.equal(new Set(foes.map(f => f.glyph)).size, foes.length);
  assert.equal(new Set(foes.map(f => f.color)).size, foes.length);
  for (const f of foes) {
    assert.equal(foe(f.id), f);
    assert.ok(f.name && f.description && f.weakness);
    assert.equal(f.metal, ['bike', 'truck', 'armoured', 'tank'].includes(f.id));
    assert.equal(f.armour > 0, ['armoured', 'tank'].includes(f.id));
    assert.equal(health(f.id, 1), f.hp);
  }
  assert.ok(foe('tank').armour > foe('armoured').armour);
  assert.ok(foe('tank').leak > foe('truck').leak);
  assert.ok(foe('truck').speed > foe('infantry').speed);
  assert.equal(foe('bike').speed, Math.max(...foes.map(f => f.speed)));
  assert.equal(foe('tank').speed, Math.min(...foes.map(f => f.speed)));
  for (const wave of waves) {
    const hp = ['bike', 'infantry', 'truck', 'armoured', 'tank'].map(id => health(id, wave));
    assert.ok(hp.every((n, i) => Number.isInteger(n) && n > (hp[i - 1] ?? 0)));
  }
});

test('every army teaches foot and bike speed before introducing armour and medics', () => {
  for (const army of [0, 1, 2]) {
    const groups = waves.map(wave => formation({ roads }, army, wave));
    const [first, second, third, fourth] = groups;
    assert.deepEqual(types(first), new Set(['infantry', 'bike']));
    assert.ok(first.reduce((n, e) => n + foe(e.kind).leak, 0) < 15);
    assert.deepEqual(types(second), new Set(['infantry', 'bike', 'truck']));
    assert.ok(types(third).has('medic') && types(third).has('armoured'));
    assert.ok(!types(third).has('tank') && types(fourth).has('tank'));
    assert.deepEqual(types(groups.flat()), new Set(foes.map(f => f.id)));
    let previous = 0;
    for (const [index, queue] of groups.entries()) {
      const total = queue.reduce((n, e) => n + health(e.kind, index + 1), 0);
      assert.ok(Number.isInteger(total) && total > previous);
      previous = total;
    }
  }
});

test('the final assaults differ in composition even on the same map', () => {
  const armies = [0, 1, 2];
  const assaults = armies.map(army => formation({ roads }, army, 6));
  assert.equal(new Set(armies.map(army => waveName(army, 6))).size, armies.length);
  for (const [index, kind] of ['infantry', 'bike', 'tank'].entries()) {
    const counts = assaults.map(q => q.filter(e => e.kind === kind).length);
    assert.ok(counts.every((n, i) => i === index || n < counts[index]));
  }
});

test('seeded orders cover all available roads and keep medics with their infantry', () => {
  const infantry = foe('infantry');
  assert.equal(infantry.speed, foe('medic').speed);
  for (const count of [1, 2, 3]) {
    const map = { roads: roads.slice(0, count) };
    for (const army of [0, 1, 2, 134, 0xffffffff]) {
      for (const wave of waves) {
        const queue = formation(map, army, wave);
        assert.deepEqual(queue, formation(map, army, wave));
        assert.deepEqual(new Set(queue.map(e => e.lane)), new Set(map.roads.keys()));
        assert.equal(queue[0].at, 0);
        assert.ok(queue.at(-1).at < 500);
        for (const [i, e] of queue.entries()) {
          assert.ok(Number.isInteger(e.at) && (!i || queue[i - 1].at < e.at));
          if (e.kind !== 'medic') continue;
          const nearest = queue[i - 1];
          assert.equal(nearest.kind, 'infantry');
          assert.equal(nearest.lane, e.lane);
          assert.ok((e.at - nearest.at) * infantry.speed <= aid.range);
        }
      }
    }
  }
});
