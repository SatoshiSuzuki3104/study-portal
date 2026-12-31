const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../../frontend/study/grove-real-recipes.mjs');

test('10 sourced recipes preserve ingredients and reference-only image policy', async () => {
  const { REAL_RECIPES, RECIPE_INGREDIENTS, REFERENCE_PHOTOS } = await load();
  const { RECIPES, REAL_INGREDIENTS } =
    await import('../../frontend/study/grove-cuisine-catalog.mjs');
  assert.equal(REAL_RECIPES.length, 10);
  assert.equal(Object.keys(RECIPE_INGREDIENTS).length, 41);
  assert.equal(new Set(REAL_RECIPES.map((row) => row.id)).size, 10);
  assert.equal(
    REAL_RECIPES.reduce((sum, row) => sum + row.ingredients.length, 0),
    78,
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
      assert.ok(REAL_INGREDIENTS.some((row) => row.id === ingredient.gameMaterialId));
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
