# Should the next tower follow the manifest or the latest offer?

[Engineer](engineer.mjs) starts with one Escapement, saving the second
purchase until the first offer, like the [one-time reader](manifest.mjs).
Each decision then compares the current defence with the best new tower
and site the card would enable. The [earlier player](player.md) is kept
unchanged for comparison.

## What the player sees

Use current road geometry, sites, visible enemy kinds, towers, HP,
Scrap, known parts, the current hand and the public supply signal. The
player cannot inspect withheld parts, future enemies or future offers.
It does not simulate a wave or rewind a decision.

- **Version 4.** The first draft identifies the four well-stocked families.
  Their purchase bonus falls from nine points to six to three during the
  first three drafts. Later decisions use the actual parts in hand.
- **Version 5.** The first draft shows two pairs. One family per pair has
  three parts, so credit each candidate with half the bonus. The other two
  stocked families lie among the six unnamed families, giving those six
  one third each. The second draft confirms two names. Credit those in
  full and spread the remaining two shares across the other eight names.
  The third draft confirms all four. This simple player uses only the
  current signal and forgets which families previously appeared as decoys.

## How to play the rule

1. Score range over both roads. Reward a Wellspring when it covers both
   lanes, copper near another tower and a Scarp against Anvils. Aim to
   catch Lanterns before they can charge. Avoid giving a second Tumbler
   credit for throwing an enemy already thrown.
2. Score the current towers plus the strongest affordable addition, first
   without a new part, then for each offer. Apply a bonus for completing a
   combination. Dock a Dynamo without a nearby donor, a Retort against
   Gaskets and a Last Wager too far from the Core to cash out.
3. Take the largest positive gain. Discount a delayed blueprint more when
   the Core has five HP or less. Recheck the best purchase using parts
   available immediately. Buy and fit, keeping Advance off the tower
   unless Cash out is known. Launch.

The scores are hand-written preferences, not a prediction of damage.
The player can favour the wrong pair, waits for income instead of selling
and may miss interactions between sites. A delayed project can change the
best site after the tower is already built. Comparing strategies combines
site choice, cards and purchases. To isolate a single decision, branch
from the identical pre-draft state.

## Development example

On Direct fit version 4, use draw 8 and set the army seed equal to the
island seed. Both examples enter wave six with five Escapements, 50 Scrap
and Cargo offering **Saw return**. Each branch spends the same 50 Scrap
on the same empty site. Staying uses the three existing Escapement parts.
The four Skipper columns vary only which of the two new parts are fitted.
These are selected examples from the development set.

| Island | Starting HP | Escapement | Bare Skipper | Backspin | Split rivet | Both |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 5, Drift Bank, Briarwood at (4, 4) | 15 | 6 | 0 | 0 | 0 | 11 |
| 2, Gull Haven, Copper seam at (18, 3) | 13 | 13 | 12 | 10 | 12 | 13 |

On Drift Bank, 22 returning throws and 30 bursts left five extra HP
over staying. **Each part alone lost the battle.** On Gull Haven the
same combination only tied staying. The islands also have different
armies and opening sites. This comparison cannot isolate terrain alone.

Run from the repository root. The link opens the decision before buying.

```sh
sh tools/cloud.sh node --input-type=module <<'JS'
import { engineer, engineerStarter } from './studies/workshop/lab/engineer.mjs';
import { start, act, encode } from './studies/workshop/replay.mjs';

for (const seed of [5, 2]) {
  const config = { seed, army: seed, draw: 8, mode: 'direct', version: 4 };
  let s = start({ ...config, starter: engineerStarter(config) });
  const apply = (state, action) => {
    const next = act(state, action);
    if (next === state) throw new Error('Invalid action');
    return next;
  };
  while (s.wave < 6) s = [...engineer(s), ['wave']].reduce(apply, s);
  console.log('https://argarot.github.io/ascii-defense/' + encode(s));
  const stay = apply(s, ['choose', -1]);
  console.log(seed, s.hp, 'stay', [...engineer(stay), ['wave']].reduce(apply, stay).hp);
  const plan = engineer(s);
  for (const mask of [0, 1, 2, 3]) {
    const actions = plan.filter(([op, , id]) =>
      op !== 'fit' || mask & (id === 'wheel-return' ? 1 : 2));
    console.log(seed, mask, [...actions, ['wave']].reduce(apply, s).hp);
  }
}
JS
```
