const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/daily-analysis-contract.js', 'utf8');
const prepare = vm.runInNewContext(code + '\nprepareScienceDailyInput');
const start = '2024-02-28';
const end = '2024-03-02';
const record = (date, value, quality = 'valid') => ({ date, value, quality });
const series = (id, records) => ({
  id,
  unit: 'degC',
  location: 'fixture-station',
  source: 'fixture-source',
  aggregation: 'daily',
  kind: 'OBS',
  records,
});

test('aligns valid leap-day observations and preserves zero', () => {
  const a = series('a', [record(start, 0), record('2024-02-29', 2), record(end, 4)]);
  const b = series('b', [record(start, 1), record('2024-03-01', 3), record(end, 5)]);
  const result = prepare([a, b], start, end);
  assert.equal(result.expectedDays, 4);
  assert.equal(result.completeDays, 2);
  assert.equal(result.completeCoverage, 0.5);
  assert.equal(result.metadata[0].coverage, 0.75);
  assert.equal(result.contiguous, false);
  assert.equal(JSON.stringify(result.dates), JSON.stringify([start, end]));
  assert.equal(JSON.stringify(result.rows), '[[0,1],[4,5]]');
});

test('invalid quality and nonfinite values are excluded without imputation', () => {
  const a = series('a', [
    record(start, 0),
    record('2024-02-29', 2, 'invalid'),
    record('2024-03-01', null),
    record(end, Infinity),
  ]);
  const result = prepare([a], start, end);
  assert.equal(result.metadata[0].suppliedDays, 4);
  assert.equal(result.metadata[0].validDays, 1);
  assert.equal(result.completeDays, 1);
  assert.equal(result.dailySeries[0][0][1], 0);
});

test('ambiguous series and duplicate dates fail closed', () => {
  const a = series('a', [record(start, 1)]);
  assert.throws(() => prepare([a, a], start, end), /duplicate series/);
  const b = series('b', [record(start, 1), record(start, 2)]);
  assert.throws(() => prepare([b], start, end), /duplicate date/);
  assert.throws(() => prepare([{ ...a, source: '' }], start, end), /missing source/);
  assert.throws(() => prepare([{ ...a, aggregation: 'hourly' }], start, end), /daily/);
});

test('invalid calendar dates and inverted periods are rejected', () => {
  assert.throws(() => prepare([series('a', [])], '2024-02-30', end), /invalid date/);
  assert.throws(() => prepare([series('a', [])], end, start), /invalid period/);
});

test('ordered output is a snapshot independent of input record order', () => {
  const a = series('a', [record(end, 4), record(start, 1)]);
  const result = prepare([a], start, end);
  a.records[0].value = 999;
  assert.equal(result.dailySeries[0][0][0], start);
  assert.equal(result.dailySeries[0][1][1], 4);
});

test('different declared series kinds cannot enter a joint analysis', () => {
  const obs = series('obs', [record(start, 0)]);
  const forecast = { ...series('forecast', [record(start, 1)]), kind: 'FCST' };
  const estimate = { ...series('estimate', [record(start, 2)]), kind: 'EST' };
  for (const pair of [
    [obs, forecast],
    [forecast, obs],
    [obs, estimate],
    [forecast, estimate],
  ]) {
    assert.throws(() => prepare(pair, start, end), /mixed series kinds/);
  }
});

test('explicit record kind must match the series kind within the analysis window', () => {
  const a = series('a', [{ ...record(start, 1), kind: 'FCST' }]);
  assert.throws(() => prepare([a], start, end), /record kind/);
  a.records[0].kind = null;
  assert.throws(() => prepare([a], start, end), /record kind/);
  a.records[0].kind = 'OBS';
  assert.equal(prepare([a], start, end).rows[0][0], 1);
  a.records.push({ ...record('2024-03-03', 2), kind: 'FCST' });
  assert.equal(prepare([a], start, end).completeDays, 1);
});

test('homogeneous forecasts and estimates retain their declared kind and zero', () => {
  for (const kind of ['FCST', 'EST']) {
    const a = { ...series('a', [record(start, 0)]), kind };
    const b = { ...series('b', [record(start, 2)]), kind };
    const result = prepare([a, b], start, end);
    assert.equal(result.metadata[0].kind, kind);
    assert.equal(result.rows[0][0], 0);
  }
});
