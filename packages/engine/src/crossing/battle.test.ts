import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../sim/sim';
import { SHIELD_REGEN_DELAY } from '../sim/traits';
import { Battle, BRANCH_COST, GUN_COST, gunStats, MAX_HP, START_SCRAP, WAVE_INCOME } from './battle';
import { TOWERS, towerStats } from './towers';
import type { BattleAction, Branch, Island, Terrain, TowerKind } from './types';
import { WAVES, WAVE_TICKS } from './waves';

// Unit fixture: equal-length paths force pairs to coincide exactly. The
// three-cell dogleg on each approach lets us test corners and the merge.
const width = 31;
const at = (x: number, y: number) => y * width + x;
function coincident(columns = width): Island {
  const cells: Terrain[] = new Array(columns * 5).fill('ready');
  const straight = Array.from({ length: columns - 1 }, (_, i) => columns * 2 + i + 1);
  const routes = [1, 3].map((row) => [columns * row, columns * row + 1, ...straight]);
  for (const cell of routes.flat()) cells[cell] = 'road';
  cells[3] = 'rough';
  cells[4] = 'rough';
  cells[5] = 'mountain';
  cells[6] = 'water';
  const core = straight.at(-1)!;
  cells[core] = 'core';
  return { seed: 0, width: columns, height: 5, ports: cells.map(() => 0), core, routes, entries: routes.map(r => r[0]), cells };
}

function act(battle: Battle, action: BattleAction) {
  expect(battle.command(action)).toBeNull();
}

function advance(battle: Battle, steps: number) {
  for (let i = 0; i < steps; i++) battle.step();
  return battle.snapshot();
}

describe('The Crossing', () => {
  it('charges once per foundation, keeps it on sale, and locks the chosen branch', () => {
    const island = coincident();
    const b = new Battle(island);
    for (const cell of [3, 5, 6, island.core, island.entries[0], -2, 0.5, island.cells.length]) {
      expect(b.command({ type: 'build', cell })).toBeTruthy();
      expect(b.command({ type: 'relic', relic: 'range', cell })).toBeTruthy();
    }
    expect(b.snapshot().scrap).toBe(START_SCRAP);
    expect(b.inputs).toHaveLength(0);
    act(b, { type: 'foundation', cell: 3 });
    expect(b.command({ type: 'foundation', cell: 3 })).toBeTruthy();
    expect(b.snapshot()).toMatchObject({ foundations: [3], scrap: START_SCRAP - 20, foundationCost: 30 });
    act(b, { type: 'foundation', cell: 4 });
    act(b, { type: 'build', cell: 3 });
    act(b, { type: 'specialise', cell: 3, branch: 'pierce' });
    expect(b.command({ type: 'specialise', cell: 3, branch: 'shatter' })).toBeTruthy();
    expect(b.command({ type: 'build', cell: 4 })).toBeTruthy();
    const paid = START_SCRAP - 50 - GUN_COST - BRANCH_COST;
    expect(b.snapshot()).toMatchObject({ scrap: paid, guns: [{ branch: 'pierce', refund: 70 }] });
    act(b, { type: 'sell', cell: 3 });
    expect(b.snapshot().scrap).toBe(paid + 70);
    act(b, { type: 'build', cell: 3 });
    expect(b.snapshot().guns[0]).toMatchObject({ branch: null, kills: 0, refund: 42 });
    expect(island).toEqual(coincident());
  });

  it('applies every adjacent relic, including diagonals, without wrapping rows or losing a failed move', () => {
    const b = new Battle(coincident());
    const cell = at(10, 3);
    act(b, { type: 'relic', cell: at(9, 4), relic: 'haste' });
    act(b, { type: 'relic', cell: at(10, 4), relic: 'power' });
    act(b, { type: 'relic', cell: at(11, 4), relic: 'range' });
    const preview = gunStats(cell, width, b.snapshot().relics);
    act(b, { type: 'build', cell });
    const placed = b.snapshot();
    expect(placed.guns[0]).toMatchObject(preview);
    expect(preview).toEqual({ damage: 12, range: 5, rate: 2.5, relics: ['haste', 'power', 'range'] });
    expect(b.command({ type: 'build', cell: at(9, 4) })).toBeTruthy();
    expect(b.command({ type: 'relic', cell, relic: 'power' })).toBeTruthy();
    expect(b.command({ type: 'relic', cell: at(9, 4), relic: 'power' })).toBeTruthy();
    expect(b.snapshot()).toEqual(placed);
    act(b, { type: 'relic', cell: -1, relic: 'range' });
    act(b, { type: 'relic', cell: at(30, 3), relic: 'power' });
    act(b, { type: 'build', cell: at(0, 4) });
    const f = b.snapshot();
    expect(f.relics.range).toBe(-1);
    expect(f.guns[0]).toMatchObject({ damage: 8, range: 4, rate: 2.5, relics: ['haste'] });
    expect(f.guns[1].relics).toEqual([]);
    expect(f.scrap).toBe(START_SCRAP - GUN_COST * 2);
  });

  it('waits for launch, freezes during pause and refuses actions after the Core falls', () => {
    const b = new Battle(coincident());
    expect(advance(b, 100)).toMatchObject({ tick: 0, wave: 0, phase: 'planning', upcoming: '12 scouts + 4 guards' });
    act(b, { type: 'start' });
    const first = b.snapshot();
    expect(first.enemies.map(({ x, y }) => [x, y])).toEqual([[0.5, 1.5], [0.5, 3.5]]);
    expect(first.remaining).toBe(16);
    const merged = advance(b, TICK_HZ);
    expect(merged.enemies.slice(0, 2).map(({ x, y }) => [x, y])).toEqual([[1.7, 2.5], [1.7, 2.5]]);
    act(b, { type: 'pause' });
    const paused = b.snapshot();
    for (const a of [
      { type: 'build', cell: 0 }, { type: 'foundation', cell: 3 },
      { type: 'relic', cell: 0, relic: 'power' }, { type: 'start' },
    ] as const) expect(b.command(a)).toBeTruthy();
    expect(advance(b, WAVE_TICKS)).toEqual(paused);
    act(b, { type: 'resume' });
    const lost = advance(b, WAVE_TICKS);
    expect(lost).toMatchObject({ phase: 'lost', hp: 0, kills: 0 });
    expect(b.command({ type: 'build', cell: 0 })).toBeTruthy();
    expect(advance(b, 10)).toEqual(lost);
  });

  it('hits one body in a coincident pair, Pierce adds at most two distinct neighbours', () => {
    for (const pierce of [false, true]) {
      const b = new Battle(coincident());
      const cell = at(9, 3);
      act(b, { type: 'start' });
      advance(b, 70); // All three pairs must be in range for this shot.
      act(b, { type: 'build', cell });
      if (pierce) act(b, { type: 'specialise', cell, branch: 'pierce' });
      const volley = advance(b, 1);
      const hits = volley.shots.map(s => s.target);
      expect(hits).toEqual(pierce ? [1, 2, 3] : [1]);
      expect(volley.enemies.slice(0, 4).map(e => e.hp)).toEqual(pierce ? [8, 12, 12, 16] : [8, 16, 16, 16]);
      expect(advance(b, 6).shots).toEqual([]);
    }
  });

  it('resets recharge on shield-only hits and triples only shield damage with Shatter', () => {
    for (const shatter of [false, true]) {
      const b = new Battle(coincident());
      act(b, { type: 'start' });
      const cell = at(0, 0);
      advance(b, 80);
      act(b, { type: 'build', cell });
      if (shatter) act(b, { type: 'specialise', cell, branch: 'shatter' });
      const first = advance(b, 1);
      const id = first.shots[0].target;
      const second = advance(b, 10);
      expect(second.shots[0].hit).toBe(shatter ? 'break' : 'shield');
      const shield = shatter ? 0 : 32;
      expect(second.enemies.find(e => e.id === id)).toMatchObject({ hp: 16, shield });
      act(b, { type: 'sell', cell });
      expect(advance(b, SHIELD_REGEN_DELAY).enemies.find(e => e.id === id)?.shield).toBe(shield);
      expect(advance(b, 1).enemies.find(e => e.id === id)?.shield).toBeGreaterThan(shield);
    }
  });

  it('keeps ordered spawns inside each wave and carries a live guard into the next launch', () => {
    for (const wave of WAVES) {
      const offsets = wave.arrivals.map(a => a.at);
      expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
      expect(offsets.at(-1)).toBeLessThan(WAVE_TICKS);
    }
    // Both columns are still walking when the next wave starts.
    const b = new Battle(coincident(70));
    act(b, { type: 'start' });
    const before = advance(b, WAVE_TICKS - 1);
    const after = advance(b, 1);
    expect(before.remaining).toBe(16);
    expect(after.remaining).toBe(16 + WAVES[1].arrivals.length);
    expect(after.enemies.slice(0, 16).map(e => e.id)).toEqual(before.enemies.map(e => e.id));
    expect(after.enemies.slice(16)).toHaveLength(1);
  });

  it('retries the same orders through a narrow victory, with one credit per kill', () => {
    const island = coincident();
    const play = () => {
      const b = new Battle(island);
      const add = (x: number, branch: Branch) => {
        const cell = at(x, 3);
        act(b, { type: 'build', cell });
        act(b, { type: 'specialise', cell, branch });
      };
      add(5, 'pierce');
      act(b, { type: 'build', cell: at(6, 3) });
      act(b, { type: 'relic', cell: at(5, 4), relic: 'power' });
      act(b, { type: 'relic', cell: at(6, 4), relic: 'haste' });
      act(b, { type: 'relic', cell: at(4, 4), relic: 'range' });
      act(b, { type: 'start' });
      const frames = [advance(b, WAVE_TICKS - 1)];
      expect(frames[0].nextIn).toBe(1);
      expect(frames[0].scrap).toBe(START_SCRAP - 2 * GUN_COST - BRANCH_COST + 12 * 3 + 4 * 5);
      const second = advance(b, 1);
      expect(second.wave).toBe(2);
      expect(second.scrap - frames[0].scrap).toBe(WAVE_INCOME);
      act(b, { type: 'specialise', cell: at(6, 3), branch: 'shatter' });
      const sites = [4, 7, 9, 10, 11, 12, 13, 15];
      for (let t = 0; t < 4 * WAVE_TICKS; t += 100) {
        const f = advance(b, 100);
        frames.push(f);
        if (f.phase !== 'running') break;
        if (f.scrap >= GUN_COST + BRANCH_COST) {
          const site = sites.shift()!;
          add(site, sites.length % 2 ? 'shatter' : 'pierce');
        }
      }
      return { frames: frames.concat(advance(b, WAVE_TICKS)), inputs: b.inputs };
    };
    const { frames, inputs } = play();
    const retry = new Battle(island);
    let i = 0;
    let tick = 0;
    for (const expected of frames) {
      // Drive the same orders in pairs of ticks, as at 2x, stopping
      // exactly at each command or comparison point.
      while (tick < expected.tick) {
        while (i < inputs.length && inputs[i].tick === tick) act(retry, inputs[i++].action);
        const batch = Math.min(2, expected.tick - tick, (inputs[i]?.tick ?? Infinity) - tick);
        for (let step = 0; step < batch; step++) retry.step();
        tick += batch;
      }
      expect(retry.snapshot()).toEqual(expected);
    }
    expect(i).toBe(inputs.length);
    const last = frames.at(-1)!;
    expect(last).toMatchObject({ wave: 5, phase: 'won', remaining: 0, upcoming: '' });
    expect(last.hp).toBeGreaterThan(0);
    expect(last.hp).toBeLessThan(MAX_HP);
    // Every body either paid a bounty or took at least one Core HP.
    expect(last.kills + MAX_HP - last.hp).toBeGreaterThanOrEqual(WAVES.reduce((n, w) => n + w.arrivals.length, 0));
    expect(last.guns.reduce((n, g) => n + g.kills, 0)).toBe(last.kills);
  });
});

describe('Combat towers', () => {
  it('validates kinds and branches before spending, then applies relics and the right refund', () => {
    const cell = at(9, 3);
    for (const kind of Object.keys(TOWERS) as TowerKind[]) {
      const { cost, branches } = TOWERS[kind];
      for (const { id: branch } of branches) {
        const b = new Battle(coincident());
        expect(b.command({ type: 'build', cell, kind: 'constructor' as TowerKind })).toBeTruthy();
        act(b, { type: 'build', cell, kind });
        const wrong = kind === 'gun' ? 'deep' : 'pierce';
        expect(b.command({ type: 'specialise', cell, branch: wrong })).toBeTruthy();
        expect(b.inputs).toHaveLength(1);
        expect(b.snapshot().scrap).toBe(START_SCRAP - cost);
        act(b, { type: 'specialise', cell, branch });
        act(b, { type: 'relic', cell: at(8, 4), relic: 'haste' });
        act(b, { type: 'relic', cell: at(9, 4), relic: 'power' });
        act(b, { type: 'relic', cell: at(10, 4), relic: 'range' });
        const frame = b.snapshot();
        const preview = towerStats(kind, cell, width, frame.relics, branch);
        expect(preview.relics).toHaveLength(3);
        expect(frame.guns[0]).toMatchObject({ ...preview, kind, branch });
        const paid = cost + BRANCH_COST;
        expect(frame.scrap).toBe(START_SCRAP - paid);
        act(b, { type: 'sell', cell });
        expect(b.snapshot().scrap).toBe(START_SCRAP - paid + Math.round(paid * 0.7));
      }
    }
  });

  it('chills every target, applies only the strongest slow and restores speed on expiry', () => {
    const b = new Battle(coincident());
    act(b, { type: 'build', kind: 'frost', cell: at(0, 2) });
    act(b, { type: 'build', kind: 'frost', cell: at(1, 0) });
    act(b, { type: 'start' });
    const first = advance(b, 1);
    expect(first.enemies.map(e => [e.hp, e.chilled])).toEqual([[8, true], [12, true]]);
    expect(first.shots.filter(s => s.radius)).toHaveLength(2);
    for (const enemy of advance(b, 1).enemies) expect(enemy.x).toBeCloseTo(0.676);
    const thaw = advance(b, 13).enemies[0];
    expect(thaw.chilled).toBe(false);
    expect(advance(b, 1).enemies[0].y - thaw.y).toBeCloseTo(0.11);

    for (const branch of ['deep', 'shards'] as const) {
      const b = new Battle(coincident());
      const cell = at(0, 2);
      act(b, { type: 'build', kind: 'frost', cell });
      act(b, { type: 'specialise', branch, cell });
      act(b, { type: 'start' });
      const enemy = advance(b, 2).enemies[0];
      expect(enemy.hp).toBe(branch === 'deep' ? 12 : 8);
      expect(enemy.x).toBeCloseTo(branch === 'deep' ? 0.654 : 0.676);
    }
  });

  it('leads mortar shells around corners, tracks missiles and respects both blind spots', () => {
    for (const kind of ['mortar', 'missile'] as const) {
      const blind = new Battle(coincident());
      act(blind, { type: 'build', kind, cell: at(0, 2) });
      act(blind, { type: 'start' });
      expect(advance(blind, 1).projectiles).toHaveLength(0);

      const b = new Battle(coincident());
      act(b, { type: 'build', cell: 0, kind });
      act(b, { type: 'start' });
      const shot = advance(b, 1).projectiles[0];
      expect(shot.target).toBe(2);
      act(b, { type: 'pause' });
      expect(advance(b, 30).projectiles).toEqual([shot]);
      act(b, { type: 'resume' });
      const before = advance(b, shot.duration - 1);
      expect(before.shots).toEqual([]);
      if (kind === 'mortar') {
        expect(shot).toMatchObject({ x: 1.5, y: 2.85 });
        expect(before.projectiles).toEqual([shot]);
      } else {
        expect(shot.x).toBe(0.61);
        expect(before.projectiles[0].x).toBe(before.enemies[1].x);
      }
      const impact = advance(b, 1);
      expect(impact.shots.find(s => s.target === 2)?.hit).toBe('kill');
      expect(impact.kills).toBeGreaterThan(1);
      expect(advance(b, 6).projectiles).toHaveLength(0);
    }
  });

  it('retains the launched warhead after sale without crediting the replacement Gunner', () => {
    const b = new Battle(coincident());
    act(b, { type: 'build', cell: 0, kind: 'missile' });
    act(b, { type: 'specialise', cell: 0, branch: 'warhead' });
    act(b, { type: 'start' });
    const shot = advance(b, 1).projectiles[0];
    act(b, { type: 'sell', cell: 0 });
    act(b, { type: 'build', cell: 0 });
    const impact = advance(b, shot.duration);
    expect(impact.kills).toBe(1);
    expect(impact.guns[0].kills).toBe(0);
    expect(impact.shots).toMatchObject([{ kind: 'missile', target: 2, hit: 'kill' }]);
  });

  function atMerge(kind: TowerKind, branch?: Branch, steps = 1) {
    const b = new Battle(coincident());
    act(b, { type: 'start' });
    advance(b, 70);
    const cell = at(9, 3);
    act(b, { type: 'build', cell, kind });
    if (branch) act(b, { type: 'specialise', cell, branch });
    return advance(b, steps);
  }

  it('gives the area upgrades broader reach than the direct damage upgrades', () => {
    // First volley into three pairs separated by 0.66 cells.
    expect(atMerge('mortar', 'wide', 15).kills).toBe(6);
    expect(atMerge('mortar', 'siege', 15).kills).toBe(4);
    expect(atMerge('missile', 'cluster', 10).kills).toBe(6);
    expect(atMerge('missile', 'warhead', 10).kills).toBe(1);
  });

  it('arcs once per victim with falloff and distinct Relay and Surge limits', () => {
    const chain = atMerge('tesla');
    expect(chain.shots.map(s => [s.target, s.from])).toEqual([[1, undefined], [2, 1], [3, 2]]);
    expect(chain.enemies[2].hp).toBeCloseTo(16 - TOWERS.tesla.damage * 0.7 ** 2);
    expect(atMerge('tesla', 'relay').shots).toHaveLength(5);
    const surge = atMerge('tesla', 'surge');
    expect(surge.shots).toHaveLength(2);
    expect(surge.kills).toBe(2);
  });

  it('extends one beam through the leading pair with separate focus and width upgrades', () => {
    const beam = atMerge('laser').shots;
    expect(beam.map(s => s.target)).toEqual([1, 2, 3, 4]);
    expect(beam.filter(s => s.endX !== undefined)).toHaveLength(1);
    expect(Math.hypot(beam[0].endX! - 9.5, beam[0].endY! - 3.5)).toBeCloseTo(TOWERS.laser.range);
    expect(atMerge('laser', 'focus').kills).toBe(1);
    expect(atMerge('laser', 'sweep').shots).toHaveLength(6);
  });
});
