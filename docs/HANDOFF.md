# ASCII Defence · Handoff

**Phase V · D105–115 · Entry 48** · [Play](https://argarot.github.io/ascii-defense/?seed=1)
· [PRD](PRD.md) · [Schedule](ROADMAP.md#the-next-session) · [Working agreement](../AGENTS.md)

The playable encounter is [PR #454](https://github.com/Argarot/ascii-defense/pull/454)
at `d9ca9a6`. One of each weapon beside relics still covered most
situations in the director's playtest. He stopped tracking types after
Tesla and Missile Rack. Treat that as a tactical problem for later.
Keep one release path on `main`. The archive remains on `pre-redesign`.

- Try [Convoy](https://argarot.github.io/ascii-defense/?seed=1),
  [Raid](https://argarot.github.io/ascii-defense/?seed=2) or
  [Swarm](https://argarot.github.io/ascii-defense/?seed=4).
  Wave one is shared. Inspect the roads before buying. The inspector
  never pauses the clock. Mortar and Laser now require a facing and can
  turn freely. See the [controls](design/build-one.md).
- The [matched-island trials](lab/arsenal.md#three-populations-on-the-same-eight-islands)
  show differences for Wide Burst and Deep Chill. Both Tesla branches
  and Cluster still passed every repeated linked trial. Keep balance
  provisional. Capacitor stays parked.
- Automated coverage includes all 24 schedules by road, enemy rules,
  aim, projectile commitment, touch, retries and the visual studies.
  [Road machines, #458](https://github.com/Argarot/ascii-defense/pull/458)
  established a visual direction. Its WebKit sample was below the 30 fps
  target. Physical tablet performance remains unverified.

## Next session

**ART.1 · Review [Gunworks](https://argarot.github.io/ascii-defense/visual-review/works/) on island 43.**
D115 covers the director's scale correction and the combined weapon
and fire study. Compare the silhouettes at Junction first. Check
the upgraded parts in [Lineup](https://argarot.github.io/ascii-defense/visual-review/works/?view=lineup&tower=mortar).
Use Next shot and Impact at quarter speed. Traverse compares the
tracking weapons with instant turns in a recording. Only discuss
a change to shot timing if the visual test justifies it.
Keep adoption separate. Follow with relics and links once the
weapons and mixed fire are readable.

D113–115 close terrain exploration for now. Gunworks uses low joined
piles with occasional pits and gentler coastal cliffs. The [earlier
comparison](https://argarot.github.io/ascii-defense/visual-review/highlands/?final)
keeps its original mix. See the [review notes](design/visual-direction.md#review-in-sections)
and [agenda](design/discussion-roadmap.md#visual-review-in-sections).
Check the models and replay with `node tools/gunworks-study.mjs`.
Run `node tools/gunworks-browser.mjs` after the production build.
The moving junction averaged about 26 fps in headless Chromium at
1180 × 820 with tablet emulation. The target is 30. Verify speed
and legibility on a physical iPad before adoption.

D112 approves blending Siege engines and Clockwork. Future sprite work
starts with the [enemy art guide](design/enemy-art.md) and its reference
sheet. Keep model choices, abilities, shield treatments and biome mixes
open. Hinge remains parked. The seven-enemy playable build is unchanged.
[ART.1](https://github.com/Argarot/ascii-defense/issues/442) stays open.
Keep [speed](https://github.com/Argarot/ascii-defense/issues/441) separate.
