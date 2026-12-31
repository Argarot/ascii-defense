# Which fittings earn both slots?

Use a controlled workshop encounter to isolate what the second part adds. All
parts are available here. To assess how often a run actually offers them, use
the discovery experiments separately.

## Reproduce

From the repository root, use the [project toolchain](../../../docs/development/setup.md)
and run the command with a supported rule version. Omit the number to use the
latest rules. In Cloud, prefix the command with `sh tools/cloud.sh`.

```sh
node studies/workshop/lab/pairs.mjs 1
```

The [script](pairs.mjs) writes `out/workshop/pairs-v1.json` and
`out/workshop/pairs-v1.md` for version 1. Import `runPairs(version)` for the
summary and `notes(panel)` for the linked report. The report opens the board
before launch. Remove parts from each matching tower and rerun to compare.

## Matched encounters

Cross island seeds 8001–8008 with army seeds 8101–8108. Each build faces
64 encounters. Open its real preset at 15 Core HP. Keep the same roads, spawn
order, sites, towers and unspent Scrap. Run four legal fits in this order
on every tower of the tested family.

1. Neither part
2. First part alone
3. Second part alone
4. Both parts

In generation one both towers share the tested family. From generation two
a plain Skipper partners the Dynamo and stays unchanged throughout its four
comparisons. This also changes the ally across generations, so use the four
fits within each version to isolate the components. Sandbox pressure can
differ from the longer discovery run.

## Read the results

- Wins and clean finishes count survival and untouched Core respectively.
  Gained and lost compare both parts with neither on the same field.
  The HP delta sums this difference across the panel.
- A pair-only win requires all three alternatives to lose. Ahead and behind
  compare the pair's remaining HP with the best of the three alternatives.
  Retain ties, including cases where all four failed or all four stayed clean.
- Active counts fields on which each part triggered with both equipped.
  Joint requires both to trigger on the same field. Compare trigger totals
  with each part fitted alone. Early deaths shorten the time to trigger.
- Pick a demonstration by preferring both effects visible in the engine log,
  then survival, then the largest HP advantage over the strongest alternative.
  The counterexample is the deepest deficit, when one exists. Ties keep the
  earliest island and army. Every example opens a replay the script validates.

These comparisons expose a missed interaction or a redundant choice. Even
a pair-only victory can follow from two independent benefits crossing a damage
threshold. Check the attack trace and the actual animation before crediting a
particular chain. Curated links illustrate possibilities. Use the full counts
to judge consistency across these fields.

## Did the revisions help?

Two questions came out of the first comparisons. Could a Retort trail
that flares again after a carrier dies hit the next group? Would a Yoke
that only passes old wounds from partner to target reward seeking wounded
partners? The first prototypes used maps 8201–8205 and armies 8301–8308
to screen alternatives. Reserve a different set for confirmation.

```sh
node studies/workshop/lab/pairs.mjs --confirm
```

This runs `confirmChanges()` on maps 8401–8406 crossed with armies
8501–8508 and writes `out/workshop/pairs-confirm.json`. For each of the
48 fields, compare generations two and three for Walking bomb and Blood
price. Higher, lower and equal count the change in Core HP with the full
pair. The two controls unaffected by either rule, bare towers and the
first part by itself, must match exactly between versions.

### Confirmation results across 48 new encounters

| Build | Both parts win, v2 → v3 | Untouched, v2 → v3 | V3 higher / lower / tied HP against v2 | V3 ahead / behind best simpler fit |
|---|---|---|---|---|
| Walking bomb | 47 → 48 | 15 → 28 | 26 / 2 / 20 | 27 / 3 |
| Blood price | 48 → 48 | 48 → 44 | 0 / 4 / 44 | 13 / 0 |

**Keep the Retort's second ignition.** In [Walking bomb on 8401/8505](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6ODQwMSwiYXJteSI6ODUwNSwiZHJhdyI6ODQwMSwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoicmV0b3J0MiIsInZlcnNpb24iOjN9LFtdXQ)
the four fits leave 0, 2, 0 and 13 HP. Try removing Rupture seal on both
towers in [the contrasting 8406/8508 encounter](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6ODQwNiwiYXJteSI6ODUwOCwiZHJhdyI6ODQwNiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoicmV0b3J0MiIsInZlcnNpb24iOjN9LFtdXQ).
Mordant alone leaves 15 HP there. The pair leaves 11.

**Keep the directional transfer on Yoke for playtesting.** Four previously
untouched runs now lose HP. In exchange, Bloodhound becomes a meaningful
choice. Old debts alone had 48 clean victories in generation two and has
33 in generation three. Adding Bloodhound now brings that total to 44.
In [Blood price on 8402/8501](https://argarot.github.io/ascii-defense/#forge1.W3sic2VlZCI6ODQwMiwiYXJteSI6ODUwMSwiZHJhdyI6ODQwMiwibW9kZSI6ImRpcmVjdCIsInN0YXJ0ZXIiOiJ3aGVlbCIsImJ1aWxkIjoieW9rZTIiLCJ2ZXJzaW9uIjozfSxbXV0)
watch how it picks a wounded partner. The four fits leave 1, 4, 4 and 15 HP.
