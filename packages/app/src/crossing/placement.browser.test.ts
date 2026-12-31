import { describe, expect, it } from 'vitest';
import { Battle, generateCellIsland, TOWERS } from '@ascii-defense/engine';
import { hint, inspector, isTower, toolCost, tools } from './hud';

describe('placement preview', () => {
  const island = generateCellIsland(1);
  const frame = new Battle(island).snapshot();
  const ready = island.cells.indexOf('ready');

  it.each(tools)('pins the target and discloses the exact cost for %s', tool => {
    const site = tool === 'base' ? island.cells.indexOf('rough') : ready;
    const panel = document.createElement('div');
    panel.innerHTML = inspector(frame, island, -1, tool);
    expect(panel.querySelector('[data-act=confirm]')).toBeNull();
    panel.innerHTML = inspector(frame, island, site, tool);
    const button = panel.querySelector<HTMLButtonElement>('[data-act=confirm]')!;
    const label = panel.querySelector('.featured strong')!.textContent!;
    const address = label.split(' / ')[1];
    expect(address).toMatch(/^[A-Z]+\d+$/);
    expect(hint(frame, island, island.core, site, tool)).toContain(label);
    expect(button.ariaLabel).toContain(address);
    const cost = toolCost(tool, frame);
    expect(cost).toBeGreaterThan(0);
    expect(button.querySelector('.price')?.textContent).toBe(String(cost));
    expect(!!panel.querySelector('.compass')).toBe(isTower(tool) && TOWERS[tool].directional);
    if (isTower(tool)) expect(panel.querySelector('.aim-status')?.textContent).toContain('road');
    expect(panel.textContent).not.toMatch(/relic|overclock|ember|prism|frost|missile/i);
  });
});
