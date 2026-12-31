# Could a player ignore the forecast?

## Prediction, before the first battle

My candidate exploit is a chain of identical Dynamos at the convergence.
Two reloading neighbours can feed a charge and refund one another's reload
time. A fixed shopping order may make better use of that loop than a player
trying to interpret each army. Give every other new weapon a chance to
replace the Dynamo as the best shortcut. A viable favourite is fine.
Flag a possible shortcut when the frozen strategy wins at least half of all
unseen cases and trails informed play by at most five percentage points,
including any lead. Compare on all matched attempts, even early losses.
Check both directions of the paired disagreements, clean wins and a
replay where the list loses. An easy fight or a weak comparison player can
also trigger this warning.

## What the rival sees

Pick a single tower family, one placement rule and one ordered list of
parts before seeing the evaluation islands. Buy this family whenever
affordable. Apply the highest three owned parts in priority order to
every copy, replacing lower-ranked parts for free when necessary.
For each offer, take the first card containing the highest-ranked part
available. Accept construction delays. Decline if no listed part appears.
An empty list deliberately skips discovery. No peeking at the next wave,
rerolling, rewinding, or changing the plan after damage. Board geometry
and the parts on the cards are visible. The test excludes the old roster,
parked enemies, relics and paid branches.

## Search and stopping rule

Each training run uses the same integer for the island, army and draw.
Relearn separately for each version and Forge system. Keep pilot identifiers
1–12 out of the independent comparison.

1. On pilots 1–4 try every family with the two build pairs in catalogue
   order and in reversed pair order. For each list try four site rules.
   Count reachable road cells per lane, counting the merged road for both.
   Bend maximises total coverage. Fork adds twice the smaller lane's count.
   Gate adds twice the eastward coordinate and subtracts twice the vertical
   distance from the centre. Spring adds the smaller lane's count and a
   bonus of 12 on Wellsprings. Buy in descending order, lower site ID first
   for ties.
2. Take the leading two plans per weapon to all twelve pilots. Rank by wins,
   then full-health wins, total remaining HP and total waves cleared.
   Keep the earlier candidate on a complete tie.
3. If no perfect line exists, try all part permutations on the best placement
   per family for each of the top three distinct families. Stop at a perfect
   score or exhaustion. Reuse exact command prefixes within each pilot.
4. Freeze the returned family, site rule and part order before evaluation.
   Use this rule on fresh islands. Compare with the same plan with an empty
   priority list to isolate ordinary weapons on identical sites.

This is a bounded adversary. It can miss a better placement, a strategy that
intentionally rejects some parts, a two-family trick or selective fitting.
Changing an offer can change later offers, so the empty-list comparison
measures the complete effect of using the Forge.

Run from the project root, substituting the desired version and mode.

```sh
sh tools/cloud.sh node --input-type=module -e "import { train } from './studies/workshop/lab/rival.mjs'; console.log(train(1,'direct'))"
```

## Generation 1 counterexample

The first perfect score came from **Skippers**, contrary to my prediction.
The Direct fit pilot returned Bend placement and the order Bank pin, Rack
teeth, Backspin, Split rivet. This was the earliest perfect plan in a tie.
On all twelve pilots both the normal plan and the same plan declining
every offer finished with all 15 HP. Ordinary spending alone obscured
the value of components.

What if the player spends only the starting 100 Scrap? Impose a tower cap
and leave any later income unused. Reuse the frozen rule. Each row covers
the same twelve pilots. Stop increasing each cap after twelve clean wins.

| Parts | Tower cap | Wins | Full HP |
| --- | ---: | ---: | ---: |
| Priority list | 1 | 5 | 1 |
| Priority list | 2 | 12 | 12 |
| None | 1 | 1 | 0 |
| None | 2 | 3 | 1 |
| None | 3 | 10 | 4 |
| None | 4 | 12 | 9 |
| None | 5 | 12 | 12 |

At cap two, equipping both towers saved nine losses and cost zero victories.
On island, army and draw 1, place the pair at sites 6 and 7 (zero-based).
Take Rack teeth, Backspin, then Bank pin, fitting both towers each time.
The pair stayed untouched. The same bare pair had 9 HP after wave four
and fell on wave five. These are training cases selected after noticing
a ceiling. Use the independent comparison for claims about frequency.

Reproduce the cap test from the repository root.

```sh
sh tools/cloud.sh node --input-type=module - <<'EOF'
import { blind } from './studies/workshop/lab/rival.mjs';
import { start, act } from './studies/workshop/replay.mjs';
const starter = 'wheel';
const parts = ['wheel-bank', 'wheel-rack', 'wheel-return', 'wheel-burr'];
for (const priority of [parts, []]) {
  for (const cap of [1, 2, 3, 4, 5, 6]) {
    const policy = { starter, placement: 'bend', priority, cap };
    const hp = [];
    for (let seed = 1; seed <= 12; seed++) {
      let s = start({ seed, starter, version: 1 });
      while (!s.complete) {
        for (const a of [...blind(s, policy), ['wave']]) s = act(s, a);
      }
      hp.push(s.hp);
    }
    console.log(priority.length, cap, hp.filter(Boolean).length, hp.filter(x => x === 15).length);
    if (hp.every(x => x === 15)) break;
  }
}
EOF
```
