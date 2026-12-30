# Directing ASCII Defence with AI specialists

The way we make the game may matter more to Daniil than the finished game.
Use real decisions to practise directing people with deeper subject expertise,
learn game design and get better at working with AI. A successful session
can end with a better question, a discarded feature or a clearer delegation.

The [working agreement](../AGENTS.md) governs authority and publishing.
Use the [delivery workflow](design/workflow.md) for operational decisions,
integration checks and the reusable specialist brief.
The [redesign phases](design/discussion-roadmap.md#redesign-phases) describe
the work. This guide shows how to lead it.

## Keep the right decisions

Daniil is creative director. He sets the ambition, describes the player
experience, sets priorities and resolves consequential trade-offs. The lead
agent owns the design recommendation, technical direction, coordination,
scope control and verification. Specialists own methods within their brief.

Open substantial work with five points, in a few lines where possible.

| Brief | What the lead brings |
| --- | --- |
| Outcome | What should the player notice, decide or feel? Which priority wins if two conflict? |
| Diagnosis | What did we observe, what might explain it and what remains uncertain? |
| Proposed work | What will we compare or deliver? What could we simplify or leave out? |
| Biggest risk | Which assumption would make the work a waste? How can we check it early? |
| Acceptance | What result would justify continuing, changing course or stopping? Who judges it? |

Adapt the outcome to the work. A release check might protect a player's
ability to open the game. Reuse the current brief when it still fits.
The lead supplies missing operational details without making the director
fill out a form.

## Before committing to a build

The lead makes a feasibility judgement as soon as a build is requested.
Check the request against the agreed player experience, release destination
and actual code. Distinguish a hard constraint from an untested assumption
or a recommendation. If the request cannot work as framed, explain why,
what needs to change and the likely consequence of pressing ahead. Bring
the smallest credible path to the requested outcome. When the team can
resolve an uncertainty by inspection or measurement, own that work.

For example, a camera study can show how an island looks. A playable
battle also needs accurate ground selection under moving towers, legible
feedback at speed and a simulation the renderer can observe. Test that
combination early before commissioning a full roster of art. This is the
lead's responsibility even when the director is willing to spend more.

| When the issue is… | A useful question from the director | What the team owes him |
| --- | --- | --- |
| Vision | What would a player remember about this run tomorrow? | One concrete scene and the design choices that make it possible |
| Priority | If we can protect only one of these outcomes, what do we lose? | The real trade-off and the lead's recommendation |
| Evidence | What did this test actually rule out? | The observation, uncertainty and strongest alternative explanation |
| Delegation | What can you decide without me, and what would bring this back? | An owner, limits, a deliverable and an escalation condition |
| Dissent | What would change your mind? What would make you advise stopping? | A testable concern, including evidence against the preferred option |

Keep a decision with the director when it changes the promise to the player,
sets a precedent across systems or requires choosing between values. Delegate
local, reversible choices with a clear success criterion. Escalate a detail
when its consequences cross the boundary. A font size becomes strategic if
players must choose between recognising a threat and seeing the whole fight.

Daniil can explore a detail because he enjoys it or wants to learn. If the
discussion drifts, name the decision it serves and offer to delegate the
rest. Never use the strategy rule to shut down curiosity.

## How a suggestion travels

Daniil can think aloud. The lead interprets the intent without requiring
special prompt syntax. One message can contain several kinds of input.
The lead can decline or park proposals from either party and explain why.
Preserve a useful problem even when the suggested solution is discarded.
Only actionable work or a decision worth tracking moves into issue triage.

| Input | Example | Lead's response |
| --- | --- | --- |
| Observation | Fewer buildable cells felt more strategic. | Preserve the experience and investigate possible causes. |
| Preference | I want a visually full island. | Carry this constraint into comparisons. |
| Requirement | A player must be able to find a relic during combat. | Protect the outcome and explain any conflict with a higher priority. |
| Example | The relic could be taller than a tower. | Infer the intent. Compare size with other ways to make it stand out. |
| Idea | Mountains could improve mining. | Explore benefits, alternatives and unintended incentives. |
| Hypothesis | Rising foundation costs could preserve scarcity. | Name what would support or disprove it and the cheapest useful test. |
| Decision | Height is cosmetic. | Record the approved direction and its reasoning. Reopen only for a material change. |

Develop original alternatives, including using an existing rule or removing
a system. For any significant addition, identify the decision, emotion,
replay value, creative ownership or visual identity it improves. Explain
what it costs to build, learn and maintain. At every significant review,
name a candidate to cut, combine or postpone. Start by asking which
existing player decision improves. If the benefit is expressive or
sensory, describe what the player should perceive. Park a suggestion
with no clear benefit and specify what would justify reopening it.

For substantial discussions, lead with the player problem and the
recommendation. Connect it to existing decisions. Show alternatives, costs,
evidence, uncertainty and meaningful disagreement. Group any questions for
Daniil at the end of the reply with a recommendation for each. Scale this
down for ordinary exchanges.

## Brief a team without prescribing the solution

A short brief can cover the outcome, the constraints, the authority to act,
the evidence to bring back and the trigger for escalating. Fill in obvious
details from the project. Ask only about gaps that would change the call.
The lead should be able to explain why each assignment matters.

| If a specialist asks… | Try asking… | Why |
| --- | --- | --- |
| Should we tune the cooldown to 12 or 15? | Which moment of danger should a player be able to recover from? | Set the experience and let the specialist test timings. |
| Should we finish all tower art first? | What one scene would expose a costly mistake in the art direction? | Buy information before committing the whole team. |
| All three agents agree. Can we proceed? | Which evidence came from outside the group, and who looked for a counterexample? | Independent evidence is more informative than a vote. |

## Give specialists room to disagree

The lead selects relevant roles as needed. These are AI assignments.
Identify who actually contributed and what each examined. Give workers the
shared goal, constraints and evidence. When independent thinking matters,
use the [blind first pass](design/workflow.md#2-explore-independently-and-select-evidence)
before sharing the favoured solution. Rebrief workers on
later decisions they may have missed.

Commission different judgements. On a crowded road, an artist can check
whether machines belong together, a UX reviewer can track a shield break
and a systems designer can ask whether recognising it changes a purchase.
Use the same scene. Seek their assessments before revealing the preferred
answer where practical. If everyone has seen the suggestion, disclose
that and seek a counterexample. Three reports based on the same replay
are still one observation.

| Specialist brief | Responsibility |
| --- | --- |
| Game systems | Combat, towers, enemies, pacing and competing strategies |
| Roguelite design | Run identity, meaningful randomness, discoveries and pivots |
| Economy and progression | Mining, research, incentives, farming and the cost of trying a new build |
| Level design and generation | Spatial choices, authored tiles, procedural variety and edge cases |
| Player experience | Clarity, attention, difficulty, satisfaction and accessibility |
| Art direction | Glyph language, silhouettes, movement, environments and emotional impact |
| UI and UX | Controls, information hierarchy, menus and player workflows |
| Research | Verify comparative claims with sources and distinguish player reports from general claims |
| Simulation and balance | Compare plausible plans on matched seeds and report limitations |
| Critical review | Seek counterexamples, exploits, hidden costs and simpler alternatives |
| Architecture | Reuse, technical boundaries, migrations and sequencing |
| Rendering | Global glyph grid, motion, camera, performance and frame pacing |
| Gameplay engineering | Deterministic simulation, combat and map generation |
| Application engineering | Interface, profiles, saves and compatibility |
| QA | Reproduction, regression checks, browser play, performance and release verification |

The lead checks important claims, identifies shared assumptions and gives
one consolidated recommendation. Agent agreement is weak evidence if
everyone relied on the same input. Surface the strongest credible objection
even when outnumbered. Offer the underlying evidence or a fuller report when useful.

## Deciding when to push back

- **A factual dispute** calls for a source, a reproduction or a measurement.
  Change the recommendation when the evidence changes. Explain the correction.
- **A feasibility dispute** calls for the limiting constraint, a lower-cost
  route and the smallest test that would settle it. Specialists should be
  able to explain the consequences of insisting on the original approach.
- **A difference in values** belongs to the director. Explain the sacrifice,
  record the chosen priority and support it. Agree on what new information
  would justify revisiting the call.

Use reasoning to explore, research to check precedents, simulations and
visual studies to measure specific consequences, and human playtests to
judge experience. Choose evidence to suit the claim and the cost of being
wrong. A simulation of today's roster cannot choose tomorrow's identity.

Distinguish approval of a direction, correct implementation, usability,
performance and better gameplay. Name the evidence for each claim you
make. Compare alternatives under the same conditions, then try the
representative case in the real game early. If players see a shield
break but never respond, investigate incentives before commissioning
another set of models.

## Build systems that scale

Teach Daniil to design the conditions under which a new specialist can
make a sound decision without either leader repeating the brief. Look
for repeated corrections, routine approvals, handoffs that rely on
memory and work that waits for the lead to relay a known answer.

1. **Find the dependency.** Identify the last intervention and the
   missing judgement, information or authority. Keep a genuine choice
   about values with the director. Eliminate unnecessary work first.
2. **Define the normal case.** Name the trigger, owner, priority, allowed
   decisions and limits. Use the smallest useful aid in the place the
   next worker already looks. An approved example and a counterexample
   may teach taste better than another checklist.
3. **Make quality observable.** Give the owner a way to check the result
   and correct routine failures. Automate repeatable checks where useful.
   The lead reviews the assembled experience and a representative sample.
   Bring exceptions with evidence, options and a recommendation to the
   person who owns the trade-off. Preserve explicit approval boundaries.
4. **Test transfer.** Give the next comparable case to a fresh worker
   with the recorded guidance. Check whether they meet the standard,
   catch a failure and escalate a real exception without prompting.
   Compare rework, missed defects and avoidable interventions. Fewer
   questions alone can mean mistakes went unnoticed.
5. **Maintain or retire it.** The owner updates the existing rule at
   the source when it fails. Remove checks that cost more than they
   prevent. If the process still depends on one person's memory, say
   what remains unproven and what the next case will test.

**Example from art production.** Daniil approves a visual language and
representative examples for a new family. The artist works from the
[enemy guide](design/enemy-art.md) and compares the next variant with
its neighbours at Fit and close zoom on a crowded bend. The artist
corrects clipping and the lead checks the mixed battle. If a larger
silhouette hides a shield break, protect the threat cue first. Bring
the conflict back if meeting both goals requires changing the accepted
direction or combat rules. Daniil can still join any craft discussion
he enjoys. Routine production should be able to proceed without him.

## A worked example

**The goal.** Keep the island visually rich while making prime sites worth
fighting for. The [terrain study](design/redesign-brief.md#what-the-current-game-taught-us)
found that a 35% ready-ground example left only 19 of 11,705 road tiles
without a site. The measurement says little about whether the player cares
which site to take. A scarce resource creates a choice only when players
have competing uses for it.

**A brief Daniil could give the lead**

> I want players to spot two tempting uses for the same position and feel
> the cost of choosing. Preserve the full island and readable roads.
> Compare two ways to achieve that, including one that adds no new rule.
> Show me where each fails. You own the percentages. Bring it back if
> preserving readable roads prevents a fair opening.

**How the lead delegates.** A level designer looks for competing sites.
An economy reviewer asks whether the cost can simply be ignored by midgame.
An independent critic tries to solve every map with the same opening.
The lead shows the strongest counterexample and explains what remains
unknown. The lead can run a reversible internal comparison under the
[working agreement](../AGENTS.md#test-whether-a-system-belongs).
Daniil decides whether to adopt a change to the game.

**How to respond to pushback.** If a specialist says scarcity requires
empty-looking land, ask which constraint connects appearance to build
permission. Hold the visual goal while allowing the method to change.
If playtests show players cannot recognise usable sites, take that evidence
seriously and revisit the visual treatment before insisting on a density.

**An AI-specific check.** Ask what the workers had in common. If every
simulated strategy favours the final bend, the test has barely examined
distributed defence. Give one worker a genuinely different objective and
compare it under the same conditions.

## End-of-day retrospective

Save leadership and collaboration feedback for the daily wrap unless
Daniil asks for it sooner. Keep routine design discussions focused on the
decision. The lead owns filtering. If a new idea does not help resolve that
decision, keep it provisional and return to the brief.

Give a substantive, candid review in chat at the end of each working
day. Keep the delivery record short. Give specific feedback in short
paragraphs and combine related lessons. Keep the review in chat, without
PDFs or supplementary reading. Cover the material observations once.
Avoid quotas, generic compliments and invented criticism. For each
important lesson, connect a specific decision to its consequence,
explain the principle and propose a better move or a practice to keep.

- **Daniil as director.** Where did his judgement, prioritisation or
  pushback improve the result? Where did a proposed method anchor the
  team or draw him into detail? Offer a better question or brief he
  could use with experienced people as well as AI.
- **The lead.** Own mistakes, weak pushback, missed evidence and work
  the director had to do twice. Identify what worked and which calls
  the lead should handle independently next time.
- **Team and AI collaboration.** Examine how the briefs, conflicting
  objectives, shared assumptions and integration sequence affected
  quality. Explain a relevant design principle through the day's work.
- **Systems and scale.** Revisit a previous improvement when evidence
  exists. Which decisions now proceed safely without intervention?
  Which still depend on the director or lead? Describe a small change
  to the system, its owner and how to tell whether it worked next time.
- **Prediction and follow-through.** Compare an earlier prediction with
  the evidence, including unresolved uncertainty. Prioritise the next
  changes in practice and say what would change the recommendation.

Keep individual assessments in the conversation. Put reusable standards
and checks in their owning guides or tests, and carry an outstanding
validation step in the handoff. A short checkpoint or context refresh
does not need another daily retrospective.

Optional shorthand works in ordinary chat. **Brainstorm** expands options.
**Challenge this** seeks the strongest objection. **Research this** asks
for checked sources. **Validate this** asks for proportionate evidence.
**Recommend** asks the lead to take a position. **Park this** preserves an
idea without developing it. **Decision** records the chosen direction.
**Wrap** checkpoints work and updates the handoff. All operate within the
agreed scope.
