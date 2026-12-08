const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/science/autocorrelation-profile.js', 'utf8');
const profile = vm.runInNewContext(code + '\nscienceAutocorrelationProfile');
const date = (i) => new Date(Date.UTC(2024, 1, 20 + i)).toISOString().slice(0, 10);
function series(n, fn) {
  const entries = Array.from({ length: n }, (_, i) => [date(i), fn(i)]);
  return new Map(entries);
}

test('periodic series retains alternating sign and positive period correlation', () => {
  const step = Math.PI / 3;
  const values = series(60, (i) => Math.sin(step * i));
  const result = profile(values, date(0), date(59), 12);
  assert.ok(Math.abs(result.profile[2].r + 1) < 1e-12);
  assert.ok(Math.abs(result.profile[5].r - 1) < 1e-12);
  assert.ok(Math.abs(result.profile[11].r - 1) < 1e-12);
});

test('missing calendar days reduce paired coverage rather than compressing time', () => {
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

test('constant values and sparse coverage do not become zero correlation', () => {
  const constant = profile(series(20, () => 0), date(0), date(19), 1);
  assert.equal(constant.profile[0].status, 'constant_series');
  assert.equal(constant.profile[0].r, null);
  const sparse = profile(series(12, (i) => i), date(0), date(39), 1);
  assert.equal(sparse.profile[0].status, 'insufficient_data');
  assert.equal(sparse.profile[0].r, null);
});

test('invalid dates and nonfinite values are excluded and invalid periods rejected', () => {
  const values = series(20, (i) => i);
  values.set('2024-02-30', 10);
  values.set(date(2), NaN);
  values.set(date(3), null);
  const result = profile(values, date(0), date(19), 1);
  assert.equal(result.validDays, 18);
  assert.throws(() => profile(values, '2024-02-30', date(19)), /invalid period/);
  assert.throws(() => profile(values, date(0), date(19), 367), /invalid maxLag/);
});
