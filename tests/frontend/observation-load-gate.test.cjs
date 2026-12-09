const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/world/observation-repository.js', 'utf8');
const createGate = vm.runInNewContext(code + '\ncreateObservationLoadGate');

test('share pending loads and reuse success until the deadline', async () => {
  let now = 0,
    calls = 0,
    release;
  const gate = createGate(() => now);
  const task = () => {
    calls++;
    return new Promise((resolve) => {
      release = resolve;
    });
  };
  const first = gate.run('project/day', task);
  assert.equal(gate.run('project/day', task), first);
  assert.equal(gate.run('project/day', task, true), first);
  await Promise.resolve();
  assert.equal(calls, 1);
  release(true);
  await first;
  now = 299999;
  assert.equal(gate.run('project/day', task), first);
  now = 300000;
  const next = gate.run('project/day', task);
  assert.notEqual(next, first);
  await Promise.resolve();
  release(true);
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
  await assert.rejects(gate.run('c', () => Promise.reject(Error('offline'))), /offline/);
  await gate.run('c', task);
  assert.equal(calls, 4);
});

test('switching date or project isolates the generation', async () => {
  const gate = createGate(() => 0);
  let release;
  const old = gate.run('p/day1', () => {
    return new Promise((resolve) => {
      release = resolve;
    });
  });
  await Promise.resolve();
  const current = gate.run('p/day2', () => true);
  await current;
  release(true);
  await old;
  assert.equal(gate.run('p/day2', () => false), current);
  const other = gate.run('q/day2', () => true);
  assert.notEqual(other, current);
  await other;
});

test('ten automatic visits within five minutes run one load', async () => {
  let now = 0,
    calls = 0;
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
