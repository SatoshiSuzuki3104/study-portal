const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/pearson-samples.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/autocorrelation-profile.js', 'utf8');
const profile = vm.runInNewContext(code + '\nscienceAutocorrelationProfile');
function date(i) {
  const time = Date.UTC(2024, 1, 20 + i);
  return new Date(time).toISOString().slice(0, 10);
}
function series(n, fn) {
  const values = new Map();
  for (let i = 0; i < n; i++) {
    values.set(date(i), fn(i));
  }
  return values;
}

test('periodic series retains correlation signs', () => {
  const step = Math.PI / 3;
  const values = series(60, (i) => Math.sin(step * i));
  const result = profile(values, date(0), date(59), 12);
  assert.ok(Math.abs(result.profile[2].r + 1) < 1e-12);
  assert.ok(Math.abs(result.profile[5].r - 1) < 1e-12);
  assert.ok(Math.abs(result.profile[11].r - 1) < 1e-12);
});

test('missing calendar days reduce coverage', () => {
  const values = series(20, (i) => i);
  values.delete(date(9));
  const result = profile(values, date(0), date(19), 2);
  assert.equal(result.validDays, 19);
  assert.equal(result.profile[0].n, 17);
  assert.equal(result.profile[0].expected, 19);
  const expectedCoverage = 17 / 19;
  assert.ok(Math.abs(result.profile[0].coverage - expectedCoverage) < 1e-12);
  assert.ok(Math.abs(result.profile[0].r - 1) < 1e-12);
});

test('constant and sparse series are rejected', () => {
  const zeros = series(20, () => 0);
  const constant = profile(zeros, date(0), date(19), 1);
  assert.equal(constant.profile[0].status, 'constant_series');
  assert.equal(constant.profile[0].r, null);
  const few = series(12, (i) => i);
  const sparse = profile(few, date(0), date(39), 1);
  assert.equal(sparse.profile[0].status, 'insufficient_data');
  assert.equal(sparse.profile[0].r, null);
});

test('invalid dates and values are excluded', () => {
  const values = series(20, (i) => i);
  values.set('2024-02-30', 10);
  values.set(date(2), NaN);
  values.set(date(3), null);
  const result = profile(values, date(0), date(19), 1);
  assert.equal(result.validDays, 18);
  assert.throws(() => profile(values, '2024-02-30', date(19)), /invalid period/);
  assert.throws(() => profile(values, date(0), date(19), 367), /invalid maxLag/);
});

test('lag Pearson retains negative correlation for a one-ULP oscillation', () => {
  const values = series(32, (i) => (i % 2 ? 1 + Number.EPSILON : 1));
  const result = profile(values, date(0), date(31), 2);
  assert.ok(Math.abs(result.profile[0].r + 1) < 1e-12);
  assert.ok(Math.abs(result.profile[1].r - 1) < 1e-12);
});
