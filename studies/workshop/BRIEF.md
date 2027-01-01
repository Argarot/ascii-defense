# Forge Workshop implementation guide

[D138 and results](../../docs/lab/workshop.md) · [Play](https://argarot.github.io/ascii-defense/?workshop=1) · [Design roster](../../docs/PRD.md#design-roster)

This is an earlier playtest. The [Arsenal trial](../arsenal/README.md) opens at the root. The [Field trial](../field/README.md) uses `?field=1`. Keep the encounter sandbox separate from
the six-wave Discovery run when comparing outcomes. The trial uses ten
new families, forty freely fitted parts, sixteen enemy behaviours and
six ground effects. It has no paid specialisations, starting relics or
archived weapons. Adding a weapon to another study never opts it into
this one. The eligibility test checks real formations and rejects stale
purchases.

## Entry and compatibility

[The app entry](../../packages/app/src/entry.mjs) loads this interface at
`?workshop=1` and for old replay links. A seed query or `?classic=1` opens The Crossing.
The ordinary link starts an empty six-wave run. Prepared encounters and
recorded examples are in **Menu → Try a build**. Use **Menu → Share run**
to copy a Workshop state. The fragment encodes only the initial
configuration and validated commands. It contains no credentials or player
profile. Invalid fragments fall back to the default setup.

- `#build/fold2` opens Double stitch. Every ID in [demos](demos.mjs) has
  a selected island and opposing army. Quick encounters start on wave
  five with all parts available, 300 spare Scrap and two built towers.
  Resetting to empty sites restores the full 400. A Dynamo starts with
  a Skipper partner from generation two.
- `#try/retort` and `#try/skipper` replay the purchases and first two
  earned waves to an open v4 draft. `#try/switchboard` and `#try/lanterns`
  replay to the final wave of two different recorded runs.
- `#forge1.…` decodes in [replay.mjs](replay.mjs). It rejects bad seeds,
  unknown versions, oversized histories and illegal actions. The edit
  ceiling reserves room to finish a run. Keep old versions deterministic
  when changing mechanics. Exercise old links and check live controls.

## Mechanics and tests

[Catalogue](catalog.mjs) collects the five modules in [weapons](weapons/).
Each family has a base attack and four parts. The two suggested pairs
per family are examples. Any zero to three compatible parts fit, producing
fifteen choices per family. A discovered part can be reused independently
on every compatible tower.

[Islands](islands.mjs), [formations](enemies.mjs) and
[Forge offers](forge.mjs) use distinct seeds. The [simulation](simulation.mjs)
steps at 20 Hz. Rendered attacks, instant resolution, rewinds, the report's
comparisons and the lab all share this code. Towers fire in site order.
Use the combat context to apply damage, move enemies and schedule follow-ups.
Mark a part on actual activation. A mark can trigger a [wire](relay.mjs)
to another tower. Receivers share a cooldown across copies and a pulse
cannot fire another wire directly.

[Controls](ui/main.mjs) validate every edit through the replay path.
[Selection](ui/select.mjs) resolves a pointer gesture to a preview.
Only confirmation spends Scrap. The [renderer](ui/crossing-view.mjs)
extends the original Crossing camera, terrain and projection. Reuse its
[HUD](../../packages/app/src/crossing/hud.ts) and gestures for mechanical
trials. Keep animation and controls out of the combat state. The
[report](ui/dialogs.mjs) compares actual HP with
the same positions and all parts removed. When links exist, it also
replays with every part fitted and only the wires removed.

Run `npm run test:workshop` for local mechanics and replay tests.
After `npm run build`, run `npm run test:workshop:browser` for mouse,
keyboard, touch and layout checks on Chromium and WebKit. See the
[study procedures](../../docs/lab/workshop.md#reproduce-locally) for
separate research commands. Keep [saved evidence](evidence/) alongside
its player rules, losses and counterexamples.
