const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-dashboard.js'),
  'utf8',
);
const dashboard = vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, '../../frontend/shared/utc-day.js'), 'utf8') +
    '\n' +
    source +
    '\ncreateObservationDashboard({catalog: [], groups: {}, validate: rows => rows, ' +
    'numeric: row => Number.isFinite(row.payload.value_numeric), partialRecord: () => false})',
);
const dates = ['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02'];
const row = (date, value, id = 'WX.01', extra = {}) => ({
  metric_id: id,
  source_id: 'om_archive',
  location_id: 'fixture',
  data_type: 'ANALYSIS',
  local_date: date,
  payload: { canonical_unit: '℃', value_numeric: value, ...extra },
});
const collect = (rows, ids) =>
  dashboard.collectSeries(rows, { metrics: ids.map((id) => ({ id })) }, 'ANALYSIS');

test('scientific automatic axes contain finite observations across numeric scales', () => {
  for (const values of [
    [-10, -1, 0, 7, 10],
    [0, 0],
    [1e-12, 2e-12, 8e-12],
    [1e15, 1.1e15, 1.2e15],
    [-1e15, 1e15],
    [1e-100, 2e-100],
    [-1e100, 1e100],
    [0, 1, 2],
    [1, 1, 1],
    [-1e308, 1e308],
    [-Number.MAX_VALUE, Number.MAX_VALUE],
    [Number.MAX_VALUE],
    [-Number.MAX_VALUE],
    [Number.MIN_VALUE],
    [-Number.MIN_VALUE],
  ]) {
    for (const style of ['line', 'bar', 'stack']) {
      for (const unit of ['℃', '件']) {
        const series = [{ unit, values: new Map(values.map((value, i) => [i, value])) }];
        const axis = dashboard.bounds(series, null, style);
        assert.ok(Number.isFinite(axis.lo) && Number.isFinite(axis.hi));
        assert.ok(axis.hi > axis.lo);
        assert.ok(axis.lo <= Math.min(...values) && axis.hi >= Math.max(...values));
        const ticks = dashboard.chartAxisTicks(axis);
        assert.equal(ticks[0].value, axis.lo);
        assert.equal(ticks.at(-1).value, axis.hi);
        assert.ok(ticks.every((tick, i) => !i || tick.value > ticks[i - 1].value));
        assert.ok(ticks.every((tick) => Number.isFinite(Number(tick.label.replaceAll(',', '')))));
        assert.equal(new Set(ticks.map((tick) => tick.label)).size, ticks.length);
        if (style !== 'line' || unit === '件') assert.ok(axis.lo <= 0 && axis.hi >= 0);
      }
    }
  }
});

test('explicit zero remains an observation while missing and nonfinite values are excluded', () => {
  const result = collect(
    [
      row(dates[0], 0),
      row(dates[1], 7, 'WX.01', { quality_flag: 'MISSING' }),
      row(dates[2], -3),
      row(dates[3], NaN),
    ],
    ['WX.01'],
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].values.size, 2);
  assert.equal(result[0].values.get(dates[0]), 0);
  assert.equal(result[0].values.get(dates[2]), -3);
  assert.ok(!result[0].values.has(dates[1]));
  assert.ok(!result[0].values.has(dates[3]));
});

test('temperature range bands do not bridge missing upper observations', () => {
  const series = collect(
    [
      row(dates[0], 10),
      row(dates[2], 12),
      row(dates[0], 5, 'WX.02'),
      row(dates[1], 6, 'WX.02'),
      row(dates[2], 7, 'WX.02'),
    ],
    ['WX.01', 'WX.02'],
  );
  const bands = dashboard.rangeBands(series);
  assert.equal(bands.length, 1);
  assert.equal(bands[0].runs.length, 2);
  assert.equal(bands[0].runs[0][0].date, dates[0]);
  assert.equal(bands[0].runs[1][0].date, dates[2]);
});

test('fixed scientific axes flag out-of-range observations without changing their values', () => {
  const values = new Map([
    [dates[0], -10],
    [dates[2], 20],
  ]);
  const axis = dashboard.bounds([{ unit: '℃', values }], [-5, 5], 'line');
  assert.equal(axis.lo, -5);
  assert.equal(axis.hi, 5);
  assert.equal(axis.overflow, true);
  assert.equal(values.get(dates[0]), -10);
  assert.equal(values.get(dates[2]), 20);
});

test('all-missing series does not produce fabricated zero statistics', () => {
  assert.equal(dashboard.summary([NaN, Infinity, undefined]), null);
  const axis = dashboard.bounds([], null, 'line');
  assert.equal(axis.lo, 0);
  assert.equal(axis.hi, 1);
});
