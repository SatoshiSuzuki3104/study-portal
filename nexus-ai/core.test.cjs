'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRequest, makePayload, validateResult, localModel } = require('./core.cjs');
const model = 'qwen3:8b';
const body = {
  model,
  question: '資料を確認してください',
  criteria: ['資料の確認', '期限を報告'],
  answer: '資料を確認します',
};
const valid = {
  uncertain: false,
  items: [
    { id: 2, score: 0, evidence: '', feedback: '期限なし' },
    { id: 1, score: 2, evidence: '資料を確認', feedback: '正しい' },
  ],
};
test('request allowlist and configured model', () => {
  assert.throws(() => localModel('model-cloud'));
  assert.throws(() => validateRequest({ ...body, model: 'other' }, model));
  assert.throws(() => validateRequest({ ...body, tools: [] }, model));
  assert.throws(() => validateRequest({ ...body, criteria: [] }, model));
  assert.throws(() => validateRequest({ ...body, answer: 'a'.repeat(2001) }, model));
  const payload = makePayload(validateRequest(body, model));
  assert.equal(payload.stream, false);
  assert.equal(payload.options.temperature, 0);
  assert.equal(payload.messages.length, 2);
});
test('score sum, order and evidence', () => {
  const input = validateRequest(body, model);
  const result = validateResult(valid, input);
  assert.equal(result.points, 2);
  assert.equal(result.max, 4);
  assert.equal(result.uncertain, false);
  assert.equal(result.items[0].id, 1);
  assert.equal(
    validateResult(
      { ...valid, items: [valid.items[0], { ...valid.items[1], evidence: '存在しない' }] },
      input,
    ).uncertain,
    true,
  );
});
test('invalid output rejected', () => {
  const input = validateRequest(body, model);
  assert.throws(() => validateResult({ ...valid, items: [valid.items[0], valid.items[0]] }, input));
  assert.throws(() =>
    validateResult({ ...valid, items: [{ ...valid.items[0], score: 3 }, valid.items[1]] }, input),
  );
  assert.throws(() => validateResult({ ...valid, items: [] }, input));
});
