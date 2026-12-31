import assert from 'node:assert/strict';
import test from 'node:test';
import { families, part } from './catalog.mjs';
import { encode, decode, act } from './replay.mjs';
import { island } from './islands.mjs';
import { createBattle, finish } from './simulation.mjs';
import { connect, decorate, linkText, pendingText, transmit } from './relay.mjs';

const pick = (...parts) => ({ parts, description: 'Available now.' });
const source = 'wheel-bank';

test('two sequential picks wire two discoveries, skips preserve progress, fifth branches', () => {
  const options = [pick(source, 'wheel-rack')];
  let s = { wave: 2 };
  const [card] = decorate(s, options);
  assert.match(card.description, /Bank pin will power/);
  assert.deepEqual(options, [pick(source, 'wheel-rack')]);
  s = connect(s, card);
  assert.equal(s.pending, source);
  assert.equal(connect(s, undefined), s);
  assert.match(pendingText(s), /Bank pin needs a receiver/);
  s = { ...s, wave: 3 };
  const [receiver] = decorate(s, [pick('morel-root')]);
  s = connect(s, receiver);
  assert.ok(receiver.description.includes(linkText(s.links[0])));
  assert.deepEqual(s.links, [{ source, receiver: 'morel-root' }]);
  s = connect({ ...s, wave: 4 }, pick('fold-ticket'));
  s = connect({ ...s, wave: 5 }, pick('wheel-return'));
  s = connect({ ...s, wave: 6 }, pick('toss-fuse'));
  assert.deepEqual(s.links.slice(1), [
    { source: 'fold-ticket', receiver: 'wheel-return' },
    { source: 'fold-ticket', receiver: 'toss-fuse' },
  ]);
  assert.equal(pendingText(s), '');
  assert.equal(connect({ wave: 6 }, card).pending, undefined);
});

function fixture(receiver) {
  const delayed = [];
  const host = { site: 3, family: 'wheel', x: 0, parts: [source] };
  const other = { site: 1, family: part(receiver).family, x: 2, parts: [receiver], ready: 18 };
  const enemies = [0, 0, 1].map(lane => ({ x: 3, lane, hp: 40, p: 6 }));
  const c = {
    tick: 0, towers: [host, other], b: { stats: {}, links: [{ source, receiver }] },
    dist: (a,b) => Math.abs(a.x - b.x),
    near: (a,r) => enemies.filter(e => c.dist(a,e) <= r),
    hit(e,n) { e.hp -= n; },
    push(e,n) { e.p -= n; },
    fx() {},
    later(n,fn) { assert.equal(n,1); delayed.push(fn); },
  };
  function resolve() {
    ++c.tick;
    for (const fn of delayed.splice(0)) fn(c);
    assert.equal(delayed.length,0);
  }
  return { host, other, enemies, c, delayed, resolve };
}

test('a real source and a separate equipped tower are both required', () => {
  const { c, host, other, delayed } = fixture('wheel-return');
  transmit(c,host,'terrain-bog');
  transmit(c,other,source);
  other.parts = [];
  host.parts.push('wheel-return');
  transmit(c,host,source);
  assert.equal(delayed.length,0);
  other.parts.push('wheel-return');
  transmit(c,host,source);
  assert.equal(delayed.length,1);
});

test('all copies share a cooldown, nearest receiver wins with site order breaking ties', () => {
  const { c, host, other, resolve, delayed } = fixture('dynamo-starter');
  const late = { ...other, site: 8, x: -2 };
  const far = { ...other, site: 0, x: 3 };
  c.towers.unshift(far,late);
  transmit(c,host,source);
  transmit(c,host,source);
  resolve();
  assert.deepEqual([other.ready,late.ready,far.ready],[8,18,18]);
  c.tick = 11;
  transmit(c,host,source);
  assert.equal(delayed.length,0);
  c.tick++;
  transmit(c,host,source);
  resolve();
  assert.equal(c.b.stats.relay,1,'already loaded receiver cannot bank extra reloads');
});

test('each receiver family describes and delivers its promised reaction once', () => {
  for (const f of families) {
    const receiver = f.parts.at(-1).id;
    const { c, host, other, enemies, resolve } = fixture(receiver);
    const text = linkText(c.b.links[0]);
    transmit(c,host,source);
    assert.deepEqual(c.b.stats,{});
    resolve();
    const hp = enemies.map(e => e.hp);
    if (text.includes('reload')) assert.equal(other.ready,8);
    else if (text.includes('shove')) {
      assert.deepEqual(hp,[31,40,40]);
      assert.equal(enemies[0].p,4);
    } else if (text.includes('each road')) assert.deepEqual(hp,[26,40,26]);
    else {
      assert.ok(text.includes('blast'));
      assert.deepEqual(hp,[29,29,29]);
    }
    assert.deepEqual(c.b.stats,{ relay: 1, ['relay-' + receiver]: 1 });
  }
});

test('earned Yoke to Kiln link saves a legal final wave and survives replay', () => {
  const s = decode('#try/switchboard');
  assert.deepEqual(s.links[0],{ source: 'yoke-fork', receiver: 'kiln-peel' });
  assert.equal(s.hp,13);
  const map = island(s.seed);
  const unwired = finish(createBattle({ ...s, map, links: [] }));
  const wired = finish(createBattle({ ...s, map }));
  assert.deepEqual([unwired.hp,wired.hp],[0,10]);
  assert.equal(wired.stats.relay,19);
  assert.equal(wired.stats['relay-kiln-peel'],19);
  const victory = act(s,['wave'],wired);
  assert.ok(victory.complete);
  assert.deepEqual(decode(encode(victory)),victory);
});

test('the Lantern convoy punishes a legal wire and one fitting can save the Core', () => {
  const s = decode('#try/lanterns');
  const map = island(s.seed);
  const full = finish(createBattle({ ...s, map }));
  const off = finish(createBattle({ ...s, map, links: [] }));
  const oneLess = act(s, ['fit', 2, 'escapement-throw']);
  const saved = finish(createBattle({ ...oneLess, map }));
  assert.deepEqual([s.hp, full.hp, off.hp, saved.hp], [13, 0, 7, 10]);
  assert.deepEqual([full.stats.relay, saved.stats.relay], [21, 21]);
  assert.deepEqual(decode(encode(oneLess)), oneLess);
});
