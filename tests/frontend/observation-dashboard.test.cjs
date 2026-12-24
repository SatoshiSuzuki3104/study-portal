const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
const factory = vm.runInNewContext(code + '\ncreateObservationDashboard');
const catalog = [
  { id: 'WX.01', name: '最高気温', category: 'WX', unit: '℃', supported: true },
  { id: 'WX.02', name: '最低気温', category: 'WX', unit: '℃', supported: true },
  { id: 'WX.08', name: '相対湿度', category: 'WX', unit: '%', supported: true },
  { id: 'X.1', name: '未分類', category: 'X', unit: 'kg', supported: true },
];
const d = factory({
  catalog,
  groups: { WX: '気象', X: 'その他' },
  validate: (r) => r,
  numeric: (r) => Number.isFinite(r.payload.value_numeric),
  metricDataKind: (r) => (r.payload.extra?.estimate ? 'ESTIMATE' : r.data_type),
  partialRecord: (r) => r.payload.partial === true,
});
const row = (id, v, date = '2026-01-01', extra = {}, other = {}) => ({
  metric_id: id,
  source_id: 's',
  location_id: 'l',
  data_type: 'OBS',
  local_date: date,
  payload: {
    canonical_unit: '℃',
    value_numeric: v,
    fetched_at: '2026-01-03T00:00:00Z',
    extra,
    ...other,
  },
});
test('all supported metrics exactly once; temperature grouped, humidity separate', () => {
  const cards = d.makeCards();
  assert.equal(cards.length, 3);
  assert.equal(cards[0].metrics.length, 2);
  assert.equal(new Set(cards.flatMap((c) => c.metrics.map((m) => m.id))).size, 4);
});
test('different model identities, missing and partial excluded; zero retained', () => {
  const card = d.makeCards()[0],
    s = d.collectSeries(
      [
        row('WX.01', 0),
        row('WX.01', 10, '2026-01-02', { model: 'other' }),
        row('WX.02', null),
        row('WX.02', 3, '2026-01-02', {}, { partial: true }),
      ],
      card,
      'OBS',
    );
  assert.equal(s.length, 2);
  assert.equal(s.find((x) => x.values.has('2026-01-01')).values.get('2026-01-01'), 0);
});
test('quality disclaimers retain valid values and explicit missing or rejected records are excluded', () => {
  const metric = { id: 'WX.01' };
  const card = { period: 'day', metrics: [metric] };
  const records = [
    row(metric.id, 0, '2026-01-01', {}, { quality_flag: '財務省公表日別金利・休日は欠測ではない' }),
    row(
      metric.id,
      2,
      '2026-01-02',
      {},
      { quality_flag: 'NOAA sounding-derived; missing levels not substituted' },
    ),
    row(
      metric.id,
      3,
      '2026-01-03',
      {},
      { quality_flag: '速報・取得範囲の集計・欠測/改訂あり。日内途中の値は確定日値ではない。' },
    ),
    row(metric.id, 4, '2026-01-04', {}, { quality_flag: 'REJECTED: validation' }),
    row(metric.id, 5, '2026-01-05', {}, { status: 'MISSING' }),
    row(metric.id, 6, '2026-01-06', {}, { quality_flag: '欠測' }),
    row(metric.id, 7, '2026-01-07', {}, { partial: true, quality_flag: '欠測/改訂あり' }),
    row(metric.id, 8, '2026-01-08', {}, { status: 'INVALID' }),
  ];
  const [series] = d.collectSeries(records, card, 'OBS');
  assert.deepEqual(Array.from(series.values.values()), [0, 2, 3]);
  assert.deepEqual(
    Array.from(d.collectEvents(records, card, 'OBS'), (r) => r.payload.value_numeric),
    [3, 2, 0],
  );
});

test('a verified published one-hour observation can be charted without claiming daily coverage', () => {
  const metric = { id: 'AIR.15' };
  const card = { period: 'day', metrics: [metric] };
  const reading = (date, finish) => ({
    ...row(
      metric.id,
      0.06,
      date,
      { aggregation: '09:00–10:00 JST mean; not daily mean' },
      {
        partial: true,
        canonical_unit: 'μSv/h',
        coverage: { complete_time_window: false, observed_hours: 1, expected: 24 },
        valid_from: date + 'T00:00:00Z',
        valid_to: date + finish,
      },
    ),
    source_id: 'nra_air_dose_obs',
  });
  const good = reading('2026-01-01', 'T01:00:00Z');
  const wrongTime = reading('2026-01-02', 'T02:00:00Z');
  const wrongSource = { ...reading('2026-01-03', 'T01:00:00Z'), source_id: 'other' };
  const [series] = d.collectSeries([good, wrongTime, wrongSource], card, 'OBS');
  assert.equal(series.values.size, 1);
  assert.equal(series.values.get('2026-01-01'), 0.06);
  assert.equal(d.missingBridge(series, card), null);
});

test('water fill requires a compatible, known datum and quantity', () => {
  const card = { period: 'day', metrics: ['SEA.08', 'SEA.09'].map((id) => ({ id })) };
  const level = (model, datum, id = 'SEA.08', metadata = {}) =>
    row(id, 0, '2026-01-01', { model, datum, ...metadata }, { canonical_unit: 'cm' });
  const comparable = (...rows) => d.sameWaterBasis(d.collectSeries(rows, card, 'OBS'));
  // Synthetic labels represent Osaka's observation and tide-table datums, 281.4 cm apart.
  assert.equal(comparable(level('a', '大阪OS観測基準面'), level('b', '潮位表基準面')), false);
  assert.equal(comparable(level('a', '大阪OS観測基準面'), level('b', '不明')), false);
  assert.equal(comparable(level('a'), level('b')), false);
  assert.equal(comparable(level('a', '大阪OS観測基準面'), level('b', '大阪OS観測基準面')), true);
  assert.equal(
    comparable(level('a', '大阪OS観測基準面'), level('b', '大阪OS観測基準面', 'SEA.09')),
    false,
  );
  const normalized = (model, sourceDatum, offset, verified) =>
    level(model, '共通標高基準', 'SEA.08', {
      observation_representation: '毎時値の24時間平均',
      datum_conversion: {
        source_datum_id: sourceDatum,
        target_datum_id: '共通標高基準',
        offset,
        applied: true,
        verified,
        method: '公表零点補正',
        source_url: 'https://fixture.test/datum',
        version: 'synthetic',
      },
    });
  const a = normalized('a', '観測基準面', -362.1, true);
  assert.equal(comparable(a, normalized('b', '潮位表基準面', -80.7, true)), true);
  assert.equal(comparable(a, normalized('b', '潮位表基準面', -80.7, false)), false);
});

test('month and year gaps require explicit missing evidence for the same series', () => {
  for (const [period, limits] of [
    ['month', ['2024-01-01', '2024-02-01', '2024-03-01', '2024-04-01']],
    ['year', ['2023-01-01', '2024-01-01', '2025-01-01', '2026-01-01']],
  ]) {
    const card = { period, metrics: [{ id: 'WX.01', period_type: period }] };
    const record = (index, value, status) =>
      row(
        'WX.01',
        value,
        new Date(Date.parse(limits[index + 1]) - 86400000).toISOString().slice(0, 10),
        {
          period_type: period,
          period_start: limits[index],
          period_end_exclusive: limits[index + 1],
        },
        { status, dataset_id: 'fixture', adapter_version: 'v1' },
      );
    const a = record(0, 0, 'OK');
    const b = record(2, 2, 'OK');
    const missing = record(1, null, 'MISSING');
    const bridge = (...observations) => {
      const [series] = d.collectSeries([a, ...observations, b], card, 'OBS');
      assert.equal(series.values.get(a.local_date), 0);
      return d.missingBridge(series, card)(
        d.calendarStep(a.local_date, period),
        d.calendarStep(b.local_date, period),
      );
    };
    assert.equal(bridge(missing), true, period);
    assert.equal(bridge(), false, period);
    for (const status of ['NOT_APPLICABLE', 'NOT_PUBLISHED', 'FETCH_FAILED', 'NOT_FETCHED']) {
      const blocked = record(1, null, status);
      assert.equal(bridge(blocked), false, status);
      assert.equal(bridge(missing, blocked), false, status);
    }
    assert.equal(bridge({ ...missing, source_id: 'other' }), false);
    for (const [key, value] of [
      ['dataset_id', 'other'],
      ['adapter_version', 'v2'],
      ['extra', { ...missing.payload.extra, period_start: limits[0] }],
    ]) {
      assert.equal(bridge({ ...missing, payload: { ...missing.payload, [key]: value } }), false);
    }
  }
});

test('fixed bounds flag overflow instead of discarding value', () => {
  const b = d.bounds(
    [
      {
        values: new Map([
          ['a', 60],
          ['b', -5],
        ]),
      },
    ],
    [-10, 50],
    'line',
  );
  assert.equal(b.lo, -10);
  assert.equal(b.hi, 50);
  assert.equal(b.overflow, true);
});
test('summary and paired correlation', () => {
  const s = d.summary([1, 2, 3]);
  assert.equal(s.mean, 2);
  assert.equal(s.median, 2);
  assert.equal(
    d
      .correlation(
        new Map([
          ['a', 1],
          ['b', 2],
          ['c', 3],
        ]),
        new Map([
          ['a', 2],
          ['b', 4],
          ['c', 6],
        ]),
      )
      .r.toFixed(5),
    '1.00000',
  );
});
test('stack cannot fill missing dates or mix providers', () => {
  const a = {
      id: 'a',
      source: 'x',
      location: 'l',
      unit: 'MW',
      values: new Map([['2024-01-01', 2]]),
    },
    b = { ...a, id: 'b', values: new Map([['2024-01-02', 2]]) };
  assert.equal(d.canStack([a, b]), false);
  assert.equal(d.canStack([a, { ...b, values: new Map([['2024-01-01', 3]]) }]), true);
  assert.equal(d.canStack([a, { ...b, source: 'y', values: new Map([['2024-01-01', 3]]) }]), false);
});
test('forecast snapshots are isolated', () => {
  const a = { ...row('WX.01', 1), data_type: 'FCST' },
    b = { ...a, payload: { ...a.payload, fetched_at: '2026-01-04T00:00:00Z' } };
  assert.notEqual(d.identity(a), d.identity(b));
});

test('daily forecast history keeps valid saved target days without stitching runs or altering input', () => {
  const card = { period: 'day', metrics: [{ id: 'WX.01' }] };
  const forecast = (day, value, fetchedAt, extra = {}, other = {}) => ({
    ...row('WX.01', value, day, extra, { fetched_at: fetchedAt, ...other }),
    data_type: 'FCST',
  });
  const input = [
    forecast('2026-12-01', 0, '2026-12-01T01:00:00Z'),
    forecast('2026-12-02', 2, '2026-12-01T01:00:00Z'),
    forecast('2026-12-02', 3, '2026-12-02T01:00:00.000001Z'),
    forecast('2026-12-02', 4, '2026-12-02T01:00:00.000002Z'),
    forecast('2026-12-04', 7, '2026-12-04T01:00:00Z'),
    forecast('2026-12-03', null, '2026-12-03T01:00:00Z'),
    forecast('2026-12-03', 99, '2026-12-03T01:00:00'),
    forecast('2026-12-04', 99, '2026-12-05T01:00:00Z', {}, { partial: true }),
    forecast('2026-12-04', 6, '2026-12-04T01:00:00Z', { model: 'different' }),
    { ...forecast('2026-12-04', 8, '2026-12-04T01:00:00Z'), location_id: 'l2' },
    row('WX.01', 50, '2026-12-03'),
  ];
  const runs = d.collectSeries(input, card, 'FCST');
  const before = runs.map((item) => [item.key, [...item.values]]);
  const history = d.dailyForecastHistory(runs);
  assert.equal(history.length, 3);
  const main = history.find((item) => item.location === 'l' && !item.model);
  assert.equal(main.kind, 'FCST');
  assert.equal(main.snapshot, null);
  assert.deepEqual(Array.from(main.values, (pair) => Array.from(pair)).sort(), [
    ['2026-12-01', 0],
    ['2026-12-02', 4],
    ['2026-12-04', 7],
  ]);
  assert.equal(main.dateMap.get('2026-12-02').payload.fetched_at, '2026-12-02T01:00:00.000002Z');
  assert.equal(main.dateMap.get('2026-12-01'), input[0]);
  assert.equal(main.dateMap.has('2026-12-03'), false);
  assert.deepEqual(
    runs.map((item) => [item.key, [...item.values]]),
    before,
  );
  const latest = d.latestForecastSeries(runs).find((item) => item.location === 'l' && !item.model);
  assert.deepEqual(
    Array.from(latest.values, (pair) => Array.from(pair)),
    [['2026-12-04', 7]],
  );
  assert.equal(d.dailyForecastHistory(d.collectSeries(input, card, 'OBS')).length, 0);
});

test('stack rejects gaps and differing aggregation contexts', () => {
  const a = {
    id: 'a',
    source: 'x',
    location: 'l',
    unit: 'MW',
    context: 'daily',
    values: new Map([
      ['2024-01-01', 2],
      ['2024-01-03', 3],
    ]),
  };
  assert.equal(d.canStack([a, { ...a, id: 'b' }]), false);
  const b = { ...a, values: new Map([['2024-01-01', 2]]) };
  assert.equal(d.canStack([b, { ...b, id: 'c', context: 'hourly' }]), false);
});

test('every real catalog item has a named theme; supported items exactly once, no singleton theme', () => {
  const c = vm.runInNewContext(
    fs.readFileSync('world500-catalog.js', 'utf8') +
      '\n({catalog:WORLD500_CATALOG,groups:WORLD500_GROUPS})',
  );
  const template = fs.readFileSync('frontend/world/world.template.js', 'utf8');
  vm.runInNewContext(
    template.slice(
      template.indexOf('  for (const m of ['),
      template.indexOf('  const metricMap ='),
    ),
    { WORLD500_CATALOG: c.catalog },
  );
  const audit = factory(c).auditClassification();
  assert.equal(audit.unclassified.length, 0);
  assert.equal(audit.missing.length, 0);
  assert.equal(audit.duplicate, 0);
  assert.equal(audit.orphanPanels.length, 0);
  assert.equal(audit.assigned, audit.supported);
  assert.ok(audit.cards.length < 501);
});

test('index uses a shared positive reference day, preserves raw data, excludes earlier or nonpositive points', () => {
  const a = {
    unit: '円/USD',
    values: new Map([
      ['2024-01-01', 100],
      ['2024-01-02', 120],
      ['2024-01-03', 132],
    ]),
  };
  const b = {
    unit: '円/EUR',
    values: new Map([
      ['2024-01-02', 150],
      ['2024-01-03', 165],
    ]),
  };
  const v = d.indexSeries([a, b]);
  assert.equal(v.base, '2024-01-02');
  assert.equal(v.series[0].values.get('2024-01-02'), 100);
  assert.ok(Math.abs(v.series[0].values.get('2024-01-03') - 110) < 1e-9);
  assert.equal(v.series[0].rawValues.get('2024-01-01'), 100);
  assert.equal(d.indexSeries([a, { ...b, values: new Map([['2024-01-02', 0]]) }]), null);
});
test('clock graph accepts single HH:mm JST and leaves multi-event strings in event ledger', () => {
  const a = row('AST.01', null, '2024-01-01', {}, { canonical_unit: 'JST', value_text: '06:30' });
  const b = row(
    'AST.01',
    null,
    '2024-01-02',
    {},
    { canonical_unit: 'JST', value_text: '06:30 / 17:00' },
  );
  const r = d.clockSeries([a, b]);
  assert.equal(r.length, 1);
  assert.equal(r[0].values.get('2024-01-01'), 6.5);
  assert.equal(r[0].values.has('2024-01-02'), false);
});

test('GHG annual growth converts ppm and ppt to ppb without losing zero or negative values', () => {
  const s = d.convertGasGrowth([
    {
      unit: 'ppm/年',
      values: new Map([
        ['d', 2],
        ['e', 0],
      ]),
    },
    { unit: 'ppt/年', values: new Map([['d', -4]]) },
    { unit: 'unknown', values: new Map([['d', 3]]) },
  ]);
  assert.equal(s[0].unit, 'ppb/年');
  assert.equal(s[0].values.get('d'), 2000);
  assert.equal(s[0].values.get('e'), 0);
  assert.equal(s[1].values.get('d'), -0.004);
  assert.equal(s[1].rawValues.get('d'), -4);
  assert.equal(s[2].unit, 'unknown');
});

test('observation commentary uses only actual finite records and distinguishes missing days', () => {
  const s = {
    id: 'WX.01',
    unit: '℃',
    source: 'fixture',
    location: 'fixture',
    values: new Map([
      ['2024-01-01', 20],
      ['2024-01-02', null],
      ['2024-01-03', 10],
    ]),
  };
  const msg = d.observationComment(
    [s],
    { style: 'line', period: 'day' },
    '2024-01-01',
    '2024-01-03',
  );
  assert.match(msg, /判定保留/);
  assert.match(msg, /20→10/);
  assert.match(msg, /対象3日のうち2日/);
  assert.doesNotMatch(msg, /原因|異常/);
  assert.match(
    d.observationComment([], { style: 'line' }, '2024-01-01', '2024-01-03'),
    /判断できません/,
  );
  assert.match(
    d.observationComment(
      [{ ...s, values: new Map([['2024-01-01', 0]]) }],
      { style: 'line' },
      '2024-01-01',
      '2024-01-03',
    ),
    /1件のみ/,
  );
});
test('direction commentary handles north across 360 degrees and event missing data', () => {
  const s = {
    id: 'WX.18',
    unit: '°',
    source: 'fixture',
    location: 'fixture',
    values: new Map([
      ['2024-01-01', 359],
      ['2024-01-02', 1],
      ['2024-01-03', 180],
    ]),
  };
  assert.match(
    d.observationComment([s], { style: 'rose' }, '2024-01-01', '2024-01-03'),
    /北が最多（2\/3件）/,
  );
  assert.match(d.eventComment([]), /未発生と欠測/);
});

test('quiet daily series returns exactly 日常 but sparse and forecast series do not', () => {
  const make = (a) => ({
    key: JSON.stringify(['WX.01', 'fixture', 'fixture', 'OBS', '℃', ...Array(27).fill(null)]),
    id: 'WX.01',
    unit: '℃',
    source: 'fixture',
    location: 'fixture',
    values: new Map(a.map((v, i) => ['2024-01-0' + (i + 1), v])),
  });
  const card = { style: 'line', period: 'day' },
    start = '2024-01-01',
    end = '2024-01-07';
  const stable = make([12, 12.3, 12, 12.1, 12.5, 12, 12.2]);
  assert.equal(d.observationComment([stable], card, start, end), '日常');
  assert.notEqual(d.observationComment([make([12, 12])], card, start, end), '日常');
  assert.notEqual(
    d.observationComment([{ ...stable, snapshot: 'forecast' }], card, start, end),
    '日常',
  );
  assert.notEqual(d.observationComment([stable, make([12])], card, start, end), '日常');
  for (const altered of [
    { ...stable, key: JSON.stringify(['WX.01', 'fixture', 'fixture', 'OBS']) },
    { ...stable, location: 'other' },
    { ...stable, unit: 'K' },
    { ...stable, rawUnit: '℃' },
  ]) {
    assert.match(d.observationComment([altered], card, start, end), /判定保留/);
  }
  assert.match(
    d.observationComment([make([10, 11, 12, 13, 12, 11, 10])], card, start, end),
    /判定保留.*変動幅/,
  );
  for (const key of [
    undefined,
    'invalid',
    JSON.stringify(['WX.01', 'fixture', 'fixture', 'CALC']),
  ]) {
    assert.match(d.observationComment([{ ...stable, key }], card, start, end), /判定保留/);
  }
});
test('comment selects changed series rather than quiet first series and marks influences as unverified hypotheses', () => {
  const make = (id, a) => ({
    id,
    unit: '℃',
    source: 'fixture',
    location: 'fixture',
    values: new Map(a.map((v, i) => ['2024-01-0' + (i + 1), v])),
  });
  const msg = d.observationComment(
    [make('WX.01', [10, 10, 10, 10, 10, 10, 10]), make('WX.02', [18, 18, 18, 8, 8, 8, 8])],
    { style: 'line', period: 'day' },
    '2024-01-01',
    '2024-01-07',
  );
  assert.match(msg, /最低気温/);
  assert.match(msg, /18→8/);
  assert.match(msg, /寒気移流/);
  assert.match(msg, /仮説・未照合/);
});
test('zero-to-spike-to-zero is detected and unknown units do not produce quiet verdict', () => {
  const spike = {
    id: 'WX.01',
    unit: '℃',
    source: 'fixture',
    location: 'fixture',
    values: new Map([
      ['2024-01-01', 0],
      ['2024-01-02', 0],
      ['2024-01-03', 12],
      ['2024-01-04', 0],
      ['2024-01-05', 0],
      ['2024-01-06', 0],
      ['2024-01-07', 0],
    ]),
  };
  assert.match(
    d.observationComment([spike], { style: 'line', period: 'day' }, '2024-01-01', '2024-01-07'),
    /仮説・未照合/,
  );
  assert.notEqual(
    d.observationComment(
      [{ ...spike, unit: '未設定' }],
      { style: 'line', period: 'day' },
      '2024-01-01',
      '2024-01-07',
    ),
    '日常',
  );
});

test('structured comment distinguishes evidence from hypotheses and follow-up; quiet stays plain', () => {
  const stable = {
    key: JSON.stringify(['WX.01', 'fixture', 'fixture', 'OBS', '℃', ...Array(27).fill(null)]),
    id: 'WX.01',
    unit: '℃',
    source: 'fixture',
    location: 'fixture',
    values: new Map(Array.from({ length: 7 }, (_, i) => ['2024-01-0' + (i + 1), 12])),
  };
  const changed = {
    ...stable,
    values: new Map(Array.from({ length: 7 }, (_, i) => ['2024-01-0' + (i + 1), i < 3 ? 18 : 8])),
  };
  const card = { style: 'line', period: 'day' },
    start = '2024-01-01',
    end = '2024-01-07';
  const result = d.observationComment([changed], card, start, end, true);
  assert.equal(result.kind, 'notable');
  assert.match(result.concise, /最高気温が急減/);
  assert.match(result.concise, /寒気移流.*未照合/);
  assert.match(result.evidence, /18→8/);
  assert.doesNotMatch(result.evidence, /寒気/);
  assert.match(result.hypothesis, /寒気移流/);
  assert.match(result.followUp, /高層気温/);
  assert.equal(d.observationComment([stable], card, start, end, true), '日常');
  assert.match(
    d.observationComment([{ ...changed, snapshot: 'fixture' }], card, start, end, true).evidence,
    /予報上の変化/,
  );
});

test('comment colors only curated keywords and preserves every character', () => {
  const text = '寒気移流・日射減少などの影響が候補。';
  const parts = d.commentKeywordParts(text, 'hypothesis');
  assert.equal(parts.map((p) => p.text).join(''), text);
  assert.equal(
    parts
      .filter((p) => p.highlight)
      .map((p) => p.text)
      .join('・'),
    '寒気移流・日射減少',
  );
  const check = d.commentKeywordParts('風向風速と風向、高層気温を照合したい。', 'followup');
  assert.equal(
    check
      .filter((p) => p.highlight)
      .map((p) => p.text)
      .join('・'),
    '風向風速・風向',
  );
  assert.equal(check.map((p) => p.text).join(''), '風向風速と風向、高層気温を照合したい。');
  assert.equal(d.commentKeywordParts('日常', 'hypothesis').filter((p) => p.highlight).length, 0);
});

test('friendly grid names preserve model identity and distinguish other coordinates', () => {
  assert.equal(
    d.displayLocation('tsukamoto-grid:34.7500,135.5000'),
    '大阪・塚本周辺（モデル格子）',
  );
  assert.match(d.displayLocation('tsukamoto-grid:34.8000,135.5000'), /34.8000/);
  assert.equal(d.displayLocation('station:123', '大阪観測所'), '大阪観測所');
  assert.equal(d.displayLocation('unknown:123'), '地点名未確認（unknown:123）');
  assert.equal(d.displayLocation(''), '地点不明');
  assert.equal(d.displayLocation('astro-common:jst'), '日本標準時共通（地点によらない暦計算）');
});
test('cursor selects exact calendar day and clamps at plot edges', () => {
  const dates = ['2024-02-28', '2024-02-29', '2024-03-01'];
  assert.equal(d.chartDateAtFraction(-1, dates), dates[0]);
  assert.equal(d.chartDateAtFraction(0.5, dates), dates[1]);
  assert.equal(d.chartDateAtFraction(2, dates), dates[2]);
  assert.equal(d.chartDateAtFraction(0.5, []), null);
});

test('integrated comparison preserves all supported catalog metrics once', () => {
  const cards = d.makeCards();
  const result = d.makeIntegratedCards(cards);
  const ids = result.flatMap((card) => card.metrics.map((metric) => metric.id));
  assert.equal(ids.length, cards.flatMap((card) => card.metrics).length);
  assert.equal(new Set(ids).size, ids.length);
});
test('automatic data type discovery counts distinct metrics and preserves separate types', () => {
  const values = d.availableKinds([
    { data_type: 'FCST', metric_id: 'AIR.01' },
    { data_type: 'FCST', metric_id: 'AIR.04' },
    { data_type: 'OBS', metric_id: 'AIR.01' },
    { data_type: 'OBS', metric_id: 'AIR.01' },
  ]);
  assert.equal(values[0].kind, 'FCST');
  assert.equal(values[0].count, 2);
  assert.equal(values[1].count, 1);
});

test('range bands require matched provenance and never bridge missing or inverted days', () => {
  const card = d.makeCards()[0];
  const records = [
    row('WX.01', 20, '2026-01-01'),
    row('WX.02', 10, '2026-01-01'),
    row('WX.01', 21, '2026-01-02'),
    row('WX.02', 11, '2026-01-02'),
    row('WX.01', 22, '2026-01-03'),
    row('WX.01', 23, '2026-01-04'),
    row('WX.02', 13, '2026-01-04'),
    row('WX.01', 14, '2026-01-05'),
    row('WX.02', 15, '2026-01-05'),
  ];
  const bands = d.rangeBands(d.collectSeries(records, card, 'OBS'));
  assert.equal(bands.length, 1);
  assert.equal(bands[0].runs.length, 2);
  assert.equal(bands[0].runs[0].length, 2);
  assert.equal(bands[0].runs[1].length, 1);
  assert.equal(
    d.rangeBands(d.collectSeries([records[0], { ...records[1], source_id: 'other' }], card, 'OBS'))
      .length,
    0,
  );
});
test('profile uses only actual levels on the exact date and same provider', () => {
  const card = { metrics: [{ id: 'UP.01' }, { id: 'UP.02' }, { id: 'UP.04' }] };
  const records = [row('UP.01', 10), row('UP.02', 5), row('UP.04', -20, '2026-01-02')];
  const profiles = d.pressureProfiles(d.collectSeries(records, card, 'OBS'), '2026-01-01');
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].length, 2);
  assert.equal(profiles[0][0].pressure, 925);
  assert.equal(d.pressureProfiles(d.collectSeries(records, card, 'OBS'), '2026-01-02').length, 0);
});

test('metric labels distinguish forecast, observation, estimate and derivation', () => {
  const template = fs.readFileSync('frontend/world/world.template.js', 'utf8');
  const kinds = vm.runInNewContext(
    template.slice(
      template.indexOf('  const metricKindLabels ='),
      template.indexOf('  function attachMetricKinds('),
    ) + '\n({metricDataKind,metricKinds})',
  );
  const record = (metricId, dataType, sourceId = 's', extra = {}) => ({
    metric_id: metricId,
    data_type: dataType,
    source_id: sourceId,
    payload: { extra },
  });
  assert.equal(kinds.metricDataKind(record('WX.01', 'FCST')), 'FCST');
  assert.equal(kinds.metricDataKind(record('WX.01', 'OBS')), 'OBS');
  assert.equal(kinds.metricDataKind(record('SW.12', 'OBS', 'noaa_kp_series')), 'ESTIMATE');
  assert.equal(kinds.metricDataKind(record('FIN.26', 'DERIVED', 'wb_soc515')), 'STAT');
  assert.equal(
    kinds.metricDataKind(record('WX.05', 'DERIVED', 'era5_climate510')),
    'ANALYSIS_DERIVED',
  );
  assert.equal(
    kinds.metricDataKind(record('UP.07', 'DERIVED', 'jma_upper_air', { parent_data_type: 'OBS' })),
    'OBS_DERIVED',
  );
  assert.equal(kinds.metricDataKind(record('UP.07', 'FCST', 'om_extra_upper')), 'FCST');
  assert.equal(
    kinds.metricDataKind(record('UP.01', 'OBS', 'jma_upper_air', { parent_data_type: 'OBS' })),
    'OBS',
  );
  assert.deepEqual(
    Array.from(
      kinds.metricKinds([record('WX.01', 'FCST'), record('WX.01', 'OBS'), record('WX.01', 'OBS')]),
    ),
    ['OBS', 'FCST'],
  );
  assert.equal(kinds.metricKinds([]).length, 0);
});

test('heatmap preserves missing calendar days, zeros and constant values', () => {
  const series = [
    {
      values: new Map([
        ['2026-01-01', 0],
        ['2026-01-03', 0],
      ]),
    },
  ];
  const [result] = d.heatmapRows(series, '2026-01-01', '2026-01-03');
  assert.equal(result.cells.length, 3);
  assert.equal(result.cells[0].value, 0);
  assert.equal(result.cells[1].value, null);
  assert.equal(result.stats.n, 2);
  assert.equal(result.stats.max, 0);
  assert.equal(d.heatmapRows(series, '2026-01-01', '2028-01-01')[0].cells.length, 366);
});

test('period heatmaps use calendar-end cells and preserve missing periods', () => {
  const series = [
    {
      values: new Map([
        ['2024-02-29', 0],
        ['2024-04-30', 7],
        ['2024-12-31', 5],
      ]),
    },
  ];
  const [monthly] = d.heatmapRows(series, '2024-02-12', '2024-05-12', 'month');
  assert.deepEqual(
    Array.from(monthly.cells, (cell) => [cell.date, cell.value]),
    [
      ['2024-02-29', 0],
      ['2024-03-31', null],
      ['2024-04-30', 7],
    ],
  );
  const [annual] = d.heatmapRows(series, '2023-12-31', '2025-01-01', 'year');
  assert.deepEqual(
    Array.from(annual.cells, (cell) => [cell.date, cell.value]),
    [
      ['2023-12-31', null],
      ['2024-12-31', 5],
    ],
  );
  assert.equal(d.heatmapRows(series, '2024-02-01', '2024-02-28', 'month').length, 0);
});

test('count auto axis keeps zero and fits low maxima with integer ticks', () => {
  const series = {
    unit: '件',
    values: new Map([
      ['a', 0],
      ['b', 7],
    ]),
  };
  const result = d.bounds([series], null, 'bar');
  assert.equal(result.lo, 0);
  assert.ok(result.hi >= 7 && result.hi <= 10);
  assert.equal(Number.isInteger(result.step), true);
  assert.equal(result.overflow, false);
  const zero = d.bounds([{ ...series, values: new Map([['a', 0]]) }], null, 'bar');
  assert.equal(zero.lo, 0);
  assert.equal(zero.hi, 1);
});

test('continuous auto axis follows selected series and narrow changes', () => {
  const series = {
    unit: 'hPa',
    values: new Map([
      ['a', 1002.1],
      ['b', 1003.2],
    ]),
  };
  const other = { ...series, values: new Map([['a', 1020]]) };
  const full = d.bounds([series, other], null, 'line');
  const visible = d.bounds([series], null, 'line');
  assert.ok(visible.lo <= 1002.1 && visible.hi >= 1003.2);
  assert.ok(visible.lo > 995 && visible.hi < 1010);
  assert.ok(full.hi >= 1020);
  assert.ok(visible.hi - visible.lo < full.hi - full.lo);
});

test('signed bars include zero and tiny nonzero values remain visible', () => {
  const series = {
    values: new Map([
      ['a', -0.07],
      ['b', 0.02],
    ]),
  };
  const signed = d.bounds([series], null, 'bar');
  assert.ok(signed.lo <= -0.07 && signed.hi >= 0.02);
  assert.ok(signed.hi - signed.lo < 0.2);
  const tiny = d.bounds([{ values: new Map([['a', 0.000003]]) }], null, 'bar');
  assert.equal(tiny.lo, 0);
  assert.ok(tiny.hi >= 0.000003 && tiny.hi < 0.000006);
  const constant = d.bounds([{ values: new Map([['a', 15]]) }], null, 'line');
  assert.ok(constant.lo < 15 && constant.hi > 15);
});

test('correlation matrix preserves paired counts and rejects constant and sparse series', () => {
  const series = [
    {
      values: new Map([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
    },
    {
      values: new Map([
        ['a', 3],
        ['b', 2],
        ['c', 1],
      ]),
    },
    {
      values: new Map([
        ['a', 0],
        ['b', 0],
        ['c', 0],
      ]),
    },
    {
      values: new Map([
        ['a', 2],
        ['d', 4],
      ]),
    },
  ];
  const matrix = d.correlationMatrix(series);
  assert.equal(matrix[0][1].r, -1);
  assert.equal(matrix[1][0].n, 3);
  assert.equal(matrix[0][2].r, null);
  assert.equal(matrix[0][3].n, 1);
  assert.equal(matrix[0][3].r, null);
  assert.equal(d.correlationMatrix(Array(14).fill(series[0])).length, 12);
});

test('astronomy charts inherit selected observation points', () => {
  const card = { category: 'AST', metrics: [{ id: 'AST.01' }] };
  const kyoto = 'naoj-astro:kyoto';
  const nara = 'naoj-astro:nara';
  const grid = 'tsukamoto-grid:34.7500,135.5000';
  const prefer = (selected) => {
    return Array.from(d.preferredAstroLocations(card, 'CALC', [nara, grid], selected));
  };
  assert.deepEqual(prefer([kyoto]), [kyoto]);
  assert.deepEqual(prefer([kyoto, 'tsukamoto-model-grid']), [kyoto, grid]);
  assert.deepEqual(prefer([]), []);
  assert.equal(d.preferredAstroLocations({ category: 'WX' }, 'OBS', [], [kyoto]), null);
});

test('common meteor calendar remains independent of selected points', () => {
  const card = { category: 'AST', metrics: [{ id: 'AST.30' }] };
  const selected = ['naoj-astro:kyoto'];
  const calc = d.preferredAstroLocations(card, 'CALC', [], selected);
  const fcst = d.preferredAstroLocations(card, 'FCST', [], selected);
  assert.deepEqual(Array.from(calc), ['meteor_calendar511']);
  assert.deepEqual(Array.from(fcst), []);
  const name = '京都府・京都・国立天文台基準座標';
  assert.equal(d.displayLocation('naoj-astro:kyoto', name + '（標高0m）'), name);
});

test('typed vertical profiles keep humidity and wind maxima separate', () => {
  const ids = ['UP.08', 'UP.09', 'UP.15', 'UP.17', 'UP.47', 'UP.48'];
  const card = { metrics: ids.map((id) => ({ id })) };
  const series = d.collectSeries(
    ids.map((id, i) => row(id, i + 1, '2026-01-01', {}, { canonical_unit: i < 2 ? '%' : 'm/s' })),
    card,
    'OBS',
  );
  for (const type of d.PROFILE_TYPES.slice(1)) {
    const profiles = d.pressureProfiles(series, '2026-01-01', type);
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].length, 2);
    assert.equal(profiles[0][0].pressure, 850);
    assert.ok(profiles[0].every((p) => type.levels.some(([id]) => id === p.s.id)));
  }
});

test('extended palette avoids repeated colors for the first 100 series', () => {
  const palette = Array.from({ length: 100 }, (_, index) => d.seriesColor(index));
  assert.equal(new Set(palette).size, 100);
});

test('series preferences validate storage and keep empty selections', () => {
  assert.equal(d.parseSeriesPreferences('invalid').size, 0);
  assert.equal(d.parseSeriesPreferences('x'.repeat(500001)).size, 0);
  const entries = [
    ['card', []],
    ['other', ['exact-key']],
    ['invalid', null],
  ];
  const restored = d.parseSeriesPreferences(JSON.stringify(entries));
  assert.equal(restored.size, 2);
  assert.equal(restored.get('card').length, 0);
  assert.equal(restored.get('other')[0], 'exact-key');
});

test('forecast labels show distinct JST timestamps without changing snapshot identity', () => {
  const fetched = JSON.stringify(['', '', '2026-12-07T10:41:34.945870Z']);
  assert.equal(d.formatSnapshotLabel(fetched), '取得時刻：2026/12/07 19:41:34.945870 JST');
  assert.equal(d.formatSnapshotLabel(JSON.stringify(['', '', ''])), '時刻不明');
  assert.equal(
    d.formatSnapshotLabel(JSON.stringify(['', '', '2026-12-07T10:41:34'])),
    '取得時刻：2026-12-07T10:41:34（JST未確認）',
  );
  const issued = JSON.stringify(['2026-12-07T18:00:00Z', '2026-12-08T03:00:00+09:00', '']);
  assert.equal(
    d.formatSnapshotLabel(issued),
    'モデル初期時刻：2026/12/08 03:00:00 JST ｜ 発表時刻：2026/12/08 03:00:00 JST',
  );
});

test('range zoom preserves raw series and includes only requested dates', () => {
  const values = new Map([
    ['2024-01-01', 0],
    ['2024-01-02', 7],
    ['2024-01-03', 9],
  ]);
  const source = [{ id: 'WX.01', values, source: 'fixture' }];
  const zoomed = d.sliceSeriesRange(source, '2024-01-02', '2024-01-03');
  assert.equal(zoomed.length, 1);
  assert.equal(zoomed[0].values.size, 2);
  assert.equal(zoomed[0].source, 'fixture');
  assert.equal(values.size, 3);
  assert.equal(d.sliceSeriesRange(source, '2025-01-01', '2025-01-02').length, 0);
});

test('favorites only restore catalog IDs and ignore invalid storage', () => {
  const saved = d.parseFavorites('["WX.01","WX.01","unknown",null]');
  assert.equal(saved.size, 1);
  assert.equal(saved.has('WX.01'), true);
  assert.equal(d.parseFavorites('invalid').size, 0);
});

test('daily moving average uses complete consecutive windows and preserves zeros', () => {
  const values = new Map([
    ['2024-02-27', 0],
    ['2024-02-28', 3],
    ['2024-02-29', 6],
    ['2024-03-02', 100],
    ['2024-03-03', 100],
  ]);
  const result = d.movingAverage(values, 3);
  assert.equal(result.size, 1);
  assert.equal(result.get('2024-02-29'), 3);
  assert.equal(values.size, 5);
});

test('daily trend uses elapsed days, not row index, and skips gaps for daily changes', () => {
  const values = new Map([
    ['2024-01-01', 0],
    ['2024-01-02', 2],
    ['2024-01-05', 8],
  ]);
  const result = d.dailyTrend(values);
  assert.equal(result.slope, 2);
  assert.equal(result.coverage, 0.6);
  assert.equal(result.largest.delta, 2);
  assert.equal(d.dailyTrend(new Map()), null);
});

test('lag correlation pairs exact dates without filling gaps', () => {
  const a = new Map([
    ['2024-01-01', 1],
    ['2024-01-02', 5],
    ['2024-01-04', 2],
  ]);
  const b = new Map([
    ['2024-01-03', 2],
    ['2024-01-04', 10],
    ['2024-01-06', 4],
  ]);
  const result = d.lagCorrelation(a, b, 2);
  assert.equal(result.n, 3);
  assert.ok(Math.abs(result.r - 1) < 1e-10);
  assert.equal(d.lagCorrelation(a, b, 0), null);
});

test('series value labels keep zero and distinguish absent values', () => {
  assert.equal(d.formatSeriesValue(0, '℃'), '0 ℃');
  assert.equal(d.formatSeriesValue(3, ''), '3');
  assert.equal(d.formatSeriesValue(null, '℃'), '欠測・未取得');
  assert.equal(d.formatSeriesValue(undefined, '℃'), '欠測・未取得');
  assert.equal(d.formatSeriesValue(NaN, '℃'), '欠測・未取得');
});

test('event labels preserve original text and zero without duplicate units', () => {
  assert.equal(d.formatEventValue({ value_text: '06:45', canonical_unit: 'JST' }), '06:45 JST');
  assert.equal(d.formatEventValue({ value_text: '06:45 JST', canonical_unit: 'JST' }), '06:45 JST');
  assert.equal(d.formatEventValue({ value_numeric: 0, canonical_unit: '件' }), '0 件');
  assert.equal(d.formatEventValue({ value_text: 'なし' }), 'なし');
  assert.equal(d.formatEventValue({ value_numeric: null }), '欠測・未取得');
});

test('zoomed moving average includes acquired days before the visible interval', () => {
  const values = new Map([
    ['2024-02-27', 0],
    ['2024-02-28', 3],
    ['2024-02-29', 6],
    ['2024-03-01', 9],
    ['2024-03-03', 100],
  ]);
  const result = d.averagesInRange(values, 3, '2024-03-01', '2024-03-03');
  assert.equal(result.size, 1);
  assert.equal(result.get('2024-03-01'), 6);
  assert.equal(values.size, 5);
});

test('paired regression uses exact lag dates and retains zero', () => {
  const a = new Map([
    ['2024-02-27', 0],
    ['2024-02-28', 1],
    ['2024-02-29', 2],
    ['2024-03-01', 3],
  ]);
  const b = new Map([
    ['2024-02-29', 1],
    ['2024-03-01', 3],
    ['2024-03-02', 5],
  ]);
  const pairs = d.pairedDays(a, b, 2);
  const fit = d.pairRegression(pairs);
  assert.equal(pairs.length, 3);
  assert.equal(pairs[0].x, 0);
  assert.equal(fit.slope, 2);
  assert.equal(fit.intercept, 1);
  assert.equal(fit.r2, 1);
  assert.equal(fit.rmse, 0);
  assert.equal(d.pairRegression(pairs.slice(0, 2)), null);
  assert.equal(d.pairRegression(pairs.map((p) => ({ ...p, y: 4 }))), null);
});

test('MAD flags only exploratory candidates and rejects degenerate samples', () => {
  const values = new Map(
    [1, 2, 1, 2, 3, 2, 1, 3, 2, 100].map((value, i) => [
      '2024-01-' + String(i + 1).padStart(2, '0'),
      value,
    ]),
  );
  const result = d.madCandidates(values);
  assert.equal(result.n, 10);
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].value, 100);
  assert.equal(values.size, 10);
  assert.equal(d.madCandidates(new Map([['2024-01-01', 1]])), null);
  assert.equal(d.madCandidates(new Map([...values].map(([date]) => [date, 5]))), null);
});

test('Spearman uses average ranks for ties and detects monotone nonlinear relations', () => {
  const pairs = [
    { x: 1, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 4 },
    { x: 3, y: 9 },
  ];
  const ranks = d.averageRanks([1, 1, 2, 3]);
  assert.equal(JSON.stringify(ranks), '[1.5,1.5,3,4]');
  assert.ok(Math.abs(d.rankCorrelation(pairs).r - 1) < 1e-12);
  assert.equal(d.rankCorrelation(pairs.map((p) => ({ ...p, x: 1 }))), null);
});

test('lag profile reports paired sample count even when undefined', () => {
  const a = new Map([
    ['2024-01-01', 1],
    ['2024-01-02', 2],
    ['2024-01-03', 3],
  ]);
  const profile = d.lagProfile(a, a, 1);
  assert.equal(profile.length, 3);
  assert.equal(profile[0].n, 2);
  assert.equal(profile[0].r, null);
  assert.equal(profile[1].n, 3);
  assert.ok(Math.abs(profile[1].r - 1) < 1e-12);
});

test('distribution retains all values, interpolates quartiles and handles constants', () => {
  const data = d.distributionSummary([1, 2, 3, 4, 100, NaN]);
  assert.equal(data.n, 5);
  assert.equal(data.q1, 2);
  assert.equal(data.q3, 4);
  assert.equal(data.whiskerHigh, 4);
  assert.equal(data.outside, 1);
  assert.equal(
    data.bins.reduce((sum, bin) => sum + bin.n, 0),
    5,
  );
  const constant = d.distributionSummary([0, 0, 0]);
  assert.equal(constant.bins.length, 1);
  assert.equal(constant.bins[0].n, 3);
  assert.equal(d.distributionSummary([]), null);
});

test('clock auto axis resolves minute-level changes and respects the day boundary', () => {
  const values = new Map();
  values.set('a', 6 + 12 / 60);
  values.set('b', 6 + 18 / 60);
  const series = [{ values }];
  const range = d.clockBounds(series, null);
  assert.ok(range.lo < 6 + 12 / 60 && range.hi > 6 + 18 / 60);
  assert.ok(range.hi - range.lo < 0.5);
  assert.equal(d.clockTickLabel(6 + 12 / 60), '06:12');
  assert.equal(d.clockTickLabel(24), '24:00');
  assert.equal(d.clockBounds(series, [0, 24]).hi, 24);
  for (const value of [0, 23 + 59 / 60]) {
    const edge = d.clockBounds([{ values: new Map([['a', value]]) }], null);
    assert.ok(edge.lo >= 0 && edge.hi <= 24 && edge.lo < edge.hi);
    assert.ok(edge.lo <= value && value <= edge.hi);
  }
});

test('cloud cover screens modest daily fluctuations and describes large changes briefly', () => {
  const make = (values) => ({
    key: JSON.stringify(['WX.雲量', 'fixture', 'fixture', 'OBS', '%', ...Array(27).fill(null)]),
    id: 'WX.雲量',
    unit: '%',
    source: 'fixture',
    location: 'fixture',
    values: new Map(values.map((v, i) => ['2024-01-0' + (i + 1), v])),
  });
  const card = { style: 'line', period: 'day' },
    start = '2024-01-01',
    end = '2024-01-07';
  assert.equal(
    d.observationComment([make([30, 40, 50, 35, 45, 30, 40])], card, start, end, true),
    '日常',
  );
  const changed = d.observationComment(
    [make([80, 80, 80, 10, 10, 10, 10])],
    card,
    start,
    end,
    true,
  );
  assert.match(changed.concise, /雲量が急減/);
  assert.match(changed.concise, /湿潤層.*未照合/);
});

test('chart picker defaults to multiple parameters and keeps explicit detail accessible', () => {
  const cards = d.makeCards();
  assert.equal(d.defaultChartSelection(cards[0], 'integrated', false, false), true);
  const single = cards.find((card) => card.metrics.length === 1);
  assert.equal(d.defaultChartSelection(single, 'integrated', false, false), false);
  assert.equal(d.defaultChartSelection(single, 'detail', false, false), true);
  assert.equal(d.defaultChartSelection(single, 'integrated', true, false), true);
  assert.equal(d.defaultChartSelection(single, 'integrated', false, true), true);
  const key = d.chartSelectionId(single, 'integrated');
  assert.equal(d.parseChartSelection(JSON.stringify([[key, false]])).get(key), false);
  assert.equal(d.parseChartSelection('invalid').size, 0);
  assert.notEqual(key, d.chartSelectionId(single, 'detail'));
});

test('insight selects only aligned related metrics and excludes incompatible or ambiguous data', () => {
  const make = (id, kind = 'OBS', location = 'l', timezone = 'Asia/Tokyo') => {
    const record = row(id, 1, '2026-01-01', {
      date_basis: 'local',
      aggregation_timezone: timezone,
    });
    record.data_type = kind;
    record.location_id = location;
    return {
      id,
      key: d.identity(record),
      values: new Map([
        ['2026-01-01', 1],
        ['2026-01-02', 2],
      ]),
    };
  };
  const a = make('WX.01');
  const b = make('WX.08');
  const card = { category: 'WX', period: 'day' };
  const select = (candidates) =>
    d.selectInsightRelated([a], candidates, card, '2026-01-01', '2026-01-02');
  assert.equal(select([b]).length, 1);
  assert.equal(select([make('WX.08', 'FCST')]).length, 0);
  assert.equal(select([make('WX.08', 'OBS', 'other')]).length, 0);
  assert.equal(select([make('WX.08', 'OBS', 'l', 'UTC')]).length, 0);
  assert.equal(select([{ ...b, values: new Map([['2026-01-01', 1]]) }]).length, 0);
  assert.equal(select([make('WX.08', 'OBS', 'l', '')]).length, 0);
});

test('distribution guards numeric range and retains representable histogram edges', () => {
  assert.equal(d.distributionSummary([-Number.MAX_VALUE, Number.MAX_VALUE]), null);
  for (const values of [
    [0, Number.MIN_VALUE],
    [1, 1 + Number.EPSILON],
  ]) {
    const stat = d.distributionSummary(values);
    assert.equal(stat.bins.length, 1);
    assert.equal(stat.bins[0].n, 2);
  }
  const large = d.distributionSummary([1e308, 1.1e308]);
  assert.ok(large.bins.every((bin) => Number.isFinite(bin.start) && Number.isFinite(bin.end)));
  assert.equal(
    large.bins.reduce((sum, bin) => sum + bin.n, 0),
    2,
  );
});

test('cross-domain matrix accepts sourced daily observations, including zero, and excludes period summaries', () => {
  const card = d.makeCards()[0];
  const [daily] = d.collectSeries([row('WX.01', 0)], card, 'OBS');
  assert.equal(daily.values.get('2026-01-01'), 0);
  assert.equal(d.crossDomainObservation(daily), true);
  assert.equal(d.crossDomainObservation({ ...daily, unit: '°' }), false);
  assert.equal(d.crossDomainObservation({ ...daily, location: '' }), false);
  assert.equal(d.crossDomainObservation({ ...daily, source: '' }), false);
  assert.equal(d.crossDomainObservation({ ...daily, kind: 'FCST' }), false);
  assert.equal(d.crossDomainObservation({ ...daily, kind: 'ANALYSIS' }), false);
  assert.equal(d.crossDomainObservation({ ...daily, rawValues: daily.values }), false);
  const [estimated] = d.collectSeries(
    [row('WX.01', 0, '2026-01-01', { estimate: true })],
    card,
    'OBS',
  );
  assert.equal(estimated.kind, 'OBS');
  assert.equal(d.crossDomainObservation(estimated), false);
  const [monthly] = d.collectSeries(
    [row('WX.01', 0, '2026-01-01', { period_type: 'month' })],
    card,
    'OBS',
  );
  assert.equal(d.crossDomainObservation(monthly), false);
});

test('storage notices separate conditional JEPX collection from WDI rights holds', () => {
  const metrics = vm.runInNewContext(
    fs.readFileSync('world500-catalog.js', 'utf8') + '\nWORLD500_CATALOG',
  );
  const notices = new Map(metrics.map((m) => [m.id, d.storageNotice(m)]));
  for (const id of ['PWR.19', 'PWR.20']) assert.match(notices.get(id), /JEPX.*保存設定/);
  for (const id of ['PWR.21', 'FIN.46', 'ENV.10']) assert.match(notices.get(id), /保存を保留/);
  assert.equal(notices.get('FIN.38'), '');
  assert.equal(notices.get('FIN.01'), '');
  assert.equal([...notices.values()].filter(Boolean).length, 21);
});

test('surface weather scalar cards share the temperature line style', () => {
  for (const [id, unit] of [
    ['WX.01', '℃'],
    ['WX.19', 'mm'],
    ['WX.38', 'mm'],
    ['WX.40', 'h'],
    ['WX.44', '℃・日'],
  ]) {
    const [card] = d.makeCards([{ id, name: id, category: 'WX', unit, supported: true }]);
    assert.equal(card.style, 'line', id);
  }
});
