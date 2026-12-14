const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/science/analysis-engine.js', 'utf8');
const factory = vm.runInNewContext(code + '\ncreateScienceAnalysisEngine');
const request = { methodId: 'fixture', series: [{}], start: '2024-01-01', end: '2024-01-10' };
const input = {
  expectedDays: 10,
  completeDays: 10,
  completeCoverage: 1,
  contiguous: true,
  metadata: [],
};
const method = {
  id: 'fixture',
  revision: '1',
  minSeries: 1,
  maxSeries: 1,
  minDays: 10,
  minCoverage: 0.8,
  requiresContiguous: true,
  run: async () => ({ status: 'descriptive_only', value: 0 }),
};

test('registered method returns result and scientific limitations', async () => {
  const engine = factory({ prepare: () => input, methods: [method] });
  const result = await engine.run(request);
  assert.equal(result.schema, 'nexus.analysis-result.v1');
  assert.equal(result.revision, '1');
  assert.equal(result.result.value, 0);
  assert.equal(result.quality.completeDays, 10);
  assert.ok(result.warnings.includes('causality_not_established'));
});

test('unregistered methods never invoke the input adapter', async () => {
  const engine = factory({
    prepare: () => assert.fail('unexpected adapter call'),
    methods: [],
  });
  assert.equal((await engine.run(request)).status, 'unavailable');
});

test('series count, missing coverage and nonconsecutive data block execution', async () => {
  const blocked = { ...method, run: () => assert.fail('unexpected execution') };
  const engine = factory({
    prepare: () => ({ ...input, completeDays: 7, completeCoverage: 0.7, contiguous: false }),
    methods: [blocked],
  });
  assert.equal((await engine.run(request)).status, 'insufficient_data');
  assert.equal((await engine.run({ ...request, series: [] })).status, 'invalid_series_count');
  const gaps = factory({
    prepare: () => ({ ...input, completeDays: 9, completeCoverage: 0.9, contiguous: false }),
    methods: [blocked],
  });
  assert.equal((await gaps.run(request)).status, 'insufficient_data');
});

test('invalid registry entries and duplicate method identifiers are rejected', () => {
  assert.throws(() => factory({ prepare: () => input, methods: [method, method] }));
  const invalid = { ...method, minCoverage: 2 };
  assert.throws(() => factory({ prepare: () => input, methods: [invalid] }));
});

test('method failures propagate instead of being replaced with successful results', async () => {
  const engine = factory({
    prepare: () => input,
    methods: [{ ...method, run: () => ({ value: 1 }) }],
  });
  await assert.rejects(() => engine.run(request), /explicit status/);
});

test('invalid input is rejected without executing the statistical method', async () => {
  const blocked = { ...method, run: () => assert.fail('unexpected execution') };
  const engine = factory({
    prepare: () => {
      throw new TypeError('mixed series kinds');
    },
    methods: [blocked],
  });
  assert.equal((await engine.run({ ...request, series: null })).status, 'invalid_input');
  assert.equal((await engine.run(request)).status, 'invalid_input');
  assert.equal((await engine.run(request)).result, null);
  const dates = factory({
    prepare: () => {
      throw new RangeError('invalid date');
    },
    methods: [blocked],
  });
  assert.equal((await dates.run(request)).status, 'invalid_input');
});

test('malformed input quality cannot bypass the applicability gate', async () => {
  const blocked = { ...method, run: () => assert.fail('unexpected execution') };
  for (const malformed of [
    null,
    { ...input, expectedDays: 0 },
    { ...input, completeDays: NaN },
    { ...input, completeDays: 11 },
    { ...input, completeCoverage: NaN },
    { ...input, completeCoverage: 0.9 },
    { ...input, contiguous: 'true' },
    { ...input, metadata: null },
  ]) {
    const engine = factory({ prepare: () => malformed, methods: [blocked] });
    const result = await engine.run(request);
    assert.equal(result.status, 'invalid_input_quality');
    assert.equal(result.result, null);
  }
});

test('unexpected adapter and calculation errors are not hidden', async () => {
  const engine = factory({
    prepare: () => {
      throw new Error('unexpected adapter failure');
    },
    methods: [method],
  });
  await assert.rejects(() => engine.run(request), /unexpected adapter failure/);
  const calculation = factory({
    prepare: () => input,
    methods: [
      {
        ...method,
        run: () => {
          throw new RangeError('calculation failure');
        },
      },
    ],
  });
  await assert.rejects(() => calculation.run(request), /calculation failure/);
});
