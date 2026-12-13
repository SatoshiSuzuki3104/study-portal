import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  articleKey,
  articleLabel,
  validState,
  searchArticles,
  learningProgress,
} from './model.mjs';

const catalog = JSON.parse(readFileSync(new URL('./articles.json', import.meta.url)));
const { lawId, articles } = catalog;
test('article IDs are unique and related targets exist', () => {
  const numbers = new Set(articles.map((article) => article.number));
  assert.equal(numbers.size, articles.length);
  for (const article of articles)
    for (const related of article.related) assert.ok(numbers.has(related));
});
test('full width article number matches', () => {
  assert.deepEqual(
    searchArticles(articles, '第４２条', 'all', {}, lawId).map((article) => article.number),
    ['42'],
  );
});
test('search by concept', () => {
  assert.ok(
    searchArticles(articles, '保安規程', 'all', {}, lawId).some(
      (article) => article.number === '42',
    ),
  );
});
test('state filtering and progress', () => {
  const states = { [articleKey(lawId, '39')]: 'done' };
  assert.equal(searchArticles(articles, '', 'done', states, lawId).length, 1);
  assert.deepEqual(learningProgress(articles, states, lawId), { done: 1, total: articles.length });
});
test('invalid state is not counted as complete', () => {
  assert.equal(validState('invalid'), 'unseen');
  assert.deepEqual(learningProgress(articles, { [articleKey(lawId, '39')]: 'invalid' }, lawId), {
    done: 0,
    total: articles.length,
  });
});
test('draft catalog cannot be confused with verified originals', () => {
  assert.equal(catalog.status, 'draft-unverified');
  assert.ok(articles.every((article) => !('original' in article)));
});

test('all draft lessons have the required educational fields', () => {
  const fields = [
    'title',
    'summary',
    'purpose',
    'engineering',
    'example',
    'trap',
    'question',
    'answer',
  ];
  for (const article of articles)
    for (const field of fields)
      assert.ok(typeof article[field] === 'string' && article[field].trim());
});
test('source evidence does not imply editorial verification', () => {
  const evidence = JSON.parse(readFileSync(new URL('./source-evidence.json', import.meta.url)));
  assert.equal(evidence.results.length, 5);
  assert.equal(
    evidence.results.reduce((sum, result) => sum + result.articleCount, 0),
    1337,
  );
  assert.ok(
    evidence.results.every((result) => result.status === 'provider-response-not-editor-reviewed'),
  );
});

test('branch article label and full-width search preserve canonical number', () => {
  assert.equal(articleLabel('57_2'), '第57条の2');
  assert.deepEqual(
    searchArticles(articles, '第５７条の２', 'all', {}, lawId).map((article) => article.number),
    ['57_2'],
  );
});
test('hash-bound lessons refer to the stored main article', () => {
  const folder = new URL('./original/' + lawId + '/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', folder)));
  const bound = articles.filter((article) => article.referenceArticleSha256);
  assert.ok(bound.length >= 11);
  for (const article of bound) {
    const filename = manifest.mainArticles[article.number];
    assert.ok(filename);
    const shard = JSON.parse(readFileSync(new URL(filename, folder)));
    assert.equal(shard.entry.number, article.number);
    assert.equal(shard.entry.sha256, article.referenceArticleSha256);
    assert.equal(shard.revisionId, article.referenceRevision);
    assert.equal(article.reviewStatus, 'source-referenced-draft');
    assert.ok(article.paragraphNotes.length > 0);
  }
});
