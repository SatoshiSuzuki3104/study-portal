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
