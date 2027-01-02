const test = require('node:test');
const assert = require('node:assert/strict');

test('meadow harvest art maps only the four existing ingredient species', async () => {
  const { cropVisualRow } = await import('../../frontend/study/grove-scene.mjs');
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const ids = ['pantry-tomato', 'pantry-rice', 'pantry-flour', 'pantry-carrot'];
  ids.forEach((id, index) => {
    assert.equal(cropVisualRow('meadow', id), index);
    assert.equal(cropVisualRow('desert', id), null);
    assert.ok(TREE_SPECIES.some((tree) => tree.id === id));
  });
  assert.equal(cropVisualRow('meadow', 'oak'), null);
  assert.equal(cropVisualRow('meadow', 'unknown'), null);
});

test('five visual phases advance without changing the harvest contract', async () => {
  const { cropVisualFrame } = await import('../../frontend/study/grove-scene.mjs');
  const { createGroveDemo, availableHarvestOrdinals } =
    await import('../../frontend/study/grove-mvp.mjs');
  const now = Date.parse('2027-01-01T12:00:00+09:00');
  const demo = createGroveDemo(now);
  const before = structuredClone(demo);
  assert.deepEqual(
    [0, 1500, 3000, 4500].map((age) => cropVisualFrame(age)),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    [0, 1100, 2350, 3600].map((age) => cropVisualFrame(Infinity, age)),
    [4, 1, 2, 3],
  );
  assert.equal(cropVisualFrame(-500), 0);
  assert.equal(cropVisualFrame(Infinity), 3);
  assert.equal(demo.trees.filter((tree) => tree.island === 0).length, 11);
  assert.equal(availableHarvestOrdinals(demo).length, 20);
  assert.deepEqual(demo, before);
});

test('confirmed six growth stages map to existing art without using wall time', async () => {
  const { cropFrameForGrowth } = await import('../../frontend/study/grove-scene.mjs');
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((stage) => cropFrameForGrowth(stage)),
    [0, 0, 1, 2, 2, 3],
  );
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((stage) => cropFrameForGrowth(stage, true)),
    [4, 4, 4, 2, 2, 3],
  );
});
