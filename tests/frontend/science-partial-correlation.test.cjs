const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code =
  fs.readFileSync('frontend/science/pearson-samples.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/partial-correlation.js', 'utf8');
const partial = vm.runInNewContext(code + '\nsciencePartialCorrelation');

test('common control can produce high marginal correlation but zero partial correlation', () => {
  const rows = [];
  for (const z of [-10, 10]) {
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) rows.push({ x: z + a, y: z + b, z });
    }
  }
  const result = partial(rows, 4);
  assert.equal(result.n, 8);
  assert.ok(Math.abs(result.r - 100 / 101) < 1e-12);
  assert.ok(Math.abs(result.partial) < 1e-12);
});

test('residual negative correlation is retained after controlling a third series', () => {
  const rows = [];
  for (const z of [-10, 10]) {
    for (const a of [-1, 1]) rows.push({ x: z + a, y: z - a, z });
  }
  const result = partial(rows, 4);
  assert.ok(result.r > 0.9);
  assert.ok(Math.abs(result.partial + 1) < 1e-12);
});

test('missing triples, insufficient samples and constant controls remain explicit', () => {
  const rows = [1, 2, 3, 4].map((x) => ({ x, y: x * x, z: 1 }));
  assert.equal(partial(rows, 4).reason, 'constant_series');
  assert.equal(partial(rows).reason, 'insufficient_pairs');
  assert.equal(partial([...rows, { x: null, y: 1, z: 2 }], 4).excluded, 1);
  assert.throws(() => partial(rows, 3), /minPairs/);
});

test('a series explained entirely by the control has no partial correlation', () => {
  const rows = [1, 2, 3, 4].map((z) => ({ x: 2 * z, y: z * z, z }));
  const result = partial(rows, 4);
  assert.equal(result.reason, 'near_collinear_control');
  assert.equal(result.partial, null);
});

test('partial correlation preserves representable variation after removing a common offset', () => {
  const samples = Array.from({ length: 32 }, (_, i) => ({
    x: i < 12 ? 1 : 1 + Number.EPSILON,
    y: i < 12 ? 0 : 1,
    z: i % 2,
  }));
  const result = partial(samples, 4);
  assert.equal(result.reason, null);
  assert.ok(Math.abs(result.r - 1) < 1e-12);
  assert.ok(Math.abs(result.partial - 1) < 1e-12);
});
