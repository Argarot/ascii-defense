# Can a player ignore every new system?

This diagnostic plays the live Crossing via `Battle` at 20 Hz. The orders
depend only on a fixed list, visible roads, vacant ready cells and cash.
No relics, branches, foundations, rotation, selling, army check or Forge.
Directional controls pick their facing once, on purchase. All checks
start on tick zero, then repeat every two game seconds unless stated.

## Development screen

- `node tools/crossing-brute.mjs starter 32` and
  `node tools/crossing-brute.mjs exploit 32` explored simple openers
  and three placement rules. A Tesla, Cannon, Frost loop on balanced
  sites won 96/96. On seeds 32–255 it lost five Convoys and one Swarm.
- `node tools/crossing-brute.mjs pairs 32` tried all 64 ordered loops,
  including single-family spam. For each tower choose the most road
  centres in range, counting the shared run twice and excluding the Core.
  Cannon then Frost led at 93/96. Tesla spam won 91/96.
- `node tools/crossing-brute.mjs triples 8 24` tries all 512 ordered
  three-buy loops on seeds 24–31. Balanced sites maximise the smaller
  road count across the two approaches, then the sum. Ties use board
  order. For directional controls, choose facing by total coverage first.
  Seven loops went 24/24. All seven included Cannon, six included Pump.
  That selection is specific to this small sample.
- `node tools/crossing-brute.mjs fours hard` concentrates on four purchases
  starting with Tesla or Cannon and drawing the rest from Tesla, Cannon,
  Frost and Gunner. Each loop tries balanced sites and the same rule with
  continuous path lengths. The 16 deliberately difficult maps come from
  development misses. No claims about typical odds use this set.
