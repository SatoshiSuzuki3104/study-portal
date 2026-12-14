const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fixture(metricId, count = 30, scale = 1) {
  const spec = {
    metricId,
    sourceId: 'synthetic',
    locationId: 'synthetic',
    unit: 'synthetic-unit',
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    origin: 'synthetic-only',
    type: 'OBS',
    frequency: 'daily',
    reviewed: true,
  };
  const rows = Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
    const validFrom = date + 'T00:00:00+09:00';
    const validTo = new Date(Date.parse(validFrom) + 86400000).toISOString();
    return {
      ...spec,
      date,
      value: i * scale,
      quality: 'verified',
      status: 'observed',
      validFrom,
      validTo,
      publishedAt: validTo,
      acquiredAt: validTo,
      windowVerified: true,
    };
  });
  return { spec, rows };
}

const asOf = '2026-03-01T00:00:00Z';
const start = '2026-01-01';
const end = '2026-01-30';

function actualDashboard() {
  const code =
    fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
    '\n' +
    fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
  const factory = vm.runInNewContext(code + '\ncreateObservationDashboard');
  return factory({ catalog: [], groups: {} });
}

async function verify(api, engines) {
  const left = fixture('WX.01');
  const right = fixture('WX.02', 30, -2);
  const gate = (rows) => api.seriesGate(rows, left.spec, start, end, asOf);
  const anomaly = api.anomalyFoundation({ ...left, start, end, asOf, engines });
  assert.equal(anomaly.trend.state, 'ready');
  assert.equal(anomaly.trend.slope, 1);
  const comparison = { left, right, start, end, asOf, engines };
  const cross = api.crossScienceFoundation(comparison);
  assert.equal(cross.n, 30);
  assert.ok(Math.abs(cross.r + 1) < 1e-12);
  assert.equal(cross.interpretation, 'association-not-causation');
  const constant = api.crossScienceFoundation({ ...comparison, right: fixture('WX.02', 30, 0) });
  assert.equal(constant.state, 'unavailable');
  const shifted = { ...left.rows[0], validFrom: '2025-12-31T00:00:00+09:00' };
  shifted.validTo = new Date(Date.parse(shifted.validFrom) + 86400000).toISOString();
  assert.equal(gate([shifted, ...left.rows.slice(1)]).reason, 'window-date-mismatch');
  const revised = { ...left.rows[0], revisedAt: '2026-02-01T00:00:00Z' };
  assert.equal(gate([revised, ...left.rows.slice(1)]).state, 'unavailable');
  assert.equal(gate(left.rows.slice(1)).missingRate, 1 - 29 / 30);
  assert.equal(gate([left.rows[0], ...left.rows]).missingRate, null);
  const badEngine = { ...engines, pairedDays: () => Array(30).fill({ dateA: start }) };
  assert.equal(
    api.crossScienceFoundation({ ...comparison, engines: badEngine }).state,
    'unavailable',
  );

  let scope = 'owner';
  let date = start;
  const guard = api.createSnapshotGuard(
    () => scope,
    () => date,
  );
  let resolve;
  const pending = guard.load(() => new Promise((done) => (resolve = done)), asOf);
  date = end;
  const latest = await guard.load(async () => [], asOf);
  assert.equal(latest.date, end);
  resolve([]);
  assert.equal((await pending).state, 'stale');
  const pendingScope = guard.load(() => new Promise((done) => (resolve = done)), asOf);
  scope = 'other';
  guard.invalidate();
  resolve([]);
  assert.equal((await pendingScope).state, 'stale');
  const offline = await guard.load(async () => {
    throw Error('offline');
  }, asOf);
  assert.equal(offline.state, 'error');
  const saved = { scope, date, kind: 'diary', saved: true, id: 'entry', acquiredAt: asOf };
  const duplicate = api.timeMachineFoundation({
    date,
    scope,
    currentScope: scope,
    asOf,
    records: [saved, saved],
  });
  assert.equal(duplicate.reason, 'duplicate-reference');
}

test('EXP-beta actual dashboard integration and timeline race regression', async () => {
  const api = await import('../../frontend/expansion/world/foundation.mjs');
  await verify(api, actualDashboard());
});
