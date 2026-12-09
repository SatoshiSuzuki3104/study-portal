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
