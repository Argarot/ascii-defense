# Does opening a rough site save the plan?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Keep the first foundation available for the placement test.** It can unlock
a firing line that saves a specific build. On these islands it added no
uncapped wins once we could change the second weapon. There is little
evidence here for expanding the system.

On **832414, Raid**, buy Tesla on 381, pay for 425 and aim Pump east at
20 seconds, then Frost on 428 at 46 seconds. Stop at 290 Scrap. The Pump
covers ten road centres counting both routes, against eight at best on
ready ground. This won at 20 HP. The top eight ready sites all lost,
even allowing Surge. Pump on ready 409 facing south at 10 seconds plus
Surge at 58 seconds lost in wave seven after spending 310.

Try Laser instead. Ready 428 facing north won at 10 HP while all eight
rough sites lost with three guns. Frost moved to 380 on the winning run.
With continued spending all sixteen Pump sites won, so the trade-off
depends on scarcity.

## Same weapons, different ground

| Opening | Pairs | Ready wins | Rough only | Ready only |
| --- | ---: | ---: | ---: | ---: |
| Tesla, test weapon, Frost | 384 | 342 | 3 | 22 |
| Cannon, test weapon, Gunner | 288 | 225 | 2 | 53 |

Each pair holds island, army and second weapon fixed. The table shows
uncapped lists (`long`). Repeat Tesla/Cannon/Frost or Cannon/Pump/Gunner.
If free to switch the second weapon, ready sites alone won 48/48 and
46/48 matchups respectively. Paying only when coverage improves (`visible`)
gained 3 and lost 5 versus always taking the top ready site for Tesla.
Cannon gained 3 and lost 15.

With 40 Scrap beyond the three weapons (`short`), ready can add Surge
to Tesla or Pierce to Gunner while rough spends 20 on land. Tesla won
13 ready pairs and land added 5. Allowing 20 more (`both`) raised this
gain to 8. Cannon won none either way. Adding Cannon and Pump before
that decision yielded 20 ready wins, ten of which needed Pierce
and failed on rough without it. Land added one win (832409 Raid, Laser).

## Reproduce

Engine at `36a1bc6`. Each seed faces all three armies and all second
weapons, excluding Frost and Tesla from Cannon runs. Check funds every
two seconds. No relics. Rank sites and facing by [coverage](../../packages/harness/src/lab/crossingSweepArsenal.ts).
Cells use zero-based row-major indices. The table gives each side
hindsight across two sites. Later purchases can move or change timing.
These paired outcomes share islands. They cannot tell us whether players
notice the angle or value later foundations.

```sh
node tools/crossing-foundations.mjs 16 832400 tesla
node tools/crossing-foundations.mjs 16 832400 cannon
TOWERS=5 node tools/crossing-foundations.mjs 16 832400 cannon
DEPTH=8 FAMILY=pump node tools/crossing-foundations.mjs 1 832414 tesla trace
DEPTH=8 FAMILY=laser node tools/crossing-foundations.mjs 1 832414 tesla trace
```
