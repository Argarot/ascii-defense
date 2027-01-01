# Does the scout change a decision?

**One free refit turned a loss into a win with 12 Core HP left.** Keep the forecast and
the option to refit. Resist adding more equipment until we see whether
players notice the existing threats. Late enemy health is still doing
most of the work. One fixed shopping list ignored every equipment change
in its 55 late fights.

## Play the decision

[Load the last wave on Fork][fork]. This is an earned position using
Full access, island 31702, Siege corps 32102 and draw 33105. Launch it
once unchanged. Reopen the link, select the Sniper at **T12**, remove
**EMP pulse** and fit **Burst fire**. Leave Armour piercing (AP) and
Shattering rounds installed.

The defence reached wave 15 on all 15 HP. It had already earned Burst
fire after wave 13. After wave 14 it picked AP over Ghost rounds and
Ricochet, spent 65 of its 95 Scrap on this Sniper, and put AP on both
Shotguns as well. Three tanks carry six plates each. Each
plate halves the damage of one blast or AP hit. EMP works on electronic gear and drones.
The plates are mechanical.

Change only the listed slots. All rows keep the same 30 Scrap unspent.
The right column removes just the reactive plates in the lab. Other
equipment remains in place.

| Free change before wave 15 | Tanks through | Core left | Core left without plates |
| --- | ---: | ---: | ---: |
| Keep the original defence | 5 | 0 | 9 |
| Remove AP at T12 | 5 | 0 | 0 |
| Remove EMP at T12 | 5 | 0 | 9 |
| Swap EMP for Burst fire at T12 | 1 | 12 | 15 |
| Swap Shattering rounds for Burst fire at T12 | 2 | 9 | 9 |
| Swap EMP for Burst fire on both Shotguns at Y18 and Z18 | 2 | 9 | 12 |
| Swap EMP for Burst fire on all three | 0 | 15 | 15 |

All seven branches exhausted all 18 plates. Timing and follow-up damage
matter. The Sniper swap also gained 6 HP when the tanks had no plates,
so part of the benefit is general firepower. This was the largest late
gear penalty in the adaptive pilot. We tried the changes after seeing
the loss. That establishes a way out, with no estimate of how often a
player would find it.

## How much pressure comes from equipment?

We wanted a warning to matter sometimes, with at least two answers and
one requiring no new discovery. The strongest objection is a repetitive
order that can ignore the scout. We tested two of the [campaign
plans](campaign.md) on all 15 Full pilot cases. Adapt uses the forecast.
Commit uses a fixed purchase order with a preference for bullet effects.
Both use ordinary offers, the active Arsenal roster and legal actions.
No parked weapons, relics or specialisations enter the trials.

**The forecast is independent of the build.** The march is generated
from roads, army and wave. Across 225 forecasts the complete queue
matched exactly on empty boards, a Rifle loaded with AP, Smart guidance
and Explosive rounds, and a Flamethrower with Plasma and Fan nozzle.
That includes arrival times, lanes and equipment.

For each reached wave from 12 onward we kept the entering Core, towers,
spend, sites, parts, timing, aiming rules and random streams. We crossed
equipment on or off with normal enemy health or wave-one health. Each
control starts from the ordinary run and stops after that wave. Defeat
caps the measured loss at the Core HP left on entry.

| Policy | Late fights | Normal HP with gear | Normal HP without gear | Fixed HP with gear | Fixed HP without gear |
| --- | ---: | ---: | ---: | ---: | ---: |
| Adapt | 49 | 65 HP lost, 4 defeats | 53 HP lost, 2 defeats | 0 lost | 0 lost |
| Commit | 55 | 9 HP lost, 1 defeat | 9 HP lost, 1 defeat | 0 lost | 0 lost |

Removing gear improved three Adapt results and tied 46. It saved two
otherwise fatal waves. The other was wave 13 on Narrows 31705 against
army 32102 with draw 33111, where the Core survived on 1 HP. All 55
Commit pairs tied. A rescued wave earns no later fights in this table.
Fixed enemy health removes every late leak even at the busiest timings.
That extreme control shows dependence on health growth. It cannot tell
us the right multiplier.

We also removed one active gear type at a time across all 214 reached
Adapt waves and 215 Commit waves. The other gear stayed in place.
Activations count waves with at least one effect recorded. An activation
can include smoke deploying without blocking a shot.

| Gear | Adapt activations / appearances | Commit activations / appearances | Fights where removing that item saved Core HP, Adapt / Commit |
| --- | ---: | ---: | ---: |
| Reactive armour | 20/21 | 19/19 | 2 / 0 |
| Interceptor | 29/46 | 39/45 | 2 / 1 |
| Repair kit | 32/37 | 40/40 | 2 / 0 |
| Smoke screen | 31/38 | 29/42 | 0 / 0 |
| Heat shield | 13/57 | 20/60 | 0 / 0 |
| Insulation | 29/33 | 10/35 | 0 / 0 |
| Heavy tracks | 0/32 | 8/29 | 0 / 0 |
| Gas mask | 0/24 | 0/25 | 0 / 0 |
| Decoy | 0/16 | 0/15 | 0 / 0 |
| Mine sweeper | 0/23 | 0/25 | 0 / 0 |

No single removal cost Core HP here. These totals overlap by wave and
cannot be added to estimate the combined effect. A policy can avoid a
bad match before the fight starts. The three inactive items still need
evidence from players who actually use gas, guidance or mines.

## Scripted counterexamples

On Switchback 31707 take the first squad carrying that equipment from
its scheduled wave. Leave its original arrival ticks intact and remove
the other squads. Use the real road, movement, aim, damage, armour and
healing rules. No other gear remains. Every cell is open and the three
defences in each row cost the same. Each label starts with the cell.
The responses are alternatives **before** spending. Switching weapons
or sites later would lose Scrap to resale. Free refits need the listed
parts in hand.

Each pair is **Core HP lost without gear → with gear**. Smaller is
better. For each threat, we deliberately looked for a position at risk.
The second defence has no parts at all. The last column scripts a useful
part. None of this guarantees the player was offered that part.

| Gear | Wave | Scrap | Exposed defence | No parts | Fitted answer |
| --- | ---: | ---: | --- | --- | --- |
| Heat shield | 4 | 45 | S22 flame 0 → 3 | S22 grenades 0 → 0 | Add plasma 0 → 0 |
| Insulation | 4 | 70 | S22 arc coil 0 → 1 | Rifles at S22 and Q21 0 → 0 | Add Arc wire 0 → 0 |
| Heavy tracks | 4 | 65 | P17 harpoon 0 → 2 | P17 sniper 0 → 0 | Add Burst fire 0 → 0 |
| Interceptor | 6 | 110 | P20 artillery and S22 grenades 0 → 2 | P20 sniper and S22 grenades 0 → 0 | Burst fire on artillery 0 → 0 |
| Mine sweeper | 6 | 95 | P20 mines and Q17 rifle 0 → 2 | P20 acid and Q17 rifle 0 → 0 | EMP on rifle 0 → 0 |
| Gas mask | 8 | 45 | P20 gas grenades 0 → 3 | Remove gas 0 → 0 | Add napalm for ignition 0 → 0 |
| Reactive armour | 8 | 65 | AA16 AP sniper 0 → 3 | Remove AP 0 → 0 | Add Burst fire 0 → 0 |
| Repair kit | 10 | 115 | P20 sniper and S16 machine gun 0 → 2 | Choose Q21 for machine gun 0 → 0 | EMP on machine gun 0 → 0 |
| Decoy | 10 | 130 | Smart snipers C23 and S22 0 → 6 | Remove guidance 2 → 2 | Burst fire on both 0 → 0 |
| Smoke screen | 12 | 130 | Snipers T8 and S22 1 → 3 | Choose P20 instead of T8 0 → 0 | Thermal sight at T8 0 → 0 |

**When to take AP off.** Ordinary Sniper rounds lose 8 to armour
and hit the tank for 30. For the first six hits, AP bypasses armour,
triggers a reactive plate and hits for 19. Burst fire can exhaust the
plates. The free refit works here too. A plain Sniper one cell farther
down at AB16 still loses 3 Core.

**Why an apparent counter can fail.** Even adding EMP to *both* guided
Snipers still cost 2 HP. The decoy diverts a guided round before its EMP
can land. The player can turn off guidance for free. Against a sweeper,
EMP on the plain rifle worked. The advice in the scout now distinguishes
a hit that disables an escort from a shot that never arrives.

**Where strong fits are fragile.** Guidance alone saves 2 HP on the
three unmodified vehicles but costs 4 against the same convoy with a
decoy. A capacitor on the coil failed to prevent a bike leaking. The
thermal sight at T8 saves one HP even against the unmodified squad
because its range bonus works regardless of smoke.

## Reproduce

From the repository root, run [the counter study](counters.mjs) with
the project's Node version. Omit arguments to run all comparisons.
Add `--details` to print the exact late pairs and replay link. The
script checks that the saved position decodes to the same earned state.

```sh
node studies/arsenal/lab/counters.mjs
node studies/arsenal/lab/counters.mjs fork --details
```

These headless fights test the consequences of a choice. Ask a player
what the plates will stop before showing the refit. If the answer is
unclear, improve the explanation before changing the numbers.

[fork]: https://argarot.github.io/ascii-defense/#arsenal1.W3sic2VlZCI6MzE3MDIsImFybXkiOjMyMTAyLCJkcmF3IjozMzEwNSwiYXJzZW5hbCI6ImZ1bGwifSxbWyJidXkiLDE4MCwiZmVuY2UiXSxbIndhdmUiXSxbImNob29zZSIsMF0sWyJidXkiLDE5OCwiZ3JlbmFkZSJdLFsiZml0IiwxODAsIm9wdGljIl0sWyJmaXQiLDE5OCwib3B0aWMiXSxbIndhdmUiXSxbImJ1eSIsMTA4LCJhcnRpbGxlcnkiXSxbImZpdCIsMTA4LCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImZpdCIsMTk4LCJjb3Jyb3NpdmUiXSxbImZpdCIsMTA4LCJjb3Jyb3NpdmUiXSxbIndhdmUiXSxbImJ1eSIsMTY0LCJtaWNyb3dhdmUiXSxbImZpdCIsMTY0LCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwxXSxbImZpdCIsMTk4LCJuYXBhbG0iXSxbImZpdCIsMTA4LCJuYXBhbG0iXSxbImZpdCIsMTY0LCJuYXBhbG0iXSxbIndhdmUiXSxbImJ1eSIsMTk5LCJtaWNyb3dhdmUiXSxbImZpdCIsMTk5LCJvcHRpYyJdLFsiZml0IiwxOTksIm5hcGFsbSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwtMV0sWyJ3YXZlIl0sWyJidXkiLDIwMCwiZ3JlbmFkZSJdLFsiZml0IiwyMDAsImNvcnJvc2l2ZSJdLFsiZml0IiwyMDAsIm9wdGljIl0sWyJmaXQiLDIwMCwibmFwYWxtIl0sWyJ3YXZlIl0sWyJjaG9vc2UiLDFdLFsiYnV5IiwyMTcsInNob3RndW4iXSxbImZpdCIsMTgwLCJlbXAiXSxbImZpdCIsMTk4LCJuYXBhbG0iXSxbImZpdCIsMTk4LCJlbXAiXSxbImZpdCIsMTA4LCJuYXBhbG0iXSxbImZpdCIsMTA4LCJlbXAiXSxbImZpdCIsMTY0LCJlbXAiXSxbImZpdCIsMTk5LCJlbXAiXSxbImZpdCIsMjAwLCJuYXBhbG0iXSxbImZpdCIsMjAwLCJlbXAiXSxbImZpdCIsMjE3LCJlbXAiXSxbImZpdCIsMjE3LCJvcHRpYyJdLFsid2F2ZSJdLFsid2F2ZSJdLFsiY2hvb3NlIiwyXSxbImJ1eSIsMjE4LCJzaG90Z3VuIl0sWyJmaXQiLDIxNywic3BsaXQiXSxbImZpdCIsMjE4LCJlbXAiXSxbImZpdCIsMjE4LCJzcGxpdCJdLFsiZml0IiwyMTgsIm9wdGljIl0sWyJ3YXZlIl0sWyJidXkiLDIzMiwiZmVuY2UiXSxbImZpdCIsMjMyLCJlbXAiXSxbImZpdCIsMjMyLCJvcHRpYyJdLFsid2F2ZSJdLFsiY2hvb3NlIiwwXSxbImZpdCIsMTk4LCJvcHRpYyJdLFsiZml0IiwxOTgsImJ1cnN0Il0sWyJmaXQiLDIwMCwib3B0aWMiXSxbImZpdCIsMjAwLCJidXJzdCJdLFsiZml0IiwyMTcsIm9wdGljIl0sWyJmaXQiLDIxNywiYnVyc3QiXSxbImZpdCIsMjE4LCJvcHRpYyJdLFsiZml0IiwyMTgsImJ1cnN0Il0sWyJ3YXZlIl0sWyJjaG9vc2UiLDBdLFsiYnV5IiwxMzEsInNuaXBlciJdLFsiZml0IiwxMDgsIm9wdGljIl0sWyJmaXQiLDEwOCwiYnVyc3QiXSxbImZpdCIsMjE3LCJidXJzdCJdLFsiZml0IiwyMTcsImFwIl0sWyJmaXQiLDIxOCwiYnVyc3QiXSxbImZpdCIsMjE4LCJhcCJdLFsiZml0IiwxMzEsImFwIl0sWyJmaXQiLDEzMSwiZW1wIl0sWyJmaXQiLDEzMSwic3BsaXQiXV1d
