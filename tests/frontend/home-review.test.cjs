const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('HOME orders due cards and counts each active card once', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const start = html.indexOf('function homeReviewQueue');
  const end = html.indexOf('function recordCardReview', start);
  const source = html.slice(start, end);
  const queue = vm.runInNewContext(source + '\nhomeReviewQueue');
  const today = '2026-12-26';
  const card = { key: 'synthetic', q: 'Q', a: 'A' };
  const cards = { a: card, b: card, c: card, d: { ...card, retired: true } };
  const last = { date: today, correct: false };
  const dates = {
    a: { due: today },
    b: { due: '2026-12-20' },
    c: { due: '2026-12-27', last },
  };
  const run = (mode) => queue(cards, today, mode, (id) => dates[id]);
  const order = Array.from(run('due').active, (row) => row.id);
  assert.deepEqual(order, ['b', 'a']);
  assert.equal(run('retry').active[0].id, 'c');
  last.correct = true;
  assert.equal(run('retry').active.length, 0);
  assert.equal(run('all').reviewed, 1);
  assert.equal(run('all').active.length, 3);
});
