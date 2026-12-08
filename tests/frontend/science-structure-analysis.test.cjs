const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/science/structure-analysis.js', 'utf8');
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
