import { describe, expect, it } from 'vitest';
import { glyphImage, headingRows } from '@ascii-defense/view';
import { gunStats, type Relic } from '@ascii-defense/engine';
import { motifs, minis } from './motifs';
import { preview, screen } from './menus';

describe('Crossing interface', () => {
  it('can render every motif and heading at native glyph size', () => {
    for (const rows of [...Object.values(motifs), ...Object.values(minis), headingRows('ASCII Defence')]) {
      const { width, height } = glyphImage(rows, 0x73efd0);
      expect(width).toBe(4 * Math.max(...rows.map((line) => line.length)));
      expect(height).toBe(5 * rows.length);
    }
    expect(screen('error', undefined, '')).toContain('Island unavailable');
  });

  it('compares every combination with a real Gunner surrounded by the same relics', () => {
    const bench = document.createElement('div');
    for (let mask = 0; mask < 8; mask++) {
      const neighbours = {
        haste: mask & 1 ? 5 : -1,
        power: mask & 2 ? 3 : -1,
        range: mask & 4 ? 8 : -1,
      };
      const gun = gunStats(4, 3, neighbours);
      const linked = new Set<Relic>(gun.relics);
      bench.innerHTML = preview(linked);
      expect(bench.querySelectorAll('.lit')).toHaveLength(linked.size);
      expect(Array.from(bench.querySelectorAll('.stat b'), (el) => Number(el.textContent))).toEqual([
        gun.damage,
        gun.rate,
        gun.range,
      ]);
    }
  });
});
