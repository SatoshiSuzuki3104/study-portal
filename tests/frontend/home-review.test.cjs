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

test('qualification metadata keeps 30 cards, including legacy and unknown difficulty', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const clean = vm.runInNewContext(
    html.match(/function sp32Text[^\n]+/)[0] +
      '\n' +
      html.slice(html.indexOf('const difficultyColors'), html.indexOf('function renderCardFace')) +
      html.match(/function sp32CleanMeta[^\n]+/)[0] +
      '\nsp32CleanMeta',
  );
  const cards = Array.from({ length: 31 }, (_, i) => ({
    q: 'Q' + i,
    a: 'A',
    difficulty: ['基礎', '応用', '難問', 'invalid'][i],
  }));
  const result = clean({ cards }).cards;
  assert.equal(result.length, 30);
  assert.deepEqual(
    Array.from(result.slice(0, 5), (c) => c.difficulty),
    ['基礎', '応用', '難問', '未分類', '未分類'],
  );
});

test('cached portal without shuffle helper keeps paper cards in original order', () => {
  const paper = fs.readFileSync('paper.js', 'utf8');
  const start = paper.indexOf('const paperCardRank');
  const end = paper.indexOf('function paperCardCandidates', start);
  assert.ok(start >= 0 && end > start);
  const rows = [{ cid: 'second' }, { cid: 'first' }];
  const read = vm.runInNewContext(paper.slice(start, end) + 'paperCardRows', {
    paperCardCandidates: () => rows,
  });
  assert.deepEqual(
    read().map((row) => row.cid),
    ['second', 'first'],
  );
});

test('card CSV preserves formulas as text and rejects malformed batches before saving', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const code = html.slice(
    html.indexOf('function cardCsvCell'),
    html.indexOf('function cardCsvControls'),
  );
  const state = { v15: { sp32: { cards: {} } } };
  const api = vm.runInNewContext(code + '\n({cardCsvCell, parseCardCsv, importCardCsv})', {
    state,
    sp32Read: () => state.v15.sp32.cards,
    sp32Data: () => state.v15.sp32,
    recordKey: () => 'test',
    sp32CardKey: (...args) => JSON.stringify(args),
    keyMeta: () => ({ sel: { id: 'x', sub: 0, year: '2024', q: 1 } }),
    data: [{ id: 'x' }],
    years: () => ['2024'],
    scopeQuestionCount: () => 1,
    recommendKey: () => 'test',
    activityDateLabel: () => 'test',
    difficultyColors: { 未分類: '' },
    confirm: () => true,
    persist() {},
    sp32RenderCards() {},
    toast() {},
  });
  const fields = ['問い,"例"\n次の行', '=1+1', "'+5"];
  const csv = '\uFEFF問題,答え,ヒント\r\n' + fields.map(api.cardCsvCell).join(',');
  assert.ok(csv.includes("'=1+1"));
  assert.deepEqual(Array.from(api.parseCardCsv(csv)[1]), fields);
  assert.throws(() => api.importCardCsv(csv + '\n空欄,,'));
  assert.throws(() => api.importCardCsv(csv + '\n"unfinished'));
  assert.deepEqual(state.v15.sp32.cards, {});
  api.importCardCsv(csv);
  api.importCardCsv(csv);
  assert.equal(Object.keys(state.v15.sp32.cards).length, 1);
});
