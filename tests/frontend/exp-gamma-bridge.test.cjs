const test = require('node:test');
const assert = require('node:assert/strict');

test('EX04 bridge uses explicit read and durable acknowledgement', async () => {
  const lab = await import('../../frontend/expansion/system/engineering-lab.mjs');
  const mod = await import('../../frontend/expansion/system/checkpoint-bridge.mjs');
  const context = {
    authorized: true,
    scope: 'owner',
    rows: [['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }]],
  };
  const id = 'w:ojt-trouble-03';
  let value = { status: 'empty' };
  let reads = 0;
  let writes = 0;
  let loseAck = false;
  const repo = {
    async read() {
      reads++;
      return value;
    },
    async commit(proposal) {
      writes++;
      if ((value.revision || 0) !== proposal.expectedRevision) return { status: 'conflict' };
      value = { status: 'stored', revision: proposal.revision, record: proposal.record };
      return loseAck ? { status: 'unknown' } : value;
    },
  };
  const bridge = mod.createCheckpointBridge(() => context, repo);
  const initial = lab.startAttempt(id, context.scope, context.rows);
  assert.equal(reads, 0);
  assert.equal((await bridge.save(initial, 0, false)).status, 'denied');
  assert.equal(reads, 0);
  assert.equal((await bridge.load(id, true)).revision, 0);
  const first = await bridge.save(initial, 0, true);
  assert.equal(first.status, 'stored');
  assert.equal(first.revision, 1);
  assert.equal((await bridge.save(initial, 1, true)).status, 'unchanged');
  assert.equal(writes, 1);
  const partial = lab.answerStage(initial, context.scope, 'safe');
  assert.equal((await bridge.save(partial, 0, true)).status, 'conflict');
  assert.equal(writes, 1);
  loseAck = true;
  assert.equal((await bridge.save(partial, 1, true)).status, 'unverified');
  assert.equal((await bridge.load(id, true)).revision, 2);
});

test('EX04 bridge discards stale reads and prevents concurrent saves', async () => {
  const lab = await import('../../frontend/expansion/system/engineering-lab.mjs');
  const mod = await import('../../frontend/expansion/system/checkpoint-bridge.mjs');
  const context = {
    authorized: true,
    scope: 'owner',
    rows: [['w:ojt-trouble-03', { name: '非常用発電機の始動失敗' }]],
  };
  let resolve;
  let writes = 0;
  const repo = {
    read() {
      return new Promise((done) => {
        resolve = done;
      });
    },
    async commit() {
      writes++;
    },
  };
  const bridge = mod.createCheckpointBridge(() => context, repo);
  const initial = lab.startAttempt('w:ojt-trouble-03', context.scope, context.rows);
  const pending = bridge.save(initial, 0, true);
  assert.equal((await bridge.save(initial, 0, true)).status, 'busy');
  bridge.invalidate();
  resolve({ status: 'empty' });
  assert.equal((await pending).status, 'unavailable');
  assert.equal(writes, 0);
});
