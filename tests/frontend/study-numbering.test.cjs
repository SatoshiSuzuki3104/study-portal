const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
const context = vm.createContext({
  state: { sel: { id: 'sekoP', sub: 0, year: '2024', q: 45 } },
  data: [],
});
vm.runInContext(
  [
    html.slice(html.indexOf('function fixedQuestionRange'), html.indexOf('function qual()')),
    ...html.match(/^function (?:qual|years|parseGenrePacket|genreScope|keyMeta)\(.*$/gm),
  ].join('\n'),
  context,
);
test('booklet boundaries and numeric packet keys', () => {
  for (const [id, sub, size, last, label] of [
    ['sekoP', 0, 44, 73, 'B29'],
    ['sekoT', 0, 55, 90, 'B35'],
    ['radio', 0, 20, 25, 'B5'],
    ['radio', 3, 15, 20, 'B5'],
    ['pe', 0, 6, 30, '5-6'],
  ]) {
    const year = id === 'radio' ? '2024-07' : '2024';
    context.state.sel = { id, sub, year, q: size + 1 };
    context.data = [
      { id, subjects: Array.from({ length: sub + 1 }, (_, i) => ({ n: String(i), count: last })) },
    ];
    assert.equal(context.questionLabel(size), id === 'pe' ? '1-6' : 'A' + size);
    assert.equal(context.questionLabel(), id === 'pe' ? '2-1' : 'B1');
    assert.equal(context.questionLabel(last), label);
    const scope = context.genreScope();
    const packet = JSON.stringify({
      scope,
      rows: [1, size + 1].map((q) => ({ q, genre: '分類', topic: '例' })),
    });
    const rows = context.parseGenrePacket(packet).rows;
    assert.equal(rows[0].n, 1);
    assert.equal(rows[1].n, size + 1);
    assert.equal(context.keyMeta(scope + '|' + rows[1].n).printed, rows[1].q);
    assert.match(context.registrationRule(size, last), new RegExp('q=' + (size + 1) + '～'));
  }
});
test('exam counts and existing energy offset', () => {
  const line = html.match(/^Q\('den',.*$/m)[0];
  assert.deepEqual(
    [...line.matchAll(/,(\d+),'/g)].map((m) => Number(m[1])),
    [8, 7, 8, 7],
  );
  assert.equal(
    context.scopeQuestionCount({ id: 'sekoE', subjects: [{ count: 92 }] }, 0, '2026'),
    89,
  );
  assert.equal(context.questionLabel(1, { id: 'energy', sub: 3 }), 11);
});

test('published year and session counts respect manual corrections', () => {
  for (const [id, i, y, n] of [
    ['pe', 0, '2011', 25],
    ['pe', 0, '2012', 25],
    ['met', 2, '65', 7],
    ['met', 3, '65', 3],
    ['met', 2, '62', 5],
    ['bmee', 3, '2019', 10],
    ['bmee', 4, '2017', 4],
    ['bmee', 6, '2026', 5],
    ['act', 0, '2023', 5],
    ['act', 4, '2025', 17],
    ['telechief', 1, '2025-2', 9],
    ['buildingCheck', 0, '2023', 17],
  ]) {
    const a = { id, subjects: Array.from({ length: i + 1 }, () => ({ n: '試験', count: 0 })) };
    assert.equal(context.scopeQuestionCount(a, i, y), n);
  }
  assert.equal(context.questionLabel(6, { id: 'pe', sub: 0, year: '2012' }), '2-1');
  assert.equal(context.questionLabel(6, { id: 'pe', sub: 0, year: '2013' }), '1-6');
  const a = { id: 'act', subjects: [{ n: '数学' }] };
  context.state.actuaryCounts = { 'act|数学|2023': 11 };
  assert.equal(context.scopeQuestionCount(a, 0, '2023'), 11);
  assert.equal(context.scopeQuestionCount(a, 0, '1999'), 0);
});
