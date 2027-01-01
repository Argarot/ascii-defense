# ASCII Defence

[**Play current build**](https://argarot.github.io/ascii-defense/) · [Field Workshop and evidence](studies/field/README.md) · [Previous Workshop](https://argarot.github.io/ascii-defense/?workshop=1) · [The Crossing](https://argarot.github.io/ascii-defense/?classic=1)

Defend the blue Core on the east edge of a projected ASCII island. Read the roads, choose
weapons and find parts that change how they fight. A single bullet can
shatter into fragments, scatter gas and start a fire when a second tower
hits the cloud.

## Play the Field Workshop

[Start a new island](https://argarot.github.io/ascii-defense/) or compare
[Gas and fire](https://argarot.github.io/ascii-defense/#field/fire) with
[Gas and grenades](https://argarot.github.io/ascii-defense/#field/grenade)
on the same final wave. See the [trial rules](studies/field/README.md).

1. Tap a road to scout. A Machine gun catches fast motorcycles. A Grenade
   launcher hits groups of infantry. Against tanks try a Sniper or fit
   armour-piercing rounds to a gun.
2. Pick a weapon and open ground in either order. Check the range and
   **Confirm build**. Spend 20 Scrap on a foundation to use rough ground.
   Defend 15 Core HP through six waves. Start with 100 Scrap and earn
   40 on each of the first five clears.
3. **Launch wave**. Weapons aim automatically. After the wave choose
   a part, tap a tower and press **Fit**. Each design works on several
   weapons and is reusable for free. Each weapon holds three parts.
4. Try **Menu → Gas and fire** and **Gas and grenades**. Both open the
   [same final attack](studies/field/lab/ignition.md) in a new tab.
   Launch each one. Rewind, remove Gas shells from both gas rifles and
   see what changes.

Drag to pan. Pinch or scroll to zoom. **Fit** under the island resets
the camera. **Esc** cancels a preview. For keyboard placement use **1–6**
for weapons or **B** for a foundation, then **C** to choose coordinates.
**Menu → Share run → Copy link** saves your decisions in a link. A fight
in progress reopens just before launch.

Read the [matched placement comparison](studies/field/lab/placement.md)
and [repeated weapon challenge](studies/field/lab/adversary.md). The
roster and numbers are experimental.

## Previous Forge Workshop

Open [the earlier version](https://argarot.github.io/ascii-defense/?workshop=1)
for the [original findings and replays](docs/lab/workshop.md). This version
uses numbered building sites and tower-specific parts.

**Menu → Try a build** has twenty examples and four recorded runs. Open
[Double stitch](https://argarot.github.io/ascii-defense/#build/fold2) and
**Launch wave** to see two Foldgates move raiders between roads. Compare
the result with the parts removed. **Rewind wave** lets you change a
fitting and retry. Use **Menu → Load demo island** for the selected field.

**Menu → Forge rules** lets you try Direct fit, Assembly, Salvage,
Evolution, Shared plans or Switchboard. Changing rules starts a fresh
attempt. This is a playtest of ten weapons, forty parts, sixteen enemy
behaviours and six ground effects.

[Product requirements](docs/PRD.md) · [Roadmap and decisions](docs/ROADMAP.md) · [Compare all twenty builds](studies/workshop/evidence/pairs-v3.md)

### Try a turning point

- [Retort convoy](https://argarot.github.io/ascii-defense/#try/retort) and
  [Skipper convoy](https://argarot.github.io/ascii-defense/#try/skipper)
  each pause at an offer before wave three. Spend your 80 Scrap on an
  existing family or an unfamiliar pair. Reopen the link to try another line.
- [Switchboard](https://argarot.github.io/ascii-defense/#try/switchboard)
  opens on the final wave of a recorded run. Watch Extra knot on the Yoke
  fire a signal to Peel die on a separate Kiln. Each wire needs both
  parts fitted on different towers.
- [Lanterns](https://argarot.github.io/ascii-defense/#try/lanterns)
  tests the downside of wiring a crowded defence. Launch once, rewind,
  then take **Long throw** off the Escapement at **site 03** and retry
  the wave. Compare the result with the same parts and wires switched off.

## Other playable builds

[The Crossing](https://argarot.github.io/ascii-defense/?classic=1) keeps the
earlier eight-wave battle, six weapons and paid upgrades. Seeded links
such as [island 1](https://argarot.github.io/ascii-defense/?seed=1) still
open that battle. See the [controls](docs/design/build-one.md).

[Four earlier roster trials](https://argarot.github.io/ascii-defense/rosters/)
explore growing a defence from fallen enemies, routing charge, throwing
raiders and folding roads. See the [experiment report](docs/lab/rosters.md)
and [guide](studies/rosters/README.md). The
[art comparisons](https://argarot.github.io/ascii-defense/visual-review/)
use the live glyph renderer. Tile Smith and the previous game remain on
[`pre-redesign`](https://github.com/Argarot/ascii-defense/tree/pre-redesign).

## Working on the game

Run `npm run session` for the checkout, next task and GitHub status.
Start with the [project guide](AGENTS.md) and the
[latest handoff](docs/HANDOFF.md). The [delivery workflow](docs/design/workflow.md)
follows one idea from discussion to a verified release or retirement.
[CONTRIBUTING.md](CONTRIBUTING.md) describes the engineering and design rules.

For an unattended investigation, ask for an overnight pass or use
[`$overnight`](.agents/skills/overnight/SKILL.md). The
[design roster](docs/PRD.md#design-roster) governs new research.
The [first discovery report](docs/lab/overnight.md) and its reproduction
commands use the historical roster at `81865dc`. The experiments stay outside
the game.

## Running it

Use the Node version in `.nvmrc` and npm 10. Run these commands from the repository root.

```bash
npm run setup
npm run dev
```

For tests, install browsers with `npm run setup:browser` and check readiness
with `npm run doctor`. Run `npm run build` then `npm run preview` to try the
same `/ascii-defense/` path as GitHub Pages. See [local and Cloud setup](docs/development/setup.md),
[verification](docs/development/testing.md) and [repository settings](docs/development/github.md).

Run `npm run test:field` to check combat, maps, offers and replay. After a
build, `npm run test:field:browser` checks the controls locally in Chromium
and WebKit. Use `npm run test:workshop` and `npm run test:workshop:browser`
for the previous Workshop.

Run `npm run candidate` to build and verify a local playtest on island 1.
For phones, tablets and Windows or Mac laptops on the same trusted Wi-Fi,
follow [preview a candidate](docs/workflow/playtest.md#preview-a-candidate).
Stop the preview with Ctrl+C.
See the [checks](docs/design/build-one.md#checks) for browser playthroughs
and comparisons across generated islands. Run `npm run test:design` to
check the [system removal suite](docs/lab/removal.md). Choose an explicit panel and
check the allowed roster before starting a design comparison.

Licensed Apache-2.0. Typeface [Spleen](https://github.com/fcambus/spleen)
(BSD-2-Clause).
