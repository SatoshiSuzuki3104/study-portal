import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  STANDARD_LAW,
  validateInterpretationIndex,
  forStandard,
  forInterpretation,
  interpretationSourceUrl,
} from './interpretation-model.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const index = validateInterpretationIndex(read('./interpretation-links.json'));

test('official source version and partial status are explicit', () => {
  assert.equal(index.entries.length, 25);
  assert.equal(index.entries.flatMap((entry) => entry.relations).length, 40);
  assert.equal(index.status, 'partial-source-referenced-draft');
  assert.match(index.interpretationRevision, /2025-11-20/);
});
test('all links resolve to stored standard lessons and original revision', () => {
  const catalog = read('./articles-technical-standard.json');
  const manifest = read('./original/' + STANDARD_LAW + '/manifest.json');
  assert.equal(index.standardRevision, manifest.revisionId);
  const numbers = new Set(catalog.articles.map((entry) => entry.number));
  for (const entry of index.entries) {
    for (const relation of entry.relations) {
      assert.ok(numbers.has(relation.standardNumber));
      assert.ok(manifest.mainArticles[relation.standardNumber]);
      assert.ok(forStandard(index, STANDARD_LAW, relation.standardNumber).includes(entry));
    }
    assert.equal(forInterpretation(index, entry.number), entry);
  }
});
test('one standard can point to multiple interpretations', () => {
  assert.deepEqual(
    forStandard(index, STANDARD_LAW, '5').map((entry) => entry.number),
    ['13', '14', '15', '26'],
  );
});
test('one interpretation can point to multiple standards', () => {
  assert.deepEqual(
    forInterpretation(index, '37').relations.map((relation) => relation.standardNumber),
    ['49', '10', '11'],
  );
});
test('unmapped and other law IDs never invent a match', () => {
  assert.deepEqual(forStandard(index, STANDARD_LAW, '1'), []);
  assert.deepEqual(forStandard(index, '339AC0000000170', '5'), []);
  assert.equal(forInterpretation(index, '999'), null);
});
test('duplicate interpretation rejected', () => {
  assert.throws(() =>
    validateInterpretationIndex({ ...index, entries: [index.entries[0], index.entries[0]] }),
  );
});

test('verified PDF pages generate direct links with fallback for earlier entries', () => {
  assert.equal(
    interpretationSourceUrl(index, forInterpretation(index, '18')),
    index.source + '#page=33',
  );
  assert.equal(interpretationSourceUrl(index, forInterpretation(index, '13')), index.source);
});
test('invalid PDF page is rejected', () => {
  assert.throws(() =>
    validateInterpretationIndex({ ...index, entries: [{ ...index.entries[0], pdfPage: 0 }] }),
  );
});
