import assert from 'node:assert/strict';
import test from 'node:test';
import { audit } from './tree.mjs';

function fixture(starters, damage) {
  return {
    id: 'mock',
    create: () => ({
      offer(path) {
        const ids = path.length ? ['a', 'b', 'c', 'plain'] : starters;
        return { choices: ids.map(id => ({ id })) };
      },
      battle: path => ({ damage: damage(path) }),
    }),
  };
}

test('one bad starter dies immediately, another survives five doomed waves', () => {
  const game = fixture(['safe', 'late', 'dead'], path => {
    const [start, second, third] = path;
    if (start === 'dead') {
      assert.equal(path.length, 1);
      return 11;
    }
    if (start === 'late') return path.length === 6 ? 10 : 0;
    if (second !== 'b') return [0, 4, 6][path.length - 1];
    return path.length === 3 && third !== 'a' ? 9 : 0;
  });
  const r = audit(game, 1, 2);
  assert.deepEqual(r, JSON.parse(JSON.stringify(r)));
  assert.deepEqual([r.lists, r.wins, r.clean, r.viableStarters], [3072, 256, 64, 1]);
  assert.deepEqual(r.starters.map(s => s.wins), [256, 0, 0]);
  assert.deepEqual(r.depths.map(d => d.reached), [3, 8, 32, 80, 320, 1280]);
  assert.deepEqual(r.depths.map(d => d.alive), [2, 8, 20, 80, 320, 256]);
  assert.deepEqual(r.depths.map(d => d.viable), [1, 1, 4, 16, 64, 256]);
  assert.deepEqual(r.depths.map(d => d.terminal), [2, 3, 0, 0, 0, 0]);
  assert.deepEqual(r.depths.map(d => d.forced), [1, 0, 0, 0, 0, 0]);
  assert.equal(r.earliestTerminal, 1);
  assert.equal(r.earliestLoss, 1);
  assert.equal(r.loss.code, 'mock.1.2.221111');
  assert.equal(r.win.code, 'mock.1.2.121111');
});

test('a third pick can force a loss two waves before death', () => {
  const r = audit(fixture(['l', 'r'], path => path.length === 5 && path[2] !== 'plain' ? 10 : 0), 1, 2);
  assert.equal(r.earliestTerminal, 3);
  assert.equal(r.earliestLoss, 5);
  assert.equal(r.depths[1].forced, 8);
  assert.equal(r.depths[2].terminal, 24);
  assert.deepEqual(r.loss.path, r.win.path.with(2, 'a'));
  assert.equal(r.loss.code, 'mock.1.2.11111');
  assert.deepEqual(r.loss.damage, [0, 0, 0, 0, 10]);
});

test('unavoidable defeats and guaranteed wins have no terminal decision', () => {
  const lost = audit(fixture(['l', 'r'], () => 10), 1, 2);
  assert.deepEqual([lost.lists, lost.wins, lost.clean], [2048, 0, 0]);
  assert.equal(lost.win, null);
  assert.equal(lost.loss.code, 'mock.1.2.1');
  assert.equal(lost.earliestTerminal, null);
  const won = audit(fixture(['l', 'r'], () => 0), 1, 2);
  assert.deepEqual([won.lists, won.wins, won.clean], [2048, 2048, 2048]);
  assert.equal(won.loss, null);
  assert.equal(won.earliestLoss, null);
  assert.equal(won.earliestTerminal, null);
});
