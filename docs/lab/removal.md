# What breaks if we simplify the battle?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

This [system review](../design/system-review.md) uses the live eight-weapon
battle at `36a1bc6`. No tuning. The default game still grants the three
display relics. The experiments leave them unused except in a labelled
comparison. The Forge component model is separate.

## The easiest way around the game

Spend every two seconds at the nearest free site to the first road
junction. Ignore range, leaks, individual enemies, upgrades, paid sites
and starting relics. On Convoy alternate Tesla and Cannon, starting with
Tesla. Otherwise repeat Tesla. This requires a single decision.

| Order | Convoy | Swarm | Raid | All matchups | Natural army |
| --- | ---: | ---: | ---: | ---: | ---: |
| Repeat Tesla | 140 | 242 | 256 | 638/768 | 217/256 |
| Alternate | 256 | 191 | 256 | 703/768 | 234/256 |
| Choose by army | 256 | 242 | 256 | **754/768** | **253/256** |

We developed the rule on 824000–824063 and froze it before testing
835000–835255. On those fresh islands it averaged 12.7 towers, won
flawlessly 537 times and beat all three armies on 242 islands. The
natural column counts just the matchup the player would get on each
island. These outcomes overlap. On 835031, switching to Cannon every
other purchase saved Convoy at 17 HP. Against Swarm on the same roads,
the same switch turned a 17 HP win into a loss on wave four.

- **Geography matters.** On the first 64 islands, stacking Tesla nearest
  the Core won 88/192. Using the junction won 167. Ranking sites by road
  coverage won 180. All three variants used the same purchase rule.
- **Income helps explain the result.** Reserving every wave payment
  reduced the 167 to 118 and alternating from 170 to 132. Neither gained
  any wins. Even with those payments withheld and a six-tower stop, both
  orders still won all 64 Raids. A flat income cut would hit other armies
  while leaving this bypass intact.

Run `node tools/crossing-blind.mjs` for the five site rules. Append
`transfer` for fresh islands, `835031` to trace one island or `income`
for the spending comparison. The same scripts reproduced the results
before and after the engine refactor.

## Where cuts hurt

Each cell below counts wins out of 72 held-out fights. The two numbers
give the results with an army-specific order and with hindsight. The
420 Scrap stop deliberately puts orders under pressure. The last column
uses the historical free gifts under that same stop.

| Exclude | Normal spending | Stop at 420 | Stop at 420 with links |
| --- | ---: | ---: | ---: |
| Nothing | 69 / 72 | 47 / 51 | 67 / 72 |
| Frost | 69 / 72 | 25 / 31 | 61 / 72 |
| Pump | 69 / 72 | 47 / 51 | 67 / 72 |
| Both | 69 / 72 | 16 / 24 | 61 / 71 |
| All upgrades | 70 / 71 | 32 / 44 | 56 / 63 |
| Both towers and all upgrades | 69 / 71 | 0 / 2 | 30 / 44 |

These are 120,672 simulated battles across three conditions. The
unrestricted and capped panels used the combat code from `36a1bc6`.
The links run used the extracted control methods. All 2,514 orders
rechecked on the first two capped islands matched the original exactly.
One extra army-specific win after cutting branches can reflect selection
on eight islands. It does not establish that upgrades make the game worse.

**Follow-through for the lead**

- Keep starting links parked. They mask pressure and make it harder to
  see which choices players need. The comparison includes the cells
  occupied by relics and the change in site selection.
- Challenge universal slow separately from delayed rescue. [Frost and
  Pump](control.md) each saved otherwise losing positions. Cut Relay's
  incidental slow first in an isolated comparison, retaining its jumps.
  Its slow cost four wins and saved four. The whole Relay branch was
  the sole winning opener among its siblings and base in 14/576
  unrestricted comparisons. Removing the entire branch conflates the two.
- Keep the first [foundation](foundations.md) provisional. It opens
  distinct angles even when changing weapons would also have worked.
- Keep paid specialisation under review. On Convoy 821021 after two
  Tesla Surges, 425 Scrap buys Deep Chill on 362. This was the only win
  among ten follow-ups at four sites each. Buying Deep first on the
  same three sites lost. Run `node tools/crossing-commitment.mjs 1 821021`.
- **Counterexample to a hasty cut.** Opening with Siege instead of base
  Mortar gained zero wins and lost 163 across 576 unrestricted comparisons.
  On 821275, after two Surges and Deep Chill, Siege on Mortar 478 east
  survived with 1 HP where both alternatives lost. Wide Burst on a
  different site, 406 south, held all 20 while Siege lost. This deliberately sought-out
  exception shows why a committed player and a fresh planner need
  separate tests. Run `node tools/crossing-commitment.mjs siege`.

**Benchmark for later use.** Follow the [current schedule](../ROADMAP.md#the-next-session).
Can two battles against the same army reward different
plans for a reason visible before purchase? Try breaking the junction
strategy without granting a new tool. Play the two approaches in reverse
order on a second island. Ask players to predict a breach, choose a
purchase and describe what changed. Replayability and clarity still
need human evidence.

## Run the comparison

```sh
npm run test:design
npm run lab:design -- run --train=8 --test=24 --start=821000 --out=node_modules/.cache/lab/live.json
npm run lab:design -- report node_modules/.cache/lab/live.json
npm run lab:design -- report node_modules/.cache/lab/live.json --drop=frost,pump,upgrades
```

Repeat with `--cap=420`, then with `--cap=420 --links`, writing to
separate files. A cap stops purchases. The player must earn every Scrap.
The links policy fits up to three starting relics around the opener,
which can change its site and displace later weapons. The lab never
changes a player's save or the rules on Pages.

- Each of 32 islands faces Convoy, Raid and Swarm. Choose one fixed order
  on the first eight islands. Score it on the remaining 24. Compare a buyer
  who knows the army and chooses from three separately trained orders.
  The best possible result **within this search** sees the outcomes
  before choosing. It is a ceiling, never a real buyer.
- Rank by training wins, flawless wins, surviving HP, lower spend on wins
  and finally plan order. Report gains and losses separately. Seventy-two
  validation fights share 24 islands. These are scripted comparisons,
  not estimates of player win rates.
- Cross all 20 purchases with all 20 repeats, including pure repeats.
  Also let each repeat buy one cheap Gunner after the first copy. For
  example, `cannon>tesla*` buys one Cannon and repeats Tesla. All 419
  orders check cash every two seconds, pay for a requested branch before
  the next tower and rank ready sites by road coverage. No sales,
  reaction to leaks, paid land or mid-wave rotation.
- For a cut, remove all plans requesting it, including unfunded intentions.
  Pick again on training data. The other plans make exactly the same
  decisions regardless of what else they could buy. Removing Gunner
  also removes the 19 extra orders. The search has no other inserted
  support. A change to enemy behaviour or weapon rules needs fresh runs.
- The branch table changes only the first order, then repeats each base
  family in turn. Count the funded choices, gains and losses against
  skipping the branch, and cases when every sibling and base lost.
  Site and purchase timing can change. For a true same-receipt test
  see [movement](control.md). For paid sites see [foundations](foundations.md).

The fast checks guard the comparison method and replay integrity. They
should continue to pass when a deliberate change breaks a winning strategy.
