# Forge Workshop · D138

[Play this Workshop](https://argarot.github.io/ascii-defense/?workshop=1) · [Twenty playable comparisons](../../studies/workshop/evidence/pairs-v3.md) · [Code and controls](../../studies/workshop/BRIEF.md) · [Earlier roster study](rosters.md)

**Keep strong commitments. Make it possible to recognise when the supply
of useful parts is drying up.** Try Switchboard alongside Direct fit before
choosing a permanent Forge. The most useful moment to watch is whether a
player can name the next tower they want because of something they just saw
a component do. A rough draw and a lost run are acceptable outcomes.

## Five minutes with the build

The `?workshop=1` link starts on wave one of a six-wave Discovery run. These
examples are also available in **Menu → Try a build**.

1. Open [Double stitch](https://argarot.github.io/ascii-defense/#build/fold2).
   Press **Launch wave** to test two Foldgates. A survivor returns to its old
   road and the seam cuts through bystanders on the way back. On this
   selected field the Core ends at 0 HP with neither part, 0 with either
   alone and 14 with both. Rewind and try a third part. Change both
   towers when testing a complete removal.
2. [Retort](https://argarot.github.io/ascii-defense/#try/retort) and
   [Skipper](https://argarot.github.io/ascii-defense/#try/skipper) reopen
   actual offers after two waves. Keep the existing towers. Spend the next
   50 Scrap on a familiar weapon or the one that fits the shipment.
   Reopen the link to branch from the same choice.
3. [Kiln wire](https://argarot.github.io/ascii-defense/#try/switchboard)
   earns 19 pulses from a Yoke and survives with 10 HP. The identical
   fittings with wires off lose. Now try
   [Lanterns](https://argarot.github.io/ascii-defense/#try/lanterns).
   Rewind, select site **03**, remove **Long throw** and launch again.
   The Core goes from 0 to 10 HP with 21 pulses either way. An earlier
   kill changes which road another tower attacks. See the
   [targeting trace](../../studies/workshop/lab/wire-loss.md).
4. Return to a fresh island. Use **Menu → Forge rules** to compare
   rules and **Menu → Versions** for earlier generations. **Share run**
   captures decisions, including the exact draw.

## When does it pay to change plans?

An adversary trained a single shopping list and bought only Escapements.
[Engineer](../../studies/workshop/lab/engineer.md) reads the board,
available fittings, enemies and supplier clues. The final panel suggested
that the list fails mainly on draws with limited Escapement stock. We
tested that observation on **48 more islands**, each with the same army,
one full-stock draw and one limited draw. We assigned draws before combat.

| Direct fit v5 | Repeat Escapement | Engineer | Engineer gained / lost | Bought another family |
| --- | ---: | ---: | ---: | ---: |
| Three Escapement parts in stock | 47/48 | 46/48 | 0 / 1 | 7/48 |
| One Escapement part in stock | 17/48 | 37/48 | 20 / 0 | 46/48 |

Starting the list with Engineer's single tower preserved these results.
Different draws change other offers too. This is evidence for a useful
decision under scarcity. It cannot identify the effect of one missing
part in isolation. [Matched examples](../../studies/workshop/lab/stock.md)
and [rows](../../studies/workshop/evidence/stock.json).

A separate [purchase test](../../studies/workshop/lab/pivot.md) held sites
and prices fixed, then changed all future purchases at the first Cargo
offer. In [v4](../../studies/workshop/evidence/pivot-v4.json), switching
won 45/64 versus 28/64 for staying. Switching rescued 18, cost one and
needed **both** shipped parts in six of the rescues. In the Retort example,
Morel with Split gills and Twine held 12 HP. All four alternatives lost.
In the Skipper example, staying held 13 HP and all four Last Wager paths
lost. These are scripted commitments. The experiment cannot measure how
often a human will want to pivot.

## Six ways to earn a build

All rows use the same 64 fresh island, army and draw triples in v5.
Numbers are wins. Read each row across. The trial begins with Escapement
and keeps losses. The policies get no workshop equipment or rewinds.

| Forge | What changes | First guess | Reconsider on draft two | Engineer | Engineer at full HP |
| --- | --- | ---: | ---: | ---: | ---: |
| Direct fit | Pick one immediately | 53 | 50 | 55 | 42 |
| Assembly | Wait a wave for a pair | 54 | 51 | 55 | 41 |
| Salvage | Kills determine the offer pool | 52 | 49 | 53 | 44 |
| Evolution | Trigger a fitted part to find its partner | 53 | 50 | 55 | 42 |
| Switchboard | One part powers a different tower | 54 | 56 | 59 | 48 |
| Shared plans | Put different families close enough to trade designs | 54 | 53 | 60 | 43 |

- **Starter pressure.** Engineer declining every discovery survived wave
  two in all 64 cases but won only 13. In Direct fit, taking discoveries
  gained 43 wins and lost one against declining. The rigid trained list won
  43. The easier first-guess shortcut won 53. Engineer gained seven and
  lost five against it. This opening still works too often for a claim
  that a thoughtful combination is necessary to win.
- **The cleanest comparison is Switchboard.** With the same actions up
  to the first defeat, Engineer gained five wins and lost one against
  Direct fit. Full-health wins rose from 42 to 48. Shared plans has the
  highest raw wins and also gets a placement preference in the buyer.
  The one-win difference between these modes gives no reliable ranking.
- **Changing course has a cost.** The first guess follows a fixed ranking
  among possible suppliers. The second rule checks the confirmed pair
  before committing the next purchase. On the
  [first v5 panel](../../studies/workshop/lab/signals.md) that second look
  raised Direct fit from 42 to 53 wins, with 11 gains and no losses. Here
  it fell from 53 to 50, gaining three and losing six. Keep the option open.

[Script](../../studies/workshop/lab/finals.mjs) · [Paired totals](../../studies/workshop/evidence/finals.json) · [Wave-by-wave rows](../../studies/workshop/evidence/finals.csv)

Islands 41001–41064 use army ID plus 1000 and draw ID plus 2000.
The 1,600 rows share these 64 inputs. A recorded kit means a tower
carried two or more parts. Check activations separately. This experiment
does not compare every opening weapon or establish a human win rate.

## How the adversaries changed the game

- **v1.** Two Dynamos bought at the start, with every later coin left
  idle, finished 32/32 undamaged. A [second attacker](../../studies/workshop/lab/rival.md)
  also beat the opening design by repeating Skippers.
- **v2.** Make Carbon brush depend on another weapon. Change later
  formations, pressure, solvent and the pool of parts. The two Dynamos
  now win 2/32, none clean. Changing the weapon alone left the shortcut
  viable. We also fixed a bug where reversing the purchase order on
  identical sites changed a 12 HP finish into a defeat.
  [Exploit probes](../../studies/workshop/lab/exploits.md).
- **v3.** Add charging Lanterns, occasional two-part shipments, inherited
  wounds and a second ignition for solvent trails. A fixed Skipper list
  still wins 64/64 in development. We dropped a proposed faster Lantern
  after one upstream purchase let the list keep all 30 wins while the
  informed rule fell from 23 to 15 on 32 fresh fields.
  [Pressure](../../studies/workshop/lab/pressure.md) · [Rejected sprint](../../studies/workshop/lab/cadence.md).
- **v4.** Four families have three parts available and the rest have one.
  On [24 islands with four different draws each](../../studies/workshop/evidence/v4-direct-20000.json),
  the earlier [informed rule](../../studies/workshop/lab/player.md) won
  76/96, taking the first card won 50 and the trained list won 62.
  Informed drafting first and taking the first card late won 70, the
  reverse won 59. But looking at the full supplier list once and then
  buying one family won **89**. That shortcut also won 30/32 in a
  separate confirmation. The earlier informed rule knew the army name
  from its seed before the first wave.
- **v5.** Keep the same stock, show two uncertain pairs, then reveal
  two confirmed names and finally all four. A supply clue promises a
  possibility. It cannot guarantee the needed part will appear.

Development used 16 islands with four repeated draws. From v1 through v4
the informed policy won 64, 56, 55 and 50, the same buyer declining parts
won 64, 8, 8 and 8, and the retrained rival won 64, 64, 64 and 22.
Repeated draws make this a poor estimate of typical difficulty. The later
panels above use different inputs.

## Which components earn space?

The quick encounters use a selected fifth wave with the original armies
and freely fitted parts. These tests measure what a combination can do.
Discovery tests measure what a player can assemble.

- [All 20 pairs](../../studies/workshop/evidence/pairs-v3.md) beat the best
  simpler fitting somewhere on the 64 fields per pair. Nine won at least
  once when every simpler fitting lost. Double stitch did that 14 times.
  Morel's Fairy ring beat the simpler fits on HP 52 times and lost twice.
  Yoke's Knot trap gained five and lost four.
- [All 150 legal kits](../../studies/workshop/lab/combinations.md) included
  unlisted fittings. Split Foldgates with Exit flare and Return ticket beat
  both named pairs and every simpler option on 12 of 32 fresh fields,
  tying on 20. Adding Recoil cord to a Yoke saved two runs and lost one.
  Keep free fitting.
- [All 45 mixed duos](../../studies/workshop/lab/partners.md) were tried
  in both orders. Dynamo with Escapement finished untouched on 35/48
  new fields against 17 for two Dynamos and 20 for two Escapements.
  Every field the mix survived also had a surviving duplicate defence.

## Reproduce locally

Run the relevant command from the repository root with the project Node
version. Generated files go to `out/workshop/`. The
[committed evidence](../../studies/workshop/evidence/) preserves the
original inputs and results. The simulation panels run outside CI.

```sh
npm run test:workshop
npm run build
npm run test:workshop:browser
npm run lab:workshop -- 4 direct 20000 96
node studies/workshop/lab/finals.mjs
node studies/workshop/lab/stock.mjs
node studies/workshop/lab/pivot.mjs 4
node studies/workshop/lab/wire-loss.mjs
node studies/workshop/lab/pairs.mjs 3
```

The Workshop is a reversible playtest. Player understanding, enjoyment,
physical touch input and sustained frame rate on real devices still need
observation. The [earlier game](https://argarot.github.io/ascii-defense/?classic=1)
retains its own rules and saved island links. Keep the [design roster](../PRD.md#design-roster)
and [overnight procedure](../workflow/overnight.md) in force before another pass.
