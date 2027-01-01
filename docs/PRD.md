# ASCII Defence · Product requirements

[Play](https://argarot.github.io/ascii-defense/) · [Roadmap and decisions](ROADMAP.md) · [Controls](design/build-one.md) · [Design brief](design/redesign-brief.md)

Defend a mechanical island drawn in characters. An enemy formation advances.
A column reaches a bend it never reached before. The player spots why,
spends the last of their Scrap and watches the next column break earlier.
They want to try a different defence on the same island.

**One product.** This specification covers the game from the first purchase
through a returning player's next battle. *The Crossing* names the first
playable milestone. Every increment changes the same game. The
[roadmap](ROADMAP.md#playable-release-plan) sets delivery order and review
points. [D142](workflow/release.md) covers delivery of requested playable
changes. Permanent adoption remains a separate decision.

**Current trial · D143.** Start on an empty island. Defend the Core for
15 waves. Three [arsenals](#design-roster) change which weapons a player
can buy. Earn shared parts and inspect the next two waves for
[enemy equipment](#enemies-and-encounter-design) before choosing.
The permanent roster and progression system remain open. Check the
[handoff](HANDOFF.md#verify-before-resuming) for publication status.

**Field comparison · D141.** The [six-wave trial](../studies/field/README.md)
tests recognisable weapons and enemies, shared parts and open placement
on larger islands. It remains playable at `?field=1`.

**Published comparison · D138–139.** The [Forge Workshop](lab/workshop.md)
offers 20 prepared builds alongside an empty start. Ten tower families
face 16 enemy types. Compare six ways to earn and combine parts and
switch rules versions on the same island.

| Status used below | Meaning |
| --- | --- |
| **The Crossing** | The [earlier eight-wave battle](https://argarot.github.io/ascii-defense/?classic=1), available through the game menu and existing `?seed=` links. Its figures apply only to that battle. |
| **Direction** | Agreed experience or rule. Outstanding implementation belongs in the plan. |
| **Trial** | A concrete question under evaluation. Present availability is stated explicitly. |
| **Proposal** | A way to meet a requirement or to test readiness. Needs review before adoption. |
| **Parked** | No scheduling or implementation assumption. A reason to reopen is required. |

## Players and design priorities

Design primarily for someone who knows how to play and still has things
to discover. This player may never finish a collection. The opening has
to be fun with a fresh profile, and the last unlock cannot be the reason
the next battle is interesting.

| Priority | What players should be able to do | Evidence of a miss |
| --- | --- | --- |
| Interpret the island | Explain why this bend, junction or rough site suits a particular defence. | Put the same guns in the same relative places without looking at routes. |
| Exploit enemy behaviour | Predict how enemies will help one another and turn that action to the defence's advantage. | Recognising the formation only tells the player which counter to buy. |
| Commit and adapt | Commit early. Sometimes a find makes a different investment worth its cost. | The first error decides the run, or selling and rebuilding is always free in practice. |
| Create exceptional builds | Let an ordinary weapon outperform an expensive one through positioning and interactions. | The most expensive weapon always carries, or one exact recipe carries every island. |
| Read pressure and relief | Identify a new threat and see where the response stopped it. | Only the health counter explains a crisis. |
| Want another attempt | Know a different decision worth testing after a loss or win. | Retry solely for currency, a better starting roll or a required drop. |

**Direction.** Commitment can pay off all the way to victory. A rare find
can make a different investment irresistible. Look for that opportunity
across runs, without a quota for switching towers. A familiar weapon can
play differently when a component changes where, when or how it fires.

Loss is part of roguelite progression. A poor draw can produce a bad run.
Ask what the player learnt and wants to try next. Investigate repeated
dead ends, invisible consequences and invalid commands separately. A loss
alone justifies neither a balance pass nor a guaranteed rescue drop.

## The whole player journey

| Moment | The Crossing | Direction or question |
| --- | --- | --- |
| Enter | A generated island opens ready for planning. No account or stored profile. | Keep a short path to play. Give distinct activities their own screens. Decide the first screen when a second lasting activity earns a visit. |
| Survey | See the population and approach paths. Inspect any wave by road, group and arrival time. | Recognise the island’s distinctive threat before an irreversible choice. |
| Commit | Place, preview, specialise or sell. Launch when ready. | The first meaningful purchase should change where the defence works. |
| Defend | Continuous waves, construction and aiming in real time. | Build pressure, permit early calls, offer discoveries, reward a well-timed intervention and teach the final encounter. |
| Resolve | A breach or final clearance ends play. Retry or draw a new island. | Explain the decisive wave, purchase and weakness. A win has a clear finish. Endless continuation is parked. |
| Return | A fresh battle has no previous-run advantages. | Carry a consequence across battles if it improves the next decision. Both victory and defeat advance a future cycle. |
| Learn and prepare | The field manual is available without changing battle state. | Keep new interactions inspectable. The Forge can teach a build before it ever owns an unlock. |

## Geography and construction

**Direction.** Reveal the whole island before commitment. Keep the Core in
the east and exclude eastern spawns. Occupancy must never break a route.
Changing screen size, panning, turning a tablet and zooming cannot regenerate
land or alter simulation. A seed identifies terrain within a generator and
rules version. Keep retry immediate.

**Map generation · [D140](ROADMAP.md#decisions).** The Crossing is an
intermediate QA milestone. Its visual reference covers the art, camera
and controls. Both its own generator and the Workshop's two equal roads,
late junction and twelve numbered sites describe particular builds.
Experiment with route networks, approach directions, map size, usable
ground, terrain effects and the distribution of strong sites. Preserve
the [visual direction](#interface-art-and-sound) and version old replays.
Judge variety by whether reading the ground changes a placement or a
purchase against the same threat. Challenge it with a repeatable opening
and include cases where a committed strategy still works. See the
[placement comparison](lab/map-variety.md).

**Field and Arsenal trials.** The same sites repeatedly cover the shared road in the
Workshop. Vary the number of entries from one
to three, the lengths of approaches and the stretch they share. Use
[larger cell maps](../studies/field/islands.mjs). Let players build on any
free ready cell or buy a foundation on rough ground. Before restricting
construction to marked sites, demonstrate a benefit against open
placement with terrain, prices, threats and draws held constant.

**The Crossing.** [Island C000001](https://argarot.github.io/ascii-defense/?seed=1)
uses the same cell generator as other Crossing islands. Draw four irregular coasts
around a connected interior on a 23×27 grid. Extend terrain toward the
corners of the tilted view. Two paths from the marked entrances join before
the Core. Neighbouring road cells connect directly. Keep roads clear of
incidental joins. All terrain appears up front. Fit reserves space for the
controls so even a coastal site remains selectable. Retry keeps this
geography and its enemy population. Shuffle generates a new island.

| Terrain | Occupancy | Consequence |
| --- | --- | --- |
| Ready | One tower | Keep a good bend for a fixed weapon or cover it immediately. |
| Rough | Vacant until a foundation is bought | A foundation permanently opens that site for this battle. A later sale leaves it ready. |
| Road, bridge, entry and Core | Never buildable | The path, arrival order and distance remaining determine exposure. |
| Water, forest, mountain | Permanent scenery in the current rules | Distinguish coast and landmarks from convertible ground. |
| Sea outside the coast | No selectable site | A drag or rejected placement must spend nothing. |

**Direction.** A tower keeps its footprint through upgrades. Height is
visual. It changes neither range nor line of sight. Give many positions a
legal use, with few exceptional for a given plan. Vary land area, starting
readiness, path geometry and scenic density independently during tuning.
A mediocre early site may matter to a later formation. Test enemy
populations by biome before adding direct terrain damage rules.

**Acceptance.** Trace every live entry to the Core, check reciprocal
connections, bounds, any merges and an affordable start. A failed roll has a
bounded retry and a reproducible error. In play, inspect a poor and a strong
site, including near the screen edge. Opening a site should sometimes compete
with investing in an occupied one. If all useful purchases land at the junction, revisit
exposure and formation before reducing legal space.

## Economy and time

**Arsenal trial.** Start with 15 Core HP and 100 Scrap. Each surviving
wave before the last earns 40 Scrap. A foundation costs 20. Selling
returns 70% of the weapon's cost, rounded down. Block a sale or
foundation that would leave no tower and too little Scrap for a Rifle.
Test saving for a powerful late purchase against buying several smaller
weapons now.
Count the breaches while saving and the time left to use the purchase.

**The Crossing.** Start with 180 Scrap and 20 Core HP. At launch choose between
three basic guns and a smaller specialised defence. A Gunner costs 60,
and a permanent specialisation costs 40 where offered. The first foundation costs 20 and each subsequent one 10 more.
A sale refunds 70% of the tower and its purchased branch, rounded to the nearest Scrap. The foundation
is outside that refund. Opening examples use actual costs.

| Spend | Remaining | Tactical consequence |
| --- | ---: | --- |
| Three ready Gunners | 0 | Cover multiple stretches, wait for kill income before committing a fork. |
| Two Gunners and one fork | 20 | Cover two sites and specialise one for shields or a crowd. |
| Mortar, Gunner and a foundation | 20 | Open a site three cells from a bend and let the Gunner catch survivors. |
| Cannon and Gunner | 15 | Catch the lead attacker with a charged shot and finish survivors. |

Kills award Scrap. Each wave after the first pays 20 when launched.
Rejected actions charge nothing. At zero Core HP the fight ends. Survive
the final wave and clear all attackers to win. Victory and defeat stop
ordinary purchases.

**Direction.** Continuous waves may overlap. Planning before launch is
untimed. During an ordinary pause no purchases, placement, XP, charge gain
or other gameplay actions advance. Timed decisions and a future offer screen
need explicit clock rules. Show eligibility for an early call, its reward
for time saved and which enemies remain. Require sufficient clearance.
The threshold, payout and treatment of an outstanding queue need testing.
Drop the separate clear bonus. Mining bonuses depend on reopening mining.

**The Crossing timing.** Eight waves launch 30 game seconds apart. The clock
offers 1× and 2×. The simulation always advances 20 ticks per game second.
**Direction.** Provide a slower learning speed, an everyday setting and a
fast setting for stable stretches. The replay preference points to the study's
1.5× as the everyday reference and today's 2× as fast. Test while buying.
The longer battle estimate of 25–40 minutes at normal speed remains a
hypothesis until the reference speed and meaningful decisions are measured.

## Towers, specialisation and experience

**The Crossing.** The first four families each offer one permanent choice between
two branches. Cannon and Pressure Pump are base weapons for this playtest.
Keep any weapon unmodified if preferred. Selling permits
a new choice at that site. When an attack needs a primary target, it
normally picks the eligible enemy closest to the Core by remaining road
distance. Rates below are attacks per second.
The [weapon definitions](../packages/engine/src/crossing/towers.ts) also
supply the inspector, build costs and placement previews.

| Tower | Scrap | Range | Hit × rate | Attack | Choice for 40 Scrap |
| --- | ---: | ---: | ---: | --- | --- |
| Gunner | 60 | 4 | 8 × 2 | Single shot | Pierce hits up to two neighbours for half damage. Shatter triples damage to shields. |
| Mortar | 80 | 3 ahead | 16 × 0.625 | Blast a fixed point after 0.7 s, radius 1.25 | Siege doubles damage in radius 0.8. Wide Burst reaches 1.9. |
| Tesla | 115 | 3.5 | 14 × 1.25 | Double shield damage. Three targets, two-cell jumps, 70% damage retained per jump. | Relay reaches five targets with three-cell jumps and slows 40% for 0.3 s. Surge doubles the first hit and jumps once for half that hit. |
| Laser | 140 | 6 | 12 × 1 | Pierce every enemy within 0.3 cells of a fixed line | Focus triples the hit nearest the Core in the beam. Sweep reaches one cell either side of the line. |
| Cannon | 105 | 4 | 30 × 1 | Arrives charged. A shot after at least 1.5 game seconds without firing deals 60 damage. | Base only |
| Pressure Pump | 80 | 3 ahead | 10 × 1 | Hit the entire cone. Push surviving light bodies back half a cell along their own route. | Base only |

Choose site and tool in either order. Selecting or changing a tile only
previews the placement. Confirm or press Enter for a tower or
foundation. Show the pinned coordinate and any Scrap cost. An
invalid target, menu interruption or panning the site out of view clears
the pending placement. A drag, pinch or interrupted tap spends nothing.

Mortar, Laser and Pressure Pump face one of four grid directions. Preview the covered
road cells before confirming the purchase. Rotate with the compass or
R before building or during play, for free. Rotation preserves the firing
timer and shells already in flight. The Mortar fires only when it expects
an enemy inside its blast at impact. A later slow or speed boost can
change who gets hit.

Cannon can fire ordinary rounds while recharging. Each shot restarts
the charge timer.

The Pump widens by 0.6 cells on either side per cell forward. Heavy and Carrier take damage but resist the
push. Allow at most one push per enemy per game second across all Pumps.
A pushed enemy can be hit again immediately.

A Mortar shell retains its payload at launch, including after a sale.
Slows refresh and the strongest active slow applies.

**Direction.** Every base tower must earn its price on its own. At the
stage it becomes affordable, name a recurring threat it can handle on a
suitable site without specialisation, partner, research or terrain
bonus. Compare what gets through with an empty pad, the base tower and
another use of the same Scrap. Give a reason to keep it unbranched and
one matchup where you would skip it. A tower need not win a battle alone.

Offer affordable starters and advanced machines. Expand the roster
when a new way to deliver an attack earns its place.
Support is a valid destination if it follows from the machinery. Keep
delivery methods distinct across families. Experience grows numbers.

### Design roster

**Direction · [D141](ROADMAP.md#decisions).** A player should be able to
predict a weapon's job, a target's weakness and a part's effect from
familiar names and behaviour. Use plain descriptions and show the numbers
for precision. Check the prediction during play. Start from a recognisable
interaction and add a rule only when it gives a player a useful choice.

**Arsenal trial · [D143](ROADMAP.md#decisions).** Keep the Field roles
a player could recognise. Broaden the ways to attack. A shotgun rewards
a tight bend. A harpoon pulls vehicles back through a firing zone.
Acid strips armour for the guns behind it. Test a few unusually powerful
late weapons at a price that makes saving consequential.

| [Weapon pool](../studies/arsenal/catalog.mjs) | Provisional families |
| --- | --- |
| Four starters | Rifle, Machine gun, Grenade launcher, Flamethrower |
| Nine specialists | Sniper, Artillery, Minelayer, Acid sprayer, Harpoon, Foam cannon, Microwave, Arc coil, Shotgun |
| Three heavy weapons | Railgun, Carpet bomber, Drone hangar |

Compare [Full](https://argarot.github.io/ascii-defense/?arsenal=full)
with every weapon for sale, [Rotating](https://argarot.github.io/ascii-defense/?arsenal=rotating)
with the four starters plus four specialists and one heavy drawn for
the run,
and [Discovery](https://argarot.github.io/ascii-defense/?arsenal=discovery)
with the starters and five choices between pairs of blueprints.
The first four choices unlock specialists and the last unlocks a heavy.
Scrap still pays for the weapon.
Vary availability on the same island, army and draw. Look for a plan
that works without a favourite and a real reason to change a purchase.

Use the trial's own inputs in briefs, adversarial strategies and simulations.
Familiar roles can use new designs. Keep legacy implementations out of new
trials, including controls and fallback orders. Workshop comparisons use
its own [tower families](../studies/workshop/catalog.mjs) and
[opponents](../studies/workshop/enemies.mjs). The prices above apply to
The Crossing alone.

| Subject | Status for new work | When to revisit |
| --- | --- | --- |
| Gunner, Cannon, Mortar, Pressure Pump, Tesla, Laser | Crossing controls only. Excluded from ordinary Forge trials. | Justify each inclusion by the decision it tests. Keep an unmodified version of each candidate for comparison. |
| Experimental families, threats and parts | Design them together around a player decision. The lead owns provisional mechanics and values in isolation. | Compare genuinely different behaviour before asking for adoption. |
| Hinge | D110 parks it for research. It remains in The Crossing. Exclude from ordinary research including generated armies. | See the [enemy decision](#enemies-and-encounter-design). |
| Frost and Missile Rack (engine IDs `frost` and `missile`) | Parked outside play. Exclude them and their branches from ordinary studies, controls, examples and recommendations. | Only test a return if a specific new mechanic could give one a compelling job. Compare the new system with and without that tower, keep results separate and seek a decision before restoring it. |
| Permanent paid specialisations | The Crossing retains all eight. Omit them from Forge comparisons. The director favours replacing them with paths shaped by drops. Permanent removal is undecided. | First identify a meaningful decision the new mechanics actually lose. A historical price or win table cannot settle it. |
| Placed relics and their preview | Removed. No grants, links, commands or relic screen. | Preserve the artwork in the separate gallery. A new feature requires an explicit decision. |

**Reworks are welcome.** The lead can propose and prototype a different
role for any tower in isolation. Start from a decision missing in the new
game. Compare the rework against the same system without it. Explain what
would be lost if it were only a component. A familiar model, a new price
or higher damage cannot by itself establish a new role.

Functional checks still cover the shipped game. Keep those checks separate
from judging new designs. Inspect actual generated opponents, starting
orders, legal follow-ups, drop pools and simulated controls before running.
An older harness may include parked content even when the first purchase
looks correct. Narrow or replace that tool before testing.

| Decision | Constraint | Test |
| --- | --- | --- |
| Concentrate or distribute | Support a dominant specialised group and several cooperating positions. | Compare the same expenditure before a junction, at it and after it. |
| Shape an attack | A dropped component changes an observable rule. | Show a situation where an ordinary copy remains valuable and another where fitting changes the plan. |
| Grow a veteran | Combine passive and kill XP with a cap. | Check kill concentration, low-damage support, passive parking and incentives to withhold fire. |
| Pivot late | A new tower should reach its early levels faster later in the fight. Sale loses XP. | A late specialist can help now. A good early commitment retains value. Compare replacement cost to actual income. |

**Acceptance.** Before fitting a component, test the base action against
contrasting formations. If its only useful case depends on an upgrade,
change the base or hold the family back. The [candidate roster](ROADMAP.md#what-earns-a-place-in-the-roster)
is separate from the playable rosters.

## Enemies and encounter design

**Arsenal trial · D143.** Keep a small [base roster](../studies/arsenal/enemies.mjs)
of infantry, motorcycles, medics, trucks, APCs, tanks and drones.
Vary their equipment across three armies. Each unit carries at most one
modification from a pool of ten. The army seed determines the equipment
before the player builds. Show it on the carrier and in the two-wave
forecast before a choice. The player can commit, refit or change course.

A gas mask stops poison. Igniting the cloud still works. An interceptor
can stop a shell carrying EMP before it hits. Deliver EMP with a bullet
first or send more shells during the interceptor's cooldown. Test the
same squad stripped of gear and vary health separately. Reject a defence
that requires one particular drop or responds to the player's purchases.

**The Crossing.** The seed selects a population independently of terrain. Each
[schedule](../packages/engine/src/crossing/waves.ts) opens with the same
Scouts and Guards. From wave two, the population sets the recurring
problem and the final formation.

| Population | Pressure | Decision to try |
| --- | --- | --- |
| Convoy | Shielded escorts, Hinges and armoured Heavies | Cover an exposed bend, concentrate heavy hits or strip escort shields. |
| Swarm | Dense packs and Carriers leave Scouts behind the first blast. | Cover the junction and leave a second firing position downstream. |
| Raid | Coursers alternate approaches while Drummers speed up nearby allies. | Interrupt sprints along both roads or concentrate fire at the merge. |

The roads show incoming types and paths during planning and in the last
five seconds before a wave when no site or tool is selected. Tap an entry,
road or forecast to inspect either approach and browse waves in the
inspector. The island stays visible and a running battle continues.
Each group lists its type, size and first arrival in game seconds from
wave launch. These counts describe scheduled arrivals. A Carrier's
Scouts appear only if it dies.

| Body | HP + shield | Cells/sec | Core damage | Scrap | What the player can read |
| --- | ---: | ---: | ---: | ---: | --- |
| Scout | 16 + 0 | 2.2 | 1 | 3 | A fast survivor can escape a late firing zone. |
| Guard | 16 + 48 | 1.6 | 2 | 5 | Long breaks in fire let a shield return. Shield hits interrupt recovery. |
| Heavy | 320 + 0 | 1.2 | 8 | 16 | Four points of armour blunt small hits. One breach can consume much of the remaining margin. |
| Hinge | 72 + 0 | 1.4 | 3 | 6 | Sheds six points of armour within half a cell of a bend on its own path. |
| Carrier | 80 + 0 | 1.6 | 4 | 3 | Killing one releases three ordinary Scouts at and behind the wreck after the volley resolves. |
| Courser | 40 + 0 | 1.8–3.6 | 2 | 4 | Sprints after two seconds without a hit. Any hit interrupts it and resets that timer. |
| Drummer | 64 + 0 | 1.8 | 2 | 5 | One second of warning precedes a pulse every four seconds. Kill it before the next pulse. |

Armour subtracts a flat amount from each hit, leaving at least a quarter
of its damage. A Drummer adds 0.8 cells/s to other enemies within 2.5
cells for two seconds. Further pulses refresh the boost. Chill applies
to the resulting speed. See [movement and damage](../packages/engine/src/crossing/foes.ts).

**Direction.** Show the main threat before the first commitment. Encourage
different primary weapons across battles. A knowledgeable player can force
a favourite at a cost that matters through the last waves. Introduce a
behaviour in isolation, mix it with a complementary
threat, then bring it back with an escort at the finish. Expose the cue,
consequence and at least two credible answers. A hard immunity to one
effect can be exceptional. Avoid making one named weapon mandatory.

**Direction.** Give players reasons to allow, prevent or redirect an
enemy action. Make the cause and the opportunity visible in the fight.
Compare two battles against the same army through their final waves.
A player can keep the same opening and finish. Check whether an unusual
drop ever makes a different investment attractive enough to change course.

**Acceptance.** Compare all three populations on the same island in the
lab when comparing armies. Hold starting funds steady, record actual kill
income and look for changes to purchase order, location, facing and attack
behaviour. In play, the player should recognise which defence is failing in
time to act. A future boss should test the lesson of its island through
its escorts or behaviour.

**Difficulty direction.** Use one setting while finding the battle.
On Standard, excellent combinations of towers and positioning alone can
win. Unsupported raw damage should struggle late. On Hard, winning without
the broader interactions should be exceptional. A particular random
reward must never be the only sensible response. Final difficulty count,
unlocks, victory targets and score remain open.

## Relics, discovery and intervention

**Arsenal trial · D143.** Draw three choices from a pool of 24 shared
parts at eight breaks. Take one or pass. Refit compatible weapons for
free between waves, up to three parts per tower. A part can bend reality
if the effect and its cost are easy to predict. For example, Ghost rounds
shoot through enemies at reduced power. Test that trade on a straight
road and a bend with the same attackers.

**Field and Arsenal trials.** A fitting that names one tower makes the
choice for the player. Require a shared property that several weapons possess.
Armour piercing works on bullets from a rifle, machine gun or sniper.
Gas shells replace a blast with a toxic cloud. They work directly on
grenades and artillery. Explosive rounds give bullets a blast, so those
guns can now use gas too. With three fittings a rifle can shatter bullets,
make each fragment explosive and turn its blast into gas. A nearby
flamethrower can ignite it. Test each link independently and together.
This is one possible combination, with no guarantee of the right drops.

**Workshop trial.** Each surviving wave before the last brings a chance to
take or decline a discovery. Fit up to three compatible parts per tower.
Another tower of the same family can reuse the design. Compare Direct fit,
Assembly, Salvage, Evolution, Switchboard and Shared plans. The quick encounters give
free access to parts for comparison. Measure acquisition in Discovery runs.

**The Crossing.** Each site holds one tower. There are no component drops.
All playtests exclude relics. Keep historical art studies separate from play.

**Direction.** Earn discoveries during combat. A discovery stays available
for the rest of this battle across all compatible families. The player
chooses which individual towers to equip, including later purchases. Reusing a design
does not require inventing it again. A new battle starts without it.
Favour adapting to what enemies yield. Enemy composition can bias the
parts on offer. Keep precise extraction secondary and uncertain. Timing,
assembly and installation costs remain open.

Keep ordinary combat viable without a particular discovery. The first
playable Forge needs a broad pool with different viable combinations
across weapon families. A player should be able to pursue, miss and adapt
several builds. Keep small examples for explaining a rule or checking a
specific interaction. Do not ship them as the crafting experience.

Protect what makes each weapon worth buying. A component may replace a
branch. Check that it preserves the host’s identity and leaves a reason
to buy a different family.
For example, a generic lightning jump would give away Tesla's signature.

Early discoveries can change the main weapon. Visible effects
can trigger one another, including through enemy behaviour. A chain can
consume a whole formation if every step has a fresh cause. Let players
invest in the strength of an existing effect, including control. Check
whether different chains still lead to the same tactics in the final waves.
A smaller number of exceptional combinations can require known prerequisites.
Show met and missing conditions. Qualifying makes an outcome possible.
Offers remain uncertain. An early choice should open several attractive
directions, with time to use a later offer. Some offers can be misses.
Let a player decline and stay committed. Keep interruptions scarce.

**Proposal.** A terrain-assisted lab could spend battle Scrap on improving
poison or chill the defence already applies. A marsh alone grants no poison.
Compare investing directly in an active effect. Enemy-derived traits,
weapon links and effects on the road are candidate delivery methods.

**Direction for discovery.** Let generic starters handle the opening.
Survival on ordinary reinforcements alone should become exceptional.
Offer different changes across runs. A direction can emerge over several
drafts. Allow informed choices to produce extraordinary combinations.
Preserve difficult draws and the possibility of losing. The lead can
replace any non-pillar rule in trials, including the economy, enemies,
weapons, abilities, map size and terrain. Keep the [presentation and
controls](#interface-art-and-sound) fixed. Use the [Workshop comparisons](lab/workshop.md) and
[earlier trials](../studies/rosters/README.md) to review interactions.

**Workshop comparison.** Omit fixed specialisations. Compare base attacks
with the same weapons evolving through earned components. Start with a
visible mechanical change, such as where a projectile goes after impact.
Hold the opening and threat constant. Show a useful improvement to a
committed plan, a miss and an exceptional offer that makes a pivot worth
considering after its costs. Keep the option to ignore it. Once the choice
is interesting, compare ways of assembling and presenting it.

**Active ability direction.** Let an ordinary defence operate on its own.
An occasional active intervention can turn a breach. Try local and remote
rescue. Avoid max-level prerequisites. Ownership, targeting, power, cost
and recharge remain unsettled.

## Interface, art and sound

**Mechanics trials · [D139](ROADMAP.md#decisions).** Reuse The Crossing's
[tilted Arc battlefield](design/visual-direction.md#camera-and-map-size),
Meadow terrain, visible depth, pixel lettering, HUD, menus and pan, zoom
and Fit controls. Draw new weapons and enemies in the same style. Reuse
older sprites where the silhouette fits the new job. Reusing art grants
no approval to restore a parked mechanic. A player can choose a tool or
a site first, preview, confirm the purchase, then choose **Launch wave**.
Present earned choices in that interface. Changing
the art direction waits for a dedicated visuals session with Daniil.
Changing the interaction model also requires separate approval.

**Direction.** A living mechanical miniature made of type. At everyday
speed the player sees the threat first, the build second and spectacle
third. During a rescue, reduce competing motion. A tower's moving parts
should communicate what its specialisations do when still and when firing.
Use modular mechanisms and a few authored poses. Give enemies distinct
silhouettes and behavioural cues. A broken shield should look different
from an intact one without reading a stat.

| Surface | The Crossing | Review before expansion |
| --- | --- | --- |
| Battlefield | Arc machinery and Meadow terrain share one projected glyph grid. Orthographic tilt, visible sides, cosmetic relief and ground-based picking. | Preserve aligned edges, silhouettes and enemy priority over overhangs. Check at fit and after panning. |
| Motion | Fixed simulation and separate visual interpolation. Offsets across the road affect appearance only. | Target 60 displayed frames/s and at least 30 distinct visible updates/s in motion. Inspect actual slow movement and crowded fights, including low frame rates. |
| Zoom | Terrain and models gain detail at 2× and 3.25× Fit. The previous level stays playable while the next one loads. Fit restores the whole island. | Preserve scale, heading, selected object and threat cues across detail changes. The same cell and target must remain under the pointer. Camera options and overhead view are open. |
| HUD | Glyph artwork, headings and borders with responsive monospaced text and native controls. | Review lettering against an all-grid treatment in a real fight. Preserve readable costs and touch targets independently of zoom. |
| Inspection | Base selection, pinned placement preview, road coverage, price and current bonuses. | Explain marginal changes, ineligible actions and threat intent with few taps. Preserve focus when the inspector changes size. |
| Sound | Combat must be readable muted. | Propose restrained feedback for spending, shield breaks, danger, activation and results. Test priority, volume and mute. Music scope is undecided. |

**Visual hierarchy.** Use the [playable art baseline](design/visual-direction.md#playable-baseline).
The silhouettes distinguish starter equipment from expensive weapons,
show where a fixed weapon fires and expose specialisation hardware.
Enemies and hit feedback stay legible under overlapping shots.

**Enemy art direction · D112.** Follow the [enemy art guide](design/enemy-art.md).
Combine the weight and working mechanisms of Siege engines with the forms
and motion of Clockwork. Use one projected world, readable type colour
and a distinctive outline at Fit. Closer views reveal how parts connect.
Biomes may favour different families. Exact models, roles and assignments
remain open. See the [Crossing roster](#enemies-and-encounter-design).

Keep [visual references](design/visual-direction.md) with the art decisions.
Check silhouettes and state changes under overlapping fire when adopting
artwork. Judge the busiest encounter and the most crowded combination
of effects supported by the current build.

## Screens, learning and recovery

**Workshop trial.** Menu provides help and optional examples. Share provides a replay link
with the setup, decisions and completed waves. A fight in progress reopens
at its start. Changing rules restarts the encounter.

**The Crossing.** Menu opens the field manual. Reading it leaves the player's
island, wallet, placements and battle time untouched.
Pause, results, retry and new island use the same game state. Reload ends play.

**Proposed release requirements.** Each screen has an exit, a keyboard
focus destination, a touch path, disabled-state feedback and an interruption
rule. Teach the next decision where it occurs. Preserve the direct path
back to a battle. Do not add empty destinations in anticipation of content.

| Player need | Acceptance scenario |
| --- | --- |
| Start and learn | A new player finds the entrances, builds, launches and locates a first upgrade without a verbal briefing. Experienced players can bypass guidance. |
| Understand a threat | Inspect a formation, learn its behaviour and see an alternative answer without memorising a type chart. Keep the live manual accurate. |
| Return after interruption | Test app backgrounding, wake, resize and lost focus. Resolve pause and input state before resuming. Distinguish returning to a paused page from restoring a save. |
| Learn from a result | Identify the fatal wave and leak, major purchases and a plausible next plan. Start the same island or a different one. |
| Use assistive settings | Validate keyboard navigation including placement, visible focus, text size, contrast, reduced motion, sound control and non-colour cues. Test touch without hover. |
| Recover from error | Communicate a failed map, worker failure, unavailable storage or incompatible data with a safe way to retry. Never silently discard a profile. |

## Between battles and replay value

**Direction.** The battle is the primary experience. Use one standard Core
in ordinary play. Prefer minimal setup. A future cycle can connect otherwise
independent battles, including losses. Temporary exceptional power can expire
while longer-term gains survive. Give newcomers a satisfying opening and
experienced players room to invest. Avoid making unresearched equipment
too weak to try. A grind, forced reading or purchase cannot be the entrance
fee for interesting decisions.

**Open product decisions.** Does a sequence of islands change the next
battle enough to warrant a cycle? Which choices persist? What disappears
and how does the player know? Does a player at full unlock still have a
reason to try something different? Does the Forge teach combinations,
unlock possibilities or do both? Workshop discoveries last for one run.
Cross-battle inventory and bonuses remain open.

**Persistence boundary.** No legacy save compatibility is required. Before
promising continuity, identify the data that needs to survive, the supported
devices and the failure contract. Separate preferences, unfinished battle,
long-term progress and cycle state. Prove an interrupted write, reload,
version change, quota failure, result claimed twice and explicit reset. If
the game offers resume, preserve the original map and accepted commands or
an equivalent restorable state. A seed alone cannot survive a generator change.

## Scope decisions to keep visible

| Area | Current treatment | What would justify revisiting it |
| --- | --- | --- |
| Hinge | D110 parks the enemy. The seven-enemy playtest above still contains it. Further visual review covers the other six. | Reopen only if the director wants to revisit its role. The centipede design is discarded. |
| Capacitor enemy | Parked. Automatic attacks leave little control over the death blast. The Arsenal weapon part is a separate design. | A boss encounter where the player can deliberately time or direct the explosion. |
| Tilesmith, collectible terrain, barriers, editor | Parked. Cell generation can proceed independently. | Players want to author whole challenges. First test a full map under the same route validation. |
| Prospecting, digging, crystals, sockets and imprints | Rough ground and foundations cover expansion. Other rules parked. | Demonstrate a new placement choice that cannot emerge from exposure, adjacency or cost. |
| Miners, ore, aspects, shards and permanent research | Parked. In-battle investment is a separate question. | A sacrifice for future runs improves this battle too. |
| Doctrines, consumable loadouts, recipe order and rarity trees | Parked. Keep discovery and an occasional rescue as goals. | A missing decision survives the simpler discovery tests. Show the added decision time and inventory burden. |
| Heat, Variants, alternate Cores, daily and endless challenges | Parked. Define the standard finish first. | Repeated full battles reveal demand for a named challenge. Protect victory on any optional continuation. |
| Territorial competition, research arms race | Parked. Upgrading enemies in response to research could reward avoiding research. | Reconsider only with a fresh strategic brief that protects experimentation. |
| Commercial model and additional platforms | No release commitment. | Review after the audience, distribution and benefits are clear. Protect fair play. |

## Product acceptance

Prove the complete experience at three levels. A simulation can disprove
an assumption about dominance. It cannot demonstrate enjoyment.

1. **Rules.** Reproduce the same outcome with a seed, generator, content
   revision, ordered inputs and ending tick across playback speeds. Cover
   errors and rejected commands. Keep presentation independent of damage.
2. **Decisions.** On repeated islands, vary one of position, formation,
   purchase or discovery at a time. Show a recovery, a loss and a win. Check
   what a late change bought and whether a fixed strategy ignores the enemy.
3. **People.** Observe unfamiliar players without coaching and returning
   players with favourite builds. Look for a reasoned retry, an understood
   loss and different successful plans. Verify touch on actual hardware.
   Agree release criteria against the [production plan](ROADMAP.md#release-readiness)
   before calling a public build finished.

## Reference key

The [decision record](ROADMAP.md#decisions) holds rationale and ownership.
[Architecture](ARCHITECTURE.md) identifies shared systems. The legacy
[catalogue](CATALOGUE.md) describes older data. The Crossing uses
[battle](../packages/engine/src/crossing/battle.ts) and
[waves](../packages/engine/src/crossing/waves.ts). The Workshop uses its own
[combat](../studies/workshop/simulation.mjs) and [Forge](../studies/workshop/forge.mjs).

All unprefixed old numeric references **PRD §1–§32**, including §4.5,
§28.1 and §32.1–32.15 in code, tests and issues, resolve to the
[frozen numbered PRD](https://github.com/Argarot/ascii-defense/blob/74ac2db6f41164f226883fcb9e3b71ccb504445e/docs/PRD.md)
([verbatim offline copy](history/prd-74ac2db.txt)). That specification
and the previous executable on `pre-redesign` are historical references.
