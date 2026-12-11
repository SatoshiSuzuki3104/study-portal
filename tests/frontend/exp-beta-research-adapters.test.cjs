const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const catalog = require('../../world500_catalog.json');

function actualDiscovery() {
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
  // Test-only extraction of the private IIFE functions; never evaluate source in production.
  return vm.runInNewContext(day + '\n' + segment + '\nanalyzeExports', { dateFormatter });
}

function makeSeries(last = 20) {
  const spec = {
    metricId: 'WX.01',
    sourceId: 'synthetic',
    locationId: 'synthetic',
    unit: '℃',
    dayBoundary: 'JST',
    aggregation: 'daily-max',
    origin: 'https://example.invalid/synthetic',
    type: 'OBS',
    frequency: 'daily',
    reviewed: true,
  };
  const rows = Array.from({ length: 8 }, (_, i) => {
    const date = '2026-01-' + String(i + 1).padStart(2, '0');
    const validFrom = date + 'T00:00:00+09:00';
    const validTo = new Date(Date.parse(validFrom) + 86400000).toISOString();
    return {
      ...spec,
      date,
      value: i === 7 ? last : i,
      quality: 'verified',
      status: 'observed',
      validFrom,
      validTo,
      publishedAt: validTo,
      acquiredAt: validTo,
      windowVerified: true,
    };
  });
  return { rows, spec };
}

function checks(api, foundation, catalog, analyze, assert) {
  const start = '2026-01-01';
  const end = '2026-01-08';
  const asOf = '2026-02-01T00:00:00Z';
  const { rows, spec } = makeSeries();
  const engine = api.createDiscoveryRange(analyze, foundation.seriesGate);
  const run = (items, contract = spec) => engine(items, contract, start, end, asOf);
  assert.equal(run(rows).candidate, true);
  assert.equal(run(rows).min, 0);
  assert.equal(run(rows).max, 6);
  assert.equal(run(rows).count, 7);
  assert.equal(run(makeSeries(3).rows).candidate, false);
  assert.equal(run(makeSeries(-1).rows).candidate, true);
  assert.equal(run(makeSeries(6).rows).candidate, false);
  assert.equal(run(rows.slice(1)), null);
  assert.equal(run([...rows, rows[0]]), null);
  assert.equal(run(rows, { ...spec, reviewed: false }), null);
  const blocked = { ...spec, sourceId: 'wb_test' };
  assert.equal(
    run(
      rows.map((row) => ({ ...row, ...blocked })),
      blocked,
    ),
    null,
  );
  const invalid = api.createDiscoveryRange(() => ({ total: 0 }), foundation.seriesGate);
  assert.equal(invalid(rows, spec, start, end, asOf), null);
  const themes = api.researchThemes(catalog);
  assert.equal(themes.length, 6);
  assert.ok(themes.every((theme) => theme.state === 'unreviewed'));
  assert.ok(
    themes.every((theme) => theme.metrics.every((id) => catalog.metrics.some((m) => m.id === id))),
  );
  const theme = themes[0];
  const left = { ...spec, unit: theme.units[0] };
  const right = { ...left, metricId: theme.metrics[1], unit: theme.units[1] };
  assert.equal(api.themeAvailability(theme, left, right).state, 'ready');
  assert.equal(
    api.themeAvailability(theme, left, { ...right, locationId: 'other' }).state,
    'unavailable',
  );
  assert.equal(api.themeAvailability(theme, left, { ...right, type: 'FCST' }).state, 'unavailable');
  assert.equal(
    api.themeAvailability(theme, left, { ...right, reviewed: false }).state,
    'unavailable',
  );
  const summary = (feature, result) =>
    api.homeProjection(feature, result, asOf, foundation.homeSummary);
  assert.equal(
    summary('EX02', { state: 'ready', short: { state: 'ready', candidate: true } }).count,
    1,
  );
  assert.equal(summary('EX02', { state: 'ready', short: { state: 'unavailable' } }).count, null);
  assert.equal(summary('EX06', { state: 'ready', r: 0.8 }).count, 1);
  const sections = { diary: [{ id: 'private' }], learning: [], observation: [], news: [] };
  const home = summary('EX05', { state: 'ready', sections });
  assert.equal(home.count, 1);
  assert.ok(!JSON.stringify(home).includes('private'));
  assert.equal(summary('EX05', { state: 'empty' }).count, 0);
}

test('EXP-beta existing DISCOVERY bridge, research themes and private home summary', async () => {
  const api = await import('../../frontend/expansion/world/research-adapters.mjs');
  const foundation = await import('../../frontend/expansion/world/foundation.mjs');
  checks(api, foundation, catalog, actualDiscovery(), assert);
});

function verifyHomeContract(summary, assert, projectHome) {
  const asOf = '2026-02-01T00:00:00Z';
  const ready = summary('EX06', 'ready', 1, asOf);
  const empty = summary('EX02', 'ready', 0, asOf);
  const diary = summary('EX05', 'empty', null, asOf);
  assert.equal(ready.state, 'ready');
  assert.equal(empty.state, 'empty');
  assert.equal(empty.count, 0);
  assert.equal(diary.count, 0);
  assert.equal(summary('EX02', 'unavailable', 0, asOf).count, null);
  assert.equal(summary('EX02', 'ready', -1, asOf), null);
  assert.equal(summary('EX05', 'empty', 1, asOf), null);
  assert.equal(summary('EX02', 'stale', null, asOf).state, 'unavailable');
  assert.equal(summary('EX02', 'stale', 2, asOf).count, 2);
  if (!projectHome) return;
  const scope = 'fixture';
  const date = '2026-01-30';
  const context = {
    authorized: true,
    scope,
    date,
    now: Date.parse(asOf),
    summaries: [ready, empty, diary].map((item) => ({ ...item, scope, date, integrated: true })),
  };
  const get = (id, input = context) => projectHome(input).find((row) => row.featureId === id);
  assert.equal(get('EX02').state, 'empty');
  assert.equal(get('EX05').state, 'empty');
  assert.equal(get('EX06').count, 1);
  assert.equal(get('EX02', { ...context, scope: 'other' }).state, 'unavailable');
  assert.equal(get('EX05', { ...context, date: '2026-01-31' }).state, 'unavailable');
  assert.equal(get('EX06', { ...context, authorized: false }).state, 'unavailable');
  assert.equal(
    get('EX06', {
      ...context,
      summaries: context.summaries.map((row) => ({ ...row, integrated: false })),
    }).state,
    'unavailable',
  );
  assert.equal(
    get('EX06', { ...context, summaries: [...context.summaries, context.summaries[0]] }).state,
    'unavailable',
  );
}

test('EXP-beta home summary distinguishes confirmed zero from unavailable', async () => {
  const { homeSummary } = await import('../../frontend/expansion/world/foundation.mjs');
  verifyHomeContract(homeSummary, assert);
});
