const test = require('node:test');
const assert = require('node:assert/strict');

const at = Date.parse('2026-12-30T03:59:00+09:00');
test('catalog denominators come from current registered data, including consumed discoveries', async () => {
  const { collectionEntries } = await import('../../frontend/study/grove-ui.mjs');
  const { createGroveDemo } = await import('../../frontend/study/grove-mvp.mjs');
  const { SPECIES, VARIANTS, BIOMES } = await import('../../frontend/study/grove-catalog.mjs');
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const { fuseCelestialTrees } = await import('../../frontend/study/grove-ecosystem.mjs');
  const demo = createGroveDemo(at);
  const parents = demo.trees.filter((row) => row.speciesId === 'constellation-iv');
  const state = fuseCelestialTrees(
    demo,
    {
      scope: demo.scope,
      id: 'fusion-test',
      at,
      leftId: parents[0].id,
      rightId: parents[1].id,
      confirmed: true,
      island: 0,
    },
    at,
  );
  const before = structuredClone(state);
  const entries = collectionEntries(state);
  assert.deepEqual(state, before);
  assert.equal(entries.filter((row) => row.category === 'tree').length, TREE_SPECIES.length);
  assert.equal(
    entries.filter((row) => row.category === 'variant').length,
    SPECIES.length * VARIANTS.length,
  );
  assert.equal(entries.filter((row) => row.category === 'island').length, BIOMES.length);
  assert.equal(entries.filter((row) => row.category === 'island' && row.discovered).length, 8);
  const consumed = entries.find(
    (row) => row.category === 'fusion' && row.id === 'constellation-iv',
  );
  assert.equal(consumed.discovered, true);
  assert.equal(consumed.records.filter((row) => row.status === 'active').length, 0);
  assert.equal(consumed.firstAt, at);
  assert.equal(
    entries.filter((row) => row.category === 'constellation' && row.discovered).length,
    1,
  );
  assert.ok(entries.filter((row) => !row.discovered).every((row) => row.firstAt === null));
  const materials = entries.filter((row) => row.category === 'material');
  assert.equal(new Set(materials.map((row) => row.id)).size, materials.length);
});

test('history and daily/weekly totals are read-only, idempotent and use JST 04:00', async () => {
  const { confirmedHistory, grovePeriod, collectionEntries } =
    await import('../../frontend/study/grove-ui.mjs');
  const { createGroveDemo } = await import('../../frontend/study/grove-mvp.mjs');
  const { harvestTree, processMaterial } = await import('../../frontend/study/grove-ecosystem.mjs');
  let state = createGroveDemo(at);
  const tomato = state.trees.find((row) => row.speciesId === 'pantry-tomato');
  for (let ordinal = 1; ordinal <= 3; ordinal++)
    state = harvestTree(
      state,
      {
        scope: state.scope,
        id: 'harvest-' + ordinal,
        at,
        ordinal,
        treeId: tomato.id,
      },
      at,
    );
  const boundary = at + 60000;
  state = processMaterial(
    state,
    {
      scope: state.scope,
      id: 'process-1',
      at: boundary,
      confirmed: true,
      processingId: 'tomato-ketchup',
    },
    boundary,
  );
  // Synthetic repeated source record: projection must never count it as a second action.
  state.events.push(structuredClone(state.events.at(-1)));
  const before = structuredClone(state);
  assert.equal(confirmedHistory(state).filter((row) => row.type === 'process').length, 1);
  assert.equal(
    confirmedHistory(state).filter((row) => row.id.startsWith('demo-credit:')).length,
    0,
  );
  assert.equal(grovePeriod(state, '2026-12-29', 'day').materials, 3);
  assert.equal(grovePeriod(state, '2026-12-30', 'day').materials, 1);
  assert.equal(grovePeriod(state, '2026-12-30', 'day').treesReceived, 0);
  assert.equal(grovePeriod(state, '2026-12-30', 'week').materials, 4);
  const material = collectionEntries(state).find(
    (row) => row.category === 'material' && row.id === 'ingredient-tomato',
  );
  assert.equal(material.discovered, true);
  assert.equal(material.stock, 0);
  assert.equal(material.records.length, 3);
  assert.ok(material.records.every((row) => row.remaining === 0));
  assert.deepEqual(state, before);
});

test('room illustrations follow the actual study and exercise pools on every lap', async () => {
  const { roomGuide } = await import('../../frontend/study/grove-explore.mjs');
  const { BIOMES, SPECIES } = await import('../../frontend/study/grove-catalog.mjs');
  const { treeCandidates } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const titles = new Set();
  for (const [i, biome] of BIOMES.entries()) {
    const guide = roomGuide(i);
    assert.deepEqual(roomGuide(i + BIOMES.length), guide);
    assert.equal(guide.biome.id, biome.id);
    assert.ok(guide.title && guide.symbol && guide.motion && guide.tree.materialName);
    titles.add(guide.title);
    assert.deepEqual(
      guide.animals,
      SPECIES.filter((row) => row.biomeId === biome.id).map((row) => row.name),
    );
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      assert.ok(
        treeCandidates(biome.id, season).some((row) => row.id === guide.tree.id && row.weight > 0),
      );
    }
  }
  assert.equal(titles.size, BIOMES.length);
});
