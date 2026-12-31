# Wreck Loom

**Try `foundry.16.16.142213` first.** Pause at 6.5 seconds in wave six. A jaw
has just fired on the south rail. Count the blue shells already crossing
the channel. In this wave seven catches clear a convoy of 39.

The question is whether a player can decide where to send captured enemies
and when to pay for a longer chain. This is an isolated pilot with two new
jaw layouts, four raiders and fifteen single-use offers. One credit buys a
pair, then one per wave buys either a permanent fitting or a 0.10-second
cycle reduction. There are no extra drops or other sources of power.

## Reading a fight

Both rails run 900 units toward the heart. The gold teeth mark the first
catch point, either 510 or 678. Each jaw catches its own leader in reach.
A Wringer fires the captive back at its followers. A Whipjack slings it
across the channel first. The narrow crossing takes eight ticks and the
wide one eighteen, at 20 Hz. Crossing carries the shell slightly toward
the heart before it starts its return trip. A late catch leaves fewer
chances to seize a second leader.

A straight shot travels 16 units per tick. Contact spends one force per
hull and carries any surplus onward. A turn checks the swept paths in
order along each shot. The next wave resets the machines. Ten heart HP
must last the full run.

- Nippers have one hull and yield one force. Fast Needles have two hull
  and yield one. Keels have three hull and yield two.
- Kites join waves four to six in groups of two, four and six. They have
  two hull and yield one. Seizing anything on their rail accelerates them
  from 6 to 16 units per tick for eight ticks. Fast jaws can pull an
  entire pack toward the heart. Keels and Kites leak two damage each.
- The cyan numbers on shells show force. Braces show a catch and stars
  show impacts. Each tower's bar fills toward its next catch.

## Decision rule

Use Wringer on a wide cut, Whipjack on a narrow one. Give Long tongs
extra weight as the rail counts diverge. Prioritise Slip clutch against
multi-hull traffic because surviving a hit shortens both waits. Favour
Salvage line against Nippers and Overwinder once wrecks are crossing.
Saw table supplies the other trajectory at a cost in catch speed.
The remaining choices compete with the plain speed purchase. The exact
scores in [pick](foundry.mjs) use the visible forecast and purchased IDs,
with first offer breaking ties.

## Pilot results

These were tuning runs on 1–32 with matching map and deal. They do not
estimate held-out performance. Every row survived both opening waves on
all 32 runs.

| Rule | Full HP after wave 1 | Wins | Full HP after wave 6 |
| --- | ---: | ---: | ---: |
| Wringer then plain | 23 | 0 | 0 |
| Whipjack then plain | 18 | 2 | 0 |
| Same starter as the informed rule, then first offer | 22 | 0 | 0 |
| Informed | 22 | 20 | 3 |
| Fixed priority with Wringer | 23 | 16 | 2 |
| Fixed priority with Whipjack | 18 | 13 | 3 |

The fixed list for this check was Long tongs, Slip clutch, Saw table,
Salvage line, Overwinder, Second casting, then plain. The separate trained
attack is the stronger check. A fixed list already won half the runs
with one starter. A held-out win rate close to the informed rule would
weaken the case for asking players to read the convoy.

The previous pilot had no Kites and a 1.05-second narrow Whipjack cycle.
Wringer plain won 8, Whipjack plain 4, always-first 8, informed 21,
and the fixed lists 18 and 20. Adding Kites made each catch help the
enemy convoy too. The final version uses a 1.10-second narrow Whipjack
cycle and revises the informed priorities. Always-first including the
Wringer opener won 1 in this version. Several inputs changed together,
so the pilot does not isolate the effect of Kites.

## Matched replays

**Wrecks as ammunition.** On `foundry.16.16.142213`, buy Wringer, plain,
Salvage line, Overwinder, Second casting and Saw table. Wave three has
ten enemies on each rail. Take Salvage line over Long tongs and Slip
clutch. The next offer includes Overwinder. Buying it raises the force
of every crossing wreck, even though the starter fires straight. The
last wave ends on 48 contacts and 32 wreck launches.

| Replace with plain on the same road and draw | Raw damage over six waves |
| --- | ---: |
| Keep all choices | 2 |
| Replace Salvage line | 19 |
| Replace Overwinder | 8 |
| Replace both | 13 |
| Replace Second casting | 11 |
| Replace Saw table | 7 |

Totals include counterfactual waves after a loss. Without Salvage line,
Overwinder raises damage from 13 to 19. With Salvage line it reduces
damage from 8 to 2. This reversal holds for this particular
sequence. It does not establish that every run needs these fittings.

**Using survivors.** On `foundry.19.19.122442`, buy Wringer, Long tongs,
Slip clutch, two plain upgrades and Saw table. The last wave has 18 Keels.
Surviving hits recharge the jaws. The last 39 enemies take 23 catches,
43 contacts and zero wreck launches. Total damage is 2. Replacing only
Long tongs gives 18, replacing only Slip clutch gives 39.

**When to pass.** The informed rule loses `foundry.21.21.141241` on the
final wave after taking Saw table in wave three. Take plain there instead
with `foundry.21.21.144241`. That one change cuts total damage from 12 to
5. Even a fully plain Whipjack survives on seeds 12 and 14. The winning
chains leave a credible reason to decline a fitting.

Replay regressions run with
`node --test studies/rosters/foundry.test.mjs` from the repository root.
The combat model is frozen for the independent comparison. Human
recognition of the catch boost and crossed shells still needs observation.

## Challenger · Wreck Loom / Anchors

The `foundry2` trial changes one rule. From wave four, a Kite at full hull
anchors itself to the rail. A grab tears it loose and knocks it back 100
units with one hull left. The jaw reloads empty. A prior shell hit breaks
the anchor. The same map, waves, deals and buying rule carry over.

On the same 32 pilot seeds the informed rule won 18 runs. Plain won none
with either starter. The fixed list won 13 with each starter. This is a
pilot comparison and does not establish how often speed alone wins on
unseen maps.

Compare `foundry2.19.19.122442` with `foundry2.19.19.122441`. Both enter
wave six with four HP and waste four grabs. Saw table lets 11 damage
through. Salvage line recycles 18 wrecks and takes zero damage. For a
win without recycling, try `foundry2.9.9.221321` and take Long tongs,
Overwinder, Hot mandrel, Saw table and Slip clutch.
