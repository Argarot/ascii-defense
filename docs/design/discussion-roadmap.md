# Discussion roadmap

**2026-12-26 · Phase V, playable increments** · [Current handoff](../HANDOFF.md)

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

## Visual review in sections

**Next session · Enemies and status.** Start the design review with a
muted fight on the normal island. Can Daniil recognise a threat on the
road, see its state change under fire and decide what to do? Check at fit
and close zoom. The [review plan](../ROADMAP.md#the-next-session) lists
the example islands. Agree on one readability priority before changing
more artwork.

| Later section | Question for the director | Bring to the review |
| --- | --- | --- |
| Terrain transitions | Where does a road, shoreline or change of ground become hard to follow? | The same bend with and without traffic, keeping terrain and hit testing fixed. |
| Tower detail and zoom | What extra information should a closer view reveal about a weapon or its upgrade? | A comparison at the same camera angle, including an active firing zone and links. Review [interface lettering](visual-direction.md#interface-lettering) separately from battlefield glyph density. |
| Relief and eventual biomes | Which cues distinguish regions without hiding the road or suggesting false combat bonuses? | Reopen with geography. Test enemy composition before climate-based weapon modifiers. |

**At each wrap**, explicitly say what the next session will cover and what
decision it needs. Leave later sections open. Further art, level-of-detail
rendering, terrain rules, XP, economy and balance need separate scope.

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

The [implementation proposal](crossing-plan.md) reports the review.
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
