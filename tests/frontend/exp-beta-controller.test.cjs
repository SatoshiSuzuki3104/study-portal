const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const catalog = require('../../world500_catalog.json');

function fixture(metric, unit, multiplier = 1) {
  const spec = {
    metricId: metric,
    sourceId: 'synthetic',
    locationId: 'synthetic',
    unit,
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    origin: 'https://example.invalid/synthetic',
    type: 'OBS',
    frequency: 'daily',
    reviewed: true,
  };
  const rows = Array.from({ length: 30 }, (_, i) => {
    const date = '2026-01-' + String(i + 1).padStart(2, '0');
    const from = date + 'T00:00:00+09:00';
    const to = new Date(Date.parse(from) + 86400000).toISOString();
    const row = {
      record_id: metric + '-' + date,
      metric_id: metric,
      source_id: spec.sourceId,
      location_id: spec.locationId,
      data_type: 'OBS',
      local_date: date,
    };
    row.payload = {
      ...row,
      canonical_unit: unit,
      source_url: spec.origin,
      status: 'OBSERVED',
      quality_flag: 'synthetic',
      raw_hash: 'a'.repeat(64),
      value_numeric: i * multiplier,
      valid_from: from,
      valid_to: to,
      fetched_at: to,
    };
    return row;
  });
  return { spec, rows };
}

async function verify(api, catalog, dashboard, analyzeExports, history, assert) {
  const a = fixture('WX.01', '℃');
  const b = fixture('PWR.02', 'MW', -2);
  const c = {
    authorized: true,
    scope: 'owner',
    date: '2026-01-30',
    asOf: '2026-02-01T00:00:00Z',
    generation: 1,
  };
  const start = '2026-01-01';
  const connection = { root: 'synthetic', key: 'synthetic' };
  const key = history.use(connection);
  history.remember(
    key,
    {
      start,
      end: c.date,
      metrics: ['WX.01', 'PWR.02'],
      locations: ['synthetic'],
      kind: 'OBS',
    },
    [...a.rows, ...b.rows],
  );
  let reads = 0;
  const cached = api.createCachedSeriesReader({ history, getConnection: () => connection });
  const readSeries = (...args) => {
    reads++;
    return cached(...args);
  };
  const verifyRecord = (row) => ({
    verified: true,
    recordId: row.record_id,
    rawHash: row.payload.raw_hash,
    qualityFlag: row.payload.quality_flag,
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    windowVerified: true,
    publishedAt: row.payload.valid_to,
    revisedAt: null,
  });
  const base = {
    getContext: () => c,
    catalog,
    selectAnomaly: () => ({ spec: a.spec, start }),
    selectTheme: () => ({ themeId: 'temperature-demand', left: a.spec, right: b.spec, start }),
    readSeries,
    verifyRecord,
    dashboard,
    analyzeExports,
    readTimeline: async () => ({
      complete: true,
      records: [
        {
          id: 'private-diary',
          scope: c.scope,
          date: c.date,
          kind: 'diary',
          saved: true,
          acquiredAt: c.asOf,
        },
      ],
    }),
  };
  const controller = api.createExpansionController(base);
  assert.equal(reads, 0);
  assert.equal(controller.summary('EX02'), null);
  const anomaly = await controller.load(c, 'EX02');
  assert.equal(anomaly.short.candidate, true);
  assert.equal(anomaly.trend.slope, 1);
  assert.equal(reads, 1);
  assert.equal(controller.summary('EX02').count, 1);
  const cross = await controller.load(c, 'EX06');
  assert.equal(cross.state, 'ready');
  assert.ok(Math.abs(cross.r + 1) < 1e-12);
  assert.ok(cross.series.every((item) => /^sha256:[a-f0-9]{64}$/.test(item.inputVersion)));
  assert.notEqual(cross.series[0].inputVersion, cross.series[1].inputVersion);
  assert.equal(reads, 3);
  assert.equal(controller.summary('EX06').count, 1);
  const timeline = await controller.load(c, 'EX05');
  assert.equal(timeline.sections.diary.length, 1);
  assert.equal(controller.summary('EX05').count, 1);
  assert.ok(!JSON.stringify(controller.summary('EX05')).includes('private'));
  c.scope = 'other';
  assert.equal(controller.summary('EX05'), null);
  controller.invalidate();
  c.scope = 'owner';
  assert.equal(controller.summary('EX02'), null);
  const partial = api.createExpansionController({
    ...base,
    readTimeline: async () => ({ complete: false, records: [] }),
  });
  assert.equal((await partial.load(c, 'EX05')).reason, 'timeline-incomplete');
  const missing = api.createExpansionController({ ...base, readSeries: () => null });
  assert.equal((await missing.load(c, 'EX02')).reason, 'saved-series-not-loaded');
  const unreviewed = api.createExpansionController({ ...base, verifyRecord: null });
  assert.equal((await unreviewed.load(c, 'EX02')).state, 'unavailable');
  const delayed = api.createExpansionController({
    ...base,
    readSeries: async () => {
      c.generation++;
      return a.rows;
    },
  });
  assert.equal((await delayed.load(c, 'EX02')).state, 'stale');
  assert.equal(delayed.summary('EX02'), null);
  c.authorized = false;
  assert.equal((await controller.load(c, 'EX02')).state, 'unavailable');
  assert.equal(reads, 3);
}

test('EXP-beta complete explicit controller with existing cache and engines', async () => {
  const api = await import('../../frontend/expansion/world/controller.mjs');
  const source = fs.readFileSync('frontend/world/observation-repository.js', 'utf8');
  const history = vm.runInNewContext(source + '\ncreateSharedObservationHistory')();
  const dash =
    fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
    '\n' +
    fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
  const dashboard = vm.runInNewContext(dash + '\ncreateObservationDashboard')({
    catalog: [],
    groups: {},
  });
  const code = fs.readFileSync('nexus-discovery.js', 'utf8');
  const segment = code.slice(
    code.indexOf('  function readCsv('),
    code.indexOf('  async function importObservations('),
  );
  const day = code.slice(code.indexOf('  function dayNumber('), code.indexOf('  function daily('));
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const analyze = vm.runInNewContext(day + '\n' + segment + '\nanalyzeExports', { dateFormatter });
  await verify(api, catalog, dashboard, analyze, history, assert);
});
