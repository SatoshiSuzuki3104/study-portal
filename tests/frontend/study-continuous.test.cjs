const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../../direct414.js'), 'utf8');
const nextQuestion = vm.runInNewContext(source + '\ndirect414NextQuestion', {
  URL,
  location: { href: 'https://example.com/portal/index.html' },
  document: { getElementById: () => null },
});

test('continuous study selects the immediately following unanswered question', () => {
  assert.equal(nextQuestion(1, 5, () => false), 2);
});

test('continuous study skips questions with existing answers', () => {
  assert.equal(nextQuestion(1, 6, (q) => [2, 3, 5].includes(q)), 4);
});

test('continuous study never wraps to earlier questions', () => {
  assert.equal(nextQuestion(3, 5, (q) => q >= 4), null);
  assert.equal(nextQuestion(5, 5, () => false), null);
});

test('continuous study rejects invalid question ranges', () => {
  for (const [current, count] of [
    [0, 5],
    [6, 5],
    [1.5, 5],
    [1, 5.5],
    [1, 0],
    ['1', 5],
  ]) {
    assert.equal(nextQuestion(current, count, () => false), null);
  }
});

test('continuous study checks only later questions until the first missing answer', () => {
  const checked = [];
  assert.equal(
    nextQuestion(2, 10, (q) => {
      checked.push(q);
      return q < 5;
    }),
    5,
  );
  assert.deepEqual(checked, [3, 4, 5]);
});
