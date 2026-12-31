# The Misprint Mill

The island is a strip of paper folded twice. Each traveller triggers the
stations it passes. An inkwell strikes for 2 and adds one ink. A platen
strikes for 4 plus twice the ink, wipes it off and hits each neighbour
within 66 pixels for 1. Ink caps at 32. Start with ten core HP and keep at least one through six waves.

The forecast lists the gates in travel order. The screen reverses the
middle row. `/` is a bend. The two facing pairs across the tight bend
are joined by gold stitching. Across the wider bend, carbon paper and
register pins have no reach. Splash uses physical distance, so air
bellows can reach through either fold.

Choose the centre `?` as an inkwell or a platen. On a lone ordinary sort
each layout does exactly 28 direct damage before upgrades. Ink can
disappear at a bend and dry hits can bounce off armour. Either hazard
can appear on the first issue. After each of the first five issues, one
contract buys either Steel bearings or one of three fresh specialist
parts. Bearings stack on _every_ direct hit. Spend too many contracts
setting up a clever combination and a single bad shipment can end the run.

## A rule using the forecast alone

For each choice, lay out its gates including carbon copies and corner
binders. Trace one isolated traveller of each type through that line.
The calculation lets the traveller continue through all the gates even
if it would already be dead. Add estimated splash damage, counting
0.32 neighbours plus the fraction of twin quotes, or 1.7 neighbours
with air bellows. Value each spattered ink at the current platen rate.
Weight each result by the core damage that type deals times one plus
its forecast count. Pick the largest sum, breaking ties in display order.

This rule sees neither the exact spacing nor the next deal. It can
overvalue excess damage and miss the chance to build around future
parts. A person can also reason about the order of the facing pairs.
On a run of inkwells, expect Folding nib to outgrow Split nib. Between
isolated dry platens, try Stone type and Return spring.

## Pilot

The first pilot used only maps 1 through 32, each with its matching deal.
Combat and the choice rule were frozen after that comparison. Each cell
counts runs still alive after the indicated wave.

| Purchases                               |   1 |   2 |   3 |   4 |   5 |   6 |
| --------------------------------------- | --: | --: | --: | --: | --: | --: |
| Centre inkwell and bearings             |  32 |  32 |  31 |  24 |   0 |   0 |
| Centre platen and bearings              |  32 |  31 |  30 |  16 |   0 |   0 |
| Forecast starter, then first specialist |  32 |  32 |  24 |  10 |   5 |   4 |
| Forecast rule                           |  32 |  32 |  32 |  29 |  23 |  20 |

Five forecast runs finished undamaged. Eleven of the twenty wins broke
when substituting bearings for either of at least two distinct
specialists. These substitutions show dependence in those particular
runs. They leave open how many other winning routes exist.

### Replays

Use the same number for map and deal. Each list starts with the layout.

| Map | Choice IDs in order                      | Core damage | Last issue        |
| --: | ---------------------------------------- | ----------: | ----------------- |
|   7 | `clamp mimeo etch plain mixed prick`     |           6 | 37 copied hits    |
|  16 | `clamp spring rattle corners plain blow` |           8 | 156 splash hits   |
|  19 | `clamp same plain lead chisel spring`    |           0 | 97 platen strikes |
|  29 | `clamp same etch plain varnish multiply` |           9 | 40 ink spent      |

On map 29 the upper fold joins two inkwells. Register pins make both
strike twice. With Folding nib, those two hits take a dry foe from
zero ink to one, then three. Permanent ink keeps all but one ink after
each platen. Copper mordant brings the rate to four damage per ink on the
platen hit. The wave losses are 0, 0, 0, 0, 4, 5. Substituting a
single bearings purchase produces these raw six-wave totals. For
comparison, the calculation continues even after lethal damage.

| Removed        | Core damage |
| -------------- | ----------: |
| Register pins  |          39 |
| Copper mordant |          13 |
| Permanent ink  |          21 |
| Folding nib    |          13 |

### A possible shortcut

A fixed dry-platen priority won 18 of 32. Take the first available ID in
`clamp offset lead carousel chisel spring corners same blow rattle plain`.
Lead type trades away the ink rate, then repeated dry strikes and splash
multiply the flat damage. If this stays close to the forecast rule on
fresh islands, check whether dry presses can ignore too much of the map.

Map 12 is a counterexample to the forecast rule. It took Blue carbon
over Air bellows, then lost 13 core HP. Buying the first specialist at
each turn cost just 3 HP. The dry list took no damage. On map 29 the
dry list took 23 damage and the first specialist took 33, while the
forecast rule survived with one HP.

Run `node --test studies/rosters/wildcard.test.mjs` at the project root
to reproduce the pilot comparisons and replay checks.

## Rematch opening

The separate `wildcard2` export named `rematch` replaces the first
shipment only. Two lone 28 HP sorts show the full direct hit sequence.
Three pairs of 30 HP quotes need each other's splash to finish the job.
A 25 HP scout closes the issue, using the first local wax seal or iron
folio in the original shipment if present. Both starters survived all 32
pilot maps, with up to two HP lost. The change limits exposure to the
hazards. It can cost more HP on maps where the original wave was easy.
The combat rules, offers and later shipments are unchanged.
