import { describe, expect, it } from 'vitest';
import { glyphImage, headingRows } from '@ascii-defense/view';
import { towerStats, type Relic } from '@ascii-defense/engine';
import { weapons } from './hud';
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

  it.each(weapons)('compares every relic combination with live rules for %s', (kind) => {
    const bench = document.createElement('div');
    for (let mask = 0; mask < 8; mask++) {
      const neighbours = {
        haste: mask & 1 ? 5 : -1,
        power: mask & 2 ? 3 : -1,
        range: mask & 4 ? 8 : -1,
      };
      const gun = towerStats(kind, 4, 3, neighbours);
      const linked = new Set<Relic>(gun.relics);
      bench.innerHTML = preview(linked, kind);
      expect(bench.querySelectorAll('.lit')).toHaveLength(linked.size);
      expect(Array.from(bench.querySelectorAll('.stat b'), (el) => Number(el.textContent))).toEqual([
        gun.damage,
        gun.rate,
        kind === 'mortar' ? gun.radius : gun.range,
      ]);
    }
  });
});
