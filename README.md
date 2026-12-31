# ASCII Defence

[**Play current build**](https://argarot.github.io/ascii-defense/) · [Workshop findings and replays](docs/lab/workshop.md) · [Play The Crossing](https://argarot.github.io/ascii-defense/?classic=1)

Two roads cross an ASCII island. Keep the raiders away from the Core on
the east edge. The **Forge Workshop** lets you try a weapon combination
immediately, then see what you can build from the parts you actually find.

## Try the Workshop

1. Press **Test build**. Watch the Foldgates move raiders across the
   island. A returning raider cuts through enemies between the gates.
   Check the result against the same towers with their parts removed.
2. Choose **Rewind wave** and change a fitting. Try **All 20 builds**
   to see another pair on the same island. **Load demo island** takes
   you to a field selected to show the interaction.
3. Select a numbered site to preview a tower and its range. **Confirm
   build** spends Scrap. Use the arrow keys on the island to cycle sites.
   **Escape** cancels. **Share** copies a link to your decisions so far.
   A fight in progress reopens just before its launch.

## Start a Discovery run

Choose **Discovery run** to start with 100 Scrap and a 15 HP Core.
Build two towers or bank the second purchase. Towers cost 50 Scrap,
sell for 35, and each of the first five surviving waves pays 40.
Choose a discovery or skip it. Select a compatible tower and fit up to
three parts. All later copies can use those designs until the run ends.

Use **Change** beside Forge rules to try Direct fit, Assembly, Salvage,
Evolution, Shared plans or Switchboard. Changing rules starts a fresh attempt.
The menu also lets you switch generations, retry the same setup or
generate a new island. The workshop is a playtest. Its ten new weapons,
forty components, sixteen enemy behaviours and six ground effects are
still under evaluation.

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

Run `npm run test:workshop` to check combat, offers and replay. After a
build, `npm run test:workshop:browser` checks the live controls locally
in Chromium and WebKit. See [the methods](docs/lab/workshop.md) for
reproducing the design comparisons outside CI.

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
