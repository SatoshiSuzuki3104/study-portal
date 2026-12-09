const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../../world500_catalog.json');

function verifyAdapter(api, foundation, catalog, assert) {
  const ledger = api.buildApplicability(catalog);
  assert.equal(ledger.length, 700);
  assert.equal(new Set(ledger.map((item) => item.metricId)).size, 700);
  assert.equal(
    ledger.filter((item) => item.state === 'unreviewed').length,
    catalog.metrics.filter((item) => item.supported).length,
  );
  assert.equal(
    ledger.filter((item) => item.state === 'not-implemented').length,
    catalog.metrics.filter((item) => !item.supported).length,
  );
  assert.equal(ledger.filter((item) => item.state === 'ready').length, 0);
  assert.throws(() =>
    api.buildApplicability({ metrics: [catalog.metrics[0], catalog.metrics[0]] }),
  );
  const spec = {
    metricId: 'WX.01',
    sourceId: 'synthetic',
    locationId: 'synthetic',
    unit: 'C',
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    origin: 'synthetic-only',
    type: 'OBS',
    frequency: 'daily',
    reviewed: true,
  };
  const hash = 'a'.repeat(64);
  const date = '2026-01-01';
  const publishedAt = '2026-01-02T00:00:00+09:00';
  const row = {
    record_id: 'synthetic-record',
    metric_id: spec.metricId,
    source_id: spec.sourceId,
    location_id: spec.locationId,
    local_date: date,
    data_type: 'OBS',
    payload: {
      record_id: 'synthetic-record',
      metric_id: spec.metricId,
      source_id: spec.sourceId,
      location_id: spec.locationId,
      local_date: date,
      data_type: 'OBS',
      canonical_unit: spec.unit,
      source_url: spec.origin,
      status: 'OBSERVED',
      quality_flag: 'synthetic-reviewed',
      raw_hash: hash,
      value_numeric: 0,
      valid_from: date + 'T00:00:00+09:00',
      valid_to: publishedAt,
      fetched_at: '2026-01-02T01:00:00+09:00',
    },
  };
  const evidence = {
    verified: true,
    recordId: row.record_id,
    rawHash: hash,
    qualityFlag: row.payload.quality_flag,
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    windowVerified: true,
    publishedAt,
    revisedAt: null,
  };
  const input = {
    rows: [row],
    spec,
    start: date,
    end: date,
    asOf: '2026-01-03T00:00:00Z',
    verifyRecord: () => evidence,
    seriesGate: foundation.seriesGate,
  };
  const read = (patch) => api.readSavedSeries({ ...input, ...patch });
  const modify = (patch) => [{ ...row, payload: { ...row.payload, ...patch } }];
  assert.equal(read({}).values.get(date), 0);
  assert.equal(read({ verifyRecord: null }).state, 'unavailable');
  assert.equal(read({ rows: modify({ status: 'OBS_PROVISIONAL' }) }).state, 'unavailable');
  assert.equal(read({ rows: modify({ value_numeric: null }) }).state, 'unavailable');
  assert.equal(read({ rows: modify({ local_date: '2026-01-02' }) }).state, 'unavailable');
  assert.equal(read({ rows: modify({ canonical_unit: 'K' }) }).state, 'unavailable');
  assert.equal(read({ rows: modify({ raw_hash: 'bad' }) }).state, 'unavailable');
  assert.equal(read({ rows: [row, row] }).state, 'unavailable');
  const wrongHash = () => ({ ...evidence, rawHash: 'b'.repeat(64) });
  assert.equal(read({ verifyRecord: wrongHash }).state, 'unavailable');
  const missingTime = () => ({ ...evidence, publishedAt: null });
  assert.equal(read({ verifyRecord: missingTime }).state, 'unavailable');
  const missingRevision = () => ({ ...evidence, revisedAt: undefined });
  assert.equal(read({ verifyRecord: missingRevision }).state, 'unavailable');
  const badTime = () => ({ ...evidence, publishedAt: '2026-01-05T00:00:00Z' });
  assert.equal(read({ verifyRecord: badTime }).state, 'unavailable');
  assert.equal(read({ rows: [] }).reason, 'missing-days');
  assert.deepEqual(api.pastTodayDates('2026-02-28', [2024, 2025, 2025], foundation.validDay), [
    '2025-02-28',
    '2024-02-28',
  ]);
  assert.deepEqual(api.pastTodayDates('2024-02-29', [2023, 2020, 2024], foundation.validDay), [
    '2020-02-29',
  ]);
  assert.deepEqual(api.pastTodayDates('2026-02-29', [2024], foundation.validDay), []);
}

test('EXP-beta canonical catalog and synthetic saved record contract', async () => {
  const api = await import('../../frontend/expansion/world/saved-series.mjs');
  const foundation = await import('../../frontend/expansion/world/foundation.mjs');
  verifyAdapter(api, foundation, catalog, assert);
});
