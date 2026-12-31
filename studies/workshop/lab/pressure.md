# Does it pay to defend the approach?

**A charged Lantern makes an early hit worth buying.** On island 1, Switchyard
wave six, six Morels with Split gills and Twine let nine enemies through from
either layout. With the new charge, the rear line let 16 through. Spread along
the road, the same six towers still let nine through. A Core starting at 15
HP survived only the spread defence.

This is an isolated final wave with forced fittings. The three treatments
hold the [weapon rules](../catalog.mjs) at generation two and the final
enemy health multiplier at 3.1. They isolate [march changes](../enemies.mjs)
from the other changes to the workshop. The first treatment uses the original
orders with the newer health and hit rules, including the newer cap on any
Lantern already present. The experiment covers one island, all eight armies
and 20 paired builds. Each row compares the same 160 cases. A success means
fewer than 15 leaks. The simulation starts at 100 HP so it can count the
whole wave.

| Formation | Spread successes | Rear successes | Spread leaks | Rear leaks |
| --- | ---: | ---: | ---: | ---: |
| Original orders | 112 | 124 | 1,438 | 1,027 |
| Synchronized columns | 80 | 101 | 2,266 | 1,666 |
| Same columns with charge | 73 | 82 | 2,415 | 2,023 |

The synchronized orders cost 32 spread wins and 23 rear wins. Charging cost
seven more spread wins and 19 rear wins. Neither change gained any wins in
either layout. Both Saw return and Double take still cleared all eight armies
without leaks in both layouts under every treatment. **Rear concentration
still won more often overall.** Keep the first-hit decision for playtesting.
Challenge the two remaining shortcuts with naturally earned components.

## The rule to look for

The first two waves keep the original orders. From wave three the revised
march sends a feint, then units with different speeds set off at different
times to meet a Lantern near tile 18. The screen covers the opposite road
within 1.4 tiles of its progress. It reduces hits by one third and caps them
at half the target's maximum HP. Further hits within six ticks cap at a tenth.
Push one side out of alignment to break the link.

In generation three an untouched Lantern gains armour worth half its maximum
HP when it reaches tile 14. The bright band and pulse signal double reach
and halved damage caps until that armour breaks. A single dent beforehand
prevents the charge. A pushed Lantern cannot recharge. Free experiments
retain their original marches. This panel cannot establish whether players
notice the cue at normal speed.

## Reproduce

At the project root after setup, run the following with Node 22. In Cloud
prefix the first line with `sh tools/cloud.sh`. Site indices start at zero.

```sh
node --input-type=module <<'EOF'
import { island } from './studies/workshop/islands.mjs'
import { builds } from './studies/workshop/catalog.mjs'
import { createBattle, finish } from './studies/workshop/simulation.mjs'
import { formation } from './studies/workshop/enemies.mjs'
const map = island(1)
for (const sites of [[1, 3, 5, 7, 9, 11], [6, 7, 8, 9, 10, 11]]) {
  const rows = []
  for (const { id, family, parts } of builds) for (let army = 0; army < 8; army++) {
    const towers = sites.map(site => ({ site, family, parts }))
    const leaks = [1, 2, 3].map(schedule => {
      const b = createBattle({ map, army, wave: 6, towers, hp: 100, version: 2, visual: false })
      b.threatVersion = Math.max(2, schedule)
      b.queue = formation(army, 6, schedule)
      finish(b)
      if (b.kills + b.leaks !== 36 || b.timeout) throw Error('Incomplete attack')
      return b.leaks
    })
    rows.push({ id, army, leaks })
  }
  for (let i = 0; i < 3; i++) {
    const wins = rows.filter(r => r.leaks[i] < 15)
    const gained = wins.filter(r => r.leaks[i - 1] >= 15)
    const lost = rows.filter(r => r.leaks[i - 1] < 15 && r.leaks[i] >= 15)
    console.log(sites[0], i + 1, wins.length, gained.length, lost.length, rows.reduce((n, r) => n + r.leaks[i], 0))
    if (i === 2) console.log('Gains', gained)
  }
  console.log(rows.find(r => r.id === 'morel1' && r.army === 3))
  console.log('Always clean', builds.filter(b => rows.every(r =>
    r.id !== b.id || r.leaks.every(n => n === 0))).map(b => b.id))
}
EOF
```
