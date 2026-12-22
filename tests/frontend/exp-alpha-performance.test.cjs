const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/';

test('EX01 normalized title ranking remains correct after replacement and paging', async () => {
  const { createKnowledgeIndex } = await import(path + 'knowledge-index.mjs');
  const scope = 'fixture';
  const index = createKnowledgeIndex(scope);
  const row = { kind: 'paper', scope, tags: ['abc'], title: 'ＡＢＣ' };
  index.upsert({ ...row, id: 'b' });
  index.upsert({ ...row, id: 'a' });
  index.upsert({ ...row, id: 'c', title: '気温' });
  assert.deepEqual(
    index.search('ABC', { limit: 2 }).items.map((item) => item.id),
    ['a', 'b'],
  );
  index.upsert({ ...row, id: 'a', title: '電力' });
  assert.equal(index.search('ABC').items[0].id, 'b');
  assert.equal(index.search('ABC', { offset: 1, limit: 1 }).total, 3);
});

test('EX08 date reuse and identity reuse preserve deduplication and ordering', async () => {
  const { selectRecall } = await import(path + 'recall.mjs');
  const scope = 'fixture';
  const row = { kind: 'paper', scope, title: '電力', available: true, due: '2026-12-09' };
  const rows = [
    { ...row, id: 'b' },
    { ...row, id: 'a' },
    { ...row, id: 'b', lastCorrect: false },
    { ...row, id: 'invalid', due: '2026-02-30' },
    { ...row, id: 'invalid2', due: '2026-02-30' },
  ];
  const result = selectRecall(rows, { scope, today: '2026-12-09' });
  assert.deepEqual(
    result.items.map((item) => item.id),
    ['b', 'a'],
  );
  assert.equal(result.items[0].reason, 'last-incorrect');
  const all = selectRecall(rows, { scope, today: '2026-12-09', mode: 'all' });
  assert.equal(all.total, 4);
});
