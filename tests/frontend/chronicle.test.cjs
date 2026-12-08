const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const elements = new Map();
const context = vm.createContext({
  $: (id) => {
    if (!elements.has(id)) {
      elements.set(id, { replaceChildren() {}, addEventListener() {} });
    }
    return elements.get(id);
  },
  Option: function Option() {},
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../diary418.js'), 'utf8'), context);
const { diary418Shift, diary418PreviousYear, diary418DashboardStats } = context;

test('calendar arithmetic crosses months and years without local timezone drift', () => {
  assert.equal(diary418Shift('2024-03-01', -1), '2024-02-29');
  assert.equal(diary418Shift('2026-01-01', -1), '2025-12-31');
  assert.equal(diary418PreviousYear('2024-02-29'), '2023-02-28');
  assert.equal(diary418PreviousYear('2026-12-08'), '2025-12-08');
});

test('unrecorded today preserves the streak ending yesterday', () => {
  const map = new Map([
    ['2026-12-07', { date: '2026-12-07' }],
    ['2026-12-06', { date: '2026-12-06' }],
    ['2026-12-04', { date: '2026-12-04' }],
  ]);
  assert.equal(diary418DashboardStats(map, '2026-12-08').streak, 2);
  assert.equal(diary418DashboardStats(map, '2026-12-09').streak, 0);
});

test('mean uses only valid self scores including a genuine zero', () => {
  const map = new Map([
    ['2026-12-08', { date: '2026-12-08', self: { mood: 0 }, questions: ['a'] }],
    ['2026-12-07', { date: '2026-12-07', self: { mood: 8 }, questions: ['b', 'c'] }],
    ['2026-12-06', { date: '2026-12-06', scores: { mood: { value: 10 } } }],
    ['2026-12-05', { date: '2026-12-05', self: { mood: 11 } }],
    ['2026-11-08', { date: '2026-11-08', self: { mood: 10 }, questions: ['old'] }],
  ]);
  const result = diary418DashboardStats(map, '2026-12-08');
  assert.equal(result.avg, '4.0');
  assert.equal(result.scoreDays, 2);
  assert.equal(result.count, 3);
  assert.equal(result.recent.length, 4);
});

test('empty records do not produce a fabricated mean', () => {
  const result = diary418DashboardStats(new Map(), '2026-12-08');
  assert.equal(result.avg, '未記録');
  assert.equal(result.scoreDays, 0);
  assert.equal(result.count, 0);
  assert.equal(result.streak, 0);
});
