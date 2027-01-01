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

  // A resumed shuffle must never bury due reviews among unseen cards.
  const backlog = Object.fromEntries(Array.from({ length: 2062 }, (_, i) => [i, card]));
  const schedule = (id) => ({ due: today, last: id === '2061' ? { date: '2026-12-23' } : null });
  const result = queue(backlog, today, 'due', schedule, null, null, Number);
  assert.equal(result.due, 2062);
  assert.equal(result.reviewCount, 1);
  assert.deepEqual(
    Array.from(result.active, (row) => row.id),
    ['2061'],
  );
  assert.equal(queue(backlog, today, 'all', schedule).active.length, 2062);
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
  let saves = 0;
  const api = vm.runInNewContext(
    code +
      '\n({cardCsvCell, parseCardCsv, importCardCsv, CARD_CSV_FORMAT, cardCsvReconcilePlan, cardProvenanceFromCsv, cardProvenanceColumns, cardCheckLabel})',
    {
      TextEncoder,
      URL,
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
      persist() {
        saves++;
      },
      sp32RenderCards() {},
      toast() {},
    },
  );
  const fields = ['問い,"例"\n次の行', '=1+1', "'+5"];
  const csv =
    '\uFEFF問題,答え,ヒント,' +
    api.CARD_CSV_FORMAT +
    '\r\n' +
    [...fields, ''].map(api.cardCsvCell).join(',');
  assert.ok(csv.includes("'=1+1"));
  assert.throws(() => api.importCardCsv(csv + '\n空欄,,'));
  assert.throws(() => api.importCardCsv(csv + '\n"unfinished'));
  const header = '問題,答え,ヒント\n';
  for (const invalid of [
    '問'.repeat(161) + ',A,',
    'Q,' + '答'.repeat(241) + ',',
    'Q,A,' + 'ヒ'.repeat(241),
  ]) {
    assert.throws(() => api.importCardCsv(header + '先行行,先行答え,\n' + invalid), /文字数/);
  }
  assert.throws(() => api.importCardCsv(header + 'Q,A,\n'.repeat(1001)), /1000枚/);
  assert.throws(() => api.importCardCsv(header + 'あ'.repeat(700_000) + ',A,'), /2 MiB/);
  assert.deepEqual(state.v15.sp32.cards, {});
  assert.equal(saves, 0);
  api.importCardCsv(csv);
  api.importCardCsv(csv);
  assert.equal(Object.keys(state.v15.sp32.cards).length, 1);
  assert.deepEqual(
    Object.values(state.v15.sp32.cards).map((card) => [card.q, card.a, card.hint]),
    [fields],
  );
  api.importCardCsv(header + "外部,'=1+1,''文字");
  api.importCardCsv(header + ['旧形式', '+2', "'文字"].map(api.cardCsvCell).join(','), true);
  api.importCardCsv(header + ['問'.repeat(160), '答'.repeat(240), 'ヒ'.repeat(240)].join(','));
  const cards = Object.values(state.v15.sp32.cards);
  assert.deepEqual(
    cards.filter((card) => card.q === '外部').map((card) => [card.a, card.hint]),
    [["'=1+1", "''文字"]],
  );
  assert.deepEqual(
    cards.filter((card) => card.q === '旧形式').map((card) => [card.a, card.hint]),
    [['+2', "'文字"]],
  );
  assert.equal(cards.length, 4);
  const before = JSON.stringify(state.v15.sp32.cards);
  assert.throws(
    () => api.importCardCsv(header + '先行行,A,\n' + '問'.repeat(200_000) + ',A,'),
    /文字数/,
  );
  assert.equal(JSON.stringify(state.v15.sp32.cards), before);
  assert.equal(api.parseCardCsv(header + 'Q,A,\n'.repeat(1000)).length, 1001);
  assert.equal(saves, 4);

  const template = '資格名,資格ID,科目名,年度,問題番号,問題キー,問題,答え,ヒント,難易度\r\n';
  const prefix = '試験,x,科目,2024,1,test,';
  const blanks = (prefix + ',,,\r\n').repeat(41413);
  const filled = Array.from({ length: 1001 }, (_, i) => prefix + '問題' + i + ',解答,,\r\n').join(
    '',
  );
  const batch = template + blanks + filled;
  assert.throws(() => api.importCardCsv(batch + prefix + '片方のみ,,,'), /42416 行目/);
  assert.throws(() => api.importCardCsv(template + '試験,x,科目,2024,1,,Q,A,,'), /問題キー/);
  assert.equal(JSON.stringify(state.v15.sp32.cards), before);
  let resume;
  let message;
  function report(text, next) {
    message = text;
    resume = next;
  }
  api.importCardCsv(batch, false, report);
  assert.equal(saves, 5);
  assert.match(message, /残り 1枚/);
  assert.equal(Object.keys(state.v15.sp32.cards).length, 1004);
  resume();
  assert.equal(saves, 6);
  assert.match(message, /未入力 41413行/);
  api.importCardCsv(batch, false, report);
  assert.match(message, /重複 1001枚/);
  assert.equal(saves, 6);
  assert.equal(Object.keys(state.v15.sp32.cards).length, 1005);
  const verified = api.cardProvenanceFromCsv({
    生成元: 'AI生成',
    AI確認状態: 'AI確認済み',
    AI確認日: '2026-12-31',
    出典: '資料',
    根拠URL: 'https://example.org/source',
    独立検証状態: '未独立検証',
  });
  assert.equal(verified.aiCheckedDate, '2026-12-31');
  assert.equal(verified.source, '資料');
  assert.equal(api.cardProvenanceColumns(verified).根拠URL, 'https://example.org/source');
  assert.equal(api.cardCheckLabel(verified), '2026年12月31日 AI確認済み（CSV申告・独立未検証）');
  assert.equal(api.cardCheckLabel({ source: 'AI生成・未独立検証' }), 'AI未確認');
  assert.equal(api.cardProvenanceFromCsv({ AI確認日: '2026-12-31' }).aiCheckStatus, 'AI確認済み');
  assert.equal(
    api.cardProvenanceFromCsv({
      出典: 'AI生成・回答照合済｜2026-12-31｜資料｜https://example.org/source',
    }).aiCheckedDate,
    '2026-12-31',
  );
  assert.throws(() => api.cardProvenanceFromCsv({ AI確認日: '2026-02-31' }), /確認日/);
  assert.throws(() => api.cardProvenanceFromCsv({ AI確認状態: 'AI確認済み' }), /確認日/);
  assert.throws(() => api.cardProvenanceFromCsv({ 根拠URL: 'javascript:alert(1)' }), /根拠URL/);

  const oldId = JSON.stringify(['test', '元の問題', 'A']);
  const targetId = JSON.stringify(['test', '整理後の問題', 'A']);
  const otherId = JSON.stringify(['test', '別問題', 'B']);
  const old = {
    [oldId]: { key: 'test', q: '元の問題', a: 'A', viewCounts: { device: 2 } },
    [otherId]: { key: 'test', q: '別問題', a: 'B' },
  };
  const targets = [
    ['問題キー', '問題', '答え', 'ヒント', '難易度', '出典', 'AI確認日', api.CARD_CSV_FORMAT],
    ['test', '整理後の問題', 'A', '', '未分類', '資料', '2026-12-31', ''],
  ]
    .map((row) => row.map(api.cardCsvCell).join(','))
    .join('\n');
  const mapping = [
    ['旧問題キー', '旧問題', '旧答え', '新問題キー', '新問題', '新答え', '処理'],
    ['test', '元の問題', 'A', 'test', '整理後の問題', 'A', '統合'],
  ]
    .map((row) => row.map(api.cardCsvCell).join(','))
    .join('\n');
  const plan = api.cardCsvReconcilePlan(targets, mapping, old);
  assert.equal(plan.updated, 1);
  assert.equal(plan.archived, 1);
  assert.equal(plan.cards[oldId].mergedInto, targetId);
  assert.equal(plan.cards[oldId].viewCounts.device, 2);
  assert.equal(plan.cards[targetId].aiCheckedDate, '2026-12-31');
  assert.equal(plan.cards[otherId], old[otherId]);
  assert.equal(old[oldId].retired, undefined);
  const repeated = api.cardCsvReconcilePlan(targets, mapping, plan.cards);
  assert.equal(repeated.updated + repeated.archived, 0);
  const aliases = vm.runInNewContext(
    html.slice(html.indexOf('const cardAliasCache'), html.indexOf('const sp32EventCache')) +
      '\ncardHistoryIds',
  );
  assert.deepEqual(Array.from(aliases(plan.cards, targetId)), [targetId, oldId]);
});

test('past exam display removes combination instructions but keeps the subject and references', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const compact = vm.runInNewContext(
    html.slice(
      html.indexOf('function compactExamQuestion'),
      html.indexOf('function setupHomeReview'),
    ) + '\ncompactExamQuestion',
  );
  const subject = '気象庁で作成しているレーダー・アメダス解析雨量（以下「解析雨量」という）';
  const guide =
    'について述べた次の文章(a)〜(d)の正誤について、下記の①〜⑤の中から正しいものを一つ選べ。';
  const claim = '解析雨量を用いる。';
  assert.equal(compact('問11　' + subject + guide + '(a) ' + claim), subject + '　' + claim);
  assert.equal(compact('次の記述（Ａ）-（Ｄ）の正誤について、①-⑤から一つ選べ。①' + claim), claim);
  assert.equal(compact('（b） ' + claim), claim);
  for (const text of [
    '図(a)〜(d)の差を求めよ。',
    '地点①〜⑤の気温を比較する。',
    '(a) + (b) = 5',
    '①と②を比較する。',
    guide,
  ])
    assert.equal(compact(text), text);
});

test('card retries shorten the previous interval once per day and recover on the next step', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const source = [
    html.match(/const sp32Intervals=.*;/)[0],
    html.match(/function sp32Shift[^\n]+/)[0],
    html.slice(html.indexOf('function sp32Schedule('), html.indexOf('function sp32ReviewState')),
    html.match(/function sp32CardSchedule[^\n]+/)[0],
  ].join('\n');
  const events = [];
  const { card, question, shift } = vm.runInNewContext(
    source + '\n({card:sp32CardSchedule, question:sp32Schedule, shift:sp32Shift})',
    {
      todayJST: () => '2026-01-01',
      activityTime: () => null,
      sp32Events: () => events.slice(),
    },
  );
  const read = () => card('sample', {});
  const add = (date, correct) => events.push({ date, correct, time: String(100 + events.length) });
  for (const [days, reduced, next] of [
    [1, 1, 3],
    [3, 1, 3],
    [7, 2, 3],
    [14, 5, 7],
    [30, 10, 14],
    [60, 20, 30],
  ]) {
    const date = read().due;
    add(date, true);
    assert.equal(read().due, shift(date, days));
    const retry = read().due;
    add(retry, false);
    assert.equal(read().due, shift(retry, 1));
    add(retry, false);
    add(retry, true);
    assert.equal(read().due, shift(retry, reduced));
    assert.equal(read().total, events.length);
    assert.equal(read().last.correct, true);
    if (days === 30) assert.equal(question(events).due, shift(retry, 60));
    add(read().due, true);
    assert.equal(read().due, shift(retry, reduced + next));
    events.splice(-4);
  }
});

test('one-handed swipe uses four cardinal directions and mirrors both horizontal grades', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const start = html.indexOf('function homeReviewCorrect');
  const end = html.indexOf('function recordCardReview', start);
  const { swipe, correct } = vm.runInNewContext(
    html.slice(start, end) + '\n({swipe: homeReviewSwipe, correct: homeReviewCorrect})',
  );
  for (const hand of ['right', 'left']) {
    assert.equal(swipe(4, -60, hand), '今理解');
    assert.equal(swipe(4, 60, hand), '間違えた');
    assert.equal(swipe(10, 10, hand), null);
    const inward = hand === 'right' ? -60 : 60;
    assert.equal(swipe(inward, 0, hand), '理解してる');
    assert.equal(swipe(inward, -35, hand), '理解してる');
    assert.equal(swipe(-inward, 0, hand), '分からない');
    assert.equal(swipe(-inward, 35, hand), '分からない');
    assert.equal(swipe(inward, 60, hand), null);
    assert.equal(swipe(27, 0, hand), null);
    assert.equal(swipe(28, 0, hand), hand === 'right' ? '分からない' : '理解してる');
  }
  for (const result of ['理解できた', '理解してる', '今理解']) assert.equal(correct(result), true);
  for (const result of ['分からない', '間違えた']) assert.equal(correct(result), false);
});

test('new confidence grades preserve legacy reviews while scheduling now-understood tomorrow and mastery in at least three days', () => {
  const html = fs.readFileSync('技術資格 Study Portal Ver.2.6.html', 'utf8');
  const schedule = vm.runInNewContext(
    [
      html.match(/const sp32Intervals=.*;/)[0],
      html.match(/function sp32Shift[^\n]+/)[0],
      html.slice(html.indexOf('function sp32Schedule('), html.indexOf('function sp32ReviewState')),
      'sp32Schedule',
    ].join('\n'),
    { todayJST: () => '2027-01-01' },
  );
  const event = (date, result, correct = true) => ({ date, result, correct });
  const due = (events) => schedule(events, '2027-01-01', true).due;
  assert.equal(due([event('2027-01-01', '理解できた')]), '2027-01-02');
  assert.equal(due([event('2027-01-01', '理解してる')]), '2027-01-04');
  assert.equal(due([event('2027-01-01', '今理解')]), '2027-01-02');
  assert.equal(
    due([event('2027-01-01', '理解してる'), event('2027-01-04', '理解してる')]),
    '2027-01-11',
  );
  assert.equal(
    due([event('2027-01-01', '理解してる'), event('2027-01-04', '今理解')]),
    '2027-01-05',
  );
  assert.equal(
    due([event('2027-01-01', '間違えた', false), event('2027-01-01', '理解してる')]),
    '2027-01-04',
  );
});
