import { towerStats } from '@ascii-defense/engine';
import { poses } from '../traffic';
import { GH } from '../glyphs';
import { core, entry } from '../machines';
import { depth, rise } from '../projection';
import { hills } from './highlands/land';
import { reveal } from './highlands/landforms';
import { lines } from './highlands/lines';
import { landmarkMask, relief, printRelief } from './characters/relief';
import { renderField, sparks } from './works/render';
import { liveFire } from './live-fire';

const profile = { coastalScale: 0.73, pit: (p) => p.salt < 0.2 };

// The Core and entry flags are drawn at terrain density. Record only
// the glyphs they actually cover, never changing who owns the ground.
// Each stands on a vertical plane through its foot. Moving up one row
// on that plane moves the glyph towards the camera as well.
function paintLandmarks(land, frame, ms) {
  const { world, map, sites, density } = land;
  const mask = landmarkMask();
  const perRow = depth(0, 0, GH / (rise * density));
  const paint = (p) => {
    const w = Object.create(world);
    const [, foot] = world.screen([p.x, p.y, 0]);
    const origin = depth(p.x, p.y);
    w.put = (x, y, ch, fg, bg) => {
      const z = origin + (foot - y - 0.5) * perRow;
      if (mask.cover(x, y, z)) world.put(x, y, ch, fg, bg);
    };
    return w;
  };
  const base = sites[map.core];
  core(paint(base), base, frame.hp / frame.maxHp, ms, density);
  map.entries.forEach((id, i) => entry(paint(sites[id]), sites[id], i, ms, density));
  return mask.patches;
}

// Previews can change connections, never the snapshot or firing history.
function preview(frame, width, ghost, move) {
  if (ghost) return { ...frame, guns: [...frame.guns, ghost] };
  if (!move) return frame;
  const relics = { ...frame.relics, [move.key]: move.cell };
  const guns = frame.guns.map((g) => ({
    ...g, ...towerStats(g.kind, g.cell, width, relics, g.branch),
  }));
  return { ...frame, relics, guns };
}

// A stride follows movement, so a slowed walker also slows its suspension.
function strides() {
  let last = new Map();
  return (bodies, still) => {
    const next = new Map();
    for (const b of bodies) {
      const prev = last.get(b.id);
      const distance = !prev || still ? 0 :
        prev.distance + Math.hypot(b.x - prev.x, b.y - prev.y);
      next.set(b.id, { ...b, distance });
    }
    last = next;
    return [...next.values()];
  };
}

export function createArc(base) {
  const terrain = (d) => hills(base, 'meadow', 'mixed', d, true, false, true, profile);
  const land = terrain(1);
  let fine;
  const fire = liveFire(base.map);
  const march = strides();
  let landmark;
  return {
    land,
    detail: () => (fine ??= terrain(2)),
    prepare(current, frame, grid, focus) {
      reveal(current, grid, focus, frame);
      if (grid) lines(current, frame, grid, focus);
    },
    landmarks(current, frame, ms) {
      landmark = paintLandmarks(current, frame, ms);
    },
    draw(view, frame, ms, still, detail, focus, ghost, move) {
      const reel = fire.sample(frame);
      const state = {
        frame: preview(frame, base.map.width, ghost, move),
        world: land.world,
        focus,
        reel,
        landmark,
        shadows: [],
        live: true,
        still,
        seconds: ms / 1000,
        density: detail ? 4 : 2,
        style: 'arc',
        aim: (gun) => still || gun === ghost ? { angle: gun.angle, kick: 0 } : reel.pose(gun, ms / 1000),
      };
      const traffic = poses(land.world, land.map, march(frame.enemies, still));
      const bodies = [...traffic.values()].sort((a, b) => a.v - b.v);
      // Threats retain priority over any overhang. Their shadows stay
      // on the ground, underneath the weapons, never on their barrels.
      const figures = bodies.length && relief(bodies, ms, detail, 'machine', state.shadows);
      renderField(view, land, state);
      if (figures) printRelief(view.ctx, figures, view.left, view.top, view.scale);
      sparks(view, state);
    },
  };
}
