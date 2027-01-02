const test = require('node:test');
const assert = require('node:assert/strict');

test('award IDs are unique and empty histories earn nothing', async () => {
  const { medals } = await import('../../frontend/home/achievements.mjs');
  const { SPECIES } = await import('../../frontend/home/hidden-bird-art.mjs');
  const rows = medals({ species: SPECIES });
  assert.ok(rows.length >= 500);
  assert.equal(new Set(rows.map((m) => m.id)).size, rows.length);
  assert.ok(rows.every((m) => !(m.value >= m.target)));
});
test('confirmed time excludes overlap and review, returns use JST, zero steps break streaks', async () => {
  const { medals } = await import('../../frontend/home/achievements.mjs');
  const start = Date.parse('2024-02-28T15:00:00Z');
  const session = { start, end: start + 60000 };
  const rows = medals({
    ledger: {
      sessions: [
        session,
        session,
        { start, end: start + 3600000, review: true },
        { start: start + 8 * 86400000, end: start + 8 * 86400000 + 60000 },
      ],
    },
    steps: { '2024-02-29': { steps: 1 }, '2024-03-01': { steps: 0 }, '2024-03-02': { steps: 5 } },
    now: start + 10 * 86400000,
  });
  const earned = new Set(rows.filter((m) => m.value >= m.target).map((m) => m.id));
  for (const id of ['minutes-1', 'restart-1', 'leap-1', 'steps-1']) assert.ok(earned.has(id));
  for (const id of ['minutes-5', 'streak-2', 'walkRun-2']) assert.ok(!earned.has(id));
});
