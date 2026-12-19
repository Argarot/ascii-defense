# ASCII Defense handoff

Replace this snapshot when the stopping point changes. Follow
[AGENTS.md](../AGENTS.md) for the project rules.

## Verified starting point

- The game baseline at `282bce6` contains Rework I. Run Setup → **REWORK PROTOTYPE**
  enables scarce build pads, digging, a clear bonus and the courier. It defaults
  to off. [The roadmap](ROADMAP.md) lists Rework II next.
- The `docs/agent-continuity` branch updates the working agreement. Only
  documentation changed. Verification covers documentation consistency,
  local links and patch application. Check the remote for merge status.
- The earlier local
  commits `dd4350e` (game fixes) and `210ea70` (design and lab notes) were absent
  from the fresh clone. Earlier test results cannot establish the state of
  this checkout.

## Open design question

Playtest feedback favours fewer buildable cells. Prospecting is still in
question. The desired tension is spending Scrap on a miner now versus upgrading
a tower before the next wave.

One proposal separates visible tiered ore veins from rare crystal-covered
build pads. Diverting tower fire could clear a crystal while enemies advance.
Compare that cost with the current digging system. This is exploratory.
No replacement mechanic or change to the [PRD](PRD.md) has been approved.

## Next action

Check for a saved `ascii-defense.patch` or a remote copy of
`fix/terrain-and-run-consistency`. If found, inspect it against `282bce6` on
an isolated branch and rerun the checks before relying on it. Otherwise,
reproduce the reported pre-wave mining and digging timer behaviour first.
Record the seed, prototype setting and elapsed time before calling wave 1.
