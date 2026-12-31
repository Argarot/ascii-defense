# What is worth buying twice?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

Do upgrades still earn a place if families can evolve in the Forge?
Use the current game as a baseline. A win alone hides how much spare
money a plan leaves. Compare **the least Scrap the script had to spend**.

On 96 islands facing all three armies, the best branch plan cost less
than every base-only plan in **265 of 288** fights without relics, and
**277 of 288** with them. The median winning cost fell from 375 to 305
and 300 to 190 respectively. This uses hindsight to pick the best of
twenty fixed lists for each fight. A player can easily make worse choices.

The most consequential purchase may already be free. On **113/288**
fights a single tower with its starting relics could finish the battle.
One did so against Convoy, 30 against Swarm and 82 against Raid.
Without the links, no solo tower ever won. The linked script tries to reserve
three neighbouring sites around its first weapon, so this includes the
benefit or cost of moving the opener. Do not attribute the entire
difference to the buff numbers.

| Family | Unique cheapest in family, no links | With links |
| --- | ---: | ---: |
| Gunner, Pierce, Shatter | 61 / 96 / 0 | 53 / 194 / 0 |
| Frost, Deep, Shards | 15 / 3 / 129 | 8 / 0 / 137 |
| Mortar, Siege, Wide | 1 / 0 / 49 | 4 / 0 / 172 |
| Tesla, Relay, Surge | 144 / 39 / 97 | 71 / 57 / 75 |
| Missile, Warhead, Cluster | 0 / 0 / 65 | 8 / 4 / 253 |
| Laser, Focus, Sweep | 0 / 36 / 16 | 6 / 39 / 149 |

Counts exclude ties and losses. Cannon and Pressure Pump have no forks.
Tesla shows why removing every branch now would lose a useful choice.
Test Shatter, Siege and Deep separately as support or specialist purchases
before folding anything into crafting. None of these scripts can follow
a Siege purchase with a cheap crowd clearer. Frost Shards and Tesla Surge
alone were cheapest or tied across all families in 170 and 93 linked
cases. Replacing every branch with payloads could just move that pattern
to the Forge.

## Reproduce

Game revision `6d37d5c`, before the Missile tracking fix.
From the repository root with the lab tools installed, run

```sh
node tools/crossing-commitments.mjs 96 31000 > /tmp/receipts.ndjson
node tools/crossing-commitments.mjs report /tmp/receipts.ndjson
```

For a single family, set `FAMILY=missile` before both commands.
The full sweep ran 75,659 real battles. For each map, army and link policy,
rank legal sites and facing with the existing arsenal script. Test buying
one weapon, then its upgrade if applicable, then another weapon and so on.
Each test plays from the start with normal income. A spending ceiling
applies across all waves. A winning list can end with a base weapon still
waiting for its upgrade. Stop at the first winning prefix or when the
script cannot afford or place the next item before defeat. Later purchases
can change targeting and kill income, so a larger budget need not win.
These comparisons do not identify the globally cheapest defence or
estimate human win rates.

## Can one shopping list ignore every army?

**Alternate Tesla Surge and Frost Ice Shards three times, then stop.**
On 128 fresh islands (927000–927127), this 810 Scrap order won **384/384**
with starting links available and **383/384** without using them. Both
won all 128 naturally drawn matchups. The one loss was Convoy on 927124,
a Raid island. In a follow-up, adding a seventh tower and upgrading it
to Surge at 210 seconds still lost. With links, 380 wins kept full HP.
Its median last purchase was at 160 game seconds, leaving about 75 seconds
with no further orders and a median 732 Scrap in hand at victory.

| Fixed order | Scrap | Wins without links | With links |
| --- | ---: | ---: | ---: |
| Two pairs | 540 | 320 | 380 |
| Two pairs and a base Frost | 615 | 350 | 381 |
| Three pairs | 810 | 383 | 384 |

Each column covers the same 384 fights. Island **927000** draws Convoy.
Without links, two pairs fell with 634 Scrap left. Adding a base Frost
saved the Core at 4 HP. The third complete pair left it at 20 HP.

**Browser reproduction.** On [island 927000](https://argarot.github.io/ascii-defense/?seed=927000)
we clicked these purchases at 2× without using the relics. Place the
first Tesla and upgrade it before launch. Finish each upgrade before
buying the next tower. Centre the first pair on the shared approach,
then fill the nearby sites shown here. The final upgrade registered at
172.6 game seconds. Victory came at 236.65 seconds with full Core health
and 430 Scrap left. Timing and site choice still matter.

![Six towers cover the shared road on wave six, with all relics still in the tray](six-towers.png)

The script reads the roads to rank ready sites, counting the shared
stretch twice. It checks funds every two seconds and finishes each
upgrade before the next build. No army, enemy, health or Forge input
guides those choices. The link policy places up to three relics around
the opener and leaves them there. Purchase times come from accepted
build and specialisation commands in the battle log.

**Separate check on 853000–853127.** Read the army once. Repeat Surge for
Convoy or Ice Shards for either other army. With a ceiling of 620 Scrap
(four Surge or five Shards) this won 378/384 without links and 384/384
with them. The linked script last spent at a median 116 seconds.
Repeating those families without branches under the same ceiling won
239 and 345.

We tried eight sequences on the first 24 of these islands. With links,
two alternating pairs won 72/72. Two Surge then two Shards won 70/72.
The fresh sample above exposed four losses for two pairs, all on swapped
armies. Keep the three-pair control in future Forge comparisons. A recipe
winning 100% here would only match a list that ignores discoveries.

Reproduce on the engine at `50ab275`, after the Missile fix. Without an
explicit list, `holdout` runs the army rule with and without its ceiling
and upgrades. T buys Surge, F buys Ice Shards and lowercase buys the
base weapon. A supplied list stops at its end.

```sh
node tools/crossing-commitments.mjs holdout 128 853000 > /tmp/repeat.ndjson
node tools/crossing-commitments.mjs report /tmp/repeat.ndjson
node tools/crossing-commitments.mjs holdout 24 853000 TFTF TTFF TTFT TFTT FTFT TFFTf TFTFf TTFFf > /tmp/pilot.ndjson
node tools/crossing-commitments.mjs report /tmp/pilot.ndjson
node tools/crossing-commitments.mjs holdout 128 927000 TFTF TFTFf TFTFTF > /tmp/fixed.ndjson
node tools/crossing-commitments.mjs report /tmp/fixed.ndjson
```
