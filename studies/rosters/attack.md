# Can a shopping list beat the draft?

## Prediction set before seeing any roster results

I expect at least one prototype to reward repeating a favourite purchase
or pair often enough to ignore the island, the forecast and past buys.
The test is separate for each roster. Flag the roster for review if its
frozen list wins **at least 50%** of matched unseen runs and finishes
**no more than five percentage points behind** its informed player,
including any lead. Count wins out of all runs, including those lost
before the last wave. Compare unrounded rates. Falling short fails this
attack. A weak informed player or an easy roster could explain a flag,
so check plain play and the runs won only by each side before attributing
the result to the draft.

## Method

Use only the new starters and parts offered by that prototype, including
`plain`. No live or legacy content, fixed branches, relics or parked
options. Train separately on seeds 1 through 32 with deal equal to seed.
Take the common starter IDs and the union of draft IDs from these offers.
Offers are independent of purchases under the [study contract](BRIEF.md).

1. For each start, try plain, a favourite followed by plain for up to
   ten parts, and shuffled orders with plain last. Try an order based on
   how well the single favourites did, with plain ranked by its own run.
2. Use the remaining trials to move or swap choices in successful lists,
   searching each opening and giving the overall leaders extra chances.
   On two attempts out of three, first try moving another part to the
   top of the best list. Otherwise edit one of the three leaders at
   random using a fixed stream. Score each list on all 32 pilot runs by
   most wins, then most waves survived in total, then least total raw
   damage up to and including defeat. Keep the earlier list on a tie.
   Cache identical wave prefixes separately for each seed. Stop after
   at most 78 lists (2,496 matches) or 780 refinement attempts.
3. Save one winning starter and priority list per roster **before** the
   unseen runs. Reuse it unchanged across every map and deal. Always
   take the first available ID on the list, even when already purchased.
   The player checks only whether this is the opening and which IDs are
   legal. Unseen parts rank below plain. If the starter or every listed
   option is absent, take the lexicographically first legal ID and flag
   that offer for review. No tuning on test results.

This is a bounded search. A missed exploit could require a different
order or a player who tracks purchases. This screen alone cannot tell
whether choices are enjoyable or readable.
