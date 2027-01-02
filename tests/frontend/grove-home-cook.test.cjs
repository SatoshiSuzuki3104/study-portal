const test = require('node:test');
const assert = require('node:assert/strict');

test('home cooking requires consent, idle matching scope and ingredients, once per JST day', async () => {
  const { createEcosystem } = await import('../../frontend/study/grove-ecosystem.mjs');
  const { GAME_RECIPES } = await import('../../frontend/study/grove-cuisine-catalog.mjs');
  const { cookAtHome } = await import('../../frontend/study/grove-ui.mjs');
  const now = Date.parse('2027-01-02T14:59:59Z');
  const state = createEcosystem('guest', 'synthetic');
  const saved = { grove: { ecosystem: state }, homeAutoCook: true };
  cookAtHome(saved, 'guest', now);
  assert.equal(state.meals.length, 0);
  const recipe = GAME_RECIPES[0];
  for (const { materialId, units } of recipe.ingredients) {
    const quantity = units * 3;
    state.inventory[materialId] = quantity;
    state.lots.push({ id: materialId, materialId, quantity, remaining: quantity, at: now });
  }
  saved.homeAutoCook = false;
  cookAtHome(saved, 'guest', now);
  saved.homeAutoCook = true;
  cookAtHome(saved, 'other', now);
  saved.active = {};
  cookAtHome(saved, 'guest', now);
  delete saved.active;
  assert.equal(saved.grove.ecosystem.meals.length, 0);
  cookAtHome(saved, 'guest', now);
  cookAtHome(saved, 'guest', now + 500);
  assert.equal(saved.grove.ecosystem.meals.length, 1);
  assert.equal(saved.grove.ecosystem.meals[0].recipeId, recipe.id);
  cookAtHome(saved, 'guest', now + 1000);
  assert.equal(saved.grove.ecosystem.meals.length, 2);
  for (const { materialId, units } of recipe.ingredients)
    assert.equal(saved.grove.ecosystem.inventory[materialId], units);
});
