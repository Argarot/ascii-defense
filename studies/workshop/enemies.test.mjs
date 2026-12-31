import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armyName, foes, foeDescription, formation, health, onDeath, onHit, onTick } from './enemies.mjs';

test('eight different marches introduce a pair before mixing escorts and keep both roads live', () => {
  const names = new Set();
  const pairs = new Set();
  const introduced = new Set();
  for (let army = 0; army < 8; army++) {
    assert.equal(armyName(army), armyName(army + 8));
    names.add(armyName(army));
    assert.deepEqual(formation(army, 1), formation(0, 1));
    for (let wave = 1; wave <= 6; wave++) {
      const orders = formation(army, wave);
      assert.deepEqual(orders, formation(army, wave));
      assert.equal(orders.length, [10, 14, 18, 23, 29, 36][wave - 1]);
      assert.deepEqual(new Set(orders.map(x => x.lane)), new Set([0, 1]));
      assert.ok(orders.at(-1).at >= 200 && orders.at(-1).at <= 340);
      let last = -1;
      for (const { at, kind } of orders) {
        assert.ok(Number.isInteger(at) && at >= last);
        assert.ok(Number.isInteger(health(kind, wave)) && health(kind, wave) > 0);
        last = at;
      }
      const types = new Set(orders.map(x => x.kind));
      assert.equal(types.size, [2, 2, 3, 4, 4, 4][wave - 1]);
      if (wave === 2) {
        pairs.add([...types].sort().join('/'));
        for (const kind of types) introduced.add(kind);
      }
    }
  }
  assert.equal(names.size, 8);
  assert.equal(pairs.size, 8);
  assert.equal(introduced.size, 16);
  assert.deepEqual(introduced, new Set(foes.map(f => f.id)));
  assert.equal(new Set(foes.map(f => f.glyph)).size, 16);
});

// Two parallel roads deliberately out of splash range. Each assertion observes
// positions, damage, or next shot timing, so a cosmetic cue alone cannot pass.
function scene() {
  const enemies = [];
  const c = {
    b: { map: { roads: [Array(30), Array(30)] } }, tick: 10, enemies, towers: [],
    fx() {},
    dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); },
    near(q, r) { return enemies.filter(e => e.hp > 0 && c.dist(q, e) <= r); },
    move(e, lane, p) { Object.assign(e, { lane, p, x: p, y: lane * 6 }); },
    push(e, n) { c.move(e, e.lane, Math.max(0, e.p - n)); },
    hit(e, damage) {
      assert.ok(e.hp > 0);
      e.hp -= onHit(c, e, damage);
      if (e.hp <= 0) onDeath(c, e);
      return e.hp <= 0;
    },
    add(kind, p = 10, lane = 0) {
      const maxHp = health(kind, 2);
      const e = { kind, maxHp, hp: maxHp, tags: {} };
      c.move(e, lane, p);
      enemies.push(e);
      return e;
    },
  };
  return c;
}

test('the flask stains once and small hits wind a Spool forward just once', () => {
  const c = scene(), dye = c.add('dye'), spool = c.add('spool', 9), distant = c.add('spool', 7);
  c.hit(dye, 100);
  c.hit(spool, 4);
  c.hit(spool, 4);
  c.hit(distant, 4);
  assert.equal(spool.hp, spool.maxHp - 10);
  assert.equal(distant.hp, distant.maxHp - 4);
  onTick(c, spool);
  assert.equal(spool.p, 9);
  c.hit(spool, 1);
  onTick(c, spool);
  onTick(c, spool);
  assert.equal(spool.p, 11);
});

test('a wounded Tug can repair a separated Link formation', () => {
  const c = scene(), link = c.add('link'), tug = c.add('tug', 11), rear = c.add('link', 6);
  assert.equal(onHit(c, link, 12), 12);
  c.hit(tug, 1);
  onTick(c, tug);
  assert.equal(rear.p, 10.55);
  assert.equal(tug.p, 11);
  assert.equal(onHit(c, link, 12), 8);
});

test('keg chain consumes living neighbours while a Rook escapes the blast by scavenging', () => {
  const c = scene(), kegs = [9, 9.5, 10].map(p => c.add('keg', p)), rook = c.add('rook', 11);
  c.hit(kegs[0], 30);
  assert.ok(kegs.every(e => e.hp <= 0));
  assert.equal(rook.hp, rook.maxHp);
  assert.equal(rook.p, 13);
  for (let i = 0; i < 3; i++) c.hit(c.add('dye', rook.p), 30);
  assert.equal(rook.p, 15);
});

test('a Clasp swap can put a Shuttle over its crossing threshold, with no repeated crossing', () => {
  const c = scene(), clasp = c.add('clasp'), shuttle = c.add('shuttle', 7);
  onTick(c, shuttle);
  assert.equal(shuttle.lane, 0);
  c.hit(clasp, 4);
  onTick(c, clasp);
  assert.equal(clasp.p, 7);
  assert.equal(shuttle.p, 10);
  onTick(c, shuttle);
  onTick(c, shuttle);
  assert.equal(shuttle.lane, 1);
});

test('Nacre favours chip first while Gasket favours big or spaced hits', () => {
  const c = scene(), nacre = c.add('nacre'), gasket = c.add('gasket');
  assert.equal(onHit(c, nacre, 20), Math.ceil(nacre.maxHp / 3));
  assert.equal(onHit(c, nacre, 20), 20);
  assert.equal(onHit(c, gasket, 20), 20);
  assert.equal(onHit(c, gasket, 20), 10);
  c.tick += 7;
  assert.equal(onHit(c, gasket, 20), 20);
});

test('Lantern guards a Glint from the far road but is damaged by its death', () => {
  const c = scene(), glint = c.add('glint'), lamp = c.add('lantern', 10, 1);
  assert.equal(onHit(c, glint, 12), 8);
  c.push(lamp, 2);
  assert.equal(onHit(c, glint, 12), 12);
  c.move(lamp, 1, 11);
  c.hit(glint, 100);
  assert.ok(lamp.hp < lamp.maxHp);
});

test('nearby Cells repay the Leech delay, which is bounded even under a pile of Leeches', () => {
  const c = scene(), leech = c.add('leech');
  const tower = { x: 11, y: 0, ready: 15 }, far = { x: 11, y: 6, ready: 20 };
  c.towers.push(far, tower);
  onTick(c, leech);
  onTick(c, leech);
  assert.equal(tower.ready, 23);
  c.hit(c.add('cell'), 30);
  assert.equal(tower.ready, 15);
  for (let i = 0; i < 10; i++) onTick(c, c.add('leech'));
  assert.equal(tower.ready, 34);
  assert.equal(far.ready, 20);
});

test('dead Winch yanks Anvil into the escort, triggering a single shock', () => {
  const c = scene(), anvil = c.add('anvil'), escort = c.add('anvil', 9);
  onTick(c, anvil);
  c.hit(c.add('winch'), 40);
  assert.equal(anvil.p, 9);
  onTick(c, anvil);
  assert.equal(escort.hp, escort.maxHp / 2);
  c.push(anvil, 1);
  onTick(c, anvil);
  assert.equal(escort.hp, escort.maxHp / 2);
});

test('the second march preserves the opening and synchronises escorts at tile 18', () => {
  const travel = new Map(foes.map(f => [f.id, Math.round(18 / f.speed)]));
  for (let army = 0; army < 8; army++) {
    for (let wave = 1; wave <= 6; wave++) {
      const original = formation(army, wave), revised = formation(army, wave, 2);
      if (wave <= 2) {
        assert.deepEqual(revised, original);
        continue;
      }
      assert.equal(revised.length, original.length);
      assert.equal(revised[0].at, 0);
      assert.ok(revised.at(-1).at >= 200 && revised.at(-1).at <= 340);
      const oldRoster = new Set(original.map(e => e.kind));
      oldRoster.add('lantern');
      assert.deepEqual(new Set(revised.map(e => e.kind)), oldRoster);
      let matches = 0;
      for (const [i, e] of revised.entries()) {
        if (i) assert.ok(revised[i - 1].at <= e.at);
        if (e.kind !== 'lantern') continue;
        const crossing = e.at + travel.get(e.kind);
        if (revised.some(x => x !== e && x.at + travel.get(x.kind) === crossing &&
            (x.kind === 'shuttle' ? 1 - x.lane : x.lane) !== e.lane)) matches++;
      }
      assert.ok(matches >= [2, 3, 3, 4][wave - 3]);
    }
  }
});

test('rapid ward breaks with positioning, resets after six ticks and stays off in the sandbox', () => {
  const c = scene(), target = c.add('anvil'), lamp = c.add('lantern', 10, 1);
  c.b.version = 2;
  c.b.wave = 3;
  assert.match(foeDescription('lantern', 2, 3), /Push/);
  assert.equal(foeDescription('lantern', 2, 2), foeDescription('lantern', 1, 2));
  assert.equal(onHit(c, target, 60), 15);
  assert.equal(onHit(c, target, 60), 3);
  c.tick += 6;
  assert.equal(onHit(c, target, 60), 15);
  c.push(lamp, 1.5);
  assert.equal(onHit(c, target, 60), 60);
  c.move(lamp, 1, 10);
  lamp.leaked = true;
  assert.equal(onHit(c, target, 60), 60);
  lamp.leaked = false;
  c.b.threatVersion = 1;
  assert.equal(onHit(c, target, 60), 40);
});

test('a Lantern can charge only once, and any early dent prevents the stronger link', () => {
  const c = scene();
  Object.assign(c.b, { version: 3, wave: 4 });
  const lamp = c.add('lantern', 13.9), escort = c.add('anvil', 16, 1);
  onTick(c, lamp);
  assert.equal(onHit(c, escort, 60), 60);
  c.move(lamp, 0, 14);
  onTick(c, lamp);
  assert.equal(lamp.tags.charged, 12);
  assert.equal(onHit(c, escort, 60), 8);
  assert.equal(onHit(c, escort, 60), 2);
  c.hit(lamp, 10);
  assert.equal(lamp.hp, lamp.maxHp);
  assert.equal(lamp.tags.charged, 2);
  c.hit(lamp, 3);
  assert.equal(lamp.hp, lamp.maxHp - 1);
  assert.equal(onHit(c, escort, 60), 60);
  c.push(lamp, 1);
  c.move(lamp, 0, 14);
  onTick(c, lamp);
  assert.equal(lamp.tags.charged, 0);
  const dented = c.add('lantern', 10);
  c.hit(dented, 1);
  c.move(dented, 0, 14);
  onTick(c, dented);
  assert.ok(!dented.tags.charged);
  assert.equal(onHit(c, escort, 60), 60);
  assert.match(foeDescription('lantern', 3, 4), /14/);
});
