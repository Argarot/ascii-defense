import { mix } from '../../glyphs';

function marker(w, p, ready) {
  const [x, y] = w.screen([p.x, p.y, p.z]).map(Math.floor);
  const k = x + w.cols * y;
  // Pale meadow and sunlit scree swallow a white stroke. Change the
  // foreground alone so the original ground remains visible in the grid.
  const bg = w.words[k * 3 + 2];
  const light = ((bg >> 16) * 3 + ((bg >> 8) & 255) * 6 + (bg & 255)) / 10;
  const ink = ready ? (light > 122 ? 0x061d24 : 0xffffff) : (light > 108 ? 0x271609 : 0xffdf94);
  w.put(x, y, ready ? '+' : '#', ink);
  if (ready && w.density < 2) return;
  // Bracket sites that need a foundation. Give the cross longer arms
  // on the denser sheets where a single stroke would disappear.
  for (const sign of [-1, 1]) {
    if (w.ground[k + sign] === p.id)
      w.put(x + sign, y, ready ? (sign < 0 ? '╶' : '╴') : (sign < 0 ? '[' : ']'), ink);
    if (ready && w.ground[k + sign * w.cols] === p.id)
      w.put(x, y + sign, sign < 0 ? '╷' : '╵', ink);
  }
}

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
      marker(w, p, ready);
    }
  }
}
