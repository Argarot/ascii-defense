# Does firing into gas change a fight?

**Yes on Drift Shoals.** Against the same armoured push, a Flamethrower beside
two rifles firing shattering gas rounds saved **12 of 15 Core HP**. An
equal-price Grenade launcher in that spot saved **6**. Both lost when
the rifles kept their explosions instead of making gas. Repeating a simpler
loadout on every rifle saved all 15 HP with either partner.

## Play the comparison

Open **Menu → Gas and fire** or **Gas and grenades** on this revision.
The two shortcuts, `#field/fire` and `#field/grenade`, load the defences
before wave six. Launch each. For the quickest comparison,
open **Gas and fire** again and remove Gas shells from Y12 and Y13 before
launching. Every fragment replays the actual purchases and offers. The
script checks each one by loading it again.

![Wave six of the fire replay with the gas Rifle at Y12 selected on the projected island](../../../docs/lab/field-rifle.png)

**One deliberately selected encounter, 13 variations.** Island 1, army 5,
draw 32. The bend gives both rifles a long shot down the shared road. We
chose a draw offering the chain in order and adjusted reinforcements during
tuning. This shows what can happen under favourable conditions. It gives
no estimate of how often these choices arise or whether players see why
they work.

1. Open with Rifles at Y12 and Y13. Pick Explosive rounds over Gas shells.
   Bullets can now carry a blast. Fit both rifles.
2. Take Shattering rounds over Armour piercing. Fit both rifles again.
   Each shot can send two explosive fragments into nearby enemies.
3. Take Gas shells over Napalm. Fit both rifles. Each blast now leaves a
   cloud for up to two seconds. Buy the partner at X13 and a Rifle at Z14.
   Only the Flamethrower can ignite gas in this setup.
4. Choose Armour piercing (AP) over Napalm. Buy Rifles at X10 and AC11.
   Fit AP to these two and Z14. The five rifles now have two jobs, clearing
   groups and punching through armour.
5. Skip Napalm and Magnetic guidance. Buy two more AP Rifles at AD11 and
   Z12. Both setups enter **Heavy push** at 15 HP with 10 of 300 Scrap left.

## What made the difference?

Only change fittings before the last wave. The first two rows keep AP on
the five supporting rifles. Both partners stay bare. Each cell gives
remaining Core HP and the number of enemies that got through.

| Rifle fittings | Flamethrower | Grenade launcher |
| --- | --- | --- |
| Y12 and Y13 shatter and explode | 0 HP, 5 through | 0 HP, 5 through |
| Same two also make gas | 12 HP, 1 through | 6 HP, 3 through |
| All seven shatter, explode and make gas | 15 HP, 0 through | 12 HP, 1 through |
| All seven shatter, explode and pierce armour | 15 HP, 0 through | 15 HP, 0 through |

The Flamethrower ignited **159 of 228** clouds in the second row. Exactly
114 clouds came from fragments. Even if every primary cloud ignited, at
least **45 fragment clouds** also caught fire. An ignition consumes its
cloud and deals twice the blast damage in its radius. These counts measure
activations. A burst can miss or hit an already weakened target.

Five further changes to that same Flamethrower setup isolate dependencies.

| Last-wave change | Core HP | Enemies through |
| --- | ---: | ---: |
| Remove Shattering rounds from Y12 and Y13 | 0 | 5 |
| Remove Explosive rounds and the gas they enabled | 0 | 6 |
| Remove AP from the other five rifles | 0 | 5 |
| Remove every fitting from all seven rifles | 0 | 7 |
| Sell the Flamethrower and leave the refund unspent | 3 | 4 |

The sale also removes direct fire damage. The partner comparison measures
the whole purchase. Neither comparison isolates ignition damage alone.
Defeat stops the wave, so equal HP losses can hide differences in survival time.

**Keep the interaction for playtesting.** A useful next check is whether a
player predicts that a Flamethrower can light a rifle's gas and deliberately
places it beside the bend. Before adding more parts, test whether copying
AP, Explosive rounds and Shattering rounds everywhere is routinely stronger
than arranging that interaction. See the [repeated purchase test](adversary.md).
