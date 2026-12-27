const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code =
  fs.readFileSync('frontend/science/pearson-samples.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/structure-analysis.js', 'utf8');
const analysis = vm.runInNewContext(code + '\ncreateScienceStructureAnalysis()');

test('PCA recovers rank-one structure after unit scaling', () => {
  const rows = Array.from({ length: 20 }, (_, i) => [i, 100 * i, -i]);
  const result = analysis.pca(rows, 3);
  assert.equal(result.status, 'descriptive_only');
  assert.ok(Math.abs(result.components[0].eigenvalue - 3) < 1e-10);
  assert.ok(Math.abs(result.components[0].explainedFraction - 1) < 1e-10);
  const weights = result.components[0].weights;
  assert.ok(Math.abs(weights[0] - weights[1]) < 1e-10);
  assert.ok(Math.abs(weights[0] + weights[2]) < 1e-10);
});

test('PCA orthogonal inputs have equal eigenvalues and explicit exclusions', () => {
  const rows = Array.from({ length: 20 }, (_, i) => [i % 2, Math.floor(i / 2) % 2]);
  rows.push([null, 1]);
  const result = analysis.pca(rows, 2);
  assert.equal(result.n, 20);
  assert.equal(result.excluded, 1);
  for (const c of result.components) assert.ok(Math.abs(c.eigenvalue - 1) < 1e-10);
  const constant = rows.map((r) => [r[0], 1]);
  assert.equal(analysis.pca(constant, 2).status, 'constant_series');
});

test('single mean shift identifies the first index of the new segment', () => {
  const values = [...new Array(20).fill(3), ...new Array(30).fill(9)];
  const result = analysis.meanShift(values);
  assert.equal(result.status, 'candidate_only');
  assert.equal(result.index, 20);
  assert.ok(Math.abs(result.explainedFraction - 1) < 1e-12);
});

test('mean shift rejects insufficient, missing and constant observations', () => {
  assert.equal(analysis.meanShift([1, 2]).status, 'insufficient_samples');
  assert.equal(analysis.meanShift(new Array(20).fill(0)).status, 'constant_series');
  const values = new Array(20).fill(0);
  values[10] = null;
  assert.equal(analysis.meanShift(values).status, 'missing_values');
});

test('PCA and mean shift retain variations at the floating-point precision boundary', () => {
  const values = Array.from({ length: 31 }, (_, i) => (i < 12 ? 1 : 1 + Number.EPSILON));
  const shift = analysis.meanShift(values);
  assert.equal(shift.index, 12);
  assert.ok(Math.abs(shift.explainedFraction - 1) < 1e-12);
  const pca = analysis.pca(
    values.map((value, i) => [value, i < 12 ? 0 : 1]),
    2,
  );
  assert.equal(pca.status, 'descriptive_only');
  assert.ok(Math.abs(pca.components[0].eigenvalue - 2) < 1e-10);
  assert.ok(Math.abs(pca.components[1].eigenvalue) < 1e-10);
});

test('sparse arrays cannot masquerade as finite observations', () => {
  const values = new Array(32).fill(0);
  delete values[12];
  values.fill(10, 16);
  assert.equal(analysis.meanShift(values).status, 'missing_values');
  const rows = Array.from({ length: 20 }, (_, i) => [i, 2 * i]);
  delete rows[5][0];
  const pca = analysis.pca(rows, 2);
  assert.equal(pca.status, 'descriptive_only');
  assert.equal(pca.n, 19);
  assert.equal(pca.excluded, 1);
  assert.ok(Math.abs(pca.components[0].eigenvalue - 2) < 1e-10);
});

test('opposite extreme values and subnormal values remain finite', () => {
  for (const magnitude of [Number.MAX_VALUE, Number.MIN_VALUE]) {
    const values = Array.from({ length: 32 }, (_, i) => (i < 16 ? -magnitude : magnitude));
    const shift = analysis.meanShift(values);
    assert.equal(shift.status, 'candidate_only');
    assert.equal(shift.index, 16);
    assert.ok(Math.abs(shift.explainedFraction - 1) < 1e-12);
    const pca = analysis.pca(
      values.map((value) => [value, -value]),
      2,
    );
    assert.equal(pca.status, 'descriptive_only');
    assert.ok(Math.abs(pca.components[0].eigenvalue - 2) < 1e-10);
    assert.ok(Math.abs(pca.components[1].eigenvalue) < 1e-10);
  }
});
