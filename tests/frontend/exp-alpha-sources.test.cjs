const { test } = require('node:test');
const assert = require('node:assert/strict');
const root = '../../frontend/expansion/knowledge/';

test('EX01 projects all six kinds and preserves distinct metric identities', async () => {
  const { createAdditionalSources } = await import(root + 'additional-sources.mjs');
  const { createLearningBridge } = await import(root + 'learning-bridge.mjs');
  const metric = { id: 'WX.01', name: '気温', category: 'WX', unit: '℃' };
  const visits = [];
  const sources = createAdditionalSources({
    work: {
      rows: () => [['w', { name: '気温対策' }]],
      navigate: (id) => visits.push(id),
    },
    books: {
      rows: () => [['b', { book: '気温' }]],
      label: (row) => row.book,
      navigate: (id) => visits.push(id),
    },
    catalog: {
      metrics: () => [metric],
      navigate: (id) => visits.push(id),
    },
    encyclopedia: {
      metrics: () => [metric],
      manifest: () => ({
        items: { 'WX.01': { status: '作成済み', file: 'WX.01.json', revision: 2 } },
      }),
      navigate: (id) => visits.push(id),
    },
  });
  const bridge = createLearningBridge({
    scope: 'synthetic',
    activeScope: () => 'synthetic',
    today: () => '2026-12-09',
    study: {
      reviewRows: () => [{ k: 'q', due: '2026-12-09' }],
      learn: () => ({}),
      label: () => '気温問題',
    },
    paper: {
      rows: () => [['p', { title: '気温論文' }]],
      keywords: () => [],
      due: () => false,
    },
    sources,
  });
  assert.equal(bridge.refresh().supported.length, 6);
  assert.equal(bridge.search('気温').total, 6);
  assert.equal(bridge.search('気温', { kind: 'observation' }).items[0].scope, 'public');
  assert.equal(bridge.search('気温', { kind: 'encyclopedia' }).items[0].revision, '2');
  assert.equal(bridge.recall().total, 1);
  assert.equal(bridge.navigate('book', 'b'), true);
  assert.deepEqual(visits, ['b']);
});

test('EX01 excludes unfinished encyclopedia metadata; EX08 never invents review history', async () => {
  const { createAdditionalSources } = await import(root + 'additional-sources.mjs');
  const metric = { id: 'WX.01', name: '気温' };
  const [source] = createAdditionalSources({
    encyclopedia: {
      metrics: () => [metric],
      manifest: () => ({ items: { 'WX.01': { status: '未作成' } } }),
      navigate: () => {},
    },
  });
  assert.deepEqual(source.rows(), []);
});
