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
