# What earns a place in the Forge?

> **Historical experiment.** The recommendation below predates
> [D134–135](../ROADMAP.md#decisions). It describes this set of offers.
> It cannot settle whether a pivot is desirable or establish a balance
> problem for the next design. Use the [design roster](../PRD.md#design-roster)
> for new work. The four linked panels preserve their original assumptions.

**Try four finished inventions with one optional follow-up.** Let a player
mark a trait they want to see again and keep building their first invention
if the follow-up looks worse. Keep paid specialisations available when
the offer misses. Test this on paper before building inventory, a second
currency or an assembly screen.

This is a recommendation for [#493](https://github.com/Argarot/ascii-defense/issues/493).
The old build previewed the three starting relics. The studies
use the combat and lab rules at [158194b](https://github.com/Argarot/ascii-defense/commit/158194ba98a043165085b6874277dbd3fc8d0e32).
No balance or discovery change follows automatically.

## Can someone win by ignoring the decision?

**Yes, twice.** On 24 islands we matched each purchase order against
Convoy, Swarm and Raid. These are 72 encounters sharing 24 maps. Only
one army per island occurs naturally. Read each row against its own
control. The experimental Forge adds weapons, modifies enemies and
increases final pressure.

| Test | Finding | Decision |
| --- | --- | --- |
| [Junction attack in the game](overnight-adversary.md) | Tesla, then one Cannon, then only Tesla won 65/72. Swarm held it to 18/24. Buy that Cannon only for Convoy and the same player wins **70/72**, including 23/24 natural battles. | Keep this one-question strategy as a control. The next design must reward a decision beyond identifying Convoy. |
| [Experimental Forge](overnight-inventions.md) | A player could always take Grip + Dust on Repeater. It was legal in both hands and won **71/72** with 65 flawless. Choosing Iris when Glass appeared also won 71/72 with 60 flawless. | Changing the scripted purchase 72 times yielded one extra win and one extra loss. |
| [All twelve paid branches](overnight-upgrades.md) | On 82621 Warhead beat Convoy at 8 HP and lost to Swarm. Cluster lost to Convoy and beat Swarm at 15 HP. Only Missile reversed sibling wins on the same roads. Shatter gained zero and lost five against a second Gunner behind Tesla. | Preserve the choice between concentrated and area damage. Retest Shatter without Tesla before cutting it. Watch the price of waiting for a copy. |
| [All lab combinations](overnight-recipes.md) | 32 base hosts and 12 specialisations × 24 triggers × 24 payloads give **25,344** fits. Staged contacts activated 25,176. Seven host/trigger pairs block the other 168 without links or sales. | Filter provably impossible fits. Explain when a trigger needs another tower. Check the actual hit before advertising a bonus. |

**Take away both favourites.** In the [follow-up](overnight-adversary.md)
we withheld Glass and Dust. Always buying Repeater with Grip + Gas
won 70/72 against 40/72 with fitting switched off. The recipe saved
21 Convoys and nine Swarms without losing a win. Grip + Skip was legal
on all three hands and won 68/72 on the same roads. This is the design
risk. Recipes can be powerful while the next purchase stays obvious.
Test a situation in which enemy spacing breaks the burst before growing
the pool. Do not pool the three hands as independent observations.

A release can still make an attack worse. Against one fresh Guard,
Shatter removed 24 combined hull and shield points alone, 20 with Static + Stitch and 52
with Static + Drain. Stitch leaves a mark that later attacks can use.
Measure the next hit before pruning it. In the no-link lab Siege hits at
least 2.2 cells away and Near needs at most two. Recheck that exclusion
if a blast modifier becomes available.

## Two ways out of the same breach

**Convoy 82600, experimental rules.** Place Tesla on 478 and Gunner on
476 for 175 of 180 Scrap. No starting links. At 20.30 seconds the tenth
kill leaves 41. At the next shop check, 22 seconds, there are 14 kills,
55 Scrap and 20 HP. Both menus offer the same four pairs. Learn one for
a family, fit each copy for free. Both candidate weapons cost 90. The
first purchase lands at 52 seconds on 428. Both take damage at 54.8.

| Decision | Glass available | Glass withheld |
| --- | --- | --- |
| What to notice | Light escorts can carry a delayed blast. | A burst can strike the same armoured body twice. |
| What to earn | Combine Glass with Skip or choose that finished pair for Iris. Mark Dust for later. | Static replaces Glass. Combine Grip with Dust or choose that finished pair for Repeater. |
| Next purchase | Iris on 428, then Iris on 432 at 78 seconds. | Repeater on 428, then Repeater on 474 at 78 seconds. |
| What to pursue | At 90 seconds put Triad + Dust on the original Gunner. Buy Gunner on 474 and keep adding them. Finish with 15 Gunners, two Iris and Tesla at **13 HP**. | Keep the first plan. Eleven Repeaters finish at **5 HP**. Switching to the offered Static + Gas on Tesla loses at 205.2 seconds. |
| Where it breaks | Ignoring the second offer loses at 118.35 seconds. The fresh Triad + Gas Gunner loses at 204.05. | Putting the same Grip + Dust on Iris loses at 118.35 seconds. Yet on 82616 that swap saves a loss at 6 HP. |

This example was selected for contrast. Across 24 Convoys after Glass,
banking Dust and switching to Gunner won 22 against 11 with a fresh
Gunner offer. Just repeating Iris won 23. Against that simpler option
the switch gained one and lost two. Seven Convoys rewarded matching both
recipes to their respective weapons so strongly that **both** swaps lost.
That demonstrates a weapon interaction. Always taking Repeater was
still available.

## The decision worth testing with people

The blind designer proposed a rotating supply truck, one shipment of
warning and an emergency weapon. Keep the advance warning. Withholding
base weapons could manufacture variety by denying the rescue a player
already saw. A finished offer can instead show what firing condition to
watch for and let the player follow a trait into wave four.

**Strongest alternative.** Let players keep a spare part and combine it
later. They may discover a use for Dust that they would skim past on a
card. The original 432 matched comparisons with predetermined choices
produced identical battle results between parts and finished cards. They
cannot measure recognition, delight or reading time. Comparing two cards
with four possible assemblies would also confound access with interface.

**What comes out.** Try removing the compulsory assembly step and the
inventory. Keep a family blueprint for the run. Test a single choice per
copy between its ordinary branch and an earned fit. The strongest cost
is losing an interesting combination of both. First match free fitting
across layouts. Only then compare a 40 Scrap fee in both. Keep tower
availability, enemies, clock and price fixed within each comparison.

**Cheapest next test.** Give four familiar players the two hands above.
Counterbalance which layout and which hand they see first. Repeat with
the layouts exchanged. Pause the battle clock during the offer, so
simulation time spent choosing is zero. Record real seconds away from
the board, first predicted trigger, chosen recipient and next purchase.
Then show the next threat and ask where they would respond. Keep assembly
if at least three players independently explain and use a useful pairing
they missed on cards without missing the rescue. Otherwise start with
finished offers. This is a proposed screen test. No human timings have
been measured.

## Reproduce the historical study

Use [81865dc](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0) for exact reproduction.
On that revision run `npm run lab:overnight` from the root, or pass panel names after
`--` to select `recipes`, `adversary`, `upgrades` or `inventions`.
Logs and a status file go under `out/overnight/`. Use the
[overnight procedure](../workflow/overnight.md) for new studies. Each linked report gives
assumptions, counterexamples and commands. These islands are now known
cases. Confirm a revised strategy on fresh roads before claiming it
generalises.
