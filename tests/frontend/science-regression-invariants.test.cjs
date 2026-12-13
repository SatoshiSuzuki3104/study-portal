const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
const factory = vm.runInNewContext(code + '\ncreateObservationDashboard');
const d = factory({
  catalog: [],
  groups: {},
  validate: (r) => r,
  numeric: (r) => Number.isFinite(r.payload.value_numeric),
  partialRecord: (r) => r.payload.partial === true,
});

test('positive lag pairs A with later B across a leap day without filling gaps', () => {
  const a = new Map([
    ['2024-02-28', 0],
    ['2024-02-29', 2],
    ['2024-03-01', 9],
    ['2024-03-02', 4],
  ]);
  const b = new Map([
    ['2024-02-29', 1],
    ['2024-03-01', 5],
    ['2024-03-03', 9],
  ]);
  const pairs = d.pairedDays(a, b, 1);
  assert.equal(pairs.length, 3);
  assert.equal(pairs[0].dateB, '2024-02-29');
  assert.equal(pairs[0].x, 0);
  assert.equal(pairs[2].dateA, '2024-03-02');
  const fit = d.pairRegression(pairs);
  assert.ok(Math.abs(fit.slope - 2) < 1e-12);
  assert.ok(Math.abs(fit.intercept - 1) < 1e-12);
  assert.ok(Math.abs(fit.r - 1) < 1e-12);
  assert.ok(fit.rmse < 1e-12);
  assert.equal(a.size, 4);
  assert.equal(b.size, 3);
});

test('regression does not turn insufficient or constant samples into zero correlation', () => {
  assert.equal(d.pairRegression([{ x: 1, y: 2 }]), null);
  assert.equal(
    d.pairRegression([
      { x: 1, y: 2 },
      { x: 1, y: 3 },
      { x: 1, y: 4 },
    ]),
    null,
  );
});

test('negative linear regression preserves sign and squared correlation', () => {
  const fit = d.pairRegression([
    { x: 0, y: 10 },
    { x: 1, y: 7 },
    { x: 2, y: 4 },
    { x: 3, y: 1 },
  ]);
  assert.ok(Math.abs(fit.slope + 3) < 1e-12);
  assert.ok(Math.abs(fit.r + 1) < 1e-12);
  assert.ok(Math.abs(fit.r2 - 1) < 1e-12);
});

test('daily trend measures elapsed calendar days and never treats gaps as daily jumps', () => {
  const values = new Map([
    ['2024-02-28', 0],
    ['2024-02-29', 2],
    ['2024-03-03', 8],
    ['2024-03-04', 10],
    ['2024-02-30', 999],
    ['2024-03-05', NaN],
  ]);
  const trend = d.dailyTrend(values);
  assert.equal(trend.n, 4);
  assert.equal(trend.span, 5);
  assert.ok(Math.abs(trend.coverage - 4 / 6) < 1e-12);
  assert.ok(Math.abs(trend.slope - 2) < 1e-12);
  assert.equal(trend.largest.delta, 2);
});

test('moving average requires consecutive valid days and restarts after a gap', () => {
  const values = new Map([
    ['2024-02-28', 0],
    ['2024-02-29', 2],
    ['2024-03-02', 100],
    ['2024-03-03', 104],
    ['2024-03-04', 108],
  ]);
  const result = d.movingAverage(values, 2);
  assert.equal(result.size, 3);
  assert.equal(result.get('2024-02-29'), 1);
  assert.equal(result.has('2024-03-02'), false);
  assert.equal(result.get('2024-03-03'), 102);
  assert.equal(result.get('2024-03-04'), 106);
});

test('moving average retains small readings as large values cancel and leave the window', () => {
  const values = new Map([
    ['2024-02-26', 1e15],
    ['2024-02-27', 0.2],
    ['2024-02-28', -1e15],
    ['2024-02-29', 2],
    ['2024-03-01', 3],
    ['2024-03-02', 4],
  ]);
  const result = d.movingAverage(values, 3);
  assert.equal(result.get('2024-02-28'), 0.2 / 3);
  assert.equal(result.get('2024-03-02'), 3);
});

test('long moves across multiple magnitude scales retain the remaining residual', () => {
  const start = Date.UTC(2024, 0, 1);
  const values = new Map(
    Array.from({ length: 366 }, (_, i) => [
      new Date(start + i * 86400000).toISOString().slice(0, 10),
      [1e100, 1e50, 1, -1e100, -1e50][i] ?? (i === 365 ? 1e100 : 0),
    ]),
  );
  const result = d.movingAverage(values, 365);
  assert.deepEqual([...result.values()], [1 / 365, 1 / 365]);
});

test('MAD includes finite observations whose raw deviation overflows', () => {
  const m = Number.MAX_VALUE;
  const readings = [
    -m,
    0.6 * m,
    0.6 * m,
    0.6 * m,
    0.7 * m,
    0.7 * m,
    0.7 * m,
    0.8 * m,
    0.8 * m,
    0.8 * m,
  ];
  const start = Date.UTC(2024, 0, 1);
  const values = new Map(
    readings.map((value, i) => [new Date(start + i * 86400000).toISOString().slice(0, 10), value]),
  );
  const result = d.madCandidates(values);
  assert.equal(result.center, 0.7 * m);
  assert.ok(Math.abs(result.mad / m - 0.1) < 1e-15);
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].value, -m);
  assert.ok(Math.abs(result.candidates[0].score + 0.67448975 * 17) < 1e-12);
});

test('overflow-safe moving averages roll across consecutive days and reset across gaps', () => {
  const max = Number.MAX_VALUE;
  const tiny = Number.MIN_VALUE;
  const values = new Map([
    ['2024-02-25', max],
    ['2024-02-26', max],
    ['2024-02-27', max],
    ['2024-02-28', max],
    ['2024-02-29', -max],
    ['2024-03-01', 3 * tiny],
    ['2024-03-03', tiny],
    ['2024-03-04', 2 * tiny],
    ['2024-03-05', 0],
  ]);
  const result = d.movingAverage(values, 3);
  assert.equal(result.get('2024-02-27'), max);
  assert.equal(result.get('2024-02-28'), max);
  assert.equal(result.get('2024-03-01'), tiny);
  assert.equal(result.has('2024-03-04'), false);
  assert.equal(result.get('2024-03-05'), tiny);
  assert.equal(d.movingAverage(values, 2).get('2024-03-04'), 2 * tiny);
});

test('paired correlation and regression survive underflow and overflow of raw moments', () => {
  for (const magnitude of [1e-200, 1e200, Number.MAX_VALUE]) {
    const xs = [-magnitude, 0, magnitude];
    const ys = xs.map((x) => -x);
    const fit = d.pairRegression(xs.map((x, i) => ({ x, y: ys[i] })));
    assert.equal(fit.slope, -1);
    assert.equal(fit.intercept, 0);
    assert.equal(fit.r, -1);
    assert.equal(fit.rmse, 0);
    const r = d.correlation(new Map(xs.entries()), new Map(ys.entries()));
    assert.equal(r.r, -1);
  }
});

test('nonlinear residual error matches an independent analytical result', () => {
  const fit = d.pairRegression([
    { x: -1, y: 1 },
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ]);
  assert.ok(Math.abs(fit.slope) < 1e-12);
  assert.ok(Math.abs(fit.intercept - 2 / 3) < 1e-12);
  assert.ok(Math.abs(fit.r) < 1e-12);
  assert.ok(Math.abs(fit.rmse - Math.sqrt(2) / 3) < 1e-12);
});
