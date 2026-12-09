const test = require('node:test');
const assert = require('node:assert/strict');

function syntheticCases(api) {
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
  const rows = Array.from({ length: 10 }, (_, i) => {
    const date = '2026-01-' + String(i + 1).padStart(2, '0');
    const validFrom = date + 'T00:00:00+09:00';
    const validTo = new Date(Date.parse(validFrom) + 86400000).toISOString();
    return {
      ...spec,
      date,
      value: i,
      quality: 'verified',
      status: 'observed',
      validFrom,
      validTo,
      publishedAt: validTo,
      acquiredAt: validTo,
      windowVerified: true,
    };
  });
  const asOf = '2026-02-01T00:00:00Z';
  const start = rows[0].date;
  const end = rows.at(-1).date;
  const gate = (input) => api.seriesGate(input, spec, start, end, asOf);
  const changed = (patch) => [{ ...rows[0], ...patch }, ...rows.slice(1)];
  const left = { rows, spec };
  const anomaly = (engines) => api.anomalyFoundation({ ...left, start, end, asOf, engines });
  const record = (scope, kind, id) => ({
    scope,
    date: end,
    kind,
    saved: true,
    id,
    acquiredAt: asOf,
  });
  const timeline = (currentScope, records) =>
    api.timeMachineFoundation({ date: end, scope: 'a', currentScope, asOf, records });
  const results = [];
  // valid zero
  results.push(gate(rows).values.get(start) === 0);
  // invalid leap day
  results.push(!api.validDay('2026-02-29'));
  // valid leap day
  results.push(api.validDay('2024-02-29'));
  // missing
  results.push(gate(rows.slice(1)).reason === 'missing-days');
  // duplicate
  results.push(gate([...rows, rows[0]]).reason === 'duplicate-or-revision');
  // unit mismatch
  results.push(gate(changed({ unit: 'K' })).state === 'unavailable');
  // location mismatch
  results.push(gate(changed({ locationId: 'other' })).state === 'unavailable');
  // forecast
  results.push(gate(changed({ type: 'FORECAST' })).state === 'unavailable');
  // null value
  results.push(gate(changed({ value: null })).state === 'unavailable');
  // provisional
  results.push(gate(changed({ status: 'provisional' })).state === 'unavailable');
  // future acquisition
  results.push(gate(changed({ acquiredAt: '2027-01-01T00:00:00Z' })).state === 'unavailable');
  // missing engine
  results.push(anomaly().short.state === 'unavailable');
  // discovery adapter
  results.push(
    anomaly({ discoveryRange: () => ({ candidate: true }) }).short.candidate === true,
  );
  // correlation unavailable without adapter
  results.push(
    api.crossScienceFoundation({ left, right: left, start, end, asOf }).state === 'unavailable',
  );
  // empty date
  results.push(timeline('a', []).state === 'empty');
  // account isolation
  results.push(timeline('b', []).state === 'unavailable');
  // other account row
  results.push(timeline('a', [record('b', 'diary', 'private')]).state === 'empty');
  // unconfirmed learning
  results.push(timeline('a', [record('a', 'learning', 'x')]).state === 'empty');
  // home unavailable no fake zero
  results.push(api.homeSummary('EX02', 'unavailable', 0, asOf).count === null);
  return results;
}

test('EXP-beta synthetic foundation cases', async () => {
  const api = await import('../../frontend/expansion/world/foundation.mjs');
  const results = syntheticCases(api);
  assert.equal(results.length, 19);
  assert.ok(results.every(Boolean));
});
