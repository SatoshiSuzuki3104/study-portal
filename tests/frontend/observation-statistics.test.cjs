const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-statistics.js'),
  'utf8',
);
const create = vm.runInThisContext(src + '\ncreateObservationStatistics');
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
  assert.equal(stats.validDate('2026-02-30'), false);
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

test('coverage counts past observations separately and never invents selected-day values', () => {
  const metrics = Array.from({ length: 41 }, (_, i) => ({
    id: 'SW.' + (i + 1),
    supported: i !== 19,
  }));
  const selected = new Set(metrics.slice(0, 29).filter((m) => m.supported).map((m) => m.id));
  const recent = new Set(metrics.slice(29).map((m) => m.id));
  assert.deepEqual(stats.savedCoverage(metrics, selected, recent, recent), {
    selected: 28,
    available: 40,
    unchecked: 0,
    total: 41,
  });
  assert.deepEqual(stats.savedCoverage(metrics, selected, new Set(), new Set()), {
    selected: 28,
    available: 28,
    unchecked: 12,
    total: 41,
  });
});
