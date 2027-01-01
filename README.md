# ASCII Defence

[**Play current build**](https://argarot.github.io/ascii-defense/) · [Arsenal guide and replays](studies/arsenal/README.md) · [Six-wave Field](https://argarot.github.io/ascii-defense/?field=1) · [Previous Workshop](https://argarot.github.io/ascii-defense/?workshop=1) · [The Crossing](https://argarot.github.io/ascii-defense/?classic=1)

Defend the blue Core on the east edge of a projected ASCII island. Read the roads, choose
weapons and find parts that change how they fight. A single bullet can
shatter into fragments, scatter gas and start a fire when a second tower
hits the cloud.

## Play Arsenal

Defend 15 Core HP through 15 waves. A run starts with 100 Scrap, four
starter weapons and a selection of specialists and heavy weapons.
Each clear before the last earns 40 Scrap.

1. Tap a road or the army name. Scout this wave and the next. Machine
   guns catch motorcycles. Grenades hit groups. Look for gear on the
   carriers. An interceptor can knock down a grenade. A bullet carrying
   EMP can disable it before the grenade arrives.
2. Pick a weapon and open ground in either order. Check the range and
   **Confirm build**. Spend 20 Scrap on a foundation to use rough ground.
3. **Launch wave**. Weapons aim automatically. After the first wave,
   choose a part, tap a tower and press **Fit**. Reuse a design for free
   on any compatible weapon. Each holds three parts.
4. Try [repeated Rifles](https://argarot.github.io/ascii-defense/#arsenal/repeat)
   against [one refit](https://argarot.github.io/ascii-defense/#arsenal/refit).
   Launch both. On just one of 18 Rifles, Corrosive mix replaces
   Shattering rounds. Watch the tanks at the Core.

**Menu** lets you restart the same island, army and draws with a different
arsenal. Compare [Rotating](https://argarot.github.io/ascii-defense/?arsenal=rotating&field=1),
[Full](https://argarot.github.io/ascii-defense/?arsenal=full&field=1)
and [Discovery](https://argarot.github.io/ascii-defense/?arsenal=discovery&field=1).
See the [weapons, evidence and remaining questions](studies/arsenal/README.md).

Drag to pan. Pinch or scroll to zoom. **Fit** under the island resets
the camera. **Esc** cancels a preview. Use **1–9** and **0** for the
first ten weapons or **B** for a foundation, then **C** to choose a
coordinate. **Menu → Share run → Copy link** saves your decisions.
A fight in progress reopens before launch.

The [six-wave Field trial](studies/field/README.md) remains playable.
Compare [Gas and fire](https://argarot.github.io/ascii-defense/#field/fire)
and [Gas and grenades](https://argarot.github.io/ascii-defense/#field/grenade)
on the [same last wave](studies/field/lab/ignition.md).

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

Run `npm run test:arsenal` for combat, drops and replay checks. After a
build, `npm run test:arsenal:browser` plays through the production controls
in Chromium and WebKit. The [manual studies](studies/arsenal/README.md)
run separately from CI. Earlier suites use `npm run test:field` and
`npm run test:workshop` with matching `:browser` commands.

Run `npm run candidate` to build a local Crossing playtest on island 1. Remove `seed` to play Arsenal.
For phones, tablets and Windows or Mac laptops on the same trusted Wi-Fi,
follow [preview a candidate](docs/workflow/playtest.md#preview-a-candidate).
Stop the preview with Ctrl+C.
See the [checks](docs/design/build-one.md#checks) for browser playthroughs
and comparisons across generated islands. Run `npm run test:design` to
check the [system removal suite](docs/lab/removal.md). Choose an explicit panel and
check the allowed roster before starting a design comparison.

Licensed Apache-2.0. Typeface [Spleen](https://github.com/fcambus/spleen)
(BSD-2-Clause).
