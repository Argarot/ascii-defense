---
name: start-session
description: Open a fresh ASCII Defense session, load the project agreement, check pending decisions, verify the tree and brief Daniil. Use the continuation path for an approved plan already in context.
---

# Open the working day

The counterpart to `wrap-session`. Run it **before writing any code** in every
**new, empty conversation** — including the ones that open with a single word.

## When NOT to run this

**Never to continue work in a conversation that already has the context**
(Daniil, 2026-09-18: *"you shouldn't use it to continue work, only in a new
empty session with no prior context"*). The brief exists so he can see that
the right context *loaded*; in a conversation that just wrapped a session,
the context is on the screen, the wrap's next-session plan **is** the brief,
and his "go" is the answer to it. Running the skill there costs him a second
"go" for a plan he has just approved — which is what happened that day.

When continuing, do only the two things that fall due regardless of who is
reading, then build:

1. **Review unresolved decisions** (step 2). Keep dependent work on hold.
2. **`npm run gate` on a clean, synced `main`** (step 3) — skip it only if the
   wrap's own final gate ran minutes ago on the same commit.

Proceed with the agreed work once the checks pass. Flag changes that affect
the plan.

---

## 1. Load project context

Start with [AGENTS.md](../../../AGENTS.md) and the
[handoff](../../../docs/HANDOFF.md). Verify the branch, commits and any
outstanding PRs. Then read the following in order.

1. **[CONTRIBUTING.md](../../../CONTRIBUTING.md)** — the invariants, the traps,
   and **§6, how a session runs**. §6 is the one that changes behaviour; the
   rest is reference you will come back to.
2. **`POSTMORTEM.md`, its last two sections** if available. This private
   file is absent in a clean clone. Use tracked evidence when it is missing.
3. **[docs/ROADMAP.md](../../../docs/ROADMAP.md)** — "Where the project is
   today", "The next session", then the ledger's NEXT row.

4. **[docs/PRD.md](../../../docs/PRD.md), end to end** (CONTRIBUTING §6 rule
   9). It is the scope - what is being built - and until 2026-09-19 this skill
   told you not to read it. If it has grown too long to read whole, or it
   contradicts itself, **that is a finding for the top of the brief**, not a
   reason to skim.

Everything else is reference, opened when the work needs it: ARCHITECTURE for
how it is built, CATALOGUE (generated) for what is in it right now.

## 2. Review open decisions

Run `gh issue list --label call --state open` or use the GitHub connector.
For each relevant issue, check whether Daniil gave an explicit answer.
Apply [CONTRIBUTING §6 rule 3](../../../CONTRIBUTING.md). A recommendation
remains a proposal across sessions. Leave unanswered issues open, identify
the work they block and proceed with independent approved work.

## 3. Prove the tree before you touch it

```bash
git fetch && git status          # clean, on main, synced
npm run gate                     # typecheck, lint, vitest, build, doc-drift
node tools/plan-state.mjs        # re-render the item state from open issues
```

`npm run gate` is one command on purpose: "the exit code was not actually
checked" is a finding this project recorded nine separate times. **Do not
hand-chain the steps and do not read the verdict off printed output.**

If the gate is red *before* you have written anything, that is the state of
`main` and it is the session's first job — say so rather than building on it.

## 4. Decide what this session is

| what arrived | what to do |
|---|---|
| **"go"**, or nothing | Build **ROADMAP's "The next session"**. It is written so that this is enough |
| **a numbered list** of feedback | Invoke the **`triage-round`** skill *before* touching any of it |
| **a specific ask** | Do that. If it is more than a trivial edit, plan first and stop (CLAUDE.md) |
| **nothing is planned** | The previous wrap failed its own rule. Propose a session, sized to a day, and wait |
| **the NEXT row is a design review**, or `doc-drift` says one is overdue | Invoke the **`design-review`** skill. It needs him in the conversation - a bare "go" does not start it |
| **a long autonomous session** ("build all night") | Count what is hanging first (CONTRIBUTING §6 rule 10). If the work would mostly rest on unanswered calls, open gates or guessed defaults, **say so before accepting** and propose the shorter session |

## 5. Brief him, and STOP

**This is a checkpoint, not a status line.** Print the brief below and wait.
Do not start building, do not open a branch, do not "begin while he reads".

Daniil, 2026-09-17: *"If I start a new chat in this space and just type 'go' I
have no clue what's about to happen, no bueno."* He is not asking to make the
decision again — the plan is already approved in the roadmap. He is asking to
**see that the right context loaded** before a day's work runs on it. One round
trip buys that, and "go" is still the whole of his reply.

**Give evidence, never a claim.** "I read the postmortem" is worthless; the
newest finding quoted back is proof. If a fact below is wrong, he spots it in
seconds — which is the entire point.

Keep it to roughly the shape and length below. It is scanned, not read.

```
## Session brief — <date>

**Loaded**
- CONTRIBUTING §6 — <n> rules, newest: <rule n, in five words>
- POSTMORTEM — last session was <date>; newest finding: <one line>
- ROADMAP — last shipped: <ledger row>; newest decision: <D-number, five words>
- PRD — read whole, <n> lines; the pillar or section today's work touches: <one line>
- golden hash <n> · live <url>
- design review: <n> of 6 done rows since <date> · hanging: <n> calls, <n> open "his eye" gates

**Tree** — main @ <sha>, clean/dirty, `npm run gate` <green|RED>
**Queue** — <n> calls (<n> blocks-ship) · <n> defects · <n> scope
**Pending decisions** — <which work depends on them, or "none">

**This session** — <name from the ledger's NEXT row>
1. <PR> — <its proof>
2. …

**Your part** — <"nothing", or the one thing>
**Risk wanting your verdict** — <one line, or "none">

Say "go", or amend.
```

**Anything that looks wrong goes at the top, not in its slot.** A red gate on a
clean tree, a plan that cites a deleted document, a call overdue by three
sessions, a golden hash that moved without a reason — these are the cases his
visibility exists for. Lead with them and say what you propose to do about
them; do not bury the finding under a tidy brief.

**Where the four facts actually live**, because getting one wrong in the brief
is worse than not printing it — a wrong fact reads as loaded context:

```bash
grep -c '^### [0-9]*\.' CONTRIBUTING.md            # how many §6 rules
grep '^## ' POSTMORTEM.md | tail -1               # the last session logged
grep -o '^| D[0-9]* |' docs/ROADMAP.md \
  | grep -o 'D[0-9]*' | sort -t D -k2 -n | tail -1   # newest decision
grep -n 'hashState()).toBe' packages/engine/src/sim/replay.test.ts
```

Two traps, both hit while writing this: the decision table is **prepended**, so
the newest D is the highest *number*, never the last *row*; and the golden hash
is the `toBe(...)` in `replay.test.ts`, not `GOLDEN_SEED`, which is a different
constant that looks like an answer.

If he amends, the amendment is the session's scope and the roadmap's plan is
superseded for the day — say so back in one line before building, because an
approved scope is a contract and a silently-widened one is not approved.

## 6. While building

- **A branch and a PR per item**, never a commit to `main`. Check
  `git branch --show-current` *before* committing.
- **Every PR is gated**: `gh pr checks N --watch` exits 0, no `pending` line,
  and the PR's head SHA equals the branch tip. "No fail line" is not "pass".
- **Two rounds on one subsystem, then a spec** (§6 rule 4) — at the second
  round, stop patching, say so, and write the rule the subsystem must satisfy.
- **A question measurement can answer is never a call** (§6 rule 7). Balance,
  tuning and dominance belong to the lab: state the target, derive the number,
  ship it with the evidence. Asking Daniil for a number when no target exists
  is the lazy move wearing diligence.
- **Append findings to `POSTMORTEM.md` as they happen**, each naming where it
  was installed or marked `(narrative)`. Not reconstructed at the end.

## 7. Close with the wrap

Run the **`wrap-session`** skill. It is the other half of this one, and the
session is not finished until it has run — a session whose findings were never
written is a session whose lessons will be learned again.
