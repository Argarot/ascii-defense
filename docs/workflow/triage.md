# Triage a feedback round

Use [the delivery workflow](../design/workflow.md) to separate thinking
aloud from actionable requests. The lead can decline or park a suggestion
with a reason. Sort the whole round before fixing individual items.
Keep Daniil's numbering, splitting mixed items into 7a, 7b and so on.

| Bucket | Evidence and action |
| --- | --- |
| Defect | Cite the broken promise and reproduce it. Repair within approved scope. During a review, record the finding for development. |
| Call | A consequential choice needs Daniil. Give the recommendation, trade-off and evidence. Continue independent approved work. |
| Scope | New work. Check for an existing commission. Track deferred commitments with a date. |

A missing citation alone does not create a call. Investigate measurable
questions first. For example, “I lost my selection on rotation, and could
we get a new camera mode?” contains a reproducible interaction to check
and a separate proposal. Reproduce the first on the reported device class.
Explore what the new view would help the player decide before proposing work.

## Record and report

- Reuse issues inside a commission. File other actionable work in GitHub
  under [the tracker rules](../../CONTRIBUTING.md#6-how-a-session-runs).
  Use `[r<round>.<number>] <short original wording>` for numbered rounds.
  Include only public-safe details. Describe the relevant screenshot, screen
  location, observed state and reproduction so the next reader needs no chat.
- Check the tracker for recurring themes. On the third related report in
  a month add `design-signal` to each. Consider a shared specification
  before fixing several symptoms. Check the rule 4 and 8 triggers.
- Group related calls in ordinary chat. Keep unresolved calls open.
  Link a verified decision to its roadmap rationale. Silence, a deadline
  or a recommendation cannot settle it.
- Report defects in one line with original numbers and PR. Itemise calls
  using the same numbering and state which remain open. Give a scope count
  and query link. Keep GitHub as the only outstanding work queue.
