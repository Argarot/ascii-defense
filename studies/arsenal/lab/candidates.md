# Is there room for another specialist?

## Before the screen

Lab only. Compare three mechanisms with the current alternatives on the
same cell and budget. Keep a candidate for another design pass only if
the special action changes survival and the candidate has a reason to
replace the current purchase on some islands. If it wins everywhere,
check for a numerical advantage. If the live choice always wins, park
the idea. Use only the active Arsenal catalogue, checked by the
[harness](harness.mjs), plus these isolated mechanisms. No legacy
families, relics or paid branches enter this test.

| Prototype | Replacement slot | Question | Shared part |
| --- | --- | --- | --- |
| Sonic cannon | Arc coil | Can shoving a column back into friendly fire beat an arc across the group? Tracks resist. | Arc wire |
| Cutting torch | Microwave | Can a concentrated beam that heats up over time burn through a single heavy target? Fast enemies can break contact. | Plasma |
| Returning saw | Shotgun | Can a blade catch a second group on the way back along a straight road? It can miss near a bend. | Armour piercing |

Compare both weapons with and without the part. Also test the prototype
with its special action removed and repeat the fitted pair with all
enemy equipment switched off. Keep the queue, prices, supporting guns,
map, sites and budget matched within a comparison. These are scripted
isolated encounters, with a fresh Core and forced parts. They make no
claim about earning the combination or keeping a campaign alive.

## Procedure

Run from the project root. The second command checks unchanged purchases
against the same three armies on fresh islands.

```sh
node studies/arsenal/lab/candidates.mjs --detail
node studies/arsenal/lab/candidates.mjs --transfer --detail
```

Before reload tuning, the first wave-nine screen let nearly every build
finish untouched. The tables below use the tuned Rifle and Grenade
launcher, firing every 17 and 24 ticks respectively. Plasma cuts through
armour and heat shields.
Move the fight to wave eleven, with 15 Core HP and 500 Scrap available.
Buy two Rifles, a Machine gun, two Grenade launchers, a Flamethrower and
a Sniper for 320 Scrap. These seven have no parts. Spend 70, 80 or 55 on
the test slot, banking the rest. In each pair use the current weapon's
base range and the same ready cell chosen by the campaign bot. Test
islands 31700, 31702, 31703, 31705 and 31707 against armies 32100–32102.
The transfer islands are the first of each layout from 43100 onward.

- Sonic deals 10 every 0.8 seconds in a 60° cone and pushes survivors
  back 1.5 tiles, subject to the existing 6-tile limit per enemy.
- The torch locks on and hits every 0.2 seconds for 3, 7, 11, 15, 19
  and then 23 fire damage. Heat resets if contact breaks.
- The saw launches every 0.8 seconds. It travels to maximum range in
  0.3 seconds and back in another 0.3. It deals 13 bullet damage once
  per enemy in each direction. A moving target can dodge either stroke.

The live combat loop advances the army and support guns. To keep the lab
isolated, both test purchases fire immediately after that tick and before
the next move. This can change the order of hits. Repeating the fitted
current weapons in their ordinary firing order reproduced all 45 pilot
Core HP results.

## Results

The first three columns count survivals with the prototype and the
current purchase, in that order. Each pair has 15 encounters. Gains
and losses refer to switching from the fitted current weapon to the
fitted prototype. All remaining encounters tied on survival.

| Pair | Bare | Fitted | Fitted without enemy gear | Gains / losses | Fresh maps fitted | Fresh gains / losses |
| --- | --- | --- | --- | --- | --- | --- |
| Sonic / Arc coil | 7 / 4 | 8 / 4 | 8 / 6 | 4 / 0 | 9 / 5 | 4 / 0 |
| Torch / Microwave | 6 / 5 | 10 / 8 | 10 / 8 | 2 / 0 | 9 / 9 | 0 / 0 |
| Saw / Shotgun | 4 / 3 | 5 / 3 | 6 / 3 | 2 / 0 | 5 / 4 | 1 / 0 |

Removing the push, heat buildup or return stroke cost five, seven and
two pilot survivals respectively. Each also faced a simpler alternative.

- **Revisit Sonic if players want more control without finding Shockwave.**
  Sonic beat the Arc coil by four survivals in each sample. But a
  45-Scrap Grenade launcher with Shockwave on the same cell survived
  seven pilots and eight fresh fights. The 70-Scrap Sonic beat that
  alternative only once per set. Both gains came against army 32101
  on Narrows, surviving with 4 HP on 31705 and 2 HP on 43102.
  This comparison requires a different drop.
- **Keep Plasma and park the torch.** With Plasma the torch saved four
  pilots over its bare version and the Microwave saved three. In Siege
  on Switchback 31707, both bare weapons lost. With Plasma the torch
  kept 9 HP and the Microwave kept all 15. A fixed beam dealing 13
  per hit matches the ramp's first six uninterrupted hits. The ramp
  won two extra pilots against the fixed beam. On the fresh maps it
  tied the Microwave on every survival and lost one to the fixed beam.
  That beam kept 2 HP on Narrows 43102 against army 32100.
- **Park the return stroke.** A single outward pass at 26 damage beat
  the 13+13 saw by two pilot survivals and tied every fresh survival.
  On Fork 31702 against army 32100 the one-way shot kept 2 HP where
  saw and Shotgun both lost. The apparent case for a returning weapon
  weakens once a simpler design gets equal nominal damage.

These tests identify situations to show a player. They cannot establish
feel or which choice a player would spot. One position per purchase,
one wave and a modest supporting battery leave room for counterexamples.
The coverage heuristic can miss a better spot for point-blank pellets or
a long, straight saw pass. Keep all three prototypes out of the live
catalogue while the existing weapons and shared parts get playtested.
