/* global document */
import { expect, test, vi } from 'vitest';
import { replay, volley } from './replay';
import { artifact, jewels } from './relics';
import { island } from '../characters/reel';
import { Landscape } from '../../../packages/view/src/crossing/landscape';

test('Gunworks shows actual linked sites and projects the beam along the barrel', () => {
  const reel = replay({}, true);
  const frame = reel.sample(reel.first);
  for (const k of jewels) {
    expect(frame.guns.some((g) => g.relics.includes(k))).toBe(true);
    const a = artifact(k, 0.12, 4), b = artifact(k, 0.72, 4);
    expect(a.cells.length).toBeGreaterThan(100);
    expect(a.cells).not.toEqual(b.cells);
  }
  expect(frame.guns.some((g) => g.relics.length >= 2)).toBe(true);
  const land = new Landscape(island);
  const beams = reel.events.filter((e) => e.kind === 'laser');
  expect(beams.length).toBeGreaterThan(0);
  for (const e of beams) {
    const { from, end, axis } = volley(e, land, 'arc', e.tick);
    expect(end[2]).toBeCloseTo(from[2], 6);
    expect((end[0] - from[0]) * axis[1] - (end[1] - from[1]) * axis[0]).toBeCloseTo(0, 6);
  }
}, 30000);

test('Gunworks redraws all six weapons, three relics and linked recipients on rotation', async () => {
  const panel = document.createElement('iframe');
  panel.width = '1180';
  panel.height = '820';
  panel.src = '/studies/visual-review/works/index.html?still';
  document.body.append(panel);
  try {
    const find = (s) => panel.contentDocument.querySelector(s);
    const click = (s) => find(s).click();
    const selected = (s) => expect(find(s).getAttribute('aria-pressed')).toBe('true');
    await vi.waitFor(() => selected('nav [data-tower="mortar"]'), { timeout: 18000 });
    const snapshot = () => find('#map').toDataURL();
    const initial = snapshot();
    expect(initial.length).toBeGreaterThan(5000);
    click('#shot');
    expect(find('#shot').textContent).toContain('Impact');
    click('#shot');
    expect(snapshot() === initial).toBe(false);
    for (const key of ['gun', 'laser', 'tesla', 'frost', 'missile', 'mortar']) {
      const id = 'nav [data-tower="' + key + '"]';
      click(id);
      selected(id);
      click('#parts [data-branch="1"]');
      selected('#parts [data-branch="1"]');
      click('#shot');
      click('#parts [data-branch="0"]');
    }
    click('button[data-bank="relics"]');
    for (const key of jewels) {
      const id = 'nav [data-relic="' + key + '"]';
      click(id);
      selected(id);
      expect(find(id + ' canvas').clientWidth).toBeGreaterThan(0);
      expect(find('#parts [data-inspect]')).toBeTruthy();
    }
    click('button[data-mode="lineup"]');
    panel.width = '820';
    panel.height = '1180';
    await vi.waitFor(() => expect(panel.contentWindow.innerWidth).toBe(820));
    click('#rack [data-relic="power"]');
    expect(find('#rack canvas').width).toBeGreaterThan(150);
    click('#shot');
    selected('button[data-mode="field"]');
    click('#parts [data-inspect]');
    selected('button[data-bank="towers"]');
    expect(find('#spec').textContent).toContain('Ember');
    expect(panel.contentDocument.documentElement.scrollWidth).toBe(820);
  } finally {
    panel.remove();
  }
}, 60000);
