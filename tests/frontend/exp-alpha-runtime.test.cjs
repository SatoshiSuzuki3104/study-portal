const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/alpha-runtime.mjs';

function fixture() {
  let scope = 'owner';
  let reads = 0;
  const host = {
    context: () => (scope ? { scope } : null),
    today: () => '2026-12-09',
    study: {
      reviewRows: () => {
        reads++;
        return [{ k: 'q', due: '2026-12-09' }];
      },
      learn: () => ({ topics: ['気温'] }),
      label: () => '気温の問題',
      navigate: () => {},
    },
    paper: {
      rows: () => [],
      keywords: () => [],
      due: () => false,
      navigate: () => {},
    },
  };
  return {
    host,
    reads: () => reads,
    switchScope: (value) => (scope = value),
  };
}

test('EXP-α runtime shares search, reference and recall projections on demand', async () => {
  const { createAlphaRuntime } = await import(path);
  const f = fixture();
  const runtime = createAlphaRuntime(f.host);
  assert.equal(f.reads(), 0);
  assert.equal(runtime.search('気温').total, 1);
  const refs = runtime.referenceSearch('気温');
  assert.equal(refs[0].id, 'q');
  assert.equal(refs[0].scope, 'owner');
  assert.equal(runtime.recallSummary().total, 1);
  f.switchScope('other');
  runtime.onAccountChange();
  assert.equal(runtime.referenceSearch('気温')[0].scope, 'other');
  f.switchScope(null);
  runtime.onAccountChange();
  assert.throws(() => runtime.search('気温'), /account unavailable/);
  runtime.dispose();
  assert.throws(() => runtime.recallSummary(), /runtime disposed/);
});

test('EXP-α runtime refuses missing storage and occupied UI roots', async () => {
  const { createAlphaRuntime } = await import(path);
  const f = fixture();
  const runtime = createAlphaRuntime(f.host);
  await assert.rejects(runtime.mount('note', { childNodes: [] }), /durable storage unavailable/);
  await assert.rejects(runtime.mount('knowledge', { childNodes: [{}] }), /dedicated empty root/);
  await assert.rejects(runtime.mount('unknown', { childNodes: [] }), /unknown panel/);
});

test('EXP-α runtime invalidates an in-flight import on account transition', async () => {
  const { createAlphaRuntime } = await import(path);
  const f = fixture();
  const runtime = createAlphaRuntime(f.host);
  const root = { childNodes: [] };
  const pending = runtime.mount('knowledge', root);
  f.switchScope('other');
  runtime.onAccountChange();
  await assert.rejects(pending, /account changed/);
  assert.equal(root.childNodes.length, 0);
});
