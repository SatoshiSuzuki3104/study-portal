const { test } = require('node:test');
const assert = require('node:assert/strict');
const root = '../../frontend/expansion/knowledge/';
const scope = 'synthetic-user';
// All records are synthetic; no production or personal data.
test('EX01 cross-kind, account separation, incremental update and evidence', async () => {
  const { createKnowledgeIndex } = await import(root + 'knowledge-index.mjs');
  const index = createKnowledgeIndex(scope);
  const paper = { kind: 'paper', id: 'same', title: '電力需要', scope, tags: ['気温'] };
  assert.equal(index.upsert(paper), true);
  assert.equal(index.upsert({ ...paper, id: 'private', scope: 'other' }), false);
  index.upsert({ kind: 'observation', id: 'same', title: '気温', scope: 'public', tags: ['気温'] });
  assert.equal(index.search('気温').total, 2);
  assert.equal(index.search('気温', { limit: 1 }).items.length, 1);
  assert.deepEqual(index.related('paper', 'same')[0].evidence, ['気温']);
  assert.equal(index.related('paper', 'same')[0].inferred, true);
  index.upsert({ ...paper, tags: [] });
  assert.equal(index.search('気温').total, 1);
  assert.equal(index.remove('paper', 'same'), true);
  index.clear();
  assert.equal(index.size(), 0);
});
test('EX03 note revision, idempotency, scope and explicit AI provenance fields', async () => {
  const { applyNoteSave, prepareNote } = await import(root + 'research-note.mjs');
  const note = {
    id: 'n',
    scope,
    theme: '試験',
    personalThought: '本人',
    aiThought: 'AI',
    references: [{ kind: 'graph', id: 'g', scope, missingRate: 0, analysisVersion: 'v1' }],
  };
  const meta = { scope, expectedRevision: 0, operationId: 'op', now: '2026-12-09T00:00:00Z' };
  const saved = applyNoteSave(null, note, meta);
  assert.equal(saved.revision, 1);
  assert.equal(saved.references[0].missingRate, 0);
  assert.equal(saved.references[0].analysisVersion, 'v1');
  assert.equal(saved.personalThought, '本人');
  assert.equal(saved.aiThought, 'AI');
  assert.equal(applyNoteSave(saved, note, meta), saved);
  assert.throws(() => applyNoteSave(saved, { ...note, theme: '変更' }, meta));
  assert.throws(() => applyNoteSave(saved, note, { ...meta, operationId: 'next' }));
  assert.throws(() => prepareNote({ ...note, scope: 'other' }, scope));
});
test('EX08 dedup, incorrect priority, missing date and no automatic completion', async () => {
  const { selectRecall } = await import(root + 'recall.mjs');
  const options = { today: '2026-12-09', scope };
  const row = {
    kind: 'qualification',
    id: 'q',
    title: '試験問題',
    scope,
    available: true,
    due: options.today,
    completed: false,
  };
  const selection = selectRecall(
    [
      row,
      { ...row, lastCorrect: false },
      { ...row, id: 'private', scope: 'other' },
      { ...row, id: 'missing', available: false },
    ],
    options,
  );
  assert.equal(selection.total, 1);
  assert.equal(selection.items[0].incorrect, true);
  assert.equal(selection.items[0].completed, false);
  assert.equal(selectRecall([{ ...row, due: null }], options).total, 0);
  assert.throws(() => selectRecall([], { ...options, today: '2026-02-30' }));
});
