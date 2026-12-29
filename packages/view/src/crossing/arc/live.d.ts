import type { Frame, Gun, Relic } from '@ascii-defense/engine';
import type { Landscape } from '../landscape';

type Camera = {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  left: number;
  top: number;
  scale: number;
};

/** Only the view sees the drawing modules. No clocks or commands flow back. */
export function createArc(base: Landscape): {
  land: Landscape;
  detail(density?: 2 | 3): Landscape;
  prepare(current: Landscape, frame: Frame, grid: boolean, focus: number): void;
  landmarks(current: Landscape, frame: Frame, ms: number): void;
  draw(
    view: Camera,
    frame: Frame,
    ms: number,
    still: boolean,
    detail: boolean | 2,
    focus: number | Relic,
    ghost?: Gun,
    move?: { key: Relic; cell: number },
  ): void;
};
