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
    html.match(/^function bookletNote\([\s\S]*?^}/m)[0],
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
    ['telechief', 1, '2020-1', 0],
    ['telechief', 1, '2020-2', 5],
    ['telechief', 1, '2021-1', 9],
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

test('historical booklets and patent subject restarts keep one integer per slot', () => {
  for (const [id, sub, year, q, label] of [
    ['sekoT', 0, '2023', 58, 'A58'],
    ['sekoT', 0, '2023', 59, 'B1'],
    ['sekoT', 0, '2024', 56, 'B1'],
    ['sekoP', 0, '2011', 45, 'B1'],
    ['patent', 0, '2024', 20, '特実20'],
    ['patent', 0, '2024', 21, '意匠1'],
    ['patent', 0, '2024', 31, '商標1'],
    ['patent', 0, '2024', 41, '条約1'],
    ['patent', 0, '2024', 51, '著不1'],
    ['patent', 1, '2024', 2, 'Ⅱ'],
  ]) {
    context.state.sel = { id, sub, year, q };
    context.data = [{ id, subjects: [{ n: '短答式', count: 60 }, { n: '論文' }] }];
    assert.equal(context.printedQuestion(), label);
    assert.equal(context.registrationQuestion(), q);
  }
  assert.equal(context.examYearCount('sekoE', 0, '2024'), 89);
  assert.equal(context.examYearCount('met', 3, '45'), 5);
  assert.match(context.bookletNote('sekoT', '2022'), /推定/);
});

test('2019 steel and concrete groups use consecutive printed suffixes', () => {
  const a = {
    id: 'pe2',
    subjects: ['Ⅱ-1', 'Ⅱ-2', 'Ⅲ'].map((part, i) => ({
      n: '建設部門・鋼構造及びコンクリート・' + part,
      count: i ? 2 : 4,
    })),
  };
  context.data = [a];
  for (const [i, b] of a.subjects.entries()) {
    context.state.sel = { id: a.id, sub: i, year: '2019', q: b.count + 1 };
    assert.equal(context.sub().count, b.count * 2);
    assert.equal(context.scopeQuestionCount(a, i, '2020'), b.count);
    assert.match(context.printedQuestion(), /^B /);
    assert.equal(context.registrationQuestion(), b.count + 1);
  }
});

test('yearly explanations sort by stored integer across digits, sections and groups', () => {
  const compare = vm.runInContext(
    html.match(/byYear\.get\(y\)\.sort\((.*?\))\);let section/)[1],
    context,
  );
  for (const [id, slots, labels] of [
    ['sekoP', [45, 10, 2, 54, 44, 1, 11], ['A1', 'A2', 'A10', 'A11', 'A44', 'B1', 'B10']],
    ['pe', [13, 7, 6, 12, 1], ['1-1', '1-6', '2-1', '2-6', '3-1']],
    ['patent', [31, 20, 51, 21], ['特実20', '意匠1', '商標1', '著不1']],
  ]) {
    context.data = [{ id, subjects: [{ n: '科目' }] }];
    const keys = slots.map((q) => [id, '科目', '2024', q].join('|'));
    assert.deepEqual(
      keys.sort(compare).map((k) => context.keyMeta(k).printed),
      labels,
    );
  }
});

test('engineer prompts and parser agree for written, multiple choice and regular sections', () => {
  const ctx = vm.createContext({
    state: { prompts: {}, opts: {} },
    data: [],
    isPreviousStudyDefault: () => true,
    studyCommon: () => '',
    fireLocal: () => false,
    localMaterial: () => null,
    officialLink: () => ['https://example.org/'],
    link: () => ['https://example.org/'],
    modeInstruction: () => '',
    studySourceRule: () => '',
    legacyBaseCommon: '',
  });
  vm.runInContext(
    [
      html.slice(html.indexOf('function fixedQuestionRange'), html.indexOf('function qual()')),
      html.match(/^function bookletNote\([\s\S]*?^}/m)[0],
      html.match(/^function preflightRule\([\s\S]*?^}/m)[0],
      ...html.match(
        /^(?:const baseCommon=|function (?:gen|qual|years|parseGenrePacket|genreScope)\().*$/gm,
      ),
    ].join('\n'),
    ctx,
  );
  for (const [n, count, q, label] of [
    ['総合技術監理部門・必須Ⅰ（記述）', 1, 1, 'Ⅰ-2'],
    ['総合技術監理部門・必須Ⅰ（択一）', 40, 40, 'Ⅰ-1-40'],
    ['機械部門・必須Ⅰ', 2, 2, 'Ⅰ-2'],
    ['機械部門・機械設計・Ⅱ-1', 4, 3, 'Ⅱ-1-3'],
    ['機械部門・機械設計・Ⅱ-2', 2, 2, 'Ⅱ-2-2'],
    ['機械部門・機械設計・Ⅲ', 2, 2, 'Ⅲ-2'],
  ]) {
    ctx.data = [{ id: 'pe2', n: '技術士・第二次', subjects: [{ n, count, focus: '' }] }];
    ctx.state.sel = { id: 'pe2', year: '2024', sub: 0, q };
    const prompt = ctx.gen();
    assert.ok(prompt.includes('選択問=' + label));
    const json = prompt.match(/^STUDY_PORTAL_META (\{.*\})$/m)[1];
    const [row] = ctx.parseGenrePacket(json).rows;
    assert.equal(row.n, q);
    assert.equal(row.q, label);
    if (count === 1) {
      assert.ok(prompt.includes('Ⅰ-2 → q=1'));
      assert.doesNotMatch(prompt, /q=2/);
      assert.throws(() => ctx.parseGenrePacket(json.replace('"q":1', '"q":2')));
    }
  }
});
