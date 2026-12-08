const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('frontend/science/periodic-analysis.js', 'utf8');
const analysis = vm.runInNewContext(code + '\ncreateSciencePeriodicAnalysis()');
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

test('FFT recovers an eight-day period and power', () => {
  const step = Math.PI / 4;
  const values = series(64, (i) => 20 + Math.sin(step * i));
  const result = analysis.spectrum(values);
  assert.equal(result.status, 'descriptive_only');
  let peak = result.bins[0];
  for (const bin of result.bins) {
    if (bin.powerFraction > peak.powerFraction) peak = bin;
  }
  assert.equal(peak.periodDays, 8);
  assert.ok(Math.abs(peak.powerFraction - 1) < 1e-12);
  let power = 0;
  for (const bin of result.bins) {
    power += bin.powerFraction;
  }
  assert.ok(Math.abs(power - 1) < 1e-12);
});

test('Nyquist power is not counted twice', () => {
  const values = series(32, (i) => {
    if (i % 2 === 0) return 1;
    return -1;
  });
  const result = analysis.spectrum(values);
  assert.equal(result.bins.at(-1).periodDays, 2);
  assert.ok(Math.abs(result.bins.at(-1).powerFraction - 1) < 1e-12);
});

test('FFT rejects gaps and unsupported inputs', () => {
  const values = series(32, (i) => i);
  values.delete(date(10));
  assert.equal(analysis.spectrum(values).status, 'missing_or_nonconsecutive');
  const constant = series(32, () => 5);
  const unsupported = series(30, (i) => i);
  assert.equal(analysis.spectrum(constant).status, 'constant_series');
  assert.equal(analysis.spectrum(unsupported).status, 'power_of_two_required');
});

test('seasonal decomposition recovers even periods', () => {
  const factors = [-3, 1, 3, -1];
  const values = series(40, (i) => {
    const trend = 10 + 2 * i;
    return trend + factors[i % 4];
  });
  const result = analysis.seasonal(values, 4);
  assert.equal(result.status, 'descriptive_only');
  assert.equal(result.points[0].trend, null);
  assert.equal(result.points.at(-1).residual, null);
  for (let i = 2; i < 38; i++) {
    const p = result.points[i];
    const expectedTrend = 10 + 2 * i;
    assert.ok(Math.abs(p.trend - expectedTrend) < 1e-12);
    assert.ok(Math.abs(p.seasonal - factors[i % 4]) < 1e-12);
    assert.ok(Math.abs(p.residual) < 1e-12);
  }
});

test('seasonal decomposition handles odd periods', () => {
  const factors = [-1, 0, 1];
  const values = series(18, (i) => {
    const trend = 2 * i;
    return trend + factors[i % 3];
  });
  const result = analysis.seasonal(values, 3);
  assert.equal(result.status, 'descriptive_only');
  assert.ok(Math.abs(result.points[7].residual) < 1e-12);
  const short = series(8, (i) => i);
  assert.equal(analysis.seasonal(short, 3).status, 'insufficient_cycles');
  const invalid = series(20, (i) => i);
  assert.throws(() => analysis.seasonal(invalid, 0), /invalid period/);
});
