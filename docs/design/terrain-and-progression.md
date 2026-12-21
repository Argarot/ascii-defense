# Terrain, foundations and run setup

**Design decisions · 2026-12-21 · [D68–D72](../ROADMAP.md#decisions)**

These rules describe the intended game. The [running game and opt-in
prototype](../PRD.md) remain unchanged. Implementation is [on hold](../HANDOFF.md).

## The island

Use irregular islands as the standard. A rectangle can still be a good
fit. Favour connected arrangements that put useful ground in view at the
[default camera angle](visual-direction.md#camera-and-map-size). Judge the
footprint against a common reference view. Changing monitors, panning or
adjusting the angle must leave the logical map alone.

Keep the Core on the east and keep the eastern side free of spawners.
This preserves the direction of play and limits how many fronts the
generator has to validate. Preserve whole 5×5 minted tiles and their
existing edge connections. Give default tiles a fixed weight and no
minimum share. As more eligible copies enter the [pool](tiles-and-ground.md#standard-generation-and-the-editor),
they can displace more defaults. A seed can still draw zero minted tiles.

Aim for generous buildable space. A tower and a relic can still compete
for the best cell overlooking two lanes. Vary usable pad density separately
from island size so a small, dense island and a larger, sparse one can
reward different builds. Keep each tower's initial footprint through
upgrades. Larger starting footprints remain an idea.

**Explore next.** Try internal corner sub-tiles to fill gaps in the projected
outline. Fill those corners even when no road reaches them. Some could
host a spawner on a connected route, always away from the Core. Others
would simply contribute terrain. Check the new perimeter against existing
entry rules and the value of hand-minted edge cells. No new collectible
piece has been agreed.

Leave exact dimensions open. Bounded variation by seed is a candidate.
Avoid adding another setup choice for now. Revisit the 90% road coverage
rule using multiple seeds, looking for empty stretches as well as playable
routes. A better silhouette alone cannot justify relaxing that rule.

## Three elevations

Roll a new height field for each run, including on minted tiles. Preserve
authored cell types and connections. Use local variation from cell to cell.
Roads always occupy the lowest level. The three levels are a gameplay
choice. The vertical distance drawn between levels is still open.

Relics ignore elevation. A cross reaches its four orthogonal neighbours
even if the relic is on a ridge and the recipient is below. Other shapes,
additive stacking and [imprint capacity](tiles-and-ground.md#an-imprint-stays-with-the-cell)
keep their existing design rules.

### Foundations

Build only on vacant ground. Never lift a tower by retrofitting a foundation
under it. Apply the three-level cap to every raise.

| Vacant site before construction | Result of one foundation |
| --- | --- |
| Rough ground | Opens the site for building at its existing elevation |
| Ordinary buildable ground | Raises it by one level |
| Existing foundation | Raises it by one more level, up to the cap |

For example, rough ground at level 1 takes one foundation to become
buildable at level 1, another to reach level 2 and a third to reach level 3.
An ordinary level 1 cell can reach level 3 in two. Whether to charge more
for later foundations or require adjacency remains open.

**Unresolved interaction.** Can a foundation go on a socketed cell? Does
an imprint count as occupancy even after its tower is sold? Decide whether
construction preserves sockets, filled slots and their effects before
specifying build order or pricing. Do not assume a foundation clears an
imprint, creates another slot or lets a player move an imprint.

### Next discussion

Take the same low road and compare a direct-fire tower and an arcing tower
at all three heights. First keep the intervening cells low, then add one
ridge between tower and road. Compare how many road cells are in range
and how many can actually be hit. Decide which towers need a clear line
of sight, which benefit most from height and whether raising the tower
always helps. The risk is making the highest position the automatic answer
when every target is downhill. The camera hiding a unit is a separate issue.

## What the visual study measured

[Three versus five levels](references/elevation.png) used one staged
island, terrain noise field, road network, tower layout, set of relics and
moment in the wave. The camera used the 22° turn and linked tilt. These
counts measure road centres visible after drawing terrain, before units.
They say nothing about targeting, difficulty or frame rate.

| Levels | Rise per level | Total rise | Road centres visible |
| --- | --- | --- | --- |
| 3 | 10 px | 20 px | 114 of 124 |
| 5 | 5 px | 20 px | 109 of 124 |
| 5 | 10 px | 40 px | 81 of 124 |

Three levels keep a single foundation meaningful and make neighbouring
heights easier to read. **Try 15 px per level** next, giving 30 px total
rise. Compare the same bend with the 10 px version. The study predates
the revised rough-ground rule and did not test 15 px.

The [outline study](references/island-outlines.png) moved four whole tiles
on a 24-tile island. Three approach lengths changed. Both islands retained
600 cells and the same tower and relic positions. When fitted separately
to a 16:9 frame, visible cell tops covered 35.1% of the rectangle's frame
and 48.6% of the stepped island's frame. At equal scale in a centred
1440 × 810 view, 501 versus 552 cell centres remained visible. With the
camera shifted east to include the Core, the counts were 489 versus 529.
Both measures include unbuildable cells. This single example supports
exploring the shape, without establishing a generation threshold.

## Progression and Core choices

Make early runs rewarding with little grind. Give long-term players a
deeper shared research tree with meaningful power gains and more ways to
shape a run. Unlock Core components through permanent research to introduce
choices gradually. Keep one research tree across Cores.

The central component sets base rules. Candidate identities include
stronger towers, faster mining, a one-life defence or increased Scrap.
Limit effects on generation so the player's minted collection stays useful.
The exact roster and relationship to earlier Core designs remain open.

Keep optional challenges distinct from neutral rule changes. **Heat** uses
optional penalties on Hard only, unlocked by beating Hard. Higher Heat
increases score and shifts collectible drop odds towards rarer items.
Low or zero Heat favours common drops. Keep the formula, component list
and exact rewards open. Hard is the discussion name pending alignment
with the existing difficulty names.
