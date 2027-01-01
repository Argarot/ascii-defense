---
name: release
description: Deliver an approved ASCII Defence change through its agreed branch, PR, merge or public destination.
---

Apply [D142](../../../docs/ROADMAP.md#decisions) to requested playable
game changes. Unless Daniil sets a narrower scope, deliver through merge,
Pages and live verification without a second approval prompt.
Verify the exclusions, destination, tested SHA and rollback point.
Follow [release and recovery](../../../docs/workflow/release.md) with Git,
npm, GitHub checks and Pages where applicable. Publish only through the
authorised stage. Check the actual merged or deployed result.

Report the verified artifact, checks, skipped coverage and recovery path.
Stop publication on missing or failing checks, a head mismatch or missing
authority. Preserve work on access failure. Ask Daniil about a changed
promise or experimental adoption only when needed.
