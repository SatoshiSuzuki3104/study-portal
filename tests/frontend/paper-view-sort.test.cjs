const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../../paper.js'), 'utf8');
const start = source.indexOf('function paperFiltered()');
const end = source.indexOf('const paperModes =', start);
assert.ok(start >= 0 && end > start);

function run(rows, events, sort = 'views', field = 'all') {
  let scans = 0;
  const context = {
    $: (id) => ({
      value: { paperSort: sort, paperField: field }[id] || '',
    }),
    paperRows: () => rows,
    paperNorm: (value) => value,
    paperData: () => {
      scans++;
      return { events };
    },
  };
  const result = vm.runInNewContext(source.slice(start, end) + '\npaperFiltered()', context);
  return { ids: Array.from(result, (row) => row[0]), scans };
}

const rows = [
  ['a', { year: 2025, fields: ['x'] }],
  ['b', { year: 2024, fields: ['y'] }],
  ['c', { year: 2026, fields: ['x'] }],
  ['d', { year: 2023, fields: ['x'] }],
];
const events = {
  a1: { id: 'a', kind: 'view' },
  a2: { id: 'a', kind: 'view' },
  c1: { id: 'c', kind: 'review' },
  d1: { id: 'd', kind: 'view' },
  orphan: { id: 'deleted', kind: 'view' },
};

test('paper view order preserves zero counts, ties and ascending order', () => {
  assert.deepEqual(run(rows, events), { ids: ['b', 'c', 'd', 'a'], scans: 1 });
});

test('paper field filtering precedes view sorting', () => {
  assert.deepEqual(run(rows, events, 'views', 'x'), { ids: ['c', 'd', 'a'], scans: 1 });
});

test('paper view sorting uses fresh history for every call', () => {
  assert.deepEqual(run(rows, {}).ids, ['a', 'b', 'c', 'd']);
  assert.deepEqual(run(rows, events).ids, ['b', 'c', 'd', 'a']);
});

test('paper non-view ordering does not read history', () => {
  assert.deepEqual(run(rows, events, 'year'), { ids: ['c', 'a', 'b', 'd'], scans: 0 });
});

test('paper empty and single-row results do not read history', () => {
  assert.deepEqual(run([], events), { ids: [], scans: 0 });
  assert.deepEqual(run(rows.slice(0, 1), events), { ids: ['a'], scans: 0 });
});

test('paper large synthetic history is scanned once with stable order', () => {
  const manyRows = Array.from({ length: 1000 }, (_, i) => ['p' + i, {}]);
  const manyEvents = Object.fromEntries(
    Array.from({ length: 10000 }, (_, i) => [
      'e' + i,
      { id: 'p' + (i % 1000), kind: i % 3 ? 'view' : 'review' },
    ]),
  );
  // Each ID occurs at i + 1000*k for k=0..9. Since 1000 % 3 === 1,
  // i % 3 === 0 has four reviews (six views); all others have seven views.
  // This arithmetic oracle is independent of the implementation's event counting.
  const expected = [
    ...manyRows.filter((_, i) => i % 3 === 0),
    ...manyRows.filter((_, i) => i % 3 !== 0),
  ].map((row) => row[0]);
  assert.deepEqual(run(manyRows, manyEvents), { ids: expected, scans: 1 });
});
