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
    /^(?:const (?:legacyBaseCommon|baseCommon|MODES)=|function (?:gen|studyCommon|studySourceRule|sp40CleanPrompt|modeInstruction)\().*$/gm,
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
      opts: { visual: fixture.visual ?? true },
      v15: { modes: fixture.modes ?? ['standard'] },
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
  };
  const omitMode = fixture.omitMode ? '\nmodeInstruction = () => "";' : '';
  return vm.runInNewContext(definitions + omitMode + '\nreturnPrompt = gen();', context);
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
    id: 'den',
    name: '電験二種・一次',
    subject: '電力',
    year: '令和6年度',
    scope: 'den|電力|2024',
    q: 1,
    mode: 'web',
  },
  {
    id: 'polA',
    name: '公害防止管理者・大気',
    subject: 'ばいじん・粉じん特論',
    year: '令和8年度',
    scope: 'polA|ばいじん・粉じん特論|2026',
    q: 1,
    mode: 'web',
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

test('Ver.7.0.10 prompt preserves live selection, source policy and registration contract', () => {
  for (const fixture of fixtures) {
    const prompt = generate(fixture);
    assert.match(prompt, /Ver\.7\.0\.10/);
    assert.doesNotMatch(prompt, /実ファイルへのリンクを回答に付ける|HTMLファイルを実際に作成/);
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
    assert.ok(prompt.includes('"kind":"exam"'));
    assert.ok(prompt.includes('"kind":"reference"'));
    assert.ok(prompt.includes('一部省略'));
    assert.ok(prompt.includes('全選択肢を必ず1肢1枚'));
    assert.ok(prompt.includes('①〜⑤から選べ等の解答指示は省く'));
    assert.ok(!prompt.includes('共通設問の原文、肢番号'));
    assert.ok(prompt.includes('その記述自体の「正しい／誤り」と短い根拠'));
    assert.ok(prompt.includes('空のrowsの出力'));
    assert.ok(prompt.includes('知識体系マップ'));
    assert.ok(prompt.includes(String.raw`文中は \(...\)、独立した数式は \[...\]`));
    assert.ok(prompt.includes(String.raw`\\(\\frac{a}{b}\\)`));
    assert.ok(prompt.includes('芋づる式展開'));
    assert.ok(prompt.includes('同一資格の類似過去問'));
    assert.ok(prompt.includes('異なる資格の類似過去問'));
    assert.ok(!prompt.includes('Portal動的差し込み領域'));
    assert.ok(prompt.includes('科目別設定は内容の重点のみを追加できる'));
    assert.ok(!prompt.includes('最重要・必須暗記・注意・訂正'));
    assert.ok(!prompt.includes('背景不透明度：12.5%'));
    assert.ok(prompt.includes('選択学習モード：\n基本解説・選択肢・計算・正答照合'));
    assert.ok(prompt.includes('追加設定：\n科目固有の重点：対象論点'));
    assert.ok(prompt.includes('【写真・図解重視】'));
    assert.ok(!prompt.includes('SCOPE_VALUE'));
    assert.ok(!/\{\{[^}]+\}\}/.test(prompt));
    const packet = JSON.parse(prompt.match(/STUDY_PORTAL_META (\{[^\n]+\})/)[1]);
    assert.equal(packet.scope, fixture.scope);
    assert.equal(packet.rows[0].q, fixture.q);
  }
  assert.ok(generate(fixtures.find(({ id }) => id === 'pe2')).includes('技術士二次の番号規則'));
  assert.ok(!generate(fixtures[0]).includes('技術士二次の番号規則'));
});

test('saved subject settings remain subordinate to the common contract', () => {
  const prompt = generate(fixtures[1], '利用者の科目別設定');
  assert.ok(prompt.includes('利用者の科目別設定'));
  assert.ok(prompt.includes('共通仕様・照合ゲートに従属'));
  assert.ok(prompt.includes('回答先はチャット本文のみ'));
});

test('the dynamic gate omits unset reference and mode fields', () => {
  const prompt = generate({ ...fixtures[0], official: '', reference: '', omitMode: true });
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

test('the pre-card-update Ver.7.0.10 default migrates in every mode without changing user settings', () => {
  const current = vm.runInNewContext(definitions + '\nbaseCommon');
  const archived = current
    .replace(
      /重要数値・公式・定義・成立条件・混同事項の自力復習用カード。大問ごとに[^\n]+/,
      '重要数値・公式・定義・成立条件・混同事項の自力復習用カード。最大5件。',
    )
    .replace('{"difficulty":"基礎","q":"問い"', '{"q":"問い"');
  const shipped = process.env.STUDY_V7010_COMMON;
  if (shipped) assert.equal(archived, fs.readFileSync(shipped, 'utf8'));
  assert.equal(archived.length, 16784);
  const custom = '改' + archived.slice(1);
  assert.equal(
    vm.runInNewContext(definitions + '\nstudyCommon()', { state: { common: custom } }),
    custom,
  );
  const modes = vm.runInNewContext(definitions + '\nMODES');
  for (const [mode] of modes) {
    for (const fixture of fixtures) {
      const options = { ...fixture, modes: [mode] };
      const prompt = generate({ ...options, common: archived }, '科目別の利用者設定');
      assert.equal(prompt, generate(options, '科目別の利用者設定'));
      assert.match(prompt, /大問ごとに15問を目安に最大30問/);
      assert.doesNotMatch(prompt, /自力復習用カード。最大5件。/);
      assert.match(prompt, /科目別の利用者設定/);
    }
  }
});

test('old output instructions do not escape through saved settings', () => {
  const old =
    '熱収支を重点解説\nHTML教材を別添する\n最終照合・品質確認を表示\n品質上の注記を付ける';
  for (const prompt of [generate(fixtures[0], old), generate({ ...fixtures[0], common: old })]) {
    assert.match(prompt, /熱収支を重点解説/);
    assert.doesNotMatch(prompt, /HTML教材|品質確認を表示|注記を付ける/);
    assert.match(prompt, /事前照合ゲートが停止した場合は、登録コードそのものを出力しない/);
    assert.match(prompt, /登録行の後に追加説明を書かない/);
  }
});

test('a customized common prompt of the old default length is preserved', () => {
  for (const length of [24877, 30019, 34483, 35006, 35064, 38622, 38886, 16087]) {
    const common = '独自設定'.padEnd(length, '文');
    assert.equal(
      vm.runInNewContext(definitions + '\nstudyCommon()', { state: { common } }),
      common,
    );
  }
});

test('all seven modes require structured lessons and galleries with the visual option off', () => {
  const modes = vm.runInNewContext(definitions + '\nMODES');
  assert.equal(modes.length, 7);
  for (const [mode, , instruction] of modes) {
    for (const fixture of fixtures) {
      const prompt = generate({ ...fixture, modes: [mode], visual: false });
      assert.doesNotMatch(
        prompt,
        /HTML教材|HTMLプレビュー|<style|<script|sp-lesson|sp-gallery|回答末尾で、元問題|未達理由を明示|専用描画/,
      );
      for (const rule of [
        '正しい／誤り＋決め手となる理由',
        '変わる桁・不等号・境界',
        '誤答に誘う取り違えと見抜く手掛かり',
        '条件が変わったらどうなるか',
        '一度に一条件だけ変え',
        '全体構成図・断面図・内部構造図・動作の時系列図',
        '正誤対比図',
        '方式の比較図、現象図、施工写真、不具合事例',
        '原則4〜6点ずつ',
        '関連設備→原理→法令・実務',
        '短い思い出し問題を3問',
        '回答先はチャット本文のみ',
        'HTMLの生成・出力を禁止する',
        '最終照合・品質確認は内部だけで行い、品質上の注記も含めて回答には一切出さない',
        '全解説・全選択肢・資格横断過去問・画像・図解・用語集をこの返信に直接掲載する',
        '画像を直接示せない場合は、矢印・記号・改行',
        '正誤・根拠・適用条件',
        '添付ファイル、別画面、Canvas、プレビュー、ダウンロード',
        '一つの段落は一つの論点を扱う',
        '定義は必要十分な長さ',
        '比較表。共通点・相違点・使い分け',
        '因果図・順序図・判断フロー',
        '模式図・断面図・系統図',
        '独立した表示数式、記号・単位、成立条件と限界、導出・代入・結果・検算',
        '問題原文と法令引用は、引用部分をそのまま保ち',
        '構造化後の掲載箇所を項目単位で突き合わせる',
        '模式図や生成画像を実物写真の枚数に含めない',
        instruction,
        '該当する正文の解説直近に積極掲載する',
        '1問あたり異なる内容の確認済み参考画像を原則40枚以上、標準40〜50枚（上限なし）',
        '主要テーマごとにも10枚以上を目安',
        '実物写真を原則12枚以上、目標16〜20枚',
        '自作の専門図解は、図が有用な問題で1問あたり原則20点以上、目標24〜30点とする',
        '自作図・生成画像・公式図版・模式図・グラフは実物写真に数えない',
        '実際の論点に対応する解説の直近に分散する',
        '原典リンクだけ、空白枠は別画像として計上しない',
        '枚数不足なら異なる検索語・公式資料・メーカー資料等を追加調査して補う',
        '枚数と不足理由は内部に留める',
        'ネイティブ画像ギャラリーを優先',
        '画像ごとに出典とキャプションを添える',
        '問題ごとに実物写真・その他参考画像の重複除外後の枚数と目標を照合し',
        '表示未検証だけを理由に正常な画像を省略したり一律リンク化したりしない',
        '空白画像枠・破損画像・プレースホルダー・ダミー画像の出力は禁止',
        '信頼できる別出典を原則1回再試行',
        '取得可能性不明・権利不明・破損が解消しない画像だけを除外',
        '確認済み原典へのリンクと独自の模式図',
        '画像取得失敗・描画未検証だけを理由に、照合済み教材本文・全選択肢解説・登録コードの出力を停止しない',
        '全資格・全モード共通',
      ])
        assert.ok(prompt.includes(rule), rule);
      assert.doesNotMatch(prompt, /取得確認できた画像を必要最小限|枚数より取得可能性/);
      if (mode === 'cross')
        assert.match(prompt, /上記08・09の問題形式（本文・全選択肢・条件・図表/);
    }
  }
});

// Supply the exported baseCommon from the pre-upgrade HTML for release verification.
for (const [version, file, length] of [
  ['6.6', process.env.STUDY_V66_COMMON, 23001],
  ['6.7', process.env.STUDY_V67_COMMON, 25417],
  ['7.0', process.env.STUDY_V70_COMMON, 23331],
  ['7.0.1', process.env.STUDY_V701_COMMON, 24227],
  ['7.0.2', process.env.STUDY_V702_COMMON, 24877],
  ['7.0.3', process.env.STUDY_V703_COMMON, 24909],
  ['7.0.4 (initial)', process.env.STUDY_V704_INITIAL_COMMON, 25606],
  ['7.0.4 (final)', process.env.STUDY_V704_FINAL_COMMON, 28645],
  ['7.0.5', process.env.STUDY_V705_COMMON, 30019],
  ['7.0.6 (expanded)', process.env.STUDY_V706_EXPANDED_COMMON, 35006],
  ['7.0.6 (candidate)', process.env.STUDY_V706_CANDIDATE_COMMON, 35064],
  ['7.0.6 (original)', process.env.STUDY_V706_COMMON, 34483],
  ['7.0.9', process.env.STUDY_V709_COMMON, 16087],
  ['7.0.8', process.env.STUDY_V708_COMMON, 38886],
  ['7.0.7', process.env.STUDY_V707_COMMON, 38622],
]) {
  if (!file) continue;
  test(`the shipped Ver.${version} default migrates but a one-character edit survives`, () => {
    const old = fs.readFileSync(file, 'utf8');
    assert.equal(old.length, length);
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
