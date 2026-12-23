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

test('numeric tick margins accommodate large and small scientific values', () => {
  for (const [lo, hi, step] of [
    [-10, 10, 5],
    [0, 100, 20],
    [-100, 0, 20],
    [-3, 7, 2.5],
    [2, 8, 2],
    [-8, -2, 2],
    [-0.3, 0.3, 0.1],
    [1e-12, 5e-12, 1e-12],
    [-1e-12, 1e-12, 5e-13],
    [-999999999, 999999999, 500000000],
    [-1234567890123, 1234567890123, 600000000000],
    [0, 24, 6],
  ]) {
    for (const clock of [false, true]) {
      const ticks = dashboard.chartAxisTicks({ lo, hi, step }, clock);
      const left = dashboard.chartAxisLeft(ticks);
      assert.ok(left >= 72 && left < 715);
      assert.ok(ticks.every((tick) => Number.isFinite(tick.value)));
      assert.ok(ticks.every((tick) => tick.label.length * 11 + 14 <= left));
      assert.ok(ticks.filter((tick) => tick.zero).length <= 1);
      assert.ok(ticks.every((tick) => !tick.zero || (!clock && lo <= 0 && hi >= 0)));
    }
  }
});

test('zero emphasis is not applied to clock labels or positive-only tiny values', () => {
  const axis = { lo: -0.3, hi: 0.3, step: 0.1 };
  const zero = dashboard.chartAxisTicks(axis).find((tick) => tick.zero);
  assert.equal(zero.value, 0);
  assert.equal(zero.label, '0');
  assert.ok(dashboard.chartAxisTicks(axis, true).every((tick) => !tick.zero));
  assert.ok(dashboard.chartAxisTicks({ lo: 1e-12, hi: 5e-12 }).every((tick) => !tick.zero));
});

test('fixed quarter ticks retain the plotted values for WX.07, WX.38 and SEA.18', () => {
  for (const hi of [25, 15, 5]) {
    for (const tick of dashboard.chartAxisTicks({ lo: 0, hi })) {
      assert.equal(Number(tick.label), tick.value);
    }
  }
});
