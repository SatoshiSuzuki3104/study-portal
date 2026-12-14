const { test } = require('node:test');
const assert = require('node:assert/strict');
const root = '../../frontend/expansion/knowledge/';
const scope = 'synthetic-account';
const note = { id: 'n', scope, theme: '電力需要' };
const metadata = { expectedRevision: 0, operationId: 'op', now: '2026-12-09T00:00:00Z' };

async function fixture(initial = null) {
  const { createNoteRepository } = await import(root + 'note-repository.mjs');
  let stored = initial;
  let active = scope;
  let failure = false;
  let writes = 0;
  const repository = createNoteRepository({
    scope,
    activeScope: () => active,
    read: async () => structuredClone(stored),
    compareAndSwap: async (owner, revision, next) => {
      assert.equal(owner, scope);
      if (failure) throw new Error('synthetic quota error');
      if ((stored?.version ?? 0) !== revision) return false;
      stored = structuredClone(next);
      writes++;
      return true;
    },
  });
  return {
    repository,
    fail: () => (failure = true),
    switchAccount: () => (active = 'other'),
    writes: () => writes,
  };
}

test('EX03 repository save, reopen, search, and idempotent retry', async () => {
  const source = await fixture();
  const saved = await source.repository.save(note, metadata);
  await source.repository.save(note, metadata);
  assert.equal(source.writes(), 1);
  const reopened = await fixture(await source.repository.exportBackup());
  assert.deepEqual(await reopened.repository.list('電力'), [saved]);
  assert.deepEqual(await reopened.repository.list('無関係'), []);
});

test('EX03 restore adds missing notes and refuses conflicts without writing', async () => {
  const source = await fixture();
  await source.repository.save(note, metadata);
  const backup = await source.repository.exportBackup();
  const destination = await fixture();
  assert.deepEqual(await destination.repository.restore(backup), { added: 1 });
  assert.deepEqual(await destination.repository.restore(backup), { added: 0 });
  await destination.repository.save(
    { ...note, theme: '更新済み' },
    { ...metadata, operationId: 'next', expectedRevision: 1 },
  );
  await assert.rejects(destination.repository.restore(backup), /restore conflict/);
  assert.equal(destination.writes(), 2);
  assert.equal((await destination.repository.list())[0].theme, '更新済み');
});

test('EX03 storage failure and account switch never report successful save', async () => {
  const source = await fixture();
  source.fail();
  await assert.rejects(source.repository.save(note, metadata), /quota/);
  assert.deepEqual(await source.repository.list(), []);
  source.switchAccount();
  await assert.rejects(source.repository.save(note, metadata), /account changed/);
  await assert.rejects(source.repository.exportBackup(), /account changed/);
});

test('EX03 restore refuses foreign or malformed backups before persistence', async () => {
  const source = await fixture();
  await source.repository.save(note, metadata);
  const backup = await source.repository.exportBackup();
  const destination = await fixture();
  await assert.rejects(destination.repository.restore({ ...backup, scope: 'other' }));
  await assert.rejects(destination.repository.restore({ ...backup, notes: [note] }));
  assert.equal(destination.writes(), 0);
});
