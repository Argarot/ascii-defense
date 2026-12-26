# Terrain, foundations and run setup

**Design decisions · 2026-12-22 · [D68–D73](../ROADMAP.md#decisions)**

[Phase I](redesign-brief.md#reopened-or-undecided) parked the assumptions
about minted terrain, research, Core selection and Heat below. Keep the
island and cosmetic relief direction. [Phase II](one-battle.md#island-and-enemies)
sets the placement and population priorities. D100 brings a
[cell-generation test](../lab/cell-islands.md) ahead of weapon expansion.
References to minted pieces and corner sub-tiles here preserve the earlier
design. They impose no constraints on that comparison.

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

Keep the island full while leaving prime positions scarce. A tower and a relic can still compete
for the best cell overlooking two lanes. Vary usable pad density separately
from island size so a small, dense island and a larger, sparse one can
reward different builds. Keep each tower's initial footprint through
upgrades. Larger starting footprints remain an idea.

**Open idea.** Try internal corner sub-tiles to fill gaps in the projected
outline. Fill those corners even when no road reaches them. Some could
host a spawner on a connected route, always away from the Core. Others
would simply contribute terrain. Check the new perimeter against existing
entry rules and the value of hand-minted edge cells. No new collectible
piece has been agreed.

Leave exact dimensions open. Bounded variation by seed is a candidate.
Avoid adding another setup choice for now. Revisit the 90% road coverage
rule using multiple seeds, looking for empty stretches as well as playable
routes. A better silhouette alone cannot justify relaxing that rule.

## Cosmetic relief

Vary visible height enough to give the island depth. Keep range, line of
sight, relic coverage and placement independent of height. Preserve minted
cell types. The earlier elevation comparison below remains an art study.

### Foundations

A foundation opens vacant rough ground for building. Each subsequent
foundation costs more. No stacking for height or retrofitting beneath a
tower. Vary the ready and rough mix on default tiles. Preserve a useful,
visually rich island even when ideal formations are scarce. Foundation
prices and density remain open. See the [geometry study](redesign-brief.md#what-the-current-game-taught-us).

Unbuildable rivers, ponds and mountains can provide scenery. Start with
free placement in the Tilesmith. Collection and monetization are deferred.
[Possible terrain effects](redesign-brief.md#reopened-or-undecided) and
interactions with sockets depend on the direction chosen later.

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

The comparison predates cosmetic relief. Its measurements do not decide
the new art scale.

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
