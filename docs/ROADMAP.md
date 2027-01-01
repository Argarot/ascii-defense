# ASCII Defence · Production roadmap

[Product requirements](PRD.md) · [Play](https://argarot.github.io/ascii-defense/) · [Current handoff](HANDOFF.md) · [Decision record](#decisions) · [Release readiness](#release-readiness)

## Where the project is today

**Phase V · D143.** Daniil found the [Field Workshop](../studies/field/README.md)
in [#509](https://github.com/Argarot/ascii-defense/pull/509) intuitive.
The [15-wave Arsenal trial](PRD.md#design-roster) expands it with
specialists, costly heavy weapons, shared parts and equipment on familiar
enemies. Compare full access, a rotating selection and earned blueprints.
Can players anticipate a threatening formation and still choose between
sticking with their defence and changing it?

Keep the [projected battlefield and controls](PRD.md#interface-art-and-sound),
empty start and open construction. Preserve Field, the [Forge Workshop](lab/workshop.md)
from [#507](https://github.com/Argarot/ascii-defense/pull/507) and their
replays. The permanent roster remains open. Requested playable changes
include verified Pages delivery by default. Check the [handoff](HANDOFF.md#verify-before-resuming)
before describing the public build.

In The Crossing, D134 and D136 retire the three free relics, their
preview and two weapons from the eight-weapon build of
[PR #478](https://github.com/Argarot/ascii-defense/pull/478).
Use `36a1bc6` to reproduce the [combat lab comparisons](lab/removal.md).
Use the [handoff baseline](HANDOFF.md#verify-before-resuming) for playable
comparisons and `npm run session` for current release status.
[Close detail](design/visual-direction.md#camera-and-map-size) now adds a
third level to the battlefield while preserving the same map and combat.
The missing detail step is between Fit and 2×. Earning parts,
assembly and fitting remain under review. Use the [design roster](PRD.md#design-roster)
for new work. See [the latest decisions](#decisions) before reusing old studies.

In the director's six-weapon playtest the battle stayed fun, tense and
easy to follow overall. Individual enemies blended together, weapons
often felt interchangeable and the island mostly changed how efficiently
the same plan worked. The encounter update
tests whether different threats and firing zones change the plan itself.
Each Crossing island draws one of three eight-wave populations.
That battle offers six weapon families, eight specialisations and
one difficulty. Keep the separate visual studies for art reference.

**Priority.** Build playable content and mechanics in integrated increments.
Check that each mechanic works, that a player can see its effect and that
the encounter is playable. Give new content provisional values. Reserve
deliberate balancing for dedicated sessions with representative encounters.
Keep the [opening comparisons](lab/arsenal.md) as input for those sessions.

**Combat design review · D118–125.** The director could win with one of
each tower beside relics and stopped tracking threats after Tesla and
Missile went up. The [army trials](lab/armies.md) tested the roster in
isolation. They leave the player's incentive to change builds unproven.
Reward committing to one weapon within a battle. Watch for repeatedly
winning different battles the same way. [Cannon and Pump](#combat) add two
delivery methods. A [fixed purchase order](lab/brute.md) won 1,014 of
1,024 natural battles without interacting with the Forge or relics.
The [spending study](lab/commitments.md) shows that paid branches can
still change the cost of winning. The [removal review](lab/removal.md)
identified a simpler strategy. Read only whether the army is Convoy,
then repeat one of two lists near the junction. It won 754 of 768
fights without Frost, Pump, branches, foundations or starting links.
Keep this as comparative evidence. The current priority is the
[discovery decision](#the-next-session), including whether crafting
earns its cost. The [overnight comparison](lab/overnight.md) tests that shortcut again
with a single change of purchase. Discovery remains a design question.

**Last design review: 2026-12-29, after done row 48.**

The creative brief and single-battle review closed Phases I and II.
The engineering review covered only the first playable work. Review the
combined battle before wider production. Keep the scheduled review rule
in [CONTRIBUTING](../CONTRIBUTING.md#6-how-a-session-runs) alongside the
specific decision points below. A material design failure triggers review
immediately.

## Playable release plan

**Each gameplay session puts one usable improvement in the same game.**
A tower includes its price, preview, placement, attack, inspectable effect,
sale and relevant interactions. A new enemy includes its cue, encounter,
forecast and response. Pair technology with the first use that needs it.
A failed change stays off the normal build. Keep the last good battle and
report what failed. Discussion, review and a production go-ahead are
distinct decisions.

### Schedule and dependencies

A session is a focused working stretch. Ranges are planning estimates for
one integrated team, including the normal implementation, visual feedback
and tests for each change. No velocity history exists for a full roster or
external testing. Reforecast after each review. Calendar timing depends on
player availability, revision cost and release scope.

| Sequence | Likely sessions from this point | Prerequisite | What the player gains | Decision before proceeding |
| --- | ---: | --- | --- | --- |
| [Island](#island) | Reopened for trials | Cell generator tested in The Crossing | Defences that use different ground | Does a familiar opening lose its advantage on a different layout? |
| [Combat](#combat) | 6–11 | Three populations and six weapon families available | Visual review in sections, threat recognition, speed controls, XP, calls and an escorted boss | Does changing the plan improve a losing fight? |
| [Discovery](#discovery) | 3–6 | Compare discovery methods now. Review the selected approach with combat before a build. | Earned discoveries, visible combinations and one intervention | Does a run diverge when a hoped-for offer is missing? |
| [Full battle and alpha](#full-battle-and-alpha) | 7–12 | Integrated battle review and production approval | Longer encounters, varied populations, complete navigation, teaching, feedback and a reason to retry | Which content and duration merit shipping? |
| [Continuity](#continuity) | 4–9 if included | Evidence that individual battles hold up | A meaningful next battle, safe persistence and possibly a cycle | What survives, what expires, and is this required at release? |
| [Beta and release](#beta-and-release) | 6–10 | Feature scope agreed, external players available | A legible, stable game that survives interruptions on supported devices | Release, narrow scope or return to a named failing requirement |

**Forecast.** The rows sum to 22–39 sessions without continuity, 26–48
with it. Reserve another 4–8 for rework after playtests. A browser release
with the outlined continuity work therefore has a low-confidence range
of **30–56 focused sessions**. A large research tree, custom editor,
external services or another distribution platform would require a new
estimate. Planning alternatives here are scope choices for one release.
No parallel product or second team is assumed. Do not use a percentage
complete based on the previous game's issues.

### Production decisions and ownership

Use the [delivery workflow](design/workflow.md) from the first suggestion
through retirement. One approved commission covers all work within its
recorded boundaries. Technical details and sequencing belong to the lead.

- **Creative director** decides the experience to protect, meaningful
  changes to rules or progression, adoption of experiments and launch scope.
  Bring back a playable contrast and the strongest reason to decline it.
- **Lead** sequences work, resolves conflicts, owns integration, status,
  QA and publication. Maintain a short rolling plan. Give each change a
  named player action and a condition that would halt further work.
- **Systems and procedural design** own rules, reproducible inputs,
  failure analysis and counterexamples. **Art, interface and accessibility**
  own how players notice and act. **QA and balance** challenge both with
  matched trials, browser input and observed play. The lead checks the
  evidence independently. Specialist roles can change per increment.
- Use the [issues](#active-work) for assignments and unresolved decisions.
  The tables below describe dependencies and proposed work. Only the
  commissioned portion is a build queue. Commission further items after
  the preceding decision, with stable IDs and an issue for each.

## The next session

Row 54 brings the review count to six since row 48. The next
[whole-game review](workflow/design-review.md) with Daniil is due
before choosing a permanent roster. Start with a fresh D143 run. Watch
the first choice with [enemy equipment](PRD.md#enemies-and-encounter-design)
in the forecast. Before explaining the rules, ask what the player expects
to get through and why they would keep their current defence or change
it. Compare that prediction with the fight. A combat simulation alone
cannot establish whether the player understood it.

**REL.0 · Which arsenal leaves room to improvise?** In the
[Arsenal comparison](../studies/arsenal/lab/campaign.md), hold island, army and draw
constant. Check when a missing favourite opens a worthwhile alternative,
when it closes off every useful choice and when the same repetitive
shopping list wins regardless. Record the price and timing of a heavy
weapon against what the same budget could buy immediately. Review the
largest reversal with Daniil before recommending a permanent default.

**MAP.4 · Does the island change the plan?** Compare different routes
and buildable ground alongside earned parts. Keep the army, offers and
budget the same. Test whether the same sites, a junction rule or a mixed
placement works everywhere. Compare open cells with a credible selection
of fixed sites on the **same** generated ground. Record where each helps
or hurts and what legal placement the restriction removes. Requiring
fixed sites needs evidence of a player benefit.
[The first comparison](lab/map-variety.md) shows why moving the merge
alone leaves a good compromise on many fields. The [Field comparison](../studies/field/lab/placement.md)
found a fixed set of sites could make blind stacking more effective.

**REL.0 · Does a drop change the next purchase?** [The historical menu study](lab/overnight.md)
addressed part of [#493](https://github.com/Argarot/ascii-defense/issues/493).
It cannot answer the new question. Apply the [eligibility rules](PRD.md#design-roster)
and [comparison procedure](design/system-review.md#before-running-a-design-study).

1. Screen a new attack, enemy response and component together. Keep branches
   and starting gifts out. Compare each purchase with and without the part
   on the same road, at the same price and with the same forecast.
2. Reproduce the tempting case and the strongest reason to stay committed.
   Separate a better result from a change in which purchase works. If a
   switch only rescues a guaranteed loss, voluntary appeal remains open.
3. Compare assembly to an equally timed finished find only when there is a
   decision worth exposing. Daniil decides what belongs in the game.

For a later quantitative test, label deliberately staged offers. To claim
frequency, sample the actual offer distribution on fresh islands and report
how often the opportunity arose separately from how often it was taken.
Use observation for player preference. No release or balance change follows
from a lab result.

## Island

**Question.** Can we fill the screen with meaningful territory while keeping
prime locations scarce? See [geography requirements](PRD.md#geography-and-construction)
and [measurement protocol](lab/cell-islands.md).

| ID | Playable change | Evidence and response |
| --- | --- | --- |
| MAP.1 | Complete. Draw the connected island, roads and terrain cell by cell. | Map identity survives display changes. The generator excludes eastern spawns and tests affordable openings. |
| MAP.2 | Adopted. Run the new coast into the corners of the field and retire the selector. | [500-seed comparison](lab/arsenal.md) and touch checks. The director accepted this geography for now. |
| MAP.3 | With MAP.4, recheck foundation openings against improving a ready site for equal funds. | The strongest rough site beat the best ready coverage on 150 of 500 maps. Measure whether exposure justifies its price before moving it. |
| MAP.4 | D140–141. Vary island size, entry count, approach and shared roads. Allow construction across suitable cells. | Compare placement decisions on matched armies. Challenge the strongest fixed opening. [Workshop baseline](lab/map-variety.md). |

## Combat

**Build 2 direction.** Give players a reason to change their defence after
reading the ground and enemy formation. Convoy, Swarm and Raid draw on
seven enemy types. All begin alike and diverge on wave two. The eighth
wave tests the population's main threat. A boss remains future work.

| ID | Depends on | What changes in the next playable fight | Evaluation and fallback |
| --- | --- | --- | --- |
| COM.1 | MAP.2 | Complete. Built Gunner, Frost, Mortar, Tesla, Missile and Laser with two branches each. | [Historical test report](lab/arsenal.md). Apply the [design roster](PRD.md#design-roster) to later work. |
| ENC.1 | COM.1 | Implemented. Show incoming groups on their roads. Entry, road and forecast inspection share an inline view of the schedule. | Without coaching, predict the threatened approach and choose a counter. Match groups to queued spawns, including overlaps. |
| COM.2 | ENC.1 | Implemented for playtest. A fixed blast, aimed beam and broad hunting area reward different locations. Tesla interrupts groups or concentrates its damage. | Compare free rotation against purchasing another firing position. Try the same opening across all three populations. |
| ENC.2 | COM.2 | Implemented for playtest. Introduce a behaviour and bring it back in a mixed formation. | Show two plausible responses, including a different use for an existing family. Keep the geography stable for this comparison. |
| COM.3 | ENC.2 | Check [base purchases](PRD.md#towers-specialisation-and-experience) at their intended cost and stage. | Demonstrate a useful unassisted action before any fitting, a reason to keep it and a poor matchup. Revise or withhold any family whose first useful action costs a second purchase. |
| COM.4 | COM.3 criteria | Shipped Cannon and Pressure Pump through [the tower workflow](design/add-tower.md) alongside the twelve branches available at that point. [#477](https://github.com/Argarot/ascii-defense/issues/477) | Does the Cannon want gaps in traffic? Show when pushing a target back through a firing zone helps. |
| ART.1 | ENC.2 | D117 brings Arc into play. Check road machines under mixed fire and measure tablet performance before the next model and lettering pass. | Follow one threat under overlapping fire at fit and close zoom. If the action disappears, remove visual competition first. Retain ground picking. |
| TIME.1 | ENC.1 | Give the player slow, everyday and fast speed during a real purchase. Use the existing replay as a reference. | Record time to notice, select and afford the action. If input consumes the window, fix the controls. Compare identical simulated outcomes at every rate. |
| ECO.1 | COM.1, ENC.2 | Cap numerical XP from time and kills. Make a newly purchased specialist helpful in a late wave. Show remaining growth, altered attacks and refund. | Compare a veteran, a late addition and a replacement bought from sale. Test kill concentration and parking. Check that growth leaves room for a late discovery. |
| TIME.2 | TIME.1, ECO.1 | Show early-call eligibility and bonus. Start a second wave while survivors remain. | Verify the reward tracks time saved and is paid once. Check whether always calling or never calling dominates. Keep the ordinary pause free of gameplay actions. |
| ENC.3 | ENC.2, ECO.1, TIME.2 | Close each schedule with a boss and escorts that bring back the island's main pressure. Give a readable result and retry. | Compare a concentrated defence, distributed one and late pivot through the finish. If every finale collapses to raw damage, revise escorts and arrival timing. |

### What earns a place in the roster

**Earlier concepts for review.** Use the [design roster](PRD.md#design-roster)
for current eligibility. Keep the following proposals separate from the
Field and Arsenal trials. Their weapons earn shared parts through play. The examples
below carry no approval for permanent upgrade menus.

| Candidate | Why buy the base and sometimes keep it? | Possible first choices |
| --- | --- | --- |
| Gunner | Cheap tracking fire switches immediately between spaced runners and interrupts shield recovery. | Rotary rewards sustained traffic. Stapler tethers a runner to a slower target. |
| Cannon | Arrives charged, hits the first body hard, then fires lighter rounds between charges. Useful against a mixed column. | Siege waits for full charge and carries excess force through a kill. Ram pushes. Canister scatters fragments. |
| Mortar | A delayed blast repeatedly covers the same crowded bend. Leaving it fixed keeps every shell there. | Walk the barrage along the road or lay mines during gaps. |
| Pressure Pump | A short water jet damages the whole cone and knocks light enemies back at a bend, even on dry ground. | Burn, chill or pipe stored pressure to one neighbour. Water and vents could enhance a fitting. |
| Crawler Depot | An armed patrol travels upstream around corners, concentrating its ammunition on one chosen road. | Split at the junction or board a heavy and fire at escorts. |
| Stamp Press | A contact stroke crushes a lone runner and briefly holds a survivor. Others pass during reset. | Crimp exposes one direct hit through plate. Clamp holds the leader longer. |
| Tesla | Arcs jump across nearby roads with no second tower. Wider spacing can favour the ordinary jump over a short loop. | Close a circuit for a second strike or form a stun wire with a partner. |
| Laser | A fixed beam pierces every body on a long straight, even behind a screen. | Focus on one target, split sideways or guide one visibly paired weapon. |

**Parked.** Frost and Missile Rack are outside normal play and research.
Only a specific new mechanic can justify a separate reintroduction test.
See [the conditions](PRD.md#design-roster). D141 tests ordinary explosives
on two new weapons so players can recognise the same effect on bullets.

The [Crimp calculation](lab/arsenal.md#stamp-press-on-paper) shows why
vehicle spacing matters. It leaves the base Press untested.

**Later validation.** A player can invest in the same defence to the
finish. Compare the same offer against keeping that plan, record the cost
of switching and show what a new mechanic buys. Test a different route or
spacing if the effect seems universal. Keep losses in the evidence.

### Dedicated balance work

Keep isolated price and damage tuning out of content sessions unless a
defect blocks play. Retain the repository gate and functional checks.
Once several formations, weapon roles and discovery interactions are
playable, schedule separate reviews.

- Compare opening viability, time to recover from a breach and cost of
  changing plan. Test repeated purchases against changing formations on
  matched maps using the [design roster](PRD.md#design-roster).
- Revisit after terrain, discovery and broader progression alter those
  choices. Check for dominant sequences and weak alternatives. Use
  playtests to judge feel and simulations to locate reproducible cases.

## Discovery

**Build 3 direction.** A player who understands the possibilities can
pursue a combination and still have a reason to improvise. Preserve strong
starts and occasional absurd outcomes. A discovery stays available across
compatible families for one battle. Players equip towers individually.
Review additional weapons
and parts together. Cut secondary systems before shrinking the selection
to a few predetermined combinations. The rows below are provisional.

| ID | Depends on | Playable checkpoint | What could invalidate it |
| --- | --- | --- | --- |
| REL.0 | D134–143 | Test new weapons and equipped threats with and without earned components. [#493](https://github.com/Argarot/ascii-defense/issues/493) | A particular counter becomes compulsory or assembly adds handling without changing a choice. Review simpler alternatives. |
| REL.1 | REL.0, joint combat review and implementation approval | Earn and preview attacks across families by the chosen method. Fit a second copy without repeating the design work. | A starting gift bypasses acquisition. Reject components that copy another purchase. A tiny fixed pool is out of scope. |
| REL.2 | REL.1 | Change how towers interact. Prototype one exceptional combination with visible eligibility and a natural interaction that works without a recipe. | Players need the manual to explain each hit, or the same missing part routinely makes decisions irrelevant. Prefer simpler composition. |
| REL.3 | REL.2 | Vary offers while preserving the same map and schedule. Compare a desired offer, a plausible alternative and a miss. | Unlock dilution, forced rerolls or waiting for a required item. Review opportunity timing and pool size. |
| ACT.1 | REL.1, stable combat | Try one ability in the chosen system. Compare a local save with a rescue away from the stronghold. Show charge, valid targets and why anything is unavailable. | Repositioning before every cast or firing on cooldown wins automatically. Revisit ownership and targeting before adding abilities. |
| READ.1 | REL.3, ACT.1 | Follow a crowded build at everyday speed. Inspect an altered attack, fitted parts and combined effects in the Forge and live. | If the player cannot tell what saved them, fix priority, timing and explanation before growing content. |

**System review before wider production.** Reconcile the final interaction
rules across attack families. Trace each transformation through target
selection, timing, damage, attribution, XP, cost, visual effect, inspector
and replay. Check trigger loops, multiple sources, changing equipment
during an attack, selling its owner and ending a battle during activation.
Present what to retain, revise and retire. Daniil judges the integrated
experience and the proposed release scope before Phase VI.

## Full battle and alpha

**Proposal for Phase VI.** Public playtesting already runs on Pages.
Alpha here means a complete representative player journey that can be put
in unfamiliar hands. These rows describe which decisions a production
commitment would buy.

| ID | Unlock condition | Playable increment | Review |
| --- | --- | --- | --- |
| RUN.1 | Production approval | Extend the opening, middle and finish in playable groups of waves. Keep a clear finale in every build. | Mark when a new threat, purchase or discovery changes a plan. Cut empty time and repeated chores. Test the duration assumption at actual speeds. |
| WORLD.1 | Stable generator and readable threat preview | Give a second recognisable region a distinct enemy mix. Use existing behaviours first and show the difference before commitment. | Hold roster and offers steady. If players ignore the region, strengthen its encounter identity before making damage depend on climate. |
| WORLD.2 | WORLD.1, MAP.4 | Consider one local interaction with a visible feature, with a preview that explains the change. | Skip the rule if it only gives one weapon a compulsory square. Retain scenic landmarks without a stat table. |
| SET.1 | READ.1, RUN.1 | Fill uncovered tactical roles individually. Play through a full battle with each new fork, body, discovery or boss. Update the Forge, manual and visual cues with the content. | A new item needs an identifiable use, failure, partner and an encounter where another choice is better. Merge overlapping roles. |
| SHELL.1 | First destination worth revisiting | Connect separate menu screens, battle, Forge, manual, settings and results. Provide a quick path back to play. Add a chosen launch screen when needed. | Count steps from cold start, loss and interrupted play. Keep a new island one deliberate action away from the result. |
| LEARN.1 | First full opening | Teach building, first launch, shield behaviour, fork and first discovery at the moment each matters. Give repeat players a shortcut. | Observe first play without telling anyone what to press. Repair the first point of confusion and repeat with a fresh player. |
| FEEL.1 | Stable encounter cues | Finish moving parts, enemy tells, biome landmarks and close-up detail alongside their busiest scene. Try sound for purchase, impact, danger and success, with mute. | Compare muted, reduced-motion and normal play. An audio cue can draw attention. The consequence must still be visible. |
| RESULT.1 | RUN.1, SHELL.1 | Explain how the Core fell, decisive wave, build and turning point. Preserve retry and a fresh island. | Before offering advice, ask what the player would change. If the conclusion is simply “grind”, investigate the battle. |
| BAL.1 | Stable full battle | Establish the Standard baseline, then test a harder experience against the same strategies. Preview what changes. | Test repeated favourites, distributed play, concentration, late pivots and wins without using discoveries. Adjust encounters before adding another difficulty. |
| ALPHA | Complete journey | Put a stable build in front of newcomers and experienced tower-defence players. Keep a known good version and a feedback route. | Observe an unaided loss and voluntary retry. Record quits, confusion and saturated strategies too. Decide which gaps block release. |

**Content planning.** Build a coverage table before committing a quantity.
Each row needs a player-readable cue, one reliable answer, a second credible
answer, a failure case, a formation that exposes the difference and an owner
for the presentation. Track gaps by behaviour, such as tightly grouped
targets, shield sustain, fast leaks and durable escorts. A numerical target
for how many entries to invent comes after this pass. The older quotas
and calibration bands applied to a different battle.

## Continuity

**Direction** is an individual battle with continuity across wins and
losses. **Timing and implementation remain open.** After discovery, discuss
what should pull a player into another battle. After alpha, decide which
parts belong in the first public release. Continue the same game if they
earn a place.

| ID | Smallest meaningful delivery | Evidence to expand or cut |
| --- | --- | --- |
| RETURN.1 | Show the consequence of a completed or lost battle in the next island choice. Start with a short linked sequence in memory. | Compare with immediate independent retry. If players feel forced to complete a sequence, preserve the simpler flow. |
| SAVE.1 | Once something valuable needs protection, save that state locally. Separate preferences, unfinished battle, durable unlocks and temporary sequence. Show safe recovery. | Test reload, two tabs, upgrade, denied storage, interruption and duplicate completion. Approve the support and reset policy before promising retention. |
| FORGE.1 | Compare a proposed learning tool with one lasting unlock that changes a real build. Revisit which responsibilities research and the Forge would share. | Does the new option get used? Can someone switch to an unfamiliar weapon without paying a grind penalty? Avoid a second menu selling the same decision. |
| CYCLE.1 | If the linked sequence succeeds, try a temporary gain that expires at a visible boundary. Show what persists and what happens on defeat. | A fresh start should change the next plan. Stop if avoiding loss, delaying reset or ignoring the cycle is rational. |
| BAL.2 | Repeat the full battle comparison with a fresh, partial and mature profile. Audit offer probabilities as the available pool expands. | Look for a tax on experimenting and for veteran builds that ignore geography. Reopen rewards before scaling enemy HP. |

Mining, ore tiers, lab research, recipes, minted tiles, a custom editor,
Heat, optional endless play, daily challenges and commercial systems have
no automatic delivery date. Their [reopening conditions](PRD.md#scope-decisions-to-keep-visible)
prevent a long-term idea from silently becoming a launch dependency.

## Beta and release

### Release readiness

**Proposed acceptance contract.** Agree target browsers and devices,
content floor by tactical role, save promise, difficulty expectations,
performance budgets and launch destination at production review.
Freeze additions at the external acceptance round. Keep improvements
playable while fixing defects. Resolve a failed requirement by correcting
it, explicitly narrowing the promise or holding the release.

| ID / owner | What must work | Evidence required before sign-off |
| --- | --- | --- |
| BETA.1 · Player research | A newcomer starts unaided, understands a loss and wants to retry. An experienced player can explain a different successful plan. | Observed sessions with build, hardware, input, seed, first confusion, first purchase and actual retry. Test again with unfamiliar players after teaching changes. |
| BETA.2 · Systems | Valid random maps, credible alternatives, no mandatory drop, no comfortable fixed list through every tested finish. | Versioned seed corpus with ordinary and extreme geometry, known failures and a held-out sample. Inspect reversals, losses and outliers. Re-run after content and progression changes. |
| BETA.3 · Interface and access | A battle can be completed with every supported input, including touch in both orientations. Preserve text, focus, non-colour cues and reduced motion. | Exercise each screen, dismissals, intended target and an aborted gesture. Check real phones and tablets in both orientations and the agreed Windows and Mac laptop browsers. Emulation is regression coverage. |
| BETA.4 · Art and performance | Threat, intervention and result remain legible on a busy island. Meet the agreed device budgets for startup, frame intervals, distinct animation updates and memory. | Capture cold load, peak traffic, clustered effects, zoom, background return and repeated restarts on named devices. Compare to 60 fps and 30 visible updates/s goals. |
| BETA.5 · Reliability | No known critical crash, input trap, invalid purchase, unrecoverable generation failure or silent loss of promised state. | Interrupt generation, pause, final kill, result and storage writes. Test a stale client against the new bundle, recovery and reset. Reproduce failures from recorded inputs. |
| RC · Lead and director | Licensed assets, correct attribution, release notes and controls, stable public build and tested rollback. | Inspect font and asset notices, clean install and upgrade, verify tested revision, CI, Pages assets, signed-out play and return to the last good release. Explicit go/no-go. |
| LIVE · Lead | A reported failure reaches a reproducible case and patch. | Triage launch feedback by harm, preserve compatible state, rerun the failing case and smoke-test the public build. Reopen content work after assessing release health. |

## Playtest programme

The lead brings a short report at each decision. Record the build, generator,
seed, schedule, offer sequence, device, speed and purchase differences. Keep
counterexamples. Report both the direction of change and what could explain
it besides the intended variable. A release claim needs observations from
people. A tool passing its own scenario is engineering evidence.

| Review | Compare | Record | Decision if it fails |
| --- | --- | --- | --- |
| Space | Tile and cell distributions, then two openings on one island | Fit area, usable sites, time in range, first breach and dead space | Keep coast and tune roads, or revise composition before more weapons. |
| Agency | Fixed list, then legal changes to fitting and placement across three populations | Threat identified, decision time, remaining HP, spend, outcomes that flipped in either direction | Look for a new mechanical opportunity that matters in some encounters. |
| Pivot | Early specialist, late new tower, sold-and-replaced veteran | XP, effective investment, time to contribute and recovery location | Change growth, income or sale cost one at a time. |
| Discovery | Expected offer, alternative, complete miss | Plan before and after, next purchase, missed synergy, reason to keep playing | Distinguish a bad draw from repeatedly needing the same piece. |
| Readability | Muted fight, ordinary and high speed, near and far zoom, phone, tablet and laptop | First cue recognised, mis-taps, overdraw, time until the road clears | Quiet competing effects or improve previews before adding detail. |
| Retention | Same-island retry versus new island, with and without a persistent reward | Actual voluntary retry, changed decision, quit point, later reliance on favourites | Revisit battle variety if rewards alone drive repetition. |

For stable comparisons rotate a small set of review seeds covering early
and late merges, sparse clusters, long straights and awkward coastlines.
Keep a larger independent set for outliers. Log the inputs to any failure
before tuning. Promote confirmed defects to regression cases. See the
[comparison method](lab/cell-islands.md) and [existing battle checks](design/build-one.md#checks).

## Risks and cut order

| Signal | First response | Protect |
| --- | --- | --- |
| Scope grows faster than player decisions | Remove duplicate economic layers, setup menus and recipes. Keep optional worlds and modes parked. | A strong standalone battle and a quick retry. |
| Islands look different but always play alike | Compare exposure maps and useful firing positions before spending art effort on new biomes. | Distinct opportunities and an intelligible route. |
| One favourite build wins everywhere | Repeat a counterexample with a different formation and the same money. | Commitment can remain rewarding. |
| Rare builds are spectacular but unreadable | Reduce simultaneous motion and show combined effects on inspection. | Clearly seen threats, intervention and relief. |
| Content takes longer than planned | Reduce the number of families, regions and modes. Preserve representative encounters and visual finish for those kept. | Complete decisions, access and reliability. |
| Progression discourages switching | Compare a fresh weapon with an invested favourite. Defer permanent raw power if the gap decides the fight. | Both new and experienced players can experiment. |
| Engineering effort doubles | Retire temporary comparisons at sign-off. Isolate historical tests and label the content they cover. | One set of live rules, one browser entry and rollback. |

## Session ledger

Shipped numbers are permanent. Planned work uses names. The earlier
[ledger through 43](https://github.com/Argarot/ascii-defense/blob/74ac2db6f41164f226883fcb9e3b71ccb504445e/docs/ROADMAP.md#session-ledger)
and [historical item tree](https://github.com/Argarot/ascii-defense/blob/74ac2db6f41164f226883fcb9e3b71ccb504445e/docs/ROADMAP.md#the-item-tree)
remain available for old code references. Carry the last entry forward
so it still counts toward the scheduled review. Use the review before
further expansion if the six-entry limit arrives first.

| Entry | Result | Record | Review |
| --- | --- | --- | --- |
| ~~43~~ | Previous spatial rework, historical | [Earlier plan](history/roadmap-74ac2db.txt) | Last numbered entry before the redesign |
| Creative and technical reviews | Direction and battle agreed, focused technical review | [Phase I](design/redesign-brief.md), [Phase II](design/one-battle.md), [implementation](design/crossing-plan.md) | Wider production remains open |
| ~~44~~ | First playable milestone | [Public battle](https://github.com/Argarot/ascii-defense/pull/439), [comparison](https://github.com/Argarot/ascii-defense/pull/440) | Player found the battle readable and enjoyable. Pace needs a live choice. |
| ~~45~~ | Glyph interface, manual and Forge | [Interface](https://github.com/Argarot/ascii-defense/pull/446) | Lettering and detail remain open for ART.1. |
| ~~46~~ | Cell-based generation trial | [Implementation](https://github.com/Argarot/ascii-defense/pull/449), [lab](lab/cell-islands.md) | Default retained during review. |
| ~~47~~ | Default cell islands and six tower families | [Playtest](design/build-one.md), [evidence](lab/arsenal.md) | D102–103. Revisit geography with biomes. Challenge dominant plans with a second formation. |
| ~~48~~ | Three populations, directional weapons and on-road forecasts | [Encounter rules](PRD.md#enemies-and-encounter-design), [technical checks](design/crossing-plan.md#build-2--make-a-purchase-matter) | D105–109. Test whether the threat changes the plan. |
| Combat design review | D118–124. Commit within a battle, change the solution between battles. | [Army trials](lab/armies.md) · [Pacing](lab/forge-pacing.md) | The cost of fitting an invention and the role of branches need a joint test. |
| ~~49~~ | Cannon and Pressure Pump, tower delivery workflow | [PR #478](https://github.com/Argarot/ascii-defense/pull/478) · [Workflow](design/add-tower.md) | D125. Compare charge and displacement with existing roles. |
| ~~50~~ | Third battlefield detail level | [Zoom and controls](design/build-one.md#reading-the-arc-battlefield) · [Zoom checks](../studies/visual-review/works/zoom.browser.test.js) | D127. Check a live bend with several weapons firing and confirm sustained tablet frame pacing. |
| ~~51~~ | Challenge systems and remove them in isolation | [Review method](design/system-review.md) · [First results](lab/removal.md) | D131. A fixed purchase order can bypass most of the current battle. |
| ~~52~~ | From a suggestion to verified delivery | [Workflow](design/workflow.md) · [#492](https://github.com/Argarot/ascii-defense/issues/492) | D132. Confirm a fresh team can act from the tracked brief. |
| ~~53~~ | Placement safety and battle feedback | [Controls](design/build-one.md) · [Overnight investigation](lab/overnight.md) | Confirm the preview before building. Inspect shots, impacts and menu controls on the same island. |
| ~~54~~ | Retire the demonstration features | [#487](https://github.com/Argarot/ascii-defense/issues/487) · [Roster](PRD.md#design-roster) | D134, D136. Six weapons. No relic tray, shortcuts, bonuses or preview. Check fresh start, stale commands, retry and signed-out delivery. |
| **Earned discovery and combat evolution** | *(NEXT · REL.0)* | [Design question](#the-next-session) · [#493](https://github.com/Argarot/ascii-defense/issues/493) | D143. Can players read enemy gear and choose whether to stay committed, refit or buy a different weapon? |
| **Forge · earned inventions** | REL.1 | [Combat rules](PRD.md#towers-specialisation-and-experience) · [Pacing](lab/forge-pacing.md) | Can a player anticipate a modified attack and choose a site for its next copy? |

## Active work

Only linked, commissioned work contributes to the tracker below. A closed
issue records disposition. Use the ledger for what actually shipped. Do not
derive release progress from historical issues or the number of hypotheses.

| Plan | Issue | Responsible for the next answer |
| --- | --- | --- |
| REL.0 | [#493](https://github.com/Argarot/ascii-defense/issues/493) | Lead to show a component-driven path without fixed specialisations |
| COM.3 | [#469](https://github.com/Argarot/ascii-defense/issues/469) | Combat design and independent review |
| ART.1 | [#442](https://github.com/Argarot/ascii-defense/issues/442) | Art and interaction with director review |
| TIME.1 | [#441](https://github.com/Argarot/ascii-defense/issues/441) | Encounter design and QA |

<!-- generated:state -->
*From GitHub via `node tools/plan-state.mjs`.*

**Open** REL.0 · COM.3 · ART.1 · TIME.1

**Closed** none
<!-- /generated:state -->

## Decisions

The current [PRD](PRD.md) resolves overlapping directions. D58–D77 record
earlier exploration. In particular D73 retires mechanical elevation and
D81 parks many of the preceding progression, tile and relic proposals.
The Phase II decisions control the battle. D90's reuse decision applied
to the first build. See [D1–D57 and original context](https://github.com/Argarot/ascii-defense/blob/74ac2db6f41164f226883fcb9e3b71ccb504445e/docs/ROADMAP.md#decisions)
or the [frozen offline copy](history/roadmap-74ac2db.txt). Historical
default approvals have no standing authority today.

| ID | Decision | Applies to | Status |
| --- | --- | --- | --- |
| D143 | **Broaden Field while keeping its readability.** Daniil approved a 15-wave trial with more attack types, ambitious shared parts, expensive late weapons and equipment on a small enemy roster. A forecast should invite a response without punishing a build. Reuse suitable sprites. | REL.0, COM.3, ENC.2 and overnight studies | Expands D141. Compare [three arsenals](PRD.md#design-roster) on matched runs at the existing game URL. Enemy equipment is independent of purchases. Keep D134–136 exclusions, D139 presentation and D142 delivery. Counts, tuning and permanent adoption remain open. |
| D142 | **Deliver playable changes without a second prompt.** Daniil approved merging [#509](https://github.com/Argarot/ascii-defense/pull/509) and requested this as the default for future playable work. | Requested ASCII Defence game changes | Supersedes D141's release hold. Use the [release procedure](workflow/release.md) through checked PR, merge, automatic Pages deployment and live verification. Honour any narrower instruction. Permanent adoption, unrelated PRs and GitHub settings remain separate decisions. |
| D141 | **Make each interaction predictable.** Daniil wants familiar weapon and enemy roles, simple effects that combine and parts that fit several families by a shared property. Test larger cell maps with varied routes and open placement. Fixed sites need evidence. | REL.0, COM.3, MAP.4 and autonomous work | Narrows D137–140. Justify deviations first, then explain and demonstrate how they work. Preserve the art and controls. A visual change needs a dedicated session. D134–136 still apply. [Candidate rules](PRD.md#design-roster) are provisional. D142 covers playtest delivery. |
| D140 | **Vary how islands play.** The Crossing was a QA milestone. D139 protects the art, camera and controls. Map generation remains open, including route structure and where a defence can work. | MAP.4 and future mechanics trials | Daniil reports repetitive play. Reopens the geography deferred in D102. [Measure placement choices](lab/map-variety.md) alongside visual variety. No new generator adopted. |
| D139 | **Preserve the game's identity in mechanical trials.** The flat map, replacement controls and prepared fifth-wave opening in [#506](https://github.com/Argarot/ascii-defense/pull/506) made the objective and first action unclear. Reuse the [Crossing presentation and controls](PRD.md#interface-art-and-sound). | Workshop and future mechanics work | Daniil's correction narrows D138. The Workshop keeps the root. Art direction and interface changes need separate approval. |
| D138 | **Make the Forge Workshop the current build.** Prioritise a wide range of working mechanical choices over a finished campaign. Challenge successive generations with informed play and repetitive strategies, then publish the results as soon as verified. | REL.0, COM.3, TIME.1 | Delivered in [#506](https://github.com/Argarot/ascii-defense/pull/506). Supersedes the separate route for new work in D137. Preserve the earlier battle and studies. Adoption remains open. See D139 for presentation. |
| D137 | **Develop new rosters together.** Generic starters carry the opening. Finishing with only ordinary reinforcements should be exceptional. Several changing offers can reveal a strategy, including powerful combinations for informed players. Preserve varied difficulty, losses and the option to commit. | REL.0, COM.3, TIME.1 | Daniil delegates changing any non-pillar rule in these experiments, including families, terrain, costs, health and mechanics. Supersedes starting new work from a fixed live roster or paper examples. Keep D134–136. Publish four trials and evidence via PR, checks and a separate Pages route. No adoption decision. |
| D136 | **Remove the relic system from play.** Overclock, Ember and Prism were an art demonstration. Delete their grants, placement, bonuses, instructions and preview. Preserve the separate art archive. | [#487](https://github.com/Argarot/ascii-defense/issues/487), D128 | Confirmed by Daniil. Supersedes the deferral in D128 and the gameplay portions of D92, D99 and D117. The integration owner must replace old positive tests with absence and surviving-action checks, then verify the deployed build. No compensating bonus or new progression. |
| D135 | **Let commitment pay.** Losing and poor draws belong in a roguelite. Sometimes a surprising drop should tempt a player away from a good plan. | REL.0, REL.1, ECO.1 | Direction confirmed. Start the next comparison without permanent specialisations. Replacing them with component-driven paths is the leading proposal, pending a design decision. This revises the priorities in D82, D119, D130 and D133. |
| D134 | **Separate shipped and eligible weapons.** Remove Frost and Missile Rack from normal play. Their presence in D125–126 is historical playtest coverage. | COM.3, REL.0, all design studies | Confirmed by Daniil. The lead may redesign any family around a new role. Test reintroduction separately against the new mechanic without that tower. [Roster and conditions](PRD.md#design-roster) take precedence over the earlier [Frost brief](https://github.com/Argarot/ascii-defense/issues/489). Archived artwork grants no eligibility. |
| D133 | **Explore earned discovery and combat evolution together.** Compare assembling and choosing inventions before assuming a crafting system. Keep the junction shortcut as a benchmark. | REL.0, COM.3 | Agreed next discussion. Acquisition, assembly, upgrade changes and production remain open. |
| D132 | **Delegate from intent through delivery.** The lead may decline or park proposals from anyone with reasons, or recommend replacements. One implementation approval covers the agreed scope through its specified destination. | All | Approved. [Workflow](design/workflow.md). Daniil retains consequential decisions and explicit post-playtest sign-off for experimental defaults. |
| D131 | **Challenge a system before tuning it.** The lead may remove, replace and combine whole systems in reversible experiments. Protect the experience, keep a working baseline and reserve roughly 20–30% of design effort for independent alternatives. | All | Approved. Difficulty regressions can reveal dependencies. Follow the [agreement](../AGENTS.md#test-whether-a-system-belongs). Adoption remains a director decision. |
| D130 | **Make adaptation to earned parts the main skill.** Enemy composition can bias the offer. Hunting a particular part is secondary. | REL.1 | Direction agreed. Acquisition details and component design are open. |
| D129 | **Add an intermediate detail level between Fit and 2×.** | ART.1 | Correction to D127. [#488](https://github.com/Argarot/ascii-defense/issues/488) tracks it. Keep the extra close-up for now. |
| D128 | **Park placed relics.** The three starting gifts were a visual demonstration. Future work assumes no free links. | REL.1 | [#487](https://github.com/Argarot/ascii-defense/issues/487) recorded the deferral. D136 retires them. |
| D127 | **Use one more level of detail across the playable artwork.** Keep ground ownership, roles, silhouettes and simulation unchanged. | ART.1 | Requested. The team chose 3.25× Fit for the highest battlefield density. Readability and device performance remain open. |
| D126 | **Keep the eight-weapon build as the default game for now.** Open the normal Pages root on a fresh island. Use explicit seeds for comparisons. | COM.4 | Approved. No change to combat values, Frost, specialisations or Forge rules. |
| D125 | **Build Cannon and Pressure Pump first, then return to the Forge.** Reuse the reserved heavy Gunner art on Cannon, keep existing upgrades and let a specialist team own delivery from the agreed function through Pages. | COM.4, ART.1, REL.1 | Approved for playtest. Both start as base weapons. The team retained Frost for comparison. Replacement, new branches and balance remain open. |
| D124 | **Design the Forge and the larger arsenal together.** The first playable pool must support several builds across families. The three-part, two-tower version is rejected. Protect distinct tower and upgrade roles. Reassess whether separate paid specialisations still earn their place. | COM.3, ECO.1, REL.1–3 | Scope constraints agreed. Ordered assembly preferred. Lineup, branch changes, structural parts and build scope open. |
| D123 | **Invent once per battle, fit per tower.** A family retains the technology it develops until the battle ends. Existing and future towers can use it individually. Keep the decision to equip a copy separate from the creative work. | REL.1–3 | Agreed direction. Acquisition, assembly, costs and implementation open. |
| D122 | **Reward commitment within a battle.** Mass producing one evolved tower can be the payoff. Compare late tactics across runs, including consecutive encounters with the same army. A reliably repeatable solution that plays the same way is the failure. | COM.3, ENC.2, REL.3 | Agreed criterion. [Firing counts](lab/forge-pacing.md) cannot establish convergence. |
| D121 | **Exploit enemy behaviour.** Players should be able to turn the enemy's own actions against it. Repeated openings are fine if consequential decisions diverge through the finish. Compare alternatives for one earned discovery system because stacking several would add complexity without establishing what each contributes. | COM.3, ENC.2, REL.1–3 | Pillar agreed. See D122–123 for the later direction. |
| D120 | **Every base tower earns its price alone.** A player can keep the original attack for a reason. Test it before showing upgrades. This catches designs whose only appeal is a future combo. | COM.3 | Agreed criterion, playtest pending |
| D119 | **Keep distinct delivery methods.** Affordable starters can carry alongside advanced machines. Two permanent choices can radically change a role within the same technology. Reserve surprising conversions for discoveries. | COM.3, ECO.1 | Direction agreed, individual families open |
| D118 | **Change the plan across battles.** Forecast the army, leave later discoveries uncertain and reward exploiting enemy behaviour. Allow earned chains powerful enough to clear a wave. Players should also be able to strengthen an effect they already have. | ENC.2, REL.2–3 | Direction agreed, sourcing and research mechanism open |
| D117 | **Use Arc in the playable game.** The director approved the combined weapon and relic revision. [PR #467](https://github.com/Argarot/ascii-defense/pull/467) brings the [art baseline](design/visual-direction.md#playable-baseline) to generated islands, with linked relics, close detail and shots driven by real battle snapshots. Retain the seven enemy roles. Revisit enemy mass and frame pacing in play. | ART.1 | Approved for the default game, review still open |
| D116 | **Make value and function visible.** The director prefers Arc. Reserve the old heavy Gunner for a possible future weapon. Simplify both starters, match the homing projectile to its launcher and make the impact area readable. Give each scarce relic a large recognisable silhouette and distinctive movement with occasional local discharges. Review the [combined study](https://argarot.github.io/ascii-defense/visual-review/works/?view=lineup&bank=relics) before resizing enemies or adopting any of the art. | ART.1 | Combined revision approved in D117 |
| D115 | **Keep weapons recognisable at island scale.** The director liked the mechanical direction but the barrels rivalled mountains. Reduce the hardware, especially the bores. Show facing, specialisation and tier in the silhouette. Review idle motion, tracking, firing, travel, impacts and quiet auras together. Use the [island 43 study](https://argarot.github.io/ascii-defense/visual-review/works/) with more low rubble than pits and gentler edge cliffs. Real turning limits would change which shots land. Leave them open. | ART.1 | Direction agreed, scale and animation under review |
| D114 | **Give rough sites a physical obstacle.** The director preferred slabs in [Highlands](https://github.com/Argarot/ascii-defense/pull/462), accepted biome-specific materials if legible and asked for uneven piles, depressions and larger features spanning cells. Keep the rubble low and muted, with grass between fragments. Join adjacent rough sites into patches and mountain cells into ranges. The [closing comparison](https://argarot.github.io/ascii-defense/visual-review/highlands/?final) tests piles, pits, a mix and a coastal bias for cliffs. No change to site costs or map generation. Move to towers and their level of detail next. | ART.1 | Direction agreed, mix and cliff placement provisional |
| D113 | **Keep Meadow, Terraces and Ruins as visual biome directions.** The director found the [first study](https://github.com/Argarot/ascii-defense/pull/460) coherent across all three, but rough ground looked muddy and elevation resembled fencing. Default to a hidden grid with an optional overlay that preserves biome colours. Compare clearer site cues, exposed rock faces, new mountains and detail at zoom. Revisit towers and projectile contrast against the richer terrain. No gameplay or biome rules approved by this review. | ART.1 | Direction agreed, artwork open |
| D112 | **Blend Siege engines and Clockwork.** The director endorsed both families in [Road machines](https://github.com/Argarot/ascii-defense/pull/458). Use the [enemy art guide](design/enemy-art.md) for future sprites. Allow different biome mixes. No per-model selection, biome allocation, ability change or switch in the game yet. Move on to the other visual sections. | ART.1 | Art direction approved |
| D111 | **Choose a coherent enemy style first.** Compact is a size reference. Match the island’s volume and lighting. Existing enemy identities and abilities may be reconsidered once the visual family works. No replacement roster, shield treatment or gameplay change approved. | ART.1 | Direction, artwork open |
| D110 | **Stay on enemy art and park Hinge** (2026-12-26). Drop the centipede concept. The first three rosters failed the director's review. Use few, recognisable text marks and stronger type colours within ASCII Defence’s own artwork. Stone Story RPG illustrates economy of detail. Judge them moving at Fit under overlapping fire before advancing. | ART.1 | Direction, artwork open |
| D109 | **Review visuals in sections** (2026-12-26). Start with enemies and their status cues. Separate terrain transitions, tower artwork and zoom detail, then revisit relief and biomes with geography. Name the next session's subject explicitly at each wrap. | ART.1, working agreement | Direction |
| D108 | **Forecast on the road** (2026-12-26). Show upcoming groups and their routes where the player places towers. Tapping a road, entry or forecast opens inline details without a popup or a pause. | ENC.1 | Implemented |
| D107 | **Park Capacitor** (2026-12-26). Automatic fire would usually trigger its death blast by accident. A very tough body that destroys the Core in one breach makes missing it too punishing. Revisit only if a boss encounter gives the player a deliberate timing or targeting choice. | Enemy scope | Parked |
| D106 | **Give each population a recurring problem** (2026-12-26). Convoy, Swarm and Raid use seven enemy types across eight waves, with a common first wave. Teach the threat, then combine it with escorts. Assess the response before tuning income or adding XP. | ENC.1–2 | Implemented for playtest |
| D105 | **Make position change the weapon choice** (2026-12-26). The six-weapon battle stayed fun and tense, but enemies blended together and towers felt interchangeable. Test a rotatable Mortar with a fixed impact point and a rotatable Laser with a straight beam against a homing Missile with a wide blind spot. | COM.2 | Implemented for playtest |
| D104 | **Build content and mechanics first** (Daniil, 2026-12-26). Keep current numbers provisional. Run deliberate balancing in dedicated sessions as the playable systems mature. | Production sequence | Agreed |
| D103 | **Bring the base weapons forward together** (Daniil, 2026-12-26). Give the existing battle a larger integrated roster. The lead selected six attacks and two forks per tower for comparison. Relics cover Bastion's local support and the Refinery economy is parked. Values and long-term roles are provisional. | COM.1 | Implemented |
| D102 | **Adopt cell generation with a broader coast** (Daniil, 2026-12-26). Fill more of the screen and remove the selector. Defer the next geography balance pass to terrain interactions and biomes. | MAP.1–4 | Adopted |
| D101 | **One specification and one production schedule for ASCII Defence** (Daniil, 2026-12-26). The Crossing names an early milestone. Keep the previous product in history. Develop the same game through public release. | Whole project | Agreed |
| D100 | **Explore and implement cell-based generation early** (Daniil, 2026-12-26). Fill more of the visible battlefield with useful island. Prioritise the comparison before weapon expansion. The exact shape, pressure and adoption still need review. | MAP.1–3 | Direction agreed |
| D99 | **Bring the whole interface and Forge forward** (Daniil, 2026-12-26). Put glyph rendering throughout the current playable game. Give menus and a minimal Forge an early place. A preview can be cosmetic. Crafting rules, currency, unlocks and persistence remain undecided. | Playable interface | closed |
| D98 | **Expand combat and review the art early** (Daniil, 2026-12-26). Keep the broader Build 2 with a boss and playable checkpoints. Test pace while making real choices. Hold the art review early within that work. | Build 2 direction | closed |
| D97 | **Improve the same playable prototype each development session** (Daniil, 2026-12-26). Plan small player-facing deliveries through release. Avoid long stretches of isolated work. This sets cadence and leaves the final release feature list open. | Working agreement | closed |
| D96 | **Preserve decisions as work progresses** (Daniil, 2026-12-26). Use [quiet checkpoints](../AGENTS.md#leave-a-resumable-checkpoint) so a long conversation can resume without reconstructing decisions. Share game studies through [verified public links](../AGENTS.md#publish-the-work) that work on iPad. | Working agreement | closed |
| D95 | **Use text throughout the game** (Daniil, 2026-12-26). Include controls, icons and menus. Keep the battlefield on one grid. Revisit the exact interface grid and detailed zoom in the [visuals session](design/visual-direction.md#interface-lettering). B is a preference. | Design direction | closed |
| D94 | **Keep three speed settings for now** (Daniil, 2026-12-26). Slow the lowest setting. In the [comparison](design/build-one.md#first-playtest), 1.5× felt right for ordinary play and the current 2× felt like fast-forward. Validate with actual decisions before tuning. | Design direction | closed |
| D93 | **Playtest Build 1 on GitHub Pages** (Daniil, 2026-12-26). Promote The Crossing from the tested integration build to the regular game on `main` for public playtesting. Preserve the previous game on `pre-redesign`. | Build 1 release | closed |
| D92 | **Build the playable battle now** (Daniil, 2026-12-25). Authorise Build 1 with one difficulty, generated maps, selection, construction, Gunner combat and placeable relics. Keep lateral offsets visual. Test playability before expanding the roster. Separate sign-off for release. | Build 1 | closed |
| D91 | **Defer persistence** (Daniil, 2026-12-25). Early builds need no compatibility with old saves, migration, saving, resume or permanent progression. Keep repeatable tests independent of stored profiles. | First playable scope | closed |
| D90 | **Generate islands from Build 1** (Daniil, 2026-12-25). A functional procedural map is part of the experience even before tuning. Reuse the existing generator and [repeat seeds for controlled comparisons](design/crossing-plan.md#generated-islands-and-repeatable-tests). | First playable scope | closed |
| D89 | **Assess readiness before promising a build** (Daniil, 2026-12-25). The lead owns feasibility, prerequisites, pushback and alternatives from the first request. Explain what would make the request possible and what skipping steps would cost. See the [agreement](../AGENTS.md#purpose-and-leadership). | Working agreement | closed |
| D88 | **Build the actual game** (Daniil, 2026-12-25). Preserve the old game on `pre-redesign`. The Crossing belongs at the normal `main` entry point. Close Phase II and review the [first playable proposal](design/one-battle.md) before coding. | Review only | closed |
| D87 | **Visible recovery** (Daniil, 2026-12-25). Preserve threat recognition, readable machinery and exceptional effects in that order. Evaluate simpler expressive enemies in motion. Leave the art session open. | Design direction | closed |
| D86 | **Occasional intervention** (Daniil, 2026-12-25). Ordinary waves can run autonomously. Explore [relic-owned abilities](design/one-battle.md#discoveries-and-intervention) influenced by nearby towers. Allow remote rescues. Avoid a max-level gate. | Working direction | closed |
| D85 | **Known possibilities, uncertain availability** (Daniil, 2026-12-25). Transformative relics, natural interactions, a few conditional combinations and visible prerequisites. Missing a combination leaves a way forward. | Design direction | closed |
| D84 | **Position depends on the build** (Daniil, 2026-12-25). Allow many legal sites. Keep exceptional positions scarce through geography, interactions and the opportunity cost of foundations. | Design direction | closed |
| D83 | **Distinct battle populations** (Daniil, 2026-12-25). Preview threats, preserve several responses and carry each battle's demands into its boss encounter. Test biome-biased populations before direct modifiers. | Design direction | closed |
| D82 | **Adapt through specialisation** (Daniil, 2026-12-25). Permanent purchases and capped passive and kill XP let a favourite tower play differently. Keep late additions useful. See [growth](design/one-battle.md#towers-and-growth). | Design direction | closed |
| D81 | **Consolidate before expanding** (Daniil, 2026-12-23). Close Phase I. Start Phase II with combat and its visual feedback. [Parked systems](design/redesign-brief.md#reopened-or-undecided) carry no implementation commitment, including earlier plans for minted terrain, Core components and Heat. The lead filters ideas and saves leadership feedback for the daily wrap. | Scope and working agreement | closed |
| D80 | **Continuity between independent battles** (Daniil, 2026-12-23). Prefer choosing an island with minimal setup and a standard Core. A victory or a loss advances the cycle. Allow extraordinary temporary power. Leave cycle rules open and set aside competition for territory. See the [boundaries](design/redesign-brief.md#between-battles). | Design direction only | closed |
| D79 | **A living mechanical miniature** (Daniil, 2026-12-23). A tilted island drawn in type should show the threat, the machine responding and the road clearing. Preserve legibility in crowded combat above ambient detail. Build on D64–D67. | Art direction only | closed |
| D78 | **Player creativity lives in combat** (Daniil, 2026-12-23). Assemble surprising defences from understandable parts. Protect distinct late strategies, allow exceptional earned power, and make a single battle worth replaying after every unlock. See the [Phase I brief](design/redesign-brief.md). | Design direction only | closed |
| D77 | **Directing specialists is a project goal** (Daniil, 2026-12-23). Practise creative leadership, game design and AI collaboration through real decisions. The lead originates and challenges proposals, defends scope and consolidates specialist advice including dissent. Follow the [working agreement](../AGENTS.md#purpose-and-leadership) and [redesign phases](design/discussion-roadmap.md#redesign-phases). | Working agreement only | closed |
| D76 | **Distinct identity and visual overhaul** (Daniil, 2026-12-22). Compare Tower Dominion and Infinitode 2 from the [player’s perspective](design/redesign-brief.md). Plan a near-complete graphical rework. Keep the existing balance as reference. | Design direction only | closed |
| D75 | **Build commitment and difficulty** (Daniil, 2026-12-22). Support both concentrated and distributed defences. Keep later pivots viable at rising cost. [Tower synergy alone](design/redesign-brief.md#agreed-design-targets) can beat Standard and should almost never beat Hard. Reopen the relic and doctrine choices. | Design direction only | closed |
| D74 | **Continuous waves** (Daniil, 2026-12-22). Allow early calls after enough clearance. Reward saved time without the separate clear bonus. Keep ordinary actions off pause. See [pacing](design/redesign-brief.md#agreed-design-targets). | Design direction only | closed |
| D73 | **Cosmetic height and usable ground** (Daniil, 2026-12-22). Replace D70–D72’s mechanical height and raising rules. Keep the island visually full. [Foundations](design/terrain-and-progression.md#foundations) open vacant rough ground at rising cost. Leave density tunable. | Design direction only | closed |
| D72 | **Relics ignore elevation** (Daniil, 2026-12-21). Preserve adjacency and shape across all heights. See D73 for the cosmetic height decision. | Design direction only | closed |
| D71 | **Foundations on vacant ground** (Daniil, 2026-12-21). The first on rough ground opens it at the same height. On ordinary ground or another foundation, [raise one level](design/terrain-and-progression.md#foundations) up to the cap. Never retrofit under a tower. | Design direction only | closed |
| D70 | **Three elevations** (Daniil, 2026-12-21). Roll heights each run, including on minted tiles. Roads stay at the bottom. Allow more buildable space than D59 assumed. Keep a tower's footprint through upgrades. [Visual comparison](design/terrain-and-progression.md#what-the-visual-study-measured). | Design direction only | closed |
| D69 | **Irregular islands** (Daniil, 2026-12-21). Favour [useful space at the default angle](design/terrain-and-progression.md#the-island) while keeping D65's display independence and the eastern Core. Fixed default tile weights carry no minimum share. | Design direction only | closed |
| D68 | **Core components and Heat** (Daniil, 2026-12-21). Use shared permanent research. The central component sets base rules. Beating Hard unlocks optional [Heat on Hard](design/terrain-and-progression.md#progression-and-core-choices) for score and improved collectible rarity odds. | Design direction only | closed |
| D67 | **Separate screens for different activities** (Daniil, 2026-12-20). This corrects the earlier combined home screen choice. Show [interface alternatives](design/visual-direction.md#separate-activity-screens) before choosing a style. | Design direction only | closed |
| D66 | **Read the build on the board** (Daniil, 2026-12-20). Give every tower upgrade a visible part. Keep [relic connections](design/visual-direction.md#reading-a-build) visible, highlight coverage on inspection and make imprints legible under towers. | Design direction only | closed |
| D65 | **Separate camera and map size** (Daniil, 2026-12-20). Use a [tilted, pannable view](design/visual-direction.md#camera-and-map-size) starting at 22° turn with linked tilt. Select ground cells. Standard runs use a common map size across displays. Variants and custom maps can vary it. | Design direction only | closed |
| D64 | **One global battlefield grid** (Daniil, 2026-12-20). Use [denser glyphs and phased motion](design/visual-direction.md#one-character-grid), at least 30 animation updates per second, reusable parts and a few authored poses. Preserve the deterministic simulation. | Design direction only | closed |
| D63 | **Ground specializes relics** (Daniil, 2026-12-20). Amplifiers boost outgoing auras, Receivers boost incoming auras and sockets accept any relic directly. A full ring plus Imprint uses an available slot. Never exceed [cell capacity](design/tiles-and-ground.md#ground-changes-how-relics-work). | Design direction only | closed |
| D62 | **Each copy is a chance** (Daniil, 2026-12-20). [Standard generation](design/tiles-and-ground.md#standard-generation-and-the-editor) can draw zero minted tiles. Active copies draw at most once each per map and return next run. This supersedes the guarantee in D59. | Design direction only | closed |
| D61 | **Collect cells and mint exact terrain** (Daniil, 2026-12-20). [Tilesmith decisions](design/tiles-and-ground.md) cover generic roads, solid barriers, bedrock blanks and escalating fees. The [discussion roadmap](design/discussion-roadmap.md) starts with visuals. Game work remains on hold. | Design direction only | closed |
| D60 | **Relics reward spatial decisions** (Daniil, 2026-12-19). Research sets power, five shapes direct the bonus and all same-stat sources stack additively. Movement is free and immediate. Fusion uses inventory ingredients. Imprints trade mobility for space. See [relic decisions and open details](design/identity-and-relics.md#relics-on-the-board). | Design direction only | closed |
| D59 | **Read a fresh map, then discover a build** (Daniil, 2026-12-19). Show the generated map before wave one. The original guaranteed subset was superseded by D62. Keep cells scarce and make miners compete with defence for Scrap. See [the run and progression](design/identity-and-relics.md#the-standard-run). | Design direction only | closed |
| D58 | **Six design pillars, including Earned Absurdity** (Daniil, 2026-12-19). Reward exceptional combinations earned through terrain, luck and commitment. Balance ordinary runs around meaningful choices. See [the pillars and nine-cell example](design/identity-and-relics.md#the-feeling-were-after). D58–D60 record discovery only. The [implementation hold](HANDOFF.md) remains in force. | Design direction only | closed |
