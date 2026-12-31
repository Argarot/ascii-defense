# Four roster trials

[Play the trials](https://argarot.github.io/ascii-defense/rosters/) ·
[Findings and run codes](../../docs/lab/rosters.md) ·
[CSV](evidence/results.csv) · [Experiment plan](BRIEF.md)

Pick an opening, inspect the field and launch. Survive a wave to spend
one draft on a part or another ordinary reinforcement. You have 10 HP,
six waves and five drafts. The field guide in each game explains the
terrain, enemy glyphs and effects. Tapping a choice previews its layout.
Only Launch commits. Pause, scrub or finish a wave immediately.

Use **Retry** for the same field and offers, **Change draws** for the
same field with new offers, and **New island** for both. **Rewind pick**
returns to the previous decision at no cost in these trials. The experiment
measures uninterrupted attempts. The normal game has separate rules.

**Run codes.** Paste a code in the catalogue or append it to the URL
after a hash. The fields are roster, map seed, draw seed and option numbers
starting at one. Each recorded choice is preselected with a diamond.
Confirm it or branch by selecting a different option. A reload reopens
the plan at wave one. **Copy run** gives the completed picks. To take
the entire set offline choose **Save offline** in the footer.

## Reproduce

After [setup](../../docs/development/setup.md) at the repository root run

```sh
npm run build:rosters
npm run test:rosters
npm run lab:rosters
```

The build writes a portable `out/rosters/play.html`. The test command runs
local regressions and exercises the file in Chromium and WebKit. The lab
command trains the [blind attacker](attack.md) on pilot inputs, freezes it,
then runs the paired comparisons and [complete tree audit](tree.md) once.
It generates the CSV, summaries, replay index, frozen plans and per-wave
traces in `out/rosters`. Published evidence is in [evidence](evidence/).
Compare it before replacing a published panel. Keep bulk traces local.
On Cloud prefix each command with `sh tools/cloud.sh`.

The normal site build includes the small playable bundle at `rosters/`
using the recorded examples. No training or roster study runs on GitHub
Actions. There are no runtime downloads, accounts or saved profiles.

## Compare a revision

Three trials have a second edition. Select **Try revised rules** or
**Original rules** to start the other edition on the same map with
the same offers and picks ready to confirm. The Orchard adds weather,
the Loom adds armoured catches and the Mill teaches its opening on a
shorter shipment. Tidewire keeps one edition. [The second study](evidence/rematch.json)
uses 24 different fields and 12 draws. Run `npm run lab:rematch` to
reproduce the paired result. Both lab commands use local compute only.

See the [Orchard](garden.md), [Tidewire](circuit.md), [Loom](foundry.md)
and [Mill](wildcard.md) notes for pilot rules and counterexamples.
