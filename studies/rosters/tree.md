# Perfect foresight on one map and deal

`audit(game, map, deal)` in [tree.mjs](tree.mjs) implements assessment 4
of the [study](BRIEF.md). It uses only the offers and wave simulator.
No strategy rule is consulted. Run the synthetic checks with
`node --test studies/rosters/tree.test.mjs` from the repository root.

## Six-pick plans

The result identifies the requested `map` and `deal`. Each of two or three
starters has 1,024 plans, including all five opportunities to buy `plain`.
The audit fights each reachable wave once per distinct prefix. If the core
dies on wave 2, that prefix counts as 256 losing plans. The remaining four
purchases are hypothetical. The audit checks the set of offered IDs at
each reachable draft against the other offers for that wave.

| Field | Meaning |
| --- | --- |
| `lists` | Total six-pick plans |
| `wins` | Plans with less than ten cumulative damage through wave 6 |
| `clean` | Plans with zero cumulative damage |
| `starters` | One row per opening ID with its own lists, wins and clean counts |
| `viableStarters` | Starters with at least one winning continuation |
| `earliestTerminal` | First pick where one option rules out victory while a sibling still allows it |
| `earliestLoss` | First wave on which the core can die |

Pick 1 is the opening. An unwinnable deal has no avoidable terminal pick.
An unbeatable defence has neither a terminal pick nor a death. Absent
values are `null`.

## Where the choices narrow

Each `depths` row counts distinct prefixes of length `depth` (1–6).
`lists` includes every plan through that pick. `reached` counts options
that can actually be taken. `alive` counts those that survive the wave.
`viable` counts those that can still win under perfect foresight.

- `terminal` counts choices from viable positions that remove the last
  winning continuation. Later picks in a doomed run never count again.
- `forced` counts viable prefixes with just one winning next option. For
  example, `depths[2].forced / depths[2].viable` gives the share of viable
  three-pick openings that require one particular fourth pick. Omit the
  fraction when no openings qualify. There is no next pick at depth 6.

These counts weight each prefix equally. They do not estimate how often a
player will reach a position, choose a part or spot a winning plan.

## Replay examples

`win` and `loss` are `null` if no such outcome exists. When both exist the
two six-ID `path` arrays differ only at the earliest terminal pick. The
losing continuation is one example and may die later than `earliestLoss`.
`damage` records raw damage on each wave fought. The replay `code` ends at
victory or death, even when the six-pick plan includes unused purchases.
