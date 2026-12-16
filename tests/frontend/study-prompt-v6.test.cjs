const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(
  path.join(__dirname, '../../技術資格 Study Portal Ver.2.6.html'),
  'utf8',
);
const definitions = html
  .split('\n')
  .filter((line) =>
    /^(const (legacyBaseCommon|baseCommon)=|function (gen|preflightRule|studySourceRule)\(\)|function sp40CleanPrompt\()/.test(
      line,
    ),
  )
  .join('\n');

function generate(fixture, extra = '') {
  const key = fixture.id + '|' + fixture.subject;
  const context = {
    state: { prompts: extra ? { [key]: extra } : {}, opts: {} },
    qual: () => ({ id: fixture.id, n: fixture.name }),
    sub: () => ({ n: fixture.subject, focus: '対象論点' }),
    subjectKey: () => key,
    yearText: () => fixture.year,
    genreScope: () => fixture.scope,
    printedQuestion: () => fixture.q,
    fireLocal: () => false,
    localMaterial: () => null,
    officialLink: () => ['https://example.org/official'],
    link: () => ['https://example.org/reference'],
    studySourceMode: () => fixture.mode,
    modeInstruction: () => '標準',
  };
  return vm.runInNewContext(definitions + '\nreturnPrompt = gen();', context);
}

const fixtures = [
  {
    id: 'met',
    name: '気象予報士',
    subject: '学科専門',
    year: '第65回',
    scope: 'met|学科専門|65',
    q: 8,
    mode: 'web',
  },
  {
    id: 'arch',
    name: '一級建築士',
    subject: '計画',
    year: '令和3年度',
    scope: 'arch|計画|2021',
    q: 12,
    mode: 'attachment',
  },
  {
    id: 'pe2',
    name: '技術士第二次',
    subject: '必須Ⅰ',
    year: '令和6年度',
    scope: 'pe2|必須Ⅰ|2024',
    q: 2,
    mode: 'web',
  },
];

test('Ver.6.0 prompt preserves live selection, source policy and registration contract', () => {
  for (const fixture of fixtures) {
    const prompt = generate(fixture);
    assert.match(prompt, /Ver\.6\.0/);
    assert.ok(prompt.includes('scope=' + fixture.scope));
    assert.ok(prompt.includes('選択問=' + fixture.q));
    assert.ok(prompt.includes(fixture.mode === 'web' ? '公開資料優先' : '添付優先'));
    assert.ok(prompt.includes('https://example.org/official'));
    assert.ok(prompt.includes('https://example.org/reference'));
    assert.ok(prompt.includes('事前照合で停止'));
    assert.ok(prompt.includes('学習解説・ここから回答'));
    assert.ok(prompt.includes('空のrowsの出力'));
    assert.ok(prompt.includes('知識体系マップ'));
    assert.ok(prompt.includes('芋づる式展開'));
    assert.ok(prompt.includes('同一資格の類似過去問'));
    assert.ok(prompt.includes('異なる資格の類似過去問'));
    assert.ok(prompt.includes('通常本文の108%'));
    assert.ok(prompt.includes('110%'));
    assert.ok(prompt.includes('マーカー不透明度：24%'));
    assert.ok(prompt.includes('背景不透明度：12.5%'));
    for (const color of ['#B91C1C', '#1E40AF', '#6B21A8', '#166534']) {
      assert.ok(prompt.includes(color));
    }
    assert.ok(!prompt.includes('SCOPE_VALUE'));
    assert.ok(!prompt.includes('{{問番号}}'));
    const packet = JSON.parse(prompt.match(/STUDY_PORTAL_META (\{[^\n]+\})/)[1]);
    assert.equal(packet.scope, fixture.scope);
    assert.equal(packet.rows[0].q, fixture.q);
  }
  assert.ok(generate(fixtures[2]).includes('技術士二次の番号規則'));
  assert.ok(!generate(fixtures[0]).includes('技術士二次の番号規則'));
});

test('saved subject settings remain subordinate to the common contract', () => {
  const prompt = generate(fixtures[1], '利用者の科目別設定');
  assert.ok(prompt.includes('利用者の科目別設定'));
  assert.ok(prompt.includes('共通仕様・照合ゲートに従属'));
  assert.ok(prompt.includes('通常本文の108%'));
});
