const test = require('node:test');
const assert = require('node:assert/strict');
const { createRequestScope } = require('../fixtures/observation-request-scope.cjs');

function fixture() {
  const timers = new Map();
  let next = 0;
  const options = {
    setTimer(callback, delay) {
      assert.equal(delay, 12000);
      timers.set(++next, callback);
      return next;
    },
    clearTimer(id) {
      timers.delete(id);
    },
  };
  return { timers, options };
}

function waitForAbort(signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
}

test('scope cancellation aborts both started tasks, rejects new work, and releases timers', async () => {
  const { timers, options } = fixture();
  const scope = createRequestScope(options);
  const first = scope.run(waitForAbort);
  const second = scope.run(waitForAbort);
  const results = Promise.allSettled([first, second]);
  assert.equal(scope.activeCount, 2);
  assert.equal(timers.size, 2);
  scope.cancel();
  scope.cancel();
  for (const result of await results) {
    assert.equal(result.status, 'rejected');
    assert.equal(result.reason.name, 'AbortError');
  }
  assert.equal(scope.activeCount, 0);
  assert.equal(timers.size, 0);
  await assert.rejects(scope.run(() => assert.fail('closed scope ran task')), {
    name: 'AbortError',
  });
});

test('old scope cancellation leaves a new generation and another request owner intact', async () => {
  const { timers, options } = fixture();
  const old = createRequestScope(options);
  const fresh = createRequestScope(options);
  const other = createRequestScope(options);
  const oldWork = old.run(waitForAbort);
  const freshWork = fresh.run(waitForAbort);
  const otherWork = other.run(waitForAbort);
  const results = Promise.allSettled([oldWork, freshWork, otherWork]);
  old.cancel();
  await assert.rejects(oldWork, { name: 'AbortError' });
  assert.equal(old.activeCount, 0);
  assert.equal(fresh.activeCount, 1);
  assert.equal(other.activeCount, 1);
  assert.equal(timers.size, 2);
  fresh.cancel();
  other.cancel();
  assert.equal((await results).length, 3);
  assert.equal(timers.size, 0);
});

test('timeout is per request and cleanup covers successful and rejected body processing', async () => {
  const { timers, options } = fixture();
  const scope = createRequestScope(options);
  const expired = scope.run(waitForAbort);
  const stillRunning = scope.run(waitForAbort);
  const results = Promise.allSettled([expired, stillRunning]);
  timers.values().next().value();
  await assert.rejects(expired, { name: 'AbortError' });
  assert.equal(scope.activeCount, 1);
  assert.equal(timers.size, 1);
  assert.equal(await scope.run(async () => 42), 42);
  await assert.rejects(
    scope.run(async () => {
      throw Error('body fixture failure');
    }),
    /body fixture failure/,
  );
  assert.equal(timers.size, 1);
  scope.cancel();
  await results;
  assert.equal(scope.activeCount, 0);
  assert.equal(timers.size, 0);
});

test('cancellation during simulated response-body read uses the same request signal', async () => {
  const { timers, options } = fixture();
  const scope = createRequestScope(options);
  let bodyStarted = false;
  const work = scope.run(async (signal) => {
    const response = await Promise.resolve({ json: () => waitForAbort(signal) });
    bodyStarted = true;
    return response.json();
  });
  await Promise.resolve();
  assert.equal(bodyStarted, true);
  scope.cancel();
  await assert.rejects(work, { name: 'AbortError' });
  assert.equal(scope.activeCount, 0);
  assert.equal(timers.size, 0);
});
