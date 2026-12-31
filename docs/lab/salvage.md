# When can a defence recover?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Use survival to waves two and four as a control when testing parts.**
Keep the offers uncertain. Swarm supplies more kill income than Convoy.
Rolling for salvage on every kill gave it an earlier second invention too.
With wave-based offers the median Swarm defence had seven towers by
90 seconds against Convoy's six. Standardising the offer times still
leaves different incomes, threats and rates of survival. The acquisition
rule for play remains open.

Each army faced the same 64 islands and offers. Both schedules gave
**144 wins in 192 battles** with a second chance, up from 132 with
one. Adding that chance rescued twelve losses and cost no wins under
either schedule. The first kill-based offer arrived at a median of 18 seconds
in every army. Moving only that offer to 30 seconds changed no final HP.

| Per army | Convoy | Swarm | Raid |
| --- | ---: | ---: | ---: |
| Kills / total Scrap with no leaks, including starting funds | 154 / 1,240 | 472 / 1,820 | 280 / 1,542 |
| Median time to second offer by kills, among recipients | 104 s | 54 s | 77 s |
| Second offer by kills received by 90 s / by battle end | 21 / 53 | 64 / 64 | 53 / 64 |
| Second wave-based offer received at 90 s | 63 | 63 | 64 |
| Second offer received in a drought by battle end | 18 | 58 | 59 |
| Wins with no inventions | 0 | 21 | 61 |
| Wins taking the first pair automatically on wave two | 11 | 48 | 63 |
| Wins choosing once on wave two or by kills | 16 | 53 | 63 |
| Wins choosing twice by kills when available | 22 | 58 | 64 |
| Wins choosing on waves two and four when reached | 23 | 57 | 64 |

Hold the first offer at 30 seconds. Changing only the second trigger
reversed two results. **Convoy 62011** needed 57 kills but fell at 41.
Fitting Contact + Pitch to Tesla at 90 seconds saved it with 5 HP and
17 Gunners. **Swarm 65002** won with 14 HP when Tesla earned Final + Wake
at 52 seconds. Waiting until 90 lost. Spending future Scrap on Teslas
instead of Gunners recovered that battle with 4 HP. Across all wave-based
pairs, switching purchases saved six and cost seven. Waiting until 90 also
reduced perfect Swarm wins from 47 to 37 with continued Gunner purchases.

Neither offer contained Dust on 49 islands. With wave-based offers and
continued Gunner purchases, fitting Tesla as well raised Convoy wins
from 11 to 14, Swarm from 39 to 42 and Raid from 48 to 49. Another chance
helped even when the favourite never came. Holding purchases fixed tests
access and timing. It leaves variety across battles unproven.

## Matched test

Run `node tools/crossing-salvage.mjs` for 2,112 battles. The raw rows go
to `node_modules/.cache/lab/crossing-salvage.json`. Use the Forge model
at `50ab275` with the scheduled offer check. Reuse both held sets
from the [Forge study](../../tools/crossing-forge-study.mjs), islands
62000–62031 and 65000–65031.
Each island supplies one offer stream shared across all three armies.
Keep the variant packs and 1.5× final pressure. Open with Tesla and Gunner,
then keep buying Gunners on balanced ready sites every two seconds. All
fits are free. Skip relics, branches, foundations and sales.

Check salvage on the same buying ticks. Roll from kill four at 12% per
kill and again from 28 kills after the first success. The drought uses
1.8%. The alternative earns the same offers by surviving to wave two
(30 seconds) and optionally wave four (90 seconds). Fit the first to all
Gunners, the second to Tesla. The mixed comparison uses 30 seconds then
the original second kill threshold without rerolling or resetting it.
Prefer Handoff then Triad, otherwise the first casing other than Ice.
Prefer Dust then Pitch, otherwise the first
filling. No offer reveals the next one. Switching purchases to Tesla from
the second offer is a separate test.
