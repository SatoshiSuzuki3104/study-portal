const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
function section(src, start, end) {
  const a = src.indexOf(start);
  const b = src.indexOf(end, a);
  assert.ok(a >= 0 && b > a);
  return src.slice(a, b);
}
const segments = (src) =>
  section(src, '  const metricKindLabels', '  function metricKinds') +
  section(src, '  // Data provenance', '  function updateAstronomySelection');
const source = segments(read('frontend/world/world.template.js'));
const el = (tag, label, cls) => ({ tag, label, cls, style: {} });
const h = vm.runInNewContext(
  source + '\n({ metricDataKind, observationQuality, observationValueHeading })',
  {
    partialRecord: (r) => r.payload.extra?.day_complete === false,
    el,
    currentDate: '2026-12-09',
    displayValue: (r) => String(r.payload.value_numeric),
    seriesValue: (_, value) => el('strong', value),
    astronomyLocationName: () => '地点',
  },
);
function row(type = 'DERIVED', payload = {}, extra = {}) {
  return {
    data_type: type,
    metric_id: 'RIV.02',
    source_id: 'mlit_hirakata_gauge_probe',
    local_date: '2026-12-09',
    payload: { value_numeric: 0.03, extra, ...payload },
  };
}
test('generated bundle retains the same provenance implementation', () => {
  assert.equal(segments(read('world500.js')), source);
});
test('data types do not imply independent evidence verification', () => {
  assert.equal(h.metricDataKind(row()), 'OBS_DERIVED');
  assert.equal(h.metricDataKind(row('DERIVED', {}, { parent_data_type: 'FCST' })), 'FCST_DERIVED');
  assert.equal(
    h.metricDataKind(row('DERIVED', {}, { parent_data_type: 'ANALYSIS' })),
    'ANALYSIS_DERIVED',
  );
  assert.equal(h.observationQuality(row())[1], '計算根拠未確認');
  assert.equal(
    h.observationQuality(row('DERIVED', {}, { current_m: -3.6, previous_m: -3.63 }))[1],
    '元観測との独立照合未確認',
  );
});
test('invalid evidence suppresses the primary card value but a real zero survives', () => {
  for (const status of ['INVALID', 'EVIDENCE_MISSING', 'FETCH_ERROR']) {
    assert.equal(h.observationValueHeading(row('DERIVED', { status })).at(-1).label, '—');
  }
  assert.equal(
    h.observationQuality(row('DERIVED', {}, { current_m: -3.61, previous_m: -3.63 }))[2],
    true,
  );
  assert.equal(h.observationValueHeading(row('OBS', { value_numeric: 0 })).at(-1).label, '0');
  assert.equal(h.observationQuality(row('OBS', { value_numeric: null }))[2], true);
});
test('partial and historical data have explicit textual warnings', () => {
  assert.equal(
    h.observationQuality(row('DERIVED', {}, { day_complete: false }))[1],
    '暫定・集計途中',
  );
  assert.ok(
    h
      .observationValueHeading({ ...row('OBS'), local_date: '2026-12-08' })
      .some((badge) => badge.label === '参考値・対象日確認'),
  );
});

test('astronomy keeps its location when the selected day has no moonset', () => {
  const moonset = {
    ...row('CALC', { status: 'NOT_APPLICABLE', value_numeric: null, value_text: '当日該当なし' }),
    metric_id: 'AST.22',
  };
  const heading = h.observationValueHeading(moonset);
  assert.equal(heading.find((node) => node.cls === 'world-astro-location-name').label, '地点');
  assert.equal(heading.find((node) => node.cls === 'world-astro-value').label, '該当なし');
});
