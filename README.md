# ASCII Defence

[**Play on GitHub Pages**](https://argarot.github.io/ascii-defense/) · [Try island 1](https://argarot.github.io/ascii-defense/?seed=1) · [Controls and playtest guide](docs/design/build-one.md)

A browser tower defense game on a procedurally generated island. Defend
the Core on the east edge against five waves from two entrances.

[Product requirements](docs/PRD.md) · [Roadmap to release](docs/ROADMAP.md) · [Try cell-built island C000001](https://argarot.github.io/ascii-defense/?map=cells&seed=1)

The cell trial changes island generation within the same game. **Shuffle**
keeps the selected generator and **Retry** repeats that island. See the
[comparison and measurements](docs/lab/cell-islands.md).

## First battle

1. Follow the roads from the orange flags to the blue Core. Place Gunners
   on green cells. A foundation opens a rough brown cell for construction.
2. Place a relic beside one or more Gunners to increase their damage,
   range or firing speed. You can move it for free during combat.
3. Launch the first wave. Click a Gunner's base to specialise it for
   crowded groups or shielded enemies. Later waves start automatically.

Drag to pan, scroll or pinch to zoom, and press **F** to fit the island.
**Space** launches or pauses. Pick **Retry same island** to try another
strategy. Reloading ends the run. This playtest has no saved progression.

Open **Menu → Forge** to test combinations of the three relics on a
Gunner. Link or unlink them to see how damage, fire rate and range change.
The preview costs nothing and leaves the island untouched. **Menu → Field
manual** shows the controls. See the [playable release plan](docs/ROADMAP.md#playable-release-plan)
for upcoming work.

The previous game, Tile Smith and their documentation are preserved on
[`pre-redesign`](https://github.com/Argarot/ascii-defense/tree/pre-redesign).

## Working on the game

Start with the [project guide](AGENTS.md) and the
[latest handoff](docs/HANDOFF.md). [CONTRIBUTING.md](CONTRIBUTING.md)
describes the engineering and design rules.

## Running it

Use Node 22 or later.

```bash
npm ci
npm run dev
npm run build
npm run preview
```

The production preview uses the same `/ascii-defense/` path as GitHub Pages.
See the [checks](docs/design/build-one.md#checks) for browser playthroughs
and comparisons across generated islands.

Licensed Apache-2.0. Font: [spleen](https://github.com/fcambus/spleen)
(BSD-2-Clause).
