# Tidewire

The question is whether a player can learn to move a scarce resource through
a defence, then exploit the same loss of charge that once starved it.

Each route passes an inlet lance, a tap where wireworms steal and an exit
bell. The number on a moving charge is its remaining cells. A tower only
spends a cell if it fires. A missed inlet shot can leave enough for a repeat
note or a trip to the other bell. Carillon spends the surplus first. Transom
only gets what remains and a charge can cross once. Salvage returns a cell
for every kill, so an entire pack can fuel the next volley.

The faster road shortens both firing windows. The three windings send
charges N S, N S N or S N S on a loop. The choice persists through all six
waves. Fifteen distinct parts appear from a pool of seventeen. Each draft
buys one part or one more level of wire. All positions and effects are
resolved at 20 Hz, including the 0.65 s flight to a lance, 0.5 s to the tap,
0.5 s to the bell and optional 1.1 s crossing.

## Visible-information policy

Choose the winding that matches the usual lane pressure. Price the next
sluice by the forecast split, speed and current allocations. Prefer Copper
bait against many wireworms and Hull auger against hullhouses. Reward
ways to add cells when the circuit already has a use for them, or buy a use
for existing spare cells. Twin prongs goes well with Brine dye and Sea
glass. Wire becomes a stronger fallback in the last two drafts. The policy
sees the current forecast, purchases and visible offers. Ties go to the
earlier card.

## Pilot

These 32 maps used their own number as the deal. They were used for tuning.
In the first pass every informed win used a three-target lance. I narrowed
it to two targets, shifted power toward charges and added two competing
parts before freezing. The table uses only the revised version.

| Purchases | Alive after wave 1 | After 2 | After 4 | After 6 |
| --- | ---: | ---: | ---: | ---: |
| Even and wire | 32 | 32 | 15 | 0 |
| North and wire | 32 | 30 | 12 | 0 |
| South and wire | 32 | 30 | 6 | 0 |
| First part on the policy winding | 32 | 32 | 16 | 2 |
| Forecast rule | 32 | 32 | 25 | 15 |

One map went to both shopping rules, 14 to the forecast rule alone and
one to the first card alone. On map 18, first-card play paired Sounding
board with Third cell and Carillon and won with 3 HP. The forecast rule
took Wake flash over Carillon and lost by wave six. Three informed lines
kept all 10 HP. The pilot leaves open how well a fixed shopping list does
on fresh maps and shuffled deals.

## Replays

**Map and deal 14.** Choose South winding, Copper bait, Carillon, Thicker
wire, Salvage reel, Wake flash. Wave damage is 0, 0, 2, 2, 2, 3. Watch the
tap near the sixth second of wave six. Wireworms recharge passing cells.
The final wave produces 37 bell notes, 21 of them repeats. Substitute wire
for one part at a time while keeping all remaining picks.

| Substitution | Result |
| --- | --- |
| Copper bait | Dies in wave 3 after 11 damage |
| Carillon | Dies in wave 5 after 11 total damage |
| Salvage reel | Still wins with 1 HP and only 13 final-wave repeats |
| Wake flash | Improves to 2 HP and 32 final-wave repeats |

The first two purchases mattered to this line. The later flash also kills
targets that could have fed the bells. A higher trigger count alone does
not identify the better purchase.

**Map and deal 25.** North winding, Third cell, Wake flash, Thicker wire,
Transom, Overtone. Wave damage is 0, 0, 4, 4, 0, 0. The two bells exchange
23 charges on the last wave. Buying Salvage reel instead of wire as the
rule does ends the run on wave four, before the crossing can be bought.

**Map and deal 11.** Twin tide, Third cell, Overtone, Wake flash, Sounding
board, Brine dye. No damage. Substituting wire for Third cell or Overtone
costs the win. The other three substitutions each leave a winning line.

Run `node --test studies/rosters/circuit.test.mjs` from the repository root.
