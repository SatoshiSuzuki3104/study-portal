const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../assets/grove-meadow');

test('every painted meadow frame has an existing file, valid alpha bounds and a soil anchor', async () => {
  const { MEADOW_ART, MEADOW_ANIMALS } =
    await import('../../frontend/study/grove-meadow-art-data.mjs');
  for (const family of Object.values(MEADOW_ART)) {
    assert.ok(family.width > 0);
    for (const frame of family.frames) {
      const [file, w, h, x, y, bw, bh, ax, ay] = frame;
      assert.ok(fs.statSync(path.join(root, file)).size > 0, file);
      assert.ok(x >= 0 && y >= 0 && x + bw <= w && y + bh <= h);
      assert.ok(ax >= x && ax <= x + bw && ay >= y && ay <= y + bh);
    }
  }
  const { SPECIES } = await import('../../frontend/study/grove-catalog.mjs');
  for (const species of SPECIES.filter((row) => row.biomeId === 'meadow'))
    assert.ok(fs.statSync(path.join(root, MEADOW_ANIMALS[species.id][0])).size > 0);
});

test('painted staged families grow without moving the saved ground anchor', async () => {
  const { meadowArtFor, meadowArtGeometry } =
    await import('../../frontend/study/grove-meadow-art.mjs');
  for (const id of ['pantry-apple', 'pantry-flour', 'pantry-tomato', 'mushroom-tree']) {
    const stages = Array.from({ length: 6 }, (_, stage) => meadowArtFor(id, { stage }, 'fixed'));
    assert.equal(new Set(stages.map((art) => art.frame[0])).size, 6);
    for (const art of stages) {
      const geometry = meadowArtGeometry(art, { size: 0.6 });
      assert.equal(geometry.x + art.frame[7] * geometry.s, 0);
      assert.equal(geometry.y + art.frame[8] * geometry.s, 0);
      assert.equal(art.flip, stages[0].flip);
    }
    assert.ok(
      meadowArtGeometry(stages[5], { size: 0.6 }).width >
        meadowArtGeometry(stages[0], { size: 0.6 }).width,
    );
    assert.notEqual(meadowArtFor(id, { stage: 5 }, 'fixed', true).frame[0], stages[5].frame[0]);
  }
});

test('animal moving behind and in front of a plant changes draw order at foot depth', async () => {
  const { compareGroveActorDepth } = await import('../../frontend/study/grove-scene.mjs');
  const plant = { y: 500, tree: true };
  const animal = { y: 600, move: { y: 440 } };
  assert.deepEqual([plant, animal].sort(compareGroveActorDepth), [animal, plant]);
  animal.move.y = 530;
  assert.deepEqual([animal, plant].sort(compareGroveActorDepth), [plant, animal]);
  animal.move.y = 500;
  assert.deepEqual([animal, plant].sort(compareGroveActorDepth), [plant, animal]);
});
