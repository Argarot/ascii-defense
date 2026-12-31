import { describe, expect, it, vi } from 'vitest';
import { Battle, generateCellIsland, inFootprint, TOWERS, towerStats, type TowerKind } from '@ascii-defense/engine';
import type { EnemyKind, Gun, Island, Projectile, Shot, Walker } from '@ascii-defense/engine';
import { drawForecast, incomingTypes } from './forecast';
import { bearing, coverage, previewGun } from './aim';
import { atlas, mix, Sheet, strokes } from './glyphs';
import { Landscape } from './landscape';
import { portraitSheet, poses, stance } from './traffic';
import { Traffic } from './study/Traffic';
import { World } from './projection';
import { gunner } from './machines';
import { discharge, flight } from './study/ordnance';
import { turret } from './study/turrets';

const island: Island = {
  seed: 44,
  width: 5,
  height: 3,
  core: 9,
  entries: [5, 2],
  routes: [
    [5, 6, 7, 8, 9],
    [2, 7, 8, 9],
  ],
  cells: [
    'forest',
    'mountain',
    'road',
    'ready',
    'water',
    'road',
    'road',
    'road',
    'road',
    'core',
    'water',
    'rough',
    'ready',
    'ready',
    'ready',
  ],
  ports: [0, 0, 4, 0, 0, 2, 10, 11, 10, 8, 0, 0, 0, 0, 0],
};
const guard: Walker = {
  id: 1,
  kind: 'guard',
  x: 1.5,
  y: 1.5,
  dx: 1,
  dy: 0,
  hp: 10,
  maxHp: 10,
  shield: 12,
  maxShield: 24,
};

describe('Crossing glyph sheet', () => {
  it('has ink for every non-ASCII codepoint in the battlefield sources', () => {
    const sources = import.meta.glob<string>(['./**/*.ts', '!./**/*.test.ts'], {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    expect(Object.keys(sources)).toContain('./glyphs.ts');
    expect(Object.keys(sources)).toContain('./traffic.ts');
    const missing = new Set<string>();
    for (const [file, source] of Object.entries(sources)) {
      const decoded = source.replace(/\\u(?:\{([0-9a-f]+)\}|([0-9a-f]{4}))/gi, (_, a, b) =>
        String.fromCodePoint(parseInt(a ?? b, 16)),
      );
      for (const ch of decoded) {
        const cp = ch.codePointAt(0)!;
        if (cp >= 128 && !atlas[cp]) missing.add(file + ' U+' + cp.toString(16));
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('resolves native masks, fails loudly on missing art and updates colour even when a pose stays put', () => {
    expect(Array.from(strokes, (c) => atlas[c.charCodeAt(0)])).toEqual([0xf0000, 0xf000, 0xf00, 0xf0, 0xf]);
    const sheet = new Sheet(1, 1);
    expect(() => sheet.put(0, 0, '?', 0)).toThrow('Missing battlefield glyph');
    sheet.put(0, 0, '/', 0xff9900, 0x123456);
    const px = new Uint32Array(20);
    sheet.raster(px);
    const bytes = new Uint8Array(px.buffer);
    expect([...bytes.slice(0, 4)]).toEqual([18, 52, 86, 255]);
    expect([...bytes.slice(12, 16)]).toEqual([255, 153, 0, 255]);
    expect(sheet.raster(px)).toBe(false);
    sheet.put(0, 0, '/', 0x123456);
    expect(sheet.raster(px)).toBe(true);
    expect([...bytes.slice(12, 16)]).toEqual([18, 52, 86, 255]);
  });

  it('limits terrain uploads to the changed native pixels, including erasure and a fresh backing', () => {
    const sheet = new Sheet(5, 4);
    const pixels = new Uint32Array(20 * 20);
    const box = { x: 0, y: 0, width: 0, height: 0 };
    const full = { x: 0, y: 0, width: 20, height: 20 };
    expect(sheet.raster(pixels, box)).toBe(true);
    expect(box).toEqual(full);
    sheet.put(3, 1, '/', 0xff9900);
    sheet.put(1, 2, '|', 0xff9900);
    expect(sheet.raster(pixels, box)).toBe(true);
    expect(box).toEqual({ x: 4, y: 5, width: 12, height: 10 });
    expect(sheet.raster(pixels, box)).toBe(false);
    sheet.put(3, 1, ' ', 0);
    expect(sheet.raster(pixels, box)).toBe(true);
    expect(box).toEqual({ x: 12, y: 5, width: 4, height: 5 });
    sheet.invalidate();
    expect(sheet.raster(pixels, box)).toBe(true);
    expect(box).toEqual(full);
  });

  it('tracks top faces, excluding cliff faces and moving parts', () => {
    const { world, sites } = new Landscape(island);
    function pick(x: number, y: number, z: number) {
      const [u, v] = world.screen([x, y, z]);
      return world.ground[Math.floor(v) * world.cols + Math.floor(u)];
    }
    for (const p of sites) expect(pick(p.x, p.y, p.z)).toBe(p.id);
    expect(pick(2.5, 3, -0.45)).toBe(-1);
    const before = world.ground.slice();
    const g = {
      kind: 'gun' as const,
      minRange: 0,
      cell: 12,
      angle: -Math.PI / 2,
      range: 4,
      damage: 8,
      rate: 2,
      kills: 0,
      refund: 30,
      relics: [],
    };
    for (const branch of [null, 'shatter', 'pierce'] as const) {
      world.begin();
      gunner(world, sites[12], { ...g, branch }, 1, true);
      expect(world.ground).toEqual(before);
    }
  });
});

describe('Crossing crowds', () => {
  it('keeps a fixed side through a bridge, centres at a merge and preserves simulation coordinates', () => {
    const bridge = { ...island, cells: island.cells.slice(), ports: island.ports.slice() };
    bridge.cells[6] = 'bridge';
    bridge.ports[6] = 15;
    const next = { ...guard, id: 2 };
    expect(stance(island, guard, false)).toEqual([1.5, 1.5, 0.048]);
    expect(stance(bridge, guard)).toEqual(stance(island, guard));
    expect(stance(island, guard)[1]).toBeLessThan(1.5);
    expect(stance(island, next)[1]).toBeGreaterThan(1.5);
    expect(stance(island, { ...guard, x: 2.5 })[1]).toBe(1.5);
    expect(guard.y).toBe(1.5);
  });

  it('gives simultaneous arrivals distinct centres, even on a junction', () => {
    const world = new World(5, 3);
    const bodies = Array.from({ length: 3 }, (_, k) => ({ ...guard, id: k + 1, x: 2.5 }));
    const list = poses(world, island, bodies);
    expect(new Set(Array.from(list.values(), (p) => p.i + p.j * world.cols)).size).toBe(bodies.length);
    const traffic = new Traffic();
    traffic.draw(world, island, bodies, [], new Map(), 100, 4, false);
    for (const { i, j } of list.values())
      expect(world.words[(i + j * world.cols) * 3]).toBe('O'.charCodeAt(0));
  });

  it.each([1, 2])('varies a slow walker between ticks at %ix, isolated from scenery', (speed) => {
    const world = new World(5, 3),
      traffic = new Traffic();
    world.cache();
    const frames = new Set<string>();
    for (let f = 0; f < 60; f++) {
      world.begin();
      const body = { ...guard, x: 1 + (f / 60) * 0.75 * speed };
      traffic.draw(
        world,
        island,
        [body],
        [],
        new Map(),
        ((1000 * f) / 60) * speed,
        Math.floor((f / 3) * speed),
        false,
      );
      const { i, j } = poses(world, island, [body]).get(body.id)!;
      const crop = [];
      for (let row = j - 2; row <= j + 2; row++) {
        const k = 3 * (row * world.cols + i - 4);
        crop.push(...world.words.subarray(k, k + 27));
      }
      frames.add(crop.join(','));
    }
    expect(frames.size).toBeGreaterThanOrEqual(30);
  });
});

describe('Weapon silhouettes', () => {
  it('gives each family and each permanent fork its own resting art without stealing ground cells', () => {
    const { world, sites } = new Landscape(island);
    const before = world.ground.slice();
    const shapes = new Set<string>();
    const branches = [
      ['gun', 'pierce', 'shatter'],
      ['frost', 'deep', 'shards'],
      ['mortar', 'siege', 'wide'],
      ['tesla', 'relay', 'surge'],
      ['missile', 'warhead', 'cluster'],
      ['laser', 'focus', 'sweep'],
    ] as const;
    const site = sites[12];
    const [x, y] = world.screen([site.x, site.y, site.z]);
    for (const [kind, first, second] of branches) {
      for (const branch of [null, first, second]) {
        const gun: Gun = {
          cell: site.id,
          kind,
          branch,
          angle: 0,
          range: 4,
          minRange: 0,
          damage: 8,
          rate: 2,
          kills: 0,
          refund: 42,
          relics: [],
        };
        for (const angle of [-1.4, 3, 0]) {
          world.begin();
          const tip = turret(world, site, { ...gun, angle }, angle ? 1 : 100, 0);
          expect(tip.every(Number.isFinite)).toBe(true);
        }
        const crop = [];
        for (let j = Math.floor(y) - 13; j <= Math.floor(y) + 3; j++) {
          for (let i = Math.floor(x) - 12; i <= Math.floor(x) + 12; i++)
            crop.push(world.words[(j * world.cols + i) * 3]);
        }
        const key = crop.join(',');
        expect(shapes.has(key), kind + ' ' + branch).toBe(false);
        shapes.add(key);
      }
    }
    expect(world.ground).toEqual(before);
  });
});

describe('Weapon feedback', () => {
  const shot: Shot = { kind: 'laser', id: 12, cell: 12, tick: 0, x: 1.5, y: 1.5, target: 1, hit: 'hit' };

  it('draws one complete beam or pulse even with secondary hits', () => {
    const w = new World(5, 3);
    const emit = (s: Shot) => discharge(w, s, [2.5, 2.5, 0.7], [1.5, 1.5, 0.08], 1, false);
    emit(shot);
    emit({ ...shot, kind: 'frost' });
    expect(w.words.some(Boolean)).toBe(false);
    emit({ ...shot, endX: 0, endY: 0 });
    const [u, v] = w.screen([0, 0, 0.1]);
    expect(w.words[(Math.floor(v) * w.cols + Math.floor(u)) * 3]).toBe('+'.charCodeAt(0));
    w.words.fill(0);
    emit({ ...shot, kind: 'frost', radius: 3 });
    expect(w.words.filter((k) => k === '*'.charCodeAt(0)).length).toBe(8);
  });

  it('chains Tesla through a defeated walker and keeps chilled walkers legible', () => {
    const w = new World(5, 3);
    const shots: Shot[] = [
      { ...shot, kind: 'tesla', hit: 'kill', x: 0.5 },
      { ...shot, id: 13, kind: 'tesla', from: 1, target: 2, x: 3.5 },
    ];
    const body = { ...guard, id: 2, x: 3.5, chilled: true };
    // A chain segment can be seen between the victims even if the tower has been sold.
    new Traffic().draw(w, island, [body], shots, new Map(), 0, 1, false);
    const { i, j } = poses(w, island, [body]).get(2)!;
    expect(w.words[(i + j * w.cols) * 3]).toBe('O'.charCodeAt(0));
    expect(w.words[(i + (j + 1) * w.cols) * 3]).toBe('*'.charCodeAt(0));
    const [x] = w.screen([2, 1.5, 0.048]);
    expect(
      Array.from({ length: w.rows }, (_, row) => w.words[(Math.floor(x) + row * w.cols) * 3]).some(Boolean),
    ).toBe(true);
  });

  it('keeps a fading beam on its original axis through rotation', () => {
    const w = new World(5, 3);
    const traffic = new Traffic();
    const beam = { ...shot, endX: 2.5, endY: 0 };
    traffic.draw(w, island, [], [beam], new Map([[12, [2.5, 2, 0.4]]]), 0, 1, false);
    const before = w.words.slice();
    w.words.fill(0);
    traffic.draw(w, island, [], [beam], new Map([[12, [3, 2.5, 0.4]]]), 0, 1, false);
    expect(w.words).toEqual(before);
  });

  it('keeps the launch position of an airborne shell after a sale', () => {
    const w = new World(5, 3);
    const traffic = new Traffic();
    const shell: Projectile = {
      kind: 'mortar',
      cell: 12,
      x: 4.5,
      y: 1.5,
      id: 1,
      tick: 6,
      duration: 10,
      target: 1,
      radius: 1,
    };
    traffic.draw(w, island, [], [], new Map([[12, [2.85, 2.5, 0.92]]]), 0, 8, false, [shell]);
    const before = w.words.slice();
    w.words.fill(0);
    traffic.draw(w, island, [], [], new Map(), 0, 8, false, [shell]);
    expect(w.words).toEqual(before);
  });

  it.each(['missile', 'mortar'] as const)(
    'shows %s flight between ticks and impact on an empty road',
    (kind) => {
      const w = new World(5, 3);
      const shell: Projectile = {
        kind,
        cell: 12,
        x: 4.5,
        y: 1.5,
        id: 1,
        tick: 6,
        duration: 10,
        target: 1,
        radius: 1,
      };
      const render = (tick: number, still = false) => {
        w.words.fill(0);
        flight(w, shell, [0.5, 1.5, 0.7], tick, still);
        return w.words.slice();
      };
      expect(render(7, true)).toEqual(render(13, true));
      expect(render(9)).not.toEqual(render(9.5));
      const burst = render(18);
      const [u, v] = w.screen([shell.x, shell.y, 0.08]);
      expect(burst[(Math.floor(v) * w.cols + Math.floor(u)) * 3]).toBe('*'.charCodeAt(0));
      expect(burst.filter(Boolean).length).toBeGreaterThan(20);
    },
  );
});

describe('Population cues', () => {
  const kinds: EnemyKind[] = ['scout', 'guard', 'heavy', 'carrier', 'hinge', 'courser', 'drummer'];
  it('draws seven distinct 36 by 30 portraits even without colour', () => {
    const portraits = kinds.map((kind) => {
      const sheet = portraitSheet(kind);
      expect([sheet.cols, sheet.rows]).toEqual([9, 6]);
      return sheet.words.filter((_, i) => i % 3 === 0).join(',');
    });
    expect(new Set(portraits).size).toBe(7);
  });

  it('adds a distinct full hull to each high density forecast portrait', () => {
    const designs = kinds.map(kind => {
      const hull = portraitSheet(kind, 2);
      expect([hull.cols, hull.rows]).toEqual([18, 12]);
      const ink = (w: typeof hull) => w.words.filter((code, i) => i % 3 === 0 && code !== 0);
      expect(ink(hull).length).toBeGreaterThan(ink(portraitSheet(kind)).length);
      return ink(hull).join(',');
    });
    expect(new Set(designs).size).toBe(kinds.length);
  });

  it('preserves seven different enemy marks at one crossing during a blast', () => {
    const w = new World(5, 3);
    const bodies = kinds.map((kind, index) => ({ ...guard, id: index + 1, kind, x: 2.5 }));
    const blast: Projectile = {
      kind: 'mortar',
      cell: 12,
      x: 2.5,
      y: 1.5,
      id: 1,
      tick: 0,
      duration: 10,
      target: 1,
      radius: 1,
    };
    new Traffic().draw(w, island, bodies, [], new Map(), 10, 11, false, [blast]);
    const marks = new Set(
      [...poses(w, island, bodies).values()].map(({ i, j }) => w.words[(i + j * w.cols) * 3]),
    );
    expect(marks.size).toBe(7);
  });

  it('changes glyphs for an exposed Hinge, sprint, rally and pulse warning', () => {
    const w = new World(5, 3);
    const pose = (kind: EnemyKind, state: Partial<Walker> = {}) => {
      const body = { ...guard, kind, shield: 0, ...state };
      w.words.fill(0);
      new Traffic().draw(w, island, [body], [], new Map(), 0, 0, true);
      return w.words.filter((_, i) => i % 3 === 0).join(',');
    };
    expect(pose('hinge')).not.toEqual(pose('hinge', { open: true }));
    expect(pose('courser')).not.toEqual(pose('courser', { sprinting: true }));
    expect(pose('scout')).not.toEqual(pose('scout', { boosted: true }));
    expect(
      new Set([pose('drummer'), pose('drummer', { windup: 0.9 }), pose('drummer', { pulse: true })]).size,
    ).toBe(3);
  });
});

describe('Directional construction and inspection', () => {
  it('rotates the beam strip and bearing without changing ground picking', () => {
    const land = new Landscape(island);
    const { world: w, sites } = land;
    const owner = w.ground.slice();
    const p = sites[12];
    const [u, v] = w.screen([p.x, p.y, p.z]);
    const badges = new Set<string>();
    const k = land.cells[7][0] * 3 + 2;
    const bg = w.words[k];
    for (const facing of [0, 1, 2, 3] as const) {
      w.begin();
      coverage(land, p, 'laser', 6, 0, facing, 0.3);
      expect(w.words[k]).toBe(facing === 3 ? mix(bg, 0x7effdb, 0.55) : mix(bg, 0x081927, 0.26));
      bearing(w, p, facing);
      const glyph = [];
      for (let j = 0; j < 3; j++)
        for (let i = -1; i <= 1; i++)
          glyph.push(w.words[(Math.floor(u) + i + w.cols * (Math.floor(v) + j)) * 3]);
      badges.add(glyph.join(','));
    }
    expect(badges.size).toBe(4);
    expect(w.ground).toEqual(owner);
  });

  it('draws the full Pump triangle on each bearing, including the Prism extension', () => {
    const land = new Landscape(island);
    const p = land.sites[12];
    const trace = vi.spyOn(land.world, 'trace');
    for (const rangeRelic of [-1, 13]) {
      const { range } = towerStats('pump', 12, island.width, { range: rangeRelic, power: -1, haste: -1 });
      for (const facing of [0, 1, 2, 3] as const) {
        land.world.begin();
        coverage(land, p, 'pump', range, 0, facing);
        const [vertices] = trace.mock.lastCall!;
        expect(vertices).toHaveLength(3);
        const [, left, right] = vertices;
        expect(Math.hypot(left[0] - right[0], left[1] - right[1])).toBeCloseTo(range * 1.2);
        for (const [x, y] of [left, right]) {
          const dx = x - p.x, dy = y - p.y;
          expect(inFootprint('pump', dx, dy, range, 0, facing)).toBe(true);
          expect(inFootprint('pump', dx, dy, range - 0.01, 0, facing)).toBe(false);
        }
      }
    }
  });

  it('centres a Mortar circle three cells away and changes width without shifting aim', () => {
    const land = new Landscape(island);
    const { world: w, sites } = land;
    const p = sites[12];
    const [u, v] = w.screen([p.x, p.y - 3, 0.078]);
    const k = land.cells[2][0] * 3 + 2;
    const bg = w.words[k];
    for (const radius of [0.8, 1.25]) {
      w.begin();
      coverage(land, p, 'mortar', 3, 0, 3, radius);
      expect(w.words[k]).toBe(radius > 1 ? mix(bg, 0x7effdb, 0.55) : mix(bg, 0x081927, 0.26));
      expect(w.words[(Math.floor(u) + w.cols * Math.floor(v)) * 3]).toBe(0x25c7);
    }
  });
});

describe('On-road forecast', () => {
  it('groups unique arrivals in order and handles a single lane or a missing wave', () => {
    const roster = incomingTypes('convoy', { wave: 1 });
    expect([...roster[0]]).toEqual(['hinge', 'guard']);
    expect([...roster[1]]).toEqual(['guard']);
    expect(incomingTypes('convoy', { wave: 1, lane: 0 })[1].size).toBe(0);
    expect(incomingTypes('swarm', { wave: 100 }).every((lane) => !lane.size)).toBe(true);
  });
  it('keeps separate approaches, highlights the common road once and never changes ground owners', () => {
    const land = new Landscape(island);
    const { world: w, cells } = land;
    const clip = { left: 0, top: 0, right: w.cols, bottom: w.rows };
    const ground = w.ground.slice();
    const road = (id: number) => w.words[cells[id][0] * 3 + 2];
    const exclusive = road(6),
      common = road(7);
    drawForecast(land, 'convoy', { wave: 0, lane: 1 }, clip, 0);
    expect(road(6)).toBe(exclusive);
    const lane = road(7);
    expect(lane).not.toBe(common);
    w.begin();
    drawForecast(land, 'convoy', { wave: 0 }, clip, 0);
    expect(road(6)).not.toBe(exclusive);
    expect(road(7)).not.toBe(lane);
    expect(road(7)).toBe(mix(common, 0xdfbb8a, 0.41));
    expect(w.ground).toEqual(ground);
    w.begin();
    drawForecast(land, 'convoy', { wave: 99 }, clip, 0);
    expect(road(7)).toBe(common);
  });
});

it('shows the purchased direction and initial charge on every preview', () => {
  const map = generateCellIsland(1);
  const cell = map.cells.indexOf('ready');
  for (const kind of Object.keys(TOWERS) as TowerKind[]) {
    const battle = new Battle(map);
    const ghost = previewGun(kind, cell, map.width, battle.snapshot().relics, 3);
    expect(battle.command({ type: 'build', kind, cell, facing: 3 })).toBeNull();
    expect(ghost).toEqual({ ...battle.snapshot().guns[0], refund: 0 });
  }
});
