const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-dashboard.js'),
  'utf8',
);
const dashboard = vm.runInNewContext(
  source + '\ncreateObservationDashboard({catalog: [], groups: {}})',
);

test('grouped bars stay within the plot and never overlap on adjacent dates', () => {
  for (const width of [120, 320, 643, 1200]) {
    for (const days of [1, 2, 7, 30, 90, 180, 365, 730, 3650]) {
      for (const count of [1, 2, 3, 6, 12]) {
        const bar = dashboard.chartBarWidth(width, days, count);
        const group = bar * count;
        const spacing = (width - group) / days;
        assert.ok(Number.isFinite(bar) && bar > 0 && bar <= 18);
        assert.ok(group <= width && group < spacing, `${width}/${days}/${count}`);
      }
    }
  }
});

test('dense bar guidance preserves the original geometry and applies only below the threshold', () => {
  assert.equal(dashboard.chartBarNeedsDetail(2), false);
  assert.equal(dashboard.chartBarNeedsDetail(1.99), true);
  assert.equal(dashboard.chartBarNeedsDetail(dashboard.chartBarWidth(643, 30, 2)), false);
  assert.equal(dashboard.chartBarNeedsDetail(dashboard.chartBarWidth(643, 3650, 12)), true);
  for (const width of [503, 643]) {
    for (const days of [7, 30, 90, 180, 365, 730, 3650]) {
      for (const count of [1, 2, 3, 4, 5, 6, 7, 12]) {
        const bar = dashboard.chartBarWidth(width, days, count);
        assert.equal(dashboard.chartBarNeedsDetail(bar), bar < 2);
        assert.ok(bar * count < (width - bar * count) / days);
      }
    }
  }
});
