// Headless simulation. ZERO DOM, ZERO appearance — see CONTRIBUTING invariants
// 2 and 3. This package's tsconfig deliberately omits the DOM lib, so touching
// `document` here is a type error, not a review comment.
export { createRng, streamFromState } from './rng/rng';
export type { Rng, RngStream, RngStreamName } from './rng/rng';

export { CELL_TYPES, isCellType, isRouteCell, isBuildable, isRoad, lanesJoin, roadsConnect, ROAD_PORTS, LEGACY_CELL_MAP, migrateLegacyCells, strandPorts, strandEntered } from './grid/cells';
export type { CellType } from './grid/cells';

export {
  TILE_SIZE,
  EDGES,
  OPPOSITE,
  ROTATIONS,
  cellAt,
  rotateCells,
  rotatePoint,
  canonicalCells,
  canonicalRotation,
  canonicalizeTile,
  deriveConnectors,
  validateTileCells,
  tileRimMask,
  segmentRimMask,
  tilePartition,
  partitionKey,
  tileHasTouchingSegments,
  tileIsSpecialShape,
  mirrorCells,
  mirrorCanonicalKey,
  validateTile,
} from './tiles/tile';
export type { TileDef, TileDeposit, TileBoon, Edge, Connectors, Rotation } from './tiles/tile';

export {
  TileLibrary,
  createBoard,
  slotAt,
  canPlace,
  place,
  legalPlacements,
  growBoard,
  resolveCells,
} from './tiles/board';
export type { Board, Placement, PlaceOptions } from './tiles/board';

export { generateMap, mapCells, CORE_STRIP, DEPOSIT_MAX, VOID_SHARE_CAP, GENERATOR_VERSION, ORE_TIER_SPAWN, ORE_TIER_VEIN } from './mapgen/mapgen';
export { COVERAGE_TARGET, LANE_BAND } from './mapgen/carve';
export type { GeneratedMap, MapGenOptions, CellRef, CacheRef, RockContent, OreDeposit, BoonRef } from './mapgen/mapgen';
export { verifyMap } from './mapgen/verify';
export type { VerifyIssue, VerifyMapOptions } from './mapgen/verify';

export { computeFlowField } from './sim/flow';
export type { FlowField } from './sim/flow';
export { Sim, TICK_HZ, SELL_REFUND, OFFER_EVERY_WAVES, RELIC_SLOTS, SALVAGE_ORE, CHEST_EVERY, CHEST_WINDOW, CHEST_MAX, CHEST_RARITY_MUL, BOSS_HP_MUL, BOSS_REF_HP, bossHpMul, ARMOR_FLOOR, RELIC_DRAW_COST, OFFER_REROLL_COST, PROSPECT_COST, PROSPECT_TICKS, DEFAULT_DIFFICULTY, waveHpScale, waveCount, COMBAT_RULES, platingAt, insulatingAt, STARTING_SCRAP } from './sim/sim';
export type { DifficultySpec, CacheSpot, CombatRules } from './sim/sim';
export type { LootTable, LootOutcome, LootKind } from './sim/defs';
export type { SimOptions, Tower, SimEvent, StampedSimEvent } from './sim/sim';
export { EVENT_CAP } from './sim/sim';
export { REPLAY_VERSION, contentHashOf, fnv1a, playReplay } from './sim/replay';
export { THREAT_LEVELS, MAP_LAND, threatKnobs, REWORK_PADS, reworkKnobs, type ThreatLevel } from './sim/threat';
export { dealPads, PAD_REACH, type PadOptions, type PadDeal } from './mapgen/pads';
export { REWORK_DIG, REWORK_CLEAR, REWORK_COURIER, COURIER_DEF, withCourier, SURVEY_SIGHT, reworkRules, isOpenCell, sightMask, boonUnder, type DigRules, type ClearRules, type CourierRules, type ReworkRules } from './sim/rework';
export type { WalkCharacterSpec } from './mapgen/carve';
export { landFamilyOf, type LandFamily, type LandSpec } from './mapgen/mapgen';
export type { Replay, ReplayAction, ReplayInput } from './sim/replay';
export { PRIORITIES, pickTarget } from './sim/targeting';
export type { Priority, TargetCandidate } from './sim/targeting';
export { canChoose, effectiveStats, foldRelics, foldPassiveMods, relicEffectsAt, relicDescAt, RARITIES, EMPTY_FOLD, resistMul, DAMAGE_TYPES, applyCoreBoon } from './sim/defs';
export type { CoreBoon } from './sim/defs';
export type { DamageType } from './sim/defs';
export type {
  EnemyDef,
  TowerDef,
  ProjectileSpec,
  TowerTierDef,
  ChoiceDef,
  StatMods,
  EffectiveStats,
  RelicDef,
  SetDef,
  RecipeDef,
  Rarity,
  RelicKind,
  RelicEffects,
  RelicFold,
} from './sim/defs';
export { FACING_DX, FACING_DY, FACING_NAME } from './sim/sim';
export { ORE_TIERS } from './sim/sim';
// The meta tree (session 29, PR 1): what banked Ore buys between runs, resolved for the shell, the worker and the lab.
export { BOSS_CHEST_WINDOW, bossChestRarity } from './sim/sim';
export { FORMATIONS, queueEntry, queueDef, queueGap, queueFront, queueBoss, type FormationName } from './sim/sim';
export { TRAIT_RULES, hasTrait, traitSpeedMul, frontShieldMul, type TraitName } from './sim/traits';
export { MAX_TILE_COPIES, copyPrice } from './meta/tree';
export { resolveUnlocks, whyNot, buyNode, relicForWin, winQueue, relicApplies, branchNodes, whyNotTile, buyTile, everyShopTile, smithOpen, priceTile, priceLines, canPay, payCost, costText, shortfall, TILE_PRICE, BOON_POWER_PCT, ALL_UNLOCKS, EMPTY_META } from './meta/tree';
export type { TreeDef, TreeNode, TreeGrant, MetaState, Unlocked, ShopTile, PricedTile, PriceLine, OreCost } from './meta/tree';

export * from './crossing/types';
export { generateIsland } from './crossing/island';
export { generateCellIsland } from './crossing/cellIsland';
export {
  TOWERS, CANNON_MULTIPLIER, CANNON_RECHARGE_SECONDS, PUMP_SPREAD, towerStats, inFootprint,
} from './crossing/towers';
export { Battle, MAX_HP, START_SCRAP, GUN_COST, BRANCH_COST, WAVE_INCOME, BASE_RANGE, RELIC_BONUS, gunStats } from './crossing/battle';
export { ENEMY, WAVES, populationFor, WAVE_TICKS } from './crossing/waves';
