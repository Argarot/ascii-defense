# Add a weapon family to ASCII Defence

Use these checks with the [delivery workflow](workflow.md). Once the
director approves implementation, the lead owns delivery within the
agreed destination. For an approved release verify the signed-out
playtest. Use the ordinary battle.

## Brief once

Write the family name, unique base action, good and bad position, visible cue,
interaction to exploit and one failure case. Include any reserved art, required
cost or upgrade restrictions. The lead chooses provisional numbers, animation,
palette, icons, touch placement, copy and test seeds. Escalate a new mechanic
outside the brief, a conflict with another family, or a consequential change
to a player's options. A missing icon, test or table entry belongs to the team.

Start from the current integration commit. Follow the [checkout and
ownership rules](../../AGENTS.md#collaborate-on-design). Agree the internal
ID, registry entry, shot and inspector data, facing, optional branches and
owner of each file before parallel work. One integrator reviews all diffs
and delivers the combined build to the agreed destination.

## Deliver a family

| Owner | Work in the current build | Evidence before integration |
| --- | --- | --- |
| Combat | Register the family in `packages/engine/src/crossing`. Set its stats, direction, description and branches in `TOWERS`. Use `towerStats` and `inFootprint` for preview and combat. Apply deterministic hits, credit and timing in Battle. | Demonstrate the base alone, boundaries and a miss. Test targeting, facing, interactions, same-tick events, purchase, branch rejection, sale and replay. |
| Art and motion | Follow [Arc](visual-direction.md#playable-baseline). Register a silhouette in `packages/view/src/crossing/arc/works` with all three detail levels, readable aim, idle, discharge, impact and any branch hardware. Connect `live-fire.js` to actual events. Check coverage and the ghost. | Compare still, idle and live fire at Fit, 2× and above 3.25× Fit. Check the busiest road, multiple copies, effects after rotation or sale, pause and retry. Verify motion on the clock. |
| Interface | In `packages/app/src/crossing` supply standard and compact stamps in `motifs.ts` and their 2× drawings in `denseMotifs.ts`, palette and unique shortcut. Check the build tray, placement, rotation, inspector, manual and Forge. Show the actual price, stats, behaviour, branch choices and refund. | Use touch in both phone and tablet orientations. Check mouse, trackpad, keyboard shortcuts, disabled controls, affordability and clipping on laptops. Existing weapons must stay reachable. |
| Integration and QA | Exercise every registry entry with the engine, models, menu art and Forge. Update the arsenal harness, device checks and living docs. | Re-run on matched islands, watch a failure and a success, and check the production bundle. For a live release, verify the shipped revision and exercise the signed-out Pages link. |

## Decisions the team owns

- Preserve an independent reason to buy the base. A tower with no approved
  branches has an empty list and no branch purchase controls. For each approved
  branch make the payoff visible in hardware or firing, explain the trade
  and test every allowed choice plus invalid and repeated choices.
- While the three starting links remain available, check all eight
  combinations for compatibility only. They are parked. Test the base
  without them. Try a move, sale and retry where applicable. For any new
  component system, identify the native launch, contacts and origin, how
  many times a payload applies and what happens after a miss. Reuse combat
  rules for previews. Cover valid and rejected fits and avoid copying
  another weapon's signature. The current Forge only previews relic links.
- A directed weapon has one footprint across aim, suggested turn, road
  count, range highlight, lab ranking and combat. A burst can hit several
  enemies but animates one discharge. A shot already fired keeps its
  original bearing. Record pose or payload at launch where necessary.
- Use `npm run test:towers` for the focused checks, then `npm run gate`.
  Exercise buying the new weapon, its unique action, inspection and sale
  with touch and desktop controls. A Mortar purchase alone cannot cover a
  new weapon. Run `npm run test:devices` then `npm run test:devices:webkit`
  against the built site. Follow the [playable QA guide](../workflow/playtest.md).
  The automated checks catch omissions. Inspect the actual
  artwork and feedback before release. Report physical-device limits.
  Follow [the working agreement](../../AGENTS.md) for review and publication.
