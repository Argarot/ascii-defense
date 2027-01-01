# Who benefits from a smaller armoury?

**Keep Rotating for the next playtest.** Four starters, four specialists
and one heavy gave the scout-driven plan 21 different leading pairs across
60 cases. Full produced 15 and Discovery 20. Rotating kept 39 of the scout
plan's 41 Full wins and added five. The strongest objection comes from
the mixed plan. Restricting its choices lost three wins and reduced its
leading combinations from 12 to eight.

[Play the collapse on wave 15][collapse] or [try the same defence with one free refit][rescue].
Launch the wave in each. Both start on 15 HP. The only difference is the
Shotgun on K15.

## Confirmation on unseen islands

Each cell gives **wins out of 60** and mean Core HP, including losses.
These are 60 matched cases, with each island used against three armies.
Interpret these as results for 20 islands and six automated policies.

| Armoury | Skip | Commit | Adapt | Save | Pivot | Machine guns |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full | 4 / 0.7 | 51 / 11.6 | 41 / 9.2 | 38 / 7.9 | 50 / 11.3 | 43 / 9.6 |
| Rotating | 1 / 0.02 | 48 / 11.3 | 44 / 10.0 | 39 / 8.2 | 48 / 11.3 | 43 / 9.8 |
| Discovery | 1 / 0.2 | 50 / 11.4 | 42 / 9.2 | 37 / 8.4 | 49 / 11.1 | 43 / 9.8 |

In the next table the first number counts losses turned into wins, the
second counts wins lost. The comparison runs from the first policy to
the second on the same cases. Equal win totals can hide reversals.

| Change | Full | Rotating | Discovery |
| --- | ---: | ---: | ---: |
| Skip to commit | +47 −0 | +47 −0 | +49 −0 |
| Commit to adapt | +2 −12 | +4 −8 | +1 −9 |
| Adapt to save | +1 −4 | +1 −6 | +0 −5 |
| Commit to pivot | +1 −2 | +2 −2 | +0 −1 |
| Commit to Machine guns | +2 −10 | +3 −8 | +1 −8 |

- **Components matter.** The bare mixed defence always cleared the first
  five waves. In Rotating it averaged 10.4 clears. Its one win left one HP
  on Fork 61021, army 62016, draw 63051. With parts, the same shopping
  list won 48 times. The scout plan fitted 7.3 distinct parts on average
  and used at least one discovery across different families in every case.
  Explosive and Shattering rounds were fitted together and both active
  in 17 scout campaigns. Gas shells with Incendiary rounds met that test
  in zero. In the pivot plan the counts were 25 and three.
- **Specialists have a cost.** Saving from wave eight bought a heavy in
  45, 49 and 50 runs respectively. Rotating savers spent 581 Scrap on
  average against 625 for the scout plan, including deaths while saving.
  See [equal-cost forks](economy.md) for what a heavy adds once affordable.
- **Repetition remains strong.** The same Machine gun order won 43 times
  in each mode. In Rotating it beat the scout plan on five cases and lost
  six in return. The scout plan changed both shopping and fittings, so
  these results do not isolate the value of reading the forecast.
- **Geometry remains the largest warning.** Every fitted plan won all
  12 Switchback cases in each mode. On Pincer, Rotating Machine guns won
  three, the scout plan four and the mixed plan six. Test a player on
  each shape before raising pressure across all maps. Check whether
  splitting fire between approaches feels like a solvable placement choice.

In Full, Arc coils led damage for the scout plan in 21 cases. Rotating
had eight different leaders, with Grenade launchers first in 21. Discovery
also had eight but Grenade launchers led 27 times. The extra blueprint
picks gave no clear advantage here. In play, watch whether someone spots
what the shop is missing before planning a purchase. A failure to notice
could outweigh the modest gain in measured variety.

## When to abandon a plan

In Rotating, two compatible parts completed a recipe in 50 runs. Following
that first recipe changed the winner only four times. The two reversals
below used the same earned parts on both sides of each comparison.

- On Three fronts 61019, army 62021, draw 63047, **Burst fire** joined
  Armour piercing before wave 10. Four more Machine guns replaced the
  planned Grenade launcher, Rifle, Acid sprayer and Rifle. Total spending
  rose from 615 to 640. Both entered the last wave untouched.
  [The switch](https://argarot.github.io/ascii-defense/#arsenal/pivot)
  finished on 15 HP and
  [the original plan](https://argarot.github.io/ascii-defense/#arsenal/commit)
  lost.
- On Pincer 61010, army 62020, draw 63031, **Corrosive mix** joined Twin
  charge before wave 10. Three extra Artillery pieces cost the same as
  the Rifle, Machine gun, Grenade launcher and Sniper they displaced.
  Both spent 630. The switch lost and the mixed defence finished on 8 HP.

Changing just the draw on the Full panel never made the losing policy
the sole winner on the other draw. Remaining HP favoured different
policies in **three of 60** pairs. On 61011 against army 62015,
draw 63035 finished 15 to 0 for commitment over pivot. Draw 64035
finished 2 to 8. A good reason to pivot exists in some runs. There is
little evidence for always following the first pair.

### One Shotgun saves the Core

[Run the original][collapse] and [compare K15][rescue]. In the extra
draw on Narrows 61005, army 62012, draw 64017, the pivot kept buying
Shotguns after finding Burst fire and Armour piercing. Eight enemies
escaped on wave 15. The unchanged mixed plan kept all 15 HP. To isolate
one decision, return to the losing plan just before launch. Remove Burst
fire from K15 and fit Explosive rounds, keeping Armour piercing and
Shattering rounds. Kills went from 31 to 37 and the Core survived on
3 HP. No Scrap changed hands. Removing Burst fire alone failed. Swapping
those parts on any one of the other six Shotguns also failed. This was
a selected position after observing the loss, separate from the policy
scores. Both links were checked by decoding and replaying the actions.

## Audit the results

[Campaign records](campaign.csv) contain the 1,080 main and 120 extra
campaigns. They reached 16,616 waves, of which 9,935 needed separate
battle resolutions. Extra draws have blanks for the four policies that
were not run. A zero means the Core fell. The last wave is the last one
attempted. The fit count is the number of distinct parts used across
the run. A blank heavy purchase or recipe wave means it never happened.
The two largest contributors are listed in damage order where each
contributed at least 10%. Pair counts ignore their order.

```sh
node studies/arsenal/lab/campaign.mjs --confirm --rows | node studies/arsenal/lab/evidence.mjs
node studies/arsenal/lab/campaign.mjs --example full pivot 61005 62012 64017 shotgun burst explosive
```

## Decision before combat

Test whether restricting access creates different effective builds without
making the announced opposition impossible to answer. Keep a restricted
mode in consideration if its forecast player fields a wider spread of main
damage dealers and can still convert most wins from full access. Prefer full
access if taking options away mainly costs wins and produces the same few
builds. Reject an automatic recommendation when all plans lose or all win.
Health, wave reached and exact decisions can explain that result. They cannot
stand in for fresh player observation.

Run only the Arsenal weapons, drops, enemies and equipment checked in
[harness.mjs](harness.mjs). That includes the rifle, machine gun, grenade
launcher and flamethrower, nine specialist weapons, three heavies, 24
components, seven opponents and ten modifications. Check generated orders,
shop, fallback and earned choices before combat. Exclude paid branches,
relics and every parked or legacy weapon and enemy. No forced cards or
mutated towers. Pilot on five islands, one of each layout, each against the
three army themes. Calibrate here. Then freeze the orders for twenty fresh
islands, four per layout, crossed with the three themes. Match seed, army
and draw across policies and modes. A draw matches the source of randomness.
Cards shown can change with previous choices and weapon availability.

## Policies

- **Skip** and **commit** place the same mixed battery on the same ready
  cells through their common waves. Buy a rifle, machine gun and grenade
  launcher, then favour shotgun or sniper, acid or grenades and further
  bullet and blast support. One skips every part. The other prefers bullet
  combinations, armour penetration and burst fire and refits free of charge.
- **Pivot** follows commit until two earned parts can form a recipe. Reroute
  all new purchases to that delivery method. Keep existing towers, prefer
  the pair when fitting them and count the price of the foregone purchase.
  Check gains and losses against commit within opportunities.
- **Adapt** rates the next purchase using the two-wave scout, budget, useful
  fits and diminishing value for repeat purchases. It prefers EMP against
  drones and electronics, armour answers against columns, optics against
  smoke and plasma against heat shields. These are human-written rules.
  A win difference against commit tests the whole policy.
- **Heavy** follows adapt up to wave eight. Then hold scrap for a single
  heavy, choosing among whatever is available at purchase. Count failures
  before reaching its price as losses too.
- **Spam** uses the repetitive order selected on the pilot in the
  [adversary study](spam.md). Freeze before testing fresh islands.

All six use legal replay commands. Score empty ready cells by how much road
falls in the base firing ring, giving less credit to already covered lanes.
Use each approach to a shared cell. Build without selling or foundations.
This holds a single placement method constant. It can undervalue a
railgun's line or an exposed forward mine. No policy sees future draws.

## What gets counted

For each comparison keep wins gained **and** lost, final Core HP including
zeroes, timing, spending, gear activations, component use, and who actually
did the damage. A main family supplies at least 10% of effective damage
over all waves reached. Count distinct unordered top-two combinations
among these families, including lone leaders. Use this measure alongside
the share of first place held by the most frequent leader. Cheap utility
and armour stripping are poorly represented by damage. Count a component
pair when at least one weapon carries both and both activate in the same
wave. Activation counters are army-wide. A single shot need not have
triggered both effects.

Pilot seeds 31700, 31702, 31703, 31705 and 31707 cross armies 32100–32102
with draws 33100–33114. For confirmation take the first four islands of
each layout from seed 61000 onward, in seed order. The first of each layout
faces 62010–62012, the next 62013–62015, and so on. Draws start at 63000
and increase per case. One extra draw per case, exactly 1000 higher, tests
whether commit and pivot change places on identical roads and armies.
Compare these two only in Full, so changing the draw cannot alter the
weapons on sale. A strict reversal needs a win for just one policy on
one draw and a win for just the other on its mate. Also check signed HP
differences. The best of two rules need not be optimal.

The harness reuses a finished battle only for an exact match on the map,
army, wave, initial HP, tower positions, types, fitted parts and equipment
setting. Every purchase and refit still uses the replay validator. A single
example prints all actions and a checked pre-battle replay hash.

```sh
node studies/arsenal/lab/campaign.mjs --pilot
node studies/arsenal/lab/campaign.mjs --confirm --rows
node studies/arsenal/lab/campaign.mjs --example full commit 31700 32102 33102
```

## What calibration changed

Before increasing late pressure, **7 of 15** bare mixed defences won in
each mode. Commitment won 14 in Full and 15 in each other mode. Despite a
different final build on 40 of the 45 tests, switching to the first recipe
never changed final HP. The second pass cut bare mixed wins to 2, 0 and 1
respectively, but a fixed Rifle plan still won 15 of 15. The final pilot
lengthened Rifle reload from 12 to 17 ticks and Grenade launcher reload
from 19 to 24. Capacitors require a weapon on sale that can use them.
Plasma also bypasses ordinary armour, so it has a role against enemies
without heat shields. See the [repetitive plans](spam.md) for their own controls.
Earlier tuning passes are historical observations. The replay commands
above target only the final rules.

| Pilot wins of 15 | Skip | Commit | Adapt | Save | Pivot | Machine guns |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full | 0 | 13 | 9 | 7 | 13 | 11 |
| Rotating | 0 | 12 | 9 | 7 | 12 | 11 |
| Discovery | 0 | 12 | 10 | 8 | 11 | 11 |

An attractive trap survived tuning. In Discovery on island 31707, army
32102, draw 33114, Shattering rounds completed the Explosive rounds
combination before wave 12. Both builds equipped the pair. One finished
with a Grenade launcher and Sniper, the other with two more Shotguns.
Both entered wave 15 on 15 HP. The original order finished untouched and
the Shotgun switch lost the Core. Use the example command with
`discovery commit 31707 32102 33114` and then replace `commit` with
`pivot`. No part or blueprint choice differed.

[collapse]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6NjEwMDUsImFybXkiOjYyMDEyLCJkcmF3Ijo2NDAxNywiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDE1MCwiZ3VuIl0sWyJidXkiLDE0NywibWciXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDE1MSwiZ3JlbmFkZSJdLFsiZml0IiwxNTAsImFwIl0sWyJmaXQiLDE0NywiYXAiXSxbIndhdmUiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDI2MCwic2hvdGd1biJdLFsiZml0IiwxNTAsInNwbGl0Il0sWyJmaXQiLDE0Nywic3BsaXQiXSxbImZpdCIsMjYwLCJzcGxpdCJdLFsiZml0IiwyNjAsImFwIl0sWyJ3YXZlIl0sWyJidXkiLDE1NCwiYWNpZCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwwXSxbImZpdCIsMTUwLCJyaWNvY2hldCJdLFsiZml0IiwxNDcsInJpY29jaGV0Il0sWyJmaXQiLDI2MCwicmljb2NoZXQiXSxbIndhdmUiXSxbImJ1eSIsMjE0LCJzbmlwZXIiXSxbImZpdCIsMjE0LCJzcGxpdCJdLFsiZml0IiwyMTQsImFwIl0sWyJmaXQiLDIxNCwicmljb2NoZXQiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDE2Mywic2hvdGd1biJdLFsiZml0IiwxNTAsInJpY29jaGV0Il0sWyJmaXQiLDE1MCwiYnVyc3QiXSxbImZpdCIsMTQ3LCJyaWNvY2hldCJdLFsiZml0IiwxNDcsImJ1cnN0Il0sWyJmaXQiLDE1MSwiYnVyc3QiXSxbImZpdCIsMjYwLCJyaWNvY2hldCJdLFsiZml0IiwyNjAsImJ1cnN0Il0sWyJmaXQiLDIxNCwicmljb2NoZXQiXSxbImZpdCIsMjE0LCJidXJzdCJdLFsiZml0IiwxNjMsImFwIl0sWyJmaXQiLDE2MywiYnVyc3QiXSxbImZpdCIsMTYzLCJzcGxpdCJdLFsid2F2ZSJdLFsiYnV5IiwxODAsInNob3RndW4iXSxbImZpdCIsMTgwLCJhcCJdLFsiZml0IiwxODAsImJ1cnN0Il0sWyJmaXQiLDE4MCwic3BsaXQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJ3YXZlIl0sWyJidXkiLDE0Niwic2hvdGd1biJdLFsiZml0IiwxNDYsImFwIl0sWyJmaXQiLDE0NiwiYnVyc3QiXSxbImZpdCIsMTQ2LCJzcGxpdCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMTM2LCJzaG90Z3VuIl0sWyJmaXQiLDE1MSwidGFuZGVtIl0sWyJmaXQiLDEzNiwiYXAiXSxbImZpdCIsMTM2LCJidXJzdCJdLFsiZml0IiwxMzYsInNwbGl0Il0sWyJ3YXZlIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5IiwxODksInNob3RndW4iXSxbImZpdCIsMTUxLCJjb3Jyb3NpdmUiXSxbImZpdCIsMTU0LCJjb3Jyb3NpdmUiXSxbImZpdCIsMTg5LCJhcCJdLFsiZml0IiwxODksImJ1cnN0Il0sWyJmaXQiLDE4OSwic3BsaXQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDE0NCwic2hvdGd1biJdLFsiZml0IiwxNDQsImFwIl0sWyJmaXQiLDE0NCwiYnVyc3QiXSxbImZpdCIsMTQ0LCJzcGxpdCJdXV0
[rescue]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6NjEwMDUsImFybXkiOjYyMDEyLCJkcmF3Ijo2NDAxNywiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDE1MCwiZ3VuIl0sWyJidXkiLDE0NywibWciXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDE1MSwiZ3JlbmFkZSJdLFsiZml0IiwxNTAsImFwIl0sWyJmaXQiLDE0NywiYXAiXSxbIndhdmUiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDI2MCwic2hvdGd1biJdLFsiZml0IiwxNTAsInNwbGl0Il0sWyJmaXQiLDE0Nywic3BsaXQiXSxbImZpdCIsMjYwLCJzcGxpdCJdLFsiZml0IiwyNjAsImFwIl0sWyJ3YXZlIl0sWyJidXkiLDE1NCwiYWNpZCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwwXSxbImZpdCIsMTUwLCJyaWNvY2hldCJdLFsiZml0IiwxNDcsInJpY29jaGV0Il0sWyJmaXQiLDI2MCwicmljb2NoZXQiXSxbIndhdmUiXSxbImJ1eSIsMjE0LCJzbmlwZXIiXSxbImZpdCIsMjE0LCJzcGxpdCJdLFsiZml0IiwyMTQsImFwIl0sWyJmaXQiLDIxNCwicmljb2NoZXQiXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJidXkiLDE2Mywic2hvdGd1biJdLFsiZml0IiwxNTAsInJpY29jaGV0Il0sWyJmaXQiLDE1MCwiYnVyc3QiXSxbImZpdCIsMTQ3LCJyaWNvY2hldCJdLFsiZml0IiwxNDcsImJ1cnN0Il0sWyJmaXQiLDE1MSwiYnVyc3QiXSxbImZpdCIsMjYwLCJyaWNvY2hldCJdLFsiZml0IiwyNjAsImJ1cnN0Il0sWyJmaXQiLDIxNCwicmljb2NoZXQiXSxbImZpdCIsMjE0LCJidXJzdCJdLFsiZml0IiwxNjMsImFwIl0sWyJmaXQiLDE2MywiYnVyc3QiXSxbImZpdCIsMTYzLCJzcGxpdCJdLFsid2F2ZSJdLFsiYnV5IiwxODAsInNob3RndW4iXSxbImZpdCIsMTgwLCJhcCJdLFsiZml0IiwxODAsImJ1cnN0Il0sWyJmaXQiLDE4MCwic3BsaXQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJ3YXZlIl0sWyJidXkiLDE0Niwic2hvdGd1biJdLFsiZml0IiwxNDYsImFwIl0sWyJmaXQiLDE0NiwiYnVyc3QiXSxbImZpdCIsMTQ2LCJzcGxpdCJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMTM2LCJzaG90Z3VuIl0sWyJmaXQiLDE1MSwidGFuZGVtIl0sWyJmaXQiLDEzNiwiYXAiXSxbImZpdCIsMTM2LCJidXJzdCJdLFsiZml0IiwxMzYsInNwbGl0Il0sWyJ3YXZlIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5IiwxODksInNob3RndW4iXSxbImZpdCIsMTUxLCJjb3Jyb3NpdmUiXSxbImZpdCIsMTU0LCJjb3Jyb3NpdmUiXSxbImZpdCIsMTg5LCJhcCJdLFsiZml0IiwxODksImJ1cnN0Il0sWyJmaXQiLDE4OSwic3BsaXQiXSxbIndhdmUiXSxbImNob29zZSIsMl0sWyJidXkiLDE0NCwic2hvdGd1biJdLFsiZml0IiwxNDQsImFwIl0sWyJmaXQiLDE0NCwiYnVyc3QiXSxbImZpdCIsMTQ0LCJzcGxpdCJdLFsiZml0IiwxODksImJ1cnN0Il0sWyJmaXQiLDE4OSwiZXhwbG9zaXZlIl1dXQ
