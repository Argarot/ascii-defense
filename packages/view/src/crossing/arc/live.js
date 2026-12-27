import { towerStats } from '@ascii-defense/engine';
import { poses } from '../traffic';
import { hills } from './highlands/land';
import { reveal } from './highlands/landforms';
import { lines } from './highlands/lines';
import { relief, printRelief } from './characters/relief';
import { renderField, sparks } from './works/render';
import { liveFire } from './live-fire';

const profile = { coastalScale: 0.73, pit: (p) => p.salt < 0.2 };

// Previews can change connections, never the snapshot or firing history.
function preview(frame, width, ghost, move) {
  if (ghost) return { ...frame, guns: [...frame.guns, ghost] };
  if (!move) return frame;
  const relics = { ...frame.relics, [move.key]: move.cell };
  const guns = frame.guns.map((g) => ({
    ...g, relics: towerStats(g.kind, g.cell, width, relics).relics,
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
  return {
    land,
    detail: () => (fine ??= terrain(2)),
    prepare(current, frame, grid, focus) {
      reveal(current, grid, focus);
      if (grid) lines(current, frame, grid, focus);
    },
    draw(view, frame, ms, still, detail, focus, ghost, move) {
      const reel = fire.sample(frame);
      const state = {
        frame: preview(frame, base.map.width, ghost, move),
        world: land.world,
        focus,
        reel,
        live: true,
        still,
        seconds: ms / 1000,
        density: detail ? 4 : 2,
        style: 'arc',
        aim: (gun) => still || gun === ghost ? { angle: gun.angle, kick: 0 } : reel.pose(gun, ms / 1000),
      };
      renderField(view, land, state);
      const traffic = poses(land.world, land.map, march(frame.enemies, still));
      const bodies = [...traffic.values()].sort((a, b) => a.v - b.v);
      if (bodies.length)
        printRelief(view.ctx, relief(bodies, ms, detail, 'machine'), view.left, view.top, view.scale);
      sparks(view, state);
    },
  };
}
