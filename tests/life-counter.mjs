import assert from 'node:assert/strict';
import { estimate, monday, byAge } from '../frontend/home/counter.mjs';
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
