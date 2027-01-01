# Can a legal part silently do nothing?

**Experimental.** Keep a shared component when it changes combat on at
least two weapon families. Investigate a legal fitting if we cannot find
even one encounter where adding it changes an enemy's health or progress.
An activation counter alone is weak evidence. A strong three-part build
that depends on particular drops is welcome. Infinite chains, trapped
parts and money from repeated sales would be defects.

## Checks chosen before combat

- Walk every legal insertion order into three slots. Check whether the
  final fitting is valid regardless of order and whether it can be
  dismantled without scrapping the weapon. Compare against all unordered
  subsets, including kits needing a payload conversion.
- Look for an actual change in combat when adding each part to its simplest
  compatible kit. Use ordinary waves on generated islands and isolate
  weapons and supporting fire. These are controlled encounters with
  scripted equipment and extra Core health to observe the entire wave.
- Try to turn one shotgun volley into a chain of piercing hits, fragments
  and blasts. Check a real offer sequence, with the same money, purchases,
  sites, formation and offers on each side of a refit. This is a deliberate
  search for a counterexample, with hindsight.
- Use only the new Arsenal families, opponents, equipment and components.
  Exclude parked or retired mechanics, fixed upgrades and inherited builds.
  Do not use the campaign confirmation seeds.

## A real refit that turns a loss into a win

[Play wave 14 with one Railgun][rail]. Start the wave as loaded, then
reopen the link and fit Capacitor in the empty slot. Skip the final offer.
The road and army stay fixed. Both branches start with 13 Core HP and
408 Scrap. Spend nothing to repeat this comparison.

Rotating island 1, army 3, draw 971. Buy Rifles at Y12 and Z12. Choose
Explosive rounds after wave 1 and Shattering rounds after wave 3, fitting
both to both guns. Choose Capacitor after wave 5. Buy the Railgun at H14,
sell both Rifles, fit Shattering and Explosive and leave the third slot
empty. Skip further offers. This is a deliberately favourable straight
lane and a deliberately selected hand. The table changes only what is fitted before
wave 14, testing every subset of those three discoveries.

| Railgun fittings | Wave 14 leaks | Core after 14 | Core after 15 |
| --- | ---: | ---: | ---: |
| Stock | 11 | 0 | — |
| Shattering | 10 | 0 | — |
| Explosive | 7 | 0 | — |
| Capacitor | 8 | 0 | — |
| Shattering and Explosive | 6 | 0 | — |
| Shattering and Capacitor | 7 | 0 | — |
| Explosive and Capacitor | 1 | 11 | 3 |
| All three | 0 | 13 | 13 |

The 2.7 s reload gives Capacitor its full 2 s charge between every shot.
The pierced targets also carry the explosive hit. Adding Shattering lets
fragments explode too. **All 31 shots across the last two waves charged.**
The strongest objection is that this one weapon can win with 448 Scrap
unspent. Keep the payoff provisionally. It took a particular set of offers
and a lane that lines up the column. If shorter firing lines also permit
repeated solo wins, test limiting fragments to the first pierced target.

## More blasts, more leaks

[Play the shotgun refit][shot]. Rotating island 9, army 3, draw 15.
Use a Shotgun at J7 and a Rifle at K7. Take Shattering after wave 1 and
Explosive after wave 3 and fit both on each weapon. Choose Ghost rounds
after wave 5. Compare wave 6 with and without fitting Ghost on the Shotgun.

Across 25 shotgun volleys per side, Ghost found nine extra targets.
The combined blast count rose from 161 to 186, and the Shotgun's effective
damage increased from 650 to 669. The Rifle's fell from 548 to 482.
The pair leaked three units instead of two, leaving 8 Core HP instead of
10. Counting only the fitted weapon's damage would lead to the wrong
decision on this bend.

## Check on repeated purchases

A follow-up to the [campaign pilot](spam.md) uses 315 Scrap of weapons
against wave 15. Nine Rifles and seven Grenade launchers each cost that
amount. The common [placement routine](harness.mjs) chooses sites. These
are scripted fittings, with the Core raised to 300 HP to count every leak.
Numbers are Core damage against Foot Guard, Raiders and Siege corps
in that order, on armies 3, 4 and 5.

| Battery and fittings | Island 1 | Island 9 |
| --- | --- | --- |
| Stock Rifles | 71 / 78 / 65 | 71 / 76 / 63 |
| Shattering, Explosive | 16 / 18 / 42 | 13 / 19 / 36 |
| Shattering, Explosive, Burst fire | 11 / 18 / 36 | 9 / 7 / 31 |
| Shattering, Armour piercing, Burst fire | 52 / 57 / 57 | 57 / 64 / 53 |
| Stock Grenade launchers | 36 / 54 / 53 | 37 / 57 / 53 |
| Twin charge, Burst fire | 20 / 26 / 42 | 21 / 18 / 36 |
| Twin charge, Burst fire, Corrosive mix | 15 / 22 / 32 | 13 / 14 / 19 |

In the first tuning pass both three-part Rifle plans and the three-part
Grenade launcher plan leaked nothing in all six encounters each. After
the revisions to secondary damage, burst timing, late waves and reloads
(Rifle 0.85 s, Grenade launcher 1.2 s), every battery leaked. A full
15 HP Core would survive three of six with Shattering, Explosive and
Burst fire, and two of six with all three Grenade launcher parts.
The comparison cannot assign that change to any single revision or tell
how often players can get these parts and reach the wave.

## What was checked

- The fitting graph has 3,895 distinct kits including stock and 17,159
  legal installation orders. Every accepted set is reachable and can be
  dismantled. Reversing the stored parts preserves validity.
- In controlled combat each of 197 legal weapon and part pairs changed
  enemy HP, a kill, a leak or progress at least once. Every part worked on
  at least three families. For each pair, use one shortest prerequisite
  kit and stop at the first measured change after activation. Include
  supporting fire for effects such as tracing or reacquiring a dead target.
  This tests individual triggers. It leaves most three-way interactions
  and human readability unmeasured.
- The review found a way to spend below the cheapest weapon on an empty
  board and a normal burn that could suppress Plasma's bypass. Both now
  have regression tests. Napalm also supplies fire, so even a Minelayer can
  deliver Plasma through burning ground. Checks cover the refit limit and
  replay, repeated sales, fragment bounds and one ignition per cloud.

Run from the repository root. Add `--details` for each observed trigger
or use `--cases --links` for just the two shareable checkpoints.

```sh
node studies/arsenal/lab/interactions.mjs
node --test studies/arsenal/invariants.test.mjs studies/arsenal/payloads.test.mjs
```

[shot]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6OSwiYXJteSI6MywiZHJhdyI6MTUsImFyc2VuYWwiOiJyb3RhdGluZyJ9LFtbImJ1eSIsNDQsInNob3RndW4iXSxbImJ1eSIsNDUsImd1biJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsNDQsInNwbGl0Il0sWyJmaXQiLDQ1LCJzcGxpdCJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsNDQsImV4cGxvc2l2ZSJdLFsiZml0Iiw0NSwiZXhwbG9zaXZlIl0sWyJ3YXZlIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdXV0
[rail]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6MSwiYXJteSI6MywiZHJhdyI6OTcxLCJhcnNlbmFsIjoicm90YXRpbmcifSxbWyJidXkiLDExMCwiZ3VuIl0sWyJidXkiLDExMSwiZ3VuIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiZml0IiwxMTAsImV4cGxvc2l2ZSJdLFsiZml0IiwxMTEsImV4cGxvc2l2ZSJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImZpdCIsMTEwLCJzcGxpdCJdLFsiZml0IiwxMTEsInNwbGl0Il0sWyJ3YXZlIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDJdLFsiYnV5IiwxNDQsInJhaWwiXSxbInNlbGwiLDExMF0sWyJzZWxsIiwxMTFdLFsiZml0IiwxNDQsInNwbGl0Il0sWyJmaXQiLDE0NCwiZXhwbG9zaXZlIl0sWyJ3YXZlIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXSxbIndhdmUiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJ3YXZlIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLC0xXV1d
