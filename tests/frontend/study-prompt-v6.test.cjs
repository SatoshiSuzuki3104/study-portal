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
  html.match(/^const studyGalleryExample=`[\s\S]*?^<\\\/script>`;/m)[0],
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

test('Ver.7.0.8 prompt preserves live selection, source policy and registration contract', () => {
  for (const fixture of fixtures) {
    const prompt = generate(fixture);
    assert.match(prompt, /Ver\.7\.0\.8/);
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
    assert.ok(prompt.includes('空のrowsの出力'));
    assert.ok(prompt.includes('知識体系マップ'));
    assert.ok(prompt.includes('芋づる式展開'));
    assert.ok(prompt.includes('同一資格の類似過去問'));
    assert.ok(prompt.includes('異なる資格の類似過去問'));
    assert.ok(prompt.includes('通常本文の108%'));
    assert.ok(prompt.includes('110%'));
    assert.ok(prompt.includes('マーカー不透明度24%'));
    assert.ok(prompt.includes('背景不透明度：専門用語の青バッジのみ75%'));
    assert.ok(prompt.includes('第3.10節'));
    assert.ok(prompt.includes('第3.12節'));
    assert.ok(prompt.includes('3.10.1-A 専用描画領域の分割・強制使用規則'));
    assert.ok(prompt.includes('各選択肢・小問・詳細解説の単位ごとに独立したR領域を構築する'));
    assert.ok(prompt.includes('途中から通常表示へ戻してはならない'));
    assert.ok(prompt.includes('margin-inline-end:0.3em'));
    assert.ok(prompt.includes('蛍光マーカーと最重要語句の左右余白0は変更しない'));
    assert.ok(prompt.includes('rgba(30, 64, 175, 0.75)'));
    assert.ok(prompt.includes('白#FFFFFFの文字は不透明度100%'));
    assert.ok(prompt.includes('要素全体へのopacity指定は禁止'));
    assert.ok(prompt.includes('青の蛍光マーカーは従来の24%'));
    assert.ok(prompt.includes('❌ 誤り：'));
    assert.ok(prompt.includes('⭕ 訂正：'));
    assert.ok(prompt.includes('正しい訂正箇所だけを深い緑で部分強調する'));
    assert.ok(prompt.includes('初出定義率100%'));
    assert.ok(prompt.includes('マーカーが最終文字レイアウトの各行の左右端に一致する'));
    assert.ok(prompt.includes('0.5 CSS px'));
    assert.ok(!prompt.includes('Portal動的差し込み領域'));
    assert.ok(prompt.includes('科目別設定は内容の重点のみを追加できる'));
    assert.ok(prompt.includes('最重要語句だけ108%'));
    assert.ok(prompt.includes('フォント読込み後と画面幅変更後に再計測する'));
    assert.ok(prompt.includes('赤＝注意、青＝理解、紫＝発展、緑＝正解'));
    assert.ok(prompt.includes('単に重要・頻出・暗記対象という理由で赤にしない'));
    assert.ok(prompt.includes('マーカー同士を連結しない'));
    assert.ok(prompt.includes('誤りを生じさせている文字・語句・数値だけを深い赤'));
    assert.ok(!prompt.includes('最重要・必須暗記・注意・訂正'));
    assert.ok(!prompt.includes('背景不透明度：12.5%'));
    assert.ok(prompt.includes('選択学習モード：\n基本解説・選択肢・計算・正答照合'));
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
  assert.ok(generate(fixtures.find(({ id }) => id === 'pe2')).includes('技術士二次の番号規則'));
  assert.ok(!generate(fixtures[0]).includes('技術士二次の番号規則'));
});

test('saved subject settings remain subordinate to the common contract', () => {
  const prompt = generate(fixtures[1], '利用者の科目別設定');
  assert.ok(prompt.includes('利用者の科目別設定'));
  assert.ok(prompt.includes('共通仕様・照合ゲートに従属'));
  assert.ok(prompt.includes('通常本文の108%'));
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

test('rendering limitations never block verified learning or registration', () => {
  for (const fixture of fixtures) {
    const prompt = generate(fixture);
    assert.doesNotMatch(prompt, /描画ゲート|装飾仕様未達・教材出力停止|両ゲート/);
    for (const rule of [
      '装飾の検証可否にかかわらず教材を開始する',
      '専用描画機能が使用可能な項目は必ずRで描画し、実表示未検証だけを理由に通常表示に変更しない',
      'どの描画経路でも、機能制約または修復不能な描画エラーにより実教材を渡せない場合だけ、該当項目をUとして可読な通常本文で補完する',
      '事前照合ゲートが停止した場合は、登録コードそのものを出力しない',
      '装飾の未達・未検証だけを理由に登録コードを抑止しない',
      '事前照合の不一致は第0.4節で停止',
      'マーカーは用語バッジの前後で区切り',
      '再出時も青色背景は必須',
      '未確認を100%達成と記録しない',
    ])
      assert.ok(prompt.includes(rule), rule);
  }
});

test('dedicated rendering is constructed and checked for each explanation before publication', () => {
  for (const fixture of fixtures) {
    const prompt = generate(fixture);
    for (const rule of [
      '通常の枠・カード・文字色指定を専用描画領域として扱ったことを検知した場合は、その項目を出力する前にRで再構築する',
      'A. 構築検査（専用機能が利用できる場合は全項目必須）',
      'マーカー要素数が0なら不合格。専門用語があるのに青背景要素数が0なら不合格。',
      '独立領域の数を対象解説単位数と照合する',
      'B. 実表示検証（実際の出力先を観測できる場合）',
      'Aの合格をBの合格と称したりしない',
      '実表示を観測できないだけならAを省略せずRで教材を続ける',
    ])
      assert.ok(prompt.includes(rule), rule);
  }
});

test('Embedded HTML preview carries all styled lessons when chat cannot render them', () => {
  const prompt = generate(fixtures[0]);
  for (const rule of [
    '同じ回答内に埋め込めるHTMLプレビュー',
    '別添HTML、ダウンロードリンク、別画面への誘導は出力しない',
    'HTML教材には照合済みの全解説を収録する',
    '独立した section.sp-lesson',
    '前回の回答を描画し直す依頼では、照合済みの同じ問題と解説を使って',
    'チャットの最後に第8章の形式で1回だけ出力する',
  ])
    assert.ok(prompt.includes(rule), rule);

  const [html, css] = [...prompt.matchAll(/```(?:html|css)\n([\s\S]+?)\n```/g)].map(
    ([, content]) => content,
  );
  assert.equal((html.match(/<section class="sp-lesson">/g) ?? []).length, 2);
  for (const color of ['red', 'blue', 'purple', 'green']) {
    assert.ok(html.includes(`class="sp-mark sp-${color}"`));
    assert.ok(css.includes(`.sp-${color} { --sp-ink:rgba(`));
  }
  assert.match(css, /background-size:100% calc\(var\(--sp-base\) \* \.40\)/);
  assert.match(css, /box-decoration-break:clone/);
});

test('a customized common prompt of the old default length is preserved', () => {
  for (const length of [24877, 30019, 34483, 35006, 35064, 38622]) {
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
      for (const rule of [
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
        '1問あたり異なる内容の確認済み参考画像を原則25枚以上、標準25〜35枚（上限なし）',
        '主要テーマごとにも10枚以上を目安',
        '実物写真を原則10枚以上、目標12〜18枚',
        '自作の専門図解は、図が有用な問題で1問あたり原則10点以上、目標12〜16点とする',
        '自作図・生成画像・公式図版・模式図・グラフは実物写真に数えない',
        '実際の論点に対応する解説の直近に分散する',
        '原典リンクだけ、空白枠は別画像として計上しない',
        '枚数不足なら異なる検索語・公式資料・メーカー資料等を追加調査して補う',
        '実物写真数・その他画像数・合計・未達理由を明示する',
        '画像が学習上有用でない論点には枚数を課さない',
        '問題ごとに実物写真・その他参考画像の重複除外後の枚数と目標を照合し',
        'クリック／タップで拡大、左右スワイプ／矢印で切替',
        '現在位置と総件数、画像ごとの出典とキャプション',
        'ネイティブ画像ギャラリーを優先',
        '第3.10.1-B節の回答内の埋め込みHTMLプレビュー',
        '<dialog class="sp-lightbox"',
        '</script>',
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
