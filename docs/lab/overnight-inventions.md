# Does assembling change the next purchase?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

Experimental, headless [Forge](forge-joint.md) comparison for
[#493](https://github.com/Argarot/ascii-defense/issues/493).
Iris, Repeater and these inventions are candidates. No live rules changed.

**Test finished inventions with one optional request for a later trait.**
The choice worth preserving is “keep Dust for my next invention or keep
Grip?” A finished offer can honour either request. The same preference
produced identical orders, fits and results in all **432** paired
replays. This checks equal access. It cannot tell us which presentation
helps players predict the better purchase or enjoy making it.

## Convoy 82600, twice

Tesla on 478 and Gunner on 476 leave 5 Scrap. At 22 seconds, the shop
checks again after 14 kills. The Core has 20 HP and the player has
55 Scrap. Both first inventions wait for a 90 Scrap weapon. First
purchase on 428 at 52 seconds, first breach at 54.8.

* **Glass present.** Choose Glass + Skip for Iris, reserve Dust. Buy
  another Iris at 432 at 78 seconds. At 90 seconds choose between Triad
  or Traffic with Dust or Hookwire. Take Triad + Dust. Every third
  Gunner volley can expose armour for the other guns. Fit the original
  and buy a Gunner at 474 immediately. Finish with 15 Gunners, two Iris,
  Tesla and **13 HP**. Without the reservation, the same Gunner purchase
  with Triad + Gas loses at 204 seconds. Reserving Grip for Grip + Gas
  on Repeater loses too. Repeating Iris alone loses at 118 seconds.
* **Glass denied.** Choose Grip + Dust on Repeater. Buy the second on
  474 at 78 seconds. Repeat to eleven copies for **5 HP**. Fit the same
  invention on Iris instead and it opens just four times before defeat.
  The forecast plan saves Static to deal with shields. Fitting Static +
  Gas on the original Tesla at 90 seconds and buying another at 523 at
  116 seconds costs the win. Saving Skip for Triad + Skip on Iris at
  432 at 112 seconds keeps 5 HP.

The simulation spends zero time in either menu. There were 30 game
seconds from offer to first purchase here. The second Gunner was
affordable when the later offer arrived. Deliberating during play could
therefore change this comparison. No human timings were collected.

## What the player knows

Before the first recovery, spend 115 Scrap on Tesla and 60 on Gunner.
At the first two-second check with at least ten kills, earn two triggers
and two payloads. Either assemble a pair or pick one of the same four
finished inventions. Learn it on one family and fit every copy for free.
Check for another affordable copy every two seconds.

| Hand | Triggers | Payloads | Plan chosen before these islands |
| --- | --- | --- | --- |
| Favourite present | Glass, Grip | Skip, Dust | Put Glass + Skip on Iris. Long shots feed a delayed blast on light hulls. |
| Favourite denied | Static, Grip | Skip, Dust | Put Grip + Dust on Repeater. A repeat hit in the burst exposes armour for later shots. |

Both weapons cost 90. In the swap control change only which family
receives the invention and gets repeated. In a separate access check
deal just two finished cards. One deal pairs the first trigger with
the first payload and the second with the second. The other crosses them.
Use the favoured pair, then Grip + Dust, then Glass + Dust on Iris,
then Grip + Skip on Repeater. Both deals expose each ingredient once.

| Single recovery | Convoy | Swarm | Raid | Wins / 72 | Full HP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Glass + Skip on Iris | 23 | 24 | 24 | 71 | 60 |
| Same on Repeater | 7 | 24 | 24 | 55 | 43 |
| Crossed cards, Glass + Dust on Iris | 24 | 24 | 24 | 72 | 64 |
| Glass denied, Grip + Dust on Repeater | 23 | 24 | 24 | 71 | 65 |
| Same on Iris | 16 | 10 | 24 | 50 | 25 |
| Crossed cards, Grip + Skip on Repeater | 20 | 24 | 24 | 68 | 55 |

Changing to the intended family rescued 16 and lost zero with Glass +
Skip. It rescued 22 and lost one with Grip + Dust. On seven Convoy maps
both wins became losses when we swapped families. On **82601** the first
offer came at 18 seconds with 49 Scrap. At 46 seconds choose Iris on
410 or, without Glass, Repeater on 457. Both orders finished with eleven
copies and 20 HP. Their swapped versions lost at 85 and 209 seconds.

The two uncrossed cards reproduced the four-choice plan exactly.
Against the crossed cards, access to all four cost one win with Glass
and rescued three without it. It changed no first purchase in either
case. The more serious objection is that **both four-choice hands
contained Grip + Dust**. A player could use the same Repeater order
and win 71 each time without pursuing Glass. On 82616 that order
lost while Grip + Dust Iris kept 6 HP despite only seven releases.

## What the player can save

At recovery, before seeing the next hand, keep the unused trigger or
the unused payload. Equivalently, mark one of those two traits on a
finished card to request follow-ups. At wave four (90 seconds) the
saved trait replaces the first fresh ingredient of its type. This
still gives four outcomes. The fresh control replaces nothing.

| First hand | Save the trigger | Save the payload |
| --- | --- | --- |
| Glass present | Grip for Repeater's burst | Dust for rapid Gunner fire |
| Glass denied | Static for Tesla against shields | Skip for Iris at range |

Use the saved trait. Among fresh triggers prefer Handoff, then Triad,
then the first other than Ice. Among fresh payloads prefer Pitch, then
the first. Use Gunner with a wholly fresh hand. Fit existing copies
and order the second family from then on. A control fits and orders
Gunner regardless of the spare. The forecast saves Dust if available
against Convoy and Static otherwise. Against Swarm and Raid it saves
Grip if available and Skip otherwise. No rule reads later combat.

| At wave four | Convoy wins with Glass / 24 | Convoy wins without Glass / 24 |
| --- | ---: | ---: |
| Continue the first order | 23 | 23 |
| Fresh offer for Gunner | 11 | 22 |
| Save trigger, choose recipient as above | 21 | 20 |
| Save payload, choose recipient as above | 22 | 23 |
| Save trigger, always Gunner | 2 | 22 |
| Save payload, always Gunner | 22 | 23 |

All these orders won all 24 Swarm and 24 Raid fights per hand. Every
late offer arrived and led to a purchase. After Glass, switching the
saved trait from Grip to Dust and changing recipients rescued three
Convoys and lost two. On 82616, Grip + Beacon Repeater kept 14 HP
and Duel + Dust Gunner lost. Without Glass, saving Skip instead of
Static rescued three and lost zero.

**The comparison that changes the recommendation.** On Convoy after
Glass, preserving Dust for Gunner rescued eleven and lost none versus
fresh Gunner. Against continuing Iris, it rescued only 82600 and lost
82616 and 82620. With Glass denied, following the forecast to Tesla
lost three and rescued none versus continuing Repeater. A forced
second purchase plan flatters the value of saving a part. Let players
keep the first plan.

Have the lead show both presentations in alternating order. Before the
second draw, ask which trait to keep and what purchase it could enable.
On a different hand watch whether the player predicts a trigger,
changes an order or deliberately passes. Time both decisions. Reopen
assembly if it helps players discover or explain a useful combination
they consistently miss on the same four finished cards.

## Reproduce

Use gameplay and Forge revision `158194b` with the
[orders](../../packages/harness/src/lab/overnight/inventions.ts)
and [runner](../../tools/overnight-inventions.mjs) here.

```sh
node tools/overnight-inventions.mjs
node tools/overnight-inventions.mjs 82600
```

The single-island trace reports ticks at 20 Hz. It lists purchases as
`tick/family@cell`. Zero for the first leak means no damage. All 24
islands from 82600 through 82623 face all three armies, with the
[Forge study's](forge-joint.md#reproduce) pack variants, 1.5× final
hull and shield, balanced ready sites, no links, branches, sales or
foundations. The island seed's drafts stream shuffles the remaining
triggers and payloads once each. Exclude Glass, Static, Grip, Skip and
Dust from fresh draws. The army and offer changes reuse each island,
so the rows are paired observations on 24 maps.

The runner first checks ordinary Tesla, Gunner and repeated Cannon
purchases on each island and army in `Battle`. All 72 replays matched
phase, tick, HP, kills and Scrap. The 1,728 candidate runs use the
Forge combat model. The 432 matching pairs comprise 72 encounters
× two first hands × three plans (stop, save trigger, save payload).
All plans were fixed before running the panel. The examples of
reversals were selected afterwards.

The original run played out every pair. The runner now checks that
each choice is offered and compares thresholds, recipes, families and
repeat orders before reusing an identical fight. This leaves 1,080
candidate runs on the same panel. It skips 432 duplicate menus, 144
uncrossed deals and 72 duplicate Gunner orders after saving Dust.
