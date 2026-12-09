const PAPER_FIELDS = {
  自然科学: [
    '宇宙物理学',
    '天文学',
    '惑星科学',
    '物理学',
    '量子力学',
    '相対性理論',
    '素粒子物理学',
    '原子核物理学',
    '数学',
    '統計学',
    '化学',
    '地球科学',
    '地質学',
    '気象学',
    '気候科学',
    '海洋科学',
  ],
  '生命科学・医学': [
    '生命科学',
    '分子生物学',
    '遺伝学',
    '進化生物学',
    '微生物学',
    '人体・生理学',
    '医学',
    '薬学',
    '栄養学',
    '老化科学',
    '脳科学',
    '心理学',
  ],
  '工学・技術': [
    '電気電子工学',
    '機械工学',
    '航空宇宙工学',
    '材料科学',
    '金属工学',
    '半導体工学',
    'ロボット工学',
    '制御工学',
    '情報科学',
    '人工知能',
    '通信工学',
    '原子力工学',
    'エネルギー工学',
    '建築学',
    '都市工学',
    '土木工学',
    '環境工学',
    '水処理工学',
    '農学',
    '食品科学',
  ],
  '人文・社会科学': [
    '哲学',
    '倫理学',
    '歴史学',
    '考古学',
    '文化人類学',
    '宗教学',
    '経済学',
    '金融工学',
    '社会学',
    '政治学',
    '法学',
    '教育学',
    '言語学',
    '認知科学',
  ],
};
('use strict');
// Additive, account-scoped JSON. Independent IDs for events, tombstones for deletions.
function normalizePaperStudy(x) {
  let o = sp32Map(x);
  return {
    ...o,
    items: sp32Map(o.items),
    fields: sp32Map(o.fields),
    events: sp32Map(o.events),
    aliases: sp32Map(o.aliases),
    reviews: sp32Map(o.reviews),
  };
}
function paperData() {
  return (state.paperStudy = normalizePaperStudy(state.paperStudy));
}
const paperText = (x, n = 500) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
const paperNorm = (x) =>
  paperText(x, 1000).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const paperList = (x, n = 40, len = 150) =>
  Array.isArray(x)
    ? [
        ...new Set(
          x
            .filter((v) => typeof v === 'string')
            .map((v) => paperText(v, len))
            .filter(Boolean),
        ),
      ].slice(0, n)
    : [];
const paperId = () => sp32Id();
function paperDoi(v) {
  let d = paperNorm(v)
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//, '')
    .replace(/^doi:\s*/, '');
  return /^10\.\d{4,9}\/[^\s]+$/.test(d) ? d : '';
}
function paperArxiv(v) {
  let d = paperNorm(v)
    .replace(/^https?:\/\/arxiv\.org\/(?:abs|pdf)\//, '')
    .replace(/^arxiv:\s*/, '')
    .replace(/\.pdf$/, '')
    .replace(/v\d+$/, '');
  return /^(?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})$/.test(d) ? d : '';
}
function paperUrl(v) {
  try {
    let u = new URL(v);
    if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) return '';
    return u.href;
  } catch (_) {
    return '';
  }
}
function paperUrlKey(v) {
  let url = paperUrl(v);
  if (!url) return '';
  let u = new URL(url);
  u.hash = '';
  for (const k of [...u.searchParams.keys()])
    if (/^utm_|^(fbclid|gclid)$/i.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href.replace(/\/$/, '');
}
function paperIdentity(r) {
  return {
    doi: paperDoi(r.doi),
    arxiv: paperArxiv(r.arxivId),
    url: paperUrlKey(r.url),
    title: paperNorm(r.title),
    authors: paperList(r.authors).map(paperNorm).join('|'),
    year: Number(r.year) || 0,
  };
}
function paperSame(a, b) {
  let x = paperIdentity(a),
    y = paperIdentity(b);
  if (x.doi && y.doi && x.doi === y.doi) return true;
  if (x.arxiv && y.arxiv && x.arxiv === y.arxiv) return true;
  if (x.doi && y.doi && x.doi !== y.doi) return false;
  if (x.arxiv && y.arxiv && x.arxiv !== y.arxiv) return false;
  if (x.url && y.url && x.url === y.url) return true;
  return !!(
    x.title &&
    x.title === y.title &&
    x.authors &&
    x.authors === y.authors &&
    x.year &&
    x.year === y.year
  );
}
function paperStableId(r) {
  let x = paperIdentity(r),
    v = x.doi
      ? 'doi:' + x.doi
      : x.arxiv
        ? 'arxiv:' + x.arxiv
        : x.url
          ? 'url:' + x.url
          : 'title:' + JSON.stringify([x.title, x.authors, x.year]);
  return 'p:' + encodeURIComponent(v);
}
function paperRows() {
  return Object.entries(paperData().items).filter(
    ([id, r]) => r && !r.deleted && typeof r.title === 'string',
  );
}
function paperFields() {
  let out = {};
  for (const [cat, arr] of Object.entries(PAPER_FIELDS))
    for (const name of arr) out[name] = { name, category: cat };
  for (const [id, f] of Object.entries(paperData().fields))
    if (f && typeof f.name === 'string') out[id] = { ...out[id], ...f };
  for (const [, r] of paperRows())
    for (const f of paperList(r.fields))
      if (!Object.hasOwn(out, f)) out[f] = { name: f, category: '関連・独自分野' };
  return out;
}
function paperFieldLabel(id) {
  return paperFields()[id]?.name || id;
}
function paperFieldId(name) {
  let f = paperText(name, 80);
  return (
    Object.entries(paperFields()).find(
      ([id, v]) => id === f || paperNorm(v.name) === paperNorm(f),
    )?.[0] || f
  );
}
function paperValidKey(x) {
  return x && !['__proto__', 'constructor', 'prototype'].includes(x);
}
let paperSelected = '',
  paperLimit = 40,
  paperCardIndex = 0,
  paperCardShown = false,
  paperMode = false,
  paperLastAccount = null;
try {
  paperMode = sessionStorage.getItem('sp34.mode') === 'paper';
} catch (_) {}
function paperGetSelected() {
  return paperData().items[paperSelected] && !paperData().items[paperSelected].deleted
    ? paperData().items[paperSelected]
    : null;
}
function paperSave() {
  persist();
  window.portalDB?.flush?.().catch(() => {});
  paperRender();
}
function paperEvent(kind, id, more = {}) {
  let x = paperData();
  x.events[paperId()] = { kind, id, time: new Date().toISOString(), date: todayJST(), ...more };
}
function paperFieldOptions() {
  let root = $('paperField'),
    old = root.value || 'all',
    fs = paperFields(),
    used = new Set(paperRows().flatMap(([, r]) => r.fields || [])),
    by = Object.create(null);
  for (const [id, f] of Object.entries(fs)) {
    if (!paperValidKey(id)) continue;
    let group = f.favorite
      ? '★ お気に入り'
      : used.has(id)
        ? '登録済み分野'
        : f.category || '独自分野';
    (by[group] ??= []).push([id, f.name]);
  }
  root.replaceChildren(new Option('すべての学問分野', 'all'));
  for (const [group, rows] of Object.entries(by).sort(
    (a, b) =>
      Number(b[0].startsWith('★')) - Number(a[0].startsWith('★')) ||
      Number(b[0] === '登録済み分野') - Number(a[0] === '登録済み分野'),
  )) {
    let g = document.createElement('optgroup');
    g.label = group;
    for (const [id, name] of rows) g.append(new Option(name, id));
    root.append(g);
  }
  root.value = [...root.options].some((x) => x.value === old) ? old : 'all';
}
window.paperResetInputs = () => {
  paperSelected = '';
  paperCardIndex = 0;
  paperCardShown = false;
  for (let id of [
    'paperPacket',
    'paperUrl',
    'paperPrompt',
    'paperSearch',
    'paperKeyword',
    'paperCondition',
    'paperExclude',
    'paperImportStatus',
  ]) {
    let e = $(id);
    if ('value' in e) e.value = '';
    else e.textContent = '';
  }
  try {
    sessionStorage.removeItem('sp34.paperSelected');
  } catch (_) {}
  if (paperMode) paperRender();
};
function paperSetMode(on) {
  paperMode = on;
  try {
    sessionStorage.setItem('sp34.mode', on ? 'paper' : 'qual');
  } catch (_) {}
  document.body.classList.toggle('paper-mode', on);
  $('paperPane').hidden = !on;
  for (const [id, active] of [
    ['modePaper', on],
    ['modeQual', !on],
  ]) {
    $(id).classList.toggle('primary', active);
    $(id).setAttribute('aria-pressed', String(active));
  }
  if (on) paperRender();
}
$('modePaper').onclick = () => {
  paperSetMode(true);
  window.scrollTo(0, 0);
};
$('modeQual').onclick = () => {
  paperSetMode(false);
  window.scrollTo(0, 0);
};
function paperFieldEdit(mode) {
  let x = paperData(),
    id = $('paperField').value,
    name = paperText($('paperFieldName').value, 80),
    category = paperText($('paperCategory').value, 80) || '独自分野',
    old = paperFields()[id];
  if (mode === 'add') {
    if (
      !name ||
      !paperValidKey(name) ||
      paperFieldId(name) !== name ||
      Object.hasOwn(paperFields(), name)
    )
      return toast('分野名が空欄または重複しています');
    id = paperId();
    x.fields[id] = { name, category };
  } else {
    if (id === 'all' || !old) return toast('分野を選択してください');
    if (mode === 'fav') x.fields[id] = { ...old, favorite: !old.favorite };
    else {
      if (
        !name ||
        Object.entries(paperFields()).some(
          ([k, v]) => k !== id && paperNorm(v.name) === paperNorm(name),
        )
      )
        return toast('分野名が空欄または重複しています');
      x.fields[id] = { ...old, name, category };
    }
  }
  $('paperFieldName').value = '';
  paperSave();
  $('paperField').value = id;
  paperRender();
}
$('paperFieldAdd').onclick = () => paperFieldEdit('add');
$('paperFieldRename').onclick = () => paperFieldEdit('rename');
$('paperFieldFav').onclick = () => paperFieldEdit('fav');
function paperKeywords(r) {
  let aliases = paperData().aliases;
  return [
    ...new Set(
      paperList(r.keywords, 80).map((k) => {
        let n = paperNorm(k),
          seen = new Set();
        while (aliases[n]?.to && !seen.has(n)) {
          seen.add(n);
          n = paperNorm(aliases[n].to);
        }
        return n;
      }),
    ),
  ];
}
function paperAlias(remove = false) {
  let a = paperNorm($('paperAliasFrom').value),
    b = paperText($('paperAliasTo').value, 150),
    bn = paperNorm(b);
  if (!paperValidKey(a) || (!remove && (!paperValidKey(bn) || a === bn)))
    return toast('統合元と統合先を確認してください');
  let x = paperData();
  if (!remove) {
    let z = bn,
      seen = new Set([a]);
    while (z) {
      if (seen.has(z)) return toast('循環する統合はできません');
      seen.add(z);
      z = paperNorm(x.aliases[z]?.to);
    }
  }
  x.aliases[a] = remove ? { to: null } : { to: b };
  paperSave();
}
$('paperAliasSave').onclick = () => paperAlias();
$('paperAliasRemove').onclick = () => paperAlias(true);
function paperFiltered() {
  let field = $('paperField').value,
    status = $('paperStatus').value,
    query = paperNorm($('paperSearch').value),
    type = $('paperType').value,
    year = $('paperYear').value,
    diff = $('paperDifficulty').value;
  let rows = paperRows().filter(([id, r]) => {
    if (field !== 'all' && !r.fields?.includes(field)) return false;
    if (
      (type && r.type !== type) ||
      (year && String(r.year) !== year) ||
      (diff && String(r.difficulty) !== diff)
    )
      return false;
    let has = !!r.explanations && Object.keys(r.explanations).length > 0,
      level = r.level || 0;
    if (
      (status === 'unexplained' && has) ||
      (status === 'explained' && !has) ||
      (status === 'unlearned' && level >= 3) ||
      (status === 'learned' && level < 3) ||
      (status === 'fav' && !r.favorite) ||
      (status === 'due' && !paperDue(id, r))
    )
      return false;
    return (
      !query ||
      paperNorm(
        [
          r.title,
          r.titleJa,
          r.doi,
          r.arxivId,
          r.genre,
          r.topic,
          ...(r.authors || []),
          ...(r.keywords || []),
          ...paperKeywords(r),
        ].join(' '),
      ).includes(query)
    );
  });
  let sort = $('paperSort').value;
  return rows.sort((a, b) =>
    sort === 'year'
      ? (b[1].year || 0) - (a[1].year || 0)
      : sort === 'old'
        ? (a[1].year || 0) - (b[1].year || 0)
        : sort === 'importance'
          ? (b[1].importance || 0) - (a[1].importance || 0)
          : sort === 'views'
            ? paperViews(a[0]) - paperViews(b[0])
            : String(b[1].created).localeCompare(String(a[1].created)),
  );
}
function paperViews(id) {
  return Object.values(paperData().events).filter((e) => e.id === id && e.kind === 'view').length;
}
function paperDue(id, r) {
  let ev = Object.values(paperData().events)
    .filter((e) => e.id === id && ['view', 'review', 'learn'].includes(e.kind))
    .sort((a, b) => String(b.time).localeCompare(String(a.time)))[0];
  return (
    Object.keys(r.explanations || {}).length > 0 && (!ev || sp32Diff(todayJST(), ev.date) >= 7)
  );
}
const paperModes = {
  新規探索: '既存の論文・テーマと重複せず新しい専門知識を優先',
  深掘り探索: '選択論文・キーワードの理論、実験、解析手法をさらに掘り下げる',
  ランダム探索: '著名論文・既習領域に偏らない未登録論文を選ぶ',
  横断探索: '異分野の共通原理・数学・機器・研究手法と接続理由',
  前提知識探索: '基礎理論、総説、歴史的論文、学習順序',
  実用化探索: '製品・企業・設備・医療・公共インフラ。直接実用、共通原理、将来可能性を区別',
  研究史探索: '理論、発見、後続研究、現在の課題を時系列で',
  '対立・反論探索': '追試、反証、再現性、限界、根拠の強さ',
  セレンディピティ探索: '登録知識と意外な異分野の関係、接続根拠',
  研究のその後: '後続研究、現在の評価、技術進歩、実用化',
};
const paperVerify =
  '実際にウェブ検索し、原典・著者・発表年・掲載誌・DOIまたはarXiv等を照合。タイトルだけで内容を推測しない。オープンアクセス優先。原著・総説・査読・プレプリント・技術報告を区別し、撤回・訂正・研究倫理問題を確認できる範囲で明示。全文未確認なら範囲を明記。架空の論文・URL・DOI・引用・研究結果は禁止。歴史的研究も対象。分野に応じ arXiv、J-STAGE、CiNii、PubMed/PMC、NASA ADS、Crossref、OpenAlex、Semantic Scholar、大学・学会・出版社の原典を使う。';
function paperSchema(mode, exploration = '') {
  return `17 Study Portal登録コード：確認済みだけを1行の有効なJSONで出力。コードブロックの冒頭は STUDY_PORTAL_PAPER_META 。会話URLは生成しない。${mode === 'explain' ? '対象論文1件のみ、指定idを維持して登録。' : '候補論文だけをrowsに格納し、既存論文を繰り返さない。'}\nSTUDY_PORTAL_PAPER_META ${JSON.stringify({ version: 1, mode, field: $('paperField').value === 'all' ? 'all' : paperFieldLabel($('paperField').value), exploration: mode === 'discover' ? '探索方式' : '', rows: [{ id: mode === 'explain' ? paperSelected : '', title: '確認済み原題', titleJa: '日本語タイトル', authors: [], year: 2024, journal: '', doi: '', arxivId: '', url: 'https://原典', fullTextUrl: '', type: '原著論文', reviewStatus: '', genre: '', topic: '', keywords: [], relatedFields: [], summary: '', interest: '', prerequisites: [], difficulty: 3, importance: 5, applications: [], relatedTopics: [], parents: paperSelected && mode === 'discover' && !['新規探索', 'ランダム探索'].includes(exploration) ? [paperSelected] : [], cards: [{ q: '', a: '', hint: '' }], relations: [{ target: '既存論文IDまたはキーワード', type: '共通原理', reason: '関係の根拠' }] }] })}\n例の値は使用せず、確認した値だけ。未知の値は空欄。論文の登録・解説生成だけで利用者の学習完了としない。`;
}
function paperContext() {
  let r = paperGetSelected(),
    field = $('paperField').value,
    kw = paperNorm($('paperKeyword').value);
  let all = paperRows(),
    rank = all
      .map(([id, r]) => ({
        id,
        r,
        score:
          (field === 'all' || r.fields?.includes(field) ? 2 : 0) +
          (kw && paperKeywords(r).some((x) => x.includes(kw)) ? 4 : 0) +
          (id === paperSelected ? 10 : 0),
      }))
      .sort((a, b) => b.score - a.score || String(b.r.created).localeCompare(String(a.r.created)));
  return JSON.stringify({
    field: field === 'all' ? '全分野' : paperFieldLabel(field),
    selected: r
      ? { id: paperSelected, title: r.title, doi: r.doi, url: r.url, keywords: r.keywords }
      : null,
    keyword: $('paperKeyword').value,
    known: rank.slice(0, 60).map(({ id, r }) => ({
      id,
      title: r.title,
      doi: r.doi,
      arxivId: r.arxivId,
      keywords: paperList(r.keywords, 6),
      unexplained: !Object.keys(r.explanations || {}).length,
    })),
    otherIdentifiers: rank.slice(60, 460).map(({ r }) => r.doi || r.arxivId || r.url),
    registeredCount: all.length,
    condition: $('paperCondition').value,
    exclude: $('paperExclude').value,
  });
}
function paperShowPrompt(t) {
  $('paperPrompt').value = t;
  $('paperPromptBox').open = true;
  copyGenreText(t);
}

const PAPER_DAILY_TOPICS = [
  [
    [
      '気象学',
      '大気の川',
      'atmospheric rivers extreme precipitation',
      '水蒸気輸送は集中豪雨をどう引き起こすのか？',
    ],
    [
      '気候科学',
      '雲の放射フィードバック',
      'cloud radiative feedback',
      '雲は温暖化を強めるのか弱めるのか？',
    ],
    [
      '海洋科学',
      '海洋熱波',
      'marine heatwaves ocean circulation',
      '海洋の異常高温は生態系と気象にどう影響するのか？',
    ],
    [
      '地球科学',
      '地震前後の地殻変動',
      'geodetic crustal deformation earthquake',
      '衛星測位で地下の断層運動を推定できるのか？',
    ],
  ],
  [
    [
      '電気電子工学',
      '系統形成インバータ',
      'grid-forming inverter stability',
      '再生可能エネルギー主体の系統を安定させられるのか？',
    ],
    [
      'エネルギー工学',
      '長時間エネルギー貯蔵',
      'long duration energy storage',
      '数日間の電力不足をどう補うのか？',
    ],
    [
      '半導体工学',
      '窒化ガリウムパワー素子',
      'GaN power device reliability',
      '電力変換の損失と故障をどこまで抑えられるのか？',
    ],
    [
      '制御工学',
      '電力系統の仮想慣性',
      'synthetic inertia frequency control',
      '回転機が少ない系統の周波数をどう保つのか？',
    ],
  ],
  [
    [
      '材料科学',
      'ペロブスカイト太陽電池',
      'perovskite solar cell stability',
      '高効率と耐久性は両立できるのか？',
    ],
    [
      '金属工学',
      '高エントロピー合金',
      'high entropy alloy fatigue',
      '多元素合金で疲労や腐食を抑えられるのか？',
    ],
    [
      '化学',
      '固体電解質界面',
      'solid electrolyte interface ion transport',
      '固体電池の界面が性能を左右するのはなぜか？',
    ],
    [
      '材料科学',
      '自己修復材料',
      'self healing materials durability',
      '損傷を自ら修復する材料を実用化できるのか？',
    ],
  ],
  [
    [
      '天文学',
      '系外惑星の大気分光',
      'exoplanet atmospheric spectroscopy',
      '遠い惑星の大気から何が分かるのか？',
    ],
    [
      '宇宙物理学',
      '重力波と中性子星',
      'gravitational waves neutron star equation of state',
      '重力波から超高密度物質を調べられるのか？',
    ],
    [
      '惑星科学',
      '氷衛星の地下海',
      'icy moon subsurface ocean',
      '地表の観測から地下の海を推定できるのか？',
    ],
    [
      '天文学',
      '銀河の形成と進化',
      'early galaxy formation spectroscopy',
      '初期宇宙の銀河はどのように成長したのか？',
    ],
  ],
  [
    [
      '水処理工学',
      'PFAS分解技術',
      'PFAS destruction water treatment',
      '難分解性物質をどう分解・除去するのか？',
    ],
    [
      '環境工学',
      '下水からの資源回収',
      'wastewater nutrient recovery',
      '下水からリンや窒素を再利用できるのか？',
    ],
    [
      '水処理工学',
      '膜ファウリング',
      'membrane fouling wastewater treatment',
      'ろ過膜の目詰まりをどう予測・抑制するのか？',
    ],
    [
      '環境工学',
      'マイクロプラスチック測定',
      'microplastics detection spectroscopy',
      '微小な粒子の量や材質をどの程度正確に測れるのか？',
    ],
  ],
  [
    [
      '脳科学',
      '脳の予測符号化',
      'predictive coding neuroscience',
      '脳は予測と感覚のずれをどう利用するのか？',
    ],
    [
      '生命科学',
      '空間トランスクリプトミクス',
      'spatial transcriptomics tissue',
      '組織内の遺伝子発現を位置とともに調べられるのか？',
    ],
    [
      '老化科学',
      '細胞老化の指標',
      'cellular senescence biomarkers',
      '細胞の老化をどう測定するのか？',
    ],
    [
      '微生物学',
      '微生物群集の相互作用',
      'microbial community interactions',
      '異なる微生物はどのように共存するのか？',
    ],
  ],
  [
    [
      '人工知能',
      '物理情報ニューラルネットワーク',
      'physics informed neural networks validation',
      '物理法則を組み込むと未知の現象を予測できるのか？',
    ],
    [
      '情報科学',
      '科学機械学習の不確実性',
      'scientific machine learning uncertainty quantification',
      'AIの科学的予測をどこまで信頼できるのか？',
    ],
    [
      'ロボット工学',
      'ソフトロボット',
      'soft robotics sensing control',
      '柔らかい機械をどう精密に制御するのか？',
    ],
    [
      '通信工学',
      '非地上系ネットワーク',
      'non terrestrial networks satellite communication',
      '衛星と地上通信をどう統合するのか？',
    ],
  ],
  [
    [
      '建築学',
      '建物の免震・制振',
      'seismic isolation structural resilience',
      '地震時の建物の揺れをどこまで低減できるのか？',
    ],
    [
      '土木工学',
      '橋梁の構造ヘルスモニタリング',
      'bridge structural health monitoring',
      '振動から橋の劣化を検出できるのか？',
    ],
    [
      '都市工学',
      '都市のヒートアイランド',
      'urban heat island mitigation',
      '都市設計は暑熱リスクをどう変えるのか？',
    ],
    [
      '機械工学',
      '回転機械の異常診断',
      'rotating machinery fault diagnosis vibration',
      '振動や音から故障の兆候を見つけられるのか？',
    ],
  ],
  [
    [
      '数学',
      '最適輸送理論',
      'optimal transport scientific applications',
      '分布間の違いをどう数学的に測るのか？',
    ],
    [
      '統計学',
      '因果推論と観測データ',
      'causal inference observational data',
      '相関と因果をどう区別するのか？',
    ],
    [
      '物理学',
      '非平衡熱力学',
      'nonequilibrium thermodynamics fluctuation',
      '平衡から外れた系の変化をどう記述するのか？',
    ],
    [
      '量子力学',
      '量子誤り訂正',
      'quantum error correction logical qubits',
      'ノイズのある量子計算をどう安定させるのか？',
    ],
  ],
  [
    [
      '経済学',
      '電力市場の価格形成',
      'electricity market price formation renewables',
      '再エネ導入は価格変動をどう変えるのか？',
    ],
    [
      '教育学',
      '間隔反復学習',
      'spaced practice retention learning',
      '復習の間隔は記憶保持をどう変えるのか？',
    ],
    [
      '考古学',
      '古環境の復元',
      'archaeology palaeoenvironment reconstruction',
      '遺跡の試料から過去の環境をどう復元するのか？',
    ],
    [
      '社会学',
      '技術導入と社会的受容',
      'technology adoption social acceptance',
      '新技術が社会に普及する条件は何か？',
    ],
  ],
];
// Curated research keywords; each row is discipline + three real concepts (intro to advanced).
const PAPER_DISCOVERY_FIELDS = [
  [
    [
      "気象学",
      "大気境界層",
      "潜在渦度",
      "メソ対流系",
      "気温逆転",
      "大気潮汐",
      "渦位反転"
    ],
    [
      "気候科学",
      "気候感度",
      "エアロゾル間接効果",
      "気候ティッピングポイント",
      "放射強制力",
      "炭素循環フィードバック",
      "気候モデルアンサンブル"
    ],
    [
      "海洋物理学",
      "熱塩循環",
      "ロスビー波",
      "海洋混合層",
      "エクマン輸送",
      "沿岸湧昇",
      "深層水形成"
    ],
    [
      "水文学",
      "流出解析",
      "蒸発散",
      "流域水収支",
      "地下水涵養",
      "単位図法",
      "水文モデル同化"
    ],
    [
      "地震学",
      "震源メカニズム",
      "地震波トモグラフィ",
      "スロー地震",
      "地震波速度",
      "強震動予測",
      "地震モーメントテンソル"
    ],
    [
      "火山学",
      "マグマ溜まり",
      "火砕流",
      "火山性微動",
      "溶岩粘性",
      "火山ガス観測",
      "マグマ脱ガス"
    ],
    [
      "地質学",
      "堆積相",
      "プレート境界",
      "変成相",
      "不整合",
      "堆積盆地解析",
      "地質年代測定"
    ],
    [
      "地球化学",
      "安定同位体",
      "元素分配係数",
      "風化反応",
      "鉱物溶解",
      "放射起源同位体",
      "微量元素地球化学"
    ],
    [
      "測地学",
      "GNSS測位",
      "干渉SAR",
      "重力異常",
      "水準測量",
      "衛星重力観測",
      "地殻変動逆解析"
    ],
    [
      "雪氷学",
      "氷床質量収支",
      "積雪変態",
      "永久凍土融解",
      "雪崩",
      "海氷密接度",
      "氷河流動モデル"
    ]
  ],
  [
    [
      "電力工学",
      "無効電力補償",
      "過渡安定度",
      "保護リレー協調",
      "送電損失",
      "潮流計算",
      "電圧安定度"
    ],
    [
      "電気機器工学",
      "同期電動機",
      "誘導機等価回路",
      "永久磁石同期機",
      "変圧器励磁電流",
      "電動機トルクリップル",
      "磁界有限要素解析"
    ],
    [
      "パワーエレクトロニクス",
      "PWM制御",
      "共振型コンバータ",
      "マルチレベルインバータ",
      "整流回路",
      "ソフトスイッチング",
      "モデル予測電流制御"
    ],
    [
      "高電圧工学",
      "部分放電",
      "絶縁協調",
      "雷インパルス",
      "誘電分極",
      "トラッキング破壊",
      "空間電荷測定"
    ],
    [
      "電池工学",
      "充放電劣化",
      "リチウム析出",
      "電池管理システム",
      "電池内部抵抗",
      "電気化学インピーダンス",
      "多孔質電極モデル"
    ],
    [
      "エネルギー工学",
      "熱エネルギー貯蔵",
      "水素製造",
      "需給調整",
      "熱機関効率",
      "電解水素製造効率",
      "セクターカップリング"
    ],
    [
      "原子力工学",
      "中性子拡散",
      "崩壊熱",
      "受動安全系",
      "核分裂連鎖反応",
      "臨界熱流束",
      "原子炉燃焼計算"
    ],
    [
      "再生可能エネルギー",
      "風車後流",
      "太陽光発電出力予測",
      "地熱貯留層",
      "風況評価",
      "太陽電池最大電力点追従",
      "洋上風力浮体動揺"
    ],
    [
      "電磁気学",
      "表皮効果",
      "磁気ヒステリシス",
      "電磁波散乱",
      "電磁誘導",
      "導波管モード",
      "散乱行列"
    ],
    [
      "照明工学",
      "演色性",
      "グレア評価",
      "昼光利用",
      "照度",
      "光束維持率",
      "非視覚的光作用"
    ]
  ],
  [
    [
      "材料科学",
      "結晶粒界",
      "転位運動",
      "析出強化",
      "結晶構造",
      "破壊靱性",
      "クリープ変形"
    ],
    [
      "無機化学",
      "配位子場",
      "錯体形成",
      "固体イオン伝導",
      "酸化還元反応",
      "結晶場分裂",
      "金属有機構造体"
    ],
    [
      "有機化学",
      "立体選択性",
      "光レドックス触媒",
      "有機半導体",
      "官能基",
      "不斉合成",
      "有機光触媒反応機構"
    ],
    [
      "物理化学",
      "化学平衡",
      "反応速度論",
      "遷移状態理論",
      "化学ポテンシャル",
      "活量係数",
      "非断熱反応"
    ],
    [
      "分析化学",
      "液体クロマトグラフィ",
      "質量分析",
      "ラマン分光",
      "吸光光度法",
      "核磁気共鳴分光",
      "高分解能質量分析"
    ],
    [
      "高分子科学",
      "ガラス転移",
      "架橋構造",
      "高分子相分離",
      "粘弾性",
      "分子量分布",
      "高分子レオロジー"
    ],
    [
      "触媒科学",
      "活性点",
      "触媒失活",
      "電極触媒",
      "吸着等温線",
      "触媒選択性",
      "オペランド分光"
    ],
    [
      "腐食科学",
      "不動態皮膜",
      "孔食",
      "応力腐食割れ",
      "ガルバニック腐食",
      "腐食電位",
      "水素脆化"
    ],
    [
      "セラミックス工学",
      "焼結",
      "酸素空孔",
      "圧電材料",
      "熱膨張係数",
      "セラミック粒成長",
      "固体酸化物電解セル"
    ],
    [
      "ナノ科学",
      "量子ドット",
      "表面プラズモン",
      "二次元材料",
      "走査型プローブ顕微鏡",
      "ナノ粒子凝集",
      "量子閉じ込め"
    ]
  ],
  [
    [
      "恒星物理学",
      "恒星進化",
      "恒星核合成",
      "恒星振動",
      "恒星スペクトル",
      "ヘルツシュプルング・ラッセル図",
      "星震学"
    ],
    [
      "銀河天文学",
      "銀河回転曲線",
      "星形成率",
      "銀河団内ガス",
      "銀河形態",
      "銀河金属量",
      "銀河フィードバック"
    ],
    [
      "宇宙論",
      "宇宙背景放射",
      "バリオン音響振動",
      "暗黒エネルギー",
      "宇宙膨張",
      "重力レンズ",
      "宇宙論的構造形成"
    ],
    [
      "惑星科学",
      "惑星大気散逸",
      "惑星移動",
      "原始惑星系円盤",
      "惑星のアルベド",
      "潮汐固定",
      "惑星内部構造推定"
    ],
    [
      "太陽物理学",
      "太陽黒点",
      "コロナ質量放出",
      "磁気再結合",
      "太陽風",
      "コロナ加熱",
      "磁気流体波"
    ],
    [
      "高エネルギー天文学",
      "パルサー",
      "降着円盤",
      "ガンマ線バースト",
      "X線連星",
      "シンクロトロン放射",
      "ブラックホールシャドウ"
    ],
    [
      "電波天文学",
      "21cm線",
      "電波干渉計",
      "高速電波バースト",
      "電波望遠鏡",
      "パルサー分散測定",
      "開口合成"
    ],
    [
      "宇宙工学",
      "軌道遷移",
      "姿勢制御",
      "宇宙機熱設計",
      "ケプラー軌道",
      "ランデブー誘導",
      "宇宙機推進系"
    ],
    [
      "宇宙気象学",
      "地磁気嵐",
      "電離圏擾乱",
      "放射線帯",
      "太陽フレア",
      "オーロラ電流系",
      "磁気圏サブストーム"
    ],
    [
      "天体観測技術",
      "補償光学",
      "測光",
      "分光赤方偏移",
      "天体位置測定",
      "CCD雑音",
      "極限等級評価"
    ]
  ],
  [
    [
      "水処理工学",
      "活性汚泥法",
      "硝化脱窒",
      "オゾン処理",
      "生物化学的酸素要求量",
      "膜分離活性汚泥法",
      "嫌気性アンモニア酸化"
    ],
    [
      "上水道工学",
      "凝集沈殿",
      "急速ろ過",
      "残留塩素",
      "水道管摩擦損失",
      "紫外線消毒",
      "配水管網最適化"
    ],
    [
      "下水道工学",
      "嫌気性消化",
      "合流式下水道越流水",
      "汚泥脱水",
      "下水流入負荷",
      "リン除去",
      "下水処理プロセスモデル"
    ],
    [
      "環境化学",
      "環境中の有機汚染物質",
      "化学酸素要求量",
      "難分解性有機物",
      "分配係数",
      "環境残留性",
      "生物蓄積モデル"
    ],
    [
      "大気環境学",
      "光化学オキシダント",
      "二次有機エアロゾル",
      "粒子状物質発生源解析",
      "大気拡散",
      "乾性沈着",
      "化学輸送モデル"
    ],
    [
      "廃棄物工学",
      "ごみ焼却炉",
      "排ガス処理",
      "焼却灰資源化",
      "廃棄物発熱量",
      "排ガス脱硝",
      "焼却炉燃焼制御"
    ],
    [
      "資源工学",
      "都市鉱山",
      "希土類分離",
      "資源循環",
      "選鉱",
      "湿式製錬",
      "クリティカルメタル供給リスク"
    ],
    [
      "生態工学",
      "人工湿地",
      "生態系サービス",
      "生態系復元",
      "緑地連結性",
      "河川自然再生",
      "生態ネットワーク設計"
    ],
    [
      "土壌科学",
      "土壌有機炭素",
      "陽イオン交換容量",
      "土壌水分特性",
      "土壌粒径分布",
      "土壌呼吸",
      "不飽和浸透流"
    ],
    [
      "環境評価",
      "ライフサイクル評価",
      "環境リスク評価",
      "物質フロー分析",
      "カーボンフットプリント",
      "環境影響評価",
      "産業連関環境分析"
    ]
  ],
  [
    [
      "分子生物学",
      "遺伝子発現制御",
      "RNA干渉",
      "CRISPR遺伝子編集",
      "DNA複製",
      "転写因子結合",
      "クロマチンアクセシビリティ"
    ],
    [
      "細胞生物学",
      "オートファジー",
      "細胞膜輸送",
      "細胞内シグナル伝達",
      "細胞周期",
      "細胞接着",
      "オルガネラ接触部位"
    ],
    [
      "生化学",
      "酵素反応速度",
      "酸化的リン酸化",
      "タンパク質折り畳み",
      "ATP合成",
      "代謝フラックス",
      "タンパク質構造予測"
    ],
    [
      "遺伝学",
      "連鎖不平衡",
      "エピジェネティクス",
      "ポリジェニックリスクスコア",
      "メンデル遺伝",
      "ゲノムワイド関連解析",
      "集団遺伝構造"
    ],
    [
      "免疫学",
      "抗原提示",
      "免疫記憶",
      "免疫チェックポイント",
      "抗体",
      "補体活性化",
      "T細胞受容体レパートリー"
    ],
    [
      "神経科学",
      "シナプス可塑性",
      "神経振動",
      "神経回路モデリング",
      "活動電位",
      "長期増強",
      "神経集団符号化"
    ],
    [
      "微生物学",
      "バイオフィルム",
      "クオラムセンシング",
      "微生物代謝ネットワーク",
      "微生物増殖曲線",
      "水平遺伝子伝達",
      "メタゲノム解析"
    ],
    [
      "植物科学",
      "光合成電子伝達",
      "気孔制御",
      "植物ホルモン",
      "葉緑体",
      "炭素固定経路",
      "根圏シグナル伝達"
    ],
    [
      "生態学",
      "食物網",
      "個体群動態",
      "生態的ニッチ",
      "種多様性",
      "生息地分断",
      "メタ個体群モデル"
    ],
    [
      "進化生物学",
      "遺伝的浮動",
      "自然選択",
      "系統推定",
      "遺伝的変異",
      "適応放散",
      "分子進化速度"
    ]
  ],
  [
    [
      "機械学習",
      "決定木",
      "表現学習",
      "分布外汎化",
      "線形回帰",
      "アンサンブル学習",
      "自己教師あり学習"
    ],
    [
      "計算機科学",
      "計算量理論",
      "並行処理",
      "分散合意",
      "アルゴリズム設計",
      "キャッシュ整合性",
      "形式検証"
    ],
    [
      "データベース工学",
      "トランザクション分離",
      "クエリ最適化",
      "ベクトル索引",
      "関係データモデル",
      "多版同時実行制御",
      "分散トランザクション"
    ],
    [
      "情報セキュリティ",
      "公開鍵暗号",
      "ゼロ知識証明",
      "差分プライバシー",
      "ハッシュ関数",
      "認証プロトコル",
      "耐量子暗号"
    ],
    [
      "通信工学",
      "直交周波数分割多重",
      "チャネル推定",
      "誤り訂正符号",
      "変調方式",
      "MIMO通信",
      "無線チャネル容量"
    ],
    [
      "信号処理",
      "フーリエ変換",
      "ウェーブレット変換",
      "適応フィルタ",
      "サンプリング定理",
      "スペクトル推定",
      "圧縮センシング"
    ],
    [
      "制御工学",
      "状態空間表現",
      "モデル予測制御",
      "ロバスト制御",
      "PID制御",
      "カルマンフィルタ",
      "非線形オブザーバ"
    ],
    [
      "ロボット工学",
      "逆運動学",
      "SLAM",
      "力覚制御",
      "ロボット座標変換",
      "経路計画",
      "協調マルチロボット"
    ],
    [
      "計算科学",
      "有限要素法",
      "モンテカルロ法",
      "マルチグリッド法",
      "数値積分",
      "有限体積法",
      "領域分割法"
    ],
    [
      "人間情報学",
      "認知負荷",
      "視線計測",
      "ヒューマンコンピュータインタラクション",
      "ユーザビリティ評価",
      "操作時間モデル",
      "アクセシビリティ工学"
    ]
  ],
  [
    [
      "構造工学",
      "座屈",
      "塑性ヒンジ",
      "非線形時刻歴解析",
      "応力ひずみ関係",
      "構造減衰",
      "破壊力学的耐震評価"
    ],
    [
      "建築環境工学",
      "熱橋",
      "結露解析",
      "自然換気",
      "日射取得",
      "室内空気質",
      "建物エネルギーシミュレーション"
    ],
    [
      "地盤工学",
      "圧密",
      "液状化",
      "地盤構造物相互作用",
      "支持力",
      "せん断強度",
      "動的地盤応答"
    ],
    [
      "橋梁工学",
      "疲労亀裂",
      "支承",
      "橋梁振動計測",
      "橋梁荷重",
      "腐食減肉",
      "デジタル画像相関"
    ],
    [
      "交通工学",
      "交通流理論",
      "信号制御",
      "交通需要推定",
      "飽和交通流率",
      "交通シミュレーション",
      "動的交通配分"
    ],
    [
      "流体工学",
      "境界層剥離",
      "乱流モデル",
      "キャビテーション",
      "レイノルズ数",
      "渦放出",
      "ラージエディシミュレーション"
    ],
    [
      "熱工学",
      "熱伝達",
      "ヒートポンプ",
      "沸騰熱伝達",
      "熱伝導",
      "熱交換器性能",
      "沸騰限界"
    ],
    [
      "機械力学",
      "固有振動",
      "回転軸の危険速度",
      "振動絶縁",
      "強制振動",
      "モード解析",
      "回転体不釣合い推定"
    ],
    [
      "製造工学",
      "切削力",
      "積層造形",
      "加工残留応力",
      "寸法公差",
      "工具摩耗",
      "工程能力指数"
    ],
    [
      "都市計画",
      "土地利用",
      "公共交通指向型開発",
      "都市形態",
      "用途地域",
      "都市密度",
      "都市アクセシビリティ分析"
    ]
  ],
  [
    [
      "解析学",
      "フーリエ級数",
      "弱解",
      "ソボレフ空間",
      "極限と連続性",
      "ルベーグ積分",
      "分布理論"
    ],
    [
      "線形代数学",
      "固有値分解",
      "特異値分解",
      "低ランク近似",
      "行列の階数",
      "直交射影",
      "ランダム行列理論"
    ],
    [
      "確率論",
      "マルコフ連鎖",
      "確率微分方程式",
      "大偏差原理",
      "条件付き確率",
      "伊藤積分",
      "マルチンゲール"
    ],
    [
      "統計学",
      "ベイズ推定",
      "階層モデル",
      "生存時間解析",
      "信頼区間",
      "欠測データ解析",
      "因果媒介分析"
    ],
    [
      "最適化理論",
      "凸最適化",
      "双対性",
      "確率的最適化",
      "勾配降下法",
      "ラグランジュ緩和",
      "分布ロバスト最適化"
    ],
    [
      "離散数学",
      "グラフ彩色",
      "ネットワークフロー",
      "組合せ最適化",
      "二部グラフ",
      "最短経路問題",
      "スペクトルグラフ理論"
    ],
    [
      "力学",
      "ハミルトン力学",
      "カオス力学",
      "多体系力学",
      "角運動量",
      "正準変換",
      "摂動論"
    ],
    [
      "熱統計物理学",
      "分配関数",
      "相転移",
      "繰り込み群",
      "エントロピー",
      "臨界指数",
      "非平衡揺動定理"
    ],
    [
      "量子物理学",
      "量子もつれ",
      "量子トンネル",
      "開放量子系",
      "波動関数",
      "密度演算子",
      "量子測定理論"
    ],
    [
      "素粒子物理学",
      "ニュートリノ振動",
      "ヒッグス機構",
      "量子色力学",
      "反粒子",
      "散乱断面積",
      "格子ゲージ理論"
    ]
  ],
  [
    [
      "経済学",
      "外部性",
      "情報の非対称性",
      "一般均衡",
      "需要供給曲線",
      "価格弾力性",
      "ゲーム理論的市場設計"
    ],
    [
      "経営工学",
      "待ち行列理論",
      "在庫最適化",
      "信頼性工学",
      "工程管理",
      "故障木解析",
      "離散事象シミュレーション"
    ],
    [
      "教育心理学",
      "検索練習",
      "転移学習",
      "メタ認知",
      "形成的評価",
      "自己調整学習",
      "認知診断モデル"
    ],
    [
      "認知科学",
      "ワーキングメモリ",
      "注意制御",
      "予測処理",
      "長期記憶",
      "知覚学習",
      "ベイズ的認知モデル"
    ],
    [
      "社会科学",
      "社会ネットワーク",
      "集合行動",
      "制度変化",
      "社会規範",
      "社会的拡散",
      "エージェントベース社会モデル"
    ],
    [
      "科学史",
      "科学革命",
      "技術移転",
      "計測標準の歴史",
      "科学計測史",
      "産業技術史",
      "科学知識の制度化"
    ],
    [
      "言語学",
      "音韻論",
      "統語解析",
      "言語類型論",
      "音素",
      "形態素解析",
      "コーパス言語学"
    ],
    [
      "考古学",
      "放射性炭素年代測定",
      "考古地磁気",
      "古代DNA",
      "層位学",
      "遺物産地推定",
      "考古学的ベイズ年代推定"
    ],
    [
      "地理学",
      "空間自己相関",
      "地理情報システム",
      "空間補間",
      "地形図",
      "地理的加重回帰",
      "リモートセンシング土地被覆分類"
    ],
    [
      "公衆衛生学",
      "感染症数理モデル",
      "疫学的交絡",
      "健康の社会的決定要因",
      "罹患率",
      "標準化死亡比",
      "多水準疫学モデル"
    ]
  ]
];
const PAPER_DAILY_DEPTHS = [
  ['入門', 3, '直感的な原理、身近な例、研究の面白さを図解。難しい式は必須ではない。'],
  ['大学基礎', 5, '前提知識、専門用語、基本式と単位、研究の背景と具体的な結果。'],
  ['専門技術者', 5, '主要な数式、仮定、実験装置、測定・解析手法、従来技術との比較、実務応用。'],
  ['大学院・研究者', 8, '理論の導出、モデルの仮定と境界条件、研究間比較、測定誤差、再現性、反証。'],
  [
    '研究最前線',
    10,
    '最新研究の対立仮説、未解決問題、系統的比較、再現性、研究計画と検証方法。提案と既存知見を区別。',
  ],
];

// Stable, inexpensive permutation: no network or storage writes.
function paperDiscoveryHash(value) {
  let h = 2166136261;
  for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function paperDiscoveryPool(group, index, level, learned) {
  const extra = PAPER_DISCOVERY_FIELDS[index].flatMap(([field, ...words]) =>
    words.map((keyword, position) => {
      const tier = position % 3;
      return [
      field, keyword, keyword,
      [
        keyword + 'の基本原理は何か？',
        keyword + 'はどのように測定・モデル化されるのか？',
        keyword + 'の現行研究の限界と検証課題は何か？',
      ][tier],
      tier + 1,
      ];
    })
  );
  const all = [...group.map(topic => [...topic, 2]), ...extra];
  const unseen = all.filter(t => !learned.has(paperNorm(t[1])));
  // Exclude known topics while the group has an unlearned candidate.
  const pool = unseen.length ? unseen : all;
  const target = level <= 2 ? 1 : level === 3 ? 2 : 3;
  // Topic depth is an editorial heuristic; explanation depth remains independent.
  const score = t => Math.abs(t[4] - target);
  return pool.sort((a, b) => score(a) - score(b) ||
    paperDiscoveryHash('research-v2:' + index + ':' + a[1]) -
    paperDiscoveryHash('research-v2:' + index + ':' + b[1]) ||
    a[1].localeCompare(b[1], 'ja'));
}
function paperDailyTopics(date, offset = 0, level = 3, learned = new Set()) {
  const day = Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
  const epoch = Math.floor(Date.parse('2026-12-09T00:00:00Z') / 86400000);
  if (!Number.isFinite(day)) return [];
  return PAPER_DAILY_TOPICS.map((group, index) => {
    const pool = paperDiscoveryPool(group, index, level, learned);
    // Sequential traversal of a stable shuffled permutation, not four-day repetition.
    const slot = ((day - epoch + offset) % pool.length + pool.length) % pool.length;
    return pool[slot];
  });
}
function paperDiscoveryLearned() {
  const known = new Set();
  for (const [, row] of paperRows()) {
    if ((row.level || 0) < 3) continue;
    for (const keyword of [...paperKeywords(row), row.topic, row.titleJa, row.title]) {
      if (typeof keyword === 'string' && keyword.trim()) known.add(paperNorm(keyword));
    }
  }
  return known;
}

function paperDailyPrompt(topic, level, date) {
  const [field, keyword, english, question] = topic;
  const [label, count, instruction] = PAPER_DAILY_DEPTHS[level - 1];
  const schema = paperSchema('discover', '新規探索')
    .replace(/"field":(?:"(?:[^"\\]|\\.)*")/, '"field":' + JSON.stringify(field))
    .replace('"exploration":"探索方式"', '"exploration":"今日の研究テーマ"');
  return `【論文探究・今日の研究テーマ】基準日（日本時間）：${date}。分野：${field}。キーワード：${keyword}${english !== keyword ? '（' + english + '）' : '（検索時に英語の専門用語・同義語も確認）'}。研究上の問い：${question}
探究レベル Lv.${level}（${label}）。候補は最大${count}件。直近12か月の公開論文を優先し、足りなければ36か月、さらに重要な基礎論文へ拡張して理由を示す。件数合わせは禁止。発表日・オンライン公開日・改訂日を区別し、査読済みとプレプリントを分ける。実検索できなければその旨を明示し、未確認の登録コードを出さない。
${paperVerify}
01 原題・日本語題 02 著者・掲載誌・発表年 03 DOI・原典・全文URL 04 超わかりやすい概要 05 面白さ 06 分かったこと 07 重要キーワード 08 関連分野 09 前提知識 10 難易度 11 応用 12 従来研究との差 13 新しい知識 14 次の研究 15 学習優先度 16 出典と確認範囲。
探究深度：${instruction} 図解・比較表・太字を活用し、重要箇所を🔴最重要・訂正、🔵誤り、🟡混同注意、🟢正しい知識、🟣横断・発展で識別。原図と独自模式図を区別し転載条件を守る。自治体電気職との関連が強い場合のみ実務への応用と★1～5。論文難易度と選択した探究深度は別。検索日と確認できた根拠を末尾に示す。
${schema}`;
}
function paperRenderDaily() {
  const date = todayJST();
  let panel = $('paperDailyResearch');
  if (panel?.dataset.date === date) return;
  if (!panel) {
    panel = document.createElement('section');
    panel.id = 'paperDailyResearch';
    panel.className = 'card';
    $('paperField').closest('.card').before(panel);
  }
  panel.dataset.date = date;
  panel.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = '今日の研究テーマ';
  const note = document.createElement('p');
  note.className = 'muted';
  note.textContent =
    '100分野の追加カタログから毎日10件提案。学習済みキーワードは未学習候補がある限り除外。最新論文はChatGPTで確認します。';
  const controls = document.createElement('div');
  controls.className = 'row';
  const label = document.createElement('label');
  label.textContent = '探究レベル ';
  const depth = document.createElement('select');
  depth.id = 'paperDailyDepth';
  for (const [index, entry] of PAPER_DAILY_DEPTHS.entries()) {
    depth.add(new Option('Lv.' + (index + 1) + ' ' + entry[0], String(index + 1)));
  }
  depth.value = '3';
  label.append(depth);
  const refresh = document.createElement('button');
  refresh.type = 'button';
  refresh.textContent = '別のテーマ';
  const detail = document.createElement('p');
  detail.className = 'muted';
  detail.setAttribute('role', 'status');
  const grid = document.createElement('div');
  grid.className = 'paper-grid';
  let offset = 0;
  const draw = () => {
    const entry = PAPER_DAILY_DEPTHS[Number(depth.value) - 1];
    detail.textContent = date + ' ｜ 論文候補 最大' + entry[1] + '件 ｜ ' + entry[2];
    grid.replaceChildren();
    for (const topic of paperDailyTopics(date, offset, Number(depth.value), paperDiscoveryLearned())) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'paper-item';
      const field = document.createElement('span');
      field.className = 'paper-meta';
      field.textContent = topic[0];
      const title = document.createElement('strong');
      title.className = 'paper-title';
      title.textContent = topic[1] + ' ↗';
      const question = document.createElement('span');
      question.className = 'paper-meta';
      question.textContent = topic[3];
      button.append(field, title, question);
      button.onclick = () => {
        const prompt = paperDailyPrompt(topic, Number(depth.value), date);
        // Keep the full prompt locally available even if the external URL prefill is unsupported.
        paperShowPrompt(prompt);
        const url = new URL('https://chatgpt.com/');
        url.searchParams.set('q', prompt);
        window.open(url.href, '_blank', 'noopener,noreferrer');
      };
      grid.append(button);
    }
  };
  depth.onchange = draw;
  refresh.onclick = () => {
    offset += 1;
    draw();
  };
  controls.append(label, refresh);
  const fallback = document.createElement('p');
  fallback.className = 'muted';
  fallback.textContent =
    'ChatGPTに入力されない場合は、コピーされたプロンプトを貼り付けてください。生成したプロンプト欄から再コピーできます。';
  panel.append(heading, note, controls, detail, grid, fallback);
  draw();
}

function paperExplore(mode) {
  let n = $('paperCount').value;
  paperShowPrompt(
    `【論文探究・${mode}】候補${n}件。${paperModes[mode]}。\n${paperVerify}\n探索条件・既存登録（抜粋、登録時にも全件重複検査）：${paperContext()}\n01 原題・日本語題 02 著者・掲載誌・発表年 03 DOI・原典・全文URL 04 超わかりやすい概要 05 面白さ 06 分かったこと 07 重要キーワード 08 関連分野 09 前提知識 10 難易度 11 応用 12 既存論文との差 13 新しい知識 14 次の研究 15 学習優先度 16 出典と確認範囲。探索段階は候補の紹介に集中。\n${paperSchema('discover', mode).replace('"exploration":"探索方式"', '"exploration":' + JSON.stringify(mode))}`,
  );
}
$('paperNew').onclick = () => paperExplore('新規探索');
$('paperDeep').onclick = () => paperExplore('深掘り探索');
$('paperRandom').onclick = () => paperExplore('ランダム探索');
$('paperAdvancedGo').onclick = () => paperExplore($('paperAdvanced').value);
$('paperCopy').onclick = () => copyGenreText($('paperPrompt').value);
if ($('paperOpen'))
  $('paperOpen').onclick = () => {
    if ($('paperPrompt').value) {
      copyGenreText($('paperPrompt').value);
      window.open('https://chatgpt.com/', '_blank', 'noopener,noreferrer');
    } else alert('先に探索または詳細解説を生成してください。');
  };
function paperExplain(id) {
  paperSelected = id;
  let r = paperGetSelected();
  if (!r) return;
  paperRender();
  paperShowPrompt(
    `【論文詳細解説・事前照合ゲート】対象論文：${JSON.stringify({ id, title: r.title, titleJa: r.titleJa, authors: r.authors, year: r.year, journal: r.journal, doi: r.doi, arxivId: r.arxivId, url: r.url, fullTextUrl: r.fullTextUrl, fields: r.fields })}\n${paperVerify}\n指定論文との重大な不一致・実在未確認なら最初に「事前照合で停止」と理由のみを出し、解説・コードを出さない。全文未取得なら明示して確認範囲のみ扱う。一致なら回答冒頭の見出し「学習解説・ここから回答」。\n01 論文情報・事前照合（査読、訂正、撤回）\n02 超わかりやすい研究内容と面白さ\n03 研究背景・学問体系・仮説・研究史\n04 高校→大学基礎→専門→大学院の前提知識\n05 専門用語を定義・読み方・原理・隣接分野へ2～3段階以上芋づる式に展開、接続理由・適用条件\n06 数学・物理・化学原理、変数・単位・導出・近似・限界（非数理分野は論理・方法）\n07 実験、観測、測定、標本、統計・解析手法\n08 原論文の図表・研究結果を確認範囲で具体的に、独自模式図と区別、転載条件遵守\n09 従来研究との比較、新規性、明らかにしていないこと\n10 実物写真・構造・装置・模式図・メカニズム\n11 実用化、製品・企業・社会への応用を実際に調査、直接・共通原理・将来可能性を区別\n12 自治体電気職・実務との関連が強い場合のみ設計・積算・施工監督・維持管理、★1～5\n13 限界、反論、追試、再現性、測定誤差、仮説と事実を区別\n14 5～10問の演習（基礎、用語、説明、選択、計算、応用、研究結果読解、大学院発展）。問題を先にまとめ解答を後に。関連する実在の資格過去問も全選択肢と条件、転載可能なら原文、不可なら再構成＋原典、正答と根拠。\n15 次の研究（基礎・深掘り・横断・実用・検証・歴史・最先端）、実在確認と原典、学習価値・難易度\n16 暗記・混同注意・公式・出典・検証：🔴最重要・訂正、🔵誤り、🟡混同注意、🟢正しい知識、🟣横断・発展。図解と比較表。\n${paperSchema('explain')}`,
  );
}
function paperParse(raw, manual) {
  let t = String(raw)
    .trim()
    .replace(/^```(?:json|text)?\s*/i, '')
    .replace(/\s*```$/, '');
  if (!t || t.length > 250000) throw Error('コードが空欄または長すぎます');
  let p;
  if (t.startsWith('SP26:') || t.startsWith('SP34:')) p = JSON.parse(t.slice(5));
  else if (/^STUDY_PORTAL_PAPER_META\s+/.test(t))
    p = { meta: JSON.parse(t.replace(/^STUDY_PORTAL_PAPER_META\s+/, '')) };
  else throw Error('論文登録コードが必要です');
  let m = p.meta;
  if (
    m?.version !== 1 ||
    !['discover', 'explain'].includes(m.mode) ||
    !Array.isArray(m.rows) ||
    !m.rows.length ||
    m.rows.length > 20 ||
    (m.mode === 'explain' && m.rows.length !== 1)
  )
    throw Error('バージョン・登録種別・件数が不正です');
  let u = p.url || manual || '',
    url = u ? chatAnswerUrl(u) : '';
  if (u && !url) throw Error('会話URLが不正です');
  if (m.mode === 'explain' && !url) throw Error('詳細解説登録には会話URLが必要です');
  let working = JSON.parse(JSON.stringify(paperData().items)),
    now = new Date().toISOString(),
    changes = [],
    rejected = [],
    duplicates = 0,
    updates = 0,
    created = 0;
  let mode = m.mode,
    field = paperFieldId(m.field === 'all' ? '' : m.field),
    sel = $('paperField').value;
  for (let [i, r] of m.rows.entries())
    try {
      if (!r || typeof r !== 'object') throw Error('行形式');
      let title = paperText(r.title, 1000),
        authors = paperList(r.authors, 40),
        year = Number(r.year),
        doi = paperDoi(r.doi),
        arxivId = paperArxiv(r.arxivId),
        url0 = paperUrl(r.url),
        full = paperUrl(r.fullTextUrl);
      if (
        !title ||
        title === '確認済み原題' ||
        !Number.isInteger(year) ||
        year < 1 ||
        year > new Date().getFullYear() + 1 ||
        !authors.length ||
        !url0 ||
        (r.doi && !doi) ||
        (r.arxivId && !arxivId) ||
        (r.fullTextUrl && !full)
      )
        throw Error('原題・著者・年・原典URL・識別子を確認');
      let candidate = { title, authors, year, doi, arxivId, url: url0 };
      let matches = Object.entries(working).filter(
        ([id, x]) => x && !x.deleted && paperSame(x, candidate),
      );
      if (matches.length > 1) throw Error('識別子が複数論文と一致');
      let existing = matches[0],
        specified = paperText(r.id, 3000);
      if (mode === 'explain') {
        if (
          !specified ||
          !existing ||
          specified !== existing[0] ||
          (paperSelected && specified !== paperSelected)
        )
          throw Error('選択論文または既存論文IDと一致しません');
      }
      let stable = paperStableId(candidate);
      let id = existing?.[0] || (working[stable]?.deleted ? paperId() : stable),
        old = existing?.[1] || {},
        fields = [
          ...new Set([
            ...(old.fields || []),
            ...(!field && sel !== 'all' ? [sel] : []),
            ...(field && field !== 'all' ? [field] : []),
            ...paperList(r.relatedFields, 20, 80).map(paperFieldId),
          ]),
        ].filter(paperValidKey),
        keywords = [...new Set([...(old.keywords || []), ...paperList(r.keywords, 50)])].slice(
          0,
          150,
        ),
        parents = [
          ...new Set([
            ...(old.parents || []),
            ...paperList(r.parents, 30, 3000).filter(
              (x) => working[x] && !working[x].deleted && x !== id,
            ),
          ]),
        ];
      let next = {
        ...old,
        ...candidate,
        doi: doi || old.doi || '',
        arxivId: arxivId || old.arxivId || '',
        fields,
        keywords,
        parents,
        created: old.created || now,
        updated: now,
        level: old.level || 0,
        explanations: { ...sp32Map(old.explanations) },
        discoveries: { ...sp32Map(old.discoveries) },
        cards: { ...sp32Map(old.cards) },
        relations: { ...sp32Map(old.relations) },
      };
      for (let k of [
        'titleJa',
        'journal',
        'type',
        'reviewStatus',
        'genre',
        'topic',
        'summary',
        'interest',
      ]) {
        let v = paperText(r[k], k === 'summary' || k === 'interest' ? 3000 : 500);
        if (v) next[k] = v;
      }
      if (full) next.fullTextUrl = full;
      for (let k of ['prerequisites', 'applications', 'relatedTopics'])
        next[k] = [...new Set([...(old[k] || []), ...paperList(r[k], 30, 400)])].slice(0, 80);
      for (let k of ['difficulty', 'importance'])
        if (Number.isInteger(r[k]) && r[k] >= 1 && r[k] <= 5) next[k] = r[k];
      if (Array.isArray(r.cards))
        for (let c of r.cards.slice(0, 30)) {
          let q = paperText(c?.q, 300),
            a = paperText(c?.a, 1000),
            hint = paperText(c?.hint, 500);
          if (q && a) {
            let cid =
              Object.keys(next.cards).find(
                (x) =>
                  paperNorm(next.cards[x].q) === paperNorm(q) &&
                  paperNorm(next.cards[x].a) === paperNorm(a),
              ) || paperId();
            next.cards[cid] = { q, a, hint };
          }
        }
      if (Array.isArray(r.relations))
        for (let rel of r.relations.slice(0, 40)) {
          let target = paperText(rel?.target, 3000),
            type = paperText(rel?.type, 60),
            reason = paperText(rel?.reason, 500);
          if (target && type && reason) {
            let key = JSON.stringify([target, type]);
            next.relations[key] = { target, type, reason, verified: false };
          }
        }
      let targetMap = mode === 'explain' ? next.explanations : next.discoveries,
        hasUrl =
          !!url &&
          Object.values(targetMap).some((x) =>
            typeof sp47Conversation === 'function'
              ? sp47Conversation(x.url) === sp47Conversation(url)
              : x.url === url,
          );
      if (url && !hasUrl) targetMap[paperId()] = { url, time: now };
      let noChange =
        existing && JSON.stringify({ ...next, updated: old.updated }) === JSON.stringify(old);
      if (noChange) {
        duplicates++;
        continue;
      }
      working[id] = next;
      changes.push({
        id,
        next,
        created: !existing,
        detail: mode === 'explain' && !hasUrl,
        discovery: mode === 'discover' && !hasUrl,
        keywords: keywords.filter(
          (k) => !(old.keywords || []).some((x) => paperNorm(x) === paperNorm(k)),
        ),
      });
      if (existing) updates++;
      else created++;
    } catch (e) {
      rejected.push(`${i + 1}行：${e.message}`);
    }
  return {
    mode,
    changes,
    created,
    updates,
    duplicates,
    rejected,
    exploration: paperText(m.exploration, 60),
    url,
  };
}
function paperPreviewText(p) {
  return (
    `新規 ${p.created}件｜更新 ${p.updates}件｜重複 ${p.duplicates}件｜不正 ${p.rejected.length}件` +
    (p.rejected.length ? '\n' + p.rejected.join('\n') : '')
  );
}
function paperImport(commit) {
  let p;
  try {
    p = paperParse($('paperPacket').value, $('paperUrl').value.trim());
    $('paperImportStatus').textContent = paperPreviewText(p);
  } catch (e) {
    $('paperImportStatus').textContent = '登録不可：' + e.message;
    return;
  }
  if (!commit || !p.changes.length || p.rejected.length) return;
  if (!confirm(paperPreviewText(p) + '\n登録しますか？')) return;
  let x = paperData(),
    known = new Set(paperRows().flatMap(([, r]) => paperKeywords(r)));
  for (let c of p.changes) {
    x.items[c.id] = c.next;
    if (c.created) paperEvent('register', c.id, { exploration: p.exploration });
    if (c.detail) paperEvent('explain', c.id);
    if (c.discovery) paperEvent('explore', c.id, { exploration: p.exploration });
    for (let k of c.keywords) {
      let n = paperNorm(k);
      if (!known.has(n)) {
        known.add(n);
        paperEvent('keyword', c.id, { keyword: k });
      }
    }
  }
  $('paperPacket').value = '';
  $('paperUrl').value = '';
  $('paperImportStatus').textContent = paperPreviewText(p) + '｜登録済み';
  paperSave();
}
$('paperPreview').onclick = () => paperImport(false);
$('paperImport').onclick = () => paperImport(true);
function paperLink(label, url, id = null, view = false) {
  let a = el('a', label, 'paper-link');
  a.href = view ? answerLaunchUrl(url) : paperUrl(url);
  a.target = answerTargetMode();
  a.rel = 'noopener noreferrer';
  if (view)
    a.addEventListener('click', (ev) => {
      if (ev.defaultPrevented) return;
      paperSelected = id;
      try {
        sessionStorage.setItem('sp34.paperSelected', id);
      } catch (_) {}
      paperEvent('view', id, { url });
      persist();
      window.portalDB?.flush?.().catch(() => {});
    });
  return a;
}
function paperChoose(id) {
  paperSelected = id;
  paperCardIndex = 0;
  paperCardShown = false;
  try {
    sessionStorage.setItem('sp34.paperSelected', id);
  } catch (_) {}
  paperRender();
}
function paperKeywordChoose(k) {
  $('paperKeyword').value = k;
  $('paperSearch').value = k;
  $('paperField').value = 'all';
  paperLimit = 40;
  paperRender();
}
function paperChange(id, fn) {
  let x = paperData();
  if (!x.items[id] || x.items[id].deleted) return;
  fn(x.items[id]);
  x.items[id].updated = new Date().toISOString();
  paperSave();
}
function paperLevelName(id, r) {
  return r.level === 4
    ? '自力説明・応用可能'
    : r.level === 3
      ? '学習完了'
      : paperViews(id)
        ? '閲覧済み'
        : Object.keys(r.explanations || {}).length
          ? '詳細解説あり'
          : '候補登録済み';
}
function paperRenderList() {
  let root = $('paperList'),
    rows = paperFiltered();
  root.replaceChildren();
  $('paperTotal').textContent = rows.length + ' / ' + paperRows().length + '件';
  $('paperMore').hidden = rows.length <= paperLimit;
  if (!rows.length)
    root.append(
      el('p', '登録論文がありません。新規探索から始めるか、検索条件を変更してください。', 'muted'),
    );
  for (let [id, r] of rows.slice(0, paperLimit)) {
    let item = el('article', '', 'paper-item' + (id === paperSelected ? ' selected' : '')),
      head = el('div', '', 'row'),
      first = Object.values(r.explanations || {}).sort((a, b) =>
        String(a.time).localeCompare(String(b.time)),
      )[0];
    let title = first
      ? paperLink(r.titleJa || r.title, first.url, id, true)
      : answerAction(r.titleJa || r.title, () => paperExplain(id));
    title.classList.add('paper-title');
    head.append(
      title,
      answerAction(r.favorite ? '★' : '☆', () =>
        paperChange(id, (p) => (p.favorite = !p.favorite)),
      ),
      answerAction(id === paperSelected ? '選択中' : '選択', () => paperChoose(id)),
    );
    item.append(head);
    if (r.titleJa) item.append(el('div', r.title, 'paper-meta'));
    item.append(
      el(
        'div',
        `${r.year || '年不明'}｜${(r.authors || []).join('、')}｜${r.journal || ''}｜${r.type || '種別未確認'}｜${r.reviewStatus || '査読未確認'}`,
        'paper-meta',
      ),
      el(
        'div',
        `${(r.fields || []).map(paperFieldLabel).join('・')}｜${r.genre || ''}｜${r.topic || ''}｜難易度 ${r.difficulty || '未評価'}／5｜学習価値 ${r.importance || '未評価'}／5`,
        'paper-meta',
      ),
      el(
        'div',
        `${paperLevelName(id, r)}｜登録 ${String(r.created || '').slice(0, 10)}｜閲覧 ${paperViews(id)}回｜解説 ${Object.keys(r.explanations || {}).length}件`,
        'paper-meta',
      ),
    );
    if (r.summary) item.append(el('p', r.summary, 'paper-summary'));
    let chips = el('div', '', 'paper-chips');
    for (let k of (r.keywords || []).slice(0, 20))
      chips.append(answerAction(k, () => paperKeywordChoose(k)));
    item.append(chips);
    let actions = el('div', '', 'row');
    if (first) actions.append(paperLink('最初の解説を開く ↗', first.url, id, true));
    actions.append(
      answerAction(first ? '再解説プロンプト' : '詳細解説プロンプト', () => paperExplain(id)),
      paperLink('原論文 ↗', r.url),
    );
    if (r.fullTextUrl && r.fullTextUrl !== r.url)
      actions.append(paperLink('全文 ↗', r.fullTextUrl));
    actions.append(
      answerAction('深掘り', () => {
        paperChoose(id);
        paperExplore('深掘り探索');
      }),
      answerAction('横断探索', () => {
        paperChoose(id);
        paperExplore('横断探索');
      }),
    );
    item.append(actions);
    let more = document.createElement('details');
    more.className = 'details';
    more.append(el('summary', '詳細情報・学習状態・編集'));
    more.append(
      el(
        'p',
        `DOI：${r.doi || '未登録'}｜arXiv：${r.arxivId || '未登録'}｜${r.interest || ''}`,
        'muted',
      ),
    );
    for (let [label, key] of [
      ['前提知識', 'prerequisites'],
      ['応用', 'applications'],
      ['次の研究', 'relatedTopics'],
    ])
      if (r[key]?.length) more.append(el('p', label + '：' + r[key].join('／'), 'muted'));
    let links = el('div', '', 'row');
    for (let [i, e] of Object.values(r.explanations || {}).entries())
      links.append(paperLink('詳細解説 ' + (i + 1), e.url, id, true));
    for (let [i, e] of Object.values(r.discoveries || {}).entries())
      links.append(paperLink('探索会話 ' + (i + 1), e.url));
    more.append(links);
    let b = el('div', '', 'row');
    b.append(
      answerAction('候補状態に戻す', () => paperChange(id, (p) => (p.level = 0))),
      answerAction('学習完了', () =>
        paperChange(id, (p) => {
          p.level = 3;
          paperEvent('learn', id);
        }),
      ),
      answerAction('自力説明・応用可能', () =>
        paperChange(id, (p) => {
          p.level = 4;
          paperEvent('learn', id, { level: 4 });
        }),
      ),
      answerAction('現在の分野を関連付け', () =>
        paperChange(id, (p) => {
          let f = $('paperField').value;
          if (f !== 'all') p.fields = [...new Set([...(p.fields || []), f])];
        }),
      ),
      answerAction('同一研究の別版を関連付け', () => {
        let selected = paperGetSelected();
        if (!selected || paperSelected === id)
          return toast('先に関連付けたい別版の論文を選択してください');
        if (!confirm('同一研究の別版と確認しましたか？論文は別記録として保持します。')) return;
        let target = paperSelected;
        paperChange(id, (p) => {
          p.relations = {
            ...p.relations,
            [JSON.stringify([target, '同一研究の別版'])]: {
              target,
              type: '同一研究の別版',
              reason: '利用者が確認',
              verified: false,
            },
          };
        });
      }),
      answerAction('削除', () => {
        if (confirm('この論文の登録情報を非表示・削除しますか？過去の活動履歴は残ります。'))
          paperChange(id, (p) => (p.deleted = true));
      }),
    );
    more.append(b);
    item.append(more);
    root.append(item);
  }
}
function paperRenderKeywords() {
  let m = new Map();
  for (const [id, r] of paperRows())
    for (let k of paperKeywords(r)) {
      if (!m.has(k)) m.set(k, new Set());
      m.get(k).add(id);
    }
  let root = $('paperKeywords');
  root.replaceChildren(el('p', `${m.size}語｜${paperRows().length}論文`, 'muted'));
  for (let [k, ids] of [...m].sort((a, b) => b[1].size - a[1].size).slice(0, 100)) {
    let row = el('div', '', 'row');
    row.append(answerAction(k + '（' + ids.size + '）', () => paperKeywordChoose(k)));
    for (let mode of ['深掘り探索', '横断探索', '前提知識探索', '実用化探索'])
      row.append(
        answerAction(mode, () => {
          paperKeywordChoose(k);
          paperExplore(mode);
        }),
      );
    root.append(row);
  }
  let known = new Set(paperRows().flatMap(([, r]) => r.fields || []));
  let zero = Object.entries(paperFields()).filter(([k]) => !known.has(k));
  let u = $('paperUnexplored');
  u.replaceChildren(el('h3', '未登録分野の候補（学習していないことを意味しません）'));
  for (const [id, f] of zero.slice(0, 15))
    u.append(
      answerAction(f.name, () => {
        $('paperField').value = id;
        paperExplore('新規探索');
      }),
    );
}
function paperRenderMap() {
  let root = $('paperMap'),
    rel = $('paperRelations'),
    timeline = $('paperTimeline');
  root.replaceChildren();
  rel.replaceChildren();
  timeline.replaceChildren();
  let r = paperGetSelected();
  if (!r) {
    root.append(el('p', '論文を選択すると周辺の知識マップが表示されます。', 'muted'));
  } else {
    let nodes = [],
      seen = new Set();
    function add(name, type, id = null) {
      let key = type + name;
      if (!name || seen.has(key) || nodes.length >= 12) return;
      seen.add(key);
      nodes.push({ name, type, id });
    }
    for (let f of r.fields || []) add(paperFieldLabel(f), '学問分野');
    for (let k of r.keywords || []) add(k, '専門用語');
    for (let id of r.parents || [])
      add(paperData().items[id]?.titleJa || paperData().items[id]?.title, '探索元', id);
    for (let [id, x] of paperRows())
      if (x.parents?.includes(paperSelected)) add(x.titleJa || x.title, '派生先', id);
    for (let v of Object.values(r.relations || {}))
      add(
        paperData().items[v.target]?.titleJa || paperData().items[v.target]?.title || v.target,
        v.type,
        paperData().items[v.target] ? v.target : null,
      );
    let ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 720 420');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '選択論文と周辺知識');
    function make(tag, a, t) {
      let e = document.createElementNS(ns, tag);
      Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v));
      if (t) e.textContent = t;
      svg.append(e);
      return e;
    }
    let pos = nodes.map((n, i) => [
      360 + 255 * Math.cos((i * 2 * Math.PI) / nodes.length),
      210 + 157 * Math.sin((i * 2 * Math.PI) / nodes.length),
    ]);
    pos.forEach(([x, y]) =>
      make('line', {
        x1: 360,
        y1: 210,
        x2: x,
        y2: y,
        stroke: 'currentColor',
        'stroke-opacity': '.3',
      }),
    );
    function node(x, y, name, type) {
      make('rect', {
        x: x - 80,
        y: y - 23,
        width: 160,
        height: 46,
        rx: 8,
        fill: 'var(--field)',
        stroke: 'var(--accent)',
      });
      make(
        'text',
        { x, y: y - 3, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 },
        name.length > 14 ? name.slice(0, 14) + '…' : name,
      );
      make(
        'text',
        { x, y: y + 13, 'text-anchor': 'middle', fill: 'var(--mut)', 'font-size': 10 },
        type,
      );
    }
    node(360, 210, r.titleJa || r.title, '選択論文');
    nodes.forEach((n, i) => {
      let [x, y] = pos[i];
      node(x, y, n.name, n.type);
      rel.append(
        answerAction(n.type + '：' + n.name, () =>
          n.id ? paperChoose(n.id) : paperKeywordChoose(n.name),
        ),
      );
    });
    root.append(svg);
    for (let v of Object.values(r.relations || {}))
      rel.append(el('p', `${v.type}：${v.target}｜${v.reason}（登録情報・独立未検証）`, 'muted'));
  }
  let filtered = paperFiltered().sort((a, b) => (a[1].year || 0) - (b[1].year || 0));
  for (let [id, x] of filtered.slice(0, 100))
    timeline.append(
      answerAction((x.year || '年不明') + '｜' + (x.titleJa || x.title), () => paperChoose(id)),
    );
  if (filtered.length > 100)
    timeline.append(el('p', '先頭100件。検索条件で絞り込めます。', 'muted'));
}
function paperCardRows() {
  return paperRows()
    .filter(([id, r]) =>
      paperSelected
        ? id === paperSelected
        : $('paperField').value === 'all' || r.fields?.includes($('paperField').value),
    )
    .flatMap(([id, r]) => Object.entries(r.cards || {}).map(([cid, c]) => ({ id, cid, c, r })))
    .filter((x) => x.c && x.c.q && x.c.a);
}
function paperRenderCard() {
  let a = paperCardRows(),
    root = $('paperCardFace');
  root.replaceChildren();
  if (!a.length) {
    root.append(el('p', '詳細解説の登録コードから暗記カードを追加できます。', 'muted'));
    return;
  }
  paperCardIndex = ((paperCardIndex % a.length) + a.length) % a.length;
  let x = a[paperCardIndex];
  root.append(
    el('small', `${paperCardIndex + 1} / ${a.length}｜${x.r.titleJa || x.r.title}`),
    el('h3', x.c.q),
  );
  if (paperCardShown) root.append(el('p', x.c.a), el('p', x.c.hint || '', 'muted'));
}
function paperCardMove(n) {
  paperCardIndex += n;
  paperCardShown = false;
  paperRenderCard();
}
$('paperCardPrev').onclick = () => paperCardMove(-1);
$('paperCardNext').onclick = () => paperCardMove(1);
$('paperCardReveal').onclick = () => {
  paperCardShown = !paperCardShown;
  paperRenderCard();
};
function paperRate(correct) {
  let x = paperCardRows()[paperCardIndex];
  if (!x || !paperCardShown) return toast('答えを表示してから記録してください');
  paperData().reviews[paperId()] = {
    id: x.id,
    card: x.cid,
    correct,
    date: todayJST(),
    time: new Date().toISOString(),
  };
  paperEvent('review', x.id, { correct });
  persist();
  paperCardMove(1);
  paperRenderProgress();
}
$('paperCardWrong').onclick = () => paperRate(false);
$('paperCardCorrect').onclick = () => paperRate(true);
$('paperReviewPrompt').onclick = () => {
  let mode = $('paperReviewScope').value,
    rows = paperRows(),
    sel = $('paperField').value,
    kw = paperNorm($('paperKeyword').value);
  if (mode === 'one') rows = rows.filter(([id]) => id === paperSelected);
  if (mode === 'keyword') rows = rows.filter(([, r]) => paperKeywords(r).includes(kw));
  if (mode === 'field') rows = rows.filter(([, r]) => sel === 'all' || r.fields?.includes(sel));
  if (mode === 'weak') {
    let wrong = new Set(
      Object.values(paperData().reviews)
        .filter((x) => !x.correct)
        .map((x) => x.id),
    );
    rows = rows.filter(([id]) => wrong.has(id));
  }
  if (mode === 'stale') {
    let events = Object.values(paperData().events);
    rows.sort((a, b) => {
      let last = (id) =>
        events
          .filter((e) => e.id === id && e.kind === 'view')
          .map((e) => e.date)
          .sort()
          .at(-1) || '';
      return last(a[0]).localeCompare(last(b[0]));
    });
  }
  if (mode === 'all' || mode === 'cross')
    rows = rows
      .map((x) => [Math.random(), x])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]);
  if (!rows.length) return toast('対象論文がありません');
  paperShowPrompt(
    `論文復習・${mode}。実在論文の原典を実際に確認し、次の登録論文から5～10問。問題を先にまとめ解答を後に。基礎、数式、比較、混同注意、応用、異分野の共通原理。自作問題と実在過去問を区別。本人の正誤・学習完了を推測しない。対象：${JSON.stringify(rows.slice(0, 12).map(([id, r]) => ({ id, title: r.title, doi: r.doi, url: r.url, keywords: r.keywords, cards: Object.values(r.cards || {}).slice(0, 6) })))}`,
  );
};
function paperActivityLines(events, qdays) {
  let n = Number($('paperActivityPeriod').value) || 14,
    days = Array.from({ length: n }, (_, i) => sp32Shift(todayJST(), i - n + 1)),
    defs = [
      ['論文候補登録', '#8b69c4', 'register'],
      ['論文詳細解説', '#299a6d', 'explain'],
      ['論文解説閲覧', '#378bc9', 'view'],
    ];
  if ($('paperActivityScope').value === 'combined')
    defs.push(['資格新規登録', '#ce8639', 'qreg'], ['資格解説閲覧', '#b05a7a', 'qview']);
  let values = defs.map(([label, color, kind]) => ({
    label,
    color,
    nums: days.map((d) =>
      kind === 'qreg'
        ? qdays.get(d)?.registered.size || 0
        : kind === 'qview'
          ? qdays.get(d)?.opened.size || 0
          : new Set(events.filter((e) => e.date === d && e.kind === kind).map((e) => e.id)).size,
    ),
  }));
  let max = Math.max(1, ...values.flatMap((v) => v.nums)),
    step = Math.max(1, Math.ceil(max / 4)),
    w = Math.max(600, n * 20),
    h = 230,
    ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.style.cssText = 'width:100%;min-width:' + Math.min(w, Math.max(600, n * 16)) + 'px';
  let x = (i) => 42 + (i * (w - 65)) / (n - 1),
    y = (v) => 185 - (v * 155) / (step * 4);
  function add(tag, a, t) {
    let e = document.createElementNS(ns, tag);
    for (let [k, v] of Object.entries(a)) e.setAttribute(k, v);
    if (t != null) e.textContent = t;
    svg.append(e);
    return e;
  }
  for (let i = 0; i <= 4; i++) {
    let v = i * step;
    add('line', {
      x1: 42,
      x2: w - 23,
      y1: y(v),
      y2: y(v),
      stroke: 'currentColor',
      'stroke-opacity': '.16',
    });
    add(
      'text',
      { x: 35, y: y(v) + 4, 'text-anchor': 'end', fill: 'currentColor', 'font-size': 11 },
      v,
    );
  }
  days.forEach((d, i) => {
    if (i === n - 1 || i % Math.ceil(n / 10) === 0)
      add(
        'text',
        { x: x(i), y: 205, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 10 },
        d.slice(5),
      );
  });
  let legend = el('div', '', 'row');
  for (let v of values) {
    let l = el('span', '━ ' + v.label);
    l.style.color = v.color;
    legend.append(l);
    add('polyline', {
      points: v.nums.map((a, i) => x(i) + ',' + y(a)).join(' '),
      stroke: v.color,
      'stroke-width': 2.4,
      fill: 'none',
    });
    v.nums.forEach((a, i) => {
      let c = add('circle', { cx: x(i), cy: y(a), r: 3, fill: v.color });
      let t = document.createElementNS(ns, 'title');
      t.textContent = days[i] + ' ' + v.label + ' ' + a;
      c.append(t);
      c.addEventListener('click', () => {
        $('paperDay').value = days[i];
        paperRenderProgress();
      });
    });
  }
  $('paperActivityChart').replaceChildren(legend, svg);
}
function paperRenderProgress() {
  let root = $('paperMetrics'),
    events = Object.values(paperData().events).filter((e) => e && sp32Date(e.date)),
    rows = paperRows(),
    date = $('paperDay');
  if (!date.value) date.value = todayJST();
  date.max = todayJST();
  let today = events.filter((e) => e.date === todayJST()),
    uniq = (kind, a = today) => new Set(a.filter((e) => e.kind === kind).map((e) => e.id)).size;
  root.replaceChildren();
  for (let [label, n] of [
    ['登録論文', rows.length],
    ['詳細解説あり', rows.filter(([, r]) => Object.keys(r.explanations || {}).length).length],
    ['学習完了', rows.filter(([, r]) => r.level >= 3).length],
    ['今日の新規論文', uniq('register')],
    ['今日の詳細解説登録', uniq('explain')],
    ['今日の解説閲覧', uniq('view')],
    ['今日の新規キーワード', today.filter((e) => e.kind === 'keyword').length],
    ['今日の学習完了', uniq('learn')],
    ['今日の復習回数', today.filter((e) => e.kind === 'review').length],
    ['今日の探索登録', today.filter((e) => e.kind === 'explore').length],
    [
      '今日の横断探索登録',
      today.filter((e) => e.kind === 'explore' && e.exploration === '横断探索').length,
    ],
  ]) {
    let b = el('div', '', 'v15-tile');
    b.append(el('small', label), el('strong', String(n)));
    root.append(b);
  }
  let detail = $('paperDayDetail');
  detail.replaceChildren(el('h3', date.value + ' の論文活動'));
  let chosen = events
    .filter((e) => e.date === date.value)
    .sort((a, b) => String(a.time).localeCompare(String(b.time)));
  let kinds = {
    register: '候補登録',
    explain: '詳細解説登録',
    view: '解説閲覧',
    learn: '学習完了',
    review: '復習',
    keyword: '新規キーワード',
    explore: '探索登録',
  };
  for (let e of chosen.slice(0, 250)) {
    let r = paperData().items[e.id],
      label =
        (kinds[e.kind] || e.kind) +
        '｜' +
        (r?.titleJa || r?.title || '削除済み論文') +
        (e.keyword ? '｜' + e.keyword : '') +
        (e.exploration ? '｜' + e.exploration : '');
    detail.append(el('p', label, 'muted'));
  }
  if (!chosen.length) detail.append(el('p', 'この日の論文活動はありません。', 'muted'));
  let combined = $('paperActivityScope').value === 'combined',
    qdays = combined ? activityByDay() : new Map();
  if (combined) {
    let q = qdays.get(date.value);
    detail.append(el('h3', '同日の資格学習'));
    for (let [kind, map] of [
      ['新規解説登録', q?.registered],
      ['解説閲覧', q?.opened],
    ])
      for (let [k, v] of map || [])
        detail.append(el('p', kind + '｜' + activityDateLabel(k), 'muted'));
    if (!q) detail.append(el('p', '資格学習の登録・閲覧記録なし', 'muted'));
  }
  paperActivityLines(events, qdays);
  let y = $('paperHeatYear'),
    yr = y.value || todayJST().slice(0, 4),
    ys = [
      ...new Set([
        todayJST().slice(0, 4),
        ...events.map((e) => e.date.slice(0, 4)),
        ...[...qdays.keys()].map((d) => d.slice(0, 4)),
      ]),
    ]
      .sort()
      .reverse();
  y.replaceChildren(...ys.map((v) => new Option(v + '年', v)));
  y.value = ys.includes(yr) ? yr : ys[0];
  let first = y.value + '-01-01',
    end = y.value + '-12-31',
    start = sp32Shift(first, -((new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7)),
    total = sp32Diff(end, start) + 1,
    grid = el('div', '', 'sp32Calendar'),
    map = new Map();
  for (let e of events) {
    if (!map.has(e.date)) map.set(e.date, new Set());
    map.get(e.date).add('paper:' + e.id);
  }
  if (combined)
    for (let [d, keys] of sp32Annual()) {
      if (!map.has(d)) map.set(d, new Set());
      for (let k of keys) map.get(d).add('qual:' + k);
    }
  for (let i = 0; i < total; i++) {
    let d = sp32Shift(start, i);
    if (d < first) {
      grid.append(el('span', ''));
      continue;
    }
    let n = map.get(d)?.size || 0,
      b = el('button', '');
    b.type = 'button';
    b.title = d + (combined ? ' 資格・論文活動 ' : ' 論文 ') + n + '件';
    b.setAttribute('aria-label', b.title);
    b.style.cssText =
      'width:13px;height:13px;padding:0;border:0;background:var(--accent);opacity:' +
      (n ? Math.min(1, 0.2 + n * 0.17) : 0.08);
    b.onclick = () => {
      date.value = d;
      paperRenderProgress();
    };
    grid.append(b);
  }
  $('paperHeat').replaceChildren(grid);
  let stats = $('paperFieldStats'),
    f = paperFields();
  stats.replaceChildren(el('h3', '学問分野別の登録・学習数'));
  let counts = Object.entries(f)
    .map(([id, a]) => [a.name, rows.filter(([, r]) => r.fields?.includes(id))])
    .filter(([, rs]) => rs.length)
    .map(([n, rs]) => [
      n,
      rs.length,
      rs.filter(([, r]) => Object.keys(r.explanations || {}).length).length,
      rs.filter(([, r]) => r.level >= 3).length,
    ]);
  if (counts.length) stats.append(tableOf(['分野', '登録', '解説あり', '学習完了'], counts));
}
$('paperActivityScope').onchange = paperRenderProgress;
$('paperActivityPeriod').onchange = paperRenderProgress;
$('paperDay').onchange = paperRenderProgress;
$('paperHeatYear').onchange = paperRenderProgress;
function paperRender() {
  paperFieldOptions();
  paperRenderDaily();
  let type = $('paperType'),
    old = type.value,
    types = [
      ...new Set(
        paperRows()
          .map(([, r]) => r.type)
          .filter(Boolean),
      ),
    ].sort();
  type.replaceChildren(new Option('すべて', ''), ...types.map((v) => new Option(v, v)));
  type.value = types.includes(old) ? old : '';
  paperRenderList();
  if ($('paperKeywordsBox').open) paperRenderKeywords();
  if ($('paperMapBox').open) paperRenderMap();
  if ($('paperReviewBox').open) paperRenderCard();
  paperRenderProgress();
}
for (let id of [
  'paperField',
  'paperStatus',
  'paperSort',
  'paperType',
  'paperYear',
  'paperDifficulty',
])
  $(id).onchange = () => {
    paperLimit = 40;
    if (id === 'paperField')
      try {
        sessionStorage.setItem('sp34.paperField', $('paperField').value);
      } catch (_) {}
    paperRender();
  };
$('paperSearch').oninput = () => {
  paperLimit = 40;
  paperRenderList();
};
$('paperMore').onclick = () => {
  paperLimit += 40;
  paperRenderList();
};
$('paperKeywordsBox').addEventListener('toggle', () => {
  if ($('paperKeywordsBox').open) paperRenderKeywords();
});
$('paperMapBox').addEventListener('toggle', () => {
  if ($('paperMapBox').open) paperRenderMap();
});
$('paperReviewBox').addEventListener('toggle', () => {
  if ($('paperReviewBox').open) paperRenderCard();
});
// Both inputs accept the combined code; route to the appropriate workspace without saving incorrectly.
function paperPacketKind(t) {
  t = String(t)
    .trim()
    .replace(/^```(?:json|text)?\s*/i, '');
  if (t.startsWith('STUDY_PORTAL_PAPER_META')) return 'paper';
  if (t.startsWith('STUDY_PORTAL_META')) return 'qual';
  if (t.startsWith('SP26:') || t.startsWith('SP34:'))
    try {
      return JSON.parse(t.slice(5)).meta?.mode ? 'paper' : 'qual';
    } catch (_) {}
  return '';
}
const paperOriginalSaveAnswer = $('saveAnswer').onclick;
$('saveAnswer').onclick = () => {
  let t = $('answerUrl').value;
  if (paperPacketKind(t) === 'paper') {
    paperSetMode(true);
    $('paperIndividualImport').open = true;
    $('paperPacket').value = t;
    paperImport(false);
    return;
  }
  paperOriginalSaveAnswer();
};
const paperOriginalImport = $('paperImport').onclick;
$('paperImport').onclick = () => {
  let t = $('paperPacket').value;
  if (paperPacketKind(t) === 'qual') {
    paperSetMode(false);
    $('answerUrl').value = t;
    previewGenrePacket();
    toast('資格学習の登録欄へ移動しました');
    return;
  }
  paperOriginalImport();
};
// The shared registration bookmarklet is initialized by the main page.
// Account changes and remote redraw use the same state object and persistence.
const paperOriginalRender = render;
render = function () {
  paperOriginalRender();
  if (paperMode) {
    if (paperSelected && !paperGetSelected()) paperSelected = '';
    paperRender();
  }
};
try {
  paperSelected = sessionStorage.getItem('sp34.paperSelected') || '';
} catch (_) {}
paperSetMode(paperMode);
if (paperMode)
  try {
    let f = sessionStorage.getItem('sp34.paperField');
    if (f && [...$('paperField').options].some((o) => o.value === f)) {
      $('paperField').value = f;
      paperRender();
    }
  } catch (_) {}
window.addEventListener('pageshow', () => {
  if (paperMode && !$('paperPane').hidden) paperRender();
});
