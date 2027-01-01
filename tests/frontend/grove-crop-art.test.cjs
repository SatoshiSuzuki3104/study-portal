const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('all registered meadow species have painted crop families, other stages stay unchanged', async () => {
  const { cropVisualRow } = await import('../../frontend/study/grove-scene.mjs');
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const ids = [
    'pantry-tomato',
    'pantry-rice',
    'pantry-flour',
    'pantry-carrot',
    'pantry-oil',
    'pantry-water',
    'pantry-egg',
    'pantry-salt',
    'star-tree',
    'constellation-iv',
    'oak',
  ];
  ids.forEach((id, index) => assert.equal(cropVisualRow('meadow', id), index));
  TREE_SPECIES.forEach(({ id }) => {
    const row = cropVisualRow('meadow', id);
    assert.ok(Number.isInteger(row) && row >= 0 && row < 14, id);
    assert.equal(cropVisualRow('desert', id), null);
  });
  assert.equal(cropVisualRow('meadow', 'unknown'), null);
});

test('painted patches grow toward the foreground and remain inside the scene at full capacity', async () => {
  const { forestPlots, meadowPatchScale } = await import('../../frontend/study/grove-scene.mjs');
  const plots = forestPlots('meadow');
  assert.equal(plots.length, 25);
  for (const cell of plots) {
    for (const count of [1, 11, 25]) {
      const scale = meadowPatchScale(cell, count);
      assert.ok(scale >= cell.size);
      assert.ok(cell.x - scale * 128 >= 8 - 1e-8);
      assert.ok(cell.x + scale * 128 <= 1192 + 1e-8);
    }
    assert.ok(meadowPatchScale(cell, 11) >= meadowPatchScale(cell, 25));
  }
  const inner = plots.filter((p) => p.x > 200 && p.x < 1000).sort((a, b) => a.y - b.y);
  assert.ok(meadowPatchScale(inner.at(-1), 11) > meadowPatchScale(inner[0], 11));
});

test('meadow placement is organically staggered but stable and keeps 25 separate tap targets', async () => {
  const { forestPlots, islandCells } = await import('../../frontend/study/grove-scene.mjs');
  const plots = forestPlots('meadow');
  const identities = islandCells().sort((a, b) => a.order - b.order);
  assert.deepEqual(
    plots.map(({ i, order }) => ({ i, order })),
    identities.map(({ i, order }) => ({ i, order })),
  );
  assert.deepEqual(plots, forestPlots('meadow'));
  assert.equal(new Set(plots.map(({ y }) => y)).size, 25);
  // The first eleven plots have no horizontal planting rows.
  assert.ok(new Set(plots.slice(0, 11).map(({ y }) => Math.round(y / 20))).size >= 9);
  for (const [i, p] of plots.entries()) {
    for (const q of plots.slice(i + 1)) {
      assert.ok(Math.abs(p.x - q.x) >= 91.2 || Math.abs(p.y - q.y) >= 94.4);
    }
  }
});

test('the transparent atlas has all 70 cells and stays below 1 MB', () => {
  const atlas = fs.readFileSync(path.join(__dirname, '../../assets/grove-worlds/crops.webp'));
  assert.equal(atlas.toString('ascii', 0, 4), 'RIFF');
  assert.equal(atlas.toString('ascii', 8, 12), 'WEBP');
  assert.equal(atlas.toString('ascii', 12, 16), 'VP8X');
  assert.equal(atlas[20] & 0x10, 0x10);
  assert.equal(atlas.readUIntLE(24, 3) + 1, 224 * 5);
  assert.equal(atlas.readUIntLE(27, 3) + 1, 192 * 14);
  assert.ok(atlas.length < 1_000_000);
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
