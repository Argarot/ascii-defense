# When does movement save the Core?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

On [Convoy 881003](https://argarot.github.io/ascii-defense/?seed=881003),
buy Tesla, Cannon, Tesla, Cannon. At 120 seconds aim a Pressure Pump
south from cell 334. It moves the Guards and Hinges. Heavies resist.
With push, the Core enters wave eight untouched and survives with **1 HP**.
Disable only push and a Heavy and two Hinges get through in wave seven.
Six HP remain and the final Convoy wins. Push alone also loses.
Every other purchase tested at that moment fails.

Swap in Raid on the same island and stop after the same four opening
towers. Both full Pump and Pump without push finish on 10 HP. Frost
finishes on 8 HP and loses without slow. Continue buying a third pair
instead and even passing the final choice wins both armies at 20 HP.

## Change the effect, keep the receipt

On 72 islands, 881000–881071, run each army after two and three Tesla–Cannon
pairs. Use [balanced placement](brute.md), no relics and two-second shopping
checks. At the first check with 80 Scrap after the opening, make one final
purchase or leave the pad empty. Seven of 432 attempts never reached this
decision, all against Swarm. Keep the other 425. These artificial spending
stops expose close fights. They cannot estimate player win rates.

| Last choice | Wins | Wins without movement effect | Wins lost / gained by cutting it | Wins with movement alone |
| --- | ---: | ---: | ---: | ---: |
| Frost (75) | 231 | 183 | 49 / 1 | 151 |
| Pump (80) | 246 | 213 | 33 / 0 | 144 |
| Relay on first Tesla (40) | 154 | 154 | 4 / 4 | — |

Removing a movement effect preserves the purchase, site, attack and damage.
Movement alone removes damage and ordinary hit effects, including interrupting
sprints and delaying shield recovery. Later targets can change.
Leaving the pad empty won 139. Gunner won 164, Mortar 199 and Surge on the
first Tesla 155. Frost's slow decided eight wins where every other tested
purchase lost. Push did so ten times. Relay's slow never did.

- **Raid after four towers.** Frost won 40/72, its hits alone 20 and
  slow alone zero. After six towers, even passing won all 72.
- **Swarm after six towers.** Pump won 39/67, its hits alone 34 and
  Mortar 38. In 30 fights full Pump and its hits alone won while push
  alone and passing lost. Frost's slow decided 15 of its 35 wins here.

Across all scenarios, pure slow rescued 13 losses against passing and pure
push seven. Keep testing Frost and Pump as distinct placements. Test
Relay's extra jumps separately before crediting its slow.

Run `node tools/crossing-control.mjs 72 881000` on the lab revision based
on `36a1bc6`. Use `1 881003` for the exact orders and HP.
Only the [lab subclass](../../packages/harness/src/lab/removal/control.ts)
removes effects. The default battle matched all 85,719 snapshots in 18
pre-change replays.
