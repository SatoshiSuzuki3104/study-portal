const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../../frontend/study/grove-ecosystem.mjs');
const catalog = () => import('../../frontend/study/grove-catalog.mjs');
const at = Date.parse('2026-12-30T12:00:00+09:00');
const day = 86_400_000;
const scope = 'test-account';

function exercise(id, time = at, island = 0) {
  return { scope, id: 'exercise-' + id, sourceId: id, at: time, confirmed: true, island };
}

function collect(id, animalId, time = at + 1, confirmed = true) {
  return { scope, id: 'collect-' + id, animalId, at: time, confirmed };
}

test('all 30 biomes have unique species, materials and valid game stats and variants', async () => {
  const { BIOMES, SPECIES, VARIANTS, variantAppearance } = await catalog();
  assert.equal(BIOMES.length, 30);
  assert.equal(SPECIES.length, 92);
  assert.equal(new Set(BIOMES.map((biome) => biome.id)).size, BIOMES.length);
  assert.equal(new Set(SPECIES.map((row) => row.id)).size, SPECIES.length);
  assert.equal(new Set(SPECIES.map((row) => row.materialId)).size, SPECIES.length);
  assert.equal(
    VARIANTS.reduce((sum, row) => sum + row.weight, 0),
    100,
  );
  for (const biome of BIOMES) {
    assert.ok(biome.speciesIds.length);
    for (const id of biome.speciesIds) {
      const species = SPECIES.find((row) => row.id === id);
      assert.equal(species.biomeId, biome.id);
      assert.ok(species.maxHp > 0 && species.attack >= 0 && species.weight > 0);
      assert.ok(['walk', 'fly', 'swim'].includes(species.motion));
      assert.ok(species.materialName);
    }
    assert.match(variantAppearance(biome.id, 'special').color, /^#[0-9a-f]{6}$/i);
  }
  assert.equal(SPECIES.length * VARIANTS.length, 460);
});

test('island progression at 25, no regression, stable unique first 30 biomes', async () => {
  const core = await load();
  let state = core.createEcosystem(scope, 'seed');
  const advance = (id, earnedTrees) =>
    core.recordIslandProgress(state, { scope, id, at, earnedTrees }, at);
  state = advance('first', 24);
  assert.equal(core.unlockedIslandCount(state), 1);
  state = advance('second', 25);
  assert.equal(core.unlockedIslandCount(state), 2);
  assert.equal(core.islandBiome(1).id, 'desert');
  const same = advance('second', 100);
  assert.equal(same, state);
  assert.equal(advance('third', 0), state);
  state = advance('fourth', 725);
  assert.equal(core.unlockedIslandCount(state), 30);
  assert.equal(
    new Set(Array.from({ length: 30 }, (_, index) => core.islandBiome(index).id)).size,
    30,
  );
});

test('confirmed exercise uses stable source and respects unlock, scope, timestamp and global daily limit', async () => {
  const core = await load();
  const initial = core.createEcosystem(scope, 'seed');
  const event = exercise('a');
  assert.throws(() => core.rewardExerciseAnimal(initial, { ...event, confirmed: false }, at));
  assert.throws(() => core.rewardExerciseAnimal(initial, { ...event, scope: 'other' }, at));
  assert.throws(() => core.rewardExerciseAnimal(initial, { ...event, at: at + 1 }, at));
  assert.throws(() => core.rewardExerciseAnimal(initial, exercise('a', at, 1), at));
  let state = core.rewardExerciseAnimal(initial, event, at);
  assert.deepEqual(state, core.rewardExerciseAnimal(initial, event, at));
  assert.equal(initial.animals.length, 0);
  assert.equal(core.rewardExerciseAnimal(state, { ...event, id: 'changed' }, at), state);
  state = core.recordIslandProgress(state, { scope, id: 'unlock', at, earnedTrees: 25 }, at);
  state = core.rewardExerciseAnimal(state, exercise('b', at, 1), at);
  state = core.rewardExerciseAnimal(state, exercise('c', at, 0), at);
  state = core.rewardExerciseAnimal(state, exercise('d', at, 1), at);
  assert.equal(state.animals.length, 3);
  assert.equal(core.rewardExerciseAnimal(state, exercise('d', at + day, 1), at + day), state);
  state = core.rewardExerciseAnimal(state, exercise('e', at + day, 1), at + day);
  assert.equal(state.animals.length, 4);
  const { SPECIES } = await catalog();
  for (const animal of state.animals) {
    const species = SPECIES.find((row) => row.id === animal.speciesId);
    assert.equal(species.biomeId, core.islandBiome(animal.island).id);
    assert.equal(animal.hp, animal.maxHp);
    assert.ok(animal.attack >= species.attack);
  }
});

// Find synthetic workout IDs for desired species without actually applying rejected
// trials to the game state. This exercises real catalog/draw logic.
function findReward(core, state, speciesId, time, prefix = 'fixture') {
  for (let index = 0; index < 1000; index++) {
    const next = core.rewardExerciseAnimal(state, exercise(prefix + '-' + index, time), time);
    if (next.animals.at(-1)?.speciesId === speciesId && next.animals.length > state.animals.length)
      return next;
  }
  throw Error('No synthetic reward matched');
}

test('HP zero gives one material only, persists unique color discovery and stays non-food', async () => {
  const core = await load();
  let state = findReward(core, core.createEcosystem(scope, 'seed'), 'rabbit', at);
  const original = state.animals[0];
  const materialId = 'animal-rabbit';
  let count = 0;
  while (state.animals[0].hp > 0) {
    const event = collect('step-' + count++, original.id);
    const previous = state;
    state = core.collectAnimalMaterial(state, event, at + 1);
    assert.equal(core.collectAnimalMaterial(state, event, at + 1), state);
    assert.ok(previous.animals[0].hp > state.animals[0].hp);
    if (state.animals[0].hp > 0) assert.equal(state.inventory[materialId], undefined);
  }
  assert.equal(state.animals[0].hp, 0);
  assert.equal(state.animals[0].status, 'resting');
  assert.equal(state.inventory[materialId], 1);
  assert.equal(state.discoveries[original.speciesId + ':' + original.variantId], at);
  assert.throws(() => core.collectAnimalMaterial(state, collect('new', original.id), at + 1));
  assert.equal(state.inventory[materialId], 1);
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
  assert.deepEqual(core.ecosystemDay(state, '2026-12-30').materials, [
    { id: materialId, quantity: 1 },
  ]);
});

test('food processing keeps four active animals and requires confirmation at the final HP step', async () => {
  const core = await load();
  let state = core.createEcosystem(scope, 'seed');
  for (let index = 0; index < 5; index++) {
    state = findReward(core, state, 'chicken', at + index * day, 'farm-' + index);
    if (index < 4)
      assert.throws(
        () =>
          core.collectAnimalMaterial(
            state,
            collect('attempt-' + index, state.animals[0].id, at + index * day),
            at + index * day,
          ),
        /5匹/,
      );
  }
  const time = at + 4 * day;
  const id = state.animals[0].id;
  let index = 0;
  while (state.animals[0].hp > core.MATERIAL_COLLECTION_STEP) {
    state = core.collectAnimalMaterial(state, collect('farm-' + index++, id, time), time);
  }
  const final = collect('farm-final', id, time, false);
  assert.throws(() => core.collectAnimalMaterial(state, final, time), /確認/);
  state = core.collectAnimalMaterial(state, { ...final, confirmed: true }, time);
  assert.equal(state.animals[0].status, 'processed');
  assert.equal(state.animals.filter((animal) => animal.status === 'active').length, 4);
  assert.equal(state.inventory['animal-chicken'], 1);
  assert.throws(
    () =>
      core.collectAnimalMaterial(state, collect('second-animal', state.animals[1].id, time), time),
    /5匹/,
  );
});

test('diary honors the 4 AM JST boundary and excludes capped rewards', async () => {
  const core = await load();
  const morning = Date.parse('2026-12-31T03:59:00+09:00');
  let state = core.createEcosystem(scope, 'seed');
  for (let index = 0; index < 4; index++)
    state = core.rewardExerciseAnimal(state, exercise('morning-' + index, morning), morning);
  assert.equal(core.ecosystemDay(state, '2026-12-30').animalsReceived, 3);
  assert.equal(core.ecosystemDay(state, '2026-12-31').animalsReceived, 0);
  assert.equal(core.ecosystemDay(state, '2026-12-31', 0).animalsReceived, 3);
});

test('all biome and season pools total 1000 with 0.1% mythic seed and native exclusivity', async () => {
  const { BIOMES } = await catalog();
  const { TREE_SPECIES, treeCandidates, seasonForMonth, CELESTIAL_FUSIONS, CELESTIAL_PATTERNS } =
    await import('../../frontend/study/grove-tree-catalog.mjs');
  assert.equal(new Set(TREE_SPECIES.map((tree) => tree.id)).size, TREE_SPECIES.length);
  assert.equal(TREE_SPECIES.length, 247);
  assert.deepEqual([2, 3, 6, 9, 12].map(seasonForMonth), [
    'winter',
    'spring',
    'summer',
    'autumn',
    'winter',
  ]);
  for (const biome of BIOMES) {
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      const pool = treeCandidates(biome.id, season);
      assert.equal(
        pool.reduce((sum, tree) => sum + tree.weight, 0),
        1000,
      );
      assert.equal(pool.find((tree) => tree.id === 'constellation-seed').weight, 1);
      assert.equal(pool.filter((tree) => tree.biomeId).length, 1);
      assert.ok(pool.every((tree) => !tree.biomeId || tree.biomeId === biome.id));
      assert.ok(pool.every((tree) => !tree.season || tree.season === season));
    }
  }
  for (const recipe of CELESTIAL_FUSIONS)
    assert.ok(recipe.every((id) => TREE_SPECIES.some((tree) => tree.id === id)));
  assert.equal(CELESTIAL_PATTERNS.length, 15);
  assert.equal(CELESTIAL_PATTERNS.filter((pattern) => pattern.kind === 'asterism').length, 1);
  assert.ok(
    CELESTIAL_PATTERNS.every((pattern) =>
      pattern.points.every(
        (point) => point.length === 2 && point.every((value) => value >= 0 && value <= 100),
      ),
    ),
  );
});

test('tree reward is claimable once per confirmed ordinal and cannot reroll by moving islands', async () => {
  const core = await load();
  const initial = core.createEcosystem(scope, 'seed');
  const event = { scope, id: 'plant1', at, ordinal: 1, island: 0, confirmed: true };
  assert.throws(() => core.rewardStudyTree(initial, event, at));
  let state = core.recordIslandProgress(initial, { scope, id: 'earned', at, earnedTrees: 25 }, at);
  assert.throws(() => core.rewardStudyTree(state, { ...event, confirmed: false }, at));
  const next = core.rewardStudyTree(state, event, at);
  assert.deepEqual(core.rewardStudyTree(state, event, at), next);
  assert.equal(core.rewardStudyTree(next, { ...event, id: 'other', island: 1 }, at), next);
  assert.equal(next.trees.length, 1);
  for (let ordinal = 2; ordinal <= 25; ordinal++)
    state = core.rewardStudyTree(state, { ...event, id: 'plant-' + ordinal, ordinal }, at);
  assert.equal(state.trees.length, 24);
  state = core.rewardStudyTree(state, event, at);
  assert.equal(state.trees.length, 25);
  state = core.recordIslandProgress(state, { scope, id: 'earned2', at, earnedTrees: 26 }, at);
  assert.throws(
    () => core.rewardStudyTree(state, { ...event, id: 'plant26', ordinal: 26 }, at),
    /満員/,
  );
  state = core.rewardStudyTree(state, { ...event, id: 'plant26', ordinal: 26, island: 1 }, at);
  assert.equal(state.trees.length, 26);
});

test('celestial fusion consumes two distinct active trees and awards a unique pattern only at final tier', async () => {
  const core = await load();
  const { CELESTIAL_PATTERNS } = await import('../../frontend/study/grove-tree-catalog.mjs');
  let state = core.createEcosystem(scope, 'seed');
  // Synthetic high-tier fixture: avoids issuing thousands of artificial study rewards.
  state.trees = Array.from({ length: 32 }, (_, index) => ({
    id: 'fixture-' + index,
    speciesId: 'constellation-seed',
    island: index < 16 ? 0 : 1,
    obtainedAt: at,
    status: 'active',
  }));
  state.earnedTrees = 50;
  const before = structuredClone(state);
  const fuse = (id, leftId, rightId, island = 0) => ({
    scope,
    id,
    at,
    leftId,
    rightId,
    island,
    confirmed: true,
  });
  assert.throws(() => core.fuseCelestialTrees(state, fuse('same', 'fixture-1', 'fixture-1'), at));
  let parents = state.trees.map((tree) => tree.id);
  let number = 0;
  while (parents.length > 1) {
    const results = [];
    for (let index = 0; index < parents.length; index += 2) {
      const event = fuse(
        'fuse-' + number++,
        parents[index],
        parents[index + 1],
        index >= parents.length / 2 ? 1 : 0,
      );
      state = core.fuseCelestialTrees(state, event, at);
      assert.equal(core.fuseCelestialTrees(state, event, at), state);
      results.push(state.trees.at(-1).id);
    }
    parents = results;
    if (parents.length > 1) assert.equal(Object.keys(state.constellations).length, 0);
  }
  assert.equal(before.trees.filter((tree) => tree.status === 'active').length, 32);
  assert.equal(state.trees.filter((tree) => tree.status === 'active').length, 1);
  assert.equal(state.trees.at(-1).speciesId, 'constellation-v');
  assert.equal(Object.keys(state.constellations).length, 1);
  assert.equal(state.earnedTrees, 50);
  assert.throws(() => core.fuseCelestialTrees(state, fuse('reuse', 'fixture-0', 'fixture-1'), at));
  assert.equal(core.nightConstellations(state, Date.parse('2026-12-30T17:59:00+09:00')).length, 0);
  const night = core.nightConstellations(state, Date.parse('2026-12-30T18:00:00+09:00'));
  assert.equal(night.length, 1);
  assert.equal(night[0].id, Object.keys(state.constellations)[0]);
  assert.equal(core.nightConstellations(state, Date.parse('2026-12-31T06:00:00+09:00')).length, 0);
  assert.deepEqual(core.ecosystemDay(state, '2026-12-30').constellations, [night[0].id]);
  // After completing the entire catalog, another final tier cannot duplicate a pattern.
  state.constellations = Object.fromEntries(CELESTIAL_PATTERNS.map((pattern) => [pattern.id, at]));
  state.trees.push(
    { id: 'extra1', speciesId: 'constellation-iv', island: 0, obtainedAt: at, status: 'active' },
    { id: 'extra2', speciesId: 'constellation-iv', island: 0, obtainedAt: at, status: 'active' },
  );
  state = core.fuseCelestialTrees(state, fuse('extra', 'extra1', 'extra2'), at);
  assert.equal(Object.keys(state.constellations).length, CELESTIAL_PATTERNS.length);
  assert.equal(state.events.at(-1).constellationId, undefined);
});

test('real recipes have complete ingredient sources, real quantities and no fantasy ingredients', async () => {
  const { PANTRY_TREES, REAL_INGREDIENTS, RECIPES, FANTASY_FLAVOURS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const { SPECIES } = await catalog();
  const sources = new Set([
    ...TREE_SPECIES.map((row) => row.materialId),
    ...SPECIES.flatMap((row) => [row.materialId, row.meatId]),
  ]);
  const real = new Set(REAL_INGREDIENTS.map((row) => row.id));
  const fantasy = new Set(FANTASY_FLAVOURS.map((row) => row.materialId));
  assert.equal(PANTRY_TREES.length, 191);
  assert.equal(PANTRY_TREES.filter((row) => !row.id.startsWith('pantry-workshop-raw-')).length, 48);
  assert.equal(
    PANTRY_TREES.filter(
      (row) => row.category === 'seasoning' && !row.id.startsWith('pantry-workshop-raw-'),
    ).length,
    27,
  );
  assert.equal(RECIPES.length, 50);
  assert.equal(new Set(RECIPES.map((r) => r.id)).size, RECIPES.length);
  for (const species of SPECIES.filter((s) => s.food || s.meatId))
    assert.ok(
      RECIPES.some((r) =>
        r.ingredients.some((item) => item.materialId === (species.meatId || species.materialId)),
      ),
    );
  for (const recipe of RECIPES) {
    assert.ok(recipe.steps.length >= 3);
    assert.equal(recipe.servings, 2);
    assert.equal(
      new Set(recipe.ingredients.map((row) => row.materialId)).size,
      recipe.ingredients.length,
    );
    for (const ingredient of recipe.ingredients) {
      assert.ok(ingredient.amount && Number.isInteger(ingredient.units) && ingredient.units > 0);
      assert.ok(sources.has(ingredient.materialId) && real.has(ingredient.materialId));
      assert.ok(!fantasy.has(ingredient.materialId));
    }
  }
  for (const materialId of fantasy) assert.ok(sources.has(materialId) && !real.has(materialId));
});

test('harvest uses a single milestone credit, preserves source/time, respects season and no reroll', async () => {
  const core = await load();
  const base = core.createEcosystem(scope, 'seed');
  // Synthetic eligibility and stable tree fixture; the timer adapter will supply real milestones.
  base.earnedTrees = 4;
  base.trees = [
    { id: 'salt', speciesId: 'pantry-salt', island: 0, obtainedAt: at, status: 'active' },
    { id: 'bamboo', speciesId: 'spring-bamboo', island: 0, obtainedAt: at, status: 'active' },
  ];
  base.events = [1, 2].map((ordinal) => ({ type: 'tree', id: 'reward-' + ordinal, at, ordinal }));
  const event = { scope, id: 'harvest1', at: at + 1, ordinal: 1, treeId: 'salt' };
  const state = core.harvestTree(base, event, at + 1);
  assert.equal(state.inventory['ingredient-salt'], 1);
  assert.deepEqual(state.lots[0], {
    id: 'tree-lot:harvest1',
    at: at + 1,
    sourceType: 'tree',
    sourceId: 'salt',
    island: 0,
    speciesId: 'pantry-salt',
    rarity: 'common',
    materialId: 'ingredient-salt',
    quantity: 1,
    remaining: 1,
  });
  assert.equal(
    core.harvestTree(state, { ...event, id: 'new-id', treeId: 'bamboo' }, at + 1),
    state,
  );
  assert.throws(
    () =>
      core.harvestTree(state, { ...event, id: 'harvest2', ordinal: 2, treeId: 'bamboo' }, at + 1),
    /季節/,
  );
  assert.throws(() => core.harvestTree(state, { ...event, id: 'harvest3', ordinal: 3 }, at + 1));
  assert.equal(
    core.ecosystemHistory(state, { type: 'harvest', materialId: 'ingredient-salt' }).length,
    1,
  );
  assert.equal(core.ecosystemDay(state, '2026-12-30').materials[0].id, 'ingredient-salt');
});

test('selected real recipe checks stock, consumes oldest lots and records dated completed meal/optional fantasy decoration', async () => {
  const core = await load();
  const { RECIPES } = await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const recipe = RECIPES.find((row) => row.id === 'omelet');
  const initial = core.createEcosystem(scope, 'seed');
  const event = {
    scope,
    id: 'meal1',
    at: at + 500,
    recipeId: recipe.id,
    confirmed: true,
    flavourId: 'tree-material-star-tree',
  };
  assert.ok(core.recipeChecklist(initial, recipe.id).every((row) => !row.ready));
  assert.throws(() => core.cookRecipe(initial, event, at + 500), /不足/);
  // Synthetic acquired ingredient lots, including two timestamps for the same egg material.
  for (const ingredient of recipe.ingredients) {
    const extra = ingredient.materialId === 'ingredient-egg' ? 1 : 0;
    initial.inventory[ingredient.materialId] = ingredient.units + extra;
    initial.lots.push({
      id: 'old-' + ingredient.materialId,
      materialId: ingredient.materialId,
      at,
      quantity: ingredient.units,
      remaining: ingredient.units,
      sourceType: 'tree',
      sourceId: 'fixture',
      island: 0,
    });
    if (extra)
      initial.lots.push({
        id: 'new-egg',
        materialId: ingredient.materialId,
        at: at + 100,
        quantity: extra,
        remaining: extra,
        sourceType: 'tree',
        sourceId: 'fixture2',
        island: 0,
      });
  }
  assert.ok(core.recipeChecklist(initial, recipe.id).every((row) => row.ready));
  assert.throws(() => core.cookRecipe(initial, event, at + 500), /不足/);
  assert.equal(initial.inventory['ingredient-egg'], 3);
  initial.inventory[event.flavourId] = 1;
  initial.lots.push({
    id: 'flair-lot',
    materialId: event.flavourId,
    at,
    quantity: 1,
    remaining: 1,
    sourceType: 'tree',
    sourceId: 'star-tree-fixture',
    island: 3,
  });
  const next = core.cookRecipe(initial, event, at + 500);
  assert.equal(next.inventory['ingredient-egg'], 1);
  assert.equal(next.lots.find((lot) => lot.id === 'old-ingredient-egg').remaining, 0);
  assert.equal(next.lots.find((lot) => lot.id === 'new-egg').remaining, 1);
  assert.equal(next.meals[0].createdAt, event.at);
  assert.equal(next.meals[0].fantasyFlavour.effect, 'gold-sparkle');
  assert.ok(next.meals[0].consumed.some((row) => row.lotId === 'flair-lot'));
  assert.equal(next.recipeDiscoveries.omelet, event.at);
  assert.equal(core.cookRecipe(next, event, at + 500), next);
  assert.equal(core.ecosystemDay(next, '2026-12-30').meals[0], next.meals[0].id);
  assert.equal(core.ecosystemHistory(next, { type: 'cook', from: at, to: at + 500 }).length, 1);
  assert.throws(() =>
    core.cookRecipe(initial, { ...event, id: 'invalid', flavourId: 'ingredient-salt' }, at + 500),
  );
  assert.equal(initial.meals.length, 0);
});

test('real timer queue claims only explicitly finalized eligible sessions, once, and demo is isolated', async () => {
  const core = await load();
  const adapter = await import('../../frontend/study/grove-mvp.mjs');
  const { emptyLedger, startSession, finishSession } =
    await import('../../frontend/study/roadmap-core.mjs');
  const ledger = emptyLedger();
  startSession(ledger, {
    id: 'timer',
    qualification: 'met',
    mode: 'external',
    now: at - 25 * 60_000,
    owner: 'tab',
  });
  finishSession(ledger, 'timer', at);
  assert.equal(adapter.enqueueGroveStudy(ledger, 'timer'), true);
  assert.equal(adapter.enqueueGroveStudy(ledger, 'timer'), false);
  ledger.sessions.push({ id: 'manual', mode: 'manual', start: at, end: at + 25 * 60_000 });
  assert.equal(adapter.enqueueGroveStudy(ledger, 'manual'), false);
  const game = adapter.claimGroveStudy(ledger, scope, 'seed', at);
  assert.equal(game.ms, 25 * 60_000);
  assert.equal(game.ecosystem.trees.length, 1);
  assert.equal(adapter.claimGroveStudy(ledger, scope, 'seed', at).ecosystem.trees.length, 1);
  const demo = adapter.createGroveDemo(at);
  assert.notEqual(demo.scope, game.ecosystem.scope);
  assert.equal(adapter.availableHarvestOrdinals(demo).length, 20);
  assert.equal(game.ecosystem.earnedTrees, 1);
  assert.throws(() => adapter.claimGroveStudy(ledger, 'other', 'seed', at));
});

test('three harvested tomatoes create one ketchup and a real-provenance omurice', async () => {
  const core = await load();
  const { createGroveDemo, availableHarvestOrdinals } =
    await import('../../frontend/study/grove-mvp.mjs');
  let state = createGroveDemo(at);
  const demoScope = state.scope;
  const tomato = state.trees.find((row) => row.speciesId === 'pantry-tomato');
  let index = 0;
  const harvest = (tree) => {
    state = core.harvestTree(
      state,
      {
        scope: demoScope,
        id: 'harvest-' + index++,
        at,
        treeId: tree.id,
        ordinal: availableHarvestOrdinals(state)[0],
      },
      at,
    );
  };
  const process = {
    scope: demoScope,
    id: 'ketchup',
    at,
    processingId: 'tomato-ketchup',
    confirmed: true,
  };
  assert.throws(() => core.processMaterial(state, process, at), /不足/);
  for (let i = 0; i < 3; i++) harvest(tomato);
  state = core.processMaterial(state, process, at);
  assert.equal(state.inventory['ingredient-tomato'], 0);
  assert.equal(state.inventory['ingredient-ketchup'], 1);
  assert.equal(
    state.lots.find((row) => row.materialId === 'ingredient-ketchup').parentLots.length,
    3,
  );
  assert.equal(core.processMaterial(state, process, at), state);
  for (const id of [
    'pantry-egg',
    'pantry-egg',
    'pantry-rice',
    'pantry-water',
    'pantry-oil',
    'pantry-salt',
    'star-tree',
  ]) {
    harvest(state.trees.find((row) => row.speciesId === id));
  }
  assert.ok(core.recipeChecklist(state, 'omurice').every((row) => row.ready));
  state = core.cookRecipe(
    state,
    {
      scope: demoScope,
      id: 'omurice',
      at,
      recipeId: 'omurice',
      confirmed: true,
      flavourId: 'tree-material-star-tree',
    },
    at,
  );
  assert.equal(state.meals.length, 1);
  assert.equal(state.inventory['ingredient-ketchup'], 0);
  assert.ok(state.meals[0].consumed.some((row) => row.lotId === 'processed-lot:ketchup'));
  assert.equal(state.meals[0].createdAt, at);
});

test('exploration room timestamps and automatic harvest stay within the current room and credits', async () => {
  const { createGroveDemo, availableHarvestOrdinals } =
    await import('../../frontend/study/grove-mvp.mjs');
  const { harvestRoom, roomTimestamp } = await import('../../frontend/study/grove-explore.mjs');
  const now = Date.UTC(2026, 11, 30, 3);
  const state = createGroveDemo(now);
  assert.equal(roomTimestamp(state, 4).at, now);
  const event = { id: 'auto-room-test', scope: state.scope, at: now, island: 1, confirmed: true };
  const next = harvestRoom(state, event, now);
  assert.equal(availableHarvestOrdinals(next).length, 17);
  assert.equal(availableHarvestOrdinals(state).length, 20);
  const collected = next.events.filter((row) => row.id.startsWith('auto-room-test:auto:'));
  assert.equal(collected.length, 3);
  assert.ok(collected.every((row) => row.island === 1));
  assert.equal(harvestRoom(next, event, now), next);
  assert.throws(() => harvestRoom(state, { ...event, island: 99 }, now));
});

test('stage addresses preserve legacy islands, isolate floors and reject noncanonical IDs', async () => {
  const core = await load();
  const { BIOMES } = await catalog();
  const state = core.createEcosystem(scope, 'stage-seed');
  state.earnedTrees = 750;
  const ids = new Set();
  for (const floor of core.GROVE_FLOORS)
    for (const biome of BIOMES) ids.add(core.groveStageId(floor, biome.id));
  assert.equal(ids.size, 360);
  for (let island = 0; island < 31; island++) {
    const id = core.legacyStageId(island);
    assert.equal(id, 'ground:' + BIOMES[island % 30].id + ':' + Math.floor(island / 30));
    assert.equal(core.resolveGroveStage(state, scope, id).island, island);
  }
  assert.equal(core.resolveGroveStage(state, scope, 'ground:desert:1').unlocked, false);
  assert.equal(core.resolveGroveStage(state, scope, 'b02:meadow:0').unlocked, false);
  assert.equal(core.resolveGroveStage(state, scope, 'b05:meadow:0').unlocked, false);
  for (const invalid of ['ground:meadow:00', 'b12:meadow:0', 'b02:other:0', 'ground:meadow:-1'])
    assert.throws(() => core.resolveGroveStage(state, scope, invalid));
  assert.throws(() => core.resolveGroveStage(state, 'other', 'ground:meadow:0'));
});

test('scoped stage layout migration only adds metadata, preserving legacy rewards and history', async () => {
  const core = await load();
  const adapter = await import('../../frontend/study/grove-mvp.mjs');
  const { emptyLedger } = await import('../../frontend/study/roadmap-core.mjs');
  const ledger = emptyLedger();
  const old = core.createEcosystem(scope, 'stage-seed');
  delete old.stageLayout;
  old.earnedTrees = 1;
  const event = { scope, id: 'study-tree:1', at, ordinal: 1, island: 0, confirmed: true };
  const ecosystem = core.rewardStudyTree(old, event, at);
  ledger.grove = { schema: 1, ms: 25 * 60_000, claimed: ['old-session'], ecosystem };
  const before = structuredClone(ledger.grove);
  const migrated = adapter.claimGroveStudy(ledger, scope, 'unused-seed', at);
  assert.deepEqual(migrated.ecosystem.stageLayout, { version: 1, scope });
  assert.deepEqual(
    { ...migrated.ecosystem, stageLayout: undefined, growthClockMs: undefined },
    {
      ...before.ecosystem,
      stageLayout: undefined,
      growthClockMs: undefined,
    },
  );
  assert.equal(migrated.ecosystem.growthClockMs, 25 * 60_000);
  assert.equal(core.treeGrowth(migrated.ecosystem, ecosystem.trees[0]).mature, true);
  assert.equal(adapter.availableHarvestOrdinals(migrated.ecosystem).length, 1);
  assert.deepEqual(adapter.claimGroveStudy(ledger, scope, 'unused-seed', at), migrated);
  assert.deepEqual(JSON.parse(JSON.stringify(migrated)), migrated);
  const unknown = structuredClone(migrated);
  unknown.ecosystem.stageLayout.version = 2;
  ledger.grove = unknown;
  assert.throws(() => adapter.claimGroveStudy(ledger, scope, 'unused-seed', at));
  assert.equal(ledger.grove, unknown);
  assert.throws(() => core.rewardStudyTree(unknown.ecosystem, event, at));
  const foreign = structuredClone(migrated.ecosystem);
  foreign.stageLayout.scope = 'other-account';
  assert.throws(() => core.ensureStageLayout(foreign, scope));
  const demo = adapter.createGroveDemo(at);
  assert.notEqual(demo.stageLayout.scope, scope);
});

test('protected fennec and separate meat lots for rabbit and camel', async () => {
  const core = await load();
  const fixture = findReward(core, core.createEcosystem(scope, 'seed'), 'rabbit', at);
  for (const speciesId of ['fennec', 'rabbit', 'camel']) {
    let state = structuredClone(fixture);
    state.animals = Array.from({ length: 5 }, (_, i) => ({
      ...fixture.animals[0],
      speciesId,
      id: 'sample-' + i,
      hp: 1,
    }));
    const event = { ...collect('meat', 'sample-0'), processMeat: true };
    if (speciesId === 'fennec') {
      for (const processMeat of [true, false])
        assert.throws(
          () => core.collectAnimalMaterial(state, { ...event, processMeat }, at + 1),
          /観察/,
        );
      continue;
    }
    assert.throws(
      () => core.collectAnimalMaterial(state, { ...event, confirmed: false }, at + 1),
      /確認/,
    );
    state = core.collectAnimalMaterial(state, event, at + 1);
    assert.equal(state.inventory['animal-' + speciesId + '-meat'], 1);
    assert.equal(state.inventory['animal-' + speciesId], undefined);
    assert.equal(state.animals[0].status, 'processed');
  }
});

test('every species has a clear path on a full island', async () => {
  const { animalTrail, forestPlots, animalScale } =
    await import('../../frontend/study/grove-scene.mjs');
  assert.ok(
    animalScale('fennec') < animalScale('rabbit') && animalScale('rabbit') < animalScale('camel'),
  );
  for (const species of (await catalog()).SPECIES) {
    const entries = forestPlots(species.biomeId).map((cell) => ({ cell }));
    const path = animalTrail(species.biomeId, species, 0, entries);
    assert.ok(path, species.id);
    const { start, length, y, size } = path;
    for (const { cell } of entries)
      assert.ok(
        y < cell.y - 190 * cell.size ||
          y - 80 * size > cell.y + 6 ||
          start + length + 42 * size <= cell.x - 94 * cell.size + 0.001 ||
          start - 42 * size >= cell.x + 94 * cell.size - 0.001,
        species.id,
      );
  }
});

test('every breeding pair previews and produces one distinct tree in either order without new credits', async () => {
  const { CELESTIAL_FUSIONS } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const { fusionResult } = await import('../../frontend/study/grove-scene.mjs');
  const core = await load();
  assert.equal(new Set(CELESTIAL_FUSIONS.map((row) => row[2])).size, 15);
  for (const [a, b, expected] of CELESTIAL_FUSIONS) {
    const state = core.createEcosystem(scope, 'breeding');
    state.trees = [a, b].map((speciesId, index) => ({
      speciesId,
      id: 'parent' + index,
      island: 0,
      status: 'active',
      obtainedAt: at,
    }));
    for (const [left, right] of [state.trees, [...state.trees].reverse()]) {
      assert.equal(fusionResult(left, right).id, expected);
      const event = {
        id: 'breed',
        at,
        scope,
        island: 0,
        confirmed: true,
        leftId: left.id,
        rightId: right.id,
      };
      const next = core.fuseCelestialTrees(state, event, at);
      assert.equal(next.trees.at(-1).speciesId, expected);
      assert.equal(next.trees.filter((t) => t.status === 'active').length, 1);
      assert.equal(next.earnedTrees, state.earnedTrees);
      assert.equal(core.fuseCelestialTrees(next, event, at), next);
    }
  }
});

test('each recipe spends the exact inventory once, including autumn chestnuts', async () => {
  const { RECIPES } = await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const core = await load();
  for (const recipe of RECIPES) {
    const state = core.createEcosystem(scope, 'recipe');
    const event = { scope, id: 'cook', at, recipeId: recipe.id, confirmed: true };
    assert.throws(() => core.cookRecipe(state, event, at), /材料/);
    for (const { materialId, units } of recipe.ingredients) {
      state.inventory[materialId] = units;
      state.lots.push({ id: materialId, materialId, quantity: units, remaining: units, at });
    }
    const done = core.cookRecipe(state, event, at);
    assert.equal(done.meals.length, 1);
    assert.equal(done.recipeDiscoveries[recipe.id], at);
    assert.ok(done.lots.every((lot) => lot.remaining === 0));
    assert.ok(Object.values(done.inventory).every((q) => q === 0));
    assert.equal(core.cookRecipe(done, event, at), done);
  }
});

test('local crops retain every pantry ingredient within the 40 percent share', async () => {
  const { treeCandidates, localCrops } =
    await import('../../frontend/study/grove-tree-catalog.mjs');
  const { PANTRY_TREES } = await import('../../frontend/study/grove-cuisine-catalog.mjs');
  for (const { id } of (await catalog()).BIOMES) {
    const crops = localCrops(id);
    assert.equal(crops.length, 2, id);
    const pool = treeCandidates(id, 'spring').filter((tree) => tree.id.startsWith('pantry-'));
    assert.equal(pool.length, PANTRY_TREES.length);
    assert.equal(
      pool.reduce((n, t) => n + t.weight, 0),
      400,
    );
    for (const crop of crops) assert.equal(pool.find((t) => t.id === crop.id).weight, 80);
  }
});
test('one chicken or cow can yield cooking ingredients once without processing', async () => {
  const core = await load();
  for (const [species, material] of [
    ['chicken', 'ingredient-egg'],
    ['cow', 'ingredient-milk'],
    ['rabbit', null],
  ]) {
    let state = findReward(core, core.createEcosystem(scope, 'seed'), species, at);
    const id = state.animals[0].id;
    let event;
    for (let i = 0; state.animals[0].hp > 0; i++) {
      event = { ...collect('produce-' + i, id), collectProduce: true };
      if (!material) {
        assert.throws(() => core.collectAnimalMaterial(state, event, at + 1), /採取できません/);
        break;
      }
      state = core.collectAnimalMaterial(state, event, at + 1);
    }
    if (!material) continue;
    assert.equal(state.inventory[material], 1);
    assert.equal(state.animals[0].status, 'resting');
    assert.equal(state.lots[0].sourceId, id);
    assert.equal(core.collectAnimalMaterial(state, event, at + 1), state);
    assert.throws(
      () => core.collectAnimalMaterial(state, { ...event, id: 'duplicate' }, at + 1),
      /採取済み/,
    );
  }
});

test('fantasy dishes remain separate and consume the exact magical materials once', async () => {
  const core = await load();
  const { RECIPES, FANTASY_RECIPES, GAME_RECIPES, FANTASY_FLAVOURS, WORKSHOP_MEALS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { KITCHEN_RECIPES } = await import('../../frontend/study/grove-kitchen-catalog.mjs');
  const { gameRecipeArtFor } = await import('../../frontend/study/grove-recipe-art.mjs');
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  assert.equal(FANTASY_RECIPES.length, 1);
  const [recipe] = FANTASY_RECIPES;
  assert.equal(GAME_RECIPES.length, RECIPES.length + 1 + WORKSHOP_MEALS.length);
  assert.ok(!RECIPES.some((row) => row.id === recipe.id));
  assert.ok(!KITCHEN_RECIPES.some((row) => row.id === recipe.id || row.gameRecipeId === recipe.id));
  const art = gameRecipeArtFor(recipe.id);
  assert.equal(art.image, recipe.illustration);
  assert.ok(art.generated && art.standalone);
  const initial = core.createEcosystem(scope, 'seed');
  const event = { id: 'fantasy-meal', scope, at, recipeId: recipe.id, confirmed: true };
  assert.throws(() => core.cookRecipe(initial, event, at), /不足/);
  for (const row of recipe.ingredients) {
    assert.ok(FANTASY_FLAVOURS.some((flavour) => flavour.materialId === row.materialId));
    assert.ok(TREE_SPECIES.some((tree) => tree.materialId === row.materialId));
    initial.inventory[row.materialId] = row.units;
    initial.lots.push({
      id: 'lot-' + row.materialId,
      materialId: row.materialId,
      at,
      quantity: row.units,
      remaining: row.units,
      sourceType: 'tree',
      sourceId: 'fixture',
      island: 0,
    });
  }
  const before = structuredClone(initial);
  const checklist = core.recipeChecklist(initial, recipe.id);
  assert.deepEqual(
    checklist.map((row) => row.name),
    ['星糖', '月光蜜', '青光の実'],
  );
  assert.ok(checklist.every((row) => row.ready));
  const next = core.cookRecipe(initial, event, at);
  assert.deepEqual(initial, before);
  assert.equal(next.meals[0].recipeId, recipe.id);
  assert.equal(next.recipeDiscoveries[recipe.id], at);
  assert.equal(next.meals[0].fantasyFlavour, null);
  assert.ok(recipe.ingredients.every((row) => next.inventory[row.materialId] === 0));
  assert.equal(next.meals[0].consumed.length, 3);
  assert.equal(core.cookRecipe(next, event, at), next);
});

test('all 530 processing recipes have reachable materials and consume exactly once', async () => {
  const core = await load();
  const { PROCESSING_RECIPES, PROCESSED_INGREDIENTS, REAL_INGREDIENTS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const { SPECIES } = await catalog();
  const items = [...REAL_INGREDIENTS, ...PROCESSED_INGREDIENTS];
  assert.equal(new Set(items.map((row) => row.id)).size, items.length);
  const named = new Set(items.map((row) => row.id));
  const reachable = new Set([
    ...TREE_SPECIES.map((row) => row.materialId),
    ...SPECIES.flatMap((row) => [row.materialId, row.produceId, row.meatId].filter(Boolean)),
  ]);
  const outputIds = new Set(PROCESSING_RECIPES.map((recipe) => recipe.output.materialId));
  const { WORKSHOP_CANDIDATES } = await import('../../frontend/study/grove-workshop-data.mjs');
  assert.equal(WORKSHOP_CANDIDATES.length, 500);
  assert.equal(new Set(WORKSHOP_CANDIDATES.map(([number]) => number)).size, 500);
  assert.equal(new Set(WORKSHOP_CANDIDATES.map((row) => row[5])).size, 498);
  for (const [number, group, original, raw, input, output, recipeId] of WORKSHOP_CANDIDATES) {
    assert.match(number, /^\d{3}$/);
    assert.ok(group >= 1 && group <= 50 && original && raw);
    assert.ok(named.has(input), input);
    assert.equal(
      PROCESSING_RECIPES.find((recipe) => recipe.id === recipeId)?.output.materialId,
      output,
    );
  }

  assert.equal(PROCESSING_RECIPES.length, 530);
  assert.equal(new Set(PROCESSING_RECIPES.map((recipe) => recipe.id)).size, 530);
  assert.equal(new Set(PROCESSING_RECIPES.map((recipe) => recipe.name)).size, 530);
  assert.equal(PROCESSED_INGREDIENTS.length, 511);
  assert.ok(PROCESSING_RECIPES.every((recipe) => recipe.description?.trim()));
  for (const item of PROCESSED_INGREDIENTS) {
    assert.ok(outputIds.has(item.id));
    assert.ok(!reachable.has(item.id));
  }
  // Fixed point: any new intermediate must be obtainable from existing harvests.
  for (const recipe of PROCESSING_RECIPES) {
    assert.ok(
      recipe.inputs.every((input) => reachable.has(input.materialId)),
      recipe.id,
    );
    reachable.add(recipe.output.materialId);
  }
  for (const recipe of PROCESSING_RECIPES) {
    assert.ok(named.has(recipe.output.materialId));
    assert.ok(Number.isSafeInteger(recipe.output.units) && recipe.output.units > 0);
    assert.equal(new Set(recipe.inputs.map((row) => row.materialId)).size, recipe.inputs.length);
    assert.ok(recipe.inputs.length);
    assert.ok(!recipe.inputs.some((input) => input.materialId === recipe.output.materialId));
    const state = core.createEcosystem(scope, 'processing-test');
    const event = { scope, id: recipe.id, at, processingId: recipe.id, confirmed: true };
    assert.throws(() => core.processMaterial(state, event, at), /不足/);
    for (const { materialId, units } of recipe.inputs) {
      assert.ok(named.has(materialId));
      assert.ok(Number.isSafeInteger(units) && units > 0);
      state.inventory[materialId] = units;
      state.lots.push({ id: materialId, materialId, quantity: units, remaining: units, at });
    }
    const insufficient = structuredClone(state);
    // Fail on the last ingredient, after earlier ones could have been consumed.
    insufficient.inventory[recipe.inputs.at(-1).materialId]--;
    const beforeFailure = structuredClone(insufficient);
    assert.throws(() => core.processMaterial(insufficient, event, at), /不足/);
    assert.deepEqual(insufficient, beforeFailure);
    const before = structuredClone(state);
    assert.throws(() => core.processMaterial(state, { ...event, confirmed: false }, at), /確認/);
    const done = core.processMaterial(state, event, at);
    assert.deepEqual(state, before);
    assert.ok(recipe.inputs.every((input) => done.inventory[input.materialId] === 0));
    assert.equal(done.inventory[recipe.output.materialId], recipe.output.units);
    assert.equal(done.materialDiscoveries[recipe.output.materialId], at);
    const lot = done.lots.at(-1);
    assert.equal(lot.processingId, recipe.id);
    assert.deepEqual(
      lot.parentLots,
      recipe.inputs.map((input) => ({
        lotId: input.materialId,
        materialId: input.materialId,
        quantity: input.units,
      })),
    );
    assert.equal(core.processMaterial(done, event, at), done);
  }
});

test('confirmed learning alone advances six growth stages, harvest starts regrowth, credits stay exact', async () => {
  const core = await load();
  const adapter = await import('../../frontend/study/grove-mvp.mjs');
  const { harvestRoom, harvestFromHome } = await import('../../frontend/study/grove-explore.mjs');
  const { emptyLedger } = await import('../../frontend/study/roadmap-core.mjs');
  const ledger = emptyLedger();
  let now = at - 120 * 60000;
  let index = 0;
  function study(minutes) {
    const id = 'growth-' + ++index;
    const start = now;
    now += minutes * 60000;
    ledger.sessions.push({ id, start, end: now, mode: 'nexus', review: false });
    assert.equal(adapter.enqueueGroveStudy(ledger, id), true);
    return adapter.claimGroveStudy(ledger, scope, 'growth-seed', now).ecosystem;
  }
  let state = study(25);
  const id = state.trees[0].id;
  const first = () => state.trees.find((tree) => tree.id === id);
  const growth = () => core.treeGrowth(state, first());
  // Weather / elapsed time / preview and repeated claim cannot mature the seed.
  assert.equal(growth().stage, 0);
  const unchanged = structuredClone(state);
  state = adapter.claimGroveStudy(ledger, scope, 'growth-seed', now + 600000).ecosystem;
  assert.deepEqual(state, unchanged);
  ledger.homeHarvestTarget = 'all';
  assert.equal(harvestFromHome(ledger, scope, now), 0);
  assert.throws(
    () => core.harvestTree(state, { id: 'early', scope, treeId: id, at: now, ordinal: 1 }, now),
    /成長中/,
  );
  assert.equal(
    harvestRoom(state, { id: 'auto-early', scope, at: now, island: 0, confirmed: true }, now),
    state,
  );
  assert.deepEqual(adapter.availableHarvestOrdinals(state), [1]);
  for (let stage = 1; stage <= 5; stage++) {
    state = study(5);
    assert.equal(growth().stage, stage);
    assert.equal(growth().remainingMs, (5 - stage) * 5 * 60000);
  }
  assert.equal(state.trees.length, 2);
  assert.equal(core.treeGrowth(state, state.trees[1]).stage, 0);
  const event = { id: 'growth-harvest', scope, treeId: id, at: now, ordinal: 1 };
  state = core.harvestTree(state, event, now);
  assert.equal(growth().stage, 0);
  assert.equal(state.lots.length, 1);
  assert.equal(core.harvestTree(state, event, now), state);
  assert.throws(
    () => core.harvestTree(state, { ...event, id: 'early-second', ordinal: 2 }, now),
    /成長中/,
  );
  ledger.grove.ecosystem = state;
  state = study(25);
  assert.equal(growth().mature, true);
  assert.equal(core.treeGrowth(state, state.trees[1]).mature, true);
  assert.equal(state.trees.length, 3);
  assert.deepEqual(adapter.availableHarvestOrdinals(state), [2, 3]);
  assert.equal(state.lots.length, 1);
});

test('each supplied processing material has a complete game-cuisine path without altering real recipes', async () => {
  const core = await load();
  const { GAME_RECIPES, WORKSHOP_MEALS, REAL_INGREDIENTS, PROCESSED_INGREDIENTS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { WORKSHOP_CANDIDATES } = await import('../../frontend/study/grove-workshop-data.mjs');
  const ids = new Set([...REAL_INGREDIENTS, ...PROCESSED_INGREDIENTS].map((row) => row.id));
  const used = new Set(
    GAME_RECIPES.flatMap((recipe) => recipe.ingredients.map((row) => row.materialId)),
  );
  assert.ok(WORKSHOP_CANDIDATES.every((row) => used.has(row[5])));
  assert.equal(new Set(GAME_RECIPES.map((recipe) => recipe.id)).size, GAME_RECIPES.length);
  assert.equal(new Set(WORKSHOP_MEALS.map((recipe) => recipe.name)).size, WORKSHOP_MEALS.length);
  for (const recipe of WORKSHOP_MEALS) {
    assert.ok(recipe.ingredients.length >= 2, recipe.id);
    assert.ok(
      recipe.ingredients.every((row) => ids.has(row.materialId)),
      recipe.id,
    );
    assert.equal(recipe.ingredients[0].materialId, recipe.workshopMaterialId);
    const state = core.createEcosystem(scope, 'workshop-meal-test');
    const event = { scope, id: recipe.id, at, recipeId: recipe.id, confirmed: true };
    assert.throws(() => core.cookRecipe(state, event, at), /不足/);
    for (const { materialId, units } of recipe.ingredients) {
      state.inventory[materialId] = units;
      state.lots.push({ id: materialId, materialId, quantity: units, remaining: units, at });
    }
    const finished = core.cookRecipe(state, event, at);
    assert.equal(finished.meals[0].recipeId, recipe.id);
    assert.ok(finished.lots.every((row) => row.remaining === 0));
    assert.equal(core.cookRecipe(finished, event, at), finished);
  }
});
