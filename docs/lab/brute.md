# Can one fixed shopping list beat every army?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Tesla → Cannon → Frost (TCF)** won 1,014 of 1,024 fresh natural
matchups on game revision `6d37d5c`. Check funds every two game seconds
from tick zero. Place each tower where it covers the most road centres
on the worse-covered route. Break ties by total coverage, then board
order. Count the shared road for each route and exclude the Core.
This uses ready land and no relics, branches, foundations, sales,
rotation, forecasts or Forge. Only cash controls purchase timing.
Directional challengers pick their initial facing by total coverage.

## Playable seeds

The app accepts up to six digits. Reproduce the fresh set with
`node tools/crossing-brute.mjs replication 1024 837000`.
Each island faces every army. **All** counts maps won against all three.
**Natural** keeps only the army generated for that seed. These overlap.

| TCF variant | Convoy | Swarm | Raid | All | Natural | Wins / 3,072 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Regular | 1,001 | 1,018 | 1,024 | 998 | 1,014 | 3,043 |
| Exact path length in range | 1,000 | 1,015 | 1,024 | 994 | 1,009 | 3,039 |
| Stop after ten purchases | 999 | 1,016 | 1,024 | 994 | 1,014 | 3,039 |
| Nearest junction, every 10s, stop at eight | 966 | 884 | 1,024 | 856 | 958 | 2,874 |

Regular TCF averaged 14.8 towers, 1,460.3 Scrap spent, 1,202.8 from
kills and 17.8/20 HP across wins and losses. In 3,030 of 3,043 wins
the Core took **no damage from wave six onwards**. Stopping at ten
cost four wins and left 49.2 game seconds on average without further
input on wins. Keep this script as a control. Test whether a late wave
rewards a change of plan before adding raw power through the Forge.

**Counterexample.** On `?seed=837125` (Convoy), regular TCF holds full
HP through wave four, drops to 4 in wave five and loses in wave seven.
The same site rule and cadence using only Cannon finishes at full HP.
Run `node tools/crossing-brute.mjs trace-subsets 1 837125 convoy`.
Trace columns show HP at wave changes and the end, then
`tick/family@cell=kills` at 20 Hz.

## Search and falsification

Run `node tools/crossing-brute.mjs` with each argument list below.
These checks plus replication total 66,464 battles, excluding spot replays.
The [policies](../../packages/harness/src/lab/brute/plans.ts) share the
[real battle runner](../../packages/harness/src/lab/brute/policy.ts).
All counts are scripted outcomes. They cannot measure how a player
will read the map or whether the strategy is enjoyable.

| Arguments | Finding |
| --- | --- |
| `starter 32`, `exploit 32`, `target 224 32` | TCF went 96/96, then lost five Convoys and one Swarm on seeds 32–255. |
| `pairs 32` | Across 64 ordered loops ranked by total coverage, Cannon then Frost led with 93/96. Tesla spam won 91/96. |
| `triples 8 24` | Seven of 512 ordered loops swept this small sample. All seven included Cannon, six included Pump. |
| `fours hard` | No four-buy list swept 16 development problem maps. Tested 128 loops starting with Tesla or Cannon, using both centre counts and continuous lengths in range. The best five all lost Convoy and Swarm on seed 176. |

The following **headless-only** diagnostics use seeds outside the
six-digit range. They exercise the same generator and engine.

| Arguments | Finding |
| --- | --- |
| `finalists 256 1000000` | All twelve qualifiers and controls won at least 702/768. Ten swept Raid. Tesla spam alone took 237/256 natural matchups. TCF won 757/768, with 510 perfect defences. |
| `subsets 128 1000000` | Removing Cannon from TCF cut Convoy wins from 126 to 53. Removing Frost cut Swarm from 126 to 101. Removing Tesla cut Convoy from 126 to 110. Each change also shifts cost and timing. |
| `sensitivity 128 1000000` | Even always taking the second-best available site won 372/384. Buying only at wave starts won 368/384. |
| `finalists scarce 2000000` | Of 4,096 islands, take the 64 with the fewest sites in Tesla range of a junction on a shared road of ≤7 steps. TCF beat all three armies on 55/64. Tesla alone managed 20/64. |
| `triples 1 1000016 convoy` | Every finalist lost here. Eight other triples cleared it, led by Gunner → Tesla → Cannon at 12 HP. |
