const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(
  path.join(__dirname, '../../frontend/world/observation-dashboard.js'),
  'utf8',
);
const start = source.indexOf('  function duplicateSeriesIds(');
const end = source.indexOf('  function labelSeries(', start);
assert.ok(start >= 0 && end > start);
const duplicateIds = vm.runInThisContext(source.slice(start, end) + '\nduplicateSeriesIds');

function flags(rows) {
  const duplicates = duplicateIds(rows);
  return rows.map((row) => duplicates.has(row.id));
}

function reference(rows) {
  return rows.map((row) => rows.filter((other) => other.id === row.id).length > 1);
}

test('unique series keep their short labels', () => {
  assert.deepEqual(flags([{ id: 'a' }, { id: 'b' }]), [false, false]);
});

test('multiple source series with one metric retain distinguishing labels', () => {
  const rows = [
    { id: 'a', source: 'one' },
    { id: 'b', source: 'two' },
    { id: 'a', source: 'three' },
  ];
  assert.deepEqual(flags(rows), [true, false, true]);
});

test('empty and single series are never duplicates', () => {
  assert.deepEqual(flags([]), []);
  assert.deepEqual(flags([{ id: 'a' }]), [false]);
});

test('strict equality of unusual IDs is preserved', () => {
  const rows = [NaN, NaN, 1, '1', null, null, undefined, 0, -0].map((id) => ({ id }));
  assert.deepEqual(flags(rows), reference(rows));
});

test('selection changes are reflected without a stale index', () => {
  const rows = [{ id: 'a' }, { id: 'a' }];
  assert.deepEqual(flags(rows), [true, true]);
  rows.pop();
  assert.deepEqual(flags(rows), [false]);
});

test('large synthetic series use linear ID reads and preserve output', () => {
  let reads = 0;
  const rows = Array.from({ length: 700 }, (_, i) => ({
    get id() {
      reads++;
      return 'id' + (i % 350);
    },
  }));
  const expected = reference(rows);
  reads = 0;
  assert.deepEqual(flags(rows), expected);
  assert.equal(reads, 1400);
});
