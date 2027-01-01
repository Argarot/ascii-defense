# Can a support purchase save the last wave?

**Keep the Harpoon and Foam cannon in the trial. Revisit the Minelayer.**
A final purchase that buys firing time rescued runs even against Heavy
tracks. Mines struggled to earn the same 60 Scrap as an Acid sprayer.

## Try the same position

Launch [Foam with Corrosive mix][foam] and [the Machine gun][mg].
On Fork, island 31702, Siege corps 32102, draw 33105, the player had
95 Scrap and 15 HP entering wave 15. Either purchase costs 50 at AA18.
Only the new tower and its fittings change.

- The Machine gun with Armour piercing, EMP and Shattering rounds lets
  four tanks through and ends at 3 HP. Remove all three parts and it loses.
- The bare Foam cannon ends at 9 HP. Tanks with Heavy tracks ignore slow.
  Removing only those tracks in a control saves all 15 HP.
- Fit Corrosive mix to Foam and it finishes with 15 HP even with tracks.
  Tracks resist the slow on 33 contacts but armour stripping still works.
- On a separate 65 Scrap comparison at the same cell a bare Harpoon
  ends at 12 HP against zero for a bare Sniper. On island 31702 against
  Raiders 32101, draw 33104 at O19, the Sniper wins the comparison
  15 HP to 4. The drag comes at the cost of a long-range heavy hit.

## Scope and results

Use the [Full scout policy](campaign.md) through wave 13. Take the left
card after waves 13 and 14 and hold purchases and refits through wave
14. Spend once before wave 15 and leave the change. Test each support
against an equal-price alternative on the same free tile, chosen for
the support's road coverage. That can favour the support. Keep every
earlier tower and fitting fixed. Compare stock, then use the scout's
priorities on each new purchase using only known parts. A new weapon
can remain bare if the player lacks a useful part.

The [harness](harness.mjs) checks trial eligibility. Of 15 pilot starts,
10 survived to buy. Another 12 of 15 made it on the first five distinct
layouts from seed 51000, each facing armies 32103–32105 with consecutive
draws from 51100. No campaigns from the confirmation panel are included.
The counts below are conditioned on reaching this fork. Gain and loss
count victories that changed hands when buying the support.

| Purchase vs alternative | Pilot wins / 10 | Fresh wins / 12 | Gain | Loss |
| --- | --- | --- | ---: | ---: |
| Bare Harpoon vs Sniper | 9 vs 6 | 10 vs 8 | 5 | 0 |
| With available parts | 9 vs 8 | 10 vs 9 | 2 | 0 |
| Bare Foam cannon vs Machine gun | 9 vs 6 | 10 vs 9 | 4 | 0 |
| With available parts | 9 vs 7 | 10 vs 9 | 3 | 0 |
| Bare Minelayer vs Acid sprayer | 6 vs 9 | 8 vs 10 | 0 | 5 |
| With available parts | 8 vs 9 | 9 vs 10 | 0 | 2 |

The strongest case for a bare Minelayer came at AC15, draw 51107. It
finished with 5 HP against 1 for Acid. Equipping both reversed that
comparison to 7 vs 9. Of the five losses unique to bare mines, only
two involved sweepers. Moving the bare Minelayer to the nearest ready
tile by the first road's entry or exit rescued none of the five.
That follow-up used hindsight. Other positions and earlier purchases
are open questions.

On draw 51102 at L14 a bare Minelayer lost against 4 HP for Acid.
Sweepers cleared three mines. Suppressing only the sweepers rescued
2 HP. Keeping them and fitting Corrosive mix and Twin charge also
rescued 2 HP. The equipped Acid sprayer retained 6.

All these final waves include drones. A drone can fly over mines,
escape a Harpoon pull or ignore the slow from Foam. The
[delivery tests](../heavy.test.mjs) and [spray tests](../weapons.test.mjs)
cover individual contacts. The paired campaigns cannot isolate the
effect of drone immunity on survival. Try a mine that bursts upwards
when an aircraft passes, then compare with a ground trap on early
drone waves before deciding whether to retain this family.

## Reproduce

Run the [study](support.mjs) from the repository root. The last command
prints the two checked replay links for the example.

```sh
node studies/arsenal/lab/support.mjs
node studies/arsenal/lab/support.mjs --detail
node studies/arsenal/lab/support.mjs 33105 foam fitted
```

[foam]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6MzE3MDIsImFybXkiOjMyMTAyLCJkcmF3IjozMzEwNSwiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDE4MCwiZmVuY2UiXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDE5OCwiZ3JlbmFkZSJdLFsiZml0IiwxODAsIm9wdGljIl0sWyJmaXQiLDE5OCwib3B0aWMiXSxbIndhdmUiXSxbImJ1eSIsMTA4LCJhcnRpbGxlcnkiXSxbImZpdCIsMTA4LCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImZpdCIsMTk4LCJjb3Jyb3NpdmUiXSxbImZpdCIsMTA4LCJjb3Jyb3NpdmUiXSxbIndhdmUiXSxbImJ1eSIsMTY0LCJtaWNyb3dhdmUiXSxbImZpdCIsMTY0LCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsMTk4LCJuYXBhbG0iXSxbImZpdCIsMTA4LCJuYXBhbG0iXSxbImZpdCIsMTY0LCJuYXBhbG0iXSxbIndhdmUiXSxbImJ1eSIsMTk5LCJtaWNyb3dhdmUiXSxbImZpdCIsMTk5LCJvcHRpYyJdLFsiZml0IiwxOTksIm5hcGFsbSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJ3YXZlIl0sWyJidXkiLDIwMCwiZ3JlbmFkZSJdLFsiZml0IiwyMDAsImNvcnJvc2l2ZSJdLFsiZml0IiwyMDAsIm9wdGljIl0sWyJmaXQiLDIwMCwibmFwYWxtIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwyMTcsInNob3RndW4iXSxbImZpdCIsMTgwLCJlbXAiXSxbImZpdCIsMTk4LCJuYXBhbG0iXSxbImZpdCIsMTk4LCJlbXAiXSxbImZpdCIsMTA4LCJuYXBhbG0iXSxbImZpdCIsMTA4LCJlbXAiXSxbImZpdCIsMTY0LCJlbXAiXSxbImZpdCIsMTk5LCJlbXAiXSxbImZpdCIsMjAwLCJuYXBhbG0iXSxbImZpdCIsMjAwLCJlbXAiXSxbImZpdCIsMjE3LCJlbXAiXSxbImZpdCIsMjE3LCJvcHRpYyJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMjE4LCJzaG90Z3VuIl0sWyJmaXQiLDIxNywic3BsaXQiXSxbImZpdCIsMjE4LCJlbXAiXSxbImZpdCIsMjE4LCJzcGxpdCJdLFsiZml0IiwyMTgsIm9wdGljIl0sWyJ3YXZlIl0sWyJidXkiLDIzMiwiZmVuY2UiXSxbImZpdCIsMjMyLCJlbXAiXSxbImZpdCIsMjMyLCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwwXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDIxOSwiZm9hbSJdLFsiZml0IiwyMTksImNvcnJvc2l2ZSJdXV0
[mg]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6MzE3MDIsImFybXkiOjMyMTAyLCJkcmF3IjozMzEwNSwiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDE4MCwiZmVuY2UiXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDE5OCwiZ3JlbmFkZSJdLFsiZml0IiwxODAsIm9wdGljIl0sWyJmaXQiLDE5OCwib3B0aWMiXSxbIndhdmUiXSxbImJ1eSIsMTA4LCJhcnRpbGxlcnkiXSxbImZpdCIsMTA4LCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImZpdCIsMTk4LCJjb3Jyb3NpdmUiXSxbImZpdCIsMTA4LCJjb3Jyb3NpdmUiXSxbIndhdmUiXSxbImJ1eSIsMTY0LCJtaWNyb3dhdmUiXSxbImZpdCIsMTY0LCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsMTk4LCJuYXBhbG0iXSxbImZpdCIsMTA4LCJuYXBhbG0iXSxbImZpdCIsMTY0LCJuYXBhbG0iXSxbIndhdmUiXSxbImJ1eSIsMTk5LCJtaWNyb3dhdmUiXSxbImZpdCIsMTk5LCJvcHRpYyJdLFsiZml0IiwxOTksIm5hcGFsbSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJ3YXZlIl0sWyJidXkiLDIwMCwiZ3JlbmFkZSJdLFsiZml0IiwyMDAsImNvcnJvc2l2ZSJdLFsiZml0IiwyMDAsIm9wdGljIl0sWyJmaXQiLDIwMCwibmFwYWxtIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwyMTcsInNob3RndW4iXSxbImZpdCIsMTgwLCJlbXAiXSxbImZpdCIsMTk4LCJuYXBhbG0iXSxbImZpdCIsMTk4LCJlbXAiXSxbImZpdCIsMTA4LCJuYXBhbG0iXSxbImZpdCIsMTA4LCJlbXAiXSxbImZpdCIsMTY0LCJlbXAiXSxbImZpdCIsMTk5LCJlbXAiXSxbImZpdCIsMjAwLCJuYXBhbG0iXSxbImZpdCIsMjAwLCJlbXAiXSxbImZpdCIsMjE3LCJlbXAiXSxbImZpdCIsMjE3LCJvcHRpYyJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMjE4LCJzaG90Z3VuIl0sWyJmaXQiLDIxNywic3BsaXQiXSxbImZpdCIsMjE4LCJlbXAiXSxbImZpdCIsMjE4LCJzcGxpdCJdLFsiZml0IiwyMTgsIm9wdGljIl0sWyJ3YXZlIl0sWyJidXkiLDIzMiwiZmVuY2UiXSxbImZpdCIsMjMyLCJlbXAiXSxbImZpdCIsMjMyLCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwwXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDIxOSwibWciXSxbImZpdCIsMjE5LCJhcCJdLFsiZml0IiwyMTksImVtcCJdLFsiZml0IiwyMTksInNwbGl0Il1dXQ
