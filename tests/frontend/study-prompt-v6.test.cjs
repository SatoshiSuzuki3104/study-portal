const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(
  path.join(__dirname, '../../技術資格 Study Portal Ver.2.6.html'),
  'utf8',
);
const definitions = [
  ...html.match(
    /^(?:const (?:legacyBaseCommon|baseCommon)=|function (?:gen|studyCommon|studySourceRule|sp40CleanPrompt)\().*$/gm,
  ),
  html.match(/^function isPreviousStudyDefault\([\s\S]*?^}/m)[0],
  html.match(/^function preflightRule\([\s\S]*?^}/m)[0],
].join('\n');

function generate(fixture, extra = '') {
  const key = fixture.id + '|' + fixture.subject;
  const context = {
    state: {
      common: fixture.common,
      prompts: extra ? { [key]: extra } : {},
      opts: { visual: true },
    },
    qual: () => ({ id: fixture.id, n: fixture.name }),
    sub: () => ({ n: fixture.subject, focus: '対象論点' }),
    subjectKey: () => key,
    yearText: () => fixture.year,
    genreScope: () => fixture.scope,
    printedQuestion: () => fixture.q,
    fireLocal: () => false,
    localMaterial: () => null,
    officialLink: () => [fixture.official ?? 'https://example.org/official'],
    link: () => [fixture.reference ?? 'https://example.org/reference'],
    studySourceMode: () => fixture.mode,
    modeInstruction: () => fixture.studyMode ?? '標準',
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

test('Ver.6.7 prompt preserves live selection, source policy and registration contract', () => {
  for (const fixture of fixtures) {
    const prompt = generate(fixture);
    assert.match(prompt, /Ver\.6\.7/);
    assert.ok(
      prompt.includes(
        `資格=${fixture.name}\n／科目=${fixture.subject}\n／年度・回次=${fixture.year}\n／scope=${fixture.scope}`,
      ),
    );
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
    assert.ok(prompt.includes('マーカー不透明度24%'));
    assert.ok(prompt.includes('背景不透明度：100%'));
    assert.ok(prompt.includes('第3.10節'));
    assert.ok(prompt.includes('第3.12節'));
    assert.ok(prompt.includes('二回目以降も専門用語を表示するたびに青色識別'));
    assert.ok(prompt.includes('初出定義率100%'));
    assert.ok(prompt.includes('背景マーカー代替'));
    assert.ok(prompt.includes('色付き識別代替'));
    assert.ok(prompt.includes('色表示未対応'));
    assert.ok(prompt.includes('表示率100%を保証しない'));
    assert.ok(prompt.includes('文字実幅連動・固定矩形禁止'));
    assert.ok(prompt.includes('getComputedTextLength()'));
    assert.ok(prompt.includes('0.5 CSS px'));
    assert.ok(prompt.includes('未達事項は最終照合欄で一度だけ明示'));
    assert.ok(!prompt.includes('閲覧可能なHTML教材を生成し、開けることを確認してリンクを提示する'));
    assert.ok(prompt.includes('font-size:1.08em'));
    assert.ok(prompt.includes('box-decoration-break:clone'));
    assert.ok(prompt.includes('赤＝注意、青＝理解、紫＝発展、緑＝正解'));
    assert.ok(prompt.includes('単に重要・頻出・暗記対象という理由で赤にしない'));
    assert.ok(prompt.includes('マーカー同士を連結しない'));
    assert.ok(prompt.includes('誤りを生じさせている文字・語句・数値だけを深い赤'));
    assert.ok(!prompt.includes('最重要・必須暗記・注意・訂正'));
    assert.ok(!prompt.includes('背景不透明度：12.5%'));
    assert.ok(prompt.includes('選択学習モード：\n標準'));
    assert.ok(prompt.includes('追加設定：\n科目固有の重点：対象論点'));
    assert.ok(prompt.includes('【写真・図解重視】'));
    for (const color of ['#B91C1C', '#1E40AF', '#6B21A8', '#166534']) {
      assert.ok(prompt.includes(color));
    }
    assert.ok(!prompt.includes('SCOPE_VALUE'));
    assert.ok(!/\{\{[^}]+\}\}/.test(prompt));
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

test('the dynamic gate omits unset reference and mode fields', () => {
  const prompt = generate({ ...fixtures[0], official: '', reference: '', studyMode: '' });
  const gate = prompt.split('### 0.2 問題資料の取得')[0];
  for (const label of ['公式過去問・公開資料：', '問題・解説参照先：', '選択学習モード：']) {
    assert.ok(!gate.includes(label));
  }
});

test('custom common settings are kept after the template update', () => {
  const prompt = generate({ ...fixtures[0], common: '利用者の共通設定' });
  assert.ok(prompt.includes('利用者の共通設定'));
  assert.ok(prompt.includes('共通仕様・照合ゲートに従属'));
});

test('marker fallbacks preserve term priority and distinguish unverified rendering', () => {
  const prompt = generate(fixtures[0]);
  assert.match(
    prompt,
    /第1優先：方式A・B・C.*第2優先：第1優先が使用できない場合.*第3優先：背景ハイライトも利用できない場合.*第4優先：色付き表示そのものが不可能な場合/s,
  );
  for (const rule of [
    '28. 全専門用語の青色識別・初出定義・全重要文のマーカー適用',
    '単なる同義語の反復は定義として扱わない',
    '欠落・はみ出し',
    '装飾合否と教材内容合否を別々に記録',
    '定義から派生する用語',
    '青色識別は未達',
    '実表示未検証',
    '.sp-term { color:#1E40AF; }',
    'box-decoration-break:clone',
  ])
    assert.ok(prompt.includes(rule), rule);
});

test('a customized common prompt of the old default length is preserved', () => {
  const common = '独自設定'.padEnd(23001, '文');
  assert.equal(vm.runInNewContext(definitions + '\nstudyCommon()', { state: { common } }), common);
});

// Supply the exported baseCommon from the pre-upgrade HTML for release verification.
if (process.env.STUDY_V66_COMMON) {
  test('the shipped Ver.6.6 default migrates but a one-character edit survives', () => {
    const old = fs.readFileSync(process.env.STUDY_V66_COMMON, 'utf8');
    assert.equal(old.length, 23001);
    const edited = '改' + old.slice(1);
    for (const fixture of fixtures) {
      assert.equal(generate({ ...fixture, common: old }), generate(fixture));
      assert.equal(
        vm.runInNewContext(definitions + '\nstudyCommon()', { state: { common: edited } }),
        edited,
      );
    }
  });
}
