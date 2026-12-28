import type { Island, Projectile, Shot, Walker } from '@ascii-defense/engine';
import { mix } from '../glyphs';
import type { Point, World } from '../projection';
import { eye, poses, walk, walkerInk, type Pose } from '../traffic';
import { discharge, flight } from './ordnance';

const { floor, round, min, max } = Math;
const { red, amber, white, iron, shield } = walkerInk;

function impact(
  w: World,
  shot: Shot,
  target: Pose | undefined,
  end: Point,
  tip: Point | undefined,
  tick: number,
  still: boolean,
) {
  const age = max(0, tick - shot.tick);
  const colour = shot.hit === 'shield' || shot.hit === 'break' ? shield : amber;
  const [u, v] = w.screen(end);
  const i = target?.i ?? floor(u),
    j = target?.j ?? floor(v);
  if (tip && (!shot.kind || shot.kind === 'gun') && age < 2) {
    w.line(tip, end, mix(0xfff7b2, colour, 0.4 * age));
    w.token(tip, '*', white, 0xd9681e);
  }
  if (shot.hit === 'break' || shot.hit === 'kill') {
    const burst = still ? 2 : 2 + round(age * 0.51);
    const light = mix(colour, 0x7e4852, min(1, age * 0.18));
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        w.put(i + dx * burst, j + dy * round(burst * 0.55), dx === dy ? '\\' : '/', light);
      }
  }
  if (shot.hit === 'kill' && age <= 3) w.put(i, j, age < 2 ? '*' : 'x', white, age < 2 ? red : iron);
}

/** Aimed hits and bodies share one projection. Remember the last pose
 * of a killed walker just long enough to draw the impact at that pose. */
export class Traffic {
  private ends = new Map<number, Point>();
  private launches = new Map<number, Point>();
  private lastTick = -1;
  draw(
    w: World,
    map: Island,
    bodies: Walker[],
    shots: Shot[],
    tips: Map<number, Point>,
    ms: number,
    tick: number,
    still: boolean,
    projectiles: Projectile[] = [],
  ) {
    if (tick < this.lastTick) {
      this.ends.clear();
      this.launches.clear();
    }
    this.lastTick = tick;
    const now = poses(w, map, bodies);
    const next = new Map<number, Point>();
    const flashing = new Map<number, number>();
    // Recoil, a sale or a replacement cannot pull a round off its original trajectory.
    const launches = new Map<number, Point>();
    for (const shot of projectiles) {
      const origin: Point = this.launches.get(shot.id) ??
        tips.get(shot.cell) ?? [(shot.cell % map.width) + 0.5, floor(shot.cell / map.width) + 0.5, 0.7];
      launches.set(shot.id, origin);
      flight(w, shot, origin, tick, still);
    }
    for (const shot of shots) {
      const target = now.get(shot.target);
      const end = target?.p ?? this.ends.get(shot.target) ?? [shot.x, shot.y, 0.048];
      next.set(shot.target, end);
      let tip = shot.from === undefined ? tips.get(shot.cell) : next.get(shot.from);
      // Keep a fading beam aligned to the shot if its emitter turns or is sold.
      if (shot.kind === 'laser' && shot.endX !== undefined) {
        tip = this.launches.get(shot.id) ?? tip;
        if (tip) launches.set(shot.id, tip);
      }
      if (tip) discharge(w, shot, tip, end, max(0, tick - shot.tick), still);
      impact(w, shot, target, end, tip, tick, still);
      if (tick - shot.tick < 2) flashing.set(shot.target, shot.hit === 'shield' ? shield : white);
    }
    for (const pose of now.values()) {
      next.set(pose.body.id, pose.p);
      walk(w, pose, ms);
    }
    for (const { body, i, j } of now.values()) {
      const flash = flashing.get(body.id);
      eye(w, body, i, j, flash);
    }
    this.ends = next;
    this.launches = launches;
  }
}
