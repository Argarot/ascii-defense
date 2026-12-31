# A late Convoy decision

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Headless experiment only.** Try showing a player which approach will
carry the late column. Following it sometimes rescues a fight. The same
timing barely troubles Swarm or Raid, and the crowd rewards a different
fixed order. Keep this as a stress test.

## Equal bounty, different escorts

Play maps 376000–376095 against all three armies without relics. Repeat
Tesla, Cannon, Frost on ready sites favouring coverage of both roads.
The last column also buys Deep Chill for every Frost from kill 10.

| Convoy on 96 islands | Cycle wins | With Deep Chill |
| --- | ---: | ---: |
| Ordinary schedule | 96 | 96 |
| Halve entry offsets in waves seven and eight | 93 | 96 |
| Also delay alternate members of each seventh-wave file by 28.5 s | 67 | 88 |
| Also send the last three waves down one road | 41 | 83 |
| Change only the escorts in the ordinary schedule | 78 | 92 |
| Changed escorts, both timing changes, both roads | 10 | 65 |
| Changed escorts, both timing changes, one road | 1 | 35 |

In waves six to eight replace the first Guard and every third one after
it with a Drummer. Both carry 64 combined hull and shield, pay 5 Scrap
and cost 2 Core HP on breach. The Drummer trades the shield for speed
and a pulse. Leave at least three ticks between entries per road when
combining arrivals. No HP multiplier or new enemy trait. The timing and
single road without escort changes still let the basic cycle win 94
Swarms and 95 Raids.

## One offer, two roads

The [six-tower order](commitments.md#can-one-shopping-list-ignore-every-army)
is another control. Alternate Tesla Surge and Frost Ice Shards without
links or Forge. Under the lab's balanced site ranking it won 252/256
ordinary Convoys on these islands. Replaying the two concentrated
approaches cut that to **92/512**. Continuing to buy the same alternating
pair won 230/512. The crossing and escort changes can punish the habit of
stopping early. A different blind order below still beats the adaptive
response on wins, so this layout alone cannot settle the design.

Play the last Convoy twice on each of 256 unseen maps, 377000–377255.
Change only which road takes waves six to eight. Start with the same
cycle and wait for kill 81, four beyond the enemies through wave five.
Draw two casings and two fillings. Prefer crowd effects with triggers
the column can supply. Fit Cannon for impact, Frost for marks, narrow
payloads or less reliable triggers. Buy only more copies of that family.
Rank new sites by covered cells of the forecast road. Start paying for
Deep Chill at the same kill, including existing Frost. The 15 runs
missing the offer remain in the results.

| Plan against 512 columns | Wins | Mean kill Scrap |
| --- | ---: | ---: |
| Plain cycle | 13 | 744 |
| Cycle with Deep Chill from kill 10 | 218 | 846 |
| Follow the offer and forecast, Deep Chill, invention disabled | 197 | 815 |
| Fit the invention, skip Deep Chill | 350 | 830 |
| Fit and buy Deep Chill | 418 | 854 |
| Same, favour balanced coverage | 388 | 849 |
| Same, favour total coverage | 404 | 849 |
| Same, cover the other approach | 338 | 837 |
| Always fit and repeat Cannon on balanced sites, same parts and Deep Chill | 411 | 854 |
| Repeat Tesla, experimental Pendulum, Frost with Deep Chill from kill 10, no Forge | 442 | 868 |

**Placement.** Compared with balanced sites, following the road saved
37 battles and lost seven. On 16 maps it won both road variants where
following the wrong road lost both. No map did the reverse.
To isolate the cell, stop after one new copy. In 457 comparisons with
different sites and identical purchases, upgrades and times, following
the road saved 59 and lost six. On 377027, move the last Frost with
outbound and shear between cells 354 and 313. The first cell won on
road one with 4 HP, the second on road two with 12. Both swaps lost.

**Parts.** Deal a second set with seed +100000 and the same threshold.
Across both deals, choosing the family won 836/1024 against 804 for
always repeating Cannon on the forecast road. Group by island and that
is 37 maps better, 12 worse. In 216 earned comparisons the intended
family changed. Exchange recipients and repeat orders on each deal,
keeping the actual pieces. Only three comparisons changed the winner
in both predicted directions. On 377008, road one, ice with embers on
Cannon and glass with pitch on Frost each finished at 20 HP. Exchanging
the families lost both. Keeping the original purchase cycle instead and
changing only which family was fitted gave six such reversals and one
opposite.

**Timing.** Moving both the invention and Deep Chill one wave earlier
won 462. Moving both one wave later won 354. Charging 20 per fit at the
original gate won 392. Earlier access also changes spending. This test
cannot isolate discovery timing from upgrades.

**Challenge.** Try every repeating triple in the eight live families
without discoveries, plus Deep Chill versions from kill 10. Rank the
681 plans on eight maps from 375500, check the top 16 on 48 from 375600
and replay two finalists on the 256 test maps. Frost, Cannon, Missile
with Deep Chill won 371/512 Convoys, 488 Swarms and 490 Raids. The other
armies use the same timing and flank without changing escorts. The
experimental Pendulum cycle above still beats the late response against
Convoy. Challenge that machine before adding more parts.

Only the repeated-order search used Missile. Rerunning `repeat 256`
with the impact-position fix at `8e395f7` reproduced both finalists
and every reported score.

Run from the repository root with Node 22+. The [script](../../tools/crossing-encounter.mjs)
uses the [experimental Forge](../../packages/harness/src/lab/forge/trial.ts)
at 20 Hz. It checks spending every two seconds. No sales, foundations or
manual intervention. Simulation cannot tell us whether players can read
the concentrated column.

```sh
node tools/crossing-encounter.mjs sweep 96
node tools/crossing-encounter.mjs holdout 256
node tools/crossing-encounter.mjs one 256
node tools/crossing-encounter.mjs repeat 256
node tools/crossing-encounter.mjs alternate 256
```
