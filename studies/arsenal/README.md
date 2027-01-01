# Arsenal · 15-wave playtest

[Play current build](https://argarot.github.io/ascii-defense/) · [Matched runs](lab/campaign.md) · [Results CSV](lab/campaign.csv) · [Design decisions](../../docs/PRD.md#design-roster)

## Try a decision in one wave

- **Change one part.** [Launch the defence on Gull Bank](https://argarot.github.io/ascii-defense/#arsenal/repeat).
  Then [launch with Corrosive mix](https://argarot.github.io/ascii-defense/#arsenal/refit).
  One of 18 Rifles now strips armour. Watch the tanks under fire from
  the other 17. Five tanks got through before the swap and two after it.
  The Core went from a loss to 9 HP. Leaving that slot empty still lost.
- **Change what you buy.** [Choose a part on Hare Point](https://argarot.github.io/ascii-defense/#arsenal/choice).
  The defence has Armour piercing and 70 Scrap before wave 10. Burst fire
  puts three volleys into a tight group. Two runs took that part and spent
  differently. Jump to wave 15 with [the mixed defence](https://argarot.github.io/ascii-defense/#arsenal/commit)
  or [four more Machine guns](https://argarot.github.io/ascii-defense/#arsenal/pivot).
  Both start the wave at 15 HP. Only the latter holds. It cost 25 more Scrap.
- **Change one position.** On [Wren Point](lab/ground.md), a Railgun
  reaches 52 road cells from either site. Fitting Ghost rounds on the
  straight costs 6 Core HP. Fitting them on the bend saves the last HP.
  Select the tower to see a possible shot in gold. The wider lines show
  what Ghost can reach. The weapon still aims automatically.

These are selected runs using normal purchases and drops. **Menu → Rewind
wave** restores the board before the last launch. **Menu → Share run**
saves a position, including its army, offers and fittings, in the URL.

## Which shop to try

Each link uses island, army and draw 1. Switch through **Menu** to restart
with those same three numbers. **Shuffle** starts a new random run.

| Arsenal | Weapons for sale |
| --- | --- |
| [Rotating](https://argarot.github.io/ascii-defense/?arsenal=rotating&field=1) · default | Four starters, four specialists and one heavy drawn for this run. |
| [Full](https://argarot.github.io/ascii-defense/?arsenal=full&field=1) | All 16 from the start. Use this for testing a favourite. |
| [Discovery](https://argarot.github.io/ascii-defense/?arsenal=discovery&field=1) | Four starters. Choose one of two specialist blueprints after waves 2, 4, 6 and 8. Pick a heavy after wave 10. Unlocking adds it to the shop. |

Start with 100 Scrap. Earn 40 after each of the first 14 clears.
Use open ground or buy a permanent foundation for 20 on rough ground.
Selling refunds 70% of the weapon price, rounded down. The game reserves
enough for a Rifle if a sale or foundation would leave an empty board.

| Role | What to look for |
| --- | --- |
| Starters | Rifle for cheap coverage, Machine gun for speed, Grenade launcher for groups, Flamethrower for sustained fire around bends. |
| Distance | Sniper hits the strongest enemy. Artillery trades accuracy for a wide blast. Both have trouble with fast groups. |
| Up close | Shotgun hits up to five targets and hits twice as hard within two tiles. Minelayer stocks the nearest road with up to three ground traps. |
| Control | Harpoon reels ground targets back. Foam cannon slows a whole cone. Heavy tracks and flying drones resist both. |
| Armour | Acid sprayer strips plating for other towers. Microwave heats metal twice as hard. Arc coil shocks up to four neighbours through armour. |
| Heavy | Railgun (190) shoots down a line. Carpet bomber (190) spreads three charges along the road. Drone hangar (170) splits five shots among up to five enemies. |

The [catalogue](catalog.mjs) has every price, range, reload and fitting.
The [army list](enemies.mjs) defines health, timing and equipment.

## Reading parts and enemy gear

Tap the forecast or a road. Check this wave and the next before a draft.
Each army has its own preselected equipment. Changing your towers never
changes the enemy orders. A dark badge is recharging. An exclamation mark
means electronic gear is disabled.

After waves 1, 3, 5, 7, 9, 11, 13 and 14, choose one of three parts or
skip. Select a tower to fit or remove parts for free. A design can go on
every compatible weapon. Each holds three. Parts can create new uses.
Explosive rounds give bullets a blast. Gas shells replace it with a cloud.
Add Shattering rounds and even the fragments carry gas. A Flamethrower
can ignite the whole group. Remove the Gas shells before removing their
source of explosions.

| What you see | Why you might change one fitting |
| --- | --- |
| Interceptor or Decoy | A grenade carrying EMP can be shot down. Put EMP on an unguided gun to disable the escort first. A burst can also exhaust its defence. |
| Gas masks or Heat shields | Ignite gas to hurt masked infantry. Plasma cuts through heat shields and ordinary armour. |
| Reactive armour | AP and blasts spend one plate per hit at half damage. APCs carry two plates and tanks six. A heavy ordinary bullet may do more damage. |
| Insulation or Heavy tracks | Insulation halves electric damage. Tracks resist drag, shockwaves and foam. Try other damage types or strip plating. |
| Smoke, Repair kit or Mine sweeper | Thermal sights see through smoke. Burst damage can beat repairs. Overwhelm sweepers with multiple mines or disable them with EMP. |

## Why these rules are in play

- [Matched campaigns](lab/campaign.md) tested all three shops, staying
  the course, pivoting, saving, skipping parts and a frozen repetitive
  plan. On 60 fresh cases per shop the forecast strategy produced 21
  different leading damage pairs with Rotating, 15 with Full and 20
  with Discovery. A committed mixed plan won 51 with Full and 48 with
  Rotating. The default is a playtest recommendation.
- [Adversarial shopping](lab/spam.md), [placement](lab/ground.md) and
  [component chains](lab/interactions.md) isolate exploits, rare hands
  and reversals. The Railgun can still clear a favourable island alone
  after wave five with the right earned parts.
- [Equipment](lab/counters.md), [saving and draft timing](lab/economy.md)
  and [support weapons](lab/support.md) test whether the other choices
  can beat a straightforward purchase at the same decision point.
- [Three other prototypes](lab/candidates.md) compare a Sonic cannon,
  cutting torch and returning blade with existing ways to achieve their
  effects. They remain in the lab.
- The [development record](../../docs/lab/arsenal-evolution.md) separates
  tuning, fresh evidence and limitations. No automated strategy measures
  what a person understands or enjoys.

## Reproduce locally

Use the pinned [setup](../../docs/development/setup.md). Run `npm run
test:arsenal`, then `npm run test:arsenal:browser -- --dev` or omit
`-- --dev` after a production build. For manual work start `npm run dev`.
Each linked study gives its own commands. Additional focused checks use
`node studies/arsenal/lab/parity.mjs` for animation and instant battle
agreement, `node studies/arsenal/lab/models.mjs` for mounted hardware
and `node studies/arsenal/lab/guidance.mjs` for Smart guidance and decoys.
Large comparisons stay outside GitHub Actions.

[Six-wave Field](https://argarot.github.io/ascii-defense/?field=1),
[Forge Workshop](https://argarot.github.io/ascii-defense/?workshop=1)
and [The Crossing](https://argarot.github.io/ascii-defense/?classic=1)
retain their own rules. Old links open their original game. No retired
weapons, relics or fixed upgrade trees enter Arsenal runs.
