const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('frontend/world/observation-repository.js', 'utf8');
const createGate = vm.runInNewContext(code + '\ncreateObservationLoadGate');

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test('share pending loads and reuse success until the deadline', async () => {
  let now = 0;
  let calls = 0;
  let pending = deferred();
  const gate = createGate(() => now);
  const task = () => {
    calls++;
    return pending.promise;
  };
  const first = gate.run('project/day', task);
  assert.equal(gate.run('project/day', task), first);
  assert.equal(gate.run('project/day', task, true), first);
  await Promise.resolve();
  assert.equal(calls, 1);
  pending.resolve(true);
  await first;
  now = 299999;
  assert.equal(gate.run('project/day', task), first);
  now = 300000;
  pending = deferred();
  const next = gate.run('project/day', task);
  assert.notEqual(next, first);
  await Promise.resolve();
  pending.resolve(true);
  await next;
  assert.equal(calls, 2);
});

test('manual refresh and failed loads are retryable', async () => {
  const gate = createGate(() => 0);
  let calls = 0;
  const task = () => {
    calls++;
    return true;
  };
  await gate.run('a', task);
  await gate.run('a', task, true);
  assert.equal(calls, 2);
  await gate.run('b', () => false);
  await gate.run('b', task);
  assert.equal(calls, 3);
  const failed = gate.run('c', () => {
    throw Error('offline');
  });
  await assert.rejects(failed, /offline/);
  await gate.run('c', task);
  assert.equal(calls, 4);
});

test('switching date or project isolates the generation', async () => {
  const gate = createGate(() => 0);
  const pending = deferred();
  const old = gate.run('p/day1', () => pending.promise);
  await Promise.resolve();
  const current = gate.run('p/day2', () => true);
  await current;
  pending.resolve(true);
  await old;
  assert.equal(
    gate.run('p/day2', () => false),
    current,
  );
  const other = gate.run('q/day2', () => true);
  assert.notEqual(other, current);
  await other;
});

test('ten automatic visits within five minutes run one load', async () => {
  let now = 0;
  let calls = 0;
  const gate = createGate(() => now);
  const task = () => {
    calls++;
    return true;
  };
  for (let i = 0; i < 10; i++) {
    now = i * 30000;
    await gate.run('p/day', task);
  }
  assert.equal(calls, 1);
  await gate.run('p/day', task, true);
  assert.equal(calls, 2);
});

const createHistoricalCache = vm.runInNewContext(code + '\ncreateHistoricalOverviewCache');

test('historical date round trip reuses original fetch timestamp and exact preferences', async () => {
  let calls = 0;
  let now = 0;
  const cache = createHistoricalCache(() => now);
  const c = { root: 'p', key: 'k' };
  const task = async () => ({ rows: [++calls], fetchedAt: now });
  const first = await cache.read('a', c, new Map(), task, true);
  now = 1000;
  await cache.read('b', c, new Map(), task, true);
  const back = await cache.read('a', c, new Map(), task, true);
  assert.equal(calls, 2);
  assert.equal(back.rows[0], first.rows[0]);
  assert.equal(back.fetchedAt, 0);
  assert.equal(back.reused, true);
  const preferred = new Map([['WX', 'station']]);
  await cache.read('a', c, preferred, task, true);
  assert.equal(calls, 3);
  now = 120000;
  await cache.read('a', c, new Map(), task, true);
  assert.equal(calls, 4);
});

test('manual clear, current day, connection change, and errors bypass reuse', async () => {
  let calls = 0;
  const cache = createHistoricalCache(() => 0);
  const c = { root: 'p', key: 'k' };
  const task = async () => ({ rows: [++calls] });
  const read = (connection = c, historical = true) =>
    cache.read('a', connection, new Map(), task, historical);
  await read();
  await read();
  cache.clear();
  await read();
  await read(c, false);
  await read({ ...c, key: 'other' });
  await read();
  assert.equal(calls, 5);
  const fail = async () => {
    throw Error('offline');
  };
  await assert.rejects(cache.read('b', c, new Map(), fail, true), /offline/);
  await cache.read('b', c, new Map(), task, true);
  assert.equal(calls, 6);
});

test('clearing while a request is pending prevents old result from repopulating cache', async () => {
  const cache = createHistoricalCache(() => 0);
  const c = { root: 'p', key: 'k' };
  const pending = deferred();
  const old = cache.read('a', c, new Map(), () => pending.promise, true);
  cache.clear();
  const fresh = await cache.read('a', c, new Map(), async () => ({ rows: [2] }), true);
  pending.resolve({ rows: [1] });
  await old;
  const again = await cache.read('a', c, new Map(), async () => ({ rows: [3] }), true);
  assert.equal(fresh.rows[0], 2);
  assert.equal(again.rows[0], 2);
});

test('historical cache limits entries and retained rows', async () => {
  const cache = createHistoricalCache(() => 0);
  const c = { root: 'p', key: 'k' };
  let calls = 0;
  const task = async () => {
    calls++;
    return { rows: Array(2000).fill(1) };
  };
  for (let i = 0; i < 5; i++) {
    await cache.read(String(i), c, new Map(), task, true);
  }
  await cache.read('0', c, new Map(), task, true);
  assert.equal(calls, 6);
  cache.clear();
  const small = async () => ({ rows: [++calls] });
  for (let i = 0; i < 9; i++) {
    await cache.read(String(i), c, new Map(), small, true);
  }
  await cache.read('0', c, new Map(), small, true);
  assert.equal(calls, 16);
});
