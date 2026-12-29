import { Landscape } from './landscape';
import { World } from './projection';

export type Density = 1 | 2 | 3;
type Detail = Exclude<Density, 1>;
interface TerrainData {
  ground: Int32Array;
  words: Uint32Array;
  cells: Uint32Array[];
  falls: number[][];
  ripples: number[][];
  spray: number[][];
  obscured: { id: number; cells: number[]; halo: number[] }[];
}

// Share heights, map and site IDs with the fit sheet. Each zoom level owns
// its animation coordinates, cutaways, hit masks and mutable drawing surface.
function unpack(base: Landscape, density: Detail, data: TerrainData): Landscape {
  const { map, sites } = base;
  const { ground, words, ...fields } = data;
  const world = new World(map.width, map.height, density);
  world.ground.set(ground);
  world.cache(words);
  return Object.assign(Object.create(Landscape.prototype), fields, { map, sites, world, density });
}

/** Only one job per view. Keep the nearest prepared sheet responsive during
 * a pinch and never install a stale level when the player zooms back out. */
export class DetailSheets {
  private worker?: Worker;
  private failed = false;
  private sheets: Partial<Record<Detail, Landscape>> = {};

  constructor(
    private base: Landscape,
    private fallback: (level: Detail) => Landscape,
  ) {}

  at(wanted: Density): { density: Density; land: Landscape } {
    if (wanted !== 1) {
      if (!this.sheets[wanted] && !this.worker) this.load(wanted);
      if (this.failed) this.sheets[wanted] ??= this.fallback(wanted);
      if (wanted === 3 && this.sheets[3]) return { density: 3, land: this.sheets[3] };
      if (this.sheets[2]) return { density: 2, land: this.sheets[2] };
    }
    return { density: 1, land: this.base };
  }

  private load(detail: Detail) {
    if (this.failed) return;
    const failed = () => {
      this.release();
      this.failed = true;
    };
    try {
      const worker = new Worker(new URL('./arc/highlands/terrain.worker.js', import.meta.url), {
        type: 'module',
      });
      this.worker = worker;
      worker.onmessage = ({ data }: MessageEvent<TerrainData>) => {
        if (this.worker !== worker) return;
        this.sheets[detail] = unpack(this.base, detail, data);
        this.release();
      };
      worker.onerror = worker.onmessageerror = failed;
      worker.postMessage({ map: this.base.map, density: detail });
    } catch {
      // Browsers without module workers or hosts that block workers.
      failed();
    }
  }

  release() {
    this.worker?.terminate();
    this.worker = undefined;
  }
}
