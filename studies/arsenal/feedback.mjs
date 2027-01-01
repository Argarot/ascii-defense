// Combat and the scout work without a renderer. Only the transient event list
// depends on the view. Activation counts survive instant wave resolution.
export function event(b, type, from, to, glyph, color, details) {
  if (b.visual) b.events.push({
    type, x:from.x, y:from.y, tx:to.x, ty:to.y, glyph, color, tick:b.tick,
    fromAir:!!from.air, air:!!to.air, ...details,
  });
}

export function count(b, key, n = 1) {
  b.stats[key] = (b.stats[key] ?? 0) + n;
}

export function gearCount(b, key, n = 1) {
  b.gearStats[key] = (b.gearStats[key] ?? 0) + n;
}

export const distance2 = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
