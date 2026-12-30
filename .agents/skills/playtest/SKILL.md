---
name: playtest
description: Verify a playable change across device classes or observe an unaided first session in ASCII Defence.
---

Identify the revision or public URL, seed, expected interaction and target devices.
Follow [playable QA](../../../docs/workflow/playtest.md). Run
`npm run test:devices` and `npm run test:devices:webkit` serially for
release coverage. For an unfamiliar player, use the
[observation protocol](../../../docs/STRANGER-TEST.md). Use disposable profiles.
Do not deploy or change player data.

Return the tested matrix, reproducible failures, untested cases and observed
player decisions. Separate emulation from hardware. Escalate disputed feel
to Daniil and release blockers to the integrator. Never infer adoption.
