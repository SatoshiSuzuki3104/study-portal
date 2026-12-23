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
