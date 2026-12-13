const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-statistics.js'),
  'utf8',
);
const dates = fs.readFileSync(path.join(__dirname, '../../frontend/shared/utc-day.js'), 'utf8');
const create = vm.runInThisContext(dates + '\n' + src + '\ncreateObservationStatistics');
const stats = create(
  new Map([
    ['WX.01', { name: '最高気温' }],
    ['WX.16', { name: '風向' }],
  ]),
  new Set(),
);
function record(value, extra = {}, changes = {}) {
  return {
    metric_id: 'WX.01',
    source_id: 'jma',
    location_id: 'osaka',
    data_type: 'OBS',
    local_date: '2026-12-08',
    payload: {
      metric_id: 'WX.01',
      status: 'OBS_PROVISIONAL',
      canonical_unit: '℃',
      value_numeric: value,
      fetched_at: '2026-12-08T03:00:00Z',
      extra,
    },
    ...changes,
  };
}
test('exact dates across month and leap day', () => {
  assert.equal(stats.shift('2024-03-01', -1), '2024-02-29');
  assert.equal(stats.validDate('2024-02-29'), true);
  for (const date of ['2026-02-30', '2026-2-09', '2026-02-09T00:00:00Z', null]) {
    assert.equal(stats.validDate(date), false);
  }
  assert.deepEqual(stats.compareDates(record(10)), [
    ['前日', '2026-12-07'],
    ['7日前', '2026-12-01'],
    ['30日前', '2026-11-08'],
  ]);
});
test('temperature difference is absolute; no percentage', () => {
  const r = stats.changeResult(record(15), record(10));
  assert.equal(r.direction, 'up');
  assert.equal(r.sharp, true);
  assert.equal(r.text, '↑ +5 ℃');
});
test('missing and partial records do not compare', () => {
  assert.equal(stats.changeResult(record(null), record(10)).text, '-');
  assert.equal(
    stats.changeResult(record(15, { not_complete_daily_total: true }), record(10)).text,
    '-',
  );
});
test('forecast and observations are separate series', () => {
  assert.equal(
    stats.changeResult(record(15, {}, { data_type: 'FCST' }), record(10)).note,
    '系列不一致',
  );
});
test('latest row per exact key', () => {
  const a = record(10),
    b = record(12);
  b.payload.fetched_at = '2026-12-08T04:00:00Z';
  assert.equal(stats.latestByKey([b, a]).get(stats.comparisonKey(a)), b);
});

function jmaRecord(extra = {}, changes = {}) {
  const r = record(12, {
    day_complete: true,
    jma_quality: 8,
    station_number: '47772',
    ...extra,
  });
  r.source_id = 'jma_osaka_temp_live';
  r.location_id = 'jma-osaka-47772';
  r.payload.source_url = 'https://www.data.jma.go.jp/stats/data/mdrr/example.csv';
  return { ...r, ...changes };
}
test('JMA incomplete or non-normal daily extrema stay out of daily comparisons', () => {
  const complete = jmaRecord();
  assert.equal(stats.partialRecord(complete), false);
  for (const extra of [{ day_complete: false }, { jma_quality: 4 }, { jma_quality: 5 }]) {
    const r = jmaRecord(extra);
    assert.equal(stats.partialRecord(r), true);
    assert.equal(stats.changeResult(r, complete).text, '-');
  }
});
test('weather provenance distinguishes model and station series', () => {
  assert.equal(stats.validWeatherProvenance(jmaRecord()), true);
  assert.equal(stats.validWeatherProvenance(jmaRecord({ jma_quality: 4 })), true);
  assert.equal(stats.validWeatherProvenance(jmaRecord({ station_number: '99999' })), false);
  assert.equal(stats.validWeatherProvenance(jmaRecord({ jma_quality: 0 })), false);
  assert.equal(stats.validWeatherProvenance(jmaRecord({}, { location_id: 'other' })), false);
  const forecast = record(15, {}, { source_id: 'om_forecast', data_type: 'FCST' });
  assert.equal(stats.validWeatherProvenance(forecast), true);
  assert.equal(stats.validWeatherProvenance({ ...forecast, data_type: 'OBS' }), false);
  assert.equal(
    stats.validWeatherProvenance({ ...forecast, source_id: 'era5_climate510', data_type: 'OBS' }),
    false,
  );
});

test('weather cards show observations first and forecasts last regardless of input order', () => {
  const obs = jmaRecord();
  const forecast = record(14.4, {}, { source_id: 'om_forecast', data_type: 'FCST' });
  const analysis = record(15, {}, { source_id: 'om_archive', data_type: 'ANALYSIS' });
  const rows = [forecast, analysis, obs];
  assert.deepEqual(stats.observationFirst(rows), [obs, analysis, forecast]);
  assert.deepEqual(stats.latestSeries(rows), [obs, analysis, forecast]);
  assert.equal(rows[0], forecast);
});

test('coverage separates selected-day and past values', () => {
  const metrics = [];
  const selected = new Set();
  const recent = new Set();
  for (let i = 1; i <= 41; i++) {
    const id = 'SW.' + i;
    const supported = i !== 20;
    metrics.push({ id, supported });
    if (supported && i <= 29) selected.add(id);
    if (i > 29) recent.add(id);
  }
  const result = stats.savedCoverage(metrics, selected, recent, recent);
  assert.deepEqual(result, { selected: 28, available: 40, unchecked: 0, total: 41 });
  const empty = new Set();
  const incomplete = stats.savedCoverage(metrics, selected, empty, empty);
  assert.deepEqual(incomplete, { selected: 28, available: 28, unchecked: 12, total: 41 });
});

test('latest past numeric reference uses target date, not fetch date or future data', () => {
  const past = record(-0.403, {}, { local_date: '2026-11-30', data_type: 'ANALYSIS' });
  const older = record(-3.153, {}, { local_date: '2026-11-08' });
  const future = record(99, {}, { local_date: '2026-12-09' });
  const missing = record(null, {}, { local_date: '2026-12-07' });
  const partial = record(22, { day_complete: false }, { local_date: '2026-12-07' });
  const rows = [older, future, missing, partial, past];
  assert.deepEqual(stats.latestPastNumeric(rows, 'WX.01', '2026-12-08'), [past]);
  assert.deepEqual(stats.latestPastNumeric(rows, 'WX.01', '2026-11-30'), [older]);
  assert.deepEqual(stats.latestPastNumeric(rows, 'WX.01', '2026-11-08'), []);
});

test('reference date labels consistently mark other days and period statistics', () => {
  const selected = '2026-12-08';
  assert.equal(stats.referenceDateLabel(selected, selected), selected);
  const past = stats.referenceDateLabel('2026-11-30', selected);
  const future = stats.referenceDateLabel('2026-12-09', selected);
  assert.equal(past, '2026-11-30（選択日とは別）');
  assert.equal(future, '2026-12-09（選択日とは別）');
  const monthly = stats.referenceDateLabel(selected, selected, '2026年11月');
  assert.equal(monthly, '2026年11月（選択日とは別）');
  const yearly = stats.referenceDateLabel('2024-12-31', selected, '2024年');
  assert.equal(yearly, '2024年（選択日とは別）');
});

test('upper-air observations at 09 and 21 JST remain separate across dates', () => {
  const morning = record(10, { nominal_time: '2026-12-08T00:00:00Z' }, { metric_id: 'UP.02' });
  const evening = record(15, { nominal_time: '2026-12-08T12:00:00Z' }, { metric_id: 'UP.02' });
  const previous = record(12, { nominal_time: '2026-12-07T00:00:00Z' }, { metric_id: 'UP.02' });
  assert.equal(stats.latestByKey([morning, evening]).size, 2);
  assert.equal(stats.latestSeries([morning, evening]).length, 2);
  assert.equal(stats.comparisonKey(morning), stats.comparisonKey(previous));
  assert.notEqual(stats.comparisonKey(morning), stats.comparisonKey(evening));
});

test('latest saved reference accepts seasonal text without using it in numeric comparisons', () => {
  const seasonal = record(null, {}, { local_date: '2026-04-02' });
  seasonal.payload.value_text = '開花';
  const invalid = record(99, {}, { local_date: '2026-12-07' });
  invalid.payload.quality_flag = 'INVALID';
  const empty = record(null, {}, { local_date: '2026-12-06' });
  empty.payload.value_text = ' ';
  const future = record(99, {}, { local_date: '2026-12-09' });
  const rows = [invalid, future, empty, seasonal];
  assert.deepEqual(stats.latestPastReference(rows, 'WX.01', '2026-12-08'), [seasonal]);
  assert.deepEqual(stats.latestPastNumeric(rows, 'WX.01', '2026-12-08'), []);
});

test('latest saved reference does not substitute incomplete observations or missing status', () => {
  const complete = record(0, {}, { local_date: '2026-12-01' });
  const partial = record(22, { day_complete: false }, { local_date: '2026-12-07' });
  const missing = record(null, {}, { local_date: '2026-12-06' });
  missing.payload.value_text = '欠測';
  missing.payload.status = 'NOT_APPLICABLE';
  assert.deepEqual(stats.latestPastReference([partial, missing, complete], 'WX.01', '2026-12-08'), [
    complete,
  ]);
});

test('climate group counts four saved past references without claiming selected-day values', () => {
  const metrics = [1, 2, 3, 4].map((i) => ({ id: `CLM.0${i}`, supported: true }));
  const rows = metrics.map((m, i) =>
    record(i - 2, {}, { metric_id: m.id, local_date: '2026-12-05' }),
  );
  const refs = new Set(
    metrics
      .filter((m) => stats.latestPastReference(rows, m.id, '2026-12-09').length)
      .map((m) => m.id),
  );
  assert.deepEqual(stats.savedCoverage(metrics, new Set(), refs, refs), {
    selected: 0,
    available: 4,
    unchecked: 0,
    total: 4,
  });
});
