// Exact state transfer is distinct from the historical, additive import.
// The digest detects damaged files; it is not a server signature or an anti-cheat proof.
import {
  createEcosystem,
  islandBiome,
  TREES_PER_ISLAND,
  MATERIAL_COLLECTION_STEP,
  GROWTH_DURATION_MS,
} from './grove-ecosystem.mjs';
import { SPECIES, VARIANTS } from './grove-catalog.mjs';
import { TREE_SPECIES, CELESTIAL_FUSIONS, CELESTIAL_PATTERNS } from './grove-tree-catalog.mjs';
import { GAME_RECIPES, PROCESSING_RECIPES, FANTASY_FLAVOURS } from './grove-cuisine-catalog.mjs';
import { emptyLedger, mergeBackup } from './roadmap-core.mjs';
import { emptyGrove, restoreGrove, TREE_MS } from './grove-log.mjs';
import { MEADOW_LAYOUT_VERSION, planMeadowLayout } from './grove-planting.mjs';

const FORMAT = 'nexus-grove-backup';
const VERSION = 1;
export const GROVE_BACKUP_LIMIT = 50_000_000;
const fields = ['sessions', 'grove', 'groveStudyQueue', 'groveLog'];

function requireValid(condition) {
  if (!condition)
    throw Error('森の完全バックアップの内容が不正、または未対応の形式です。既存記録は保持します。');
}
function normalized(value) {
  if (Array.isArray(value)) return value.map(normalized);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalized(value[key])]),
    );
  return value;
}
function same(left, right) {
  return JSON.stringify(normalized(left)) === JSON.stringify(normalized(right));
}
function unique(rows, key) {
  requireValid(Array.isArray(rows));
  const values = rows.map(key);
  requireValid(values.every((id) => typeof id === 'string' && id.length > 0));
  requireValid(new Set(values).size === values.length);
}
const timestamp = (value, now) => Number.isSafeInteger(value) && value > 0 && value <= now;
function snapshot(ledger) {
  const payload = {};
  for (const key of fields) if (ledger[key] !== undefined) payload[key] = ledger[key];
  return JSON.parse(JSON.stringify(payload));
}
function plaintext(file) {
  const { format, version, scope, createdAt, data } = file;
  return JSON.stringify(normalized({ format, version, scope, createdAt, data }));
}
async function fingerprint(file) {
  const bytes = new TextEncoder().encode(plaintext(file));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Audit the saved event/lot ledger instead of re-running today's random draws or
// today's collection rules over historical events. Catalog identities are stable,
// but a later rule change must never rewrite an already obtained organism.
function validateEcosystem(game, scope, now, eligible) {
  createEcosystem(scope, game.seed); // existing scope/seed contract
  requireValid(game.schema === 1 && game.scope === scope && scope !== 'grove-demo');
  requireValid(game.stageLayout === undefined || same(game.stageLayout, { version: 1, scope }));
  const indexed = (rows) => {
    unique(rows, (row) => row.id);
    return new Map(rows.map((row) => [row.id, row]));
  };
  const trees = indexed(game.trees);
  const animals = indexed(game.animals);
  const lots = indexed(game.lots);
  const meals = indexed(game.meals);
  unique(game.events, (event) => event.id);
  // Growth markers are optional for records created by the previous client.
  // Audit start positions against the confirmed clock and append-only events.
  const growthStarts = new Map();
  let lastHarvestGrowth = 0;
  const growthMarker = (event) => {
    const value = event.growthStartMs;
    if (value !== undefined)
      requireValid(
        Number.isSafeInteger(value) &&
          value >= 0 &&
          Number.isSafeInteger(game.growthClockMs) &&
          value <= game.growthClockMs,
      );
    return value;
  };
  const treeStates = new Map(),
    animalStates = new Map(),
    remaining = new Map();
  const harvests = new Set(),
    sources = new Set(),
    mealIds = new Set();
  const discoveries = new Map(),
    treeDiscoveries = new Map(),
    materialDiscoveries = new Map();
  const recipeDiscoveries = new Map(),
    constellations = new Map();
  const treeCatalog = new Map(TREE_SPECIES.map((row) => [row.id, row]));
  const speciesCatalog = new Map(SPECIES.map((row) => [row.id, row]));
  const first = (map, id, at) => {
    if (!map.has(id)) map.set(id, at);
  };
  const validIsland = (island) =>
    Number.isSafeInteger(island) &&
    island >= 0 &&
    island < Math.floor(game.earnedTrees / TREES_PER_ISLAND) + 1;
  const addTree = (event, id) => {
    const tree = trees.get(id);
    requireValid(
      tree &&
        event.treeId === id &&
        !treeStates.has(id) &&
        treeCatalog.has(event.speciesId) &&
        tree.speciesId === event.speciesId &&
        tree.island === event.island &&
        validIsland(tree.island) &&
        tree.obtainedAt === event.at,
    );
    treeStates.set(id, 'active');
    first(treeDiscoveries, tree.speciesId, event.at);
  };
  const addLot = (event, id, sourceType, sourceId) => {
    const lot = lots.get(id);
    requireValid(
      lot &&
        event.lotId === id &&
        !remaining.has(id) &&
        typeof event.materialId === 'string' &&
        event.materialId &&
        Number.isSafeInteger(event.quantity) &&
        event.quantity > 0 &&
        lot.materialId === event.materialId &&
        lot.quantity === event.quantity &&
        lot.at === event.at &&
        lot.sourceType === sourceType &&
        lot.sourceId === sourceId &&
        Number.isSafeInteger(lot.remaining) &&
        lot.remaining >= 0 &&
        lot.remaining <= lot.quantity,
    );
    remaining.set(id, lot.quantity);
    first(materialDiscoveries, lot.materialId, lot.at);
    return lot;
  };
  const consume = (rows, at) => {
    requireValid(Array.isArray(rows) && rows.length > 0);
    const used = new Map();
    for (const row of rows) {
      const lot = lots.get(row.lotId);
      const count = remaining.get(row.lotId);
      requireValid(
        lot &&
          lot.at <= at &&
          lot.materialId === row.materialId &&
          Number.isSafeInteger(row.quantity) &&
          row.quantity > 0 &&
          count >= row.quantity,
      );
      remaining.set(row.lotId, count - row.quantity);
      const total = (used.get(row.materialId) ?? 0) + row.quantity;
      requireValid(Number.isSafeInteger(total));
      used.set(row.materialId, total);
    }
    return used;
  };
  // Aggregate requirements too: an optional flavour may use the same
  // material as a recipe ingredient. Preserve the actual historical lot IDs.
  const requireIngredients = (used, ingredients, flavour) => {
    const expected = new Map();
    for (const row of ingredients) {
      expected.set(row.materialId, (expected.get(row.materialId) ?? 0) + row.units);
    }
    if (flavour) expected.set(flavour.materialId, (expected.get(flavour.materialId) ?? 0) + 1);
    requireValid(same(Object.fromEntries(used), Object.fromEntries(expected)));
  };
  // Coordinates are audited as immutable event snapshots. Replay from the
  // visible legacy order, then preserve every non-target position. This also
  // makes a shifted/removed position a normal divergent-history conflict.
  const layouts = new Map();
  let plantingMode = 'auto';
  const activeIslandIds = (island) =>
    game.trees
      .filter((tree) => tree.island === island && treeStates.get(tree.id) === 'active')
      .map((tree) => tree.id);
  const auditLayout = (event, baselineIds, mode, required = false) => {
    if (event.layoutVersion === undefined && event.layout === undefined) {
      requireValid(!required);
      return;
    }
    requireValid(
      event.layoutVersion === MEADOW_LAYOUT_VERSION &&
        Array.isArray(event.layout) &&
        validIsland(event.island) &&
        islandBiome(event.island).id === 'meadow',
    );
    const expected = planMeadowLayout({
      activeIds: activeIslandIds(event.island),
      baselineIds,
      previous: layouts.get(event.island) ?? null,
      treeId: event.treeId,
      mode,
      target: event.target,
      seed: game.seed,
    });
    requireValid(same(event.layout, expected));
    layouts.set(event.island, expected);
  };
  let ordinal = 0,
    planned = 0;
  for (const [index, event] of game.events.entries()) {
    requireValid(timestamp(event.at, now));
    const hasLayout = ['tree', 'fusion', 'plant-position'].includes(event.type);
    requireValid(hasLayout || (event.layout === undefined && event.layoutVersion === undefined));
    const baselineIds = hasLayout ? activeIslandIds(event.island) : [];
    if (event.type === 'islands') {
      requireValid(
        planned === ordinal &&
          event.id.startsWith('study-progress:') &&
          eligible.has(event.id.slice(15)),
      );
      let last = index;
      while (game.events[last + 1]?.type === 'tree') last++;
      requireValid(last > index);
      planned = game.events[last].ordinal;
      requireValid(
        Number.isSafeInteger(planned) &&
          planned > ordinal &&
          event.first === Math.floor(ordinal / TREES_PER_ISLAND) + 1 &&
          event.count ===
            Math.floor(planned / TREES_PER_ISLAND) - Math.floor(ordinal / TREES_PER_ISLAND),
      );
    } else if (event.type === 'tree') {
      ordinal++;
      requireValid(
        event.ordinal === ordinal &&
          ordinal <= planned &&
          event.id === 'study-tree:' + ordinal &&
          event.island === Math.floor((ordinal - 1) / TREES_PER_ISLAND),
      );
      addTree(event, 'tree:milestone:' + ordinal);
      auditLayout(event, baselineIds, plantingMode === 'manual' ? 'hold' : 'auto');
      const start = growthMarker(event);
      if (start !== undefined) {
        requireValid(start === ordinal * TREE_MS);
        growthStarts.set(event.treeId, start);
      }
    } else if (event.type === 'fusion') {
      requireValid(
        Array.isArray(event.parentIds) &&
          event.parentIds.length === 2 &&
          event.parentIds[0] !== event.parentIds[1] &&
          event.parentIds.every(
            (id) => treeStates.get(id) === 'active' && trees.get(id).obtainedAt <= event.at,
          ),
      );
      const parents = event.parentIds.map((id) => trees.get(id).speciesId).sort();
      requireValid(
        CELESTIAL_FUSIONS.some(
          ([a, b, output]) => same([a, b].sort(), parents) && output === event.speciesId,
        ),
      );
      for (const id of event.parentIds) treeStates.set(id, 'fused');
      addTree(event, 'tree:fusion:' + event.id);
      auditLayout(event, baselineIds, plantingMode === 'manual' ? 'hold' : 'auto');
      if (event.constellationId !== undefined) {
        requireValid(
          event.speciesId === 'constellation-v' &&
            !constellations.has(event.constellationId) &&
            CELESTIAL_PATTERNS.some((row) => row.id === event.constellationId),
        );
        constellations.set(event.constellationId, event.at);
      }
    } else if (event.type === 'planting-mode') {
      requireValid(['auto', 'manual'].includes(event.mode) && event.mode !== plantingMode);
      plantingMode = event.mode;
    } else if (event.type === 'plant-position') {
      requireValid(
        ['auto', 'manual'].includes(event.mode) &&
          validIsland(event.island) &&
          treeStates.get(event.treeId) === 'active' &&
          trees.get(event.treeId).island === event.island &&
          trees.get(event.treeId).obtainedAt <= event.at,
      );
      auditLayout(event, baselineIds, event.mode, true);
    } else if (event.type === 'exercise') {
      requireValid(
        typeof event.sourceId === 'string' &&
          event.sourceId &&
          !sources.has(event.sourceId) &&
          validIsland(event.island),
      );
      sources.add(event.sourceId);
      if (event.animalId !== null) {
        const animal = animals.get(event.animalId);
        requireValid(
          animal &&
            animal.id === 'animal:' + event.sourceId &&
            !animalStates.has(animal.id) &&
            speciesCatalog.has(event.speciesId) &&
            animal.speciesId === event.speciesId &&
            VARIANTS.some((row) => row.id === event.variantId) &&
            animal.variantId === event.variantId &&
            animal.island === event.island &&
            animal.obtainedAt === event.at &&
            Number.isSafeInteger(animal.maxHp) &&
            animal.maxHp > 0 &&
            Number.isSafeInteger(animal.attack) &&
            animal.attack > 0,
        );
        animalStates.set(animal.id, { hp: animal.maxHp, status: 'active' });
        first(discoveries, animal.speciesId + ':' + animal.variantId, event.at);
      }
    } else if (event.type === 'harvest') {
      const tree = trees.get(event.treeId);
      requireValid(
        tree &&
          treeStates.get(tree.id) === 'active' &&
          tree.obtainedAt <= event.at &&
          Number.isSafeInteger(event.ordinal) &&
          event.ordinal > 0 &&
          event.ordinal <= ordinal &&
          !harvests.has(event.ordinal) &&
          event.island === tree.island &&
          treeCatalog.get(tree.speciesId)?.materialId === event.materialId &&
          event.quantity === 1,
      );
      const start = growthMarker(event);
      if (start !== undefined) {
        const previous = growthStarts.get(tree.id);
        requireValid(
          start >= lastHarvestGrowth &&
            start >= ordinal * TREE_MS &&
            (previous === undefined || start - previous >= GROWTH_DURATION_MS),
        );
        lastHarvestGrowth = start;
        growthStarts.set(tree.id, start);
      }
      // Historical unmarked harvest events remain valid; old clients never
      // emitted growth markers. Do not rewrite legitimately spent rights.
      harvests.add(event.ordinal);
      const lot = addLot(event, 'tree-lot:' + event.id, 'tree', tree.id);
      requireValid(lot.island === tree.island && lot.speciesId === tree.speciesId);
    } else if (event.type === 'collect') {
      const animal = animals.get(event.animalId);
      const state = animalStates.get(event.animalId);
      requireValid(
        animal &&
          state?.status === 'active' &&
          state.hp > 0 &&
          animal.obtainedAt <= event.at &&
          event.island === animal.island &&
          event.beforeHp === state.hp &&
          event.afterHp === Math.max(0, state.hp - MATERIAL_COLLECTION_STEP),
      );
      state.hp = event.afterHp;
      if (!state.hp) {
        const species = speciesCatalog.get(animal.speciesId);
        requireValid(
          [species.materialId, species.meatId, species.produceId]
            .filter(Boolean)
            .includes(event.materialId) && event.quantity === 1,
        );
        state.status =
          (species.food && event.materialId === species.materialId) ||
          event.materialId === species.meatId
            ? 'processed'
            : 'resting';
        const lot = addLot(event, 'animal-lot:' + event.id, 'animal', animal.id);
        requireValid(
          lot.island === animal.island &&
            lot.speciesId === animal.speciesId &&
            lot.variantId === animal.variantId,
        );
      } else requireValid(event.lotId === undefined);
    } else if (event.type === 'process') {
      const recipe = PROCESSING_RECIPES.find((row) => row.id === event.processingId);
      requireValid(
        recipe &&
          event.materialId === recipe.output.materialId &&
          event.quantity === recipe.output.units,
      );
      requireIngredients(consume(event.consumed, event.at), recipe.inputs, null);
      const lot = addLot(event, 'processed-lot:' + event.id, 'processing', event.id);
      requireValid(lot.processingId === event.processingId && same(lot.parentLots, event.consumed));
    } else if (event.type === 'cook') {
      const meal = meals.get(event.mealId);
      const recipe = GAME_RECIPES.find((row) => row.id === event.recipeId);
      const flavour =
        event.flavourId === null
          ? null
          : FANTASY_FLAVOURS.find((row) => row.materialId === event.flavourId);
      requireValid(
        meal &&
          meal.id === 'meal:' + event.id &&
          !mealIds.has(meal.id) &&
          meal.createdAt === event.at &&
          meal.recipeId === event.recipeId &&
          recipe &&
          (event.flavourId === null
            ? meal.fantasyFlavour === null
            : flavour &&
              same(meal.fantasyFlavour, {
                materialId: flavour.materialId,
                effect: flavour.effect,
              })),
      );
      requireIngredients(consume(meal.consumed, event.at), recipe.ingredients, flavour);
      mealIds.add(meal.id);
      first(recipeDiscoveries, meal.recipeId, event.at);
    } else requireValid(false);
  }
  requireValid(
    ordinal === planned &&
      ordinal === game.earnedTrees &&
      treeStates.size === trees.size &&
      animalStates.size === animals.size &&
      mealIds.size === meals.size &&
      remaining.size === lots.size,
  );
  for (const [id, tree] of trees)
    requireValid(treeStates.get(id) === tree.status && tree.growthStartMs === growthStarts.get(id));
  for (const [id, animal] of animals) {
    const state = animalStates.get(id);
    requireValid(state.hp === animal.hp && state.status === animal.status);
  }
  const inventory = new Map();
  for (const [id, lot] of lots) {
    requireValid(remaining.get(id) === lot.remaining);
    const count = (inventory.get(lot.materialId) ?? 0) + lot.remaining;
    requireValid(Number.isSafeInteger(count));
    inventory.set(lot.materialId, count);
  }
  for (const [key, expected] of Object.entries({
    inventory,
    discoveries,
    treeDiscoveries,
    materialDiscoveries,
    recipeDiscoveries,
    constellations,
  }))
    requireValid(same(game[key], Object.fromEntries(expected)));
}

function validateData(data, scope, now, qualificationIds) {
  requireValid(data && typeof data === 'object' && !Array.isArray(data));
  requireValid(Object.keys(data).every((key) => fields.includes(key)));
  unique(data.sessions, (row) => row.id);
  const check = emptyLedger();
  mergeBackup(
    check,
    { schema: 1, sessions: data.sessions, assessments: [] },
    qualificationIds,
    now,
  );
  const queue = data.groveStudyQueue ?? [];
  unique(queue, (row) => row.id);
  const entries = new Map(queue.map((row) => [row.id, row]));
  const sessions = new Map(check.sessions.map((row) => [row.id, row]));
  for (const entry of queue) {
    requireValid(
      timestamp(entry.start, now) &&
        timestamp(entry.end, now) &&
        entry.end > entry.start &&
        ['nexus', 'external'].includes(entry.mode),
    );
    // A corrected source may no longer match its original queue record, but only
    // a claimed entry may be skipped; importing it must not issue fresh credit.
    const row = sessions.get(entry.id);
    requireValid(row && row.mode === entry.mode);
  }
  if (data.grove) {
    const game = data.grove;
    requireValid(game.schema === 1 && Number.isSafeInteger(game.ms) && game.ms >= 0);
    unique(game.claimed, (id) => id);
    const claimed = new Set(game.claimed);
    let maximum = 0;
    const eligible = new Set();
    for (const id of claimed) {
      const entry = entries.get(id);
      requireValid(entry);
      const row = sessions.get(id);
      const duration = entry.end - entry.start;
      const matchesOriginal = (record) =>
        record.review === false && record.start === entry.start && record.end === entry.end;
      // Claiming also settles skipped queue entries. Only a non-review source
      // interval or its preserved revision can justify historical credit.
      if (
        duration <= 86_400_000 &&
        (matchesOriginal(row) || (row.revisions || []).some(matchesOriginal))
      ) {
        eligible.add(id);
        maximum += duration;
        requireValid(Number.isSafeInteger(maximum));
      }
    }
    requireValid(
      game.ms <= maximum && game.ecosystem?.earnedTrees === Math.floor(game.ms / TREE_MS),
    );
    const growthClock = game.ecosystem?.growthClockMs;
    requireValid(
      growthClock === undefined ||
        (Number.isSafeInteger(growthClock) && growthClock >= 0 && growthClock <= game.ms),
    );
    // Complete transfers only contain settled queue entries.
    requireValid(queue.every((entry) => claimed.has(entry.id)));
    validateEcosystem(game.ecosystem, scope, now, eligible);
    requireValid(
      game.ecosystem.events.filter((event) => event.type === 'tree').length ===
        game.ecosystem.earnedTrees,
    );
  } else requireValid(queue.length === 0);
  if (data.groveLog) {
    unique(data.groveLog.workouts, (row) => row.id);
    if (data.groveLog.archive)
      unique(data.groveLog.archive, (row) => [row.id, row.obtainedAt, row.speciesId].join('/'));
    if (data.groveLog.archivedSources) unique(data.groveLog.archivedSources, (id) => id);
    // The historical importer already validates dates, taxonomy, and source
    // sessions. Run it only in the disposable verification ledger.
    restoreGrove(check, data, scope, now);
  } else requireValid(!data.grove);
}

export async function createGroveBackup(ledger, scope, now, qualificationIds) {
  requireValid(typeof scope === 'string' && scope && scope !== 'grove-demo' && timestamp(now, now));
  if (ledger.active) throw Error('計測を停止してから森をバックアップしてください');
  const data = snapshot(ledger);
  validateData(data, scope, now, qualificationIds);
  const file = { format: FORMAT, version: VERSION, scope, createdAt: now, data };
  const result = { ...file, checksum: await fingerprint(file) };
  if (new TextEncoder().encode(JSON.stringify(result)).length > GROVE_BACKUP_LIMIT)
    throw Error('森のバックアップが50MBを超えています。分割対応が必要です。');
  return result;
}

export async function verifyGroveBackup(file, scope, now, qualificationIds) {
  requireValid(
    file?.format === FORMAT &&
      file.version === VERSION &&
      file.scope === scope &&
      scope !== 'grove-demo' &&
      timestamp(file.createdAt, now) &&
      typeof file.checksum === 'string',
  );
  if (file.checksum !== (await fingerprint(file)))
    throw Error('森のバックアップの照合値が一致しません');
  validateData(file.data, scope, file.createdAt, qualificationIds);
  return structuredClone(file.data);
}

function pristine(ledger) {
  if (
    ledger.groveStudyQueue !== undefined &&
    (!Array.isArray(ledger.groveStudyQueue) || ledger.groveStudyQueue.length)
  )
    return false;
  if (ledger.grove !== undefined) {
    const game = ledger.grove;
    if (
      game?.schema !== 1 ||
      game.ms !== 0 ||
      !same(game.claimed, []) ||
      !game.ecosystem ||
      !same(game.ecosystem, createEcosystem(game.ecosystem.scope, game.ecosystem.seed))
    )
      return false;
  }
  return ledger.groveLog === undefined || same(ledger.groveLog, emptyGrove());
}

// Call only with a verified payload, inside the account-scoped IDB transaction.
// No old or divergent state replaces a current forest. Existing non-forest
// ledger fields are never replaced; session transfer uses the existing importer.
export function restoreVerifiedGroveBackup(ledger, data, scope, now, qualificationIds) {
  if (ledger.active) throw Error('計測を停止してから完全復元してください');
  validateData(data, scope, now, qualificationIds);
  const current = snapshot(ledger);
  if (same(current, data)) return false;
  if (!pristine(ledger))
    throw Error('既存の森と異なるバックアップです。両方を保存し、競合を解決するまで復元しません。');
  const next = structuredClone(ledger);
  mergeBackup(next, { schema: 1, sessions: data.sessions, assessments: [] }, qualificationIds, now);
  // Additional current sessions could change derived tree history. Require the
  // exact confirmed record set rather than silently modifying either forest.
  requireValid(same(next.sessions, data.sessions));
  for (const key of fields.slice(1)) {
    if (Object.hasOwn(data, key)) next[key] = structuredClone(data[key]);
    else delete next[key];
  }
  for (const key of fields) {
    if (Object.hasOwn(next, key)) ledger[key] = next[key];
    else delete ledger[key];
  }
  return true;
}
