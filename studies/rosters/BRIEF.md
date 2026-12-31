# Overnight roster experiment

Base bd24be2, local trials only. Test whether an ordinary opening works
before staggered discoveries start to matter, whether understanding a
combination improves a run against the same offers, and whether one blind
buy list overrides the island and draw. Losing, committing and runaway
combinations are allowed. Four competing rosters explore different verbs.
Keep ASCII geography, agency, defence, economic tension and earned absurdity.
New families only. Exclude all live and legacy towers, enemies, fixed
branches, relics and all parked content even for baselines and attacks.

## Shared contract

Each owner writes only studies/rosters/ID.mjs and optionally ID.test.mjs and
ID.md. No dependencies except ./random.mjs from lead. Headless JavaScript,
20 Hz, ES module. Use export default {id, title, pitch, guide, color, create,
draw, pick, roster}. id is assigned, color hex, title <=22 characters, pitch
one sentence, guide plain text (explain rules, symbols and costs). roster is
{towers:[strings], enemies:[strings], parts:[strings]} listing new names.
Only new content. Lead owns Git, startup, HTML, testing harness and release.

- create(seed,deal=seed) returns {offer, battle}. seed controls road/army,
  deal independent offers. Use import {rng} from './random.mjs'. Call
  const roll=rng(seed,'aName') once per stream, roll(n) gives integer
  0..n-1. No hidden mutation between calls. Offers, waves and costs must
  be identical across different purchases. Same inputs replay exactly.
- path is an array of chosen string ids, length 0..6. Wave 1 chooses
  between 2 or 3 generic starter layouts. Then 5 earned drafts before
  waves 2..6, each offers 3 distinct randomly sampled nontrivial options
  plus one legal id 'plain' (spend equally on generic reinforcement).
  No free gift. Important trade-off whether to take plain or gamble on
  synergies. Single opportunity each round, no additional currency needed.
  Make different strategies take shape over multiple choices. At least
  8 parts, several distinct interactions, 3+ new enemies, 2+ tower types.
- offer(path) before each wave returns {forecast, choices}, where forecast
  is player-facing text (next army + useful terrain cue, <=150 chars),
  choices array of {id,name,desc} (descriptive active effects, name <=24
  chars, desc <=110 chars). Stable IDs and meanings so fixed-priority
  attacks can work. Keep offer sets independent of path for matched trials.
- battle(path,capture=false) resolves just the latest wave, recomputing
  from the chosen IDs, including start. Core has 10 HP for all six waves,
  carried by lead from sum of damage. Returns {damage,kills,spawned,ticks,
  stats, frames}, integers; damage is raw core damage this wave, no clamp.
  stats plain object of 2-5 named numeric trigger counts, no invented
  score. For capture=true only, frames array, one per tick including
  first, each can be any private format that draw understands. Replay ends
  after each wave. Aim 8–16 simulated seconds per wave. No need for frame
  data in batch tests. Same outcome with/without frames. No random forks
  based on policy. Keep batch speed high.
- draw(ctx, frame) draws the whole field on 640x400 canvas coordinates.
  Lead handles scaling. Aim polished ASCII game art, road and terrain depth,
  legible high contrast sprites, readable HUD labels, animated mechanics,
  visible impacts, palette on dark background. No menus in canvas.
- pick(path,offer) returns ONE currently legal id as your informed strategy
  using only what a player can see (NO seed or lookahead). Explain rule.
  Want strong AND fallible choices. No need to win every run.

## Verification

Use tuning seeds 1..32 with deal=seed and stop once a nontrivial pilot
distinguishes a plan from arbitrary choices, early viability and late plain
failure. Freeze on delivery. Lead runs untouched independent maps crossed
with fresh deals. Compare plain from EVERY start, first option, your
informed rule and a trained repetitive attack. Check interactions by
removing individual picks on one matched run. Show a loss, counterexample
and driver of any success. No grind, GitHub, publishing or live edits.

## Frozen assessment

Before measuring, set aside 16 maps (1001–1016) crossed with eight offer
streams (2001–2008). These are 128 matched starts per model, clustered on
the same maps and deals. The four simulations use different rules. Compare
policies within a game. Raw wins across games are no ranking of quality.
Count keeping all ten HP as a strict clean run, a proxy for power only.

1. Measure the early survival of every starter and the best eventual
   survival possible by only buying the standard reinforcement each wave.
2. Compare the designer's visible-information rule with taking the first
   offered part on that same starter, and with the adversary's frozen
   shopping list. Report gains AND losses. Flag a blind list winning at
   least half and at most five percentage points behind informed play or
   better. This is a reason to investigate, not an automatic balance cut.
3. Cross the same map with different deals and the same deal with different
   maps. For informed wins, substitute a plain purchase for each earned
   pick in turn. Count how often losing either of two different picks
   breaks the win. This establishes dependence in that line only. It
   cannot prove synergy or exclude other winning strategies.
4. Audit the entire choice tree for the first two maps crossed with the
   first two deals. Count winning full lists, opening options still capable
   of winning and how early bad choices can become terminal. Give perfect
   foresight its own table. No extrapolation to player preferences.
5. Stop after these contrasts. Do not tune on the held-out outcomes.
   Correct implementation bugs with a logged retest if needed.

## Second, separate challenge

After reading the first panel, keep those rules and results playable. Try
one revision each for the automatic Orchard shopping list, the Loom's
plain wins and a lethal Mill opening. Tidewire remains unchanged. No
optimisation on the measured maps. Each designer can use the original
pilots to build their challenger.

Before evaluating, train a new blind order on each revised pilot, then
freeze it. Run both editions on 24 fresh maps 3001–3024 crossed with
12 fresh draws 4001–4012. Preserve the road and offers on each pair.
Score informed, old blind list, newly trained blind list and every
plain opening. Compare the same informed purchases in both directions
to separate the effects of changed tactics and rules when possible.
Stop at one revision. Report regressions. Compare opening survival,
unmodified wins, informed build success and resistance to fixed buying.
Keep a variant experimental if it simply kills more builds indiscriminately.
