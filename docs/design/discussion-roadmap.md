# Discussion roadmap

**Phase V, playable increments** · [Current handoff](../HANDOFF.md)

## Strategic priorities

**Phases I and II are complete.** Read the [creative brief](redesign-brief.md)
and [battle specification](one-battle.md) together. The focused III–IV
review informed [Build 1](build-one.md). Keep [parked proposals](redesign-brief.md#reopened-or-undecided)
out of the baseline, including assumptions in older design notes.

Coordinate specialists under the [working agreement](../../AGENTS.md#collaborate-on-design).
Use the [playable release plan](../ROADMAP.md#playable-release-plan).
Use one [product specification](../PRD.md) through release. The Crossing
is a milestone. The menu and Forge preview already exist. The
[earlier six-weapon build](../lab/arsenal.md) preserved the tension of
pushing attackers back, but the director found the towers interchangeable,
the enemies hard to distinguish and the map mostly a question of efficiency.
[Three populations and distinct firing zones](../PRD.md#enemies-and-encounter-design)
give us a way to test those concerns. Whether they solve them is open.

**Current work.** Follow the [next session](../ROADMAP.md#the-next-session)
and [workflow](workflow.md). The reviews below are background and
reusable examples. Keep live availability separate from design status.

## Visual review in sections

**Enemy style agreed · D112.** [Siege engines and Clockwork](enemy-art.md)
can share a world and mix differently across biomes. Keep model selection,
role mapping and size open. The live Hinge retains its bend cue. Further Hinge work stays parked.

**Terrain direction agreed · D113–114.** Use recognisable obstacles on
rough ground and compose larger features across sites. Favour low joined rubble, keep pits occasional and soften edge cliffs.

**Playable baseline · D117.** The director approved the combined
[Arc revision](visual-direction.md#playable-baseline). Use the live
battle for the scheduled design review. Can the player follow a threat
and see the reason to respond? Judge recognition before changing enemy
scale. If players identify the threat yet ignore it, review the purchase
incentives separately. The table below includes prior checks for reuse.

| Section | Question for the director | Bring to the review |
| --- | --- | --- |
| Tower artwork and zoom | Can a player read a tower's job, direction and upgrades at rest? | All six weapons at the junction, then Base and both branch models in Lineup. Check the smaller Mortar against the ridge. |
| Attacks and status | Which weapon hit, and what changed for the target? | Use Next shot and Impact to compare events. Check mixed fire at normal speed and compare Traverse on Gunner and Missile Rack. Keep a shield break and a speed change readable at ordinary speed. |
| Relics and links | Can a player follow a bonus from its source to each beneficiary? | Overlapping links with quiet idle wiring, placement highlights and inspected totals. Leave parked imprint mechanics out. |
| Enemy scale | Can a player still distinguish a threat on the bend once it has more mass? | Keep the new weapons and relics fixed. Compare the current enemies with larger machines, including the closest pairs and shield breaks. |
| Interface and menus | Can players read the battle and understand their next choice on a tablet? | [Lettering options](visual-direction.md#interface-lettering), HUD, road forecasts, inspector, menus, manual and Forge. Keep focus and controls usable in both orientations. |
| Relief and biomes | What makes a region distinct while preserving a readable road? | Revisit with geography. Compare terrain height and material variation. Try different mixes of enemy forms. Leave effects on mechanics for a separate decision. |

At each wrap, name the next session and its decision. A review leaves
implementation, terrain rules, XP, economy and balance under separate scope.

## Redesign phases

The lead coordinates the [specialist briefs](../creative-leadership.md#give-specialists-room-to-disagree).
For each phase, bring Daniil the priority that needs his judgement, a
recommendation and the strongest reason to choose differently. The team
owns the supporting work. Keep the current phase in the [handoff](../HANDOFF.md).

| Phase | Work and expected result |
| --- | --- |
| I · Creative direction · complete | [D78–D81](../ROADMAP.md#decisions) settle the creative brief, constraints and scope. |
| II · Gameplay and visual identity · complete | [D82–D89](../ROADMAP.md#decisions) establish the decisions and visual priorities for one battle. Validate the resulting experience in play. |
| III · System interactions | Trace the agreed design from first build to replay. Reconcile the systems that earned a place. Produce a coherent specification with uncertainties and explicit cuts. |
| IV · Technical strategy | Identify what to reuse, extend or replace. Cover renderer, simulation, procedural generation and data boundaries. Recommend a staged architecture and implementation plan with major risks and acceptance criteria. |
| V · First playable release | With explicit approval, build The Crossing as the redesigned game. Review visual quality, distinct strategies, terrain and discovery before expanding. |
| VI · Production and expansion | After design, technical strategy and production approval, build the approved scope, complete the UI and art, balance and test with players. |

## Focused review

This was the original scope for Builds 1–2. Placed relics are now parked
under D128. The [implementation proposal](crossing-plan.md) reports the review.
The [scope revision](../ROADMAP.md#decisions) brings generation into Build 1
and defers persistence. D92 adds relics and a complete short battle.

Limit Phases III and IV to what The Crossing needs. Trace placement, a
wave, combat, a permanent purchase, a relic, a breach and a restart through
the actual code. Identify what to keep, change and retire. Test assumptions
about projection, input, simulation, replay, generation and deployment
against the repository. Bring the strongest technical objection.

Plan three increments with evidence required at each step. Start with
generated islands, rendering, ground selection and placement. Follow with combat from opening
to boss. Add relics, compare builds and validate the integrated experience.
Preserve the normal entry point and the old game on its branch. No separate
mode. Assess release readiness independently from internal milestones.

D98 sets the direction for Build 2. [D105–D109](../ROADMAP.md#decisions)
record the encounter choices, the cut and the visual agenda. The
on-road preview must convey the groups and their paths. Tapping the
road or entry should reveal details inline while combat continues.
Keep the release feature list open.

## Phase II opening review

**What would make someone replay a single battle with nothing left to
unlock?** The [Phase II conclusions](one-battle.md) turn this question into
the following future playtest. Leave the wider roster and balance open.

1. **Combat and enemies.** Trace a near breach with enough Scrap for one
   purchase. Compare two defences on the same island. Follow the decision
   through the final wave, including the cost of a late pivot.
2. **Battlefield and discovery.** Identify where geography or a surprising
   interaction changes a purchase. Explain how an experienced player could
   recognise and exploit it. Separate tactical variety from different damage
   numbers or artwork.
3. **Art and player experience.** Describe how the player reads the danger,
   the intervention and the relief at typical speed. Decide what should
   quiet down when many machines fire at once. Use the
   [existing studies](visual-direction.md) as references.
4. **Independent challenge.** Try to win both ways with the same purchases.
   Identify what can be removed and what existing rule already suffices.
   Keep a credible counterexample in the lead's recommendation.

**Bring back** a single comparison of what the player watches, fears and
does differently. Daniil judges whether those choices feel distinct enough
to build the rest of the design around. If the two plans converge, revisit
combat before adding progression.

## Later reviews

- Revisit how terrain affects a purchase with contrasting formations and biomes.
  Review discoveries once the battle supports different strategies. Reuse working systems where
  they help. Keep precise camera tuning and individual recipes for later.
- Test any proposed economy, progression or cycle against a demonstrated
  need. Compare with leaving it out. Trace both a fresh profile and one
  with everything unlocked. Preserve a quick return to battle after a loss.
- Review [separate activity screens](visual-direction.md#separate-activity-screens)
  for glyph legibility, accessibility, controls and information density.
- Revisit [persistence](../../packages/app/src/persistence.ts) when saved
  runs or permanent progression earn a place. Legacy save compatibility
  is outside the scope of The Crossing.
