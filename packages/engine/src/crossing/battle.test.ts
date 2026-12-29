import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../sim/sim';
import { SHIELD_REGEN_DELAY } from '../sim/traits';
import { Battle, BRANCH_COST, GUN_COST, gunStats, MAX_HP, START_SCRAP, WAVE_INCOME } from './battle';
import { generateCellIsland } from './cellIsland';
import { inFootprint, TOWERS, towerStats } from './towers';
import type { BattleAction, Branch, Island, Terrain, TowerKind } from './types';
import { ENEMY, populationFor, WAVES, WAVE_TICKS } from './waves';

// Equal-length approaches force pairs to coincide exactly by default.
// Move the south entry downstream to test ties on unequal paths.
const width = 31;
const at = (x: number, y: number) => y * width + x;
function coincident(columns = width, southEntry = 0): Island {
  const cells: Terrain[] = new Array(columns * 5).fill('ready');
  const straight = Array.from({ length: columns - 1 }, (_, i) => columns * 2 + i + 1);
  const routes = [1, 3].map((row) => [columns * row, columns * row + 1, ...straight]);
  if (southEntry) routes[1] = [3 * columns + southEntry, ...straight.slice(southEntry - 1)];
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

  it('breaks a remaining-distance tie across unequal paths by arrival order', () => {
    const b = new Battle(coincident(44, 13));
    act(b, { type: 'start' });
    advance(b, 195);
    act(b, { type: 'build', cell: 3 * 44 + 17 });
    const frame = advance(b, 1);
    // A Scout catches a Guard that took the shorter arm, both 22.44 cells from home.
    expect(frame.enemies[0].x).toEqual(frame.enemies[9].x);
    expect(frame.shots[0].target).toBe(1);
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
    for (const wave of Object.values(WAVES).flat()) {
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
    expect(after.population).toBe(populationFor(0));
    expect(after.remaining).toBe(16 + WAVES[after.population][1].arrivals.length);
    expect(after.enemies.slice(0, 16).map(e => e.id)).toEqual(before.enemies.map(e => e.id));
    expect(after.enemies.slice(16)).toHaveLength(1);
  });

  it('retries the same orders through a full battle, with one credit per kill', () => {
    const island = coincident();
    const play = () => {
      const b = new Battle(island, 'swarm');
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
      const sites = [4, 7, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20];
      for (let t = 0; t < WAVES.swarm.length * WAVE_TICKS; t += 100) {
        const f = advance(b, 100);
        frames.push(f);
        if (f.phase !== 'running') break;
        if (sites.length && f.scrap >= GUN_COST + BRANCH_COST) {
          const site = sites.shift()!;
          add(site, sites.length % 2 ? 'shatter' : 'pierce');
        }
      }
      return { frames: frames.concat(advance(b, WAVE_TICKS)), inputs: b.inputs };
    };
    const { frames, inputs } = play();
    const retry = new Battle(island, 'swarm');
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
    expect(last).toMatchObject({ wave: 8, population: 'swarm', phase: 'won', remaining: 0, upcoming: '' });
    expect(last.hp).toBeGreaterThan(0);
    // The Swarm includes Scouts released by slain Carriers in addition to scheduled arrivals.
    expect(last.kills + MAX_HP - last.hp).toBeGreaterThan(WAVES.swarm.reduce((n, w) => n + w.arrivals.length, 0));
    expect(last.guns.reduce((n, g) => n + g.kills, 0)).toBe(last.kills);
  });
});

// A specialised Missile costs more than the opening budget. Earn the
// difference in the real opening wave and sell the first two Gunners.
function secondWave() {
  const b = new Battle(coincident(), 'swarm');
  act(b, { type: 'build', cell: at(5, 3) });
  act(b, { type: 'specialise', cell: at(5, 3), branch: 'pierce' });
  act(b, { type: 'build', cell: at(6, 3) });
  act(b, { type: 'relic', cell: at(5, 4), relic: 'power' });
  act(b, { type: 'relic', cell: at(6, 4), relic: 'haste' });
  act(b, { type: 'relic', cell: at(4, 4), relic: 'range' });
  act(b, { type: 'start' });
  advance(b, WAVE_TICKS);
  for (const cell of [at(5, 3), at(6, 3)]) act(b, { type: 'sell', cell });
  for (const relic of ['power', 'haste', 'range'] as const) act(b, { type: 'relic', cell: -1, relic });
  return b;
}

describe('Combat towers', () => {
  it('validates kinds and branches before spending, then applies relics and the right refund', () => {
    const cell = at(9, 3);
    for (const kind of Object.keys(TOWERS) as TowerKind[]) {
      const { cost, branches } = TOWERS[kind];
      for (const branch of [null, ...branches.map(b => b.id)]) {
        const b = kind === 'missile' ? secondWave() : new Battle(coincident());
        const funds = b.snapshot().scrap;
        const before = b.inputs.length;
        expect(b.command({ type: 'build', cell, kind: 'constructor' as TowerKind })).toBeTruthy();
        act(b, { type: 'build', cell, kind });
        const wrong = kind === 'gun' ? 'deep' : 'pierce';
        expect(b.command({ type: 'specialise', cell, branch: wrong })).toBeTruthy();
        expect(b.inputs).toHaveLength(before + 1);
        expect(b.snapshot().scrap).toBe(funds - cost);
        if (branch) act(b, { type: 'specialise', cell, branch });
        act(b, { type: 'relic', cell: at(8, 4), relic: 'haste' });
        act(b, { type: 'relic', cell: at(9, 4), relic: 'power' });
        act(b, { type: 'relic', cell: at(10, 4), relic: 'range' });
        const frame = b.snapshot();
        const preview = towerStats(kind, cell, width, frame.relics, branch);
        expect(preview.relics).toHaveLength(3);
        expect(frame.guns[0]).toMatchObject({ ...preview, kind, branch });
        const paid = cost + (branch ? BRANCH_COST : 0);
        expect(frame.scrap).toBe(funds - paid);
        act(b, { type: 'sell', cell });
        expect(b.snapshot().scrap).toBe(funds - paid + Math.round(paid * 0.7));
      }
    }
  });

  it('keeps both new weapons branchless and calculates all eight link combinations on the base', () => {
    const cell = at(9, 3);
    for (const kind of ['cannon', 'pump'] as const) {
      expect(TOWERS[kind].branches).toEqual([]);
      const b = new Battle(coincident());
      act(b, { type: 'build', cell, kind });
      const before = b.snapshot();
      for (const { id: branch } of Object.values(TOWERS).flatMap(t => t.branches))
        expect(b.command({ type: 'specialise', cell, branch })).toBe('Unknown specialisation');
      expect(b.command({ type: 'rotate', cell, facing: 4 as 0 })).toBeTruthy();
      if (kind === 'cannon') expect(b.command({ type: 'rotate', cell, facing: 1 })).toBeTruthy();
      expect(b.snapshot()).toEqual(before);
      expect(b.inputs).toHaveLength(1);
      for (let mask = 0; mask < 8; mask++) {
        if (mask & 1) act(b, { type: 'relic', relic: 'power', cell: at(8, 4) });
        if (mask & 2) act(b, { type: 'relic', relic: 'range', cell: at(9, 4) });
        if (mask & 4) act(b, { type: 'relic', relic: 'haste', cell: at(10, 4) });
        const frame = b.snapshot();
        const preview = towerStats(kind, cell, width, frame.relics);
        expect(preview).toMatchObject({
          damage: (kind === 'cannon' ? 30 : 10) * (mask & 1 ? 1.5 : 1),
          range: (kind === 'cannon' ? 4 : 3) * (mask & 2 ? 1.25 : 1),
          rate: mask & 4 ? 1.25 : 1,
        });
        expect(frame.guns[0]).toMatchObject({ ...preview, branch: null });
        for (const relic of preview.relics) act(b, { type: 'relic', relic, cell: -1 });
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

  it('rotates fixed weapons immediately without spending Scrap or accepting malformed orders', () => {
    const b = new Battle(coincident());
    const cell = at(0, 2);
    expect(b.command({ type: 'build', cell, kind: 'laser', facing: 4 as 0 })).toBeTruthy();
    expect(b.command({ type: 'rotate', cell, facing: 1 })).toBeTruthy();
    act(b, { type: 'build', cell, kind: 'mortar' });
    expect(b.snapshot().guns[0]).toMatchObject({ facing: 0, angle: 0 });
    act(b, { type: 'build', cell: 0 });
    expect(b.command({ type: 'rotate', cell: 0, facing: 1 })).toBeTruthy();
    expect(b.command({ type: 'rotate', cell, facing: -1 as 0 })).toBeTruthy();
    act(b, { type: 'rotate', cell, facing: 2 });
    expect(b.snapshot().guns[0]).toMatchObject({ facing: 2, angle: Math.PI });
    expect(b.snapshot().scrap).toBe(START_SCRAP - GUN_COST - TOWERS.mortar.cost);
    expect(b.inputs).toHaveLength(3);
    act(b, { type: 'start' });
    act(b, { type: 'pause' });
    expect(b.command({ type: 'rotate', cell, facing: 3 })).toBeTruthy();
  });

  it('requires a predicted Mortar crossing and commits the shell before a rotation or Prism move', () => {
    const b = new Battle(coincident());
    const cell = at(1, 0);
    act(b, { type: 'build', cell, kind: 'mortar', facing: 2 });
    act(b, { type: 'start' });
    expect(advance(b, 1).projectiles).toHaveLength(0);
    act(b, { type: 'rotate', cell, facing: 1 });
    const shot = advance(b, 1).projectiles[0];
    expect(shot).toMatchObject({ x: 1.5, y: 3.5, radius: 1.25 });
    act(b, { type: 'rotate', cell, facing: 3 });
    act(b, { type: 'relic', cell: 0, relic: 'range' });
    expect(b.snapshot().guns[0]).toMatchObject({ facing: 3, angle: 1.5 * Math.PI, radius: 1.5625, range: 3 });
    const before = advance(b, shot.duration - 1);
    expect(before.projectiles).toEqual([shot]);
    expect(before.shots).toEqual([]);
    const after = advance(b, 1);
    expect(after.shots.map(s => s.target)).toEqual([1, 2, 4, 6]);
  });

  it('fires in anticipation but can miss when a later Frost pulse delays the crossing', () => {
    const b = new Battle(coincident());
    act(b, { type: 'build', cell: at(0, 2), kind: 'mortar' });
    act(b, { type: 'start' });
    expect(advance(b, 10).projectiles).toHaveLength(0);
    const shot = advance(b, 1).projectiles[0];
    expect(shot).toMatchObject({ x: 3.5, y: 2.5 });
    act(b, { type: 'build', cell: at(2, 3), kind: 'frost' });
    const delayed = advance(b, shot.duration);
    expect(delayed.enemies[0].x).toBeLessThan(shot.x - shot.radius);
    expect(delayed.shots).toHaveLength(0);
    expect(delayed.kills).toBe(0);
  });

  it('tracks one Missile target beyond acquisition, freezes while paused and splashes only at impact', () => {
    const b = new Battle(coincident());
    act(b, { type: 'build', cell: at(2, 0), kind: 'missile' });
    expect(b.command({ type: 'specialise', cell: at(2, 0), branch: 'warhead' })).toBeTruthy();
    act(b, { type: 'start' });
    const shot = advance(b, 1).projectiles[0];
    expect(shot).toMatchObject({ target: 2, x: 0.61 }); // Scout 1 is inside the blind spot.
    act(b, { type: 'pause' });
    expect(advance(b, 30).projectiles).toEqual([shot]);
    act(b, { type: 'resume' });
    const before = advance(b, shot.duration - 1);
    expect(before.shots).toEqual([]);
    expect(before.projectiles[0].x).toBe(before.enemies[1].x);
    const impact = advance(b, 1);
    expect(impact.shots.find(s => s.target === 2)?.hit).toBe('kill');
    expect(impact.kills).toBeGreaterThan(1);
    expect(advance(b, 6).projectiles).toHaveLength(0);
  });

  it('centres simultaneous and delayed Missile splash where the shared target died', () => {
    const b = new Battle(generateCellIsland(0), 'swarm');
    act(b, { type: 'build', kind: 'missile', cell: 271 });
    act(b, { type: 'relic', relic: 'power', cell: 295 });
    act(b, { type: 'relic', relic: 'haste', cell: 270 });
    act(b, { type: 'relic', relic: 'range', cell: 294 });
    act(b, { type: 'start' });
    for (const [steps, cell] of [[1000, 317], [640, 316], [1080, 318]]) {
      advance(b, steps);
      act(b, { type: 'build', kind: 'missile', cell });
    }
    const approach = advance(b, 8);
    expect(approach.projectiles.map(p => p.target)).toEqual([165, 165, 165, 165]);
    const impact = advance(b, 1);
    // The Scout now leads a Carrier by 1.07 cells. Resolving the first
    // kill must not pull the other explosions back by the Scout's 0.11.
    expect(impact.shots.filter(s => s.target === 165)).toMatchObject([{ hit: 'kill', x: 12.89 }]);
    expect(impact.projectiles.map(p => p.x)).toEqual([12.89, 12.89, 12.89, 12.89]);
    expect(impact.enemies.find(e => e.id === 138)).toMatchObject({ x: 11.82, hp: ENEMY.carrier.hp });
    // The last rack fired one tick later. The Carrier is now inside
    // the same radius and should take half of the Ember-boosted hit.
    const late = advance(b, 1);
    expect(late.projectiles).toEqual(impact.projectiles);
    expect(late.enemies.find(e => e.id === 138)).toMatchObject({ x: 11.9, hp: ENEMY.carrier.hp - 24 });
  });

  it('tracks a jet displacement even on launch and stops following a survivor on impact', () => {
    const b = new Battle(coincident(250), 'swarm');
    act(b, { type: 'start' });
    advance(b, 3 * WAVE_TICKS + 9);
    act(b, { type: 'build', kind: 'missile', cell: 7 });
    act(b, { type: 'build', kind: 'pump', cell: 1, facing: 1 });
    const launch = advance(b, 1);
    expect(launch.shots).toMatchObject([{ kind: 'pump', x: 1.4 }]);
    expect(launch.projectiles).toMatchObject([{ x: 0.9 }]);
    const impact = advance(b, launch.projectiles[0].duration);
    const { target, x, y } = impact.projectiles[0];
    expect(impact.enemies.find(e => e.id === target)).toMatchObject({ kind: 'drummer', x, y });
    const after = advance(b, 1);
    expect(after.projectiles).toEqual(impact.projectiles);
    expect(after.enemies.find(e => e.id === target)?.y).toBeGreaterThan(y);
  });

  it('credits a sold Warhead once and releases three live Scouts after the impact volley', () => {
    const b = secondWave();
    const cell = at(6, 3);
    act(b, { type: 'build', cell, kind: 'missile' });
    act(b, { type: 'relic', cell: at(6, 4), relic: 'power' });
    act(b, { type: 'specialise', cell, branch: 'warhead' });
    const launch = advance(b, 1);
    expect(launch.enemies[0].kind).toBe('carrier');
    act(b, { type: 'sell', cell });
    act(b, { type: 'build', cell });
    const before = b.snapshot();
    const impact = advance(b, launch.projectiles[0].duration);
    expect(impact.scrap - before.scrap).toBe(ENEMY.carrier.bounty);
    expect(impact.kills - before.kills).toBe(1);
    expect(impact.guns[0].kills).toBe(0);
    expect(impact.enemies.map(e => [e.kind, e.hp])).toEqual(Array(3).fill(['scout', ENEMY.scout.hp]));
    expect(impact.remaining).toBe(before.remaining + 2);
    expect(advance(b, 1).enemies).toHaveLength(3);
  });

  it('prefers a tougher target behind a Scout only with Warhead', () => {
    for (const branch of ['cluster', 'warhead'] as const) {
      const b = secondWave();
      advance(b, 215);
      const cell = at(8, 3);
      act(b, { type: 'build', cell, kind: 'missile' });
      act(b, { type: 'specialise', cell, branch });
      const frame = advance(b, 1);
      const shot = frame.projectiles[0];
      expect(shot.radius).toBe(branch === 'warhead' ? 0 : 1.75);
      expect(frame.enemies.find(e => e.id === shot.target)?.kind).toBe(branch === 'warhead' ? 'carrier' : 'scout');
    }
  });

  it('labels Mortar branch radii before Prism and scales each one from that radius', () => {
    const links = { range: -1, haste: -1, power: -1 };
    const base = towerStats('mortar', 0, width, links);
    for (const { id, description } of TOWERS.mortar.branches) {
      const plain = towerStats('mortar', 0, width, links, id);
      const linked = towerStats('mortar', 0, width, { ...links, range: 1 }, id);
      expect(description).toContain(base.radius + ' to ' + plain.radius + ' before Prism');
      expect(linked.radius).toBe(plain.radius! * 1.25);
    }
  });

  it('resolves the chosen Mortar area against the original fixed centre', () => {
    for (const branch of ['wide', 'siege'] as const) {
      const b = new Battle(coincident());
      const cell = at(1, 0);
      act(b, { type: 'build', kind: 'mortar', cell, facing: 1 });
      act(b, { type: 'specialise', cell, branch });
      act(b, { type: 'start' });
      expect(advance(b, 15).kills).toBe(branch === 'wide' ? 4 : 3);
    }
  });

  it('arcs once per victim, trading brief Relay slows for a stronger Surge opener', () => {
    function chain(branch?: Branch) {
      const b = new Battle(coincident());
      act(b, { type: 'start' });
      advance(b, 70);
      const cell = at(9, 3);
      act(b, { type: 'build', cell, kind: 'tesla' });
      if (branch) act(b, { type: 'specialise', cell, branch });
      return b;
    }
    const base = advance(chain(), 1);
    expect(base.shots.map(s => [s.target, s.from])).toEqual([[1, undefined], [2, 1], [3, 2]]);
    expect(base.enemies[2].hp).toBeCloseTo(16 - TOWERS.tesla.damage * 0.7 ** 2);
    const relay = chain('relay');
    expect(advance(relay, 1).enemies.filter(e => e.chilled)).toHaveLength(5);
    expect(advance(relay, 6).enemies.filter(e => e.chilled)).toHaveLength(0);
    const surge = advance(chain('surge'), 1);
    expect(surge.shots).toHaveLength(2);
    expect(surge.kills).toBe(1);
    expect(surge.enemies[0].hp).toBe(16 - TOWERS.tesla.damage);
  });

  it('keeps the Overclock cadence when fractional cooldowns add up to a whole tick', () => {
    const b = new Battle(coincident());
    act(b, { type: 'start' });
    advance(b, 99);
    act(b, { type: 'build', kind: 'tesla', cell: at(2, 1) });
    act(b, { type: 'relic', relic: 'haste', cell: at(1, 0) });
    const volleys: number[] = [];
    for (let t = 100; t <= 165; t++) {
      const frame = advance(b, 1);
      if (frame.shots.some(s => s.tick === t)) volleys.push(t);
    }
    // Five 12.8-tick intervals take exactly 64 ticks.
    expect(volleys).toEqual([100, 113, 126, 139, 152, 164]);
  });

  it('starts a fresh cooldown when a Tesla waited a whole tick for a target', () => {
    const b = new Battle(generateCellIsland(9));
    act(b, { type: 'start' });
    advance(b, 140);
    act(b, { type: 'build', kind: 'tesla', cell: 383 });
    act(b, { type: 'relic', relic: 'haste', cell: 384 });
    advance(b, 128);
    const volleys: number[] = [];
    for (let t = 269; t <= 283; t++)
      if (advance(b, 1).shots.some(s => s.tick === t)) volleys.push(t);
    expect(volleys).toEqual([270, 283]);
  });

  it('uses arrival order for equally distant Tesla hops on the western approach', () => {
    const b = new Battle(generateCellIsland(0));
    act(b, { type: 'start' });
    advance(b, 17);
    act(b, { type: 'build', kind: 'tesla', cell: 162 });
    // Scouts 2 and 6 are each 0.66 cells from Scout 4. Scout 2 starts
    // outside acquisition range, but the first hop can still reach it.
    const frame = advance(b, 1);
    expect(frame.shots.map(s => s.target)).toEqual([4, 2, 6]);
  });

  it('includes a Pierce neighbour exactly one cell behind the lead after the merge', () => {
    const b = new Battle(generateCellIsland(25));
    act(b, { type: 'start' });
    advance(b, 184);
    act(b, { type: 'build', cell: 406 });
    act(b, { type: 'specialise', branch: 'pierce', cell: 406 });
    const frame = advance(b, 1);
    expect(frame.shots.map(s => s.target)).toEqual([1, 3, 2]);
  });

  it('doubles Tesla damage against shields', () => {
    const b = new Battle(coincident());
    act(b, { type: 'start' });
    advance(b, 80);
    act(b, { type: 'build', kind: 'tesla', cell: 0 });
    const volley = advance(b, 1);
    expect(volley.enemies.find(e => e.id === volley.shots[0].target)?.shield)
      .toBe(ENEMY.guard.shield - 2 * TOWERS.tesla.damage);
  });

  it('fires a fixed Laser strip through aligned bodies, preserving cooldown across rotations', () => {
    const cell = at(0, 2);
    const b = new Battle(coincident());
    act(b, { type: 'build', kind: 'laser', cell, facing: 2 });
    act(b, { type: 'specialise', cell, branch: 'focus' });
    act(b, { type: 'start' });
    expect(advance(b, 40).shots).toEqual([]);
    act(b, { type: 'rotate', cell, facing: 0 });
    const volley = advance(b, 1);
    expect(volley.shots.map(s => s.target)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(volley.shots[0]).toMatchObject({ endX: 6.5, endY: 2.5, hit: 'kill' });
    expect(volley.kills).toBe(1);
    act(b, { type: 'rotate', cell, facing: 3 });
    act(b, { type: 'rotate', cell, facing: 0 });
    expect(advance(b, 19).shots).toEqual([]);
    expect(advance(b, 1).shots).toHaveLength(5);
  });

  it('keeps exact beam and blast edges when translating the same formation', () => {
    for (let cell = 0; cell < width; cell++) {
      const origin = cell + 0.5;
      const offset = (distance: number) => (origin + distance) - origin;
      for (const [delta, included] of [[0, true], [0.002, false]] as const) {
        expect(inFootprint('laser', 2, offset(0.3 + delta), 6, 0)).toBe(included);
        expect(inFootprint('mortar', 3, offset(0.8 + delta), 3, 0, 0, 0.8)).toBe(included);
      }
    }
  });

  it('matches the road preview at the edges of the Sweep strip', () => {
    const cell = at(9, 3);
    const b = new Battle(coincident());
    act(b, { type: 'build', kind: 'laser', cell, facing: 2 });
    act(b, { type: 'start' });
    expect(advance(b, 70).shots).toHaveLength(0);
    act(b, { type: 'specialise', cell, branch: 'sweep' });
    expect(advance(b, 1).shots).toHaveLength(6);
    for (const facing of [0, 1, 2, 3] as const) {
      const x = [1, 0, -1, 0][facing], y = [0, 1, 0, -1][facing];
      expect(inFootprint('laser', 6 * x + y, 6 * y - x, 6, 0, facing, 1)).toBe(true);
      expect(inFootprint('laser', -x, -y, 6, 0, facing, 1)).toBe(false);
      expect(inFootprint('laser', 7 * x, 7 * y, 6, 0, facing, 1)).toBe(false);
    }
  });
});

describe('Cannon and Pressure Pump', () => {
  it('applies armour once to a charged shot and keeps ordinary rounds through Overclock changes', () => {
    // A long road keeps the Core intact until the first Heavy enters.
    const b = new Battle(coincident(250), 'convoy');
    act(b, { type: 'start' });
    advance(b, 3 * WAVE_TICKS);
    act(b, { type: 'build', cell: 0, kind: 'cannon' });
    expect(b.snapshot().guns[0].charged).toBe(true);
    const opening = advance(b, 1);
    const heavy = (frame: typeof opening) => frame.enemies.find(e => e.kind === 'heavy')!;
    expect(opening.shots).toHaveLength(1);
    expect(opening.shots[0]).toMatchObject({ target: heavy(opening).id, charged: true });
    expect(heavy(opening).hp).toBe(320 - (60 - 4));
    act(b, { type: 'relic', cell: 1, relic: 'haste' });
    expect(advance(b, 19).shots).toEqual([]);
    const next = advance(b, 1);
    expect(next.shots[0].charged).toBe(false);
    expect(heavy(next).hp).toBe(264 - (30 - 4));
    act(b, { type: 'relic', cell: -1, relic: 'haste' });
    act(b, { type: 'relic', cell: 1, relic: 'power' });
    const faster = advance(b, 16);
    expect(faster.shots[0].charged).toBe(false);
    expect(heavy(faster).hp).toBe(238 - (45 - 4));
  });

  it('replays both towers, a turn, a failed purchase and moving links from accepted commands alone', () => {
    const island = coincident();
    const b = new Battle(island);
    const cell = at(4, 4);
    act(b, { type: 'build', cell: 0, kind: 'cannon' });
    expect(b.command({ type: 'build', cell, kind: 'pump' })).toBe('Not enough Scrap');
    act(b, { type: 'start' });
    advance(b, 41);
    act(b, { type: 'build', cell, kind: 'pump' });
    act(b, { type: 'rotate', cell, facing: 3 });
    act(b, { type: 'relic', relic: 'power', cell: at(5, 4) });
    const first = advance(b, 1);
    expect(first.shots.map(s => s.kind)).toEqual(['cannon', 'pump']);
    expect(first.enemies.find(e => e.id === first.shots[1].target)?.hp).toBe(1);
    act(b, { type: 'relic', relic: 'power', cell: 1 });
    const last = advance(b, 100);
    const retry = new Battle(island);
    let cursor = 0;
    for (let tick = 0; tick < last.tick; tick++) {
      while (b.inputs[cursor]?.tick === tick) act(retry, b.inputs[cursor++].action);
      retry.step();
      if (tick + 1 === first.tick) expect(retry.snapshot()).toEqual(first);
    }
    expect(retry.snapshot()).toEqual(last);
  });

  it('recharges exactly 30 running ticks after the last shot and spends that charge once', () => {
    const b = new Battle(coincident());
    act(b, { type: 'build', cell: 0, kind: 'cannon' });
    act(b, { type: 'start' });
    expect(advance(b, 1).shots).toMatchObject([{ target: 1, charged: true }]);
    expect(advance(b, 40).shots).toMatchObject([{ charged: false, tick: 41 }]);
    expect(advance(b, 29).guns[0].charged).toBe(false);
    act(b, { type: 'pause' });
    expect(advance(b, 30).guns[0].charged).toBe(false);
    act(b, { type: 'resume' });
    expect(advance(b, 1).guns[0].charged).toBe(true);
    act(b, { type: 'relic', cell: 1, relic: 'power' });
    const guard = advance(b, 9);
    expect(guard.shots).toMatchObject([{ tick: 80, target: 7, charged: true, hit: 'kill' }]);
    expect(guard.guns[0]).toMatchObject({ charged: false, damage: 45, kills: 4 });
    expect(guard.scrap).toBe(START_SCRAP - 105 + 3 * ENEMY.scout.bounty + ENEMY.guard.bounty);
  });

  it('includes both sloping sides and the flat front of the jet in every direction', () => {
    for (const facing of [0, 1, 2, 3] as const) {
      const x = [1, 0, -1, 0][facing], y = [0, 1, 0, -1][facing];
      const inside = (along: number, across: number) =>
        inFootprint('pump', along * x + across * y, along * y - across * x, 3, 0, facing);
      expect(inside(0, 0)).toBe(true);
      expect(inside(-0.002, 0)).toBe(false);
      expect(inside(3.002, 0)).toBe(false);
      for (const sign of [1, -1]) {
        expect(inside(3, sign * 1.8)).toBe(true);
        expect(inside(2, sign * 1.2)).toBe(true);
        expect(inside(2, sign * 1.202)).toBe(false);
      }
    }
  });

  it('fires one fixed jet through the pack and keeps its original bearing, range and contact points', () => {
    const b = new Battle(coincident());
    const cell = at(4, 4);
    act(b, { type: 'build', kind: 'pump', cell, facing: 1 });
    act(b, { type: 'relic', relic: 'range', cell: at(5, 4) });
    act(b, { type: 'start' });
    expect(advance(b, 50).shots).toEqual([]);
    act(b, { type: 'rotate', cell, facing: 3 });
    const volley = advance(b, 1);
    expect(volley.shots.map(s => s.target)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(volley.shots[0]).toMatchObject({ endX: 4.5, endY: 0.75, radius: 3.75 });
    expect(volley.shots.slice(1).some(s => s.endX !== undefined || s.radius !== undefined)).toBe(false);
    for (const [i, shot] of volley.shots.entries()) {
      expect(volley.enemies[i]).toMatchObject({ hp: 6, y: shot.y });
      expect(volley.enemies[i].x).toBeCloseTo(shot.x - 0.5);
    }
    act(b, { type: 'rotate', cell, facing: 0 });
    act(b, { type: 'relic', relic: 'range', cell: -1 });
    expect(b.snapshot().shots).toEqual(volley.shots);
    act(b, { type: 'rotate', cell, facing: 3 });
    expect(advance(b, 19).shots).toEqual([]);
    const next = advance(b, 1);
    expect(next.shots.map(s => s.target)).toEqual([5, 6]);
    expect(next.guns[0].kills).toBe(2);
    act(b, { type: 'sell', cell });
    expect(b.snapshot().shots).toEqual(next.shots);
  });

  it('clamps the push at the entry while keeping the actual contact point', () => {
    const b = new Battle(coincident());
    act(b, { type: 'build', cell: 0, kind: 'pump', facing: 1 });
    act(b, { type: 'start' });
    const start = advance(b, 1);
    expect(start.shots[0].x).toBe(0.61);
    expect(start.enemies[0]).toMatchObject({ x: 0.5, hp: 6 });
  });

  it('rechecks Hinge plates before a second jet in the same tick', () => {
    const b = new Battle(coincident(80), 'convoy');
    act(b, { type: 'start' });
    advance(b, WAVE_TICKS + 11);
    act(b, { type: 'build', cell: 1, kind: 'pump', facing: 1 });
    act(b, { type: 'build', cell: 2 * 80, kind: 'pump', facing: 3 });
    const hinge = advance(b, 1);
    expect(hinge.shots).toHaveLength(2);
    // At progress 0.84 the Hinge is open. At 0.34 the second jet meets armour.
    expect(hinge.enemies.find(e => e.kind === 'hinge')).toMatchObject({ open: false, hp: 72 - 10 - 4 });
  });

  it('damages Heavies and Carriers without moving either', () => {
    const b = new Battle(coincident(250), 'convoy');
    act(b, { type: 'start' });
    advance(b, 3 * WAVE_TICKS);
    act(b, { type: 'build', cell: 0, kind: 'pump', facing: 1 });
    expect(advance(b, 1).enemies.find(e => e.kind === 'heavy')).toMatchObject({ hp: 314, x: 0.56 });
    const swarm = secondWave();
    act(swarm, { type: 'build', cell: 0, kind: 'pump', facing: 1 });
    expect(advance(swarm, 1).enemies[0]).toMatchObject({ kind: 'carrier', hp: 70, x: 0.58 });
  });

  it('shares push immunity across Pumps for exactly one second without blocking shield hits', () => {
    const b = new Battle(coincident());
    act(b, { type: 'start' });
    advance(b, 117);
    act(b, { type: 'build', cell: at(2, 0), kind: 'pump', facing: 1 });
    act(b, { type: 'build', cell: at(2, 4), kind: 'pump', facing: 3 });
    act(b, { type: 'relic', cell: at(1, 0), relic: 'haste' });
    const guard = (ticks: number) => advance(b, ticks).enemies.find(e => e.id === 7)!;
    expect(guard(1)).toMatchObject({ x: 2.04, shield: 28 });
    expect(guard(16)).toMatchObject({ x: 3.32, shield: 18 });
    expect(guard(4)).toMatchObject({ x: 3.14, shield: 8 });
  });
});
