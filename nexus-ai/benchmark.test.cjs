'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { summarize } = require('./benchmark.cjs');
test('agreement excludes uncertainty but counts coverage', () => {
  const r = summarize([
    { expected: [2, 0], actual: [2, 2], uncertain: false },
    { expected: [1], actual: [1], uncertain: true },
    { error: 'assessment_failed' },
  ]);
  assert.equal(r.cases, 3);
  assert.equal(r.scored, 1);
  assert.equal(r.uncertainOrFailed, 2);
  assert.equal(r.exactItemAgreement, 0.5);
  assert.equal(r.meanAbsoluteItemError, 1);
  assert.equal(r.falseFullCredit, 1);
});
test('no scorable data means missing, not zero', () => {
  const r = summarize([{ error: 'assessment_failed' }]);
  assert.equal(r.exactItemAgreement, null);
  assert.equal(r.meanAbsoluteItemError, null);
});
