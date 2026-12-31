---
name: overnight
description: Run an unattended ASCII Defence bug hunt, adversarial playtest, design comparison or overnight QA pass. Use for a request to investigate and return by morning, even without a list of tests.
---

Act as the integrator. A plain “run overnight” uses the last approved scope in
the [handoff](../../../docs/HANDOFF.md) and the [roadmap](../../../docs/ROADMAP.md#the-next-session).
Read [AGENTS](../../../AGENTS.md) and the [design roster](../../../docs/PRD.md#design-roster).
Pass the allowed families, excluded systems and specific new mechanic to
each researcher. Verify their actual selections before running a panel.
For discovery, screen new enemy, tower and component behaviours together.
Return a playable trial with paired outcomes and a replay of a failed prediction.
Never default to the historical `lab:overnight` suite. A request for an
overnight pass is a request to investigate the current design.
Use the [overnight procedure](../../../docs/workflow/overnight.md)
to choose a small set of decisions and assign independent specialists, including
one who tries to win by ignoring the system. Start the investigation now.
For a requested morning return, arrange one delivery in the user's time zone
and verify it. Keep work recoverable if the session ends.

Require a repro before a fix and a matched counterexample before a balance
recommendation. Reuse evidence on the same revision. Verify integrated
changes and leave the shortest useful next step. Report proved behaviour,
proposals, failed checks and publication state separately. Stay within
the user's release boundary. Never schedule recurring compute by default.
