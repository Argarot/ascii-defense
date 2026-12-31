import type { Island } from '@ascii-defense/engine';
import { isReducedMotion } from '../../motion';
import { GlyphCamera } from '../camera';
import { Landscape, type Site } from '../landscape';
import { core, entry, foundation } from '../machines';
import { depth, type Point } from '../projection';
import { Traffic } from './Traffic';
import { keys, relic, wire, type StudyFrame } from './relics';
import { turret } from './turrets';

/** Fixed-grid renderer for archived comparisons. These replays draw a
 * recorded battle without live placement, selection or detail switching.
 * Import directly from the study pages, never from the public view barrel. */
export class StudyView extends GlyphCamera {
  readonly traffic = new Traffic();
  constructor(canvas: HTMLCanvasElement, island: Island) {
    super(canvas, new Landscape(island));
  }

  render(frame: StudyFrame, timeMs: number) {
    this.present(this.compose(frame, timeMs), this.left, this.top);
  }

  /** The lettering comparison reads the original sheet before scaling. */
  compose(frame: StudyFrame, timeMs: number) {
    const { map, world: w, sites } = this.land;
    const still = isReducedMotion(),
      ms = still ? 0 : timeMs;
    w.begin();
    this.land.animate(ms);
    for (const cell of frame.foundations) foundation(w, sites[cell]);
    const { relics } = frame;
    if (relics) {
      for (const gun of frame.guns)
        for (const key of gun.relics ?? []) {
          const from = sites[relics[key]];
          if (from) wire(w, from, sites[gun.cell], key, ms);
        }
    }

    const latest = new Map<number, number>(),
      tips = new Map<number, Point>();
    for (const shot of frame.shots) {
      if (shot.kind !== 'missile' && shot.kind !== 'mortar') latest.set(shot.cell, shot.tick);
    }
    for (const shot of frame.projectiles ?? []) {
      latest.set(shot.cell, Math.max(shot.tick, latest.get(shot.cell) ?? -100));
    }
    // Sort only the moving layer. Threats are painted last so an overhung
    // barrel or the Core's battlement cannot hide a breach.
    const actors: { order: number; paint: () => void }[] = [];
    const add = (cell: number, paint: (p: Site) => void) => {
      const p = sites[cell];
      actors.push({ order: depth(p.x, p.y), paint: () => paint(p) });
    };
    add(map.core, (p) => core(w, p, frame.hp / frame.maxHp, ms));
    map.entries.forEach((cell, i) => add(cell, (p) => entry(w, p, i, ms)));
    if (relics) {
      for (const key of keys) {
        const cell = relics[key];
        if (cell >= 0) add(cell, (p) => relic(w, p, key, ms));
      }
    }
    for (const gun of frame.guns) {
      const age = still ? 100 : Math.max(0, frame.tick - (latest.get(gun.cell) ?? -100));
      add(gun.cell, (p) => tips.set(gun.cell, turret(w, p, gun, age, ms)));
    }
    actors.sort((a, b) => a.order - b.order);
    for (const a of actors) a.paint();
    this.traffic.draw(w, map, frame.enemies, frame.shots, tips, ms, frame.tick, still, frame.projectiles);
    return w;
  }
}
