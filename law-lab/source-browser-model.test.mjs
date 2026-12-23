import test from 'node:test';
import assert from 'node:assert/strict';
import { availableArticles, revisionNotice, sourceCoverage } from './source-browser-model.mjs';

const name = 'a'.repeat(64) + '.json';
const main = {
  tag: 'Article',
  path: 'Law[1]/LawBody[1]/MainProvision[1]/Article[1]',
  number: '1',
  title: '第一条',
  scope: 'main-or-appendix',
  deleted: false,
};
const supplement = {
  ...main,
  path: 'Law[1]/LawBody[1]/SupplProvision[1]/Article[1]',
  scope: 'supplementary',
};
const manifest = {
  mainArticles: { 1: name },
  entries: [main, supplement],
  publicationStatus: 'partial',
  mainArticleCount: 390,
};

test('supplementary article with same number is excluded', () => {
  assert.deepEqual(availableArticles(manifest), [{ number: '1', label: '第一条', deleted: false }]);
});
test('partial index does not imply complete publication', () => {
  assert.deepEqual(sourceCoverage(manifest, 1), {
    available: 1,
    expected: 390,
    complete: false,
  });
});
test('full count requires explicit complete projection status', () => {
  assert.equal(sourceCoverage({ ...manifest, mainArticleCount: 1 }, 1).complete, false);
  const complete = { mainArticleCount: 1, publicationStatus: 'complete-projection' };
  assert.equal(sourceCoverage(complete, 1).complete, true);
});
test('missing expected count is unknown', () => {
  assert.equal(sourceCoverage({}, 1).expected, null);
});
test('unsafe shard path rejected', () => {
  assert.throws(() => availableArticles({ ...manifest, mainArticles: { 1: '../x' } }));
});
test('duplicate main article rejected', () => {
  assert.throws(() => availableArticles({ ...manifest, entries: [main, main] }));
});
test('deleted article stays labeled', () => {
  const data = { ...manifest, entries: [{ ...main, deleted: true }] };
  assert.equal(availableArticles(data)[0].deleted, true);
});

test('revision notices follow the audited snapshot, not the law ID alone', () => {
  for (const id of [
    '340CO0000000206_20260401_507CO0000000384',
    '407M50000400077_20260401_507M60000400068',
  ]) {
    assert.match(revisionNotice(id), /旧版.*12月2日施行版.*公式法令/);
  }
  assert.equal(revisionNotice('340CO0000000206_20261202_508CO0000000363'), '');
  assert.equal(revisionNotice('407M50000400077_20261202_508M60000400086'), '');
  assert.equal(revisionNotice(undefined), '');
});
