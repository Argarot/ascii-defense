# The Walking Orchard

**Provisional result.** The strongest moment is seeing a kill turn into the next
firing position. The main risk is that a fixed shopping list beat my terrain rule
on the tuning maps. Keep the moving garden for playtesting. Check whether the
same picks also dominate on independent maps before investing in more parts.

## What to watch

The two roads meet at a lantern. A pot periodically plants in its own socket or
up to three sockets toward the sea. A comb shoots until a traveller reaches it
and eats it. A Mussler dying on mud or a Glass Sprat dying anywhere plants a comb
at the nearest road socket, searching toward the sea if full. Killing one
traveller on the next mud patch can move the front. A Drayshell heals on bites
and seals its grave for the wave unless the player has Shell Lime.

Watch for **which side of a gap the kill lands on**. At the narrows a comb can
cover both roads. Extra reach can kill a traveller earlier, changing where its
seed lands. A pot refills a local gap even when nothing dies. Preplant adds four
combs at dawn per purchase, filling the nearest vacancies on either side of
each pot. Each wave starts with a clean board and all purchased parts.

The informed rule starts beside the narrows. It values Bog Memory where the
narrows and mud overlap, and Shell Lime against more Drayshells than Sprats.
It pairs Pollen Sneeze with more seeds, Fire Pips with regrowth or glue, and
Forked Tongue with longer reach. Otherwise it favors Flash Bulb or Salt Stilts.
Equal scores take the earlier card. It reads only the current forecast and
the purchased IDs.

## Local tuning pilot

Seeds 1 through 32 with deal equal to seed. Each run stops at zero core HP.
The first-card comparison uses the same opening as the informed rule.

| Buying rule | Survived wave 1 | Survived wave 3 | Won | Untouched wins |
| --- | ---: | ---: | ---: | ---: |
| Outer reef, then Preplant | 32 | 27 | 0 | 0 |
| Inner haven, then Preplant | 32 | 21 | 0 | 0 |
| First offered part | 32 | 31 | 23 | 18 |
| Informed rule | 32 | 31 | 26 | 23 |
| Exploratory fixed list | 32 | 32 | 31 | 29 |

The informed rule rescued six runs and lost three that the first card won.
The fixed list starts on the reef, then takes the first available ID in
`peat pips puff lamp lime runner stilts fork gum flush plain`. This was one
of several exploratory priorities on the same tuning maps. Its one loss was
seed 20, where the informed rule took no damage. These numbers describe the
pilot only.

## Replays

Use the same number for the map and deal. Damage below is raw damage in each
wave until the run ends.

| Seed | Opening and five purchases | Damage |
| --- | --- | --- |
| 1 | `reef lamp stilts lime puff lamp` | 0 0 0 0 0 0 |
| 1 | `reef lamp stilts plain puff lamp` | 0 0 0 3 6 8 |
| 1 | `reef lamp stilts lime plain lamp` | 0 0 0 0 7 9 |
| 2 | `reef stilts stilts lamp runner stilts` | 0 0 0 0 0 1 |
| 7 | `reef lime puff puff stilts fork` | 0 0 0 0 0 11 |
| 7 | `reef lime puff puff stilts plain` | 0 0 0 0 0 0 |

On seed 1, the first offered parts lose by wave 5. In the clean replay,
Shell Lime lets fallen Drayshells seed new combs and Pollen Sneeze makes
each birth a burst. Wave 6 has 24 kills, 24 successful plantings from kills
and 44 opening bursts including dawn blooms. The counts include bursts that
find no target. Replacing Shell Lime alone cuts successful plantings from
kills to seven. Replacing Pollen Sneeze alone removes all bursts. The two
losses establish dependence within this particular line. Another line can
win the same map.

Seed 2 shows a long-range alternative with 77 cross-road darts in the last
wave and no bursts. Seed 7 punishes committing to that idea too late.
Preplant beats a final purchase of Forked Tongue there.

Run `node --test studies/rosters/garden.test.mjs` from the repository root.
The seed 1 finale reproduces all 221 captured ticks in a fresh simulation
and agrees with skipped playback. All frames of that finale were drawn in
headless Chromium. Human readability and preferences remain untested.

## Rematch with distance-dependent weather

The named export `rematch` keeps every map, army, starter and draft. From wave 2
on both roads, muddy narrows bring **spray** that halves hits up to 40 pixels
away. Dry narrows spread **dust** that halves hits beyond 40 pixels. Measure
from the firing socket or burst centre and round damage down. The opening
forecast names the weather. The skiff displays its range during combat.

The new rule of thumb starts by the mud. Favor reach, crossfire and opening
darts in spray. Favor bite bursts and pollen in dust. Seed 4 in spray wins
untouched with `haven lamp stilts puff fork lamp` and 85 cross-road darts
in wave 6. Seed 19 in dust wins untouched with
`haven pips puff pips pips lime`, six cross-road darts and 65 bursts.

One pass over the same 32 tuning pairs gave 12 wins for the first card on
the same start, 19 for the new rule and 20 for the original exploratory
fixed list. Both starts still cleared wave 1 untouched on all maps. Plain
never won. Weather reduced fixed-list wins from 31 to 20, but the list
still narrowly beat informed play. The pilot offers no evidence that the
new rule rewards reading the weather more than following a shopping list.
