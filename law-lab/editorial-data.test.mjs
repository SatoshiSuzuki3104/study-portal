import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EDITORIAL_LAW, EDITORIAL_LESSONS, editorialFor } from './editorial-data.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const catalog = read('./articles-technical-standard.json');

test('seven illustrated drafts preserve exact original identity', () => {
  assert.deepEqual(Object.keys(EDITORIAL_LESSONS), ['10', '11', '14', '15', '22', '49', '58']);
  for (const [number, entry] of Object.entries(EDITORIAL_LESSONS)) {
    const article = catalog.articles.find((lesson) => lesson.number === number);
    assert.equal(editorialFor(EDITORIAL_LAW, article), entry);
    assert.ok(entry.openingQuestion && entry.discovery && entry.narrative && entry.principle);
    assert.ok(entry.diagram.caption);
    assert.equal(entry.diagram.items.length, 3);
    assert.ok(entry.keywords.every((word) => word.length));
  }
});
test('same number in another law and revised originals never use stale editorial data', () => {
  const article = catalog.articles.find((lesson) => lesson.number === '11');
  assert.equal(editorialFor('339AC0000000170', article), null);
  assert.equal(editorialFor(EDITORIAL_LAW, { ...article, referenceRevision: 'new' }), null);
  assert.equal(editorialFor(EDITORIAL_LAW, { ...article, referenceArticleSha256: 'new' }), null);
  assert.equal(editorialFor(EDITORIAL_LAW, { ...article, number: '12' }), null);
});
test('illustrative Joule heating is normalized and not a statutory limit', () => {
  assert.deepEqual(
    EDITORIAL_LESSONS['14'].diagram.items.map((item) => item[1]),
    [1, 4, 9],
  );
  assert.match(EDITORIAL_LESSONS['14'].diagram.caption, /法定値ではない/);
});
test('article 58 threshold labels match the teaching catalog', () => {
  assert.deepEqual(
    EDITORIAL_LESSONS['58'].diagram.items.map((item) => item[2]),
    ['0.1 MΩ以上', '0.2 MΩ以上', '0.4 MΩ以上'],
  );
  assert.match(EDITORIAL_LESSONS['22'].diagram.caption, /仮定/);
});
