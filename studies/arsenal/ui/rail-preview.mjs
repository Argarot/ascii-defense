// One possible firing line through a road centre. A road cell is a possible
// contact, never a promise that six enemies will be there at the same time.
const cache = new WeakMap();

export function railLine(map, site, range, ghost) {
  const origin = map.sites[site];
  const saved = cache.get(origin);
  if (saved && saved.range === range && saved.ghost === ghost) return saved;
  const width = ghost ? .9 : .45;
  const cells = new Map();
  for (const road of map.roads) for (const p of road.slice(0, -1)) {
    const x = p.x - origin.x, y = p.y - origin.y;
    if (x*x + y*y <= range*range) cells.set(p.y*map.width + p.x, {x,y});
  }
  // Match the forward half-line and perpendicular distance in heavy.mjs.
  const road = [...cells.values()];
  let chosen = [], axis;
  for (const p of road) {
    const length = Math.hypot(p.x,p.y);
    const dx = p.x / length, dy = p.y / length;
    const onLine = road.filter(q => dx*q.x + dy*q.y > 0 && Math.abs(dx*q.y - dy*q.x) <= width);
    if (onLine.length > chosen.length) { chosen = onLine; axis = {dx,dy}; }
  }
  const line = {origin,range,ghost,chosen,axis};
  cache.set(origin,line);
  return line;
}

export function drawRailLine(world,{origin,chosen,range,ghost,axis}) {
  if (!chosen.length) return;
  const x = origin.x + .5, y = origin.y + .5;
  const {dx,dy} = axis;
  const point = (along,side=0) => [x + along*dx - side*dy,y + along*dy + side*dx,.09];
  world.line(point(.55),point(range),0xffcc78);
  if (ghost) for (const side of [-.9,.9]) world.line(point(1,side),point(Math.sqrt(range*range-side*side),side),0x99cfff,'•');
  for (const q of chosen) {
    world.plate(x+q.x,y+q.y,.09,.19,0xffb04e,0x142438,8);
    world.token([x+q.x,y+q.y,.09],'•',0xfff9d5,0xffb04e);
  }
}
