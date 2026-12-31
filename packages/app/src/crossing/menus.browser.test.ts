import { describe, expect, it } from 'vitest';
import { glyphImage, headingRows } from '@ascii-defense/view';
import { Battle, BRANCH_COST, generateCellIsland, TOWERS, towerStats, type Relic } from '@ascii-defense/engine';
import { hint, inspector, refreshGun, refreshPrices, toolKeys, tools, weapons } from './hud';
import { motifs, minis } from './motifs';
import { actionMotifs } from './actionMotifs';
import { actionIcon, icon } from './icons';
import { preview, screen } from './menus';

describe('Crossing interface', () => {
  it('supplies a denser glyph drawing of every stamp without resizing its control', async () => {
    const marker = document.createElement('div');
    const stamps = Object.keys(motifs) as (keyof typeof motifs)[];
    const actions = Object.keys(actionMotifs) as (keyof typeof actionMotifs)[];
    marker.innerHTML =
      stamps.map((name) => icon(name) + icon(name, true)).join('') + actions.map(actionIcon).join('');
    const images = marker.querySelectorAll('img');
    expect(images).toHaveLength(stamps.length * 2 + actions.length);
    for (const base of Array.from(images)) {
      const name = base.dataset.glyph;
      expect(base.alt, name).toBe('');
      const srcset = base.srcset || base.closest('picture')!.querySelector('source')!.srcset;
      expect(srcset, name).toMatch(/ 2x$/);
      const dense = new Image();
      dense.src = srcset.slice(0, -3);
      await dense.decode();
      expect(dense.naturalWidth, name).toBe(base.width * 2);
      expect(dense.naturalHeight, name).toBe(base.height * 2);
    }
  });

  it('keeps pictorial menu controls named and keyboard accessible', () => {
    const frame = new Battle(generateCellIsland(1)).snapshot();
    const panel = document.createElement('dialog');
    for (const mode of ['menu', 'manual', 'forge', 'new', 'end', 'error'] as const) {
      panel.innerHTML = screen(mode, frame, 'C000001');
      expect(panel.querySelector('h1 .lettering')?.getAttribute('alt')).toBeTruthy();
      for (const button of Array.from(panel.querySelectorAll('button'))) {
        expect(button.querySelector('img[alt=""]'), mode).not.toBeNull();
        expect(button.textContent?.trim(), mode).toBeTruthy();
        expect(button.tabIndex, mode).toBe(0);
      }
    }
  });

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

  it('updates affordability in place, including confirmation and upgrades but never a refund', () => {
    const island = generateCellIsland(1);
    const battle = new Battle(island);
    const cell = island.cells.indexOf('ready');
    const panel = document.createElement('div');
    const check = (action: string, cost: number) => {
      const selector = `[data-act="${action}"]`;
      const button = panel.querySelector(selector)!;
      refreshPrices(panel, cost - 1);
      expect(button.querySelector('.price.poor')).not.toBeNull();
      expect(panel.querySelector('[data-act=sell] .poor')).toBeNull();
      refreshPrices(panel, cost);
      expect(button.querySelector('.price.poor')).toBeNull();
      expect(panel.querySelector(selector)).toBe(button);
    };
    const frame = battle.snapshot();
    panel.innerHTML = inspector(frame, island, -1, null);
    for (const kind of weapons) check(kind, TOWERS[kind].cost);
    check('base', frame.foundationCost);
    panel.innerHTML = inspector(frame, island, cell, 'pump');
    check('confirm', TOWERS.pump.cost);
    battle.command({ type: 'build', cell, kind: 'missile' });
    panel.innerHTML = inspector(battle.snapshot(), island, cell, null);
    check('warhead', BRANCH_COST);
    check('cluster', BRANCH_COST);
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
    expect(panel.querySelector('.featured')?.textContent).toContain(def.summary);
    expect(panel.querySelector('[data-act=sell] .price')?.textContent).toBe(String(frame.guns[0].refund));
    expect(panel.querySelectorAll('.compass button')).toHaveLength(def.directional ? 4 : 0);
    expect(Array.from(panel.querySelectorAll('.upgrade'), (el) => el.getAttribute('data-act')))
      .toEqual(def.branches.map((b) => b.id));
    if (!def.branches.length) {
      expect(panel.querySelector('[alt="Specialise once"]')).toBeNull();
      expect(panel.textContent).toContain(def.description);
    }
  });

  it('describes the installed specialisation without the base attack subtitle', () => {
    const island = generateCellIsland(1);
    const cell = island.cells.indexOf('ready');
    const panel = document.createElement('div');
    for (const kind of weapons) {
      const def = TOWERS[kind];
      for (const branch of def.branches) {
        const battle = new Battle(island);
        expect(battle.command({ type: 'build', cell, kind })).toBeNull();
        // Missile needs the second wave's income to buy its branch.
        if (battle.snapshot().scrap < BRANCH_COST) {
          battle.command({ type: 'start' });
          const ticks = battle.snapshot().nextIn;
          for (let tick = 0; tick < ticks; tick++) battle.step();
        }
        expect(battle.command({ type: 'specialise', cell, branch: branch.id })).toBeNull();
        panel.innerHTML = inspector(battle.snapshot(), island, cell, null);
        const label = panel.querySelector('.featured')!.textContent;
        expect(label).toContain(branch.name);
        expect(label).not.toContain(def.summary);
        expect(panel.textContent).toContain(branch.description);
      }
    }
  });

  it('labels the Mortar Prism link as blast radius in the inspector and tooltip', () => {
    const island = generateCellIsland(1);
    const cell = island.cells.findIndex((t, i) => t === 'ready' && island.cells[i + island.width] === 'ready');
    const battle = new Battle(island);
    expect(battle.command({ type: 'build', cell, kind: 'mortar' })).toBeNull();
    expect(battle.command({ type: 'relic', cell: cell + island.width, relic: 'range' })).toBeNull();
    const panel = document.createElement('div');
    panel.innerHTML = inspector(battle.snapshot(), island, cell, null);
    const benefit = panel.querySelector<HTMLSpanElement>('.benefits span')!;
    expect(benefit.textContent).toContain('+25% blast radius');
    expect(benefit.title).toContain('+25% blast radius');
  });

  it('reports the current Cannon hit on the board and in the inspector', () => {
    const island = generateCellIsland(1);
    const battle = new Battle(island);
    const cell = island.cells.indexOf('ready');
    battle.command({ type: 'build', cell, kind: 'cannon' });
    const frame = battle.snapshot();
    expect(inspector(frame, island, cell, null)).toContain('Charged 60');
    expect(hint(frame, island, -1, cell, null)).toContain('60 damage');
    const panel = document.createElement('div');
    panel.innerHTML = inspector(frame, island, cell, null);
    document.body.append(panel);
    try {
      const sale = panel.querySelector('[data-act=sell]');
      const gun = frame.guns[0];
      gun.charged = false;
      gun.kills++;
      refreshGun(gun);
      expect(panel.querySelector('#kills')?.textContent).toBe('1');
      expect(panel.querySelector('#next-hit')?.textContent).toBe('Normal 30');
      expect(panel.querySelector('.charged')).toBeNull();
      expect(hint(frame, island, -1, cell, null)).toContain('30 damage');
      gun.charged = true;
      refreshGun(gun);
      expect(panel.querySelector('.charged')?.textContent).toBe('Charged 60');
      expect(panel.querySelector('[data-act=sell]')).toBe(sale);
    } finally {
      panel.remove();
    }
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
