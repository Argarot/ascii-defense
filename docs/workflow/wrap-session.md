# End the working day

For a short checkpoint, record the verified revision, open work, scope
and next action in the handoff. Preserve the branch. Skip the retrospective.
At day end complete the following steps.

- Follow [release and recovery](release.md). Record local, pushed, merged
  and deployed work separately. Flag incomplete scope and missing checks.
- Reconcile issues with delivered behaviour and explicit decisions. Leave
  unanswered calls open. Track deferred commitments, owners and approved
  cuts still visible to players. Check [§6](../../CONTRIBUTING.md#6-how-a-session-runs)
  for repeated defects, review triggers and stable ledger identities.
- Update the owning documents only where facts changed. Rewrite current
  PRD rules in place, archive replaced text and record decision rationale
  in the roadmap. Preserve generated sections. Refresh issue state with
  `node tools/plan-state.mjs` after tracker changes and run `npm run check:docs`.
- Keep one named NEXT row and an actionable next-session plan. When a
  whole-game review is due, schedule [that review](design-review.md).
  Update [HANDOFF](../HANDOFF.md) with the branch or PR, verified scope,
  unresolved decisions, evidence, release boundary and one next action.
  Check the final tree and push meaningful checkpoints before a long pause.
- Give the [daily retrospective](../creative-leadership.md#end-of-day-retrospective)
  in chat. Cover leadership, collaboration, recurring problems, fixes and
  ownership. Keep personal assessments private. Convert recurring failures
  into a standard or automated check and verify it on the next comparable task.
  End a gameplay update with the next player decision and what could change it.
