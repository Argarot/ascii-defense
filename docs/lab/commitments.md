# What is worth buying twice?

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
Without the links, no solo tower ever won. The linked script reserves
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
