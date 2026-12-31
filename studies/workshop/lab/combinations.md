# What is worth trying outside the catalogue?

**Try [Exit flare with Return ticket][fold].** Each crossing blasts nearby
raiders. A survivor can blast a second group on its way back. On island
28401 against Twin lights, two Foldgates made 26 flares and nine returns.
The Core had **14 HP** left. Group travel held seven and Double stitch
held five on the very same sites. Exit flare by itself held five. Return
ticket by itself and the bare towers both lost.

The catalogue is a starting point. Retain free fitting and show the parts
actually installed when a player shares a modified build. The strongest
argument against adding more recipes is that only six of 40 unlisted pairs
ever beat both catalogue pairs at the suggested sites in this small screen.

## Cases where the third slot matters

All four links start before launch. Test, rewind and toggle the named
part on **both** towers. The result screen compares against bare towers.
For a one-part difference, compare your two launches.

- On [Last Wager, island 28217][cash], keep Long bond and Inheritance
  fitted. Cash out pays immediately near the Core, overriding Long bond.
  It triggered 28 times but reduced final HP from 15 to six.
- On [Switchyard, island 28407][saved], two Yokes with Extra knot and
  Bloodhound lose. Adding Recoil cord pulls survivors back 19 times
  and leaves one HP.
- On [Switchyard, island 28431][lost], the same change costs the run.
  The pair holds ten HP. The triple triggers Recoil cord 14 times and
  loses. A trigger counts a settlement that pulled one or more enemies.
  The island, post positions and army seed differ between the two examples.

## What survived a second look?

Each row below uses **32 fresh encounters**. Compare HP with the best
alternative **on each field**, giving the alternatives hindsight.
Wins gained and lost report only survival reversals. An HP improvement
with a full set can coexist with a win using fewer parts.

| Positions and kit | Alternatives | HP higher / lower / tied | Wins gained / lost |
| --- | --- | ---: | ---: |
| Suggested · Foldgate, Exit flare + Seam ripper | Both catalogue pairs, both singles, bare | 7 / 1 / 24 | 0 / 0 |
| Split · Foldgate, Exit flare + Return ticket | Both catalogue pairs, both singles, bare | 12 / 0 / 20 | 0 / 0 |
| Suggested · Foldgate, Tandem arch + Return ticket + Seam ripper | All seven proper subsets | 16 / 1 / 15 | 0 / 0 |
| Split · Same Foldgate triple | All seven proper subsets | 17 / 0 / 15 | 0 / 0 |
| Suggested · Last Wager, add Cash out | Long bond + Inheritance | 1 / 11 / 20 | 0 / 0 |
| Split · Yoke, add Recoil cord | Extra knot + Bloodhound | 7 / 7 / 18 | 2 / 1 |

The Yoke result reversed the initial guess. The third piece had cost two
wins and saved none on the first 16 fields. Calling it a trap would have
missed two rescues. None of the 40 triples on either initial layout
survived a field where **all** its proper subsets lost. The selected
Foldgate triple also had no such win on fresh maps. That finding is
limited to these fifth waves at 15 starting HP.

## Coverage and method

[Run the screen](combinations.mjs) twice from the project root.

```sh
sh tools/cloud.sh node studies/workshop/lab/combinations.mjs
sh tools/cloud.sh node studies/workshop/lab/combinations.mjs --split
```

Generation four, Workshop wave five. Each family has one bare setup,
four singles, six pairs and four triples. The two copies have identical
fittings. Dynamo instead has one adjustable tower and one plain Skipper.
All 150 kits use the public purchase, fit and launch rules. Every proposed
fitting is checked. Only the assignments change within each comparison.
There is no search over asymmetric kits or six-wave acquisition here.

- The initial panel uses eight islands 28001–28008, each against two army
  seeds. Island 28001 faces 28101 and 28105. Add one to all three IDs
  for the next island. Each of eight army types appears twice.
- First use the suggested sites. All 40 parts registered at least once.
  All 140 nonempty kits had at least one field where every part triggered.
  Of 40 unlisted pairs, 39 beat bare and both singles somewhere. Six
  beat the better preset somewhere. No unlisted pair rescued a field on
  which both presets failed at those sites.
- To check for a ceiling from strong positioning, repeat on the same
  islands with a post near each approach. Clear the preset and buy the
  two towers for 100 Scrap, nearest available sites to (8,3) then (8,9)
  on the zero-based grid. The split layout left eight Last Wager kits
  without a field where every part triggered. Cash out never fired from
  those sites. Nine unlisted pairs beat both presets somewhere, seven
  also beating the best simpler fit in the same encounter.
- Within each layout, freeze one challenger per question. Require at
  least one joint activation. Rank by survival changes in the direction
  tested, then frequency of HP changes in that direction, then total
  HP advantage. For a harmful addition, compare each triple against each
  two-part subset separately. Resolve exact ties in catalogue and mask
  order. Retry the chosen kits and only their listed controls on 32 new
  fields. Suggested starts at 28201/28301 and split at 28401/28501.
  Increment both seeds together. These separate panels cannot isolate
  a placement effect against each other.

The commands write `out/workshop/combinations-v4.json` and
`out/workshop/combinations-v4-split.json`. In each family's table, the
four parts in catalogue order have weights 1, 2, 4 and 8. A kit's mask
sums its weights. The presets are 3 and 12. Rows follow the listed
fields and columns follow the masks. The HP table holds final Core HP,
the active table records which parts fired, and marks counts fields
with that trigger. The confirmation tables keep the candidate first.

[fold]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6Mjg0MDEsImFybXkiOjI4NTAxLCJkcmF3IjoyODQwMSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoiZm9sZDEiLCJ2ZXJzaW9uIjo0fSxbWyJyZXNldCJdLFsiYnV5Iiw0LCJmb2xkIl0sWyJidXkiLDMsImZvbGQiXSxbImZpdCIsNCwiZm9sZC1mbGFyZSJdLFsiZml0Iiw0LCJmb2xkLXRpY2tldCJdLFsiZml0IiwzLCJmb2xkLWZsYXJlIl0sWyJmaXQiLDMsImZvbGQtdGlja2V0Il1dXQ
[cash]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6MjgyMTcsImFybXkiOjI4MzE3LCJkcmF3IjoyODIxNywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoid2FnZXIxIiwidmVyc2lvbiI6NH0sW1siZml0IiwxMCwid2FnZXItYWR2YW5jZSJdLFsiZml0IiwxMCwid2FnZXItYm9uZCJdLFsiZml0IiwxMCwid2FnZXItaGVpciJdLFsiZml0IiwxMSwid2FnZXItYWR2YW5jZSJdLFsiZml0IiwxMSwid2FnZXItYm9uZCJdLFsiZml0IiwxMSwid2FnZXItaGVpciJdXV0
[saved]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6Mjg0MDcsImFybXkiOjI4NTA3LCJkcmF3IjoyODQwNywibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoieW9rZTEiLCJ2ZXJzaW9uIjo0fSxbWyJyZXNldCJdLFsiYnV5IiwzLCJ5b2tlIl0sWyJidXkiLDUsInlva2UiXSxbImZpdCIsMywieW9rZS1mb3JrIl0sWyJmaXQiLDMsInlva2Utc25hcCJdLFsiZml0IiwzLCJ5b2tlLXNjZW50Il0sWyJmaXQiLDUsInlva2UtZm9yayJdLFsiZml0Iiw1LCJ5b2tlLXNuYXAiXSxbImZpdCIsNSwieW9rZS1zY2VudCJdXV0
[lost]: https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6Mjg0MzEsImFybXkiOjI4NTMxLCJkcmF3IjoyODQzMSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoieW9rZTEiLCJ2ZXJzaW9uIjo0fSxbWyJyZXNldCJdLFsiYnV5Iiw0LCJ5b2tlIl0sWyJidXkiLDUsInlva2UiXSxbImZpdCIsNCwieW9rZS1mb3JrIl0sWyJmaXQiLDQsInlva2Utc25hcCJdLFsiZml0Iiw0LCJ5b2tlLXNjZW50Il0sWyJmaXQiLDUsInlva2UtZm9yayJdLFsiZml0Iiw1LCJ5b2tlLXNuYXAiXSxbImZpdCIsNSwieW9rZS1zY2VudCJdXV0
