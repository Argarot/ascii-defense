# Troubleshooting

## Browser and environment checks

- Run `npm run doctor` from the root. In Cloud use
  `sh tools/cloud.sh npm run doctor`. Follow [setup](setup.md) to restore
  the pinned toolchain and browser versions. Warnings identify checks
  you may still need before delivery.
- If Chromium downloads are blocked, set `CHROMIUM_EXECUTABLE_PATH` to a
  trusted local executable for this shell. Report the version. Remove the
  override for the managed browser. Avoid linking system binaries into
  Playwright's cache. A missing WebKit run stays unverified.
- On Debian 13 Cloud, rerun `sh tools/cloud.sh setup` for missing libraries.
  The project checks both WebKit bundles with their actual library paths
  and loads GLES and x264 before selecting Playwright's managed executable.
  A bare `webkit.launch()` may still reject libraries outside the system
  cache. Use the project commands through `sh tools/cloud.sh`.
  For a hash mismatch, preserve the suspect cache and retry with a fresh
  [tools directory](setup.md#webkit-on-debian-13-cloud). If the WebKit
  revision changes, review the library set and hashes against Debian's
  signed package index before updating the revision guard.
- For a device failure, inspect the [QA artifacts](testing.md#device-coverage-and-artifacts)
  for the current run. Use `npx playwright show-trace out/qa/chromium-phone/trace.zip`
  with the actual engine and profile. Do not upload private traces.
- If GitHub access is unavailable, `npm run session -- --offline` still
  reports tracked evidence. Verify remote state when access returns.

## Assets, preview and motion

- **GitHub Pages caches `index.html` AND `public/` assets.** A green Actions
  check and a new bundle hash prove *nothing* about what a browser receives.
  Verify with a cache-busting query (`?cb=<sha>`), and confirm the loaded bundle
  filename before believing any result. This silently invalidated several
  rounds of visual review.
- **Bump `ASSET_V`** in the legacy app and tilesmith whenever a file under `public/assets/` changes;
  those URLs are stable and will otherwise be served stale.
- **Vite's `base` is baked at build time.** `--base /` does not rewrite built
  HTML.
- **Background tabs can throttle animation frames.** Record motion in a visible tab.
  Measure displayed frames on a wall clock while the simulation runs.
  Stepping simulation ticks without rendering can stack unrelated effects.
  Use the [device checks](testing.md#device-coverage-and-artifacts) for touch and desktop input.
- **A bitmap font must be drawn at native size or an integer multiple.**
  Fractional scaling turns it to mush. Never set CSS `max-width` on the canvas.


## Lab and regression checks

- **Legacy balance checks** (`npm run balance`).
  Its eighty seeds per band and `packages/harness/balance/targets.json`
  cover the pre-redesign game. Use the [system review](../design/system-review.md)
  for the current battle. The legacy bands record what the old game
  **is** — target met or not — so the gate is green on the day it is set and
  red the day the game moves: a curve nudged, a tower re-priced, a generator
  rule that shortens roads. **Red is a question, not a failure: if the move
  was meant, move the band in the same PR and say why in its `why`.** Two
  kinds of band: *win rates* for the ladder's rungs, which sit near 0% or 100%
  and only catch a rung breaking; and the **thermometer** — the six-tower
  reference that stops buying, useless as a player and exact as an
  instrument, whose mean death wave moved 21.85 → 20.95 when Grim's growth
  was nudged ×1.09 → ×1.10 while Grim's win rate stayed inside its band.
- **A generator that merges into the file it reads is tested by its
  second run** (tilegen accumulated 82 → 111 until its id filter matched
  every id it makes).
- **The lab's analytic model is a floor, not a forecast** - and its gate is
  retired (issue #223). The tolerance between `predict()` and the real run was
  widened four times (5, 7, 8, 10 waves) and read on ONE seed. Over sixty
  seeds the model says wave 7-9 for every map while real runs die anywhere
  from 5 to 27: a median error of eleven waves, a third of seeds inside the
  tolerance, and the gate's own seed passing at exactly ten. What holds on
  every seed is that the model never promises more than the run delivers;
  that is what `lab.test.ts` keeps. **Before widening any tolerance, measure
  the quantity across seeds** - a bound that is met on a third of them was
  never a bound. The headless runner is the instrument.
- **Fit with the harness, not with the content files** (`node tools/fit.mjs
  --patch=candidate.json`): named plans - every rung of every Threat at once -
  against a PATCH of the game (a combat rule, an enemy's armour or
  resistances, a tower's numbers tier by tier, every price by one rule, the
  purse, a curve), three to four minutes a read. The damage model of D37 was
  five rounds of it in an afternoon. Two things it taught: **change one kind
  of thing per round**, or the table cannot say which change did it; and
  **before believing a new dominant line, check the plans are played the same
  way** - "Railbores beat the mixed line" was the lab buying one depth first
  and the other chassis first. When the candidate ships, **run the harness
  with no patch and diff the rows**: the shipped game must reproduce the
  candidate to the digit, or something was typed wrong on the way in. **Both
  sides of that diff come from ONE bundle, and nothing the bundle reads - the
  engine, the lab, a content file - is edited while a read is in flight**
  (2026-09-18: a tier edited mid-run made three rows differ by a seed each).
  And a one-seed difference is never noise: the lab is deterministic. Chasing
  that one found the lab dealing the base world rares and epics it cannot have.
- **Every named player lives in ONE table: `harness/src/lab/plans.ts`.** The
  fit harness, the balance gate, the ladder and the seed corpus take their
  plans from it (`plans.test.ts` fails a tool that builds a placement by
  hand). **A plan's name is a claim - read its towers before quoting its
  number.** Issue #366 said "the Tesla line wins Grim 16%"; the line had no
  Frost in it, and a Tesla at half its price or three times its damage still
  won 1%. The fair rung for a tower is the SLOT: the base line with one
  tower's place given to it and nothing else changed (`bare*Slot`) - there
  the Tesla is the Mortar's equal. And a tool that builds its own `LabSpec`
  drifts from the app: the ladder dealt maps the app never deals until
  2026-09-18, because it spread `threatKnobs()` of a fresh stream into the
  spec instead of using `map: { threat }`.
- **When a bound says a lever cannot move the number, stop tuning and look at
  the question.** The bounding round below exists to say "this mechanism can
  meet the target"; on 2026-09-18 it said the opposite about five of the
  Missile Rack's own numbers, which made its gap a question about the
  tower's role (a call) and not a number (the dev's).
- **The lab's bundles live in `node_modules/.cache/lab/`, never in `dist/`.**
  `npm run build` empties `dist/`, and `tools/ladder.mjs` spawns one process
  a ROW from its bundle for the length of the read: on 2026-09-18 the wrap's
  gate deleted `dist/lab/build-sweep.mjs` under a 120-seed ladder, which died
  with "Cannot find module" and no table. All fifteen runners moved the same
  night. What is still true: **two reads of ONE tool share one bundle path**,
  so do not start a second `fit.mjs` while the first is building, and a gate
  beside an hour-long read still steals its cores and stretches its time.
- **Every lab run is built by `specFor(threat, plan, seed)`**
  (`harness/src/lab/spec.ts`, #394): the app's own map for the seed, the
  Threat's clock and curve, the engine's purse, the plan's towers. A tool
  that spells its own `LabSpec` is a tool that drifts from the app - it
  happened three times in three sessions - and `spec.test.ts` fails the
  four plan-playing tools if one does.
- **When a literal is found lying, grep for its siblings before closing the
  finding.** Session 40 took "100 Scrap" out of two headers; the ladder's and
  the seed corpus's went on saying it for another session.
- **Test the set, not the example you happened to think of.** The
  first-meeting banner was tested against the longest ENEMY answer and
  shipped a tower's sentence cut at "sources stack: +"; `notices.test.ts`
  now holds every line the game can produce, and failed on its first run on
  a line nobody had looked at. (And vitest does not typecheck: a test that
  passes `npx vitest` can still fail `npm run gate`.)
- **A rule that closes one door gets a rung for the door it opens, in the same
  change.** D37's damage model made armour blunt kinetic hits alone - "energy
  goes through plate" - and the harness that proved plain-Bolt spam dead had
  no Tesla, Laser or Frost-shard rung in it. The lab measured the exploit it
  already knew and shipped the mirror image unread; Daniil named it in one
  reading (D38). When a change makes X worse, ask what it makes *relatively
  better*, and add that plan to the table before believing the table.
- **Before tuning a mechanism, bound it: play it at a value far too large.**
  The synergy relics of #365 read 1% at sensible numbers; a bounding round at
  three times those read 99% - so the mechanism could meet its target - and
  showed in the same table that the flat bonus lifted the base world's mixed
  line on Grim from 32% to 71%. Tuning would have walked into that one step at
  a time. One round tells you whether the target is reachable at all, and what
  else moves when it is.
- **No row of the lab "holds nothing".** `runLab` takes option 0 of every relic
  offer - one every two waves, twelve slots - so a plan that "holds nothing"
  ends a Standard run holding up to ten commons the pool dealt it, and every
  band is a function of the POOL. Adding two relics moved
  `standard:spam` 4% -> 3% and `standard:mixedDeep` 90% -> 91% with no rule
  changed. A PR that adds or cuts a relic will nudge bands it never touched:
  expect it, re-read them, and say so in their `why`.
- **Look at every new line of text in the running game before it ships.** Both
  HUD lines D37 added were cut off mid-sentence at the panel's width ("Big
  hits and +", "small +") and every test was green. A sentence that does not
  fit is a lie by omission; `traitAnswers.test.ts` now wraps each answer the
  way the panel does.
- **A lab plan that can finish buying says what it buys next** (`LabSpec.tail`,
  issue #348), **and a sweep over an economy prints the purse.** For six
  sessions the reference build was six towers: bought out by wave 12, dead at
  wave 22 holding 4,266 Scrap, and every rung of the difficulty ladder was
  read off it. A plan without a tail is a player who stops on purpose - say so
  in the row's name. `build-sweep --debt` prints towers standing and Scrap in
  hand beside what the last wave paid; a run that ends holding several waves'
  income was not played by a player.
- **A statistical test needs a corpus that can carry its bound.** A rate near
  0.17 read on 40 seeds strays past 0.2 one time in three; the re-deal of
  D35 found one such test by changing the dice. State the true rate and the
  corpus size next to the bound.
- **A default that names content is run through the validator before the call
  is filed.** Call #381's default was a tile whose cells `validateTileCells`
  refuses, and whose valid forms are not specials at all: D56 was minted on it
  and corrected the same day.
- **A test is believed after it has been seen red.** Three of this project's
  tests were written on 2026-09-19 that passed with the rule they test
  switched OFF - a spawn-window test on a wave too small to need the rule, a
  "nothing slows it" test that looked before anything had shot at it. Break
  the rule on purpose, see the failure name the right thing, restore it.
- **The font decides the language**: spleen has `┌┐└┘─│├┤┬┴┼`, `◆`,
  braille — no double lines, no blocks.


## Local shells

- Preserve UTF-8 and LF. Windows PowerShell 5.1 can change encoding when
  piping file contents through shell commands. Use an editor or file API.
- Check the exit status of native commands. Some successful builds print
  warnings on stderr. Use scripts saved to disk for complex replacements.
- If files are locked, stop only the server you own, inspect the diff and
  retry. Avoid resetting a branch or restoring unrelated files.
