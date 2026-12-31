# Does reading the army change the purchase?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**COM.3 proposal only.** The six live families and three starting relics
remain in play. On live seeds 0–31, opening with Surge, Warhead or Cluster
then adding linked fire and basic Gunners won 96/96 each
(`node tools/crossing-arsenal.mjs 32 all`). The following comparison changes
weapons, formations and income together. Its scores cannot measure an
improvement over that live win rate.

## Proposed encounters

| Army | Threat to show on the road | Choice to test in play |
| --- | --- | --- |
| Convoy | A Heavy absorbs light rounds while faster Guards overtake it. | Charge a Cannon for impact or give a Gunner time on one body. Riveter builds consecutive hits, Tesla strips the escort's shields. |
| Swarm | Scouts and Carriers bunch behind a Drummer. A Carrier breaks into three more Scouts after the killing volley. | Pierce a straight or fire a Mortar early on a bend. Save a second position downstream for survivors. |
| Raid | Coursers sprint after two seconds untouched. Only a runner still sprinting at a visible halfway marker earns one non-recharging Guard shield. | Hit each approach before the marker or accept the shield and concentrate fire later. Show the marker and charge in the forecast before spending. |

Keep the six roles in this table. Hinge stays parked. Prioritise Gunner,
Cannon, Mortar, Laser, Press and Tesla for review. Retain the Pump as a
challenger. Its push can keep vehicles in a beam. Hold the Crawler Depot
until its upstream job justifies another unit to track.

## Paired replay

Seeds 0–15 informed revisions, 32–63 challenged them and 1000–1063 tested
sensitivity. On fresh seeds 6000–6063, run 320 orders under two placement
rules against all three populations. The table counts wins out of 64.
A colon separates one-time purchases from a repeating sequence.

| Plan fixed before the comparison | Convoy | Swarm | Raid |
| --- | ---: | ---: | ---: |
| Cannon | 45 | 0 | 0 |
| Laser + Rotary Gunner | 0 | 55 | 17 |
| Press + Press on separate approaches, then Tesla | 0 | 0 | 63 |
| Laser + Press, then Pumps, highest total among fixed plans | 0 | 44 | 40 |
| One of each in the listed script order | 0 | 25 | 0 |

Choosing the first three by army won **163/192**, including all three on
39 islands. The best fixed total was 84. No fixed policy swept more than
six islands. On seed 6000 each of the three answers won only its intended
match. Riveter + Tesla won 44 Convoys, Mortar + Rotary won 42 Swarms and
a distributed Tesla + Laser won 37 Raids. They rescued 7, 4 and 1 islands
respectively where the preferred response failed.

- **Placement.** The Press pair followed by Tesla won 8 Raids with normal
  site ranking and 63 distributed. Without the shield it won 55 and 63.
  Calling extra Scouts instead rewarded familiar crowd control.
- **Fragility.** A Press hits for 44. Raising scheduled enemy HP from
  110% to 112% took the distributed plan from 63 wins to zero. Two
  24-point blows per second won 63 at 112% and one at 121%. Changing
  cadence moved the threshold. Test recovery from an escaped runner
  before adopting either. Seed 6061 let all 264 shields form and still
  won with Laser, Press and Pumps.
- **Commitment.** Buying zero, one, two or three Gunners before repeating
  Cannon won 45, 23, 9 and 0 Convoys. The early penalty may be excessive.
  On seeds 1000–1063, waiting one wave to specialise Siege + Laser raised
  Convoy wins from 37 to 44. Waiting on Riveter dropped 24 to 16.
- **Base purchase.** With no relics, one Gunner cut mean opening Convoy
  damage from 20 to 10.1. On Swarm, an 80 Scrap Mortar cut 24 to 10.7
  and a Pump at the same cost cut it to 9.6. In Raid one Press allowed
  21.7 with normal site ranking, 12 upstream, versus 15.1 for one
  upstream Gunner. Two upstream Presses stopped the entire opening wave
  on all 64 islands. That consistency risks making Raid a solved puzzle.

## Reproduce

```sh
for split in 0 2; do
  node tools/army-trial.mjs 6000 64 ramp 60 haste review 1 "$split" shield
done | node tools/army-report.mjs
node tools/army-trial.mjs 6000 64 ramp 60 none base 1 0 shield
node tools/army-trial.mjs 6000 64 ramp 60 none base 1 2 shield raid
node tools/army-trial.mjs 6000 64 ramp 60 haste press+press:tesla 1.12 2 shield raid 3 0 twin
```

The [lab](../../packages/harness/src/lab/armies/trial.ts) reuses real islands,
movement and hits. It models prospective weapons at 20 Hz. Start with 180
Scrap. Check purchases every two seconds. A branch costs 40. Each of eight
waves offers 60 proportional kill Scrap including Carrier children. Leaks
forfeit their share. Seven wave transitions pay 20 each. Anchor one Overclock
to the first purchase. Rank ready sites by covered road centres, counting
the common path twice. Split 2 ranks the first two on opposite upstream
halves. A missing site stops purchases. No foundations, sales, XP, manual
aim, relic movement or uncertain offers. Automated wins measure viability.
Readability, pivots under pressure and fun need human play.
