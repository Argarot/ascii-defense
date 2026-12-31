// The single Switchboard loss against Direct fit in the Engineer confirmation.
import assert from 'node:assert/strict';
import { engineer, engineerStarter } from './engineer.mjs';
import { act, start, encode, decode } from '../replay.mjs';
import { createBattle, finish, step } from '../simulation.mjs';
import { island } from '../islands.mjs';

function finalBoard(mode) {
  const config = { seed: 41029, army: 42029, draw: 43029, version: 5, mode };
  let s = start({ ...config, starter: engineerStarter(config) });
  let pulses = 0;
  const hp = [];
  for (let i = 1; i <= 6; i++) {
    s = engineer(s).reduce((state, action) => act(state, action), s);
    if (i === 6) break;
    const battle = finish(createBattle({ ...s, map: island(s.seed), visual: false }));
    s = act(s, ['wave'], battle);
    hp.push(s.hp);
    pulses += battle.stats.relay ?? 0;
  }
  return { s, hp, pulses };
}

const direct = finalBoard('direct'), relay = finalBoard('relay');
const { s } = relay;
assert.deepEqual(s.actions, direct.s.actions);
assert.deepEqual(direct.hp, [15, 15, 15, 15, 10]);
assert.deepEqual(relay.hp, [15, 15, 15, 13, 13]);
assert.equal(act(direct.s, ['wave']).hp, 4);
assert.deepEqual(s.links, [
  { source: 'escapement-pawl', receiver: 'escapement-throw' },
  { source: 'escapement-fan', receiver: 'yoke-fork' },
]);

// Keep the entire Switchboard history intact. Mute only the selected wires
// in wave six, leaving all five Escapements and the Yoke fully fitted.
const map = island(s.seed);
const [muted, reload, split, both] = [0, 1, 2, 3].map(mask => createBattle({
  ...s, map, links: s.links.filter((_, i) => mask & (1 << i)), visual: false,
}));
function snapshot(b, tick) {
  while (b.tick <= tick) step(b);
  return [11, 13].map(id => b.enemies.find(e => e.id === id)?.hp ?? 0);
}
for (const b of [reload, both]) assert.deepEqual(snapshot(b, 287), [45, 109]);
assert.deepEqual(snapshot(reload, 288), [45, 109]);
assert.deepEqual(snapshot(both, 288), [35, 95]);
assert.equal(snapshot(reload, 318)[0], 1);
assert.equal(snapshot(both, 318)[0], 0);
for (const [b, row] of [[reload, 4], [both, 8]]) {
  snapshot(b, 335);
  assert.equal(b.towers.find(t => t.site === 7).memory.pin.y, row);
}
const outcomes = [muted, reload, split, both].map(b => finish(b));
assert.deepEqual(outcomes.map(b => b.hp), [7, 4, 3, 0]);
assert.deepEqual(outcomes.map(b => b.escaped.lantern), [1, 4, 1, 6]);
assert.deepEqual(outcomes.map(b => b.stats.relay ?? 0), [0, 19, 6, 21]);
assert.equal(both.stats['relay-yoke-fork'], 1);
assert.equal(relay.pulses + both.stats.relay, 45);

// A legal edit a player can actually make. It changes the attack as well
// as receiver eligibility, so it is separate from the four diagnostics.
const rescue = act(s, ['fit', 2, 'escapement-throw']);
const held = finish(createBattle({ ...rescue, map, visual: false }));
assert.deepEqual([held.hp, held.stats.relay, held.escaped.lantern], [10, 21, 1]);
for (const [name, board, hp] of [['full', s, 0], ['rescue', rescue, 10], ['direct', direct.s, 4]]) {
  const code = encode(board);
  assert.deepEqual(decode(code), board);
  assert.equal(act(decode(code), ['wave']).hp, hp);
  globalThis.console.log('[' + name + ']: https://argarot.github.io/ascii-defense/' + code);
}
