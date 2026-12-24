const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../../world500_catalog.json');

function verifyObservation(api, foundation, catalog, assert) {
  const q = { scope: 'owner', date: '2026-01-02', asOf: '2026-01-04T00:00:00Z' };
  const row = {
    record_id: 'synthetic-id',
    metric_id: 'WX.01',
    source_id: 'synthetic',
    location_id: 'synthetic',
    local_date: q.date,
    data_type: 'OBS',
  };
  row.payload = {
    ...row,
    status: 'OBS_PROVISIONAL',
    value_numeric: 0,
    valid_from: '2026-01-01T15:00:00Z',
    valid_to: '2026-01-02T15:00:00Z',
    fetched_at: '2026-01-03T00:00:00Z',
    raw_hash: 'a'.repeat(64),
    source_url: 'https://example.invalid',
    issued_at: '2026-01-02T00:00:00Z',
  };
  const snap = { date: q.date, coverage: 'representative-cache', rows: [row] };
  const read = (patch = {}) => api.readObservationReferences({ ...snap, ...patch }, q, catalog);
  const result = read();
  assert.equal(result.state, 'complete');
  assert.equal(result.coverage, 'representative-cache');
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].publishedAt, null);
  assert.equal(result.records[0].revisedAt, null);
  assert.equal(result.records[0].observationStatus, 'OBS_PROVISIONAL');
  assert.equal(result.records[0].acquiredAt, row.payload.fetched_at);
  const run = (records) =>
    foundation.timeMachineFoundation({ ...q, currentScope: q.scope, records });
  const timeline = run(result.records);
  assert.equal(timeline.state, 'ready');
  assert.equal(timeline.sections.observation[0].publicationUnknown, true);
  assert.equal(timeline.sections.observation[0].metricId, 'WX.01');
  assert.equal(run([{ ...result.records[0], kind: 'news' }]).state, 'empty');
  assert.equal(run([{ ...result.records[0], publicationUnknown: false }]).state, 'empty');
  assert.equal(read({ rows: [row, row] }).state, 'unavailable');
  assert.equal(read({ rows: [{ ...row, local_date: '2026-01-01' }] }).state, 'unavailable');
  assert.equal(read({ coverage: 'unknown' }).state, 'unavailable');
  assert.equal(read({ rows: [{ ...row, data_type: 'FCST' }] }).records.length, 0);
  const modify = (patch) => read({ rows: [{ ...row, payload: { ...row.payload, ...patch } }] });
  assert.equal(modify({ status: 'FORECAST' }).state, 'unavailable');
  assert.equal(modify({ source_url: 'javascript:alert(1)' }).state, 'unavailable');
  assert.equal(modify({ fetched_at: '2026-01-05T00:00:00Z' }).state, 'unavailable');
  assert.equal(modify({ raw_hash: '' }).state, 'unavailable');
  assert.equal(modify({ metric_id: 'WX.02' }).state, 'unavailable');
  assert.equal(modify({ value_numeric: null }).state, 'unavailable');
  assert.equal(read({ rows: [] }).records.length, 0);
  assert.ok(!JSON.stringify(result).includes('example.invalid'));
}

test('EXP-beta saved observation references preserve unknown publication time', async () => {
  const api = await import('../../frontend/expansion/world/timeline-sources.mjs');
  const foundation = await import('../../frontend/expansion/world/foundation.mjs');
  verifyObservation(api, foundation, catalog, assert);
});

async function verifySnapshot(createTimelineReader, catalog, assert) {
  const c = {
    scope: 'owner',
    authorized: true,
    date: '2026-01-02',
    asOf: '2026-01-04T00:00:00Z',
    generation: 1,
  };
  let reads = 0;
  const reader = createTimelineReader({
    getContext: () => c,
    getState: () => ({ diaryStudy: { items: {} } }),
    catalog,
    readers: {
      learning: async () => ({ state: 'complete', records: [] }),
      news: async () => ({ state: 'complete', records: [] }),
    },
    readObservationSnapshot: async () => {
      reads++;
      return { date: c.date, coverage: 'representative-cache', rows: [] };
    },
  });
  assert.equal(reads, 0);
  const partial = await reader(c);
  assert.equal(reads, 1);
  assert.equal(partial.complete, false);
  assert.equal(partial.observationCoverage, 'representative-cache');
  assert.equal(partial.sectionStates.observation, 'complete');
  c.authorized = false;
  assert.equal((await reader(c)).complete, false);
  assert.equal(reads, 1);
  c.authorized = true;
  const offline = createTimelineReader({
    getContext: () => c,
    getState: () => ({ diaryStudy: { items: {} } }),
    catalog,
    readObservationSnapshot: async () => null,
  });
  const absent = await offline(c);
  assert.equal(absent.sectionStates.observation, 'unavailable');
  assert.equal(absent.sectionStates.news, 'unavailable');
}

test('EXP-beta representative observation snapshot never counts as complete day', async () => {
  const { createTimelineReader } = await import('../../frontend/expansion/world/host-bridge.mjs');
  await verifySnapshot(createTimelineReader, catalog, assert);
});

test('EX05 retained public news archive: JST dates, real reference metadata and partial coverage', async () => {
  const { readNewsReferences } =
    await import('../../frontend/expansion/world/timeline-sources.mjs');
  const { timeMachineFoundation } = await import('../../frontend/expansion/world/foundation.mjs');
  const { createTimelineReader } = await import('../../frontend/expansion/world/host-bridge.mjs');
  const { createExpansionController } =
    await import('../../frontend/expansion/world/controller.mjs');
  const q = {
    scope: 'owner',
    date: '2026-01-02',
    asOf: '2026-01-03T00:00:00Z',
    generation: 1,
    authorized: true,
  };
  const published = {
    id: 'a'.repeat(24),
    source: 'fixture',
    title: '<unsafe> synthetic article',
    url: 'https://example.invalid/a',
    day: q.date,
    dateKind: 'published',
    published: '2026-01-01T15:30:00Z',
  };
  const updated = {
    ...published,
    id: 'b'.repeat(24),
    dateKind: 'updated',
    url: 'https://example.invalid/b',
    published: null,
  };
  const data = {
    archive: {
      items: [
        published,
        updated,
        { ...published, id: 'c'.repeat(24), url: 'https://example.invalid/a.XML?x=1' },
      ],
      coverage: { [q.date]: 1 },
    },
    sources: new Map([['fixture', { name: 'Synthetic source', hosts: ['example.invalid'] }]]),
  };
  const part = readNewsReferences(data, q);
  assert.equal(part.state, 'complete');
  assert.equal(part.coverage, 'retained-archive');
  assert.equal(part.records.length, 2);
  const t = timeMachineFoundation({ ...q, currentScope: q.scope, records: part.records });
  assert.equal(t.sections.news.length, 2);
  assert.equal(t.sections.news[0].sourceTimestamp, published.published);
  assert.equal(t.sections.news[0].acquiredAt, null);
  assert.equal(t.sections.news[1].publishedAt, null);
  assert.equal(t.sections.news[1].sourceDateKind, 'updated');
  assert.equal(t.sections.news[0].title, published.title);
  assert.equal(
    readNewsReferences({ ...data, cached: true }, q).coverage,
    'cached-retained-archive',
  );
  assert.equal(readNewsReferences(data, { ...q, scope: 'guest' }).state, 'unavailable');
  assert.equal(readNewsReferences(data, { ...q, date: '2025-12-01' }).state, 'unavailable');
  for (const patch of [
    { url: 'https://evil.invalid/a' },
    { url: 'javascript:alert(1)' },
    { published: '2026-01-02T15:30:00Z' },
    { published: '2026-01-32T00:00:00Z' },
    { dateKind: 'unknown' },
    { source: 'missing' },
    { id: 'wrong' },
  ]) {
    assert.equal(
      readNewsReferences(
        { ...data, archive: { ...data.archive, items: [{ ...published, ...patch }] } },
        q,
      ).state,
      'unavailable',
    );
  }
  assert.equal(
    readNewsReferences({ ...data, archive: { ...data.archive, items: [published, published] } }, q)
      .state,
    'unavailable',
  );
  const empty = readNewsReferences({ ...data, archive: { ...data.archive, items: [] } }, q);
  assert.equal(empty.state, 'complete');
  assert.equal(empty.records.length, 0);
  let reads = 0;
  const readTimeline = createTimelineReader({
    getContext: () => q,
    getState: () => ({ diaryStudy: { items: {} } }),
    catalog,
    readers: {
      learning: () => ({ state: 'complete', records: [] }),
      observation: () => ({ state: 'complete', records: [] }),
      news: () => {
        reads++;
        return part;
      },
    },
  });
  const c = createExpansionController({ getContext: () => q, catalog, readTimeline });
  assert.equal(reads, 0);
  const result = await c.load(q, 'EX05');
  assert.equal(reads, 1);
  assert.equal(result.partial, true);
  assert.equal(result.newsCoverage, 'retained-archive');
  assert.equal(result.sections.news.length, 2);
  assert.equal(c.summary('EX05').state, 'unavailable');
  q.authorized = false;
  assert.equal((await c.load(q, 'EX05')).state, 'unavailable');
  assert.equal(reads, 1);
});
