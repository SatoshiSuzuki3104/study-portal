const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/science/method-registry.js', 'utf8');
const registry = vm.runInNewContext(code + '\ncreateScienceMethodRegistry');
const input = {
  start: '2024-01-01',
  end: '2024-01-02',
  rows: [
    [1, 2, 3],
    [4, 5, 6],
  ],
  metadata: [{ id: 'y' }, { id: 'x1' }, { id: 'x2' }],
  dailySeries: [
    [
      ['2024-01-01', 1],
      ['2024-01-02', 4],
    ],
  ],
};

test('missing dependencies are not advertised as registered methods', () => {
  assert.equal(registry({}).length, 0);
  const methods = registry({ pca: () => ({ status: 'descriptive_only' }) });
  assert.equal(methods.length, 1);
  assert.equal(methods[0].id, 'pca');
});

test('multiple regression preserves explicit response and predictor order', () => {
  const methods = registry({
    regression: (rows, count, minimum) => {
      const expected = [
        { y: 1, x: [2, 3] },
        { y: 4, x: [5, 6] },
      ];
      assert.equal(JSON.stringify(rows), JSON.stringify(expected));
      assert.equal(count, 2);
      assert.equal(minimum, 10);
      return { status: 'descriptive_only' };
    },
  });
  assert.equal(methods[0].run(input, {}).status, 'descriptive_only');
});

test('partial correlation preserves failure reason', () => {
  const methods = registry({
    partial: (rows) => {
      assert.equal(rows[0].z, 3);
      return { reason: 'constant_series', partial: null };
    },
  });
  assert.equal(methods[0].run(input, {}).status, 'constant_series');
});

test('FFT and seasonal methods require contiguous inputs and preserve module status', () => {
  const methods = registry({
    spectrum: (values) => {
      assert.equal(values.get('2024-01-01'), 1);
      return { status: 'unsupported_length' };
    },
    seasonal: (values, period) => {
      assert.equal(values.size, 2);
      assert.equal(period, 7);
      return { status: 'insufficient_cycles' };
    },
  });
  assert.equal(methods[0].requiresContiguous, true);
  assert.equal(methods[1].requiresContiguous, true);
  assert.equal(methods[0].run(input, {}).status, 'unsupported_length');
  assert.equal(methods[1].run(input, { period: 7 }).status, 'insufficient_cycles');
});

test('mean shift forwards ordered scalar values and segment length', () => {
  const methods = registry({
    meanShift: (values, minimum) => {
      assert.equal(JSON.stringify(values), '[1,4]');
      assert.equal(minimum, 10);
      return { status: 'candidate_only' };
    },
  });
  assert.equal(methods[0].run(input, { minSegment: 10 }).status, 'candidate_only');
});

test('unavailable autocorrelation lags cannot masquerade as a successful analysis', () => {
  const methods = registry({
    autocorrelation: () => ({ profile: [{ r: null }, { r: null }] }),
  });
  assert.equal(methods[0].run(input, {}).status, 'insufficient_data');
  const partial = registry({
    autocorrelation: () => ({ profile: [{ r: 1 }, { r: null }] }),
  });
  assert.equal(partial[0].run(input, {}).status, 'partial_result');
});

test('invalid method parameters are rejected before calling calculation modules', () => {
  const blocked = () => assert.fail('unexpected calculation');
  const methods = registry({
    autocorrelation: blocked,
    seasonal: blocked,
    meanShift: blocked,
  });
  const find = (id) => methods.find((method) => method.id === id);
  for (const [id, parameters] of [
    ['autocorrelation', { maxLag: 0 }],
    ['autocorrelation', { maxLag: 367 }],
    ['autocorrelation', { maxLag: 1.5 }],
    ['autocorrelation', null],
    ['seasonal-decomposition', {}],
    ['seasonal-decomposition', { period: 1 }],
    ['seasonal-decomposition', { period: 367 }],
    ['mean-shift', { minSegment: 1 }],
    ['mean-shift', { minSegment: Infinity }],
    ['mean-shift', null],
    ['mean-shift', []],
  ]) {
    assert.equal(find(id).run(input, parameters).status, 'invalid_parameters');
  }
});

test('valid parameter boundaries and documented defaults are forwarded', () => {
  const lags = [];
  const periods = [];
  const segments = [];
  const methods = registry({
    autocorrelation: (values, start, end, lag) => {
      lags.push(lag);
      return { profile: [{ r: 1 }] };
    },
    seasonal: (values, period) => {
      periods.push(period);
      return { status: 'descriptive_only' };
    },
    meanShift: (values, segment) => {
      segments.push(segment);
      return { status: 'candidate_only' };
    },
  });
  const find = (id) => methods.find((method) => method.id === id);
  for (const parameters of [{}, { maxLag: 1 }, { maxLag: 366 }]) {
    find('autocorrelation').run(input, parameters);
  }
  for (const period of [2, 366]) find('seasonal-decomposition').run(input, { period });
  for (const parameters of [{}, { minSegment: 2 }]) {
    find('mean-shift').run(input, parameters);
  }
  assert.equal(JSON.stringify(lags), '[30,1,366]');
  assert.equal(JSON.stringify(periods), '[2,366]');
  assert.equal(JSON.stringify(segments), '[10,2]');
});

function realPeriodicFixture() {
  const source = [
    'frontend/shared/utc-day.js',
    'frontend/science/daily-analysis-contract.js',
    'frontend/science/analysis-engine.js',
    'frontend/science/pearson-samples.js',
    'frontend/science/periodic-analysis.js',
  ]
    .map((path) => fs.readFileSync(path, 'utf8'))
    .concat(code)
    .join('\n');
  const api = vm.runInNewContext(
    source +
      '\n({ prepareScienceDailyInput, createScienceAnalysisEngine, createScienceMethodRegistry, createSciencePeriodicAnalysis })',
  );
  const engine = api.createScienceAnalysisEngine({
    prepare: api.prepareScienceDailyInput,
    methods: api.createScienceMethodRegistry(api.createSciencePeriodicAnalysis()),
  });
  const records = Array.from({ length: 64 }, (_, i) => ({
    date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
    value: Math.sin((i * 2 * Math.PI) / 8),
    quality: 'valid',
  }));
  const series = {
    id: 'fixture',
    unit: 'fixture',
    location: 'synthetic',
    source: 'fixture',
    aggregation: 'daily',
    kind: 'OBS',
    records,
  };
  const run = (methodId, parameters, selected = series) =>
    engine.run({
      methodId,
      parameters,
      series: [selected],
      start: records[0].date,
      end: records.at(-1).date,
    });
  return { engine, series, run };
}

test('merged daily input and engine execute actual FFT and seasonal modules', async () => {
  const { engine, run } = realPeriodicFixture();
  assert.equal(JSON.stringify(engine.availableMethods()), '["fft","seasonal-decomposition"]');
  const fft = await run('fft', {});
  assert.equal(fft.status, 'descriptive_only');
  assert.equal(fft.quality.completeDays, 64);
  const peak = [...fft.result.bins].sort((a, b) => b.powerFraction - a.powerFraction)[0];
  assert.equal(peak.periodDays, 8);
  assert.ok(peak.powerFraction > 0.99);
  const seasonal = await run('seasonal-decomposition', { period: 8 });
  assert.equal(seasonal.status, 'descriptive_only');
  assert.equal(seasonal.result.points.length, 64);
});

test('actual periodic analysis rejects gaps and invalid period without imputation', async () => {
  const { series, run } = realPeriodicFixture();
  const missing = { ...series, records: series.records.filter((_, i) => i !== 12) };
  const fft = await run('fft', {}, missing);
  assert.equal(fft.status, 'insufficient_data');
  assert.equal(fft.result, null);
  assert.equal(fft.quality.completeDays, 63);
  const seasonal = await run('seasonal-decomposition', { period: 1 });
  assert.equal(seasonal.status, 'invalid_parameters');
});
