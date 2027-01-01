# Arsenal evolution · D143

[Open the playtest](https://argarot.github.io/ascii-defense/) · [Weapons and controls](../../studies/arsenal/README.md) · [Campaign data](../../studies/arsenal/lab/campaign.csv) · [Decision boundary](../PRD.md#design-roster)

**Keep Rotating for playtesting.** It gives a player four familiar starters,
four specialists and one expensive weapon each run. A smaller shop carries a
real cost. A player repeating the same mixed purchase plan won three fewer
cases than with all 16 weapons available. A player making choices from the
forecast finished with more different combinations of leading weapons.
The next decision for Daniil is whether the nine-weapon shelf gives enough
room to improvise while keeping that smaller list easy to read.

## A choice worth playing

[Start at the wave 10 draft](https://argarot.github.io/ascii-defense/#arsenal/choice).
At Hare Point the player already has Armour piercing. Burst fire is one
of three offers. Both branches take it. From wave 11 one keeps the
[original shopping list](https://argarot.github.io/ascii-defense/#arsenal/commit).
The other buys [four more Machine guns](https://argarot.github.io/ascii-defense/#arsenal/pivot).
Both enter wave 15 on 15 HP with identical earned parts. The mixed plan
spent 615 and lost. The second spent 640 and kept all 15 HP.
On another island, pivoting to Artillery with Corrosive mix and Twin
charge cost an eight-HP victory at identical spending.

Of 60 Rotating cases, changing purchase plans when a pair of parts
appeared **rescued two wins and gave up two**. That is enough to make
a real choice possible. It gives no reason to insist on a pivot each run.

## What earned its place

| Decision | Paired evidence | Change |
| --- | --- | --- |
| Expand shared parts | Every one of [197 reachable weapon and part pairs](../../studies/arsenal/lab/interactions.md) changed enemy HP or movement in a controlled fight. | Keep 24 parts, including conversions that open another fitting. Reserve three slots per weapon. |
| Show enemy equipment before choosing | In [one earned battle](../../studies/arsenal/lab/counters.md), exchanging EMP for Burst on a Sniper took the Core from defeat to 12 HP. Against the same tanks stripped of reactive plates, that refit improved 9 to 15. | Keep the two-wave scout. Generate orders without reading the player's purchases. |
| Let players bank Scrap | [Saving from wave eight](../../studies/arsenal/lab/economy.md) bought a heavy in 34 of 45 pilot runs but lost six wins. With the money in hand, one 190-Scrap bomber beat four guns on one island and lost to them on another. | Keep a heavy as a windfall. No required purchase or guaranteed rescue. |
| Make placement legible | [Two sites with 52 cells in range](../../studies/arsenal/lab/ground.md) had opposite responses to Ghost rounds. | Gold markers show one possible Railgun shot. Fitting Ghost adds wider guides. The weapon still turns to follow its target. |
| Resist adding redundant towers | The [returning blade, Sonic cannon and cutting torch](../../studies/arsenal/lab/candidates.md) each faced an alternative and a version without its defining behaviour. A cheaper Shockwave grenade nearly matched the Sonic cannon. | Keep all three executable in the lab. The new playable mounts have ten other roles. |

**The strongest surviving shortcut** is buying Machine guns as soon as
possible, ranking parts and ignoring the enemy forecast. It won 43 of
60 in each shop. Bare Machine guns lost every pilot. There is still a
reward for reading the road and choosing the right parts. On a selected
early hand one Railgun defended alone from wave six with 448 Scrap left
after the last fight. See the [solo Railgun controls](../../studies/arsenal/lab/interactions.md)
for what happened when the same weapon lost a component.

## Development record

The session started at 22:01 London time on 1 January 2027. The requested
window ran to 08:00 the following morning, with delivery as soon as ready.
The first [combat checkpoint](https://github.com/Argarot/ascii-defense/commit/53a635b)
reached GitHub around 22:14. The [first integrated shops](https://github.com/Argarot/ascii-defense/commit/e18242f)
followed around 22:21. Confirmation finished around 22:27. All times
refer to work in the active session. Browser, integration and publication
checks followed. Release status belongs to the PR and Pages run.

Use the [pilot results](../../studies/arsenal/lab/calibration.csv)
to compare Core HP on the same 15 map, army and draw combinations.
The four passes below share these cases. The table gives Rotating wins.
The pilot guided development and cannot validate the recommendation.

| Pass | Skip parts | Commit | Scout | Save | Pivot |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 · first implementation | 7 | 15 | 14 | 13 | 15 |
| 2 · pressure and attacks | 0 | 13 | 11 | 10 | 14 |
| 3 · starter reloads | 0 | 12 | 8 | 8 | 12 |
| 4 · usable drops | 0 | 12 | 9 | 7 | 12 |

1. **The opening rule failed.** Repeating just Rifles or Grenades with
   ranked parts kept every HP on all 15 pilot islands and armies. The
   first pivot script made different purchases or fittings in 40 of 45
   shop comparisons and changed final HP in none.
2. **Test pressure separately.** A higher late health curve alone reduced
   bare Full wins from seven to two. Both ranked plans still won 15.
   We kept the ramp, reduced the damage of fragments, explosive additions
   and second charges to one third, and lengthened the Burst cycle.
   Tanks spend six reactive plates, APCs two. The bomber now centres its
   three drops on a convoy. Smart bombs can lock individually. These
   changes were bundled for pass two, so its results cannot assign credit
   to one of them.
3. **Reject a repeat purchase surcharge.** In an isolated second-pass
   pilot, adding 5 Scrap per copy from the fifth onward, capped at 20,
   cut Flamethrower wins from 11 to five. Alternating Rifles and Grenades
   still won 14. We kept flat prices. Increasing the interval between
   Rifle shots from 0.6 to 0.85 s and between grenades from 0.95 to 1.2 s
   left ranked Rifle wins at eight and Grenade wins at nine. See the
   [adversary report](../../studies/arsenal/lab/spam.md).
4. **Remove wasted offers.** Review found a shop on island 58 offering a
   Capacitor without any energy weapon. The part pool now requires a
   compatible weapon in the current shop. Siege never fields heat shields.
   Plasma now also cuts through ordinary armour. A separate experiment
   kept eight choices and changed their timing. It changed no wins in
   [30 matched cases](../../studies/arsenal/lab/economy.md).

## What could still fail

The [fresh comparison](../../studies/arsenal/lab/campaign.md) crossed
20 unseen islands with three armies. Six policies played each case in
each shop. Two policies also replayed Full on a second draw.
That gives 1,200 campaigns and 9,935 distinct battle resolutions after
sharing identical inputs. Selected rescues are separate from those totals.

- **Terrain still matters more than some gear.** All five fitted policies
  in each shop won every Switchback. On Pincer the Rotating mixed builder
  won 6 of 12, the forecast builder four, repeated Machine guns three.
  Uneven runs are intentional. A whole class of reliable victories is
  worth watching.
- **Late pressure still depends on health.** Removing gear changed no
  outcome in 55 reached late-wave pairs for one committed builder.
  The same control rescued two wave losses for the forecast builder.
  All ten gear types had two feasible responses in selected squads.
  That does not show equal influence in a campaign.
- **Support has a weak spot.** At the same site and price, bare Harpoons
  rescued five wins over Snipers and Foam four over Machine guns. Bare
  Minelayers gave up five against Acid and rescued none across the
  [22 purchase decisions](../../studies/arsenal/lab/support.md). Check
  mine coverage before changing price or adding another weapon.
- **Smart guidance is situational.** In [270 paired scripted fights](../../studies/arsenal/lab/guidance.mjs)
  it improved 79 and worsened 50. Snipers saved 94 combined Core HP and
  Railguns cost 27. Removing only decoys saved 91 HP on guided boards.
  These controlled fights used extra HP to see every leak.

The [model audit](../../studies/arsenal/lab/models.mjs) checked 3,879
nonempty loadouts at two bearings. Distinct glyphs do not prove a player
will recognise a part in a crowd. [Eight paired stress fights](../../studies/arsenal/lab/parity.mjs)
checked visual and instant simulation agreement. Touch testing found a
second tap could remove a different fitting when the panel reordered.
The repeat guard now protects that action. Device emulation cannot
establish hardware performance, player comprehension or enjoyment.
