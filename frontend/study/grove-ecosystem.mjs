// Phase 1: pure, serializable ecosystem transitions. The host must validate the source
// event and persist the returned state in its existing account-scoped transaction.
// This deliberately does not read timers, write storage or claim server-side integrity.
import { jstDate } from './roadmap-core.mjs';
import {
  MEADOW_LAYOUT_VERSION,
  latestMeadowLayout,
  meadowPlantingMode,
  planMeadowLayout,
  demoMeadowLayout,
} from './grove-planting.mjs';
import { BIOMES, SPECIES, VARIANTS } from './grove-catalog.mjs';
import {
  CELESTIAL_FUSIONS,
  CELESTIAL_PATTERNS,
  seasonForMonth,
  treeCandidates,
  TREE_SPECIES,
} from './grove-tree-catalog.mjs';
import {
  GAME_RECIPES,
  REAL_INGREDIENTS,
  FANTASY_FLAVOURS,
  PROCESSING_RECIPES,
} from './grove-cuisine-catalog.mjs';

export const TREES_PER_ISLAND = 25;
export const TREE_REWARD_MS = 25 * 60_000;
export const GROWTH_STEP_MS = 5 * 60_000;
export const GROWTH_DURATION_MS = 5 * GROWTH_STEP_MS;
export const GROWTH_STAGES = Object.freeze(['種・苗', '発芽', '生育', '開花', '結実', '成熟']);

// Legacy records and the isolated demo are mature until a new growth cycle is
// explicitly recorded. Only the confirmed-study adapter advances this clock.
export function treeGrowth(state, tree) {
  const start = tree.growthStartMs;
  const clock = state.growthClockMs;
  const elapsed =
    start === undefined
      ? GROWTH_DURATION_MS
      : Number.isSafeInteger(start) && start >= 0 && Number.isSafeInteger(clock) && clock >= start
        ? Math.min(GROWTH_DURATION_MS, clock - start)
        : 0;
  return {
    stage: Math.floor(elapsed / GROWTH_STEP_MS),
    elapsedMs: elapsed,
    remainingMs: GROWTH_DURATION_MS - elapsed,
    mature: elapsed >= GROWTH_DURATION_MS,
  };
}

export const DAILY_ANIMAL_LIMIT = 3;
export const MATERIAL_COLLECTION_STEP = 10;
export const MINIMUM_FOOD_POPULATION = 5;
const HOUR_MS = 3_600_000;
const speciesById = new Map(SPECIES.map((species) => [species.id, species]));
const biomeById = new Map(BIOMES.map((biome) => [biome.id, biome]));

// Saved numeric islands have always used this order. Appending new environments
// must not change the identity of an existing island (including repeated islands).
const LEGACY_BIOME_IDS = Object.freeze(
  (
    'meadow desert ocean abyss volcano cherry bamboo autumn rainforest oasis coral vent ' +
    'glacier spring cloud sky thunder star moon sun rainbow crystal fungus salt candy machine ' +
    'fossil wetland aurora dream'
  ).split(' '),
);
export const GROVE_FLOORS = Object.freeze([
  'ground',
  'b01',
  'b02',
  'b03',
  'b04',
  'b05',
  'b06',
  'b07',
  'b08',
  'b09',
  'b10',
  'b11',
]);

function checkStageLayout(state, scope) {
  if (
    state?.schema !== 1 ||
    typeof scope !== 'string' ||
    !scope ||
    state.scope !== scope ||
    !Number.isSafeInteger(state.earnedTrees) ||
    state.earnedTrees < 0 ||
    (state.stageLayout !== undefined &&
      (state.stageLayout?.version !== 1 || state.stageLayout.scope !== scope))
  )
    throw Error('森のステージ保存形式を確認してください。上書きしません');
}

// The host saves this extension in the existing scoped IDB transaction. Legacy
// numerically addressed entities, stock, reward events and seed stay untouched.
export function ensureStageLayout(state, scope) {
  checkStageLayout(state, scope);
  return state.stageLayout === undefined ? { ...state, stageLayout: { version: 1, scope } } : state;
}

export function groveStageId(floorId, biomeId, instance = 0) {
  if (
    !GROVE_FLOORS.includes(floorId) ||
    !biomeById.has(biomeId) ||
    !Number.isSafeInteger(instance) ||
    instance < 0
  )
    throw Error('ステージの識別情報が不正です');
  return floorId + ':' + biomeId + ':' + instance;
}

export function legacyStageId(island) {
  const biome = islandBiome(island);
  return groveStageId('ground', biome.id, Math.floor(island / LEGACY_BIOME_IDS.length));
}

// Ground uses the existing lifetime unlock rule. Other floors have independent
// addresses, but stay locked until an explicit unlock and planting policy exists.
export function resolveGroveStage(state, scope, id) {
  checkStageLayout(state, scope);
  if (typeof id !== 'string') throw Error('ステージが不明です');
  const [floorId, biomeId, number] = id.split(':');
  const instance = Number(number);
  if (groveStageId(floorId, biomeId, instance) !== id) throw Error('ステージが不明です');
  const index = LEGACY_BIOME_IDS.indexOf(biomeId);
  const island = instance * LEGACY_BIOME_IDS.length + index;
  const unlocked =
    floorId === 'ground' &&
    index >= 0 &&
    Number.isSafeInteger(island) &&
    island < unlockedIslandCount(state);
  return { id, floorId, biomeId, instance, island: unlocked ? island : null, unlocked };
}

function validId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(value);
}

function assertEvent(state, event, now) {
  checkStageLayout(state, event.scope);
  if (
    !validId(event.id) ||
    !Number.isSafeInteger(now) ||
    !Number.isSafeInteger(event.at) ||
    event.at <= 0 ||
    event.at > now
  )
    throw Error('イベントの保存対象・日時を確認してください');
}

export function createEcosystem(scope, seed) {
  if (typeof scope !== 'string' || !scope || !validId(seed)) throw Error('森の識別情報が不正です');
  return {
    schema: 1,
    scope,
    stageLayout: { version: 1, scope },
    seed,
    earnedTrees: 0,
    animals: [],
    trees: [],
    treeDiscoveries: {},
    constellations: {},
    inventory: {},
    lots: [],
    meals: [],
    recipeDiscoveries: {},
    discoveries: {},
    materialDiscoveries: {},
    events: [],
  };
}

export function unlockedIslandCount(state) {
  return Math.floor(state.earnedTrees / TREES_PER_ISLAND) + 1;
}

export function islandBiome(index) {
  if (!Number.isSafeInteger(index) || index < 0) throw Error('島が不明です');
  const biome = biomeById.get(LEGACY_BIOME_IDS[index % LEGACY_BIOME_IDS.length]);
  if (!biome) throw Error('既存の島の環境が見つかりません');
  return biome;
}

function requireIsland(state, index) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= unlockedIslandCount(state))
    throw Error('まだ解放していない島です');
  return islandBiome(index);
}

function findEvent(state, type, id) {
  return state.events.find((event) => event.type === type && event.id === id);
}

// This is a stable, local deterministic draw, not a cryptographic proof of activity.
function draw(seed, key, pool) {
  let hash = 2166136261;
  for (const char of seed + '|' + key) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  // Avalanche the hash so similarly named event IDs do not produce correlated outcomes.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  const total = pool.reduce((sum, row) => sum + row.weight, 0);
  let target = ((hash >>> 0) / 2 ** 32) * total;
  for (const row of pool) {
    target -= row.weight;
    if (target < 0) return row;
  }
  throw Error('抽選候補が空です');
}

// The confirmed lifetime earned-tree count is supplied by the future timer adapter.
// Changing a physical tree through grafting must not lower this counter.
export function recordIslandProgress(state, event, now) {
  assertEvent(state, event, now);
  if (!Number.isSafeInteger(event.earnedTrees) || event.earnedTrees < 0)
    throw Error('学習の獲得本数を確認してください');
  if (findEvent(state, 'islands', event.id) || event.earnedTrees <= state.earnedTrees) return state;
  const next = structuredClone(state);
  const before = unlockedIslandCount(state);
  next.earnedTrees = event.earnedTrees;
  next.events.push({
    type: 'islands',
    id: event.id,
    at: event.at,
    first: before,
    count: unlockedIslandCount(next) - before,
  });
  return next;
}

// The caller must supply an actually committed, verified workout source ID. An event
// ID alone is not evidence of a workout; this reducer is not the host adapter.
export function rewardExerciseAnimal(state, event, now) {
  assertEvent(state, event, now);
  if (!validId(event.sourceId) || event.confirmed !== true)
    throw Error('確定した運動記録が必要です');
  if (
    state.events.some(
      (row) => row.type === 'exercise' && (row.sourceId === event.sourceId || row.id === event.id),
    )
  )
    return state;
  const biome = requireIsland(state, event.island);
  const date = jstDate(event.at);
  const already = state.events.filter(
    (row) => row.type === 'exercise' && row.animalId && jstDate(row.at) === date,
  ).length;
  const next = structuredClone(state);
  const log = {
    type: 'exercise',
    id: event.id,
    sourceId: event.sourceId,
    at: event.at,
    island: event.island,
    animalId: null,
  };
  if (already >= DAILY_ANIMAL_LIMIT) {
    next.events.push(log);
    return next;
  }
  const pool = biome.speciesIds.map((id) => speciesById.get(id));
  const key = 'workout:' + event.sourceId;
  const species = draw(state.seed, key + ':species', pool);
  const variant = draw(state.seed, key + ':variant', VARIANTS);
  const maxHp = Math.ceil((species.maxHp * variant.statPercent) / 100);
  const animal = {
    id: 'animal:' + event.sourceId,
    speciesId: species.id,
    variantId: variant.id,
    island: event.island,
    obtainedAt: event.at,
    maxHp,
    hp: maxHp,
    attack: Math.ceil((species.attack * variant.statPercent) / 100),
    status: 'active',
  };
  next.animals.push(animal);
  const discoveryId = species.id + ':' + variant.id;
  if (!Object.hasOwn(next.discoveries, discoveryId)) {
    next.discoveries[discoveryId] = event.at;
    log.discoveryId = discoveryId;
  }
  log.animalId = animal.id;
  log.speciesId = species.id;
  log.variantId = variant.id;
  next.events.push(log);
  return next;
}

function addMaterial(state, materialId, quantity, lot) {
  const previous = state.inventory[materialId] ?? 0;
  if (
    !Number.isSafeInteger(previous) ||
    previous < 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    previous > Number.MAX_SAFE_INTEGER - quantity ||
    state.lots.some((row) => row.id === lot.id)
  )
    throw Error('素材在庫が不正です');
  state.inventory[materialId] = previous + quantity;
  if (!Object.hasOwn(state.materialDiscoveries, materialId))
    state.materialDiscoveries[materialId] = lot.at;
  state.lots.push({ ...lot, materialId, quantity, remaining: quantity });
}

// A game-only, abstract collection. Attack is currently data only, not combat.
// A non-food animal remains in the collection at HP 0; no automatic refill.
// Food processing is irreversible and must be explicitly confirmed by the host.
export function collectAnimalMaterial(state, event, now) {
  assertEvent(state, event, now);
  if (findEvent(state, 'collect', event.id)) return state;
  const original = state.animals.find((animal) => animal.id === event.animalId);
  if (!original) throw Error('動物が見つかりません');
  if (original.status !== 'active' || original.hp === 0) throw Error('採取済みです');
  if (
    event.at < original.obtainedAt ||
    state.events.some(
      (row) => row.type === 'collect' && row.animalId === original.id && row.at > event.at,
    )
  )
    throw Error('採取日時を確認してください');
  if (
    original.hp < 0 ||
    original.hp > original.maxHp ||
    !Number.isSafeInteger(original.hp) ||
    !Number.isSafeInteger(original.maxHp)
  )
    throw Error('動物の体力が不正です');
  const species = speciesById.get(original.speciesId);
  if (!species) throw Error('動物の種類が不明です');
  const remainingHp = Math.max(0, original.hp - MATERIAL_COLLECTION_STEP);
  if (species.protected) throw Error('フェネックは観察のみです');
  const meat = event.processMeat === true && species.meatId;
  const produce = event.collectProduce === true;
  if (produce && (!species.produceId || event.processMeat))
    throw Error('この動物からは採取できません');
  const food = !produce && (species.food || Boolean(meat));
  const materialId = produce ? species.produceId : meat || species.materialId;
  if (food) {
    const population = state.animals.filter(
      (animal) =>
        animal.island === original.island &&
        animal.speciesId === original.speciesId &&
        animal.status === 'active',
    ).length;
    if (population < MINIMUM_FOOD_POPULATION) throw Error('同じ島に同種が5匹以上必要です');
    if (remainingHp === 0 && event.confirmed !== true) throw Error('加工前に確認してください');
  }
  const next = structuredClone(state);
  const animal = next.animals.find((row) => row.id === original.id);
  animal.hp = remainingHp;
  const log = {
    type: 'collect',
    id: event.id,
    at: event.at,
    animalId: animal.id,
    island: animal.island,
    beforeHp: original.hp,
    afterHp: remainingHp,
  };
  if (remainingHp === 0) {
    animal.status = food ? 'processed' : 'resting';
    addMaterial(next, materialId, 1, {
      id: 'animal-lot:' + event.id,
      at: event.at,
      sourceType: 'animal',
      sourceId: animal.id,
      island: animal.island,
      speciesId: species.id,
      variantId: animal.variantId,
    });
    log.materialId = materialId;
    log.quantity = 1;
    log.lotId = 'animal-lot:' + event.id;
  }
  next.events.push(log);
  return next;
}

// Only the meadow terrain has approved free-placement geometry in V1.
export function groundMeadowLayout(state, island) {
  if (islandBiome(island).id !== 'meadow') return null;
  const saved = latestMeadowLayout(state.events, island);
  return (
    saved ??
    (state.scope === 'grove-demo'
      ? demoMeadowLayout(activeIslandIds(state, island), state.seed)
      : null)
  );
}

function activeIslandIds(state, island) {
  return state.trees
    .filter((tree) => tree.island === island && tree.status === 'active')
    .map((tree) => tree.id);
}

function addMeadowLayout(before, next, log, mode, target) {
  if (islandBiome(log.island).id !== 'meadow') return;
  log.layoutVersion = MEADOW_LAYOUT_VERSION;
  log.layout = planMeadowLayout({
    activeIds: activeIslandIds(next, log.island),
    baselineIds: activeIslandIds(before, log.island),
    previous: groundMeadowLayout(before, log.island),
    treeId: log.treeId,
    mode,
    target,
    seed: before.seed,
  });
}

export function setMeadowPlantingMode(state, event, now) {
  assertEvent(state, event, now);
  if (!['auto', 'manual'].includes(event.mode)) throw Error('植栽モードが不正です');
  if (state.events.some((row) => row.id === event.id)) return state;
  if (meadowPlantingMode(state.events) === event.mode) return state;
  const next = structuredClone(state);
  next.events.push({ type: 'planting-mode', id: event.id, at: event.at, mode: event.mode });
  return next;
}

export function placeMeadowTree(state, event, now) {
  assertEvent(state, event, now);
  if (state.events.some((row) => row.id === event.id)) return state;
  if (
    requireIsland(state, event.island).id !== 'meadow' ||
    !['auto', 'manual'].includes(event.mode) ||
    !activeIslandIds(state, event.island).includes(event.treeId)
  )
    throw Error('植栽できる個体を選んでください');
  const next = structuredClone(state);
  const log = {
    type: 'plant-position',
    id: event.id,
    at: event.at,
    island: event.island,
    treeId: event.treeId,
    mode: event.mode,
    ...(event.mode === 'manual' ? { target: { x: event.target?.x, y: event.target?.y } } : {}),
  };
  addMeadowLayout(state, next, log, event.mode, log.target);
  next.events.push(log);
  return next;
}

// Each confirmed 25-minute threshold has an immutable ordinal. The timer adapter
// must record confirmed lifetime progress first; an active timer cannot award trees.
export function rewardStudyTree(state, event, now) {
  assertEvent(state, event, now);
  if (
    event.confirmed !== true ||
    !Number.isSafeInteger(event.ordinal) ||
    event.ordinal < 1 ||
    event.ordinal > state.earnedTrees
  )
    throw Error('確定した学習報酬が必要です');
  if (
    state.events.some(
      (row) => row.type === 'tree' && (row.ordinal === event.ordinal || row.id === event.id),
    )
  )
    return state;
  const biome = requireIsland(state, event.island);
  if (
    state.trees.filter((tree) => tree.island === event.island && tree.status === 'active').length >=
    TREES_PER_ISLAND
  )
    throw Error('この島は満員です');
  const season = seasonForMonth(Number(jstDate(event.at).slice(5, 7)));
  const species = draw(state.seed, 'tree:' + event.ordinal, treeCandidates(biome.id, season));
  const next = structuredClone(state);
  const tree = {
    id: 'tree:milestone:' + event.ordinal,
    speciesId: species.id,
    island: event.island,
    obtainedAt: event.at,
    status: 'active',
  };
  // The milestone's position on the confirmed clock is authoritative, even
  // if one finalized session crosses several milestones at once.
  if (Number.isSafeInteger(next.growthClockMs)) {
    const start = event.ordinal * TREE_REWARD_MS;
    if (!Number.isSafeInteger(start) || start > next.growthClockMs)
      throw Error('成長に必要な確定学習時間を確認してください');
    tree.growthStartMs = start;
  }
  next.trees.push(tree);
  if (!Object.hasOwn(next.treeDiscoveries, species.id)) next.treeDiscoveries[species.id] = event.at;
  const log = {
    type: 'tree',
    id: event.id,
    at: event.at,
    ordinal: event.ordinal,
    speciesId: species.id,
    island: event.island,
    treeId: tree.id,
    ...(tree.growthStartMs === undefined ? {} : { growthStartMs: tree.growthStartMs }),
  };
  addMeadowLayout(
    state,
    next,
    log,
    meadowPlantingMode(state.events) === 'manual' ? 'hold' : 'auto',
  );
  next.events.push(log);
  return next;
}

export function fuseCelestialTrees(state, event, now) {
  assertEvent(state, event, now);
  if (findEvent(state, 'fusion', event.id)) return state;
  if (event.confirmed !== true || event.leftId === event.rightId)
    throw Error('異なる2本を確認してください');
  requireIsland(state, event.island);
  const parents = [event.leftId, event.rightId].map((id) =>
    state.trees.find((tree) => tree.id === id),
  );
  if (
    parents.some(
      (tree) =>
        !tree ||
        tree.status !== 'active' ||
        tree.obtainedAt > event.at ||
        !treeGrowth(state, tree).mature,
    )
  )
    throw Error('合成できる成木がありません');
  const [left, right] = parents.map((tree) => tree.speciesId).sort();
  const recipe = CELESTIAL_FUSIONS.find(([a, b]) => [a, b].sort().join(':') === left + ':' + right);
  if (!recipe) throw Error('合成レシピがありません');
  const occupancy = state.trees.filter(
    (tree) => tree.status === 'active' && tree.island === event.island,
  ).length;
  if (occupancy - parents.filter((tree) => tree.island === event.island).length >= TREES_PER_ISLAND)
    throw Error('合成先の島は満員です');
  const next = structuredClone(state);
  for (const parent of parents) next.trees.find((tree) => tree.id === parent.id).status = 'fused';
  const tree = {
    id: 'tree:fusion:' + event.id,
    speciesId: recipe[2],
    island: event.island,
    obtainedAt: event.at,
    status: 'active',
  };
  next.trees.push(tree);
  if (!Object.hasOwn(next.treeDiscoveries, tree.speciesId))
    next.treeDiscoveries[tree.speciesId] = event.at;
  const log = {
    type: 'fusion',
    id: event.id,
    at: event.at,
    island: event.island,
    treeId: tree.id,
    speciesId: tree.speciesId,
    parentIds: parents.map((parent) => parent.id),
  };
  if (tree.speciesId === 'constellation-v') {
    const pool = CELESTIAL_PATTERNS.filter(
      (pattern) => !Object.hasOwn(next.constellations, pattern.id),
    );
    if (pool.length) {
      // Tree parents are immutable and consumed; the result cannot be drawn twice.
      const result = draw(
        state.seed,
        'constellation:' + log.parentIds.slice().sort().join('|'),
        pool,
      );
      next.constellations[result.id] = event.at;
      log.constellationId = result.id;
    }
  }
  addMeadowLayout(
    state,
    next,
    log,
    meadowPlantingMode(state.events) === 'manual' ? 'hold' : 'auto',
  );
  next.events.push(log);
  return next;
}

// One harvest credit per already-awarded study milestone, spent across all islands.
export function harvestTree(state, event, now) {
  assertEvent(state, event, now);
  if (
    !Number.isSafeInteger(event.ordinal) ||
    event.ordinal < 1 ||
    !state.events.some(
      (row) => row.type === 'tree' && row.ordinal === event.ordinal && row.at <= event.at,
    )
  )
    throw Error('未確定の収穫権です');
  if (
    state.events.some(
      (row) => row.type === 'harvest' && (row.ordinal === event.ordinal || row.id === event.id),
    )
  )
    return state;
  const tree = state.trees.find((row) => row.id === event.treeId);
  if (!tree || tree.status !== 'active' || tree.obtainedAt > event.at)
    throw Error('収穫できる木がありません');
  if (!treeGrowth(state, tree).mature) throw Error('まだ成長中です。学習を続けてください');
  const species = TREE_SPECIES.find((row) => row.id === tree.speciesId);
  if (!species) throw Error('樹種が不明です');
  const season = seasonForMonth(Number(jstDate(event.at).slice(5, 7)));
  if (species.season && species.season !== season) throw Error('収穫できる季節ではありません');
  const next = structuredClone(state);
  const growthStartMs = next.growthClockMs;
  if (Number.isSafeInteger(growthStartMs))
    next.trees.find((row) => row.id === tree.id).growthStartMs = growthStartMs;
  const lotId = 'tree-lot:' + event.id;
  addMaterial(next, species.materialId, 1, {
    id: lotId,
    at: event.at,
    sourceType: 'tree',
    sourceId: tree.id,
    island: tree.island,
    speciesId: species.id,
    rarity: species.rarity,
  });
  next.events.push({
    type: 'harvest',
    id: event.id,
    at: event.at,
    ordinal: event.ordinal,
    treeId: tree.id,
    island: tree.island,
    materialId: species.materialId,
    quantity: 1,
    lotId,
    ...(Number.isSafeInteger(growthStartMs) ? { growthStartMs } : {}),
  });
  return next;
}

export function recipeChecklist(state, recipeId) {
  const recipe = GAME_RECIPES.find((row) => row.id === recipeId);
  if (!recipe) throw Error('料理レシピが不明です');
  return recipe.ingredients.map((ingredient) => {
    const available = state.inventory[ingredient.materialId] ?? 0;
    return {
      ...ingredient,
      name:
        REAL_INGREDIENTS.find((row) => row.id === ingredient.materialId)?.name ??
        FANTASY_FLAVOURS.find((row) => row.materialId === ingredient.materialId)?.name ??
        ingredient.materialId,
      available,
      ready: available >= ingredient.units,
    };
  });
}

function consumeMaterial(state, materialId, units, at) {
  const available = state.inventory[materialId] ?? 0;
  if (!Number.isSafeInteger(available) || available < units) throw Error('材料が不足しています');
  const lots = state.lots
    .filter((lot) => lot.materialId === materialId && lot.at <= at && lot.remaining > 0)
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  let needed = units;
  const consumed = [];
  for (const lot of lots) {
    if (!Number.isSafeInteger(lot.remaining) || lot.remaining > lot.quantity)
      throw Error('材料の取得履歴が不正です');
    const quantity = Math.min(lot.remaining, needed);
    lot.remaining -= quantity;
    needed -= quantity;
    consumed.push({ lotId: lot.id, materialId, quantity });
    if (!needed) break;
  }
  if (needed) throw Error('在庫と取得履歴が一致しません');
  state.inventory[materialId] = available - units;
  return consumed;
}

export function processMaterial(state, event, now) {
  assertEvent(state, event, now);
  if (findEvent(state, 'process', event.id)) return state;
  if (event.confirmed !== true) throw Error('加工を確認してください');
  const recipe = PROCESSING_RECIPES.find((row) => row.id === event.processingId);
  if (!recipe) throw Error('加工方法が不明です');
  const next = structuredClone(state);
  const consumed = recipe.inputs.flatMap((row) =>
    consumeMaterial(next, row.materialId, row.units, event.at),
  );
  const lotId = 'processed-lot:' + event.id;
  addMaterial(next, recipe.output.materialId, recipe.output.units, {
    id: lotId,
    at: event.at,
    sourceType: 'processing',
    sourceId: event.id,
    processingId: recipe.id,
    parentLots: consumed,
  });
  next.events.push({
    type: 'process',
    id: event.id,
    at: event.at,
    processingId: recipe.id,
    materialId: recipe.output.materialId,
    quantity: recipe.output.units,
    lotId,
    consumed,
  });
  return next;
}

// One completed meal per action ID. All material lots are consumed in one
// prospective state; any failure leaves the original state unchanged.
export function cookRecipe(state, event, now) {
  assertEvent(state, event, now);
  if (findEvent(state, 'cook', event.id)) return state;
  if (event.confirmed !== true) throw Error('料理の作成を確認してください');
  const checklist = recipeChecklist(state, event.recipeId);
  if (checklist.some((row) => !row.ready)) throw Error('材料が不足しています');
  const flair =
    event.flavourId === undefined || event.flavourId === null
      ? null
      : FANTASY_FLAVOURS.find((row) => row.materialId === event.flavourId);
  if (event.flavourId && !flair) throw Error('ゲーム内装飾が不明です');
  const next = structuredClone(state);
  const consumed = checklist.flatMap((row) =>
    consumeMaterial(next, row.materialId, row.units, event.at),
  );
  if (flair) consumed.push(...consumeMaterial(next, flair.materialId, 1, event.at));
  const meal = {
    id: 'meal:' + event.id,
    recipeId: event.recipeId,
    createdAt: event.at,
    consumed,
    fantasyFlavour: flair ? { materialId: flair.materialId, effect: flair.effect } : null,
  };
  next.meals.push(meal);
  if (!Object.hasOwn(next.recipeDiscoveries, event.recipeId))
    next.recipeDiscoveries[event.recipeId] = event.at;
  next.events.push({
    type: 'cook',
    id: event.id,
    at: event.at,
    mealId: meal.id,
    recipeId: meal.recipeId,
    flavourId: flair?.materialId ?? null,
  });
  return next;
}

export function ecosystemHistory(state, { type, island, materialId, from, to } = {}) {
  return state.events
    .filter(
      (event) =>
        (type === undefined || event.type === type) &&
        (island === undefined || event.island === island) &&
        (materialId === undefined || event.materialId === materialId) &&
        (from === undefined || event.at >= from) &&
        (to === undefined || event.at <= to),
    )
    .slice()
    .sort((a, b) => b.at - a.at);
}

// These are unlocked stylized background patterns, not a real-time sky map.
// The eventual renderer can position them at night and show the catalog any time.
export function nightConstellations(state, at) {
  if (!Number.isSafeInteger(at) || at <= 0) throw Error('表示日時が不正です');
  const hour = new Date(at + 9 * HOUR_MS).getUTCHours();
  if (hour >= 6 && hour < 18) return [];
  return CELESTIAL_PATTERNS.filter((pattern) => Object.hasOwn(state.constellations, pattern.id));
}

// The diary host may use its existing day boundary; derive only confirmed events.
export function ecosystemDay(state, date, cutoffHour = 4) {
  if (!Number.isInteger(cutoffHour) || cutoffHour < 0 || cutoffHour > 23)
    throw Error('日記の日付境界が不正です');
  const events = state.events.filter((event) => jstDate(event.at - cutoffHour * HOUR_MS) === date);
  return {
    islandsUnlocked: events
      .filter((event) => event.type === 'islands')
      .reduce((sum, event) => sum + event.count, 0),
    meals: events.filter((event) => event.type === 'cook').map((event) => event.mealId),
    treesReceived: events.filter((event) => event.type === 'tree').length,
    treesFused: events.filter((event) => event.type === 'fusion').length,
    constellations: events
      .filter((event) => event.constellationId)
      .map((event) => event.constellationId),
    animalsReceived: events.filter((event) => event.type === 'exercise' && event.animalId).length,
    discoveries: events.filter((event) => event.discoveryId).map((event) => event.discoveryId),
    materials: events
      .filter((event) => event.materialId)
      .map((event) => ({
        id: event.materialId,
        quantity: event.quantity,
      })),
  };
}
