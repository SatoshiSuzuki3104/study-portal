const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('paper.js', 'utf8');
const start = source.indexOf('const PAPER_RESEARCH_LENSES =');
const end = source.indexOf('function paperRenderDaily() {', start);
assert.ok(start >= 0 && end > start);
const chartStart = source.indexOf('function paperResearchChartContext(', start);
const controls = {
  world500Date: { value: '2026-12-09' },
  world500Period: { value: '30' },
  world500Series: { selectedOptions: [{ textContent: '観測速報' }] },
};
const sandbox = {
  $: (id) => controls[id],
  paperText: (x, n = 500) => (typeof x === 'string' ? x.trim().slice(0, n) : ''),
  paperUrl: (value) => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
        ? url.href
        : '';
    } catch (_) {
      return '';
    }
  },
  paperSchema: () => '{"exploration":"探索方式"}',
  PAPER_DAILY_DEPTHS: Array.from({ length: 5 }, () => ['深度', 5, '説明']),
};
vm.createContext(sandbox);
vm.runInContext(source.slice(start, chartStart), sandbox);
vm.runInContext(source.slice(chartStart, end).replace('paperResearchObserveCharts();', ''), sandbox);
const prompt = (lens, level, question = 'なぜ変動する？') =>
  sandbox.paperResearchLabPrompt(question, '出典未確認', lens, level, '2026-12-09');

test('five research lenses and five depths produce evidence-aware prompts', () => {
  for (const lens of ['compare', 'theory', 'engineering', 'observation', 'history']) {
    for (let level = 1; level <= 5; level += 1) {
      const result = prompt(lens, level);
      assert.match(result, /相関を因果と断定しない/);
      assert.match(result, /架空の資料やDOIを出さない/);
      assert.match(result, /実在・原典確認済みの学術論文だけ/);
      assert.ok(result.includes('Lv.' + level));
    }
  }
});
test('empty question or unknown mode or level does not generate', () => {
  assert.equal(prompt('compare', 3, '  '), '');
  assert.equal(prompt('unknown', 3), '');
  assert.equal(prompt('compare', 6), '');
});
const panel = {
  dataset: { chartId: 'WX.test' },
  querySelector: (selector) =>
    selector === 'h4'
      ? { textContent: '気温 ｜ ℃ ｜ 日別' }
      : { textContent: '最高気温 / 最低気温' },
};
test('chart context preserves title and distinguishes settings from actual values', () => {
  const result = sandbox.paperResearchChartContext(panel);
  assert.match(result.question, /^気温の変動/);
  assert.match(result.context, /WX.test/);
  assert.match(result.context, /最高気温/);
  assert.match(result.context, /描画条件との一致未確認/);
  assert.match(result.context, /観測値・地点・原典URLは未転送/);
});
test('missing chart identity is rejected', () => {
  assert.equal(sandbox.paperResearchChartContext({ ...panel, dataset: {} }), null);
});

const sourceEntry = {
  type: '技術報告書',
  title: '架空のテスト資料',
  publisher: '',
  date: '',
  url: 'https://example.org/test',
  scope: '未確認',
  claim: 'テスト用の主張',
  limitations: '原典未確認',
};
const note = {
  version: 1,
  question: '研究上の問い',
  context: '',
  findings: [],
  unknowns: ['未確認事項'],
  nextSteps: ['原典を確認する'],
  sources: [sourceEntry],
};
const parseNote = (value) => sandbox.paperResearchParseNote(JSON.stringify(value));
test('nine source types and five coverage categories stay distinct', () => {
  for (const type of [
    '査読論文',
    'プレプリント',
    '学術レビュー',
    '技術報告書',
    '特許公報',
    '白書・統計資料',
    '法令・技術基準',
    '事故調査報告書',
    'その他',
  ]) {
    for (const scope of ['全文', '抄録', '書誌情報', '部分閲覧', '未確認']) {
      const result = parseNote({ ...note, sources: [{ ...sourceEntry, type, scope }] });
      assert.equal(result.sources[0].type, type);
      assert.equal(result.sources[0].scope, scope);
    }
  }
});
test('research notes reject unsupported versions, unsafe URLs, and invalid evidence', () => {
  assert.throws(() => parseNote({ ...note, version: 2 }));
  assert.throws(() => parseNote({ ...note, question: ' ' }));
  assert.throws(() => parseNote({ ...note, findings: [''] }));
  assert.throws(() => parseNote({ ...note, sources: Array(11).fill(sourceEntry) }));
  for (const url of ['javascript:alert(1)', 'data:text/html,evil', 'https://user:pass@example.org']) {
    assert.throws(() => parseNote({ ...note, sources: [{ ...sourceEntry, url }] }));
  }
  assert.throws(() => parseNote({ ...note, sources: [{ ...sourceEntry, scope: 'verified' }] }));
  assert.throws(() => sandbox.paperResearchParseNote('x'.repeat(64001)));
});
test('notes can contain zero sources and preserve uncertainty', () => {
  const result = parseNote({ ...note, sources: [] });
  assert.equal(result.sources.length, 0);
  assert.equal(result.unknowns[0], note.unknowns[0]);
  assert.equal(parseNote(note).sources[0].scope, '未確認');
});
test('research note format is distinct from the legacy paper import code', () => {
  assert.match(prompt('compare', 3), /別のJSONコードブロック/);
  assert.match(prompt('compare', 3), /既存論文登録コードとは混ぜない/);
});
