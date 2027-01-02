const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../../frontend/study/grove-real-recipes.mjs');

test('57 sourced recipes preserve ingredients and reference-only image policy', async () => {
  const { REAL_RECIPES, RECIPE_INGREDIENTS, REFERENCE_PHOTOS } = await load();
  const { RECIPES, REAL_INGREDIENTS, PROCESSED_INGREDIENTS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  assert.equal(REAL_RECIPES.length, 57);
  assert.equal(Object.keys(RECIPE_INGREDIENTS).length, 152);
  assert.equal(new Set(REAL_RECIPES.map((row) => row.id)).size, 57);
  assert.equal(
    REAL_RECIPES.reduce((sum, row) => sum + row.ingredients.length, 0),
    542,
  );
  for (const recipe of REAL_RECIPES) {
    assert.ok(recipe.yield && recipe.publisher && recipe.summary);
    assert.match(recipe.sourceUrl, /^https:\/\//);
    assert.match(recipe.photoUrl, /^https:\/\//);
    assert.equal(recipe.photoDisplayAllowed, false);
    const reference = REFERENCE_PHOTOS[recipe.id];
    assert.ok(reference.author && reference.license && reference.subject);
    assert.match(reference.sourceUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(reference.licenseUrl, /^https:\/\/creativecommons\.org\//);
    const bytes = require('node:fs').readFileSync(
      require('node:path').join(__dirname, '../../', reference.image),
    );
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    if (recipe.gameRecipeId) {
      assert.equal(RECIPES.find((row) => row.id === recipe.gameRecipeId)?.name, recipe.name);
    }
    for (const [id, amount, requirement, group] of recipe.ingredients) {
      assert.ok(RECIPE_INGREDIENTS[id] && amount);
      assert.ok(['required', 'optional', 'preparation', 'alternative'].includes(requirement));
      if (requirement === 'alternative') {
        assert.ok(recipe.alternatives[group].options.flat().includes(id));
      }
    }
  }
  for (const ingredient of Object.values(RECIPE_INGREDIENTS))
    if (ingredient.gameMaterialId)
      assert.ok(
        [...REAL_INGREDIENTS, ...PROCESSED_INGREDIENTS].some(
          (row) => row.id === ingredient.gameMaterialId,
        ),
      );
  assert.equal(RECIPE_INGREDIENTS.venison_leg.gameMaterialId, null);
  assert.equal(RECIPE_INGREDIENTS.mackerel_fillet.gameMaterialId, null);
});

test('real-life readiness requires all mandatory items and a full alternative set', async () => {
  const { REAL_RECIPES } = await load();
  const { realRecipeProgress } = await import('../../frontend/study/grove-kitchen-ui.mjs');
  const salmon = REAL_RECIPES.find((row) => row.id === 'recipe_008');
  const mandatory = salmon.ingredients
    .filter((row) => ['required', 'preparation'].includes(row[2]))
    .map((row) => row[0]);
  assert.equal(realRecipeProgress(salmon, mandatory).ready, false);
  assert.equal(realRecipeProgress(salmon, [...mandatory, 'lemon']).ready, false);
  assert.equal(realRecipeProgress(salmon, [...mandatory, 'lemon', 'soy']).ready, true);
  assert.equal(realRecipeProgress(salmon, [...mandatory, 'ponzu']).ready, true);
  assert.equal(realRecipeProgress(salmon, [...mandatory.slice(1), 'ponzu']).ready, false);
  const chicken = REAL_RECIPES.find((row) => row.id === 'recipe_006');
  assert.equal(
    realRecipeProgress(
      chicken,
      chicken.ingredients.map((row) => row[0]),
    ).ready,
    true,
  );
  assert.equal(realRecipeProgress(chicken, []).ready, false);
});

test('kitchen expands existing recipes without duplicating game recipes or changing source IDs', async () => {
  const catalog = await import('../../frontend/study/grove-kitchen-catalog.mjs');
  const {
    KITCHEN_RECIPES,
    KITCHEN_INGREDIENTS,
    KITCHEN_SERIES,
    KITCHEN_LOOKUP,
    filterKitchenRecipes,
  } = catalog;
  const { RECIPES, REAL_INGREDIENTS, PROCESSED_INGREDIENTS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { REAL_RECIPES } = await load();
  assert.equal(KITCHEN_RECIPES.length, 187);
  assert.equal(new Set(KITCHEN_RECIPES.map((recipe) => recipe.id)).size, KITCHEN_RECIPES.length);
  assert.equal(new Set(KITCHEN_RECIPES.map((recipe) => recipe.name)).size, KITCHEN_RECIPES.length);
  assert.equal(KITCHEN_RECIPES.filter((recipe) => recipe.gameRecipeId).length, RECIPES.length);
  assert.deepEqual(
    KITCHEN_RECIPES.filter((recipe) => recipe.sourceUrl).map(({ series, ...row }) => row),
    REAL_RECIPES,
  );
  for (const recipe of KITCHEN_RECIPES) {
    assert.ok(recipe.series.length > 0 && recipe.summary && recipe.yield);
    for (const key of recipe.series) assert.ok(KITCHEN_SERIES.some(([id]) => id === key));
    for (const [id, amount] of recipe.ingredients) assert.ok(KITCHEN_INGREDIENTS[id] && amount);
    if (recipe.id.startsWith('grove-')) {
      const original = RECIPES.find((row) => row.id === recipe.gameRecipeId);
      assert.deepEqual(
        recipe.ingredients.map(([id, amount]) => [KITCHEN_INGREDIENTS[id].gameMaterialId, amount]),
        original.ingredients.map((row) => [row.materialId, row.amount]),
      );
    }
  }
  for (const [id] of KITCHEN_SERIES) assert.ok(filterKitchenRecipes({ series: id }).length > 0);
  for (const ingredient of Object.values(KITCHEN_INGREDIENTS)) {
    if (ingredient.gameMaterialId)
      assert.ok(
        [...REAL_INGREDIENTS, ...PROCESSED_INGREDIENTS].some(
          (row) => row.id === ingredient.gameMaterialId,
        ),
      );
  }
  assert.equal(new Set(KITCHEN_LOOKUP.map((row) => row.key)).size, KITCHEN_LOOKUP.length);
  assert.equal(KITCHEN_LOOKUP.find((row) => row.key === 'tree-material-chestnut').group, 'nut');
  assert.equal(KITCHEN_INGREDIENTS.macaroni.gameMaterialId, 'ingredient-workshop-024');
  assert.ok(filterKitchenRecipes({ ingredient: 'ingredient-workshop-024' }).length > 0);
  assert.equal(KITCHEN_INGREDIENTS.soba.gameMaterialId, null);

  assert.ok(KITCHEN_LOOKUP.every((row) => filterKitchenRecipes({ ingredient: row.key }).length));
  for (const [series, names] of [
    ['side', ['ゆで枝豆', 'きゅうりの酢の物', 'なすの田楽']],
    ['staple', ['塩むすび', '親子丼', 'マルゲリータピザ']],
  ]) {
    const dishes = filterKitchenRecipes({ series }).map((row) => row.name);
    for (const name of names) assert.ok(dishes.includes(name), name);
  }
  const salmon = filterKitchenRecipes({ series: 'fish', ingredient: 'salmon_fillet' });
  assert.deepEqual(
    salmon.map((row) => row.id),
    ['recipe_008', 'original-main-cream'],
  );
  assert.deepEqual(
    filterKitchenRecipes({ ingredient: 'tree-material-chestnut' }).map((row) => row.name),
    ['栗ご飯'],
  );
  assert.ok(
    filterKitchenRecipes({ ingredient: 'animal-chicken' }).some((row) => row.id === 'recipe_006'),
  );
  assert.ok(
    filterKitchenRecipes({ ingredient: 'animal-chicken' }).some(
      (row) => row.id === 'grove-oyakodon',
    ),
  );
  assert.equal(filterKitchenRecipes({ series: 'fish', wanted: new Set(['recipe_006']) }).length, 0);
});

test('all 187 kitchen and 50 game recipes have distinct, source-labelled imagery', async () => {
  const { KITCHEN_RECIPES } = await import('../../frontend/study/grove-kitchen-catalog.mjs');
  const { RECIPES } = await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { recipeArtFor, gameRecipeArtFor } =
    await import('../../frontend/study/grove-recipe-art.mjs');
  const positions = new Set();
  let generated = 0;
  for (const recipe of KITCHEN_RECIPES) {
    const art = recipeArtFor(recipe.id);
    assert.ok(art, recipe.id);
    assert.ok(
      require('node:fs').existsSync(require('node:path').join(__dirname, '../..', art.image)),
    );
    const key = [art.image, art.column, art.row].join(':');
    assert.ok(!positions.has(key), recipe.id);
    positions.add(key);
    if (art.generated) {
      generated++;
      assert.ok(art.column >= 0 && art.column < 4 && art.row >= 0 && art.row < 4);
      const bytes = require('node:fs').readFileSync(
        require('node:path').join(__dirname, '../..', art.image),
      );
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    } else assert.ok(art.reference.author && art.reference.license);
  }
  assert.equal(positions.size, 187);
  assert.equal(generated, 130);
  for (const recipe of RECIPES) assert.ok(gameRecipeArtFor(recipe.id), recipe.id);
});

test('both menus share one duplicate check for names, preparation, sources and images', async () => {
  const { KITCHEN_RECIPES, kitchenIngredientKey } =
    await import('../../frontend/study/grove-kitchen-catalog.mjs');
  const { REAL_RECIPES, REFERENCE_PHOTOS } = await load();
  const normalize = (name) =>
    name
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, (letter) => String.fromCodePoint(letter.codePointAt(0) - 96))
      .replace(/生姜/g, 'しょうが')
      .replace(/醤油/g, 'しょうゆ')
      .replace(/鶏肉/g, 'とり肉')
      .replace(/唐揚げ|から揚げ/g, 'からあげ')
      .replace(/[\s・の]/g, '');
  assert.equal(normalize('豚の生姜焼き'), normalize('豚のショウガ焼き'));
  function unique(rows, key) {
    const seen = new Map();
    for (const row of rows) {
      const value = key(row);
      assert.ok(
        !seen.has(value),
        '重複候補 ' + seen.get(value) + ' / ' + row.name + ' (' + value + ')',
      );
      seen.set(value, row.name);
    }
  }
  unique(KITCHEN_RECIPES, (row) => normalize(row.name));
  unique(
    KITCHEN_RECIPES,
    (row) =>
      normalize(row.method ?? '') +
      '|' +
      [...new Set(row.ingredients.map(([id]) => kitchenIngredientKey(id)))].sort().join('|'),
  );
  unique(KITCHEN_RECIPES, (row) => normalize(row.summary));
  unique(REAL_RECIPES, (row) => new URL(row.sourceUrl).href);
  unique(REAL_RECIPES, (row) =>
    decodeURIComponent(REFERENCE_PHOTOS[row.id].sourceUrl).replaceAll(' ', '_'),
  );
  unique(REAL_RECIPES, (row) =>
    require('node:crypto')
      .createHash('sha256')
      .update(
        require('node:fs').readFileSync(
          require('node:path').join(__dirname, '../..', REFERENCE_PHOTOS[row.id].image),
        ),
      )
      .digest('hex'),
  );
});

test('unified cuisine browser keeps all three catalogs distinct and filters game ingredients', async () => {
  const { cuisineCards } = await import('../../frontend/study/grove-kitchen-ui.mjs');
  const { filterKitchenRecipes } = await import('../../frontend/study/grove-kitchen-catalog.mjs');
  const forest = cuisineCards('cuisine');
  const home = cuisineCards('kitchen');
  const fantasy = cuisineCards('fantasy-cuisine');
  assert.deepEqual([forest.length, home.length, fantasy.length], [130, 57, 1]);
  assert.equal(new Set([...forest, ...home, ...fantasy].map((row) => row.id)).size, 188);
  assert.equal(forest.filter((row) => row.gameRecipeId).length, 48);
  assert.equal(home.filter((row) => row.gameRecipeId).length, 2);
  assert.deepEqual(
    filterKitchenRecipes({ ingredient: 'tree-material-star-tree', series: 'fantasy' }, fantasy).map(
      (row) => row.gameRecipeId,
    ),
    ['fantasy-nebula-parfait'],
  );
  assert.equal(filterKitchenRecipes({ ingredient: 'ingredient-rice' }, fantasy).length, 0);
  assert.equal(filterKitchenRecipes({ ingredient: 'tree-material-star-tree' }, forest).length, 0);
  assert.deepEqual(
    filterKitchenRecipes({ ingredient: 'tree-material-chestnut' }, forest).map(
      (row) => row.gameRecipeId,
    ),
    ['chestnut-rice'],
  );
});
