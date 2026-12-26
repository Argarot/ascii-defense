# ASCII Defence · Handoff

**Phase V · Island review before the second weapon** · D100–D101.
Start with the [product requirements](PRD.md), [production plan](ROADMAP.md#playable-release-plan)
and [next session](ROADMAP.md#the-next-session). One game goes to release.
*The Crossing* is the first playable milestone. Keep delivering a player-visible
improvement each development session. Keep the previous game on `pre-redesign`.

## Verified work

- [#446](https://github.com/Argarot/ascii-defense/pull/446) brought glyph
  controls, a separate field manual and a Forge that previews the three real
  bonuses. The live game still offers two speeds. Preserve the
  [first playtest](design/build-one.md#first-playtest) as evidence.
- [#449](https://github.com/Argarot/ascii-defense/pull/449) at `98ae326`
  adds a temporary cell generator to the same battle.
  [C000001](https://argarot.github.io/ascii-defense/?map=cells&seed=1)
  uses it. [000001](https://argarot.github.io/ascii-defense/?seed=1)
  and the ordinary game use tiles. Shuffle stays with the current generator.
  Compare the control and trial within the same build. Verify the merged
  revision and loaded Pages bundle when resuming.
- Local checks include 625 tests, control and trial interaction, portrait
  and landscape picking, retry, reseeding and [500-seed comparisons](lab/cell-islands.md).
  The trial doubled visible ground on a landscape tablet, kept approximately
  75 ready sites in range and shortened both approaches. The scripted relic
  plan won 429/500 compared with 477/500 in the control. No difficulty
  target follows. Real-device judgement remains open.

## Next decision

[MAP.2](https://github.com/Argarot/ascii-defense/issues/450) needs Daniil's
judgement of useful space and pressure. Keep the normal generator unchanged
until sign-off. Separate the decision about coastlines from any adjustment
to the routes. If adoption is approved, converge on one generator and
remove the selector. If revision is needed, isolate road exposure before
retuning weapons. No additional game mode or product.

[Second weapon](https://github.com/Argarot/ascii-defense/issues/445)
follows that decision. Frost remains a recommendation. Keep
[art review](https://github.com/Argarot/ascii-defense/issues/442)
immediately after two effects coexist and test [pace](https://github.com/Argarot/ascii-defense/issues/441)
under pressure. The precise roster, permanent Forge, launch scope and
Phase VI remain open. Follow the [working agreement](../AGENTS.md).
