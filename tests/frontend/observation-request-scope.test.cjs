const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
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

test('cancel aborts both tasks, rejects new work, and releases timers', async () => {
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
  const rejected = scope.run(() => assert.fail('closed scope ran task'));
  await assert.rejects(rejected, { name: 'AbortError' });
});

test('old scope cancellation does not affect new or independent owners', async () => {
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

test('per-request timeout and success or failure cleanup', async () => {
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
  const failed = scope.run(async () => {
    throw Error('body fixture failure');
  });
  await assert.rejects(failed, /body fixture failure/);
  assert.equal(timers.size, 1);
  scope.cancel();
  await results;
  assert.equal(scope.activeCount, 0);
  assert.equal(timers.size, 0);
});

test('cancel interrupts simulated body read', async () => {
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

for (const phase of ['headers', 'body']) {
  test('native loopback fetch abort during ' + phase, { timeout: 10000 }, async () => {
    const server = http.createServer((request, response) => {
      if (phase === 'body') {
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.write('[');
      }
    });
    const scope = createRequestScope({ timeoutMs: 6000 });
    try {
      const listening = once(server, 'listening');
      server.listen(0, '127.0.0.1');
      await listening;
      const url = 'http://127.0.0.1:' + server.address().port;
      const arrived = once(server, 'request', { signal: AbortSignal.timeout(5000) });
      const bodyStarted = Promise.withResolvers();
      const work = scope.run(async (signal) => {
        const response = await fetch(url, { signal });
        bodyStarted.resolve();
        return response.json();
      });
      const result = Promise.allSettled([work]);
      const [, response] = await arrived;
      const closed = once(response, 'close', { signal: AbortSignal.timeout(5000) });
      // Attach a rejection handler while awaiting the other assertions.
      const closedResult = Promise.allSettled([closed]);
      if (phase === 'body') {
        const unexpected = work.then(() => assert.fail('unfinished body unexpectedly resolved'));
        await Promise.race([bodyStarted.promise, unexpected]);
      }
      assert.equal(scope.activeCount, 1);
      scope.cancel();
      const [outcome] = await result;
      assert.equal(outcome.status, 'rejected');
      assert.equal(outcome.reason.name, 'AbortError');
      assert.equal((await closedResult)[0].status, 'fulfilled');
      assert.equal(response.writableFinished, false);
      assert.equal(scope.activeCount, 0);
    } finally {
      scope.cancel();
      if (server.listening) {
        const closed = new Promise((resolve) => server.close(resolve));
        server.closeAllConnections();
        await closed;
      }
    }
  });
}
