# Does this system earn its place?

Use this review inside the [delivery workflow](workflow.md). Choose
only the methods that can change the decision. A conceptual question
can end with a worked comparison. A game-wide review has its own
[schedule](../../CONTRIBUTING.md#6-how-a-session-runs).

The [agreement](../../AGENTS.md#test-whether-a-system-belongs) gives the
lead standing authority to test deletions in isolation. Start a review
when a repeated strategy ignores a supposed choice, a player cannot see
its consequences, two features compete for the same job, or new work
would depend on a challenged system. Keep unrelated work moving.

## One decision per review

1. **Define the experience.** Describe the moment that should change for
   the player. Identify what they would notice and do differently. Name
   the strongest evidence against our assumption before choosing metrics.
   Spectacle and ease of learning can justify a feature in their own right.
2. **Explore independently.** One specialist defends the current rule.
   Another gets the desired experience without the preferred answer.
   Ask for a solution with the rule removed, one that combines existing
   tools, and one that changes the premise. Compare cheap sketches before
   committing to code. A mature implementation should face the strongest
   plausible version of its challenger.
3. **Try to break it.** First describe how a player might ignore the
   proposed choice. If real combat evidence would change the recommendation,
   keep a known exploit. Replay the same purchases
   with a rule switched off to isolate its effect. Then let each design
   find new legal purchases, sites and counters from scratch. Try a
   favourite with one support purchase. If two systems overlap, test both,
   either alone and neither. Change the threats or available money to
   distinguish a fragile result from a durable one.
4. **Check transfer when claiming generality.** Freeze plans before trying unseen islands. Compare
   the same roads against different armies, then the same army on different
   roads. Report wins gained and lost separately, changes in tactics and
   an example where each choice matters. Count matched islands, including
   losses. Keep perfect hindsight separate from predictions. Never select
   a winner on the test maps and report it as a learned strategy.
5. **Watch someone play before judging feel.** Ask what they expect before buying. Observe
   whether they notice the consequence, change the next purchase and
   repeat the insight on an unfamiliar map. Reverse the order of variants
   where possible. If every version is trivial or impossible, find a
   more informative encounter before judging the rule. Simulations alone
   cannot certify readability, excitement or replay value.
6. **Decide.** The lead recommends keep, combine, rework, park or retire.
   Record the cost of being wrong. When a comparison stays inconclusive,
   name one missing observation and who will get it. No new dependency
   on the disputed rule until resolved. An approved cut changes the PRD,
   tests, player-facing copy and normal entry together.

This applies [MDA](https://users.cs.northwestern.edu/~hunicke/MDA.pdf)
to the relationship between rules, behaviour and experience. The
[Double Diamond](https://www.designcouncil.org.uk/resources/the-double-diamond/)
separates finding the real problem from exploring solutions.

## Ownership and follow-through

Use the existing issue, roadmap and handoff. No additional approval queue.
Record **purpose · status · evidence and counterexample · owner · next
decision or trigger**. Link reproducible commands and the tested revision.
Use the issue category from CONTRIBUTING plus `design-signal` for recurring
findings. Before assigning a dependency, check unresolved signals.

| Status | How to treat it |
| --- | --- |
| Proposed | A hypothesis with a reason to try it. |
| Experimental | Reversible investigation with a stopping condition. |
| Provisional | In play, still open to replacement. |
| Established | Supported by play and evidence. Reopen on a material contradiction. |
| Challenged | The lead owes a comparison before tuning or extending this rule. |
| Parked | Leave it out of new work. Revisit only for a named unmet need. |
| Retired | Removed from the current design. Preserve past evidence. |

Record availability separately. A feature may still be live while parked.
Shipping, passing CI and spending time on art never promote its status.
The lead owns technical follow-through. The creative director decides
consequential changes to the player experience.

## Before running a design study

Use the [design roster](../PRD.md#design-roster). Write down the new
decision, eligible weapons, exclusions and one observation that would
change the recommendation. Pass those constraints to each specialist.
Check the actual starting orders, branch selectors, drop pool, adversary
and fallback orders against them. A filter on the final table is too late.

**When asked for development, testing or an actual run**, implement the
interaction in isolation. Keep explicit brainstorming requests conceptual.
The lead supplies candidate mechanics, provisional numbers and a way to
play. Start with the decision. The shipped roster and old balance scripts
are poor defaults for discovering new behaviour. For a joint screen, name
what each new tower does, how an enemy responds and what a part changes.
Include a competing mechanism and a repetitive strategy. Verify the actual
roster before combat and reject unexpected fallbacks.

For a purchase claim, cross both purchases with the part fitted and skipped.
Match roads, opening, forecast, sites, time and money. A formation may
already favour one purchase. Keep ties, losses and the best case for
ignoring the feature. Stop when the comparison answers the question or
cannot tell the alternatives apart. Report a failed idea plainly.

Return a playable checkpoint and exact replay inputs, the trace of the
decision, paired outcomes, strongest objection and next action. Label
scripted drops, hindsight and differences from live combat. If blocked,
name the missing evidence. A story cannot establish a measured outcome.
See the [Forge example](../../studies/forge-screen/README.md).

A reintroduction deserves its own question. Identify what a new mechanic
makes possible, try the same system without the reworked tower and name
an alternative using an existing family. Keep the results out of ordinary
design totals. Check unrestricted shipped content only for functional QA.

## What to exercise

| Scope | Relevant check |
| --- | --- |
| Arsenal, paid branches, links | Use the [removal study](../lab/removal.md) for method. Rebuild controls from eligible base attacks. |
| Control and position | Compare the same weapon without its control effect, and compare buying a better site with improving an existing gun. |
| Enemies and forecasts | [Late pressure](../lab/late-pressure.md). Change the route or escorts while preserving bounty. Verify that a player can predict the danger. |
| Forge | [Offer swaps](../lab/favourites.md). Change the hand and try to win both ways with one build. Validate ordinary combat parity before using the speculative model. |
| Economy and progression | Compare spend, recovery, timing and the option to skip a system. [Salvage](../lab/salvage.md) shows why earlier rewards can confound a comparison. |
| Presentation and controls | Compare the same busy fight with a cue present, absent and simplified. Check actual touch input, motion, mistakes and comprehension. |

Routine changes run the checks their risks warrant. Use the scheduled
whole-game review to look for neglected systems and cross-system effects.
An unresolved contradiction can bring it forward.
