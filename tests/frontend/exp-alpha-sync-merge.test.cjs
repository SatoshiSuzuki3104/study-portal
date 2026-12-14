const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/';

async function fixture() {
  const { decideNoteSnapshotMerge } = await import(path + 'note-sync-merge.mjs');
  const { applyNoteSave } = await import(path + 'research-note.mjs');
  const scope = 'synthetic';
  const note = { id: 'n', scope, theme: '気温' };
  const saved = applyNoteSave(null, note, {
    scope,
    expectedRevision: 0,
    operationId: 'base',
    now: '2026-12-09T00:00:00Z',
  });
  const base = { format: 'nexus-research-note-v1', scope, version: 1, notes: [saved] };
  function edit(theme, operationId) {
    const next = applyNoteSave(
      saved,
      { ...note, theme },
      { scope, expectedRevision: 1, operationId, now: '2026-12-09T00:01:00Z' },
    );
    return { ...base, version: 2, notes: [next] };
  }
  return { decideNoteSnapshotMerge, scope, base, edit };
}

test('EX03 whole-snapshot merge preserves revision and content as one unit', async () => {
  const { decideNoteSnapshotMerge, scope, base, edit } = await fixture();
  const local = edit('端末編集', 'local');
  const remote = edit('クラウド編集', 'remote');
  const decide = (b, l, r) => decideNoteSnapshotMerge({ scope, base: b, local: l, remote: r });
  assert.deepEqual(decide(base, local, base), { status: 'local', snapshot: local });
  assert.deepEqual(decide(base, base, remote), { status: 'remote', snapshot: remote });
  assert.deepEqual(decide(base, local, local), { status: 'unchanged', snapshot: local });
  assert.deepEqual(decide(base, local, remote), {
    status: 'conflict',
    reason: 'concurrent-change',
  });
  assert.deepEqual(decide(undefined, local, undefined), { status: 'local', snapshot: local });
  assert.deepEqual(decide(undefined, local, remote), {
    status: 'conflict',
    reason: 'concurrent-change',
  });
});

test('EX03 merge refuses missing legacy fields and malformed or foreign snapshots', async () => {
  const { decideNoteSnapshotMerge, scope, base, edit } = await fixture();
  const local = edit('端末編集', 'local');
  const decide = (r) => decideNoteSnapshotMerge({ scope, base, local, remote: r });
  assert.deepEqual(decide(undefined), { status: 'conflict', reason: 'missing-field' });
  assert.throws(() => decide({ ...base, scope: 'other' }), /invalid snapshot/);
  const duplicate = { ...base, notes: [base.notes[0], base.notes[0]] };
  assert.throws(() => decide(duplicate), /invalid saved/);
  assert.equal(base.notes[0].theme, '気温');
  assert.equal(local.notes[0].theme, '端末編集');
});

test('EX03 cloud merge rejects version rollback, note loss and inconsistent revisions', async () => {
  const { decideNoteSnapshotMerge, scope, base, edit } = await fixture();
  const changed = edit('端末編集', 'local');
  const expected = { status: 'conflict', reason: 'invalid-progression' };
  const decide = (remote) => decideNoteSnapshotMerge({ scope, base, local: base, remote });
  assert.deepEqual(decide({ ...changed, version: 1 }), expected);
  assert.deepEqual(decide({ ...changed, notes: [] }), expected);
  const oldRevision = { ...changed.notes[0], revision: 1 };
  assert.deepEqual(decide({ ...changed, notes: [oldRevision] }), expected);
  const reusedOperation = { ...changed.notes[0], operationId: 'base' };
  assert.deepEqual(decide({ ...changed, notes: [reusedOperation] }), expected);
  assert.deepEqual(decide(changed), { status: 'remote', snapshot: changed });
});
