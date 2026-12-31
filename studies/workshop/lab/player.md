# Can a player recognise a good fit?

The [informed player](player.mjs) takes one turn at a time. It sees both
roads, the army identity from its seed, the current enemy kinds, the offer, known parts,
current towers, Core HP and Scrap. It never inspects a future draw, spawn
time or lane, plays out a hypothetical battle, or rewinds a loss.
The ordinary opening forecast shows Ink runners. This early player
knows more about the army than that first forecast reveals.

## Rules

- `starter(config)` picks a family by scoring the best opening site.
  `informed(state)` honours the supplied starter on an empty first wave.
  It returns up to 20 legal setup actions, leaving Launch to the caller.
  It can take over a run after any prior purchase or draft.
- Estimate each family’s best fitting across the subsets of known parts
  that fit in three sockets. Add a bonus to a completed pair. A risky part
  such as Advance can stay in inventory until the player finds Cash out.
- Rate each offer by how much it improves that fitting. Weight the gain
  by the number of compatible towers and a smaller allowance for a future
  purchase. Discount delayed Assembly projects, especially with low HP or
  little time left. Account for distance and the partner requirement on
  Dynamo parts. Decline when no gain appears.
- Spend available Scrap. Score a tower and site together using coverage
  of both lanes, terrain, nearby allies and the current formation. For
  instance, favour throws against Anvils and mixed neighbours in Shared
  plans. A second Tumbler gets less credit since another tower may already
  have thrown the leader. A strong discovery can outweigh the penalty.
- Fit each tower, replacing parts when a more useful combination appears.
  The player never sells. A change in strategy requires buying a new
  family with available funds. Compare forced sales separately. Taking a
  Cargo card can leave a pair in inventory if another purchase scores
  higher. Check which tower was bought and what was actually fitted
  before counting a change of plan.

The weights are expert guesses, fixed before confirmation. They can favour
some families and miss clever uses for others. A loss measures a weakness
of this policy on this encounter. It cannot prove the run unwinnable.
Differences from the repetitive rival include sites and purchases as well as
drafting. For the draft alone, keep the setup policy fixed and change only
which player chooses the card.

## Development diagnostic

Could simply buying more towers hide the value of the Forge? In Direct fit
version 1, allow the player to buy up to a fixed number of towers. Ignore
remaining money after that point. Compare accepting parts with always
declining on the same 12 pilot seeds, using the same opening and budget.
The cards can affect subsequent purchases and drafts. These are selected
pilot conditions, excluded from confirmation.

| Maximum purchases | Decline all, wins (clean) | Informed, wins (clean) | Wins gained | Wins lost |
| --- | ---: | ---: | ---: | ---: |
| 2 | 3 (0) | 11 (10) | 8 | 0 |
| 3 | 10 (3) | 12 (12) | 2 | 0 |
| 4 | 12 (12) | 12 (12) | 0 | 0 |

Four ordinary purchases already hid every difference in survival here.
Increasing pressure in later encounters lets us investigate the decisions
again while retaining the opportunity to buy and fit new towers.

**Failure on island 6, army 6, draw 6.** With a cap of two purchases,
the Skipper and Dynamo occupied Wellsprings at (3, 6) and (17, 7).
An earlier policy took Jump leads, Carbon brush and Relay. All three
triggered zero times. The towers were over 14 tiles apart. It then took
Bank pin and died on wave five. Discounting links with no partner led
to Bank pin and Rack teeth first. This line entered wave six on 1 HP
and died. The revised policy still gambled on Relay, since it expected a
later purchase. This is a limitation of imposing a purchase cap externally.

Run this development check from the project root.

```sh
sh tools/cloud.sh node --input-type=module <<'JS'
import { starter, informed } from './studies/workshop/lab/player.mjs';
import { start, act } from './studies/workshop/replay.mjs';

function play(seed, cap, decline) {
  const config = { seed, army: seed, draw: seed, mode: 'direct', version: 1 };
  let s = start({ ...config, starter: starter(config) });
  while (!s.complete) {
    if (decline && s.draft) s = act(s, ['choose', -1]);
    const turn = s.towers.length >= cap ? { ...s, scrap: 0 } : s;
    for (const action of [...informed(turn), ['wave']]) {
      const next = act(s, action);
      if (s === next) throw new Error('Invalid action');
      s = next;
    }
  }
  return s.hp;
}

for (const cap of [2, 3, 4]) {
  for (let seed = 1; seed <= 12; seed++) {
    console.log(cap, seed, play(seed, cap, true), play(seed, cap, false));
  }
}
JS
```
