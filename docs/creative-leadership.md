# Directing ASCII Defence with AI specialists

The way we make the game may matter more to Daniil than the finished game.
Use real decisions to practise directing people with deeper subject expertise,
learn game design and get better at working with AI. A successful session
can end with a better question, a discarded feature or a clearer delegation.

The [working agreement](../AGENTS.md) governs authority and publishing.
The [redesign phases](design/discussion-roadmap.md#redesign-phases) describe
the work. This guide shows how to lead it.

## Keep the right decisions

Daniil is creative director. He sets the ambition, describes the player
experience, sets priorities and resolves consequential trade-offs. The lead
agent owns the design recommendation, technical direction, coordination,
scope control and verification. Specialists own methods within their brief.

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

| Input | Example | Lead's response |
| --- | --- | --- |
| Observation | Fewer buildable cells felt more strategic. | Preserve the experience and investigate possible causes. |
| Preference | I want a visually full island. | Carry this constraint into comparisons. |
| Idea | Mountains could improve mining. | Explore benefits, alternatives and unintended incentives. |
| Hypothesis | Rising foundation costs could preserve scarcity. | Name what would support or disprove it and the cheapest useful test. |
| Decision | Height is cosmetic. | Record the approved direction and its reasoning. Reopen only for a material change. |

Develop original alternatives, including using an existing rule or removing
a system. For any significant addition, identify the decision, emotion,
replay value, creative ownership or visual identity it improves. Explain
what it costs to build, learn and maintain. At every significant review,
name a candidate to cut, combine or postpone. A finding that the current
solution suffices is useful.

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
give one worker the goal without the favoured solution. Rebrief workers on
later decisions they may have missed.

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
unknown. A playable test still needs approval.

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

At the wrap, revisit one prediction and what the evidence showed. Identify
one useful leadership move and one thing to delegate next time. Explain
the relevant design principle through a concrete example. Keep private
reflections and personal assessments out of Git.

Optional shorthand works in ordinary chat. **Brainstorm** expands options.
**Challenge this** seeks the strongest objection. **Research this** asks
for checked sources. **Validate this** asks for proportionate evidence.
**Recommend** asks the lead to take a position. **Park this** preserves an
idea without developing it. **Decision** records the chosen direction.
**Wrap** checkpoints work and updates the handoff. All operate within the
agreed scope.
