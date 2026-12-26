# ASCII Defence · Cell generation trial

[Cell island C000001](https://argarot.github.io/ascii-defense/?map=cells&seed=1) · [Control 000001](https://argarot.github.io/ascii-defense/?seed=1)

One game, one battle system. The temporary query selects the source of
terrain at creation. The C prefix identifies a report from the trial.
Retry repeats it. Shuffle draws another cell island. Open the normal game
link to return to the control. The same number gives different geography
across generators. It identifies an exact replay only within one version
and generator.

## Question and stop rule

Can a larger share of the fitted board be ground you can actually use,
while keeping a few exceptional positions? For this comparison aim for
median ground above 40% on all three fields, an increase in area of ready
cells that can shoot, and visible gates, junction and Core without panning.
If the island reads better but one purchase dominates, keep the contour
and revisit roads before pricing weapons. If the whole board cannot be
read or tapped, revisit framing. After player review select a generator,
remove the temporary URL choice and keep reproducible checks.

## What changes

The [control](../../packages/engine/src/crossing/island.ts) joins 5×5
pieces. A road coverage target governs the pieces that carry roads.
It says little about how much empty ocean the camera will show.

The [trial](../../packages/engine/src/crossing/cellIsland.ts) ranks
individual cells on a sloped, irregular coast inside a 19×23 grid. Keep
the connected centre. Grow the road west from an eastern Core, then
split it into two paths to different coastal entries. Walkers traverse
these in reverse. Keep the roads clear of unintended side contacts.
A branch can turn on any cell. No tile catalogue, fixed edge ports,
inactive roads or bridges enter this trial. Reserve opening sites before
growing scenery and drawing the remaining ready ground.

Both generators use a named map stream, fixed inputs independent of
the display and bounded attempts. Both output the same island structure.
Keep the camera, waves, enemies, starting budget, stat rules and controls
fixed. A generation failure names the seed rather than substituting a map.

## Evidence

Seeds 0–499. Run from the repository root.

```sh
node tools/crossing-footprint.mjs 500
node tools/crossing-sweep.mjs 500 tiles
node tools/crossing-sweep.mjs 500 cells
node tools/crossing-browser.mjs
```

The [area measurement](../../tools/crossing-footprint.mjs) counts glyphs
owned by visible ground, including roads and scenery, at the real camera's
fit scale. It excludes hidden surfaces, ocean and vertical sides. Divide by
the canvas area, excluding surrounding HUD and inspector. Floating controls
are inside that denominator. This measures map geometry before moving units
and controls obscure it. Values are means except in the median column.
Each pair reads **tiles → cells** in percent of canvas.

| Device / canvas in CSS pixels | Surface | Median surface | Ready or rough | Ready in Gunner reach |
| --- | ---: | ---: | ---: | ---: |
| 1180×820 / 884×750 | 25.33 → 53.09 | 25.51 → 53.06 | 13.77 → 33.04 | 7.37 → 13.53 |
| 820×1180 / 820×800 | 22.03 → 46.17 | 22.18 → 46.14 | 11.98 → 28.73 | 6.41 → 11.77 |
| 1440×900 / 1109×830 | 28.72 → 59.30 | 28.92 → 59.34 | 15.61 → 36.91 | 8.35 → 15.12 |

Count active road centres within four cells, excluding the Core and
counting the shared stretch once per approach. Useful ready sites
(score above zero) average 75.12 → 74.88. Sites within 90% of the best
ready score average 3.43 → 4.28. The best rough site beats every ready
site on 145 → 166 islands. A long straight, tight bend, arrival order
and shield recovery can make equal scores play differently. Coverage
alone cannot tell us whether to pay for a foundation.

| Fixed policy | Tile wins / 500 | Cell wins / 500 |
| --- | ---: | ---: |
| Three Gunners, stop spending | 0 | 0 |
| Keep buying Gunners | 341 | 218 |
| Alternate Pierce and Shatter | 384 | 271 |
| Alternate and place three relics | 477 | 429 |

The [policies](../../packages/harness/src/lab/crossingSweep.ts) rank sites
by route coverage, include the Core in their ranking and never sell or
buy foundations. They show a meaningful shift in pressure. Path A/B
mean steps fell from 31.84/31.78 to 26.43/26.53. The hull, road density,
bend distribution and exposure all changed. We cannot attribute wins to
path length alone or infer a human win rate. A separate generation-only
sweep of 20,000 consecutive seeds starting at zero found no exhaustion.
That is evidence for reliability, with no claim of universal solvability.

## What to play next

1. At fit, point out both entrances and trace the junction before spending.
   Try a site near the coast, then turn the tablet and check it again.
2. On the same C island, retry a junction opening with one purchase moved
   upstream. Compare the wave and location of the first breach, even if
   both runs win. Where would a foundation buy real firing time?
3. Shuffle. Check whether the large unused areas on one map become useful
   on another. Inspect a short and a long shared stretch. If the same
   opening wins comfortably, challenge it with a different formation.
4. Before retuning combat, compare similar path lengths and shared stretches
   across generators. Test a variant controlling route length inside the
   new coast if the added pressure persists. Record failures by seed.

## What changes the opening?

A second, exploratory test keeps **each actual island** fixed. Run the
alternating Pierce / Shatter policy without relics. In one run start with
the highest-ranked ready site. In the second, buy a foundation and place
the first gun on the highest-ranked rough site before following the same
buying rule. Both start with 180 Scrap. The extra 20 changes later purchase
timing too. This compares whole opening strategies.

To reproduce with the [buying policy](../../packages/harness/src/lab/crossingSweep.ts),
rank both terrains by the same count of route centres in base range
(including Core, counting each approach, ties in cell order). Inject
`foundation` and `build` at tick zero before the first `buy()` on the
rough arm only. Use seeds 0–499. No sales or additional foundations.

| Generator | Ready wins | Rough wins | Only ready wins | Only rough wins |
| --- | ---: | ---: | ---: | ---: |
| Tiles | 384 | 384 | 27 | 27 |
| Cells | 271 | 260 | 36 | 25 |

The cell sample has **61 reversals** behind a difference of 11 wins.
Two playtest leads show why the shape of a position matters.

| Island | First ready site, final HP | First foundation site, final HP |
| --- | --- | --- |
| [C000001](https://argarot.github.io/ascii-defense/?map=cells&seed=1) | E13, 0 | E12, 12 |
| [C000006](https://argarot.github.io/ascii-defense/?map=cells&seed=6) | L14, 16 | I11, 0 |

These are fixed-policy outcomes. A human who places relics or buys differently
can change both results. Use the two openings to inspect what each first gun
can reach and what the extra cost delays.

**Pressure diagnostic.** Group the 500 cell islands by the mean length of
their two active paths. The ready opening won 95/255 below 26 steps,
124/183 from 26 to below 31, and 52/62 at 31 or above. Only 23 of the 500
tile islands fell in the first group. The thresholds are exploratory.
This association suggests testing road exposure inside the larger silhouette
before changing the budget. The samples also differ in their shared stretches.
