# Family inventions and battle pace

**Question.** Can players develop an attack during a fight and still have
time to use it? The director welcomes mass production within a run. To test
convergence, compare how different battles finish. These checks measure
only the opportunity to use a design and the effort of fitting copies.

## Observed in the eight-wave engine

On game revision `6279a37`, play islands 0–63 against Convoy, Raid and
Swarm without relics. Repeat each purchase list using the best available
ready sites, checking funds every two simulated seconds. Buy each branch
before moving on. Use Surge, Wide Burst, Focus, Cluster, Deep Chill and
Pierce respectively in the first list and retain those choices for the
shorter lists. Repeat all three lists without branches as a
sensitivity check. This gives 576 battles per pass, 1,152 in total.

| Repeating purchase list | Median ratio of family to individual Tesla firing opportunities |
| --- | ---: |
| Tesla, Mortar, Laser, Missile Rack, Frost, Gunner | 1.33× |
| Tesla, Gunner, Missile Rack | 1.90× |
| Tesla alone | 3.59× |

Use the 135 island and population pairs all three specialised lists cleared.
After 120 game seconds, count each attack once, regardless of targets.
Divide all Tesla attacks, including later purchases, by those of the busiest
Tesla already built at that time. Take the median ratio across battles.
The mixed list bought a median of ten towers across its 192 specialised
battles, including losses. In 49 of those battles the last tower never
fired. These counts say nothing about damage or wins with a new effect.

## Illustrative calculations

- **Attention.** Six towers in three families, two modifications per
  tower and four visits. Assume two seconds per visit, six for each of
  six fresh decisions, three for a repeated edit and one for a quick
  application. Manual repetition takes 62 seconds, quick application
  50 and automatic family application 44. No human timings were collected.
- **Availability.** Draw eight times independently from eight equally
  likely types. Commit the first two different compatible parts, saving
  duplicates. Seek a different pair for the second tower. With four types
  compatible, the chance is 46%. With six, it is 93%. Sharing the first
  part and requiring two different finishes instead gives 57% and 95%.
  These are conditional design examples. Compatibility and loot remain open.

## What to check in play

Compare two uses of the same parts, then vary what the battle offers.
Record what the player expects, the next placement, which enemy behaviour
they exploit, time away from combat and how the last wave is stopped.
A different-looking attack that leaves the same choices intact is weak
evidence of variety. See [D122–123](../ROADMAP.md#decisions).
