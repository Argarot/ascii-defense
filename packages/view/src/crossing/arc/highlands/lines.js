import { mix } from '../../glyphs';

// Draw just strokes on the terrain. A grid must never recolour a biome.
export function lines(land, frame, grid, focus) {
  const { world: w, sites, cells } = land;
  const occupied = new Set([...frame.guns.map((g) => g.cell), ...Object.values(frame.relics)]);
  for (const p of sites) {
    const selected = p.id === focus;
    const buildable = p.terrain === 'ready' || p.terrain === 'rough';
    if (!selected && (!grid || !buildable)) continue;
    for (const k of cells[p.id]) {
      const left = w.ground[k - 1] !== p.id,
        top = w.ground[k - w.cols] !== p.id;
      const right = w.ground[k + 1] !== p.id,
        lower = w.ground[k + w.cols] !== p.id;
      if (!(left || top || right || lower)) continue;
      // Share a single line between neighbours, with closed outer edges.
      if (!selected && !left && !top) {
        const shared = (n) => ['rough', 'ready'].includes(sites[w.ground[n]]?.terrain);
        if ((!right || shared(k + 1)) && (!lower || shared(k + w.cols))) continue;
      }
      const ink = selected ? 0xffedbd : mix(w.words[k * 3 + 2], 0xfff8d5, 0.69);
      w.put(k % w.cols, Math.floor(k / w.cols), left || right ? '/' : '─', ink);
    }
    if (grid && buildable && !occupied.has(p.id)) {
      const ready = p.terrain === 'ready' || frame.foundations.includes(p.id);
      const [u, v] = w.screen([p.x, p.y, p.z]).map(Math.floor);
      w.put(u, v, ready ? '+' : '#', ready ? 0xffffff : 0xffdf94);
    }
  }
}
