# ASCII Defence · Handoff

**Phase V · D121 · COM.3 / ART.1** · [Play](https://argarot.github.io/ascii-defense/?seed=1)
· [PRD](PRD.md) · [Schedule](ROADMAP.md#the-next-session) · [Agreement](../AGENTS.md)

The director approved the combined Arc revision in [Gunworks](https://argarot.github.io/ascii-defense/visual-review/works/).
[PR #467](https://github.com/Argarot/ascii-defense/pull/467) makes it the
playable baseline on `main`. Keep one game. The archive is on
`pre-redesign`. Check the PR head, merge tree and Pages run when resuming.

- [Art rules](design/visual-direction.md#playable-baseline) cover the
  six families, visible specialisations, three animated relics,
  links, effects and generated Meadow terrain. Keep the earlier heavy
  Gunner in reserve. [Technical notes](ARCHITECTURE.md) distinguish
  the recording from [live fire](../packages/view/src/crossing/arc/live-fire.js).
  Animation follows real shots. There is no turn cost or balance change.
- [Controls](design/build-one.md) include the placement grid, forecasts
  and close detail. The game still has seven enemy roles. Hinge opens at
  bends. Further Hinge design and Capacitor remain parked.
- [PR #471](https://github.com/Argarot/ascii-defense/pull/471) corrected
  depth ordering, exact combat boundaries, clock and gesture handling.
  Keep [enemy priority](ARCHITECTURE.md) and ground-based picking. The
  [tablet check](../tools/crossing-tablet.mjs) now buys, aims, specialises
  and sells. Chromium and WebKit emulation passed locally. The 30 fps
  target on a physical iPad remains unverified.

## Next session

**Director review · exploiting enemy behaviour.** [D118–121](ROADMAP.md#decisions)
stand. The [matched experiments](lab/armies.md) are headless only.
The live game still has six weapon families and one paid branch choice.
Earlier playtesting found one of each near relics covered almost everything.
The live controls confirm several reliable fixed openings.

Follow [the next session](ROADMAP.md#the-next-session). Compare two
Convoy finishes from one opening. Ask what a player would deliberately
let the enemy do and when that becomes dangerous. Review earned
discoveries as competing directions. Keep the current live rules until
an explicit build decision. No opening relic draft is approved.
The encounter reviewer challenged the Press before seeing branches.
It earned a conditional role upstream in the model. Whether a player
can see it remains open under [COM.3](https://github.com/Argarot/ascii-defense/issues/469).
No roster, shield, economy or release decision follows from those trials.
Keep reviews concise and in chat. No PDFs.

Next visual comparison, subject to that review, is heavier vehicle-like
enemies on the same crowded bend against fixed Arc hardware. Check
overlap, shields and frame pacing before expanding the set. Use the
[enemy guide](design/enemy-art.md). Lettering and inspection follow.
[ART.1](https://github.com/Argarot/ascii-defense/issues/442) stays open.
Track [speed](https://github.com/Argarot/ascii-defense/issues/441) separately.
