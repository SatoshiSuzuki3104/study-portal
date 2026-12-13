const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/study/study.template.js'),
  'utf8',
);
const start = source.indexOf('function sp40ActivitySeries(');
const end = source.indexOf('function workProgress()', start);
assert.ok(start >= 0 && end > start);
const calc = vm.runInThisContext(source.slice(start, end) + '\nsp40ActivitySeries');

const days = ['2026-12-01', '2026-12-02', '2026-12-03'];
const events = [
  { id: 'a', kind: 'view', date: '2026-11-30' },
  { id: 'a', kind: 'view', date: '2026-12-01' },
  { id: 'a', kind: 'view', date: '2026-12-01' },
  { id: 'b', kind: 'register', date: '2026-12-03' },
  { id: 'b', kind: 'view', date: '2026-12-04' },
  { id: 'b', kind: 'unknown', date: '2026-12-02' },
];

test('activity daily totals preserve duplicate events and empty days', () => {
  assert.deepEqual(calc(events, days, false, ['view', 'register']).get('view'), [2, 0, 0]);
  assert.deepEqual(calc(events, days, false, ['register']).get('register'), [0, 0, 1]);
});

test('activity cumulative totals include only preceding and displayed days', () => {
  assert.deepEqual(calc(events, days, true, ['view']).get('view'), [3, 3, 3]);
  assert.deepEqual(calc(events, days, true, ['register']).get('register'), [0, 0, 1]);
});

test('activity empty histories and date ranges remain empty or zero', () => {
  assert.deepEqual(calc([], days, true, ['view']).get('view'), [0, 0, 0]);
  assert.deepEqual(calc(events, [], true, ['view']).get('view'), []);
});

test('activity requested kinds remain independent', () => {
  const result = calc(events, days, false, ['view', 'register', 'reviewDone']);
  assert.equal(result.size, 3);
  assert.deepEqual(result.get('reviewDone'), [0, 0, 0]);
  assert.equal(result.has('unknown'), false);
});

test('activity history is read once and refreshed on every calculation', () => {
  let reads = 0;
  const history = Array.from({ length: 10000 }, () => ({
    kind: 'view',
    get date() {
      reads++;
      return days[0];
    },
  }));
  assert.deepEqual(calc(history, days, true, ['view']).get('view'), [10000, 10000, 10000]);
  assert.equal(reads, 10000);
  history.pop();
  assert.deepEqual(calc(history, days, false, ['view']).get('view'), [9999, 0, 0]);
});

test('activity series matches reference count algorithm for multiple kinds', () => {
  for (const cumulative of [false, true]) {
    const kinds = ['register', 'view', 'explain', 'createDone', 'reviewDone'];
    const actual = calc(events, days, cumulative, kinds);
    for (const kind of kinds) {
      const selected = events.filter((event) => event.kind === kind);
      let total = cumulative ? selected.filter((event) => event.date < days[0]).length : 0;
      const expected = days.map((day) => {
        const count = selected.filter((event) => event.date === day).length;
        return cumulative ? (total += count) : count;
      });
      assert.deepEqual(actual.get(kind), expected);
    }
  }
});
