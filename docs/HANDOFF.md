# ASCII Defence · Handoff

**Phase V · D117 · ART.1** · [Play](https://argarot.github.io/ascii-defense/?seed=1)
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
- [Browser checks](../studies/visual-review/works/live.browser.test.js)
  exercise actual purchases, a linked upgrade, firing, rotation, zoom,
  pan and base picking. Check the PR for CI and deployment evidence.
  The earlier D115 junction measured about 26 fps in emulated Chromium.
  That is a different build. The playable 30 fps target on a physical
  iPad remains unverified.

## Next session

Start with the scheduled **design review** on the combined build.
Six entries follow the previous review. Keep the decision narrow.
Use the [leadership agreement](creative-leadership.md#build-systems-that-scale)
to check whether the next specialist can apply the art standard and
identify an exception without a new briefing. Revisit that evidence at
the [daily wrap](creative-leadership.md#end-of-day-retrospective).

At Fit, follow one shielded enemy through mixed fire beside a relic
cluster. Can the player match the forecast portrait to the live Guard
and see the shield break? Check a surviving Guard. A lethal hit can
remove the shield and the Guard together. Then
check whether it changed a purchase. Compare [Convoy](https://argarot.github.io/ascii-defense/?seed=1)
with [Raid](https://argarot.github.io/ascii-defense/?seed=2) or
[Swarm](https://argarot.github.io/ascii-defense/?seed=4). Wave one is shared.

The director's earlier playtest found one of each tower beside relics
covered most situations. He stopped tracking threats after Tesla and
Missile Rack. [Matched trials](lab/arsenal.md#three-populations-on-the-same-eight-islands)
also found both Tesla branches and Cluster passed all repeated linked
trials on eight islands.

The wider check on the same game revision (`c9c716d`) ran
`node tools/crossing-arsenal.mjs 32 all` over seeds 0–31. The script
tries 12 branches and three buying plans against each population on
each map. Opening with Surge, Warhead or Cluster and then adding basic
Gunners with the relics placed around the opener won 96 of 96 for
each branch. Repeating Warhead with relics won 16 of 96. These scripts
choose sites for the map but never adapt purchases to the population.
They establish that reliable plans exist in this sample. Whether a
person sees a reason to pivot remains open. Keep systematic balancing
for its own session.

Next visual comparison, subject to that review, is heavier vehicle-like
enemies on the same crowded bend against fixed Arc hardware. Check
overlap, shields and frame pacing before expanding the set. Use the
[enemy guide](design/enemy-art.md). Lettering and inspection follow.
[ART.1](https://github.com/Argarot/ascii-defense/issues/442) stays open.
Track [speed](https://github.com/Argarot/ascii-defense/issues/441) separately.
