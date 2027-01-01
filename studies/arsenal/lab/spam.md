# Can one order solve the Arsenal?

## Decision before combat

A player who notices a good combination should be able to commit. The risk
is that the same shopping list wins across islands and armies without ever
reading the scout. Keep that distinction when deciding whether to change
anything.

- Reserve the 60 fresh cases per arsenal for the main campaign study. Freeze
  one starter plan before that test. Flag a shortcut if it wins at least
  48 of 60 and matches or beats deliberate mixed play in the same mode.
  Also investigate a bare weapon that wins half the pilot or more. These
  thresholds are reasons to investigate, never targets for every family.
- Use the common pilot on the full arsenal. Take islands 31700, 31702,
  31703, 31705 and 31707 against armies 32100–32102 with draws 33100–33114
  in that order. These are 15 paired cases on five layouts. Count losses,
  ties and perfect finishes. Rank by wins, then total remaining Core HP,
  then waves cleared. Break any remaining tie by table order.
- Repeat one of the four starters whenever affordable. In a fifth plan,
  alternate a Rifle and a Grenade launcher. Take parts by a fixed priority
  for each attack type, refitting every copy. Ignore the forecast, specialist
  unlocks and late weapons. Also repeat Rifles and take the first card that
  fits an empty slot, copying the first three fits forever. Test this last
  rule again on the nearest ready squares to the Core. Other plans use the
  same road coverage routine as the main study. No sales or foundations.
- As a separate check on full access, try repeating Shotguns for their
  clustered hits and Arc coils to bypass armour. Include the strongest
  pure starter and both specialists with all part offers skipped. Only the
  plans playable in every mode can enter confirmation.
- Use the active 15 waves, 16 weapons, 24 parts and seven enemy types. Reject
  unexpected roster entries before combat. Never add retired weapons, relics
  or specialisations. Use ordinary offers and replay commands. Later offers
  can depend on earlier choices.
- Look for one decision that reverses a loss. Fork the same pre-wave position
  with the same budget, formation and sites. Prefer a free refit using known
  parts. Report the unchanged branch too, and a case against the change when
  available. A selected replay establishes possibility only.

## What failed in development

At the first settings both ranked Rifles and ranked Grenade launchers
finished all 15 pilots on 15 HP. Declining every discovery won 1 with
Rifles and 6 with Grenade launchers. The Grenade control was added after
seeing the tie. Bare Arc coils alone won 9, all perfect. They swept every
army on Fork, Switchback and Three fronts, losing every time on Pincer
and Narrows. That was a problem even before fitting parts.

A steeper late health curve, a reduction from 11 to 9 damage on Arc coils
and revisions to combat and equipment lowered bare Arc coil wins to 1.
Ranked Rifles still won all 15, 14 perfectly. Alternating Rifle and Grenade
launcher won 15 with 12 perfect. Grenade launchers alone won 14. The
first-fit Rifle lost 9 of 15. All 15 bare Rifle runs failed. The strongest
shortcut involved picking a few specific parts and copying them onto every
cheap gun. Only 6 of the 15 ranked Rifle runs ended with Explosive rounds,
Shattering rounds and Burst fire together, so removing that one combination
would leave other ways to win.

These were tuning passes on the same cases. Several rules changed together.
A six-HP rescue on Three fronts 31703, army 32102, draw 33108 stopped working
after the first pass. Switching just the first Rifle at U12 from EMP to
Burst fire had saved the Core from five tanks on wave 15. Under the second
rules that run entered the wave with a single HP and lost either way.

## Final pilot

Moving Rifle shots from 12 to 17 ticks apart and Grenade launcher shots
from 19 to 24 left the prices, placements and stronger specialist attacks
alone. This targets the damage multiplied by cheap copies. It also makes
an early commitment riskier. With the same ranked plans, Rifles lost 7
wins and Grenade launchers lost 5.

Each row contains 15 campaigns. A perfect result ends on all 15 HP.
The HP column sums the final Core health across all cases, counting a
loss as zero. A later change let Plasma bypass ordinary armour. Rechecking
the 15 Flamethrower runs showed identical HP after every wave. The
[script](spam.mjs) records the exact order for each attack type.

| Order | Wins | Perfect | HP out of 225 |
| --- | ---: | ---: | ---: |
| Rifle | 8 | 5 | 100 |
| Machine gun | 11 | 9 | 156 |
| Grenade launcher | 9 | 6 | 113 |
| Flamethrower | 11 | 6 | 135 |
| Alternate Rifle and Grenade launcher | 11 | 8 | 147 |
| Rifle, first fits only | 2 | 0 | 20 |
| Rifle, first fits at the Core | 0 | 0 | 0 |
| Shotgun | 5 | 0 | 31 |
| Arc coil | 4 | 1 | 43 |
| Bare Rifle | 0 | 0 | 0 |
| Bare Grenade launcher | 0 | 0 | 0 |
| Bare Machine gun | 0 | 0 | 0 |
| Bare Shotgun | 0 | 0 | 0 |
| Bare Arc coil | 1 | 0 | 4 |

**Machine gun advanced to [confirmation](campaign.md).** Buy another
whenever affordable. Prefer Explosive rounds, Shattering rounds, Burst
fire, Armour piercing and Ricochet, in that order. Never inspect the
forecast. The extra HP broke a three-way tie. Against the alternating
order, Machine gun won three the other lost and lost three it won. They
shared eight wins and one defeat. Machine gun swept Narrows but failed
twice on Three fronts. This pilot selected the challenger and cannot
establish its win rate on new islands.

## One slot saves the Core

[Repeat the build](https://argarot.github.io/ascii-defense/#arsenal/repeat)
or [change one fitting](https://argarot.github.io/ascii-defense/#arsenal/refit).
Both start immediately before wave 15 on Gull Bank. Launch the wave in each.

The siege brings eight tanks, three with reactive plates. In the first run,
all 18 Rifles have Explosive rounds, Shattering rounds and Burst fire.
The second link changes only the first Rifle at **W16**. It swaps
Shattering rounds for Corrosive mix, earned before wave eight. Each
explosion can now strip armour for the other 17 guns. Both runs skip
the last offer and keep 30 Scrap.

| W16 | Tanks through | Ending Core HP |
| --- | ---: | ---: |
| Keep Shattering rounds | 5 | 0 |
| Empty that slot | 5 | 0 |
| Fit Corrosive mix | 2 | 9 |

The modified Rifle stripped 63 points of ordinary armour. The convoy
still used 18 reactive plates in both equipped runs. Refitting **all** the Rifles
finished at 15 HP, so copying a good answer remains powerful.

This was a search with hindsight on Full, island 31702, army 32102,
draw 33105. Within each comparison the roads, enemy queue, offers, sites,
purchases and entering Core HP are identical. With Shotguns at the same
draw, changing W16 saved 3 HP. Machine guns and the alternating order
already finished on 15 and gained nothing. No player observation measured
whether this opportunity was visible. Watch whether players notice they
can reuse a discovery left in reserve.

## Reproduce

Run from the repository root. The first command shows all paired outcomes.
The others rebuild the final decision and print checked replay fragments
for keeping the slot, leaving it empty and refitting it.

```sh
sh tools/cloud.sh node studies/arsenal/lab/spam.mjs
sh tools/cloud.sh node studies/arsenal/lab/spam.mjs gun 33105 split corrosive W16
sh tools/cloud.sh node studies/arsenal/lab/spam.mjs gun 33105 split corrosive
sh tools/cloud.sh node studies/arsenal/lab/spam.mjs shotgun 33105 split corrosive W16
sh tools/cloud.sh node studies/arsenal/lab/spam.mjs mg 33105 split corrosive W16
sh tools/cloud.sh node studies/arsenal/lab/spam.mjs alternating 33105 split corrosive W16
```
