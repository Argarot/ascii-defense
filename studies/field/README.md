# Field Workshop · D141

[Decision](../../docs/ROADMAP.md#decisions) · [Placement](lab/placement.md) · [Ignition](lab/ignition.md) · [Repeated purchases](lab/adversary.md) · [Previous map study](../../docs/lab/map-variety.md)

**Development trial.** In the [previous Workshop](../workshop/BRIEF.md)
distinct road shapes repeatedly rewarded the same sites. The part names
also told the player which tower to pick without explaining what the shot
would do. This revision keeps the projected ASCII island, frames, gestures,
wave controls and replay workflow. It changes the choices inside them.

Run `npm run dev` and open `?field=1`. The [Arsenal trial](../arsenal/README.md) now occupies the game root. The published version can differ
from your checkout. See the [handoff](../../docs/HANDOFF.md). For comparison
use `?workshop=1` for the previous Workshop, `?classic=1` for The Crossing
and `?seed=1` for its recorded island. The old replay formats still work.

## Choose a weapon by what it hits

You have 100 Scrap to protect 15 Core HP. Tap a road or the wave forecast
to see who is coming, when, how fast and on which road. Tap a weapon and
open ground in either order. Look at its reach and **Confirm build**.
A foundation costs 20 and opens one rough cell. It stays after a sale.
Selling returns 70% of the weapon price, rounded down.

| Weapon | Scrap | What it does | Where it struggles |
| --- | ---: | --- | --- |
| Rifle | 35 | An 11-damage bullet every 0.6 s, range 5. Cheap coverage. | Each shot starts with one target. |
| Machine gun | 50 | Five 5-damage bullets per second, range 4.5. Catches motorcycles. | A tank cuts each hit to 1. |
| Sniper | 65 | A 38-damage bullet every 1.8 s at the target with the most HP, range 10. | Slow against a crowd. |
| Grenade launcher | 45 | 13 damage in a radius of 1.8 every 0.95 s, range 4.75. | Armour halves the blast. |
| Artillery | 65 | 26 damage in a radius of 2.5 every 1.9 s, range 3–10. | A 0.6 s delay and up to 1.5 tiles of scatter. Bikes can move beyond the blast. |
| Flamethrower | 45 | 4 damage every 0.25 s in a 60° cone. Ignites gas. | Only reaches 3.5 tiles. |

Weapons other than Snipers aim at the enemy nearest the Core by remaining
road distance. An opening motorcycle has 12 HP. Three machine-gun hits
kill it. The same hits take just 3 HP off a tank or 15 with armour
piercing. An APC blocks up to 4 per bullet, a tank up to 8. Both take
half damage from explosions, gas and fire, rounded up.

Foot soldiers bunch up. A medic heals one nearby wounded infantryman
for 6 HP each second. Hit both with a blast. Trucks have no armour but
cost 2 Core HP if they get through, like APCs. A tank costs 3. Everything
else costs 1. Later enemies have more HP. The forecast gives exact numbers.

## Discover an effect and decide where to use it

Each of the first five clears earns 40 Scrap and a choice of two designs.
One random design out of seven is absent for the run so the same recipe
can fail to appear. If an unknown design fits an existing weapon right
now, at least one offer will work immediately. You can save a design
for later or skip the offer. A choice never selects a tower for you.

Tap a tower and **Fit**. A saved design is free to use on every compatible
weapon. There are three slots on each. Remove a dependent part first
when the part beneath it is its only source of compatibility.

| Discovery | Requires | What changes |
| --- | --- | --- |
| Armour piercing | Bullets | Bullets and their fragments ignore armour. |
| Shattering rounds | Bullets | Up to two nearby enemies within 2.5 tiles take half-power fragments. Fragments carry the same effects and cannot split again. |
| Explosive rounds | Bullets | Hits also explode for half power in a radius of 1.5. This unlocks explosion parts on guns. |
| Gas shells | Explosions | Replace each blast with a 2 s cloud. It deals one third of blast damage every 0.5 s. Fire consumes it in one burst for twice the blast damage. |
| Incendiary rounds | Projectiles | Enemies hit burn for 1 s. This unlocks fire parts. |
| Magnetic guidance | Projectiles | The shot tracks the nearest metal vehicle within 2.5 tiles of the aim point. This can save a shell from missing a bike or pull a bullet away from infantry. |
| Napalm | Fire or explosions | The ground burns for 2 s. A burning enemy or ground can ignite gas from another tower. |

Fractional damage rounds up. Burning deals 2 every 0.25 s and overlapping
fires share one timer per enemy. The Flamethrower only takes Napalm directly.
It can ignite gas from other weapons even on a run without Napalm.

**See it happen.** Open **Menu → Gas and fire** and **Gas and grenades**
on this revision. Launch wave six on each. Inspect the rifles at Y12
and Y13. Rewind and remove Gas shells from both. These are ordinary
[earned choices](lab/ignition.md), with the same budget and enemy column.
The summary compares the last wave with and without parts using the same
starting health, weapons and positions.

## When geography changes the opening

The old 23 × 13 board gave three particular sites full coverage of the
common road on [120 of 120 islands](../../docs/lab/map-variety.md).
The new generator varies width from 29 to 35 and height from 23 to 29.
It lays roads cell by cell, varies bends and approach lengths, then
grows land and rough patches. The eastern Core stays in place as a
landmark. Five layout rules constrain the roads to readable connections.

| Reproduce with | Road structure | Placement question |
| --- | --- | --- |
| `?field=3` | Switchback, one winding road | Can one weapon hit the same convoy on several passes? |
| `?field=1` | Fork, two early arrivals share a long road | Where will a close-range weapon reach both? |
| `?field=4` | Pincer, opposite shores meet only at the Core | How much do you gain by splitting the defence? |
| `?field=2` | Narrows, roads come close, separate and join late | Can you cover both well before the last bend? |
| `?field=6` | Three fronts, two staggered junctions | What gets through if you defend only the first junction? |

A field query seeds the terrain, army and draws together. To isolate
terrain in a test use `start({seed,army,draw})` and change only the first.
[Across 300 islands](islands.test.mjs), the best ready Machine gun tile
covered an average of 16 road cells on its least-covered approach on Fork,
versus 6.2 on Pincer. This measures reach. Combat needs a separate test.

**Keep open construction.** Twelve carefully chosen pads aided blind
Core stacking (11 vs 5 wins in 30). With range-aware placements the
same comparison was 12 vs 13. The restriction lost 17 of 75 distinct
high-coverage patterns. A warning when no road is in range keeps players
free to choose. The [paired tests](lab/placement.md) include examples
where either approach wins.

## Controls and reproducibility

Drag to pan, pinch or scroll to zoom, **F** to fit, **Esc** to cancel.
Select weapons with **1–6** or a foundation with **B**. Press **C** to
choose a coordinate with the keyboard. Preview, then **Enter** to commit.
**Space** launches or pauses. **Pause → Finish wave** resolves the same
20 Hz battle immediately. **Menu → Share run** records seeds and actions
in the link. Retry reproduces the island, army and draws. Restart with
new draws holds the terrain and army fixed.

Run from the repository root with project Node. In Cloud prefix each
command with `sh tools/cloud.sh`.

```bash
npm run test:field
node studies/field/lab/ignition.mjs --links
node studies/field/lab/placement.mjs
node studies/field/lab/adversary.mjs
npm run build
npm run test:field:browser
```

**Remaining risk.** In the [repeated purchase challenge](lab/adversary.md),
Rifles won 0/15 bare, 13/15 taking the first parts that fit and
14/15 with chosen combinations copied onto every gun.
A mixed defence won 13/15 fitted. These scripted results cannot measure
clarity or enjoyment. Test an eighth Rifle against a different supporting
weapon on fresh draws before changing any global damage numbers.
