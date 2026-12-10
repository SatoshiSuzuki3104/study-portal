const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Recover the seven legacy overview regressions against the maintained modular sources.
// Network responses are synthetic; no production credentials or external requests.
const root = path.join(__dirname, '../../frontend/world');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const src = read('world.template.js');
const start = src.indexOf('/* Osaka observations:');
const end = src.indexOf('function validate(', start);
assert.ok(start >= 0 && end > start, 'Osaka helper boundary must exist');
const anchor = '/* @NEXUS_OSAKA_REPRESENTATIVES@ */';
const section = src.slice(start, end);
assert.equal(section.split(anchor).length, 2);
const helpers = section.replace(anchor, () => read('osaka-representatives.js').trimEnd());
const day = '2026-12-08';
const source = 'osaka_air_all_obs';
const row = (id, metric, loc, date = day) => ({
  record_id: id,
  metric_id: metric,
  location_id: loc,
  local_date: date,
  source_id: source,
  data_type: 'OBS',
  payload: { fetched_at: '2026-12-08T02:00:00Z' },
});
const station = (name) => 'osaka-air-all:' + name;
const fixtures = [
  row('a', 'AIR.07', station('大阪市:此花区役所')),
  row('b', 'AIR.07', station('大阪市:出来島小学校')),
  row('c', 'AIR.04', station('吹田市:北千里局')),
  row('d', 'AIR.04', station('大阪市:聖賢小学校')),
];
const config = { root: 'https://example.supabase.co', key: 'sb_publishable_fixture' };

function setup(allRows) {
  const env = {
    allRows,
    cfg: () => config,
    today: () => day,
    osakaAirSupports: (id) => id === 'AIR.07',
    validDate: (d) => /^\d{4}-\d{2}-\d{2}$/.test(d),
    comparisonOffsets: [1, 7, 30],
    shift: (d, n) => {
      const t = new Date(d + 'T00:00:00Z');
      t.setUTCDate(t.getUTCDate() + n);
      return t.toISOString().slice(0, 10);
    },
    validate: (rows, d) => rows.filter((r) => r.local_date === d),
    comparisonKey: (r) => JSON.stringify([r.metric_id, r.location_id, r.source_id, r.data_type]),
    periodicIds: new Set(['FIN.01']),
    token: 1,
    currentDate: day,
  };
  const api = vm.runInNewContext(
    read('observation-repository.js') +
      '\nconst historicalOverviewCache = createHistoricalOverviewCache();\n' +
      helpers +
      '\n({loadDayOverview, loadOsakaMetric, fullExportRows})',
    env,
  );
  return { api, env };
}

function overviewMock(rows = fixtures, ordinary = []) {
  const calls = [];
  const { api } = setup(async (table, p, c, max) => {
    calls.push({ table, p, c, max });
    if (p.source_id === 'neq.' + source) return ordinary;
    if (p.select === 'record_id,metric_id,location_id')
      return rows.map(({ record_id, metric_id, location_id }) => ({
        record_id,
        metric_id,
        location_id,
      }));
    if (p.record_id) return rows.filter((r) => p.record_id.includes(JSON.stringify(r.record_id)));
    throw Error('Unexpected full station query');
  });
  return { api, calls };
}

test('overview requests only a lightweight index and representative payloads', async () => {
  const ordinary = [{ ...row('weather', 'WX.01', 'jma'), source_id: 'jma' }];
  const { api, calls } = overviewMock(fixtures, ordinary);
  const result = await api.loadDayOverview(day, config);
  assert.deepEqual(
    Array.from(result.rows, (r) => r.record_id),
    ['weather', 'b', 'd'],
  );
  assert.equal(result.counts.get('AIR.07'), 2);
  assert.equal(result.metadataRows, 4);
  assert.equal(calls.length, 3);
  assert.equal(calls[1].p.select, 'record_id,metric_id,location_id');
  assert.equal(calls[2].p.record_id, 'in.("b","d")');
  assert.ok(calls.every((x) => x.p.local_date === 'eq.' + day));
});

test('overview preserves the preferred station and counts duplicate locations once', async () => {
  const rows = [...fixtures, row('b2', 'AIR.07', fixtures[1].location_id)];
  const { api } = overviewMock(rows);
  const result = await api.loadDayOverview(
    day,
    config,
    new Map([['AIR.07', fixtures[0].location_id]]),
  );
  assert.equal(result.counts.get('AIR.07'), 2);
  assert.equal(result.preferred.get('AIR.07'), fixtures[0].location_id);
  assert.ok(result.rows.some((r) => r.record_id === 'a'));
  assert.ok(!result.rows.some((r) => r.record_id === 'b'));
});

test('empty Osaka index preserves non-Osaka records without a payload request', async () => {
  const { api, calls } = overviewMock([], [{ record_id: 'other' }]);
  const result = await api.loadDayOverview(day, config);
  assert.equal(result.rows.length, 1);
  assert.equal(result.metadataRows, 0);
  assert.equal(calls.length, 2);
});

test('invalid index or missing representative fails visibly', async () => {
  const { api } = overviewMock([{ record_id: 'bad', metric_id: 'AIR.07' }]);
  await assert.rejects(api.loadDayOverview(day, config), /索引の形式不正/);
  const missing = setup(async (_, p) =>
    p.source_id.startsWith('neq.') ? [] : p.select === '*' ? [] : fixtures,
  ).api;
  await assert.rejects(missing.loadDayOverview(day, config), /索引と取得結果が不一致/);
});

test('detail loads only the selected metric and comparison days, then caches success', async () => {
  const calls = [];
  const { api } = setup(async (_, p) => {
    calls.push(p);
    const d = p.local_date.slice(3);
    return [
      row('a-' + d, 'AIR.07', fixtures[0].location_id, d),
      row('b-' + d, 'AIR.07', fixtures[1].location_id, d),
    ];
  });
  const result = await api.loadOsakaMetric('AIR.07', day);
  assert.equal(result.rows.length, 2);
  assert.equal(result.prior.length, 6);
  assert.equal(result.index.size, 6);
  assert.deepEqual(calls.map((p) => p.local_date).sort(), [
    'eq.2026-11-08',
    'eq.2026-12-01',
    'eq.2026-12-07',
    'eq.2026-12-08',
  ]);
  assert.ok(calls.every((p) => p.metric_id === 'eq.AIR.07' && p.select === '*'));
  assert.equal(await api.loadOsakaMetric('AIR.07', day), result);
  assert.equal(calls.length, 4);
});

test('failed comparison is not treated as missing and can be retried', async () => {
  let failure = true;
  let calls = 0;
  const { api } = setup(async (_, p) => {
    calls++;
    const d = p.local_date.slice(3);
    if (failure && d === '2026-12-01') throw Error('synthetic HTTP 503');
    return [row('a-' + d, 'AIR.07', fixtures[0].location_id, d)];
  });
  const first = await api.loadOsakaMetric('AIR.07', day);
  assert.equal(first.rows.length, 1);
  assert.equal(first.states.get('2026-12-01'), 'error');
  failure = false;
  const second = await api.loadOsakaMetric('AIR.07', day);
  assert.equal(second.states.get('2026-12-01'), 'ok');
  assert.equal(calls, 8);
});

test('full export has no station filter and rejects an obsolete date', async () => {
  const calls = [];
  const { api, env } = setup(async (_, p) => {
    calls.push(p);
    return [
      ...fixtures,
      row('period', 'FIN.01', 'example'),
      row('wrong', 'AIR.07', 'example', '2026-12-07'),
    ];
  });
  const result = await api.fullExportRows(day);
  assert.deepEqual(
    Array.from(result, (r) => r.record_id),
    ['a', 'b', 'c', 'd'],
  );
  assert.equal(calls[0].source_id, undefined);
  assert.equal(calls[0].metric_id, undefined);
  assert.equal(calls[0].record_id, undefined);
  const pending = api.fullExportRows(day);
  env.token++;
  await assert.rejects(pending, /対象日が変更/);
});
