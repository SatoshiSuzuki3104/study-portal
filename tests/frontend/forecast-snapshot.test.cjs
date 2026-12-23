const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(
  resolve(__dirname, '../../frontend/world/observation-dashboard.js'),
  'utf8',
);
const dashboard = vm.runInNewContext(
  source + '\ncreateObservationDashboard({ catalog: [], groups: {} });',
  { localStorage: { getItem: () => null } },
);
const { latestForecastSeries } = dashboard;

function forecast(id, sourceId, fetched, dates) {
  const snapshot = JSON.stringify(['', '', fetched]);
  return {
    id,
    snapshot,
    key: JSON.stringify([id, sourceId, 'osaka', 'FCST', snapshot]),
    values: new Map(dates.map((date) => [date, 12])),
  };
}

test('different acquisition microseconds do not hide other metrics', () => {
  const records = Array.from({ length: 11 }, (_, index) =>
    forecast(
      'WX.' + index,
      'model',
      '2026-12-09T07:02:35.5797' + String(index).padStart(2, '0') + 'Z',
      ['2026-12-09'],
    ),
  );
  const result = latestForecastSeries(records);
  assert.equal(result.length, 11);
  assert.equal(new Set(result.map((item) => item.id)).size, 11);
});

test('newest snapshot is kept intact; dates from older runs are not stitched', () => {
  const old = forecast('WX.01', 'model', '2026-12-09T07:02:35.579732Z', [
    '2026-12-08',
    '2026-12-09',
  ]);
  const newest = forecast('WX.01', 'model', '2026-12-09T07:02:35.579733Z', ['2026-12-09']);
  const other = forecast('WX.01', 'other-model', '2026-12-09T06:00:00Z', ['2026-12-09']);
  for (const input of [
    [old, newest, other],
    [newest, old, other],
  ]) {
    const result = latestForecastSeries(input);
    assert.equal(result.length, 2);
    assert.ok(result.includes(newest));
    assert.ok(result.includes(other));
    assert.ok(!result.includes(old));
    assert.equal(newest.values.has('2026-12-08'), false);
  }
});

test('known acquisition timestamps take precedence over unknown timestamps', () => {
  const unknown = forecast('WX.01', 'model', '', ['2026-12-09']);
  const known = forecast('WX.01', 'model', '2026-12-09T07:00:00Z', ['2026-12-09']);
  assert.equal(latestForecastSeries([unknown, known])[0], known);
});
