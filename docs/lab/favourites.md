# Is a different offer a reason to change weapons?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Usually the player can keep a favourite.** In 187 winning hands, 181
could win with Iris as the recipient. Switching could save six more
fights. Its effect was clearer in Core damage. Choosing the family as
well as the assembly could preserve full health in 34 extra fights.

## Every legal response to the same offer

This is a ceiling measured with hindsight. Replay the same island, army,
timing and first purchases. Change only the first drop. Each of the two
alternative offers contains two casings and two payloads. Try all four
assemblies on all 32 recipients. Compare an order that makes ordinary
copies of that recipient at the same point. One salvage opportunity,
free fitting on every copy, no starting links or paid upgrades.

Start with Tesla and Gunner. As in the [earlier study](forge-joint.md),
repeat Lens if cash reaches its price before the first recovery. Buy
only the selected family from then on. No player knows these outcomes in
advance. The score for a fixed family assumes perfect assembly choice,
except in the first-parts column.

| Final hull and shield scale | Army | Iris with first parts | Best Iris | Best of 32 | Flawless with Iris | Flawless with any | Median winning families |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1.5× | Convoy | 46 | 56 | 59 | 35 | 51 | 9 |
| 1.5× | Swarm | 46 | 61 | 64 | 43 | 61 | 26 |
| 1.5× | Raid | 64 | 64 | 64 | 64 | 64 | 31 |
| 2× | Convoy | 26 | 41 | 52 | 19 | 32 | 4 |
| 2× | Swarm | 34 | 56 | 64 | 39 | 58 | 21 |
| 2× | Raid | 59 | 64 | 64 | 60 | 64 | 28 |

Each row has 64 hands on 32 maps. Medians exclude hands where no family
could win. At the original pressure, 93 of 96 map and army pairs had
a solution for both hands. In 27 of those, each hand had at least one
winning family that lost with the other hand even with its best recipe.
Yet all 93 also had a common winner. Iris was one on 88 pairs. Protect
unusual combinations while challenging the easiest repeatable option.

Increasing final pressure from 1.5× to 2× pushed all-family wins from
187 to 180 and Iris from 181 to 161. Every Raid still had an Iris answer.
Convoy lost seven more hands entirely. Raising everyone's HP hits
different armies very unevenly.

Restricting the post-offer choice to the eight live families gave
184 winning hands at 1.5×, with Cannon covering 178. This is a subset
of the experimental runs, still using the same opener and model. It
cannot estimate live battle difficulty. The additional two dozen weapons
only saved three more fights under these conditions.

## Reproduce

The 32 maps start at 71000. Each faces all three armies with pack
variants. Pair the first drops from the map seed and seed plus 80000.
Use the first seed's kill threshold for both hands. Assert identical
assembly ticks across responses. Each pressure runs 27,648 battles
including the ordinary control shared by both hands. Tests use the
[updated Missile logic](https://github.com/Argarot/ascii-defense/pull/485).

```sh
node tools/crossing-favourites.mjs 32 71000 1.5 > /tmp/fav15.ndjson
node tools/crossing-favourites.mjs report /tmp/fav15.ndjson
node tools/crossing-favourites.mjs 32 71000 2 > /tmp/fav20.ndjson
node tools/crossing-favourites.mjs report /tmp/fav20.ndjson
```
