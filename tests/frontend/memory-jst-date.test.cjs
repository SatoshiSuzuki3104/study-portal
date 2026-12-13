const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../../memory.js'), 'utf8');
const end = source.indexOf('/* Shared microphone controller:');
assert.ok(end > 0);
const helper = source.slice(0, end);

function makeFormatter(clock = Date) {
  let constructions = 0;
  const context = {
    Date: clock,
    Intl: {
      DateTimeFormat: function (...args) {
        constructions++;
        return new Intl.DateTimeFormat(...args);
      },
    },
  };
  const format = vm.runInNewContext(helper + '\nnexusMemoryJstDate', context);
  return { format, count: () => constructions };
}

test('JST calendar boundary and leap day match expected dates', () => {
  const { format } = makeFormatter();
  for (const [input, expected] of [
    ['2026-12-31T14:59:59Z', '2026-12-31'],
    ['2026-12-31T15:00:00Z', '2027-01-01'],
    ['2024-02-28T15:00:00Z', '2024-02-29'],
    ['2024-02-29T15:00:00Z', '2024-03-01'],
  ]) {
    assert.equal(format(new Date(input)), expected);
  }
});

test('date formatter is lazy and reused', () => {
  const { format, count } = makeFormatter();
  assert.equal(count(), 0);
  for (let i = 0; i < 1000; i++) format(new Date(Date.UTC(2026, 0, 1 + i)));
  assert.equal(count(), 1);
});

test('current date is refreshed on every call across midnight JST', () => {
  let current = '2026-12-09T14:59:59Z';
  class Clock extends Date {
    constructor() {
      super(current);
    }
  }
  const { format, count } = makeFormatter(Clock);
  assert.equal(format(), '2026-12-09');
  current = '2026-12-09T15:00:00Z';
  assert.equal(format(), '2026-12-10');
  assert.equal(count(), 1);
});

test('invalid dates retain the original RangeError contract', () => {
  const { format } = makeFormatter();
  assert.throws(() => format(new Date(NaN)), { name: 'RangeError' });
});

test('both memory modules use the common date helper', () => {
  assert.ok(source.includes('const day = nexusMemoryJstDate;'));
  assert.ok(source.includes('const today = nexusMemoryJstDate;'));
  assert.equal(source.match(/new Intl\.DateTimeFormat\('sv-SE'/g).length, 1);
});
