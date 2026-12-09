const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-dashboard.js'),
  'utf8',
);
const shift = (date, days) =>
  new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
const dashboard = vm.runInNewContext(
  source + '\ncreateObservationDashboard({catalog: [], groups: {}, shift})',
  { shift },
);

test('axis date labels adapt to the span without losing endpoint dates', () => {
  for (const start of ['2023-12-30', '2024-02-28', '2024-12-31', '2025-01-01']) {
    for (const days of [0, 1, 2, 7, 30, 90, 179, 180, 365, 730, 1095, 1460, 1464, 3650]) {
      const end = shift(start, days);
      const ticks = dashboard.chartDateLabels(start, end);
      assert.equal(ticks[0].date, start);
      assert.equal(ticks.at(-1).date, end);
      assert.ok(ticks.length <= 5);
      assert.equal(new Set(ticks.map((tick) => tick.date)).size, ticks.length);
      for (const tick of ticks) {
        assert.ok(tick.label.length <= 5);
        assert.match(tick.label, days < 180 ? /^\d\d\/\d\d$/ : /^(?:\d\d月|\d{4})$/);
      }
    }
  }
});

test('year changes are labelled for daily and monthly axes, and multi-year labels are unique', () => {
  const daily = dashboard.chartDateLabels('2024-12-30', '2025-01-03');
  assert.equal(daily[0].secondary, '2024');
  assert.ok(daily.some((tick) => tick.secondary === '2025'));
  const monthly = dashboard.chartDateLabels('2024-07-01', '2025-07-01');
  assert.ok(monthly.some((tick) => tick.secondary === '2025'));
  const annual = dashboard.chartDateLabels('2016-12-31', '2025-12-31');
  assert.equal(new Set(annual.map((tick) => tick.label)).size, annual.length);
  assert.ok(annual.every((tick) => /^\d{4}$/.test(tick.label) && !tick.secondary));
});
