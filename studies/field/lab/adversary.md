# Can one purchase button carry the run?

**Experimental.** The risk is that a player can ignore every discovery and
keep buying one weapon. A strong combination on a favourable island is
welcome. A universal shortcut would undermine the reason to experiment.

## Decision and rules frozen before combat

Flag any one weapon that wins at least 8 of 15 with every discovery
declined. Also flag a single equipped weapon family that wins at least
12 of 15 and matches or beats the mixed defence. Inspect the losses before
changing anything. These are investigation triggers for the lead.

- Take the first island of each layout from 7311 onward, crossed with
  armies 8100–8102 (foot, bikes, armour). In order, the islands are Pincer
  7311, Three fronts 7312, Narrows 7313, Switchback 7314 and Fork 7322.
  Use draws 9100 through 9114 in island then army order, matched by plan.
  Keep every loss. This is a diagnostic grid with repeated maps.
- Repeat Rifle, Machine gun, Sniper, Grenade launcher, Artillery or
  Flamethrower whenever affordable. Compare with one mixed order using
  rapid fire against bikes, blasts against groups and heavy hits against
  armour. The mixed build buys Machine gun, Grenade launcher, Sniper,
  Machine gun, Grenade launcher and Flamethrower in that order. All plans
  seek road coverage on ready ground, with diminishing returns for each
  lane already covered. No sales, foundations or hindsight.
- Test each order twice. Decline everything, then prioritise shared
  projectile and blast effects, refitting up to three slots. Take the
  first available part useful to a planned weapon in this order —
  explosive, shattering, armour piercing, napalm, gas, incendiary, magnetic.
  Repeat that order for fitting, checking dependencies. Buy the same
  weapons at the same sites on both sides until a run ends. The draw seed
  is matched. Later offers can change with discoveries and fit.
- Use only the seven current field discoveries and the live infantry, bike,
  truck, APC, tank and medic waves. Check the roster before combat.
  Exclude inherited builds, specialisations, relics and hand-picked offers.

## What led to the rule changes

The first pass let bare Grenade launchers and Artillery each clear 13/15.
Tougher late waves alone left them at 8 and 11. Giving APCs and tanks
half damage from blasts, gas and fire cut both to 4. All four wins came
on Switchback and Fork, where every weapon can cover the shared road.
Flamethrower paid the highest price. Even with discoveries, solo wins
fell from 11 to 2 in the same comparison.

The bullet weapons exposed a separate problem. With the revised armour
and full supply, fitted Rifles and Machine guns both won all 15, Snipers
10 and mixed 15. Cutting both fragment damage and explosive payload to a
third of a bullet left Rifle untouched at 15 wins and reduced Machine gun
to 12, Sniper to 7 and mixed to 13. A quarter cut Sniper to 5 and changed
none of those other win counts. Rounding matters. A five-damage Machine
gun delivers two damage with either fraction rounded up.

These were isolated tuning comparisons using the same decision rules and
grid. Early health growth by wave was 1, 1, 1.6, 2.2, 3, 4.25. Later
tests used 1, 1, 1.7, 2.8, 4.5, 6.5. All area reductions round up.
The script below runs the current rules.

## Candidate result

**A player can still buy only Rifles and win 14/15 by copying discoveries
onto every gun.** Every bare Rifle run lost. Rifle and Machine gun both
trigger the equipped warning. The preferred explosive, shattering and
armour-piercing combination appeared on only 8 of 15 Rifle runs.

The candidate rules keep half-power fragments and explosive payloads. One of
seven designs is missing for the entire run. Compared with full supply,
fitted Sniper gained two wins and lost one, while Rifle lost one and
Machine gun and mixed lost two each. This keeps the Sniper in play while
varying supply. It still leaves a strong incentive to buy cheap copies.

Each row below covers 15 matched campaigns. Gained and lost compare fitting
against skipping in the same row. Perfect means finishing with all 15 HP.

| Purchase order | Skip wins | Fit wins | Gained | Lost | Perfect with parts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rifle | 0 | 14 | 14 | 0 | 12 |
| Machine gun | 0 | 13 | 13 | 0 | 11 |
| Sniper | 0 | 11 | 11 | 0 | 3 |
| Grenade launcher | 4 | 10 | 6 | 0 | 5 |
| Artillery | 4 | 11 | 7 | 0 | 4 |
| Flamethrower | 0 | 2 | 2 | 0 | 0 |
| Mixed | 3 | 13 | 10 | 0 | 13 |

- Mixed fitted at least one discovery to two different weapon families in
  all 15. On Three fronts 7312, army 8102, draw 9105, the first three picks
  were shattering, armour piercing and napalm. The Machine guns and Sniper
  shared the first two. Both launchers and the Flamethrower shared napalm.
  Mixed finished at 15 HP against 0 when declining every offer.
- On Narrows 7313, army 8102, draw 9108, armour piercing was missing.
  Rifle opened at I14 and AA12, chose incendiary, explosive, shattering
  then napalm and skipped the last offer. Eight Rifles with explosive,
  shattering and napalm finished at 6 HP. The same purchases without
  discoveries failed on wave five. Mixed failed on wave six.
- On Pincer 7311, army 8102, draw 9102, the same three final parts on
  eight Rifles failed on wave six. Armour piercing was missing again.
  Explosive arrived two waves later. Geometry and offers both changed,
  so neither can take sole credit for the loss.

**Does selecting the parts thoughtfully matter?** As a follow-up, keep
the same Rifle purchases and always take the first immediately usable
card. Copy it onto every Rifle. Never replace a fitting. Ignore later
offers once full. This wins **13/15**, including **7 perfect**. Prioritising
specific combinations wins **14/15**, with **12 perfect**. Only Pincer
7311 against infantry switched from defeat to survival. Careful fitting
protected more HP, but simply taking what fits usually sufficed on this
grid. Both strategies still chose their positions by road coverage.

**A check outside the table.** None of the 15 draws withheld explosive.
Repeat the three Narrows armies with 9140, the first subsequent draw
missing it. Rifle took armour piercing, shattering and incendiary. Final
HP for foot, bikes and armour went from 15/15/6 to 15/15/9 on identical
sites. Changing the draw also changes the other offers. This establishes
one way to win without explosive rounds. It cannot estimate their value.

Keep the varied supply provisionally. With 55 Scrap left after seven
Rifles, the lead should next test an eighth Rifle against one support
weapon under fresh draws. Reducing fragment damage already penalised
Sniper more than Rifle. These campaigns cannot establish how readable
the choices are or whether players will enjoy changing plans.

## Reproduce

Run [the script](adversary.mjs) manually from the repository root. The
first command prints every pair of ending HP values in grid order. The
second runs the separate supply check. The third ignores part names.
A single case prints offers, sites,
Core HP and a verified `#field1.` fragment. Append that fragment to the
play URL to start immediately before the deciding wave.

```sh
sh tools/cloud.sh node studies/field/lab/adversary.mjs
sh tools/cloud.sh node studies/field/lab/adversary.mjs --without-explosive
sh tools/cloud.sh node studies/field/lab/adversary.mjs --first-usable
sh tools/cloud.sh node studies/field/lab/adversary.mjs gun 7313 8102
sh tools/cloud.sh node studies/field/lab/adversary.mjs gun 7313 8102 skip
sh tools/cloud.sh node studies/field/lab/adversary.mjs mixed 7313 8102
sh tools/cloud.sh node studies/field/lab/adversary.mjs gun 7311 8102
```
