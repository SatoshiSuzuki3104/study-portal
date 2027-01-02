const test = require('node:test');
const assert = require('node:assert/strict');
test('counter estimates, leap days and zero weeks', async () => {
  const { estimate, monday, byAge } = await import('../../frontend/home/counter.mjs');
  assert.deepEqual(estimate('2027-01-02', '2047-01-02', 3), { days: 7305, count: 60 });
  assert.equal(estimate('2027-01-02', '2047-01-02', 6).count, 120);
  assert.equal(estimate('2027-01-03', '2047-01-02', 3).count, 59);
  assert.equal(estimate('2027-02-28', '2028-02-29', 1).count, 1);
  assert.deepEqual(estimate('2027-02-01', '2027-01-01', 3), { days: 0, count: 0 });
  assert.equal(estimate('2027-02-01', '2028-02-01', 0).count, 0);
  assert.equal(estimate('2027-01-02', '2027-01-16', 3, '週').count, 6);
  assert.equal(estimate('2027-01-02', '2028-01-02', 3, '月').count, 36);
  assert.equal(monday('2027-01-03'), '2026-12-28');
  assert.deepEqual(
    byAge([
      { age: 31, times: 3 },
      { age: 30, times: 2 },
      { age: 30, times: 0 },
    ]),
    [
      { age: 30, weeks: 2, mean: 1, change: null },
      { age: 31, weeks: 1, mean: 3, change: 2 },
    ],
  );
});
test('validate weekly records before loading or overwriting counters', async () => {
  const { validCounters } = await import('../../frontend/home/counter.mjs');
  const item = {
    title: '散歩',
    other: '読書',
    end: '2030-01-01',
    unit: '週',
    minutes: 1,
    duration: 1440,
    rate: 0,
    goal: 5000,
  };
  const first = { week: '2026-12-28', age: 0, times: 0 };
  const second = { week: '2027-01-04', age: 130, times: 5000 };
  const { jstDate } = await import('../../frontend/home/pedometer.mjs');
  const valid = (logs, day = '2027-01-04') => validCounters([{ ...item, logs }], day);
  const midnight = Date.parse('2027-01-03T15:00:00Z');
  assert.ok(valid([first], '2027-01-02'));
  assert.equal(valid([second], '2027-01-02'), false);
  assert.equal(valid([first, second], jstDate(midnight - 1)), false);
  assert.ok(valid([first, second], jstDate(midnight)));
  const { packCounters, unpackCounters } = await import('../../frontend/home/counter.mjs');
  const entry = {
    ...item,
    id: 'counter:00000000-0000-4000-8000-000000000001',
    logs: [{ ...first, week: '2020-01-06' }],
  };
  const packed = packCounters([entry]);
  assert.deepEqual(unpackCounters(packed), [entry]);
  assert.throws(() => packCounters([entry, entry]));
  packed[entry.id].weeks['2020-01-06'].week = '2020-01-13';
  assert.throws(() => unpackCounters(packed));
  assert.ok(valid([first, second]));
  assert.ok(valid([]));
  for (const bad of [
    { week: first.week },
    { week: '2027-01-11' },
    { week: '2027-01-03' },
    { week: '2027-02-29' },
    { age: -1 },
    { age: 131 },
    { age: 1.5 },
    { times: -1 },
    { times: 5001 },
    { times: '1' },
  ]) {
    const logs = [first, { ...second, ...bad }];
    const original = structuredClone(logs);
    assert.equal(valid(logs), false);
    assert.deepEqual(logs, original);
  }
  assert.equal(valid([null]), false);
});

test('weekly time preserves measured values, recorded duration, zero weeks and gaps', async () => {
  const { timeByAge, validCounters } = await import('../../frontend/home/counter.mjs');
  const item = {
    title: '散歩',
    end: '2035-01-01',
    rate: 2,
    goal: 3,
    unit: '週',
    other: '読書',
    minutes: 40,
    duration: 20,
    logs: [
      { age: 30, week: '2020-01-06', times: 2, totalMinutes: 90 },
      { age: 30, week: '2020-01-13', times: 0 },
      { age: 32, week: '2022-01-03', times: 3, sessionMinutes: 60 },
      { age: 33, week: '2023-01-02', times: 2 },
    ],
  };
  assert.ok(validCounters([item]));
  assert.deepEqual(timeByAge(item), [
    { age: 30, weeks: 2, minutes: 45, estimated: false, legacy: false },
    { age: 32, weeks: 1, minutes: 180, estimated: true, legacy: false },
    { age: 33, weeks: 1, minutes: 80, estimated: true, legacy: true },
  ]);
  assert.deepEqual(
    timeByAge({ ...item, minutes: 10 }).map((v) => v.minutes),
    [45, 180, 20],
  );
  for (const bad of [
    { totalMinutes: -1 },
    { totalMinutes: 10081 },
    { times: 0, totalMinutes: 2 },
    { sessionMinutes: 0 },
  ]) {
    assert.equal(validCounters([{ ...item, logs: [{ ...item.logs[0], ...bad }] }]), false);
  }
});

test('daily time distinguishes incomplete weeks, estimates, zero and missing data', async () => {
  const { dailyTime } = await import('../../frontend/home/counter.mjs');
  const item = {
    title: '散歩',
    end: '2028-01-01',
    minutes: 30,
    logs: [
      { week: '2026-12-14', times: 2, sessionMinutes: 10 },
      { week: '2026-12-21', times: 0, totalMinutes: 0 },
    ],
  };
  const result = dailyTime([item], '2027-01-03');
  assert.deepEqual(result.values, [
    { minutes: 20, estimated: true },
    { minutes: 0, estimated: false },
    null,
  ]);
  assert.equal(dailyTime([item], '2028-01-01').item, undefined);
  assert.equal(dailyTime([], '2027-01-03').item, undefined);
  const week = Array.from({ length: 7 }, (_, i) => dailyTime([], '2027-01-03', i).id);
  assert.equal(new Set(week).size, 7);
  assert.equal(dailyTime([], '2027-01-04').id, week[1]);
  assert.notEqual(dailyTime([], '2027-01-10').prompt, result.prompt);
});
