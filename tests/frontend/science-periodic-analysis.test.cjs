const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/science/periodic-analysis.js', 'utf8');
const analysis = vm.runInNewContext(code + '\ncreateSciencePeriodicAnalysis()');
const date = (i) => new Date(Date.UTC(2024, 1, 20 + i)).toISOString().slice(0, 10);
function series(n, fn) {
  const entries = Array.from({ length: n }, (_, i) => [date(i), fn(i)]);
  return new Map(entries);
}

test('FFT recovers an exact eight-day sinusoid and conserves normalized power', () => {
  const step = Math.PI / 4;
  const values = series(64, (i) => 20 + Math.sin(step * i));
  const result = analysis.spectrum(values);
  assert.equal(result.status, 'descriptive_only');
  const peak = result.bins.reduce((a, b) => {
    return a.powerFraction > b.powerFraction ? a : b;
  });
  assert.equal(peak.periodDays, 8);
  assert.ok(Math.abs(peak.powerFraction - 1) < 1e-12);
  const power = result.bins.reduce((s, b) => s + b.powerFraction, 0);
  assert.ok(Math.abs(power - 1) < 1e-12);
});

test('Nyquist power is not counted twice', () => {
  const values = series(32, (i) => (i % 2 === 0 ? 1 : -1));
  const result = analysis.spectrum(values);
  assert.equal(result.bins.at(-1).periodDays, 2);
  assert.ok(Math.abs(result.bins.at(-1).powerFraction - 1) < 1e-12);
});

test('FFT rejects gaps, constants and unsupported sample lengths explicitly', () => {
  const values = series(32, (i) => i);
  values.delete(date(10));
  assert.equal(analysis.spectrum(values).status, 'missing_or_nonconsecutive');
  assert.equal(analysis.spectrum(series(32, () => 5)).status, 'constant_series');
  assert.equal(analysis.spectrum(series(30, (i) => i)).status, 'power_of_two_required');
});

test('seasonal decomposition recovers trend and even-period factors', () => {
  const factors = [-3, 1, 3, -1];
  const values = series(40, (i) => 10 + 2 * i + factors[i % 4]);
  const result = analysis.seasonal(values, 4);
  assert.equal(result.status, 'descriptive_only');
  assert.equal(result.points[0].trend, null);
  assert.equal(result.points.at(-1).residual, null);
  for (let i = 2; i < 38; i++) {
    const p = result.points[i];
    assert.ok(Math.abs(p.trend - (10 + 2 * i)) < 1e-12);
    assert.ok(Math.abs(p.seasonal - factors[i % 4]) < 1e-12);
    assert.ok(Math.abs(p.residual) < 1e-12);
  }
});

test('odd seasonal periods and insufficient cycles are handled explicitly', () => {
  const factors = [-1, 0, 1];
  const values = series(18, (i) => 2 * i + factors[i % 3]);
  const result = analysis.seasonal(values, 3);
  assert.equal(result.status, 'descriptive_only');
  assert.ok(Math.abs(result.points[7].residual) < 1e-12);
  const short = series(8, (i) => i);
  assert.equal(analysis.seasonal(short, 3).status, 'insufficient_cycles');
  assert.throws(() => analysis.seasonal(series(20, (i) => i), 0), /invalid period/);
});
