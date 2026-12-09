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
