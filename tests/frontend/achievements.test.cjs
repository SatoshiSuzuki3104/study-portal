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

test('long-term challenges have unique IDs and require every measured condition', async () => {
  const { medals } = await import('../../frontend/home/achievements.mjs');
  const base = Date.parse('2023-01-01T01:00:00Z');
  const sessions = Array.from({ length: 180 }, (_, i) => ({
    id: 'session-' + i,
    qualification: 'met',
    start: base + i * 86400000,
    end: base + i * 86400000 + 3 * 3600000,
  }));
  const rows = medals({ ledger: { sessions }, now: base + 200 * 86400000 });
  const challenges = rows.filter((m) => m.group === '長期挑戦');
  assert.equal(challenges.length, 30);
  assert.equal(new Set(challenges.map((m) => m.id)).size, 30);
  assert.deepEqual([...new Set(challenges.map((m) => m.rank))], [7, 9, 10]);
  const time = challenges.find((m) => m.id === 'challenge-time-7');
  assert.equal(time.value, 100);
  assert.ok(time.conditions.every((c) => c.value >= c.target));
  assert.ok(challenges.find((m) => m.id === 'challenge-time-9').value < 100);
  assert.equal(challenges.find((m) => m.id === 'challenge-knowledge-7').value, undefined);
  assert.ok(challenges.find((m) => m.id === 'challenge-fields-7').conditions[0].value === 1);
});

test('exhibition is limited to earned medals, cannot overlap, and preserves arbitrary placement', async () => {
  const { placeExhibit, normalizeExhibit, recommendedExhibit, exhibitTotal, medalFootprint } =
    await import('../../frontend/home/achievements.mjs');
  const owned = new Map(
    [
      { id: 'bronze', rank: 0 },
      { id: 'diamond', rank: 7 },
      { id: 'legend', rank: 10 },
    ].map((medal) => [medal.id, medal]),
  );
  assert.deepEqual(medalFootprint(0), [1, 1]);
  assert.deepEqual(medalFootprint(7), [2, 2]);
  assert.deepEqual(medalFootprint(10), [3, 3]);
  const layout = placeExhibit([], owned, 'legend', 3, 2);
  assert.deepEqual(layout, [{ id: 'legend', x: 3, y: 2 }]);
  assert.equal(placeExhibit(layout, owned, 'diamond', 2, 1), null);
  assert.equal(placeExhibit(layout, owned, 'diamond', 7, 5), null);
  assert.equal(placeExhibit(layout, owned, 'unknown', 0, 0), null);
  assert.equal(placeExhibit(layout, owned, 'bronze', 0.5, 0), null);
  const moved = placeExhibit(layout, owned, 'legend', 4, 3);
  assert.deepEqual(moved, [{ id: 'legend', x: 4, y: 3 }]);
  const added = placeExhibit(moved, owned, 'bronze', 0, 0);
  assert.equal(exhibitTotal(added, owned), 1025);
  assert.deepEqual(
    normalizeExhibit([...added, added[0], { id: 'unknown', x: 0, y: 1 }], owned),
    added,
  );
  const automatic = recommendedExhibit(owned);
  assert.equal(automatic.length, 3);
  assert.equal(exhibitTotal(automatic, owned), 1153);
  assert.deepEqual(normalizeExhibit(automatic, owned), automatic);
  assert.equal(exhibitTotal([], owned), 0);
});
