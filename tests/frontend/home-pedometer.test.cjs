const test = require('node:test');
const assert = require('node:assert/strict');

test('pedometer daily totals, duplicates, gaps, JST and weekly averages', async () => {
  const { jstDate, parseStepsCsv, addTotals, graphSeries, MALE_AVERAGES } =
    await import('../../frontend/home/pedometer.mjs');
  const now = Date.parse('2026-12-30T15:01:00Z');
  assert.equal(jstDate(now), '2026-12-31');
  assert.deepEqual(MALE_AVERAGES, { adult: 7763, thirties: 8880, workingAge: 8564 });
  const totals = parseStepsCsv(
    'date,steps\n2026-12-31,0\n2026-12-30,9000\n2026-12-30,9000',
    jstDate(now),
  );
  const records = addTotals({}, totals);
  assert.deepEqual(addTotals(records, totals), records);
  assert.throws(() => addTotals(records, { '2026-12-30': 5 }), /異なります/);
  assert.throws(() => parseStepsCsv('date,steps\n2026-02-30,3', jstDate(now)));
  assert.throws(() => parseStepsCsv('date,steps\n2027-01-01,3', jstDate(now)));
  assert.throws(() => parseStepsCsv('date,steps\n2026-12-30,-1', jstDate(now)));
  assert.throws(() => parseStepsCsv('date,steps\n2026-12-30,1\n2026-12-30,2', jstDate(now)));
  assert.equal(graphSeries(records, 'day', now).at(-1).value, 0);
  assert.equal(graphSeries(records, 'day', now).at(-3).value, null);
  assert.equal(graphSeries(records, 'week', now).at(-1).value, 4500);
  assert.equal(graphSeries(records, 'week', now).at(-1).count, 2);
  assert.equal(graphSeries(records, 'week', now)[0].value, null);
});

test('JST months count observed days through today, including zero and leap day', async () => {
  const { graphSeries } = await import('../../frontend/home/pedometer.mjs');
  const midnight = Date.parse('2024-02-29T15:00:00Z');
  const records = {
    '2023-12-31': { steps: 99 },
    '2024-02-01': { steps: 0 },
    '2024-02-29': { steps: 300 },
    '2024-03-02': { steps: 999 },
  };
  assert.deepEqual(graphSeries(records, 'month', midnight), [
    { label: '2023-12', value: 99, count: 1, total: 31 },
    { label: '2024-01', value: null, count: 0, total: 31 },
    { label: '2024-02', value: 150, count: 2, total: 29 },
    { label: '2024-03', value: null, count: 0, total: 1 },
  ]);
  assert.equal(graphSeries(records, 'month', midnight - 1).at(-1).value, 150);
});

test('cloud snapshots preserve manual, CSV and legacy phone totals; same values are idempotent', async () => {
  const { mergeCloudTotals } = await import('../../frontend/home/pedometer.mjs');
  const updated = '2027-01-02T00:00:00Z';
  const existing = {
    '2027-01-01': { steps: 20, source: 'CSV', updated },
    '2026-12-31': { steps: 30, source: '手入力', method: 'phone-v1', updated },
  };
  const rows = [
    { date: '2027-01-01', steps: 25, updated },
    { date: '2026-12-31', steps: 35, updated },
    { date: '2027-01-02', steps: 0, updated },
  ];
  const result = mergeCloudTotals(existing, rows, '2027-01-02');
  assert.equal(result.conflicts, 2);
  assert.equal(result.records['2027-01-01'], existing['2027-01-01']);
  assert.equal(result.records['2026-12-31'], existing['2026-12-31']);
  assert.equal(result.records['2027-01-02'].steps, 0);
  assert.equal(mergeCloudTotals(result.records, rows, '2027-01-02').records, result.records);
  const next = mergeCloudTotals(result.records, [{ ...rows[2], steps: 100 }], '2027-01-02');
  assert.equal(next.records['2027-01-02'].steps, 100);
  assert.equal(mergeCloudTotals(next.records, [rows[2]], '2027-01-02').records, next.records);
  assert.throws(() => mergeCloudTotals(existing, [rows[2], rows[2]], '2027-01-02'));
  assert.throws(() => mergeCloudTotals(existing, [{ ...rows[2], steps: -1 }], '2027-01-02'));
  assert.throws(() =>
    mergeCloudTotals(existing, [{ ...rows[2], date: '2027-01-03' }], '2027-01-02'),
  );
});

test('bounded cloud cache and revision delta preserve history even when local storage has 3660 days', async () => {
  const { applyCloudDelta, mergeCloudTotals, archiveCsv, jstDate } =
    await import('../../frontend/home/pedometer.mjs');
  const today = '2027-01-02';
  const now = Date.parse(today);
  const row = (offset, steps = 42) => ({
    date: jstDate(now, offset),
    steps,
    updated: '2027-01-02T00:00:00Z',
  });
  const full = Array.from({ length: 124 }, (_, i) => row(-i));
  const cache = applyCloudDelta(null, { linked: true, revision: 3661, totals: full }, today);
  assert.equal(Object.keys(cache.records).length, 124);
  const unchanged = applyCloudDelta(cache, { linked: true, revision: 3661, totals: [] }, today);
  assert.deepEqual(unchanged, cache);
  const next = applyCloudDelta(
    cache,
    { linked: true, revision: 3662, totals: [row(0, 99)] },
    today,
  );
  assert.equal(next.records[today].steps, 99);
  assert.equal(Object.keys(next.records).length, 124);
  assert.equal(applyCloudDelta(next, { linked: true, revision: 3661, totals: full }, today), next);
  assert.throws(() =>
    applyCloudDelta(cache, { linked: true, revision: 3662, totals: [...full, row(-124)] }, today),
  );
  assert.throws(() =>
    applyCloudDelta(next, { linked: true, revision: 3663, totals: [row(0, 0)] }, today),
  );
  const local = Object.fromEntries(
    Array.from({ length: 3660 }, (_, i) => {
      const r = row(-i - 1);
      return [r.date, { steps: r.steps, source: 'CSV', updated: r.updated }];
    }),
  );
  const view = mergeCloudTotals(local, [row(0, 99)], today);
  assert.equal(Object.keys(local).length, 3660);
  assert.equal(Object.keys(view.records).length, 3661);
  assert.equal(view.records[today].steps, 99);
  const rolled = applyCloudDelta(next, { linked: true, revision: 3662, totals: [] }, '2027-01-03');
  assert.equal(Object.keys(rolled.records).length, 123);
  assert.equal(
    archiveCsv([row(-3660)], row(-3660).date.slice(0, 7), today),
    'date,steps\n' + row(-3660).date + ',42',
  );
  assert.throws(() => archiveCsv([row(0)], '2017-01', today));
});

test('JST daily stacks preserve zero, reject incorrect totals and respect local conflicts', async () => {
  const { applyCloudDelta, graphSeries, mergeCloudTotals } =
    await import('../../frontend/home/pedometer.mjs');
  const date = '2027-01-03',
    updated = '2027-01-02T15:15:00Z';
  const row = { date, updated, steps: 300, periods: [100, 200, 0] };
  const cache = applyCloudDelta(null, { revision: 1, linked: true, totals: [row] }, date);
  assert.deepEqual(
    graphSeries(cache.records, 'day', Date.parse(updated)).at(-1).periods,
    row.periods,
  );
  assert.throws(() => mergeCloudTotals({}, [{ ...row, periods: [100, 200, 1] }], date));
  assert.equal(mergeCloudTotals({ [date]: { steps: 299 } }, [row], date).conflicts, 1);
  assert.deepEqual(
    mergeCloudTotals({ [date]: { steps: 300 } }, [row], date).records[date].periods,
    row.periods,
  );
});
