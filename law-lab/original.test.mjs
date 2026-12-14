import test from 'node:test';
import assert from 'node:assert/strict';
import { loadOriginal, originalLines } from './original.mjs';

const lawId = '339AC0000000170';
const revisionId = lawId + '_TEST';
const file = 'a'.repeat(64) + '.json';
const tree = {
  tag: 'Article',
  attr: { Num: '1' },
  children: [
    { tag: 'ArticleTitle', children: ['第一条'] },
    { tag: 'Paragraph', children: ['模擬本文', { tag: 'Item', children: ['模擬号'] }] },
    { tag: 'Fig', children: [] },
  ],
};
const manifest = {
  schemaVersion: 1,
  lawId,
  revisionId,
  status: 'provider-response-not-editor-reviewed',
  mainArticles: { 1: file },
};
const article = {
  lawId,
  revisionId,
  entry: { number: '1', tag: 'Article', scope: 'main-or-appendix' },
  tree,
};
const request =
  (m = manifest, a = article) =>
  async (url) => ({
    ok: true,
    json: async () => (url.endsWith('manifest.json') ? m : a),
  });

test('paragraph and item text stay separate', () => {
  assert.deepEqual(originalLines(tree), ['第一条', '模擬本文', '模擬号', '[図：公式原文参照]']);
});
test('only manifest and selected article are loaded', async () => {
  const calls = [];
  const result = await loadOriginal(lawId, '1', async (url) => {
    calls.push(url);
    return request()(url);
  });
  assert.equal(calls.length, 2);
  assert.ok(calls[1].endsWith(file));
  assert.equal(result.revisionId, revisionId);
});
test('reject unsafe filename', async () => {
  await assert.rejects(
    loadOriginal(lawId, '1', request({ ...manifest, mainArticles: { 1: '../x' } })),
  );
});
test('reject wrong revision', async () => {
  await assert.rejects(
    loadOriginal(lawId, '1', request(manifest, { ...article, revisionId: 'wrong' })),
  );
});
test('reject missing manifest', async () => {
  await assert.rejects(loadOriginal(lawId, '1', async () => ({ ok: false })));
});
