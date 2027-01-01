import { family } from '../catalog.mjs';
import { point } from '../islands.mjs';
import { foes } from '../enemies.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// An isolated, surviving Chain link illustrates the geometry. Select a span
// with room for both endpoints, avoiding sites and the shared final approach.
export function foldExample(map, index) {
  const site = map.sites[index];
  if (!site) return;
  let best, cost = Infinity;
  for (const [lane, road] of map.roads.entries()) {
    const other = 1 - lane;
    for (const [p, from] of road.entries()) {
      const range = distance(site, from);
      if (range > family('fold').range) continue;
      // Same remaining-distance mapping as Foldgate's outward crossing.
      const left = road.length - 1 - p;
      const q = Math.max(0, map.roads[other].length - 1 - left);
      const to = point(map, other, q);
      const span = distance(from, to);
      if (span === 0) continue;
      // Ticket resolves before movement on tick 30. A Reed bed can slow
      // the first ten intervening steps. No other towers act in this example.
      const steps = site.terrain === 'bog' && range <= 3 ? 24 : 29;
      const end = q + steps * foes.find(f => f.id === 'link').speed;
      const back = end < map.roads[other].length - 1 ? point(map, other, end) : null;
      let score = Math.abs(range - 2.5) + Math.abs(span - 5);
      if (!back || distance(back, to) < 1.5) score += 12;
      for (const target of [to, back]) {
        if (!target) continue;
        const dx = target.x - from.x, dy = target.y - from.y;
        const blocked = map.sites.some(s => {
          const u = ((s.x - from.x) * dx + (s.y - from.y) * dy) / (dx * dx + dy * dy);
          return u > 0 && u < 1 && Math.hypot(s.x - from.x - u * dx, s.y - from.y - u * dy) < .85;
        });
        if (blocked) score += 9;
      }
      if (score < cost) {
        cost = score;
        best = { from, to, back };
      }
    }
  }
  return best;
}

export function foldHint(map, siteIndex, parts = []) {
  if (!map.sites[siteIndex]) return '';
  const pass = foldExample(map, siteIndex);
  if (!pass) return 'The roads have already joined here. A crossing makes no sideways jump.';
  const cut = parts.includes('fold-seam') ? ' The solid line cuts bystanders.' : '';
  const ticket = parts.includes('fold-ticket') && pass.back ? ' Gold dashes show a survivor returning after 1.5 s.' : '';
  return 'Example IN → OUT keeps the same distance to the Core.' + cut + ticket;
}
