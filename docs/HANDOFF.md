# ASCII Defence handoff

## Phase V · Build 1 interface and early Forge · 2026-12-26

Start with the [playable release plan](ROADMAP.md#playable-release-plan)
and D97–D99. Deliver a visible improvement to the existing game each
development session. Keep it playable from the [normal Pages entry](https://argarot.github.io/ascii-defense/).
The old game remains on `pre-redesign` at `b84bdb6`.

[Interface work](https://github.com/Argarot/ascii-defense/issues/444)
on `feat/crossing-glyph-interface` builds on `3da4a1c`. Verify the merged
tree and loaded Pages bundle when resuming. The game uses glyph artwork
and responsive monospaced controls. **Menu → Forge** tests the three
existing relics on a sample Gunner. **Menu → Field manual** covers controls.
No crafting economy, persistence or combat changes. The [first playtest](design/build-one.md#first-playtest)
still applies. The exact lettering and zoom detail remain open.

Local QA covered a win with 4 HP on island 1, a loss, retry, new island,
pause, camera stability and Forge links. The production game and comparison
passed touch checks in five emulated tablet layouts. Device feedback on this
interface remains open.

## Next playable change

[Second weapon](https://github.com/Argarot/ascii-defense/issues/445) in
[Build 2](design/crossing-plan.md#build-2--make-a-purchase-matter).
Frost is the recommended contrast. Compare a control purchase to equivalent
Gunner spending. Include the controls, visible effect, and an explanation of
relic interactions. Review [visuals](https://github.com/Argarot/ascii-defense/issues/442)
as soon as both weapons fire together. Test [three speeds](https://github.com/Argarot/ascii-defense/issues/441)
with contrasting threats later in Build 2. The current game still has two.

The broader combat scope is agreed. The precise roster, permanent Forge
rules, launch scope and Phase VI remain open. Check the [working agreement](../AGENTS.md)
before starting a new increment.
