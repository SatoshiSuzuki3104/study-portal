import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articleKey, validState, searchArticles, learningProgress } from './model.mjs';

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
