# Should a Lantern signal a convoy sprint?

**Keep this rule in the lab.** Moving one purchase upstream solved the
new threat too reliably. On fresh fields, that shortcut kept 30 wins while
the existing [informed player](player.md) fell from 23 to 15. The informed
player reads the army and offers but has no instruction about the new signal.
Human learning speed remains untested.

## Experiment

Use [generation four](../forge.mjs) Direct fit. On waves 4–6, an untouched
Lantern reaching seven tiles of progress accelerates every other raider
within four tiles of its progress on either road. Each raider can receive
the boost once. It lasts for the rest of the wave. Earlier pilots delaying
one road or shifting escorts at tile 12 did little to the ranked strategy.
The [probe](cadence.mjs) changes orders in memory. Public replays retain
ordinary rules.

Each panel has 32 matched starts. Army equals island plus 320 and draw
equals island plus 512. Hold the first three waves fixed within each
strategy. Count all six-wave wins, including damaged finishes.

| Strategy | Pilot base | ×1.8 | ×2.15 | Fresh base | ×1.8 | ×2.15 |
|---|---:|---:|---:|---:|---:|---:|
| Ranked [manifest](manifest.mjs) | 30 | 26 | 22 | 30 | 26 | 23 |
| Same list, fourth purchase upstream | 29 | 25 | 24 | 30 | 30 | 29 |
| Informed | 26 | 25 | 21 | 23 | 15 | 13 |
| Escapement only, greatest road coverage, catalogue part order | 24 | 16 | 13 | 18 | 13 | 9 |
| Informed purchases, decline all discoveries | 4 | 2 | 2 | 4 | 1 | 1 |

The ×1.8 pilot gained one ranked win and lost five, against one lost
informed win. Fresh fields reversed the advantage. The ranked list lost
four, informed lost eight, and neither gained any.

**Counterexample.** Island 25001, army 25321, draw 25513. With the
same Escapement and Yokes, the ranked list ended at 7 HP ordinarily
and died in the ×1.8 experiment. Move the fourth purchase to cover the
opening seven tiles on both roads. The adjusted list finished on 10 HP
ordinarily and 7 HP with the sprint.

From the repository root, run the pilot and confirmation.

```sh
sh tools/cloud.sh node studies/workshop/lab/cadence.mjs 32 23001
sh tools/cloud.sh node studies/workshop/lab/cadence.mjs 32 25001
```
