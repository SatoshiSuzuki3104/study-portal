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
  const cases = [
    ['valid zero', () => gate(rows).values.get(start) === 0],
    ['invalid leap day', () => !api.validDay('2026-02-29')],
    ['valid leap day', () => api.validDay('2024-02-29')],
    ['missing', () => gate(rows.slice(1)).reason === 'missing-days'],
    ['duplicate', () => gate([...rows, rows[0]]).reason === 'duplicate-or-revision'],
    ['unit mismatch', () => gate([{ ...rows[0], unit: 'K' }, ...rows.slice(1)]).state === 'unavailable'],
    ['location mismatch', () => gate([{ ...rows[0], locationId: 'other' }, ...rows.slice(1)]).state === 'unavailable'],
    ['forecast', () => gate([{ ...rows[0], type: 'FORECAST' }, ...rows.slice(1)]).state === 'unavailable'],
    ['null value', () => gate([{ ...rows[0], value: null }, ...rows.slice(1)]).state === 'unavailable'],
    ['provisional', () => gate([{ ...rows[0], status: 'provisional' }, ...rows.slice(1)]).state === 'unavailable'],
    ['future acquisition', () => gate([{ ...rows[0], acquiredAt: '2027-01-01T00:00:00Z' }, ...rows.slice(1)]).state === 'unavailable'],
    ['missing engine', () => api.anomalyFoundation({ rows, spec, start, end, asOf }).short.state === 'unavailable'],
    ['discovery adapter', () => api.anomalyFoundation({ rows, spec, start, end, asOf, engines: { discoveryRange: () => ({ candidate: true }) } }).short.candidate === true],
    ['correlation unavailable without adapter', () => api.crossScienceFoundation({ left: { rows, spec }, right: { rows, spec }, start, end, asOf }).state === 'unavailable'],
    ['empty date', () => api.timeMachineFoundation({ date: end, scope: 'a', currentScope: 'a', asOf, records: [] }).state === 'empty'],
    ['account isolation', () => api.timeMachineFoundation({ date: end, scope: 'a', currentScope: 'b', asOf, records: [] }).state === 'unavailable'],
    ['other account row', () => api.timeMachineFoundation({ date: end, scope: 'a', currentScope: 'a', asOf, records: [{ scope: 'b', date: end, kind: 'diary', saved: true, id: 'private', acquiredAt: asOf }] }).state === 'empty'],
    ['unconfirmed learning', () => api.timeMachineFoundation({ date: end, scope: 'a', currentScope: 'a', asOf, records: [{ scope: 'a', date: end, kind: 'learning', saved: true, id: 'x', acquiredAt: asOf }] }).state === 'empty'],
    ['home unavailable no fake zero', () => api.homeSummary('EX02', 'unavailable', 0, asOf).count === null],
  ];
  return cases.map(([name, check]) => {
    if (!check()) throw Error(name);
    return name;
  });
}

test('EXP-beta synthetic foundation cases', async () => {
  const api = await import('../../frontend/expansion/world/foundation.mjs');
  assert.equal(syntheticCases(api).length, 19);
});
