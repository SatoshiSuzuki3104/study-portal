const { test } = require('node:test');
const assert = require('node:assert/strict');
const scope = 'synthetic-account';

async function fixture() {
  const { createLearningBridge } =
    await import('../../frontend/expansion/knowledge/learning-bridge.mjs');
  let owner = scope;
  let failed = false;
  let rows = [
    ['p', { title: '気温と電力', explanations: { e: {} }, level: 3 }],
    ['missing', { title: '解説未登録', explanations: {} }],
  ];
  const visits = [];
  const bridge = createLearningBridge({
    scope,
    activeScope: () => owner,
    today: () => '2026-12-09',
    study: {
      reviewRows: () => [{ k: 'q', due: '2026-12-09', last: { correct: false } }],
      learn: () => ({ topics: ['電力'], completed: false }),
      label: () => '電力の問題',
      navigate: (id) => visits.push(['qualification', id]),
    },
    paper: {
      rows: () => {
        if (failed) throw new Error('source unavailable');
        return rows;
      },
      keywords: () => ['電力'],
      due: () => true,
      navigate: (id) => visits.push(['paper', id]),
    },
  });
  return {
    bridge,
    visits,
    removePaper: () => (rows = []),
    setFailed: (value) => (failed = value),
    switchAccount: () => (owner = 'other'),
  };
}

test('EX01/08 project existing study and paper shapes without writing history', async () => {
  const { bridge, visits } = await fixture();
  assert.equal(bridge.refresh().indexed, 3);
  assert.equal(bridge.search('電力').total, 3);
  assert.equal(bridge.search('電力', { kind: 'paper' }).total, 2);
  assert.equal(bridge.related('qualification', 'q').length, 2);
  const selected = bridge.recall();
  assert.equal(selected.total, 2);
  assert.equal(selected.items[0].id, 'q');
  assert.equal(selected.items[0].completed, false);
  assert.equal(selected.items[1].completed, true);
  assert.equal(bridge.navigate('paper', 'p'), true);
  assert.equal(bridge.navigate('paper', 'unknown'), false);
  assert.deepEqual(visits, [['paper', 'p']]);
});

test('EX01/08 refresh removes deleted data and account switch clears the index', async () => {
  const { bridge, removePaper, switchAccount } = await fixture();
  bridge.refresh();
  removePaper();
  bridge.refresh();
  assert.equal(bridge.search('電力').total, 1);
  assert.equal(bridge.recall().total, 1);
  assert.equal(bridge.navigate('paper', 'p'), false);
  switchAccount();
  assert.throws(() => bridge.search('電力'), /account changed/);
  assert.throws(() => bridge.recall(), /account changed/);
  assert.throws(() => bridge.refresh(), /account changed/);
});

test('EX01/08 refresh failure clears stale results and recovers only on successful refresh', async () => {
  const { bridge, setFailed } = await fixture();
  bridge.refresh();
  assert.equal(bridge.search('電力').total, 3);
  setFailed(true);
  assert.throws(() => bridge.refresh(), /source unavailable/);
  assert.equal(bridge.search('電力').total, 0);
  assert.equal(bridge.recall().total, 0);
  assert.deepEqual(bridge.related('qualification', 'q'), []);
  assert.equal(bridge.navigate('paper', 'p'), false);
  setFailed(false);
  assert.equal(bridge.refresh().indexed, 3);
});

test('EX08 review adapter cannot override source identity or display metadata', async () => {
  const { createLearningBridge } =
    await import('../../frontend/expansion/knowledge/learning-bridge.mjs');
  const bridge = createLearningBridge({
    scope,
    activeScope: () => scope,
    today: () => '2026-12-09',
    study: { reviewRows: () => [] },
    paper: { rows: () => [] },
    sources: [
      {
        kind: 'book',
        rows: () => [
          {
            id: 'book-id',
            title: '文献',
            review: {
              available: true,
              due: '2026-12-09',
              id: 'incorrect-id',
              title: 'incorrect-title',
              kind: 'qualification',
            },
          },
        ],
        navigate: () => true,
      },
    ],
  });
  bridge.refresh();
  const item = bridge.recall().items[0];
  assert.equal(item.id, 'book-id');
  assert.equal(item.kind, 'book');
  assert.equal(item.title, '文献');
});
