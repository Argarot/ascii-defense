# When does changing the tile change the fit?

**Keep free placement.** In this [Arsenal trial](../../../docs/PRD.md#design-roster) the same
Railgun part can save a position or cost six Core HP on the same island.
The preview now marks a possible line through road centres. Its range
circle alone cannot explain that choice.

## Play both sides of the decision

Open [the long straight at Y10][Y10] and [the bend at I13][I13].
Launch wave 10. Reopen each link, fit **Ghost rounds** on the Railgun
and launch again. Leave the 55 Scrap alone for this comparison.

Both positions cover 28 cells on one road and 24 on the other. Both
start with 10 HP against the same Raiders. The Railgun already pierces
up to six targets. Ghost doubles the beam width, removes that limit
and cuts each hit to 60% power. Every contact also carries Explosive rounds.

| Position | Railgun fitting | Direct contacts | Damage including blasts | Core HP left |
| --- | --- | ---: | ---: | ---: |
| Y10 | Explosive | 30 | 2,682 | 10 |
| Y10 | Explosive + Ghost | 39 | 2,294 | 4 |
| I13 | Explosive | 17 | 1,750 | 0 |
| I13 | Explosive + Ghost | 30 | 2,362 | 1 |

On the straight the stock beam already catches many targets. On the bend
the wider beam finds enough extra contacts to make the weaker hits pay.
The best result still comes from putting the weapon on the straight in
the first place. Damage is effective HP removed by this weapon during
the battle. A breach ends measurement early.

**How to get there.** Full arsenal, island 41001, army 778, draw 4.
Build Machine guns at AE14 and AE13, then Rifles at R20 and M14 on
waves 2 and 3. Add a Grenade launcher at S20 on wave 4. Save Ghost
after wave 1. Fit Explosive and Tracer on all four guns as they arrive
after waves 3 and 5. Skip the next offers. Buy the Railgun before
wave 9, fit Explosive and keep Ghost in reserve. All these actions use
real offers and the usual 15 HP. This is a selected example. After a
reload change the earlier defence reached wave 10 with only 1 HP.
Trying the available support parts uncovered this Tracer line.

## Does one opening still travel well?

Take the first example of each layout from island 41000 and cross it
with armies 777, 778 and 779. Keep draw 4, the Full arsenal and the
same 215 Scrap of light weapons. The script checks the enemy types,
equipment and arrival ticks match across islands. Lane assignments,
travel time and buildable ground can differ. Use only Arsenal weapons
and orders. The [shared harness](harness.mjs) checks the eligible roster.

The first Machine gun covers the most road cells, counting a shared cell
once per incoming route. Put the second where it covers the most of those
same cells or the most new ones. Reserve both candidate tiles when
planning support so **only the second gun moves**. Buy support as above.
Save Ghost and take Explosive, then skip every later part. The Tracer
example above is separate.

| Layout | Island | Foot Guard | Raiders | Siege corps |
| --- | ---: | ---: | ---: | ---: |
| Fork | 41000 | 15 / 15 | 15 / 15 | 2 / 2 |
| Pincer | 41001 | 2 / 3 | 1 / 3 | 0 / 0 |
| Switchback | 41002 | 15 / 15 | 15 / 15 | 8 / 5 |
| Three fronts | 41004 | 4 / 12 | 6 / 9 | 0 / 0 |
| Narrows | 41008 | 12 / 3 | 11 / 10 | 0 / 0 |

Numbers are Core HP after wave 8 for overlap / spread. Overlap led in
three pairs, spread in four and eight tied. Spreading saved 8 HP on
Three fronts against Foot Guard and cost 9 HP on Narrows. **Neither
opening changed survival to wave 9.** Both got through 12 of 15 starts.
This small screen gives a reason to pay attention to layout and a
counterexample to any claim that players must vary their opening to survive.

## Does the late recommendation change?

From the twelve surviving overlap positions, spend 190 Scrap before
wave 9 on a Railgun with Explosive. Place it at the longest straight
feeding towards the tower or by the most turns within four cells with
at most two cells lined up. Break ties by total cells in range. Test
both positions with and without Ghost and bank all remaining Scrap.
Stop at wave 12 or a breach. Count any earlier breach as zero HP.

- By wave 11 the straight led in four comparisons without Ghost, the
  bend in two and six tied. On Three fronts against Raiders the bend
  left 3 HP to the straight's 2. On Narrows the straight left 9 HP
  and the bend fell.
- Across 24 placements Ghost helped twice, hurt six times and tied
  sixteen by wave 11. At wave 12 it helped none, hurt seven and tied
  seventeen. This was a test of the same purchase held through four
  waves. A free refit after scouting could be better.
- By wave 12 both placements survived the same four encounters without
  Ghost. The three HP leads all favoured the straight. These late results
  reflect deliberately unspent income and one example per layout.

Run the [comparison](ground.mjs) from the repository root. The command
prints HP after each wave, both replay links and the paired totals.
The selected links also round-trip through the player replay decoder.

```sh
node studies/arsenal/lab/ground.mjs --links
```

[Y10]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6NDEwMDEsImFybXkiOjc3OCwiZHJhdyI6NCwiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDI0MSwibWciXSxbImJ1eSIsMjIyLCJtZyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMzM1LCJndW4iXSxbIndhdmUiXSxbImJ1eSIsMjI4LCJndW4iXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJmaXQiLDI0MSwiZXhwbG9zaXZlIl0sWyJmaXQiLDIyMiwiZXhwbG9zaXZlIl0sWyJmaXQiLDMzNSwiZXhwbG9zaXZlIl0sWyJmaXQiLDIyOCwiZXhwbG9zaXZlIl0sWyJidXkiLDMzNiwiZ3JlbmFkZSJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsMjQxLCJ0cmFjZXIiXSxbImZpdCIsMjIyLCJ0cmFjZXIiXSxbImZpdCIsMzM1LCJ0cmFjZXIiXSxbImZpdCIsMjI4LCJ0cmFjZXIiXSxbIndhdmUiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsid2F2ZSJdLFsiYnV5IiwxNjIsInJhaWwiXSxbImZpdCIsMTYyLCJleHBsb3NpdmUiXSxbIndhdmUiXSxbImNob29zZSIsLTFdXV0
[I13]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6NDEwMDEsImFybXkiOjc3OCwiZHJhdyI6NCwiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDI0MSwibWciXSxbImJ1eSIsMjIyLCJtZyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMzM1LCJndW4iXSxbIndhdmUiXSxbImJ1eSIsMjI4LCJndW4iXSxbIndhdmUiXSxbImNob29zZSIsMV0sWyJmaXQiLDI0MSwiZXhwbG9zaXZlIl0sWyJmaXQiLDIyMiwiZXhwbG9zaXZlIl0sWyJmaXQiLDMzNSwiZXhwbG9zaXZlIl0sWyJmaXQiLDIyOCwiZXhwbG9zaXZlIl0sWyJidXkiLDMzNiwiZ3JlbmFkZSJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsMjQxLCJ0cmFjZXIiXSxbImZpdCIsMjIyLCJ0cmFjZXIiXSxbImZpdCIsMzM1LCJ0cmFjZXIiXSxbImZpdCIsMjI4LCJ0cmFjZXIiXSxbIndhdmUiXSxbIndhdmUiXSxbImNob29zZSIsLTFdLFsid2F2ZSJdLFsiYnV5IiwyMDgsInJhaWwiXSxbImZpdCIsMjA4LCJleHBsb3NpdmUiXSxbIndhdmUiXSxbImNob29zZSIsLTFdXV0
