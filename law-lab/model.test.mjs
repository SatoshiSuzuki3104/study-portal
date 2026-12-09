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
  assert.deepEqual(learningProgress(articles, states, lawId), { done: 1, total: 3 });
});
test('invalid state is not counted as complete', () => {
  assert.equal(validState('invalid'), 'unseen');
  assert.deepEqual(learningProgress(articles, { [articleKey(lawId, '39')]: 'invalid' }, lawId), {
    done: 0,
    total: 3,
  });
});
test('draft catalog cannot be confused with verified originals', () => {
  assert.equal(catalog.status, 'draft-unverified');
  assert.ok(articles.every((article) => !('original' in article)));
});
