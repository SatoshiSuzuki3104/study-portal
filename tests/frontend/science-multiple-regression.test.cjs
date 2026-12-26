const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code =
  fs.readFileSync('frontend/science/pearson-samples.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/multiple-regression.js', 'utf8');
const regression = vm.runInNewContext(code + '\nscienceMultipleRegression');
const rows = [];
for (const a of [-1, 1]) {
  for (const b of [-1, 1]) {
    for (const c of [-1, 1]) rows.push({ x: [a, b], y: 10 + 3 * a + 4 * b + 2 * c });
  }
}

test('orthogonal predictors recover independent analytical coefficients and residual power', () => {
  const fit = regression(rows, 2, 4);
  assert.equal(fit.status, 'descriptive_only');
  assert.ok(Math.abs(fit.standardizedCoefficients[0] - 3 / Math.sqrt(29)) < 1e-12);
  assert.ok(Math.abs(fit.standardizedCoefficients[1] - 4 / Math.sqrt(29)) < 1e-12);
  assert.ok(Math.abs(fit.r2 - 25 / 29) < 1e-12);
  assert.ok(Math.abs(fit.adjustedR2 - (1 - (4 / 29) * (7 / 5))) < 1e-12);
  assert.ok(Math.abs(fit.rmseStandardized - 2 / Math.sqrt(29)) < 1e-12);
});

test('unit scaling leaves standardized coefficients unchanged', () => {
  const scaled = rows.map((r) => ({ x: [r.x[0] * 1000, r.x[1] / 100], y: r.y * 7 }));
  const a = regression(rows, 2, 4);
  const b = regression(scaled, 2, 4);
  assert.ok(Math.abs(a.r2 - b.r2) < 1e-12);
  for (let i = 0; i < 2; i++) {
    assert.ok(Math.abs(a.standardizedCoefficients[i] - b.standardizedCoefficients[i]) < 1e-12);
  }
});

test('duplicate predictors and constant response do not produce a misleading model', () => {
  const duplicate = rows.map((r) => ({ x: [r.x[0], r.x[0]], y: r.y }));
  assert.equal(regression(duplicate, 2, 4).status, 'near_collinear_predictors');
  const constant = rows.map((r) => ({ ...r, y: 1 }));
  assert.equal(regression(constant, 2, 4).status, 'constant_series');
});

test('missing values and malformed predictor lengths are excluded explicitly', () => {
  const input = [...rows, { x: [null, 2], y: 3 }, { x: [1], y: 2 }];
  const fit = regression(input, 2, 4);
  assert.equal(fit.n, 8);
  assert.equal(fit.excluded, 2);
  assert.equal(regression(input, 2).status, 'insufficient_samples');
  assert.throws(() => regression(input, 2, 3), /invalid minimum/);
});

test('correlated predictors recover exact conditional coefficients', () => {
  const data = rows.map((r) => {
    const [a, b] = r.x;
    return { x: [a, a + b], y: 2 * a - 3 * (a + b) };
  });
  const fit = regression(data, 2, 4);
  assert.equal(fit.status, 'descriptive_only');
  assert.ok(Math.abs(fit.standardizedCoefficients[0] - 2 / Math.sqrt(10)) < 1e-12);
  const expected = (-3 * Math.sqrt(2)) / Math.sqrt(10);
  assert.ok(Math.abs(fit.standardizedCoefficients[1] - expected) < 1e-12);
  assert.ok(Math.abs(fit.r2 - 1) < 1e-12);
});

test('a representable one-ULP change retains perfect linear fit after centering', () => {
  const data = Array.from({ length: 32 }, (_, i) => ({
    x: [i < 12 ? 1 : 1 + Number.EPSILON],
    y: i < 12 ? 0 : 1,
  }));
  const fit = regression(data, 1, 4);
  assert.equal(fit.status, 'descriptive_only');
  assert.ok(Math.abs(fit.standardizedCoefficients[0] - 1) < 1e-12);
  assert.ok(Math.abs(fit.r2 - 1) < 1e-12);
  assert.ok(fit.rmseStandardized < 1e-12);
});
