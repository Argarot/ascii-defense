# Default island and weapon comparisons

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

The director found the cell trial usable but too round, asked for more
terrain on screen and approved adoption. This increment draws each coast
with a shallow inlet, fits the projected corners and puts controls in a
dedicated strip. The seed defines the map independently of the viewport.

## Terrain seen at fit

Run `node tools/crossing-footprint.mjs 500` for the current camera and
islands. The [trial baseline](cell-islands.md) used the earlier coast and
camera. Both use seeds 0–499 and the same field dimensions. The new
measurement includes the 45 px control strip in the denominator. The
numerator counts visible ground, including scenic cells and roads.
The final column covers immediate and convertible construction sites.

| Field | Trial ground | Current ground | Current ready + rough |
| --- | ---: | ---: | ---: |
| iPad landscape, 884×750 | 53.09% | 67.29% | 45.17% |
| iPad portrait, 820×800 | 46.17% | 61.56% | 41.32% |
| Desktop, 1109×830 | 59.30% | 60.28% | 40.47% |

Benefits concentrate on tablets. A wide desktop still has ocean at the
sides when the full height constrains fit. There are 87.26 ready sites
within base Gunner range of a road on average. Only 4.61 are within 10%
of the best ready site's road coverage. The paths average 30.96 and
30.85 steps. A separate generation run returned 20,000 valid maps without
exhausting the retry limit. These checks cannot establish good balance.

## Three populations on the same eight islands

Run `node tools/crossing-arsenal.mjs 8 all`. Each combination of island
(seeds 0–7), population and weapon configuration gets three scripted
buying policies. D125 includes eight unbranched weapons and all twelve
branches, for 1,440 battles. The game itself chooses the population by
seed. Only the lab overrides it to isolate the effect of the formation.

The [script](../../packages/harness/src/lab/crossingSweepArsenal.ts)
checks purchases every two seconds. It buys the base weapon before saving
for an optional branch. It ranks sites by road centres, counting the shared
approach once per route. It checks all four bearings and accounts for
branch width and Prism. One policy repeats that weapon and branch and
places three relics around the first purchase if possible. Two others
follow the opener with ordinary Gunners, with or without relics.

Selected wins out of eight for the repeat policy with relics follow.
The D125 sweep reproduced the earlier results on the six branches below.

| Branch | Convoy | Swarm | Raid |
| --- | ---: | ---: | ---: |
| Mortar · Wide Burst | 0 | 8 | 8 |
| Mortar · Siege | 0 | 0 | 0 |
| Frost · Deep Chill | 0 | 8 | 8 |
| Tesla · Relay | 8 | 8 | 8 |
| Tesla · Surge | 8 | 8 | 8 |
| Missile · Cluster | 8 | 8 | 8 |
| Cannon · Base | 8 | 8 | 8 |
| Pressure Pump · Base | 0 | 8 | 8 |

The same formations expose a weakness in some repetitive builds but
leave several plausible universal strategies. Starting with Cannon and
buying only Gunners thereafter without links won two of eight Convoys.
The repeat result tests the entire plan, including free links, favourable
positions and reinvested income. It cannot establish that Cannon alone
trivialises combat. Keep this control when testing the Forge.

Kill income also differs. Clearing
everything, including every Scout released by a Carrier, pays 920 Scrap
in Convoy, 1,500 in Swarm and 1,222 in Raid before wave stipends. A
future balance pass should isolate income from enemy behaviour and compare
adaptive spending against the strongest repeated builds. Bots do not
rotate a placed tower, move relics or respond to a looming breach.

### Mixed build check

A touch-driven Chromium playthrough of C000002 at 2× started with
Relay Tesla and three relics, then bought Mortar, Laser, Missile,
Frost and Gunner in that order. All six fired. The Core finished wave
eight with 20 HP and the retry restored 180 Scrap. Tesla earned 185
of 280 kills. It was also the first tower bought, held the best site
chosen by this script and received the opening relics. Kill credit alone
cannot isolate those advantages or measure control effects.

## A deliberately predictable opponent

**Historical five-wave baseline.** Check out `5bf93ba` to reproduce
the numbers below. The present script uses the new schedules and aiming.

Run `node tools/crossing-arsenal.mjs 160`. Each policy has the same
180 starting Scrap and five waves on seeds 0–159. Start with the named
tower and branch. Every two seconds spend as soon as the next complete
purchase is affordable. Repeat the specialised tower or buy basic Gunners.
Linked plans put Ember, Overclock and Prism, in that order, beside the
first tower as space permits. No sales, foundations or subsequent moves.

The script ranks ready sites by road centres between minimum and maximum
range. It counts the shared road twice and includes the destination. It
ignores beam angles, future income, overkill and most synergies. Each number
is the count of wins from 160 trials of one policy.

| Tower | Branch | Repeat with relics | Add Gunners | Add Gunners with relics |
| --- | --- | ---: | ---: | ---: |
| Gunner | Pierce | 73 | 51 | 97 |
| Gunner | Shatter | 81 | 73 | 113 |
| Frost | Deep Chill | 43 | 147 | 152 |
| Frost | Ice Shards | 113 | 130 | 147 |
| Mortar | Siege | 114 | 89 | 151 |
| Mortar | Wide Burst | 90 | 117 | 154 |
| Tesla | Relay | 71 | 47 | 106 |
| Tesla | Surge | 95 | 55 | 106 |
| Missile | Warhead | 0 | 16 | 47 |
| Missile | Cluster | 116 | 102 | 155 |
| Laser | Focus | 124 | 82 | 145 |
| Laser | Sweep | 27 | 58 | 139 |

## What changes the decision

Repeating Cluster with starting links initially won 152 times. Reducing
Missile from 40 damage to 32 kept a splash lethal to a 16 HP scout and
brought that number to 116. Raising Tesla from 12 to 14 made its repeated
linked Relay plan improve from 31 to 71 wins while preserving the scout
breakpoint. These are provisional values.

Deep Chill wins 43 times when repeated with relics but 147 times when
followed by plain Gunners without relics. This is evidence for complementary
roles and a warning that the pair can answer almost every island. Several
other openings with links and basic Gunners reach 145 wins or more.
Warhead has the opposite problem. A single heavy strike can be wasted
on a scout. Test distinct waves and a later Warhead purchase before
recommending a seventh weapon or a uniform difficulty change.

## Stamp Press on paper

The proposed Crimp branch exposes one vehicle to one direct hit per
second. Take 12 evenly spaced vehicles with no queue. Each gun hits each
vehicle once for 3 through plate or 12 through an opening. Four equal-cost
guns deal 144. Swap one for a ready Press. At one arrival per second,
12 openings give 216 gun damage. At four per second, three give 135.

Spacing can reverse that trade. This calculation omits reloads, overkill,
the Press's own stroke and its hold. Retest those in play before drawing
conclusions about either purchase.
