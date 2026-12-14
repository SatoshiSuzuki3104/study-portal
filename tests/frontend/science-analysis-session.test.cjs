const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm'),
  { webcrypto } = require('node:crypto');

const code =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/science/pearson-samples.js', 'utf8') +
  '\n' +
  [
    'daily-analysis-contract',
    'analysis-engine',
    'method-registry',
    'partial-correlation',
    'autocorrelation-profile',
    'periodic-analysis',
    'multiple-regression',
    'structure-analysis',
    'reproducibility-manifest',
    'analysis-session',
  ]
    .map((name) => fs.readFileSync('frontend/science/' + name + '.js', 'utf8'))
    .join('\n');
const factory = vm.runInNewContext(code + '\ncreateScienceAnalysisSession', { TextEncoder });
const dates = Array.from({ length: 64 }, (_, i) =>
  new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
);
const x = (i) => Math.sin((i * 2 * Math.PI) / 8);
const z = (i) => Math.cos((i * 2 * Math.PI) / 13);
const y = (i) => 2 * x(i) + 3 * z(i) + 0.2 * Math.sin((i * 2 * Math.PI) / 5);
const series = (id, fn) => ({
  id,
  unit: 'fixture',
  source: 'fixture-source',
  location: 'fixture-location',
  aggregation: 'daily',
  kind: 'OBS',
  records: dates.map((date, i) => ({ date, value: fn(i), quality: 'valid' })),
});
const request = (methodId, selected, parameters = {}) => ({
  methodId,
  series: selected,
  start: dates[0],
  end: dates.at(-1),
  parameters,
});

test('all seven merged methods execute and produce verifiable research records on demand', async () => {
  let hashes = 0;
  const session = factory({
    sourceRevision: 'fixture-commit',
    cryptoProvider: {
      subtle: {
        digest(...args) {
          hashes++;
          return webcrypto.subtle.digest(...args);
        },
      },
    },
  });
  const a = series('x', x);
  const b = series('y', y);
  const c = series('z', z);
  const jobs = [
    request('partial-correlation', [a, b, c]),
    request('autocorrelation', [a], { maxLag: 8 }),
    request('fft', [a]),
    request('seasonal-decomposition', [a], { period: 8 }),
    request('multiple-regression', [b, a, c]),
    request('pca', [a, b, c]),
    request('mean-shift', [series('step', (i) => (i < 32 ? 0 : 5))], { minSegment: 10 }),
  ];
  assert.equal(
    JSON.stringify(session.availableMethods()),
    JSON.stringify(jobs.map((j) => j.methodId)),
  );
  for (const job of jobs) {
    const before = hashes;
    const run = await session.run(job);
    assert.equal(hashes, before);
    assert.equal(run.analysis.quality.completeDays, 64);
    assert.equal(run.recordUnavailableReason, null);
    assert.equal(
      run.analysis.status,
      job.methodId === 'mean-shift' ? 'candidate_only' : 'descriptive_only',
    );
    const record = await run.createRecord();
    assert.equal(hashes, before + 3);
    assert.equal(record.method, job.methodId);
    assert.equal(record.sourceRevision, 'fixture-commit');
    assert.equal(record.input.series[0].id, job.series[0].id);
    assert.equal(await session.verifyRecord(JSON.parse(JSON.stringify(record))), true);
    assert.equal(await session.verifyRecord({ ...record, sourceRevision: 'changed' }), false);
  }
});

test('record snapshots resist caller and displayed result mutation; invalid analysis cannot be recorded', async () => {
  const session = factory({ sourceRevision: 'fixture-commit', cryptoProvider: webcrypto });
  const a = series('x', x);
  const q = request('autocorrelation', [a], { maxLag: 8 });
  const run = await session.run(q);
  q.series[0].records[0].value = 999;
  q.parameters.maxLag = 2;
  run.analysis.result.profile[0].r = 999;
  const record = await run.createRecord();
  assert.equal(record.input.series[0].records[0].value, 0);
  assert.equal(record.parameters.maxLag, 8);
  assert.ok(Math.abs(record.result.result.profile.find((p) => p.lag === 8).r - 1) < 1e-12);
  assert.equal(await session.verifyRecord(record), true);
  const missing = series('missing', x);
  missing.records.splice(12, 1);
  const blocked = await session.run(request('fft', [missing]));
  assert.equal(blocked.analysis.status, 'insufficient_data');
  assert.equal(blocked.createRecord, null);
  assert.equal(blocked.recordUnavailableReason, 'analysis_not_recordable');
  const forecast = { ...series('forecast', x), kind: 'FCST' };
  const mixed = await session.run(request('multiple-regression', [a, forecast]));
  assert.equal(mixed.analysis.status, 'invalid_input');
  assert.equal(mixed.createRecord, null);
});
