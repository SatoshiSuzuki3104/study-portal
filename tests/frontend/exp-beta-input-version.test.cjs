const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

function verifyManifest(api, assert) {
  const spec = {
    metricId: 'WX.01',
    sourceId: 'synthetic',
    locationId: 'synthetic',
    unit: '℃',
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    origin: 'https://example.invalid',
  };
  const start = '2026-01-01';
  const end = '2026-01-02';
  const rows = [start, end].map((date, i) => ({
    ...spec,
    date,
    recordId: 'r' + i,
    rawHash: 'a'.repeat(64),
    value: i,
    validFrom: date + 'T00:00:00+09:00',
    validTo: date + 'T23:59:59+09:00',
    publishedAt: '2026-01-03T00:00:00Z',
    acquiredAt: '2026-01-03T01:00:00Z',
    revisedAt: null,
    sourceQuality: 'verified',
  }));
  const loaded = { state: 'ready', n: 2, rows };
  const text = (input = loaded, s = spec) => api.seriesSnapshotText(input, s, start, end);
  const original = text();
  assert.ok(original);
  assert.equal(text({ ...loaded, rows: [...rows].reverse() }), original);
  assert.equal(rows[0].date, start);
  for (const [key, value] of Object.entries({
    recordId: 'changed',
    rawHash: 'b'.repeat(64),
    value: 22,
    validFrom: 'changed',
    validTo: 'changed',
    publishedAt: 'changed',
    acquiredAt: 'changed',
    revisedAt: 'changed',
    sourceQuality: 'changed',
  })) {
    assert.notEqual(text({ ...loaded, rows: [{ ...rows[0], [key]: value }, rows[1]] }), original);
  }
  assert.equal(text({ ...loaded, rows: [rows[0], rows[0]] }), null);
  assert.equal(text({ ...loaded, rows: [rows[0]] }), null);
  assert.equal(text({ ...loaded, state: 'unavailable' }), null);
  assert.equal(text(loaded, { ...spec, sourceId: 'other' }), null);
  assert.equal(text({ ...loaded, rows: [{ ...rows[0], rawHash: 'bad' }, rows[1]] }), null);
  assert.equal(text({ ...loaded, rows: [{ ...rows[0], value: NaN }, rows[1]] }), null);
  assert.equal(text({ ...loaded, rows: [...rows, { ...rows[0], date: '2026-02-01' }] }), original);
  return { loaded, spec, start, end, original };
}

test('EXP-beta deterministic snapshot identity and native SHA-256', async () => {
  const api = await import('../../frontend/expansion/world/saved-series.mjs');
  const { loaded, spec, start, end, original } = verifyManifest(api, assert);
  const digest = await api.seriesInputVersion(loaded, spec, start, end);
  assert.equal(digest, 'sha256:' + createHash('sha256').update(original).digest('hex'));
  assert.equal(
    await api.seriesInputVersion({ ...loaded, rows: [...loaded.rows].reverse() }, spec, start, end),
    digest,
  );
  const changed = { ...loaded, rows: [{ ...loaded.rows[0], value: 12 }, loaded.rows[1]] };
  assert.notEqual(await api.seriesInputVersion(changed, spec, start, end), digest);
  assert.equal(await api.seriesInputVersion({ state: 'unavailable' }, spec, start, end), null);
});
