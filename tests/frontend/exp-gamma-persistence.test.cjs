const test = require('node:test');
const assert = require('node:assert/strict');

test('EX09 projects device stats without exposing faults or account data', async () => {
  const { readDeviceStats } = await import('../../frontend/expansion/system/device-stats.mjs');
  let calls = 0;
  const stats = {
    ready: true,
    fault: '',
    bytes: 120,
    localBytes: 90,
    pending: 0,
    active: 2,
    legacy: 1,
    remaining: 0,
  };
  const context = {
    authorized: true,
    deviceStatsAllowed: true,
    portalDB: {
      stats() {
        calls++;
        return stats;
      },
    },
  };
  assert.equal(readDeviceStats({ ...context, deviceStatsAllowed: false }).status, 'unavailable');
  assert.equal(calls, 0);
  assert.equal(readDeviceStats(context).managedBytes, 120);
  assert.equal(readDeviceStats(context).pending, 0);
  assert.equal(readDeviceStats(context).recoveryCount, 2);
  stats.fault = 'private error';
  assert.deepEqual(readDeviceStats(context), { status: 'error' });
  stats.fault = '';
  stats.bytes = -1;
  assert.equal(readDeviceStats(context).status, 'invalid');
  stats.ready = false;
  assert.equal(readDeviceStats(context).status, 'unavailable');
});

test('EX04 save proposal preserves revisions and rejects divergent records', async () => {
  const lab = await import('../../frontend/expansion/system/engineering-lab.mjs');
  const save = await import('../../frontend/expansion/system/checkpoint-save.mjs');
  const { prepareCheckpointSave } = save;
  const context = {
    authorized: true,
    scope: 'owner',
    rows: [['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }]],
  };
  const initial = lab.startAttempt('w:ojt-trouble-03', context.scope, context.rows);
  const partial = lab.answerStage(initial, context.scope, 'safe');
  const different = lab.answerStage(initial, context.scope, 'unsafe');
  const prepare = (record, current, revision) =>
    prepareCheckpointSave(record, context, current, revision, true);
  const first = prepare(initial, null, 0);
  assert.equal(first.status, 'proposed');
  const second = prepare(partial, first, 1);
  assert.equal(second.revision, 2);
  assert.equal(prepare(partial, second, 2).status, 'unchanged');
  assert.equal(prepare(different, second, 2).status, 'conflict');
  assert.equal(prepare(initial, second, 2).status, 'conflict');
  assert.equal(prepare(partial, first, 0).status, 'conflict');
  assert.equal(prepare(partial, null, 1).status, 'conflict');
  assert.equal(prepareCheckpointSave(partial, context, null, 0, false).status, 'denied');
  let full = lab.answerStage(partial, context.scope, 'alternative');
  full = lab.answerStage(full, context.scope, 'safe');
  const third = prepare(full, second, 2);
  const finished = lab.finishAttempt(full, context.scope, true);
  const fourth = prepare(finished, third, 3);
  assert.equal(fourth.revision, 4);
  assert.equal(fourth.record.completed, true);
  assert.equal(prepare(full, fourth, 4).status, 'conflict');
  assert.equal(prepare(finished, fourth, 4).status, 'unchanged');
  assert.equal(first.record.answers.length, 0);
  const foreign = { ...context, scope: 'other' };
  assert.equal(prepareCheckpointSave(partial, foreign, null, 0, true).status, 'invalid');
});
