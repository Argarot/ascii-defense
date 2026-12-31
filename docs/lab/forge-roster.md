# Weapons, enemies and parts in the Forge experiment

> **Historical study.** These results describe the rules at the time.
> Use [the archived tools](https://github.com/Argarot/ascii-defense/tree/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
> for the old CLI and the [design roster](../PRD.md#design-roster) for new work.

[Findings and limitations](forge-joint.md) · [Weapons](#weapons) · [Enemies](#enemies) · [Casings](#casings) · [Payloads](#payloads)

Reference for a single offline screen. These are test candidates. Only the first eight weapons and first column of enemies are playable. The numbers describe the sample, not a tier list.

Each test starts with Tesla and Gunner. Compare the same follow-up order and encounter with and without a guaranteed assembly at kill ten. **Saved** counts defeats that became wins. **Lost** counts wins that became defeats. **Idle** counts battles with no payload release, including early defeats. The sections regroup the same fights. Never add their totals together.

## Weapons

Each weapon received every combination once on rotating encounters. The 24 control encounters per weapon reuse the same opening. Each appears 24 times in the 576 comparisons. A high raw win count leaves few opportunities to save a loss.

| Family | Scrap | Delivery | Bare wins / 24 | Saved | Lost | Idle |
| --- | --- | --- | --- | --- | --- | --- |
| Gunner | 60 | Rapid shots at the enemy closest to the Core. Good for catching leaks. | 11 | 119 | 0 | 44 |
| Frost | 75 | Chill all targets in range for 0.7s. They move 40% slower. Slows refresh. | 15 | 21 | 0 | 29 |
| Mortar | 80 | Aim 3 cells ahead. Fires if an enemy will be inside the blast in 0.7s. | 3 | 79 | 0 | 112 |
| Tesla | 115 | Double shield damage. Arc to 3 targets, keeping 70% damage per jump. | 11 | 82 | 0 | 50 |
| Missile | 160 | Track one target. Nearby enemies take half damage. Blind inside 3.5 cells. | 0 | 70 | 0 | 162 |
| Laser | 140 | Rotate along a road. Pierce every enemy in a straight line. | 2 | 51 | 0 | 123 |
| Cannon | 105 | Opens at double damage. Recharges after 1.5s without firing. | 8 | 165 | 0 | 70 |
| Pressure Pump | 80 | Pushes each enemy back half a cell at most once per second. Heavies and Carriers hold ground. | 11 | 33 | 0 | 65 |
| Press | 55 | Stamp one body on the neighbouring road. Hold a survivor briefly. | 7 | 119 | 0 | 104 |
| Mine | 75 | Bank three charges during lulls. Trigger one at a time on the marked crossing. | 0 | 98 | 0 | 103 |
| Crawler | 105 | Launch from an occupied crossing. Sweep up to four different bodies upstream on its road. | 0 | 15 | 0 | 128 |
| Spool | 85 | Keep the same target. Add four damage each time the cable tightens, up to three knots. | 2 | 234 | 0 | 53 |
| Repeater | 90 | Three rounds. Retarget a new leader after each kill. | 13 | 85 | 0 | 51 |
| Buckshot | 75 | Split five pellets evenly among up to five contacts. A lone target takes all five. | 10 | 67 | 0 | 64 |
| Hook | 70 | Drag the runner furthest ahead back by one cell. Only once per victim. | 0 | 186 | 0 | 82 |
| Auger | 105 | Hunt plates. Bore through armour and leave the hole open for following fire. | 0 | 233 | 0 | 71 |
| Watch | 130 | Prioritise fastest moving targets. Double damage to enemies under boost or sprint. | 4 | 105 | 0 | 110 |
| Rattle | 65 | Follow the nearest target. Uninterrupted fire overheats after six rounds, forcing a cooldown. | 2 | 192 | 1 | 61 |
| Anvil | 100 | Aim at the healthiest body. Crush for another fifth of its remaining hull, up to 64. | 0 | 194 | 0 | 68 |
| Iris | 90 | Collect light on long shots. Add four damage per full cell travelled. | 12 | 183 | 0 | 50 |
| Shears | 85 | Cut the front and back of a file at once. A lone body takes one cut. | 0 | 90 | 0 | 88 |
| Siren | 95 | Catch a moving front in a narrow ring. Silence speed boosts and sprint. | 10 | 67 | 0 | 72 |
| Furnace | 100 | Scorch a wedge. Previously scorched targets take double heat. | 12 | 59 | 0 | 68 |
| Gavel | 120 | Swing at a fixed bend. Charge faster with each body struck, capped at four. | 3 | 46 | 4 | 155 |
| Capacitance | 100 | Seek shields. Store drained charge and discharge it on the next unshielded body. | 0 | 115 | 0 | 72 |
| Pike | 60 | Brace against approaching enemies. Double damage if they are moving straight at the tip. | 0 | 151 | 0 | 93 |
| Lock | 80 | Ink the least wounded body. Each subsequent direct hit consumes the mark for extra damage. | 4 | 201 | 0 | 51 |
| Lens | 110 | Find a body at a turn. Scatter light across both axes through that body. | 16 | 16 | 0 | 50 |
| Echo | 100 | Strike once now. Repeat at the same spot a second later, catching the next rank. | 11 | 75 | 0 | 60 |
| Toll | 90 | Punch a ticket on entry. Never hit that body again. | 14 | 34 | 0 | 88 |
| Pendulum | 85 | Sweep all contacts on one side of the island axis. Alternate sides on every swing. | 16 | 23 | 0 | 51 |
| Sieve | 95 | Aim for weak hulls. Reuse the blow on up to three more targets if each hit kills. | 5 | 177 | 2 | 53 |

## Enemies

Each pack uses one behaviour. The four variants of each enemy keep its route, bounty and breach cost. Each row below shows one alternative to the base body.

| Base body | Variant | Change |
| --- | --- | --- |
| Scout | Pack | Gain speed with two close packmates. |
| Scout | Skater | Sprint on straightaways. Slow on bends. |
| Scout | Dart | Speed up a nearby survivor when destroyed. |
| Scout | Drone | Ignore the first lethal hit, then fall to one more point of damage. |
| Guard | Capacitor | Breaking the shield sends a speed pulse to allies. |
| Guard | Mirror | While shielded, blunt incoming indirect damage. |
| Guard | Aegis | Donate half the initial shield to a nearby exposed ally. |
| Guard | Coil | Regenerate shield in bursts while moving through corners. |
| Heavy | Ram | On crossing halfway with over half its hull, accelerate. |
| Heavy | Riveted | Dampen very large direct hits. Repeated medium hits still penetrate. |
| Heavy | Bunker | While alone, block half of incoming direct damage. |
| Heavy | Boiler | Steam gives it speed as the hull fails. |
| Carrier | Nest | Children resist the first killing blow. |
| Carrier | Ferry | Start with a thin shield. Offspring arrive with small shields. |
| Carrier | Capsule | Release three Scouts ahead of the wreck. |
| Carrier | Flare | Launch children at speed. |
| Courser | Hurdler | Slip free of slows every second. |
| Courser | Pacer | Each uninterrupted sprint boosts the nearest follower. |
| Courser | Glider | Dash once after losing half of its hull. |
| Courser | Runner | Briefly sprint as the road straightens out. |
| Hinge | Louvre | Expose the hull only on straights. |
| Hinge | Chicane | Rush through each vulnerable turn. |
| Hinge | Welder | Repair a little hull on each turn. |
| Hinge | Shutter | Seal the plates after the first direct hit on each turn. |
| Drummer | Surgeon | Heal nearby hulls on each beat. |
| Drummer | Cantor | Add temporary shields to the nearest allies on each beat. |
| Drummer | Outrider | Accelerate after each drumbeat. |
| Drummer | Decoy | Veil one nearby ally from single-target priority on each beat. |

## Casings

A casing controls when to redirect half a hit. Each condition was tried with 24 payloads on 32 families for 768 battles. Check the Idle column for triggers that require an absent enemy or setup.

| Casing | Opens on | Charge | Saved | Lost | Idle |
| --- | --- | --- | --- | --- | --- |
| Contact | Any contact | 1× | 187 | 1 | 3 |
| Ram | Against closed armour | 2× | 47 | 0 | 520 |
| Static | Against a shield | 2× | 104 | 0 | 124 |
| Fresh | Undamaged hull and intact shield | 1.8× | 110 | 0 | 31 |
| Final | Below half hull | 2× | 153 | 0 | 25 |
| Elbow | At a bend | 1.7× | 163 | 0 | 35 |
| Straight | On a straight | 1.3× | 184 | 1 | 5 |
| Traffic | Two or more nearby allies | 1.6× | 214 | 1 | 4 |
| Duel | No nearby allies | 1.7× | 22 | 1 | 48 |
| Chase | Sprinting or under a speed boost | 2.5× | 150 | 0 | 64 |
| Ice | Slowed by chill | 2× | 1 | 0 | 746 |
| Handoff | Last direct hit came from another tower | 1.8× | 236 | 0 | 17 |
| Grip | Last direct hit came from this tower | 2× | 33 | 0 | 174 |
| Spark | First hit after a second without damage | 1.8× | 137 | 0 | 9 |
| Double | Hit again within half a second | 1.5× | 185 | 1 | 23 |
| Near | Within two cells of the weapon | 2× | 138 | 0 | 126 |
| Far | At least three cells from the weapon | 1.6× | 156 | 0 | 108 |
| Outbound | Moving away from the weapon | 1.8× | 190 | 1 | 10 |
| Inbound | Approaching the weapon | 1.8× | 229 | 0 | 8 |
| Triad | Every third volley | 2.7× | 212 | 0 | 10 |
| Tollgate | First half of the route | 2× | 77 | 0 | 258 |
| Reserve | Last six cells of the route | 1.7× | 130 | 0 | 137 |
| Freight | At least 70 maximum hull | 1.6× | 145 | 1 | 12 |
| Glass | At most 40 maximum hull | 1.6× | 182 | 0 | 4 |

## Payloads

Each filling was tried with 24 conditions on 32 families for 768 battles.

| Payload | Effect | Saved | Lost | Idle |
| --- | --- | --- | --- | --- |
| Gas | Cloud lingers on the road for four armour-bypassing ticks. | 213 | 0 | 108 |
| Slag | A hot pool burns twice. Scorched victims take more heat. | 227 | 0 | 107 |
| Fleck | Broken casing showers neighbours. More fragments off closed plate. | 151 | 0 | 107 |
| Wake | A pressure wave rolls back along the incoming file. | 153 | 0 | 97 |
| Wedge | Fragments fly forward down the victim’s heading. | 121 | 0 | 106 |
| Ring | Skip the centre. A ring of metal hits the surrounding ranks. | 165 | 0 | 108 |
| Skip | Lodge a time charge. Burst at the victim’s new position. | 193 | 0 | 105 |
| Dust | A dusty patch exposes armour for the next two seconds. | 207 | 0 | 103 |
| Pitch | Tar clings to passing treads and makes the next direct hit bite. | 238 | 0 | 97 |
| Acid | Etch a hole and punch through the exposed hull. | 84 | 0 | 102 |
| Drain | Burn through shields. An exposed shield battery discharges into nearby units. | 91 | 1 | 106 |
| Stitch | Sew a mark into the hull. The next direct hit consumes it. | 77 | 1 | 105 |
| Hookwire | Pin a mobile target once, then tear the wire. | 46 | 0 | 97 |
| Surge | Harvest excess motion. Stop a charge and convert speed into damage. | 78 | 1 | 109 |
| Fuse | Strike the lead body. Fuel from each kill bursts into the next rank. | 163 | 1 | 105 |
| Cork | Block recovery. Repeatedly punch through the same plate. | 64 | 2 | 98 |
| Echo | A second blow lands where the victim used to be. | 193 | 0 | 104 |
| Embers | A burning victim lights the next cluster on death. | 170 | 0 | 111 |
| Bore | Drill the same hull. Larger targets supply more pressure. | 82 | 1 | 97 |
| Scissor | Shear across the road into a neighbouring file. | 172 | 0 | 105 |
| Sap | Leave a small mine just upstream for one pursuer. | 76 | 0 | 103 |
| Shear | Force an exposed hinge or damaged joint apart. | 53 | 0 | 105 |
| Pulse | Fire on three nearby contacts, sharing one charge. | 163 | 0 | 106 |
| Beacon | Mark nearby allies of the target for later direct fire. | 205 | 0 | 110 |

To repeat, run `node tools/crossing-forge.mjs screen` followed by `node tools/crossing-forge.mjs catalogue` on one revision. The published screen used the original Missile logic in [the first study](https://github.com/Argarot/ascii-defense/pull/484). Later fixes can change the counts.
