const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/pearson-samples.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/periodic-analysis.js', 'utf8');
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

test('FFT matches an independent direct-DFT reference for mixed frequencies', () => {
  const n = 32;
  const values = series(n, (i) => {
    const first = 3 * Math.sin((2 * Math.PI * 4 * i) / n);
    const second = 2 * Math.cos((2 * Math.PI * 8 * i) / n);
    return 10 + first + second;
  });
  const result = analysis.spectrum(values);
  assert.equal(result.status, 'descriptive_only');

  const samples = [...values.values()];
  const mean = samples.reduce((sum, value) => sum + value, 0) / n;
  const centered = samples.map((value) => value - mean);
  const energy = centered.reduce((sum, value) => sum + value ** 2, 0);

  for (let k = 1; k <= n / 2; k++) {
    let real = 0;
    let imag = 0;
    for (let i = 0; i < n; i++) {
      const angle = (2 * Math.PI * k * i) / n;
      real += centered[i] * Math.cos(angle);
      imag -= centered[i] * Math.sin(angle);
    }
    const weight = k === n / 2 ? 1 : 2;
    const expectedPower = (weight * (real ** 2 + imag ** 2)) / (n * energy);
    const actual = result.bins[k - 1];
    assert.equal(actual.frequency, k / n);
    assert.equal(actual.periodDays, n / k);
    assert.ok(Math.abs(actual.powerFraction - expectedPower) < 1e-10);
  }
  const totalPower = result.bins.reduce((sum, bin) => sum + bin.powerFraction, 0);
  assert.ok(Math.abs(totalPower - 1) < 1e-10);
});

test('daily input rejects non-finite values, duplicate dates, and invalid dates', () => {
  const nonFinite = series(16, (i) => (i === 5 ? Number.NaN : i));
  assert.equal(analysis.spectrum(nonFinite).status, 'missing_or_nonconsecutive');

  const infinite = series(16, (i) => (i === 7 ? Number.POSITIVE_INFINITY : i));
  assert.equal(analysis.spectrum(infinite).status, 'missing_or_nonconsecutive');

  const duplicate = [
    ['2024-02-20', 1],
    ['2024-02-20', 2],
    ...Array.from({ length: 14 }, (_, i) => [date(i + 1), i + 3]),
  ];
  assert.equal(analysis.spectrum(duplicate).status, 'missing_or_nonconsecutive');

  assert.throws(() => analysis.spectrum([['2024-02-30', 1]]), /invalid date/);
});

test('seasonal decomposition reports numeric overflow instead of returning invalid values', () => {
  const values = series(1024, (i) => (i % 2 === 0 ? 1e308 : 0));
  const result = analysis.seasonal(values, 2);
  assert.equal(result.status, 'numeric_overflow');
});

test('FFT removes the DC offset before computing normalized one-sided power', () => {
  const values = series(32, (i) => (i % 4 === 0 ? 1 + Number.EPSILON : 1));
  const result = analysis.spectrum(values);
  assert.equal(result.status, 'descriptive_only');
  const byFrequency = new Map(result.bins.map((bin) => [bin.frequency, bin.powerFraction]));
  assert.ok(Math.abs(byFrequency.get(0.25) - 2 / 3) < 1e-12);
  assert.ok(Math.abs(byFrequency.get(0.5) - 1 / 3) < 1e-12);
  assert.ok(Math.abs(result.bins.reduce((sum, bin) => sum + bin.powerFraction, 0) - 1) < 1e-12);
});
