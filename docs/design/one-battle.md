# Phase II · One battle of ASCII Defence

**Design agreed · 2026-12-25 · [D82–D89 and scope decisions D90–D91](../ROADMAP.md#decisions)**

This records Phase II. The original roster, fixed fork, recovery, placed relic and
activation proposals below are historical. Use the [current product rules](../PRD.md#relics-discovery-and-intervention)
and the [next session](../ROADMAP.md#the-next-session) for discovery.

Design for the player who understands the mechanics, even if they never
finish the tech tree. After a narrow victory, they should already have
a different plan for the same island. The battle must earn that replay
without a permanent reward. See the [creative brief](redesign-brief.md).

## The decision that matters

Two roads converge before the Core. A shielded column reaches a bridge
that was safe a wave ago. There is enough Scrap for one significant purchase.

- **Concentrate.** Hold the column together under fire at the junction.
  A piercing Gunner can keep pressure on several shields. The risk is that
  a fast survivor has very little road left.
- **Distribute.** Break shields on the approaches. Guns further back can
  finish the survivors. The risk is spending heavily on a quiet lane while
  the other front collapses.

The next pack should visibly break earlier if the purchase worked. Give
the player a moment to see the road clear. The final wave tests the same
commitment through its boss and escorts. A late pivot remains possible at
a higher cost. This is an example to test, not a scripted rescue.

## Agreed rules

### Towers and growth

- Keep recognisable tower identities and persistent weaknesses. Any offensive
  tower, including a cheap Gunner, should be capable of carrying a suitable
  build. Support can define a build without dealing damage. Interactions
  carry the late game. Preserve the [Standard and Hard distinction](redesign-brief.md#agreed-design-targets).
- Scrap buys permanent functional choices **on that tower**. Each purchase
  locks out its sibling. Later tiers should present fresh, mostly independent
  decisions. Keep combinations understandable. Avoid universally optimal paths.
- XP provides numerical growth up to a cap. Combine passive experience
  with a kill reward. A tower placed late should gain its early levels faster
  than one placed at the start. An experienced specialist keeps an edge.
  A purchased specialisation should have a use immediately. A pivot means
  building or replacing a tower, with the loss of experience on sale.
- Reusing a favourite tower is fine. Changing a branch counts as adaptation
  when it changes how the defence works. Test whether ignoring the enemies
  and repeating the same purchases succeeds comfortably across battles.

### Island and enemies

- Generate the island procedurally from Build 1. Show it before building.
  Keep the Core on the east, away from
  spawners on that side. Allow plentiful legal sites. A few should be
  exceptional for a particular weapon, formation or emerging combination.
  Road geometry, neighbouring terrain and investment can change their value.
- Foundations convert vacant rough ground at increasing Scrap cost. Keep
  height cosmetic. Leave permanent scenery such as water and mountains
  visually distinct. Test a local interaction only if it can change a purchase.
  A site becoming desirable later is valuable even before the best sites fill.
- Give each battle a recognisable population. Let biomes bias that mix first.
  Defer direct biome modifiers until play shows a need. Show the major threats
  before commitment and upcoming formations several waves ahead.
- Use readable behaviours, soft counters and combinations. Occasional immunity
  to one effect is acceptable. Leave multiple responses to a major threat.
  Bosses and escorts intensify the battle's particular demands. A generic
  high-health finale risks forcing every build back to single-target damage.

### Discoveries and intervention

- Relics can transform a build. Most combinations should follow from the
  mechanics. Include a smaller set of exceptional conditional outcomes.
  Show prerequisites, including unmet ones. Early choices should leave
  several ways to pursue power. Eligibility never guarantees an offer.
- Give the player meaningful choices under uncertainty, with fewer
  acquisitions than in Hades. An offer can ask for a change of direction
  while there is still time to use it. A missed combination must leave
  a viable defence. Exact offer timing, previews, odds and counts are open.
- Let a sound defence run autonomously through ordinary waves. Keep continuous
  pressure, voluntary early calls after sufficient clearance and a reward
  for time saved. No separate clear bonus or ordinary actions during pause.
  Keep [the longer-run pace](redesign-brief.md#agreed-design-targets) distinct
  from a shorter first playtest.
- **Leading direction for testing.** A placed relic affects nearby towers
  and owns its active ability. Nearby towers and their investment can
  influence its strength. Allow both local interventions and remote rescues.
  No full-level or final-upgrade requirement. Leave recharge, movement,
  overlap, scaling and special cases open. Watch for routine relic shuffling
  and excessive rewards for concentrating all the towers at one junction.

### Reading a fight

Keep the [single tilted glyph grid](visual-direction.md#one-character-grid),
panning, ground-cell selection and visible upgrade parts. Aim for at least
30 visible motion updates per second. At the [everyday pace](build-one.md#first-playtest), first protect
threat recognition, then the player's understanding of the build, then
spectacle. Quiet routine effects during important events. Try simpler
enemy silhouettes with a recognisable behaviour cue, such as a cracked
shield visibly reforming. Judge the result in motion. Reserve the broader
art direction session until there is a fight to watch.

## The Crossing · proposed first playable scope

The Crossing is the first playable part of the redesigned game. Keep
[the earlier game](https://github.com/Argarot/ascii-defense/tree/pre-redesign)
on its branch. Use the regular game entry point and normal Pages URL for
the redesign when approved for release. Reuse systems that earn their
place. Do not add a second game mode or maintain two products on main.

Procedural generation is required. Persistence and progression are deferred.
The remaining limits are proposals for the [technical plan](crossing-plan.md).
[D92](../ROADMAP.md#decisions) authorises [Build 1](build-one.md) with
a shorter playable encounter and three local relics. The table below
describes the broader proposal beyond that first increment.

| Proposed scope | What it tests |
| --- | --- |
| Generated islands with ready sites and rough ground, repeatable by seed | Whether geography changes which positions merit a foundation over a specialisation |
| Two repeatable schedules, roughly eight continuous waves each, about eight simulation minutes, with three speed settings | Dense columns versus staggered pressure on both roads, through the final escort |
| Gunner, Frost, Tesla, Missile and Laser, with an initial permanent fork each and capped hybrid XP | Whether a player who knows the usual four towers has a reason to experiment |
| Around six enemy behaviours and a boss, with previews | Whether recognising a behaviour changes a purchase |
| One controlled choice between two placed relics | Whether an opportunity changes the build and a well-timed intervention feels earned |
| Build, inspect, specialise, sell, call, pan, pause, retry and see the outcome | Whether the whole battle is playable at its intended scale |

Echo repeating nearby attacks and Relay diverting a volley are candidate
examples. Simultaneously changing the map, income, enemy mix and relic offers
would make it hard to tell what changed the decision. Start with matched
resources and offers. Vary formation on a repeated seed. Then change the
island while holding the encounter steady.

## What would change our minds

1. Repeat the same purchase plan against both schedules. Then allow different
   placements and branches with the same tower types. Finally allow the full
   roster. Compare breach timing, Core health, spending and decisions through
   the boss. A single comfortable answer to both warrants another combat pass.
2. Look for two credible responses to the same crisis. Check whether a late
   specialist contributes without erasing the veteran's advantage. Watch for
   turning towers off to feed kills or parking cheap towers to mature.
3. At everyday speed with sound off, can the player identify the failing lane, make
   the intended purchase and explain what changed without pausing? If the
   effect hides the result, simplify the scene before adding artwork.
4. After a win or loss, ask what they want to try next. A repeatable simulation
   can expose a dominant strategy. Only players can tell us whether recovering
   was satisfying or whether they want another run.

Generating valid routes cannot establish balance. A single choice cannot
validate the full discovery pool, and a short battle cannot establish
long-run balance. Stop at this review before expanding the game. Keep
saving, progression, mining, crafting, the editor, cycles, endless play and the other
[parked ideas](redesign-brief.md#reopened-or-undecided) outside this build.
