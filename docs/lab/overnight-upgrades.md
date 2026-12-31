# What should a paid upgrade still do?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Keep a reliable answer when an invention misses. Test a single
specialisation per tower.** On the same two islands, changing the army
reversed which Missile upgrade won. No other family showed that reversal
by victory. This is evidence for keeping a consequential targeting choice
available. It gives little reason to require two paid branches on every
family before adding discoveries.

These are [live combat](../PRD.md#towers-specialisation-and-experience)
rules at `158194b`, with no starting links placed. The invention proposal
below is on paper. The live Forge grants nothing at kill ten.

## A purchase you can get wrong

On island **82621**, put Tesla on 385 and Gunner on 409 for 175 Scrap.
In both armies the tenth kill came at 18.45 seconds with 43 Scrap in hand.
Save for Missile at 313. Watch for a Heavy among Guards in Convoy or
Carriers releasing Scouts in Swarm.

| Next order after Missile | Convoy, first Missile at 76 s | Swarm, first Missile at 58 s |
| --- | --- | --- |
| Warhead for 40 | 86 s, won with **8 HP** | 72 s, fell on wave three |
| Cluster for 40 | 86 s, fell on wave eight | 72 s, won with **15 HP** |
| Gunner at 432 for 60 | 90 s, fell on wave eight | 76 s, won with 12 HP |
| Another Missile at 314 for 160 | 120 s, fell on wave six | 100 s, won with 5 HP |

Warhead sacrifices splash to double the direct hit and seek the most
remaining hull plus shield. Cluster widens splash to 1.75 cells. In
Convoy the first breach was at 56.2 seconds. Both branches had 48 Scrap
available at purchase, held 13 HP entering wave six and spent exactly
1,155 by the end. Warhead earned 893 in kills, Cluster 872. The first
Gunner afterwards arrived at 108 versus 106 seconds. In Swarm the
branches had 46 at purchase. Warhead fell before the next Gunner.
Cluster bought it at 78 seconds. Choosing by an early health reading
alone would miss the Convoy result.

## Did it travel?

Before running, the prediction was that Surge would beat Relay against
Convoy and lose to it against Swarm. **Only health supported that
prediction.** Five of 24 islands reversed their final HP preference.
Surge saved five Convoys over Relay and cost no wins anywhere. For
Missile, Warhead saved five Convoys and lost one versus Cluster. It
saved zero Swarms and lost seven. Both directions occurred on 82621
and 82622. These examples were selected after the run.

Each win count is out of 24 in **Convoy / Swarm / Raid** order. Changes
are paired wins gained / lost over all 72 fights against buying a second
copy. The last column counts wins where the sibling, a second copy and
going straight to Gunner all failed. Each comparison keeps the first
three towers fixed.

| Family | Second copy | Gunner instead | Branch | Branch wins | Gained / lost | Sole wins |
| --- | --- | --- | --- | --- | --- | ---: |
| Gunner | 12 / 24 / 24 | same | Pierce | 11 / 24 / 24 | 2 / 3 | 2 |
| | | | Shatter | 8 / 23 / 24 | 0 / 5 | 0 |
| Frost | 17 / 24 / 24 | 20 / 24 / 24 | Deep Chill | 24 / 24 / 24 | 7 / 0 | 2 |
| | | | Ice Shards | 21 / 24 / 24 | 4 / 0 | 0 |
| Mortar | 8 / 24 / 24 | 13 / 24 / 24 | Siege | 9 / 22 / 24 | 1 / 2 | 0 |
| | | | Wide Burst | 12 / 24 / 24 | 5 / 1 | 1 |
| Tesla | 18 / 23 / 24 | 14 / 24 / 24 | Relay | 17 / 23 / 24 | 1 / 2 | 0 |
| | | | Surge | 22 / 23 / 24 | 4 / 0 | 3 |
| Missile | 10 / 21 / 24 | 15 / 22 / 24 | Warhead | 20 / 16 / 24 | 11 / 6 | 4 |
| | | | Cluster | 16 / 23 / 24 | 9 / 1 | 1 |
| Laser | 2 / 20 / 24 | 3 / 23 / 24 | Focus | 11 / 23 / 24 | 12 / 0 | 7 |
| | | | Sweep | 4 / 23 / 24 | 5 / 0 | 0 |

- **Try without Shatter here first.** It never improved final HP over
  Pierce or buying another Gunner. Tesla already deals double shield
  damage. A defence without Tesla could give a different answer.
  Siege also had zero sole wins, but [other sites](removal.md#where-cuts-hurt)
  can reverse its value. Do not cut either based on this order.
- **Compare with the cheap escape.** Focus saved twelve over a second
  Laser but also eight over switching to Gunner. Wide Burst saved five
  over a second Mortar, then saved only one and cost two against Gunner.
  Deep Chill won all 72. Treat universal slow as a [separate
  challenge](control.md) before building on it.
- **Keep failed purchases in the denominator.** All 864 branch orders
  paid. Nine second Missiles, thirteen second Lasers and one Gunner
  after Laser went unfunded. Saving can kill you. The branch gains
  include that advantage. Every Raid order won, leaving little evidence
  for a preferred branch there.

## Try the existing choice in place of another recipe screen

**Proposal.** At the first shopping check after kill ten, select a finished invention
and the family that will remember it for this battle. Show the same
four combinations as the [parts comparison](../../packages/harness/src/lab/overnight/inventions.ts).
Each copy may stay basic, take a normal 40 Scrap branch or commit to
one learned invention. No stacking on that copy. Subsequent copies can
choose differently. A later offer at wave four can teach another
family. Begin with free installation just as in the comparison. Then
repeat both designs at 40 per installation to separate affordability
from the value of the choice. Keep the same offer clock in both.

Walk through **Convoy 82600** with Tesla 478 and Gunner 476. Live kill
ten comes at 20.30 seconds with 41 Scrap. On the unmodified order, the
first leak leaves 17 HP at 55.55 seconds. Missile 332 arrives at 78
seconds and Warhead costs 40 of 50 available at 88. That leaves ten
and delays Gunner 428 from 90 to 112 seconds. Warhead finishes at
2 HP. Cluster, skipping to Gunner and waiting for a second Missile all
lose on wave five. The second Missile never arrives.

Now change only the hand. These are **intended decisions** after the
offer. The live timings above cease to be predictions once combat changes.

1. **Glass available.** Give Tesla Glass + Skip. Its first eligible
   contact with a light hull leaves a delayed burst on the moving
   escort. Fit 478 now, forfeiting Surge on that copy. Save for Missile
   and Warhead for the Heavies. If the bursts clear the escorts, repeat
   the learned Tesla near a second approach instead of paying for a
   bigger blast on Missile.
2. **Glass replaced by Static.** Give Gunner Grip + Dust. Repeated hits
   by the same gun expose armour. Fit 476, then buy a 60 Scrap Gunner
   ahead of the kill zone, leaving space between the two guns to avoid
   interrupting repeat hits. Try a 105 Scrap Cannon behind the patch.
   This trades the early Missile plan for opening armour near the bend
   and hitting it while exposed. Unmodified Tesla is still eligible for
   Surge if that fails.

The offer arrives at the next two-second check, at 22 seconds with 55
Scrap. At 40 per installation the opening fit leaves **15 Scrap** either
way. The next Gunner needs another 45, the Missile 145. No new currency,
inventory or second assembly visit. Pause only for the two offers, with
no simulation time lost. Wall time to read, select and fit needs observation.

**Strongest objection.** Blocking a branch on a fitted gun can remove
the combination the player wanted to invent. A free fit may also become
automatic, with no reason to keep a paid fallback. Show both versions
to a player in reverse order on a second island. Allow stacking in one,
hold prices and offers equal, then remove Glass. Ask which gun they
would leave bare and what they buy next. If stacking creates a different
viable attack the shared choice prevents, keep the interaction. If the
same defence works regardless, try the [junction shortcut](overnight-adversary.md)
before adding another layer. The combat panel cannot decide feel.

## Reproduce

From the root, prefix these with `sh tools/cloud.sh` in Cloud.

```sh
node tools/overnight-upgrades.mjs
node tools/overnight-upgrades.mjs 82621 missile
node tools/overnight-upgrades.mjs 82600 tesla --cap
```

The [runner](../../packages/harness/src/lab/overnight/upgrades.ts) uses
the [arsenal shop](../../packages/harness/src/lab/crossingSweepArsenal.ts).
Start with 180 Scrap, buy Tesla and Gunner, add the tested family and
take one of the orders above as soon as affordable. Repeat basic Gunners
thereafter. Check cash every two game seconds. Rank ready sites and
facing by occupied road centres in base range, counting the common
road twice. No relocation, foundation, rotation or sale. Same budget
and income rules throughout. Timing, kill income and total spend can
diverge. This tests a committed position with a fixed follow-up.

Stop at islands 82600–82623 × three armies × 23 orders = **1,656
battles**. The Gunner control runs once per matchup. One pilot island,
82600, is included. Its 495 Scrap stop allowed the cost of two Missiles
after the opening but flattened all twelve Tesla cases to losses.
Use normal spending for the panel and also inspect HP at launch of
wave six, counting earlier deaths as zero. The tool prints both readings,
mean outlay and kill income including losses, and strict reversals by
island. Pass one seed and family for a checked replay with accepted
orders in ticks at 20 Hz. Neither the repeated armies nor the many orders
on each island are independent players.
