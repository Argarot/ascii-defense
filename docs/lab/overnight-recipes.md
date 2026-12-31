# When can a Forge choice actually fire?

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

**Check the impact before offering an invention.** A player can put Near
on a Mortar and make it work, then pay 40 Scrap for Siege and disable
every Near recipe on that copy. The same warning would be wrong on a
Warhead Missile. A runner can cross its minimum range in flight.

This tests the [offline Forge](forge-joint.md) at `158194b`. The live
Forge previews links. The experiment combines its eight weapon families
and twelve paid branches with [24 additional families and two sets of
24 parts](forge-roster.md). It exercises the branches after installation.
For the effect of spending the money see [the purchase study](overnight-upgrades.md).

## Which choices collapse?

There are 44 weapon configurations including each branch separately.
Each accepts 24 casings × 24 fillings. **168 of the 25,344 builds always
behave like the plain weapon** under these fitting rules. Each impossible
casing accounts for 24 interchangeable blanks on that configuration.
The other 25,176 each released at least once on a staged firing range.

| Casing | Configuration | Why it cannot open |
| --- | --- | --- |
| Near, within two cells | Siege Mortar | A blast centred three cells away reaches back only 0.8. |
| Near | Gavel, Watch | Their nearest possible hits are 2.5 and 3 cells away. |
| Far, at least three cells | Press, Mine, Hook | Their farthest possible hits are 1.5, 2.6 and 2.5 cells away. |
| Grip, repeat the last direct hit from this cell | Toll | It never hits the same body twice. No sales or changes of occupant in this model. |

With a uniform two-casing draw, a player committed to any one of those
seven configurations gets the impossible casing in one hand in twelve.
It takes two of the four possible assemblies with it. The other 37
configurations have no proven absolute block. An invention can still
work on a different copy of the same family.

Check the opposite problem too. **Watch always satisfies Far.** Its
minimum distance is three and all its hits are direct. Far offers the
same timing as Contact with 1.6× the payload charge. That is a numerical
choice with no positioning challenge. A higher charge can still alter
kill timing and which enemy the next gun attacks.

## What does a successful release buy?

- **Shatter Gunner, full Guard.** Start with 48 shield and 16 hull.
  Shatter alone removes 24. Static + Stitch removes 20 and leaves a
  mark for a later direct hit. Static + Drain removes 52, leaving 12
  hull. Only the direct half retains Shatter's shield multiplier.
  Show the next shot when comparing a mark against an immediate hit.
- **Duel Cannon, two Scouts.** Put the second 1.6 cells behind the first.
  Both Fuse and Embers open. Fuse kills only the leader. Embers kills
  both. Duel requires no living neighbour within 1.5 cells. Fuse tests
  squared distance against 1.5, reaching about 1.225 cells, so Duel +
  Fuse can never start its promised chain on any of the 44 configurations.
  Embers reaches about 1.732. Bring the gap down to 1.2 and Contact +
  Fuse can chain. A preview that shows only the first explosion hides
  this difference.
- **Near Warhead.** Start a boosted, sprinting Courser 3.75 cells out.
  It moves 0.22 cells per tick for nine ticks before impact. At 1.77
  cells it opens Near. Crawler can likewise open Far by sweeping back
  along a file even though it starts the sweep on an adjacent crossing.
- **Ice + Pitch.** Pitch supplies chill only after the casing opens.
  Even one Deep Chill tower cannot start this loop by itself. Its effect
  expires exactly when it can fire again. Relay lasts six ticks against
  a sixteen-tick interval. A previous hit from another source can make
  it work. Keep this separate from a physically impossible trigger.
  [Earlier full battles](forge-joint.md#which-parts-are-doing-real-work)
  show the cost of buying that source.

**Review three interactions in the experimental code before balancing
them.** Hookwire gives the victim a 30-tick resistance to displacement
before Hook attempts its pull or Pump its push. It can cancel the
weapon's signature movement on that hit. Lock replaces Stitch's 60-tick
mark with its own 20-tick mark. Auger replaces Acid's 48-tick exposure
with 32 ticks. The damage still lands. Decide whether a shorter effect
should overwrite a longer one and whether the pin should replace the
movement before using these combinations to estimate variety.

## What the count measures

For each configuration and casing, find one opening before varying the
filling. Match the same formation and number of volleys without the
invention. By 38 ticks after impact, **22,962** fitted shots removed
more combined hull and shield than the plain control, **65** tied,
and **2,149** removed less. This includes every release, even when
the filling misses. It gives no credit for surviving marks, altered
position or what another tower might do next.

Gas, Skip and Dust each beat the control in 1,048 of 1,049 comparisons.
Pitch removed less in 534. Most fixtures deliberately put armoured
Heavies close together and stop launching shots after the first release.
Those conditions favour area damage and discount follow-up effects.
The 24 fillings produced 24 different sequences of damage changes across
these fixtures. Equal counts hide differences. Neither count establishes
how many tactics a player would pursue.

**Proposed next check.** Keep impossible fittings off that copy. Show
the missing prerequisite on conditional ones. Have the player predict
what happens to the second Scout, then vary the spacing and let them
change the casing or move the gun. Compare with choosing the same
finished pairs. If both menus lead to the same placement and the same
second kill for the same reason, this example offers no reason to add
assembly steps. For a longer comparison see [the two-offer study](overnight-inventions.md).

## Reproduce

Run from the repository root. The optional JSON lists each configuration
and casing, the staged scene, release tick, plain remaining hull plus
shield and each filling's gain rounded to six decimal places. Missing
scenes include the reason. The command fails on an unexplained gap or
a counterexample to a stated exclusion.

```sh
node tools/overnight-recipes.mjs
node tools/overnight-recipes.mjs --json
npx vitest run --project node --maxWorkers=1 packages/harness/src/lab/overnight/recipes.test.ts
```

The [probe](../../packages/harness/src/lab/overnight/recipes.ts) uses
[Battery](../../packages/harness/src/lab/forge/battery.ts) and
[Workshop](../../packages/harness/src/lab/forge/parts.ts) at 20 Hz with
the normal one-release limit. No links, sales or bonus charge. The pad
faces east on a straight crossing or a bend. Launch at tick 80. Stage
the prior hit, chill, damage, boost or volley count as needed. Grip
requires actual repeated hits, sometimes in one burst. A Deep Chill
shot during Mortar flight supplies the short timing window for Double
and keeps a Heavy in reach for Siege Grip. Follow through delayed effects
and shield recovery. These are constructed local states. No island,
arrival schedule, availability, purchase timing or win rate is inferred.
