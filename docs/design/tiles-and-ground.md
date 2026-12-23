# Cells, the Tilesmith and special ground

**Design discovery · 2026-12-21 · [D61–D63](../ROADMAP.md#decisions)**

This records design choices for future work. The [current game](../PRD.md)
still uses its existing tile loadout, road tools and boon effects. The
[implementation hold](../HANDOFF.md) remains in force.

[Phase I](redesign-brief.md#reopened-or-undecided) parked this proposal,
including the Tilesmith, minted pool, sockets, imprints and editor. The
notes below preserve earlier decisions for comparison.

## Collect cells, mint tiles

The collectible is a **cell**. A **tile** is the 5×5 piece the player makes
with those cells. A **map** assembles tiles into a battlefield. The player
can invest in a favourite formation without knowing when it will appear.

- Earn pieces through battlefield loot, earned lootboxes and mining. As
  collection grows, upgrade special ground between runs. The Tilesmith is
  the proposed home for inspecting, upgrading, designing, minting and
  managing the collection.
- Place a single kind of road cell. Adjacent roads within a tile connect
  unless the player spends a solid barrier on their shared edge. A barrier
  occupies an edge, leaving both cells available for road. Keep existing
  tile boundary connections and route validation. Revisit selective gates
  only if enemy interactions give players a reason to separate traffic.
- A finished tile preserves authored cell types and layout. Blanks stay
  rough and can be opened with [foundations](terrain-and-progression.md#foundations).
  No wildcard cells or random replacements. Vary cosmetic relief while
  preserving road connections and authored pads.
- Cells are committed to the minted copy. Each cell's type and every barrier
  contribute to its fee. Concentrating expensive pieces on one tile should
  be disproportionately expensive. Build on the existing itemized pricing
  and crowding rules in [PRD §27](../PRD.md). A player who earns a spectacular
  arrangement should be able to use it.

For example, two parallel rows of five road cells can form a hairpin with
one open turn. Four barriers prevent the four shortcuts. The price includes
ten roads and four barriers. Leaving a gap between the rows instead costs
space and potentially more road to connect the bend.

## Standard generation and the editor

**This replaces the guaranteed subset in D59.** Default pieces remain
available throughout generation. Every minted design joins the standard
pool automatically. Shelving removes its copies from the draw without
dismantling them. A run may contain no player-made tiles at all.

Each active copy increases the chance of drawing that design where it fits.
Drawing a copy removes it from the pool for this map only. With three
copies the player can see zero to three appearances. All three are available
again next run. The result must respect the existing connection and route
constraints. Default tiles have fixed weights and no guaranteed share.
Exact values and the sampling algorithm remain open.

Deep in the tech tree, unlock a map editor where the player can deliberately
assemble a whole battlefield from minted tiles. Decide editor copy limits,
validation and rewards separately from the standard draw.

## Ground changes how relics work

Direct stat bonuses such as damage, experience and extraction speed belong
to relics. The choice of ground determines how to use them.

| Buildable ground | Strategic use | Imprint capacity | How to fill it |
| --- | --- | --- | --- |
| Ordinary | Economical position | 1 | Full `*` relic plus Imprint |
| Amplifier I–V | Strengthen the outgoing aura of a relic placed here | 1 | Full `*` relic plus Imprint |
| Receiver I–V | Strengthen incoming auras for the tower or miner here | 1 | Full `*` relic plus Imprint |
| Socketed I–III | Concentrate power without needing several neighbours | 1, 2 or 3 respectively | Any relic shape directly, one per socket |

Amplifiers and Receivers have five increasing tiers. A progression from
+10% to +50% effectiveness is illustrative. Socket upgrades add capacity.
All shapes confer the full researched value of their stat.

### An imprint stays with the cell

1. On socketed ground, commit any available relic directly to an empty
   socket. It consumes the relic. No modifier or Scrap is required.
2. For other buildable ground, combine a full `*` with the Imprint modifier
   in inventory. The prepared imprint can also occupy a free socket. Doing
   that spends the modifier even though the socket would have accepted the
   relic directly. A preview should make that cost clear.
3. Never overwrite a filled slot or exceed the cell's capacity. Imprinting
   keeps the cell buildable. Only its occupant benefits. Selling or replacing
   the occupant leaves the imprint in place. The imprint cannot move.
4. Same-stat bonuses add, including repeated imprints and overlapping auras.
   All imprints clear at the end of the run. The cell retains its permanent
   specialization and upgrade level.

A two-socket pad can take a horizontal Accelerator and a vertical one for
two speed bonuses. Even a prepared full-ring imprint cannot add a third.
A nearby aura still stacks. Next run the same two sockets might hold range
and damage. Ordinary deployed relics remain freely movable during combat.

## Still open

- [Foundations on socketed or imprinted cells](terrain-and-progression.md#foundations).
  Preserve the capacity rules above while exploring construction order.
- How often cells drop, how miners yield them, and how to avoid unlimited
  duplication of valuable terrain. Dismantling refunds, ore costs, recipes
  and upgrading cells already embedded in a tile need a separate decision.
- Default tile weights, orientation, availability by connector pattern,
  treatment of existing bridges and old minted designs, and how to show
  players the likelihood of seeing a design.
- Exact scaling when an Amplifier and Receiver interact. Measure typical
  builds and the [nine-cell cannon](identity-and-relics.md#the-nine-cell-test)
  separately. Keep exceptional outcomes possible.
