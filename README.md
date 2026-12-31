# ASCII Defence

[**Play on GitHub Pages**](https://argarot.github.io/ascii-defense/) · [Try island 1](https://argarot.github.io/ascii-defense/?seed=1) · [Controls and playtest guide](docs/design/build-one.md)

A browser tower defense game on a procedurally generated island. Defend
the Core on the east edge against eight waves from two entrances.

[Product requirements](docs/PRD.md) · [Roadmap to release](docs/ROADMAP.md) · [Weapons and costs](docs/PRD.md#towers-specialisation-and-experience)

Every island is generated cell by cell. **Shuffle** draws a new coastline.
**Retry** keeps the same roads and enemy formations. Try
[Convoy](https://argarot.github.io/ascii-defense/?seed=1) for armoured columns,
[Swarm](https://argarot.github.io/ascii-defense/?seed=4) for Carriers or
[Raid](https://argarot.github.io/ascii-defense/?seed=2) for sprinting attackers.
The first wave is shared. Select either road to see the differences from wave two.

## Try the experimental rosters

[Play four six-wave prototypes](https://argarot.github.io/ascii-defense/rosters/).
Grow a defence from fallen enemies, route charges across two roads,
throw raiders back into the convoy or turn a folded road into a printing
press. Choose a starter, then earn a new draft after each surviving wave.
Try another draw on the same island or paste a run code from
[the experiment report](docs/lab/rosters.md). The
[playtest guide](studies/rosters/README.md) includes offline play and tests.

## First battle

1. Follow the A and B flags to the blue Core. Choose a green cell and
   a tower in either order. Check its preview, cell and cost, then tap
   **Confirm build** or press **Enter**. Pick another site to move the
   preview or press **Esc** to cancel. Rough ground needs a foundation.
   Aim a Mortar, Laser or Pressure Pump before buying. Rotate for free.
2. Choose how to spend the starting 180 Scrap. Three Gunners can cover
   different roads. A Cannon and a Gunner leave 15 Scrap for later.
3. Launch the first wave. Try Cannon against spaced attackers or aim a
   Pressure Pump into a busy bend. Tap a tower to inspect or sell it.
   Gunner, Mortar, Tesla and Laser each offer two specialisations.

Drag to pan, scroll or pinch to zoom, and press **F** to fit the island.
**Space** launches or pauses. Pick **Retry same island** to try another
strategy. Reloading ends the run. This playtest has no saved progression.

Open **Menu → Field manual** for controls. See the [playable release plan](docs/ROADMAP.md#playable-release-plan)
for upcoming work.

[Compare three visual directions](https://argarot.github.io/ascii-defense/visual-review/)
using the live glyph renderer. Those examples are separate from the battle.

The previous game, Tile Smith and their documentation are preserved on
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

Run `npm run candidate` to build and verify a local playtest on island 1.
For phones, tablets and Windows or Mac laptops on the same trusted Wi-Fi,
follow [preview a candidate](docs/workflow/playtest.md#preview-a-candidate).
Stop the preview with Ctrl+C.
See the [checks](docs/design/build-one.md#checks) for browser playthroughs
and comparisons across generated islands. Run `npm run test:design` to
check the [system removal suite](docs/lab/removal.md). Choose an explicit panel and
check the allowed roster before starting a design comparison.

Licensed Apache-2.0. Font: [spleen](https://github.com/fcambus/spleen)
(BSD-2-Clause).
