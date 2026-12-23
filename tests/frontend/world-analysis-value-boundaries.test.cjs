const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const source =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
const factory = vm.runInNewContext(source + '\ncreateObservationDashboard');
const dashboard = factory({
  catalog: [],
  groups: {},
});
const dates = ['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02'];
const series = (values) => ({ values: new Map(values.map((value, i) => [dates[i], value])) });

test('numeric display distinguishes actual zero from invalid or absent values', () => {
  assert.equal(dashboard.formatSeriesValue(0, '℃'), '0 ℃');
  for (const value of [null, undefined, NaN, Infinity, -Infinity, '', '0']) {
    assert.equal(dashboard.formatSeriesValue(value, '℃'), '欠測・未取得');
  }
  assert.equal(dashboard.formatSeriesValue(-12.5, '℃'), '-12.5 ℃');
});

test('scientific notation preserves sign and order of magnitude at display boundaries', () => {
  for (const value of [1e-12, -1e-12, 1e-4, -1e-4, 1e5, -1e5, 1e20, -1e20]) {
    const label = dashboard.formatSeriesValue(value, 'Pa');
    assert.match(label, /e[+-]\d+ Pa$/);
    assert.equal(Number(label.slice(0, -3)), value);
  }
  assert.equal(dashboard.formatSeriesValue(0.001, ''), '0.001');
  assert.equal(dashboard.formatSeriesValue(99999, ''), '99,999');
});

test('event values keep zero, negative values and literal long source text', () => {
  const text = '観測地点：' + '長い観測地点名・'.repeat(100) + '<測定> & 未確認';
  assert.equal(dashboard.formatEventValue({ value_text: text, canonical_unit: '' }), text);
  assert.equal(dashboard.formatEventValue({ value_numeric: 0, canonical_unit: '件' }), '0 件');
  assert.equal(dashboard.formatEventValue({ value_numeric: -3, canonical_unit: '℃' }), '-3 ℃');
  assert.equal(dashboard.formatEventValue({ value_numeric: Infinity }), '欠測・未取得');
  assert.equal(dashboard.formatEventValue({ value_text: '12 ℃', canonical_unit: '℃' }), '12 ℃');
});

test('long and unknown location labels preserve identification without guessing', () => {
  const name = '観測地点・'.repeat(100) + '標高100m <測定点>';
  const id = 'fixture:' + 'a'.repeat(512);
  assert.equal(dashboard.displayLocation(id, name), name);
  assert.equal(dashboard.displayLocation(id), '地点名未確認（' + id + '）');
  assert.equal(dashboard.displayLocation(''), '地点不明');
});

test('heatmap preserves leap day, gaps, zero and negative readings', () => {
  const values = series([0, null, -3, Infinity]);
  const result = dashboard.heatmapRows([values], dates[0], dates[3])[0];
  assert.equal(result.cells.length, 4);
  assert.equal(result.cells[1].date, '2024-02-29');
  assert.equal(result.cells[0].value, 0);
  assert.equal(result.cells[1].value, null);
  assert.equal(result.cells[2].value, -3);
  assert.equal(result.cells[3].value, null);
  assert.equal(result.stats.n, 2);
  assert.equal(result.stats.mean, -1.5);
  assert.equal(dashboard.heatmapRows([values], dates[3], dates[0]).length, 0);
});

test('all absent series do not produce a misleading zero summary', () => {
  assert.equal(dashboard.summary([null, undefined, NaN, Infinity]), null);
  const result = dashboard.summary([0, -3, 3, null, NaN]);
  assert.equal(result.n, 3);
  assert.equal(result.min, -3);
  assert.equal(result.max, 3);
  assert.equal(result.mean, 0);
  assert.equal(result.median, 0);
});

test('summary keeps finite means, medians and population spread at IEEE 754 limits', () => {
  const max = Number.MAX_VALUE;
  for (const [samples, mean, median, sd] of [
    [[max, max], max, max, 0],
    [[-max, max], 0, 0, max],
    [[1e-300, 2e-300], 1.5e-300, 1.5e-300, 5e-301],
    [[1e16, 1e16 + 2], 1e16, 1e16, 1],
    [[max, 3, -max], 1, 3, max * Math.sqrt(2 / 3)],
  ]) {
    const result = dashboard.summary(samples);
    assert.equal(result.mean, mean);
    assert.equal(result.median, median);
    assert.ok(sd === 0 ? result.sd === 0 : Math.abs(result.sd / sd - 1) < 1e-15);
  }
});

test('ordinary large, small and constant series have finite nondegenerate axis bounds', () => {
  const cases = [
    [1e-12, 2e-12],
    [-1e20, 1e20],
    [0, 0],
    [-3, -3],
  ];
  for (const values of cases) {
    const result = dashboard.bounds([series(values)], null, 'line');
    assert.ok(Number.isFinite(result.lo) && Number.isFinite(result.hi));
    assert.ok(result.hi > result.lo);
    assert.ok(result.lo <= Math.min(...values));
    assert.ok(result.hi >= Math.max(...values));
  }
});

test('five significant digits survive locale and scientific formatting', () => {
  assert.equal(dashboard.formatSeriesValue(0.0012345, 'm'), '0.0012345 m');
  assert.equal(dashboard.formatSeriesValue(-0.00012345, 'm'), '-1.2345e-4 m');
  assert.equal(dashboard.formatSeriesValue(123450, 'Pa'), '1.2345e+5 Pa');
});
