# ASCII Defense handoff

Replace this snapshot when the stopping point changes. Follow
[AGENTS.md](../AGENTS.md) for the project rules.

## Current scope — infrastructure only

Daniil wants to agree on what to build and how before game work starts.
Keep gameplay changes, bug fixes, prototypes and agent assignments on hold
until he approves the scope and approach. This includes opt-in experiments.
The roadmap's NEXT row describes future work and does not lift this hold.

## Verified starting point

- The game baseline at `282bce6` contains Rework I. Run Setup → **REWORK PROTOTYPE**
  enables scarce build pads, digging, a clear bonus and the courier. It defaults
  to off. [The roadmap](ROADMAP.md) lists Rework II next.
- The `docs/agent-continuity` branch updates the working agreement. Only
  documentation changed. Verification covers documentation consistency,
  local links and patch application. Check the remote for merge status.
- Earlier local commits `dd4350e` (game fixes) and `210ea70` (design and lab
  notes) were absent
  from the fresh clone. Earlier test results cannot establish the state of
  this checkout.

## Open design question

Playtest feedback favours fewer buildable cells. Prospecting is still in
question. The desired tension is spending Scrap on a miner now versus upgrading
a tower before the next wave.

One proposal separates visible tiered ore veins from rare crystal-covered
build pads. Diverting tower fire could clear a crystal while enemies advance.
The comparison with the current digging system is exploratory.
No replacement mechanic or change to the [PRD](PRD.md) has been approved.

## Next action

Discuss the proposed scope and approach with Daniil before planning any
implementation. Record his decision here when the scope changes.

For later reference, the missing work was on `fix/terrain-and-run-consistency`
and exported as `ascii-defense.patch` against `282bce6`. Its reported fixes,
including pre-wave mining and digging timers, remain unverified.
