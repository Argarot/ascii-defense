# When does a different island change the opening?

[D140](../ROADMAP.md#decisions) · [Geography](../PRD.md#geography-and-construction) · [Reference build](https://github.com/Argarot/ascii-defense/commit/4f82f581820ff7925498219cd3614cf842046f93)

**Reopen map generation.** Preserve the projected battlefield and controls.
The Crossing tested one generator. The Workshop uses a different one.
The comparison below uses the Workshop's combat code. The two experimental
roads exist only in this test.

## The same three sites cover the shared approach

The [existing test](../../studies/workshop/islands.test.mjs) counts distinct
road coordinates. Workshop seeds 1 through 120 produced 120 distinct road
pairs. Yet on **all 120**, each of sites **10, 11 and 12** could reach
every cell centre from the junction to the Core at range 5. Skipper,
Escapement, Retort, Dynamo and Yoke have at least that range. This
measures reach. It cannot establish an optimal opening or a win rate.

The [generator](../../studies/workshop/islands.mjs) draws both entries
in column 1, three bands of turns, then a junction in columns 15–18
and a Core at (21,6). It picks 12 sites near a recurring set of anchors.
Coasts grow around the finished roads and sites.

## Move the junction, keep travel time fixed

Two approaches each travel 26 steps. The early junction leaves 15 shared
steps. The late one leaves two. Take two Skippers for 100 Scrap. Keep
one Reed bed and one Scarp in either placement. Skip the discovery, bank
the 40 Scrap and keep the same weapons on wave two. Every opening cleared
wave one at 15 HP. The table shows **HP after wave two** against Switchyard.

| Placement | Early merge | Late merge |
| --- | ---: | ---: |
| Both central | 15 | 10 |
| Both outer | 14 | 14 |
| First central, second outer | 13 | 13 |
| First outer, second central | 15 | 12 |

The central pair beat the outer pair on the early road and lost to it on
the late road for **3 of 8** armies with Skippers. With Escapements this
happened for **1 of 8**. Each army uses one schedule. These are short
controlled examples with four candidate sites, far from a full campaign.

**Challenge the apparent improvement.** For 7 of 8 armies using Skippers,
at least one of the four placements tied for best or won outright on
both roads. The placement could differ by army. With Escapements this
was 8 of 8. Shifting both junctions one column to the west left a common
best placement in all eight armies for each weapon. One column east,
the counts were five for Skippers and six for Escapements. The details
of even this tiny comparison depend on the exact bends.

Moving the junction can matter while leaving a good compromise intact.
Try varying
where useful ground is available as well as which approaches can share
fire. Compare the same threats, offers and spend on fresh fields. Keep
runs where commitment works. Check if players can see why they would
build differently before claiming an improvement in feel.

## Reproduce from the repository root

Use the [Workshop simulation](../../studies/workshop/simulation.mjs).
The test supplies only roads and the candidate sites used for combat.
It leaves the game, replay generator and visuals untouched.

```sh
node --input-type=module <<'JS'
import { island } from './studies/workshop/islands.mjs';
import { createBattle, finish } from './studies/workshop/simulation.mjs';
import { armyName } from './studies/workshop/enemies.mjs';
const layouts = new Set(), hits = [0,0,0];
for (let seed = 1; seed <= 120; seed++) {
  const { roads: [a,b], sites } = island(seed);
  layouts.add(JSON.stringify([a,b]));
  const shared = a.slice(a.findIndex((p,i) => p.x === b[i].x && p.y === b[i].y));
  sites.slice(9).forEach((s,i) => {
    if (shared.every(p => Math.hypot(s.x-p.x,s.y-p.y) <= 5)) hits[i]++;
  });
}
console.log(layouts.size, hits);

function road(y, join) {
  const path = [];
  for (let x=1; x<join; x++) path.push({x,y});
  while (y!==7) {
    path.push({x:join,y});
    y += Math.sign(7-y);
  }
  for (let x=join; x<=21; x++) path.push({x,y});
  return path;
}
const sites = [[9,2,'bog'],[9,5,'bog'],[14,9,'cliff'],[14,12,'cliff']]
  .map(([x,y,terrain]) => ({x,y,terrain}));
function opening(family, army, join, choice) {
  const map = {width:23,height:15,sites,roads:[road(1,join),road(13,join)]};
  const towers = choice.map(site => ({site,family,parts:[]}));
  let hp = 15;
  for (const wave of [1,2]) {
    const b = finish(createBattle({map,army,wave,towers,hp,version:5,visual:false}));
    if (b.timeout || (wave===1 && b.hp!==15)) throw Error('Check first wave and timing');
    hp = b.hp;
  }
  return hp;
}
for (const family of ['wheel','escapement']) for (const offset of [0,-1,1]) {
  let flips = 0, common = 0;
  for (let army=1; army<=8; army++) {
    const [a,b] = [6,19].map(join => [[1,2],[0,3],[1,3],[0,2]]
      .map(choice => opening(family,army,join+offset,choice)));
    if (a[0]>a[1] && b[0]<b[1]) flips++;
    if (a.some((hp,i) => hp===Math.max(...a) && b[i]===Math.max(...b))) common++;
    console.log(family, armyName(army), a, b);
  }
  console.log({family,offset,flips,common});
}
JS
```
