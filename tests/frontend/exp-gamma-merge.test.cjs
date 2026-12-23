const test = require('node:test');
const assert = require('node:assert/strict');

test('EX04 checkpoint merge resolves only complete validated snapshots', async () => {
  const lab = await import('../../frontend/expansion/system/engineering-lab.mjs');
  const mod = await import('../../frontend/expansion/system/checkpoint-merge.mjs');
  const id = 'w:ojt-trouble-03';
  const context = {
    authorized: true,
    scope: 'owner',
    rows: [[id, { name: '非常用発電機の始動失敗' }]],
  };
  const first = lab.startAttempt(id, context.scope, context.rows);
  const partial = lab.answerStage(first, context.scope, 'safe');
  const divergent = lab.answerStage(first, context.scope, 'unsafe');
  const base = { revision: 1, record: first };
  const local = { revision: 2, record: partial };
  const remote = { revision: 2, record: divergent };
  const merge = (b, l, r) => mod.mergeCheckpoint(b, l, r, context, id);
  assert.deepEqual(merge(base, base, local), { status: 'resolved', value: local });
  assert.deepEqual(merge(base, local, base), { status: 'resolved', value: local });
  assert.deepEqual(merge(base, local, local), { status: 'resolved', value: local });
  assert.equal(merge(base, local, remote).status, 'conflict');
  assert.equal(merge(base, null, base).status, 'conflict');
  assert.equal(merge(base, null, null).status, 'conflict');
  assert.equal(merge(local, base, local).status, 'conflict');
  assert.equal(merge(null, undefined, null).status, 'conflict');
  assert.deepEqual(merge(null, null, null), { status: 'resolved', value: null });
  assert.deepEqual(merge(null, null, local), { status: 'resolved', value: local });
  const wrong = { ...local, record: { ...partial, scope: 'other' } };
  assert.equal(merge(base, base, wrong).status, 'conflict');
  const denied = { ...context, authorized: false };
  assert.equal(mod.mergeCheckpoint(base, local, base, denied, id).status, 'denied');
  let full = lab.answerStage(partial, context.scope, 'safe');
  full = lab.answerStage(full, context.scope, 'safe');
  const finished = lab.finishAttempt(full, context.scope, true);
  const complete = { revision: 4, record: finished };
  const rollback = { revision: 5, record: full };
  assert.equal(merge(complete, complete, rollback).status, 'conflict');
  const resolved = merge(base, base, local);
  resolved.value.record.answers.push('unsafe');
  assert.deepEqual(local.record.answers, ['safe']);
});
