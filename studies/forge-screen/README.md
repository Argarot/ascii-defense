# Forge purchase test

Experimental, local only. Start from 8b26a61. Reuse the island generator,
route interpolation and clock. Keep every candidate off the game registry.

**Question before running.** Does an earned part ever reverse a purchase
preference while buying another copy remains viable? Repeat the opening
Press or spend the same Scrap on a Bell on the same second pad. Compare
fewer breaches, then look at survival separately. If the same weapon wins
before and after fitting, count no reversal even if the numbers improve.
If the efficient answer is always to ignore the offer, revisit the parts.
Stop after two fixed islands (41 and 42) crossed with two threats. No tuning
on those outcomes. An interesting reversal earns a further test only.

**Inputs.** Press and Bell only. Two paid pads ranked by road coverage,
ties towards the entrance. Rivets on the first, Extractor on the second,
each independently skippable. Also compare a delayed Echo on the first
instead of Rivets. Stress the same column with Menders or Bolters.
Keep a repeat Press on both pads with no parts as the adversary.
No other weapons, enemies, gifts, branches or fallback orders.

**Follow-up after the first panel.** 38 of 40 runs had zero breaches,
including every Bell run. That ceiling hides differences. Freeze both
weapons and all parts. Add two fresh islands (43 and 44) with the interval
between columns reduced from 68 to 48 ticks and escorts raised from 44 to
60 HP. Same choices and stopping rule. This combines two kinds of pressure,
so it cannot attribute a change to one of them or to geography.

**Kill credit check.** After the two panels, inspect the reversal on
43/Menders. Echo depends on the first Press getting the kill. Replace
that condition with a hit by the first Press in the previous second
(Imprint). Leave the burst, cost, threats and sites alone. If both
purchases now hold, treat the earlier effect as sensitive to credit.
Run each new pair once on the same eight scenarios. Stop there.

## Reproduce

From the repository root after [setup](../../docs/development/setup.md), run

```sh
node studies/forge-screen/check.mjs
node studies/forge-screen/browser.mjs
```

In Cloud, prefix each command with `sh tools/cloud.sh`. The first command
runs the assertions and writes a standalone `out/forge-screen/play.html`,
`results.csv` and `events.json` alongside it. The second exercises the file
in Chromium and WebKit. No server or network needed for play.

Open the HTML. On **43 / Menders** choose **Replay opening**, then **End**.
The first Press costs 60. Three Shell kills earn 20 each. At tick 207 the
player has 60 again. Pick **Skip**, buy a second **Press**, then hit **End**.
Repeat with **Bell**. Change the fit to **Echo** and repeat both purchases.
With Echo and Bell, **First echo** jumps to tick 398. **Imprint** varies
only the trigger. The comparison table replays any cell. The log uses
source 0 for the original Press and 1 for the purchase. The counter
continues after a loss so even a failed choice has a measured margin.

## Result

**No voluntary pivot demonstrated.** Below, each entry gives the number
of breaches for a repeat Press followed by the number for a Bell.
Four breaches lose. These are outcomes under specified fits, with no
estimate of how often a drop would occur or what players would choose.

| Island and escort | Skip | Rivets | Extractor alone | Both | Echo | Imprint |
| --- | --- | --- | --- | --- | --- | --- |
| 41 Menders | 3 / 0 | 0 / 0 | 3 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 42 Menders | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 43 Menders | 4 / 5 | 0 / 0 | 4 / 5 | 0 / 0 | 4 / 0 | 0 / 0 |
| 44 Menders | 8 / 8 | 0 / 2 | 8 / 8 | 0 / 0 | 6 / 1 | 0 / 1 |
| 41, 42 and 43 Bolters, each | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 44 Bolters | 3 / 0 | 0 / 0 | 3 / 0 | 0 / 0 | 3 / 0 | 0 / 0 |

- On **43 / Menders** the extra Press and Bell both lost without a part.
  Echo rescued Bell. Its first burst at 19.90 s hit three Menders,
  killing one. Across wave two the first Press earned eight marks with
  Bell versus two with another Press. Bursts hit 11 times versus four.
  A mark left after the last kill has no further targets.
- **Sensitivity.** With Imprint the repeat Press also cleared 43. On
  44 / Menders the same change took the repeat Press from six breaches
  to zero. This result depends on kill credit. The screen offers little
  reason to reward watching the last hit.
- **Counterexample.** Repeat Press with Rivets leaked zero in all eight
  scenarios. On 44 / Menders adding Extractor saved two leaks for Bell,
  matching what the repeat Press already achieved with Rivets alone.
  Extractor without Rivets produced the same combat events as skipping.
  Neither the extra part nor a different purchase is necessary there.
- **Lead recommendation.** Set aside the last-hit recipe and avoid
  promoting Rivets as a default. Test a visible trade-off next. A useful
  counterexample would let a committed build still hold while the same
  drop makes a different purchase worth its cost. Preserve poor draws and
  losses. Observing an unaided player is necessary to judge temptation.

## Scope

The first route of each generated island and the 20 Hz clock come from
the game. Everything else here is a small deterministic test, including
the sites, costs, staged parts, enemy schedule and four-hit Core. The
first Press ramps on repeated hits, while Bell sends a travelling ring.
Menders heal a wounded ally ahead. Bolters accelerate after the first
surviving hit. Rivets fire backwards on death. Extractor pulls them early
when the second tower hits a survivor. Echo and Imprint leave delayed area
damage. Use the [rules](model.mjs) for exact timing and damage.

The [checker](check.mjs) verifies the eligible inputs, actual purchases,
enemy arrivals, fixed opening, earnings, pin accounting, negative control
and recorded counterexamples. The browser and headless comparison use
the same simulation. The test has no save, free placement, natural drop
distribution, crafting economy or full campaign. It cannot establish
balance, voluntary switching, or how often a tactic works in the live game.
