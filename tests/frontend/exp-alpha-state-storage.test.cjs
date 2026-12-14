const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/';

test('EXP-alpha state storage preserves unrelated fields and refuses stale full-state CAS', async () => {
  const { createNoteStateStorage } = await import(path + 'note-state-storage.mjs');
  const { createNoteRepository } = await import(path + 'note-repository.mjs');
  let state = { answers: { q: 'existing' }, practiceStudy: { items: {} } };
  let scope = 'owner';
  let conflict = false;
  const storage = createNoteStateStorage({
    field: 'fixtureNotes',
    activeScope: () => scope,
    readState: async () => state,
    compareAndSwapState: async (key, expected, next) => {
      if (conflict) state = { ...state, answers: { q: 'concurrent' } };
      if (key !== scope || JSON.stringify(expected) !== JSON.stringify(state)) return false;
      state = structuredClone(next);
      return true;
    },
  });
  const repository = createNoteRepository({
    scope,
    activeScope: () => scope,
    ...storage,
  });
  const input = { id: 'n', scope, theme: '気温' };
  const meta = { expectedRevision: 0, operationId: 'op1', now: '2026-12-09T00:00:00Z' };
  const saved = await repository.save(input, meta);
  assert.equal(saved.revision, 1);
  assert.deepEqual(state.answers, { q: 'existing' });
  assert.deepEqual(state.practiceStudy, { items: {} });
  conflict = true;
  await assert.rejects(
    repository.save(
      { ...input, theme: '変更' },
      { ...meta, expectedRevision: 1, operationId: 'op2' },
    ),
    /storage conflict/,
  );
  assert.equal((await repository.list())[0].theme, '気温');
  assert.deepEqual(state.answers, { q: 'concurrent' });
  scope = 'other';
  await assert.rejects(repository.list(), /account changed/);
});
