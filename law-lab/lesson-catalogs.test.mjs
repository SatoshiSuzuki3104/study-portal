import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadLessonCatalog } from './lesson-catalogs.mjs';
import { articleKey } from './model.mjs';

const act = '339AC0000000170';
const standard = '409M50000400052';
const request = async (path) => ({
  ok: true,
  json: async () => JSON.parse(readFileSync(new URL(path, import.meta.url))),
});

test('both catalogs are separately loadable', async () => {
  assert.equal((await loadLessonCatalog(act, request)).articles.length, 31);
  assert.equal((await loadLessonCatalog(standard, request)).articles.length, 62);
});
test('same article number in different laws has distinct learning key', () => {
  assert.notEqual(articleKey(act, '1'), articleKey(standard, '1'));
});
test('unknown catalog rejected before network access', async () => {
  await assert.rejects(loadLessonCatalog('../other', () => assert.fail('unexpected request')));
});
test('wrong law identity rejected', async () => {
  await assert.rejects(loadLessonCatalog(standard, () => request('./articles.json')));
});
test('technical lessons match original revision, hash and related IDs', async () => {
  const catalog = await loadLessonCatalog(standard, request);
  const folder = new URL('./original/' + standard + '/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', folder)));
  const numbers = new Set(catalog.articles.map((article) => article.number));
  assert.equal(numbers.size, catalog.articles.length);
  for (const article of catalog.articles) {
    const shard = JSON.parse(readFileSync(new URL(manifest.mainArticles[article.number], folder)));
    assert.equal(shard.entry.sha256, article.referenceArticleSha256);
    assert.equal(shard.revisionId, article.referenceRevision);
    assert.equal(shard.entry.number, article.number);
    assert.equal(article.reviewStatus, 'source-referenced-draft');
    assert.ok(article.paragraphNotes.length);
    for (const related of article.related) assert.ok(numbers.has(related));
  }
});
