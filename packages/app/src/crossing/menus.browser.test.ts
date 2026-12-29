import { describe, expect, it } from 'vitest';
import { glyphImage, headingRows } from '@ascii-defense/view';
import { Battle, generateCellIsland, TOWERS, towerStats, type Relic } from '@ascii-defense/engine';
import { hint, inspector, toolKeys, tools, weapons } from './hud';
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

  it('gives every tool one unique shortcut and a priced or movable tile', () => {
    const island = generateCellIsland(1);
    const frame = new Battle(island).snapshot();
    const tray = document.createElement('div');
    tray.innerHTML = inspector(frame, island, -1, null);
    expect(toolKeys).toMatchObject({ '8': 'cannon', '9': 'pump' });
    expect(new Set(tools).size).toBe(tools.length);
    expect(Array.from(tray.querySelectorAll('.tile'), (b) => b.getAttribute('data-act')).sort())
      .toEqual([...tools].sort());
    for (const kind of weapons) {
      const tile = tray.querySelector<HTMLButtonElement>(`[data-act="${kind}"]`)!;
      expect(tile.ariaLabel).toBe(TOWERS[kind].name);
      expect(tile.querySelector('.price')?.textContent).toBe(String(TOWERS[kind].cost));
      expect(tile.title).toContain(TOWERS[kind].description);
      expect(tile.title).not.toContain('undefined');
    }
    tray.innerHTML = inspector({ ...frame, scrap: 0 }, island, -1, null);
    expect(tray.querySelectorAll('.arsenal .poor')).toHaveLength(weapons.length);
  });

  it.each(weapons)('only offers available branches and controls for %s', (kind) => {
    const island = generateCellIsland(1);
    const battle = new Battle(island);
    const cell = island.cells.indexOf('ready');
    expect(battle.command({ type: 'build', cell, kind })).toBeNull();
    const frame = battle.snapshot();
    const def = TOWERS[kind];
    const panel = document.createElement('div');
    panel.innerHTML = inspector(frame, island, cell, null);
    expect(panel.querySelector('[data-act=sell] .price')?.textContent).toBe(String(frame.guns[0].refund));
    expect(panel.querySelectorAll('.compass button')).toHaveLength(def.directional ? 4 : 0);
    expect(Array.from(panel.querySelectorAll('.upgrade'), (el) => el.getAttribute('data-act')))
      .toEqual(def.branches.map((b) => b.id));
    if (!def.branches.length) {
      expect(panel.querySelector('[alt="Specialise once"]')).toBeNull();
      expect(panel.textContent).toContain(def.description);
    }
  });

  it('reports the current Cannon hit on the board and in the inspector', () => {
    const island = generateCellIsland(1);
    const battle = new Battle(island);
    const cell = island.cells.indexOf('ready');
    battle.command({ type: 'build', cell, kind: 'cannon' });
    const frame = battle.snapshot();
    expect(inspector(frame, island, cell, null)).toContain('Charged 60');
    expect(hint(frame, island, -1, cell, null)).toContain('60 damage');
    frame.guns[0].charged = false;
    expect(inspector(frame, island, cell, null)).toContain('Normal 30');
    expect(hint(frame, island, -1, cell, null)).toContain('30 damage');
  });

  it('shows the linked Pump cone, price and active direction before committing', () => {
    const island = generateCellIsland(1);
    const frame = new Battle(island).snapshot();
    const cell = island.cells.indexOf('ready');
    frame.relics.range = cell + island.width;
    const panel = document.createElement('div');
    panel.innerHTML = inspector(frame, island, cell, 'pump', 2);
    expect(panel.textContent).toContain('cone up to 3.75 cells');
    expect(panel.querySelector('[data-act=aim-2]')?.ariaPressed).toBe('true');
    expect(panel.querySelector('[data-act=confirm] .price')?.textContent).toBe(String(TOWERS.pump.cost));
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
        ...(kind === 'cannon' ? [gun.damage * 2] : []),
        gun.rate,
        kind === 'mortar' ? gun.radius : gun.range,
      ]);
    }
  });
});
