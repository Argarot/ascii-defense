# What breaks if we simplify the battle?

This [system review](../design/system-review.md) uses the live eight-weapon
battle at `36a1bc6`. No tuning. The default game still grants the three
display relics. The experiments leave them unused except in a labelled
comparison. The Forge component model is separate.

## Run the comparison

```sh
npm run test:design
npm run lab:design -- run --train=8 --test=24 --start=821000 --out=node_modules/.cache/lab/live.json
npm run lab:design -- report node_modules/.cache/lab/live.json
npm run lab:design -- report node_modules/.cache/lab/live.json --drop=frost,pump,upgrades
```

Repeat with `--cap=420`, then with `--cap=420 --links`, writing to
separate files. A cap stops purchases. The player must earn every Scrap.
The links policy fits up to three starting relics around the opener,
which can change its site and displace later weapons. The lab never
changes a player's save or the rules on Pages.

- Each of 32 islands faces Convoy, Raid and Swarm. Choose one fixed order
  on the first eight islands. Score it on the remaining 24. Compare a buyer
  who knows the army and chooses from three separately trained orders.
  The best possible result **within this search** sees the outcomes
  before choosing. It is a ceiling, never a real buyer.
- Rank by training wins, flawless wins, surviving HP, lower spend on wins
  and finally plan order. Report gains and losses separately. Seventy-two
  validation fights share 24 islands. These are scripted comparisons,
  not estimates of player win rates.
- Cross all 20 purchases with all 20 repeats, including pure repeats.
  Also let each repeat buy one cheap Gunner after the first copy. For
  example, `cannon>tesla*` buys one Cannon and repeats Tesla. All 419
  orders check cash every two seconds, pay for a requested branch before
  the next tower and rank ready sites by road coverage. No sales,
  reaction to leaks, paid land or mid-wave rotation.
- For a cut, remove all plans requesting it, including unfunded intentions.
  Pick again on training data. The other plans make exactly the same
  decisions regardless of what else they could buy. Removing Gunner
  also removes the 19 extra orders. The search has no other inserted
  support. A change to enemy behaviour or weapon rules needs fresh runs.
- The branch table changes only the first order, then repeats each base
  family in turn. Count the funded choices, gains and losses against
  skipping the branch, and cases when every sibling and base lost.
  Site and purchase timing can change. For a true same-receipt test
  see [movement](control.md). For paid sites see [foundations](foundations.md).

The fast checks guard the comparison method and replay integrity. They
should continue to pass when a deliberate change breaks a winning strategy.
