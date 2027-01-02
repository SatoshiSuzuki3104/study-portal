const test = require('node:test');
const assert = require('node:assert/strict');

test('activity garden uses longest JST streak and independent milestones', async () => {
  const { activityPlants } = await import('../../frontend/study/roadmap-core.mjs');
  const sample = {
    minutes: 24,
    steps: 49999,
    passes: 1,
    answers: 10,
    cards: 15,
    days: ['2026-01-02', '2025-12-31', '2026-01-01', '2026-01-01', '2026-01-06'],
    birds: 7,
    meals: 20,
  };
  const rows = activityPlants(sample);
  assert.deepEqual(
    rows.map((row) => row.level),
    [0, 4, 1, 2, 3, 2, 5, 5],
  );
  assert.equal(rows[5].value, 3);
  assert.equal(rows[1].next, 50000);
  for (const [steps, stage] of [
    [1000, '発芽'],
    [5000, '若葉'],
    [10000, 'つぼみ'],
    [30000, '開花'],
    [50000, '結実'],
    [100000, '希少な種'],
  ]) {
    const [tree, grass] = activityPlants({ ...sample, minutes: 25, steps });
    assert.equal(tree.level, 1);
    assert.equal(grass.stage, stage);
  }
  assert.equal(activityPlants({ ...sample, steps: null })[1].value, null);
});
