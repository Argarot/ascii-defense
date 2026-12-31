# What makes a draft worth reading?

[Play all four trials](https://argarot.github.io/ascii-defense/rosters/) ·
[Run codes and controls](../../studies/rosters/README.md) ·
[All measured lines](../../studies/rosters/evidence/results.csv) ·
[Matched counts](../../studies/rosters/evidence/summary.json)

**Play [Wreck Loom with anchors](https://argarot.github.io/ascii-defense/rosters/#foundry2.3001.4004.114233) first.**
The faster-jaws shortcut disappeared on the new maps. The revised rule
preserved every one of the 23 clean informed runs, though it also cost
27 ordinary wins. Keep this version in playtest. Check whether players
recognise when to damage a Kite before grabbing it. If they miss it,
improve that cue before adding parts.

For a different direction, try [the revised Mill](https://argarot.github.io/ascii-defense/rosters/#wildcard2.3001.4006.222433).
Its folds change which stations can double or copy. The blind list came
close on survival but finished untouched on only 34 runs against 84 for
the informed rule. Try the shorter first shipment in a human test.
Keep both systems experimental.

## What survived the first challenge

Wins in 128 matched runs per original roster. The first-offer player uses
the informed starter and always takes the first specialist. The fixed
list chooses its own single starter. Plain counts cases where **at least
one** starting layout survives all six waves with ordinary reinforcement.
That generously gives the plain player hindsight over the opening.

| Trial | Plain | First offer | Fixed list | Informed | Informed, full HP | Informed wins depending on two parts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Orchard | 0 | 73 | **112** | 79 | 67 | 26 |
| Tidewire | 0 | 10 | 44 | **65** | 7 | 45 |
| Wreck Loom | 24 | 35 | 67 | **82** | 11 | 32 |
| Mill | 0 | 0 | 42 | **91** | 42 | 30 |

All four had a plain layout that survived wave two on every field. By wave
four those counts were 8, 80, 88 and 80 respectively. A lethal opening
for one Mill starter deserves separate attention below. The 24 plain
Loom wins came from only three maps, each repeated with eight draws.

| Trial | Informed alone vs first | First alone | Informed alone vs fixed | Fixed alone | Maps where a different draw changed survival |
| --- | ---: | ---: | ---: | ---: | ---: |
| Orchard | 23 | 17 | 1 | **34** | 16 of 16 |
| Tidewire | 59 | 4 | 39 | 18 | 16 of 16 |
| Wreck Loom | 52 | 5 | 29 | 14 | 12 of 16 |
| Mill | 91 | 0 | 56 | 7 | 15 of 16 |

**The exploit.** Start the Orchard on Outer reef. Take Fire pips, Flash
bulb, Bog memory, Pollen sneeze, Salt stilts, Tar gum, Strawberry runner,
High tide, then Preplant, in that priority order. Never read the forecast.
This list won 112 times and kept full HP 99 times. On the same map and
draw [the informed player died on wave four](https://argarot.github.io/ascii-defense/rosters/#garden.1001.2002.1313)
while [the list kept all ten HP](https://argarot.github.io/ascii-defense/rosters/#garden.1001.2002.121223).
Only Orchard triggered the predeclared warning. Winning with commitment
is fine. The problem here is how consistently ignoring new information pays.

**When a strategy emerges.** For every informed win replace one purchased
part with the standard reinforcement. Keep every other choice and the
enemy schedule. The last column of the first table counts wins that
became losses when either of at least two distinct part IDs was removed
individually. Counting only the first three drafts gives 20, 34, 22
and 25 wins respectively. These are necessary picks within the recorded
line. They do not establish that every winning line requires them.
No specialist appeared in every informed win of any roster.
See [the replacement results and selected wave traces](../../studies/rosters/evidence/insights.json).

## Two combinations to try

**Wreck Loom, island 1003, draw 2007.** Use a Whipjack to fire a captive
across the channel. Salvage line turns each kill into a projectile on
the other rail. Overwinder adds force on each crossing. Keep Second
casting, Long tongs and the final quicker cycle. Replace each missing
part with another ordinary cycle improvement. In the full combination,
three catches and 36 relayed wrecks cleared 39 raiders in the last wave.

| Recorded run | Core damage over six waves | Final catches | Final relays |
| --- | ---: | ---: | ---: |
| [Both parts](https://argarot.github.io/ascii-defense/rosters/#foundry.1003.2007.232114) | **0** | 3 | 36 |
| [Salvage only](https://argarot.github.io/ascii-defense/rosters/#foundry.1003.2007.232144) | 3 | 8 | 31 |
| [Overwinder only](https://argarot.github.io/ascii-defense/rosters/#foundry.1003.2007.242114) | 3 | 14 | 0 |
| [Neither](https://argarot.github.io/ascii-defense/rosters/#foundry.1003.2007.242144) | 3 | 22 | 0 |

This is a real optional payoff. All four plans survived. Neither part on
its own saved HP, and both together made the entire run clean.

**Mill, island 1010, draw 2005.** Locking chase started the build.
Blue carbon then copied inkwells across the tight fold and Folding nib
let ink accumulate faster. The [full line](https://argarot.github.io/ascii-defense/rosters/#wildcard.1010.2005.113131)
held six HP with Flying type and Air bellows. Substituting bearings
[for Blue carbon](https://argarot.github.io/ascii-defense/rosters/#wildcard.1010.2005.11413),
[for Folding nib](https://argarot.github.io/ascii-defense/rosters/#wildcard.1010.2005.11343)
or [for both](https://argarot.github.io/ascii-defense/rosters/#wildcard.1010.2005.11443)
ended the run on wave five. This comparison shows survival dependence.
The fifth-wave deaths cannot be compared as six-wave damage totals.

## What could any player have done?

The [choice tree](../../studies/rosters/evidence/trees.json) enumerates
every starter and every continuation on maps 1001–1002 crossed with draws
2001–2002. A loss counts for every remaining hypothetical suffix. These
are possible lists with perfect hindsight. None of the 16 roster and deal
combinations was completely unwinnable. Some starts were already doomed.

- In Tidewire, South winding had **zero** winning continuations among 1,024
  on each of these four cases. On map 1001, draw 2001, Twin tide had 33
  and North winding had 59. [South fell on wave four](https://argarot.github.io/ascii-defense/rosters/#circuit.1001.2001.3213).
  [Change just the opening](https://argarot.github.io/ascii-defense/rosters/#circuit.1001.2001.121322)
  to save it. South still [won on another map](https://argarot.github.io/ascii-defense/rosters/#circuit.1014.2006.333333).
  Consider letting a later part reroute the winding. This is a proposal.
- In the Loom, 1,662 of 2,048 lists won on 1001/2001 and only 57 won on
  1002/2001. On that second field Wringer had no winning continuation.
  Maps vary terrain and army together. This difference alone cannot
  identify the cause.
- In the Mill, 10–18 of 32 possible three-pick prefixes still had at
  least one win in reach, depending on the case. On each field at least
  one decision could close off every win by the first earned draft.

## One revision, then another blind challenge

After the first comparison we froze its results. Three teams tried one
rule change apiece, using their original pilots. We trained a fresh
attacker on each revised pilot. Then both versions faced the same **24
new fields × 12 new draws**, 288 comparisons per roster. No tuning on
these inputs. Both editions remain selectable with **Try revised rules**
and **Original rules**. The switch keeps the map, draw and recorded picks.

| Trial | Original informed | Revised informed | Gained / lost | Old fixed list on original | Same list on revision | New fixed list on revision |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Orchard | 219 | 130 | 7 / 96 | 280 | **163** | 141 |
| Wreck Loom | 157 | **130** | 0 / 27 | 113 | 82 | 84 |
| Mill | 195 | **191** | 16 / 20 | 80 | 78 | 175 |

- **[Orchard weather](https://argarot.github.io/ascii-defense/rosters/#garden2.3001.4005.233332).**
  From wave two spray halves nearby hits and dust halves distant hits.
  The original informed purchases won only 55 times under this rule.
  Reading the forecast and adjusting purchases recovered many wins.
  The old list still beat that player 163 to 130. Reject weather as a fix
  for the exploit. Keep the living front for further work.
- **[Loom anchors](https://argarot.github.io/ascii-defense/rosters/#foundry2.3001.4004.114233).**
  A full-health Kite escapes its first grab, wasting the cycle. Any earlier
  hit breaks the anchor. Ordinary upgrades dropped from one field in 24
  to none. The informed player won 66 times when the retrained list lost.
  The reverse happened 20 times. All 23 clean runs remained clean.
  The cost was 27 lost victories. Check whether players can see that
  one hit changes the next catch.
- **[Mill opening](https://argarot.github.io/ascii-defense/rosters/#wildcard2.1007.2001.2).**
  A short shipment teaches lone targets, pairs and splash. On known maps
  1007 and 1008 the centre platen took 10 damage on wave one before a
  single part could drop. It now takes two. Neither edition had an opening
  death on the new 24 maps, so that sample alone cannot demonstrate a
  general improvement. Replaying the original purchases on the revision
  gained zero wins and lost three. The 16 wins gained and 20 lost in the
  table include changes in the players' choices.
  The new fixed list won 175. The old one won only
  78 on the same edition. One weak opponent can flatter a design.

Use `npm run lab:rematch` to regenerate the [paired second panel](../../studies/rosters/evidence/rematch.csv)
and [counts and priorities](../../studies/rosters/evidence/rematch.json).
The `originalPicks` column in the summary replays the original policy's
purchases under the revised rules. The reverse is `revisedPicks`.
For these comparisons the policy can specify the remaining choices even
after its own simulation dies. Replay codes always stop at actual defeat.

## The question

An ordinary opening should work. Spending the next five chances only on
standard reinforcement should rarely last. A surprising combination may
carry the whole defence. It should take judgement to recognise it. A
committed player can win without pivoting, and a run can end in defeat.

These are six-wave prototypes. Start with ten Core HP. Choose a layout
and take one of three parts or the ordinary reinforcement after each
surviving wave. The trials spend one opportunity each time. There is no
gold price to confound the comparison. All choices persist until the run
ends. In the browser, rewind a pick to try an alternative for free.

## Four different ways to grow

| Prototype | What changes during combat | How to challenge it |
| --- | --- | --- |
| [The Walking Orchard](../../studies/rosters/garden.md) | Pots grow firing positions. Enemy deaths can move the garden upstream. Some enemies eat the plants and seal the soil. | Can one sequence of regrowth and bursts ignore the mud and channel? |
| [Tidewire](../../studies/rosters/circuit.md) | A finite charge travels between a lance and a bell. Wireworms steal it. Parts can convert theft into power, spend leftovers or cross to another road. | Does an automatic priority list survive a changed mix of worms and armoured traffic? |
| [Wreck Loom](../../studies/rosters/foundry.md) | The jaws turn raiders into ammunition. A kill can feed a new shot across the cut. Frequent catches wake fast Kites. | Can a player always buy a quicker cycle or always collect the same chain? |
| [The Misprint Mill](../../studies/rosters/wildcard.md) | Ink accumulates on a folded road before a platen spends it. Seals shed ink at bends. Adjacent folds allow copies and splash. | Can dry strikes bypass the whole ink economy? |

## Reproduce and challenge

Run `npm run lab:rosters` at the repository root. The gameplay and
[comparison plan](../../studies/rosters/BRIEF.md) were frozen at
`6570dbd` on top of `bd24be2`. Four owners tuned independently on
maps 1–32 with the draw seed matching the map. Their individual notes
above describe those pilots. The [earlier two-pad study](../../studies/forge-screen/README.md)
asked about kill credit and contributes no runs here.

The [adversary](../../studies/rosters/attack.md) searched up to 78
priorities per roster on the pilots. Its [saved list](../../studies/rosters/evidence/plans.json)
always takes the same starter and buys the highest available option,
ignoring the map, forecast and previous buys. The informed rule sees the
current choices, previous picks and forecast. It has no access to future
draws. It is a heuristic. Its losses can reflect mistakes in that rule.

Each roster faces 16 new map seeds crossed with eight new draw seeds.
Maps change terrain and enemy schedules together. The 128 combinations
reuse these inputs and are correlated. A deal is generated by that
prototype's rules. There is no common pool across games. Compare decisions
within a roster. Differences between games can reflect difficulty alone.
An untouched Core is a strict measure of a clean run. It cannot establish
how powerful or satisfying a build feels. No human preference, win rate
in the main game, optimal policy or long-run rarity follows from this test.
