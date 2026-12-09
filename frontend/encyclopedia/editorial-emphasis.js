/* Editorial keyword annotations for registered articles. No authored HTML. */
const editorialTerms526 = {
  'WX.01': {
    critical: ['時刻を固定した説明では不十分', '一致するとは限りません', '酷暑日', '猛暑日'],
    principle: [
      '直達日射',
      '地表面熱収支',
      '熱収支',
      '太陽高度',
      '熱の蓄積',
      '地方太陽時',
      '顕熱',
      '潜熱',
      '日最高気温',
      '通風筒',
    ],
    practice: ['冷房顕熱負荷', '冷房負荷', '設備運転', '浄水場'],
    number: ['40℃以上', '35℃以上', '30℃以上', '25℃以上', '12時', '2.54時間'],
    advanced: ['一次応答', '時定数', '大気境界層', '位相遅れ'],
    definition: ['気温の最大値', '温度は上昇する'],
    contrast: [
      '熱の流入が流出を上回る限り',
      '流出を上回る',
      '正時気温',
      '実測極値',
      '日別予報',
      '再解析',
    ],
  },
  'WX.02': {
    critical: ['凍結', '氷点下'],
    principle: ['放射冷却', '接地逆転', '冷気湖', '長波放射', '熱収支', '最低気温', '地表面温度'],
    practice: ['凍結対策', '凍結防止', '配管', '保温'],
    number: ['0℃', '2m'],
    advanced: ['安定成層', '逆転層'],
    definition: ['気温の最小値'],
    contrast: ['実測極値', '別系列', '日界'],
  },
  'WX.03': {
    critical: ['欠測', '判断を保留'],
    principle: ['時間平均', '算術平均', '熱収支', '標本平均', '日平均気温'],
    practice: ['冷暖房', '設備運転', '積算'],
    number: ['24回', '24時間', '0〜23時'],
    advanced: ['時間積分', '不確かさ'],
    definition: ['気温の時間平均'],
    contrast: ['最高・最低', '日界', '予報と再解析', '有効値'],
  },
  'WX.04': {
    critical: ['欠測'],
    principle: ['時別値', '地上2m気温', '前線通過', '時系列', '熱収支', 'サンプリング'],
    practice: ['設備運転', '冷房負荷', '運転記録'],
    number: ['24時刻', '1時間', '0〜23時'],
    advanced: ['時間分解能', '移流'],
    definition: ['特定の時刻'],
    contrast: ['代表数値', '有効サンプル', '日平均', '時刻別値'],
  },
  'WX.05': {
    critical: ['暑熱リスク', '異常を断定'],
    principle: ['日最高気温', '平年差', '気候統計', '熱収支', '格子', '再解析'],
    practice: ['設備実務', '冷房', '設計値'],
    number: ['1991～2020年', '1991〜2020年', '+8℃', '+2℃'],
    advanced: ['分位点', '標準偏差', 'ERA5'],
    definition: ['平年値'],
    contrast: ['同月同日', '同一ERA5格子', '絶対温度', '最大値と平均'],
  },
  'WX.06': {
    critical: ['単日の偏差', '凍結', '証明できない'],
    principle: ['最低気温', '平年差', '放射冷却', '熱収支', '冷気', '再解析'],
    practice: ['凍結防止', '設備監視', '設計値'],
    number: ['1991～2020年', '1991〜2020年', '0℃'],
    advanced: ['標準偏差', '分位点', 'ERA5'],
    definition: ['平年値'],
    contrast: ['絶対値', '同一系列', '同月同日', '正常値ではない'],
  },
  'WX.07': {
    critical: ['欠測'],
    principle: ['日較差', '熱収支', '放射冷却', '境界層', '日射'],
    practice: ['設備運転', '冷暖房', '熱負荷'],
    number: ['24時間', '0℃'],
    advanced: ['熱容量', '雲量'],
    definition: ['極値差'],
    contrast: ['同一地点', '同一日界', '同一系列', '最高気温と最低気温'],
  },
  'WX.08': {
    critical: ['結露', '欠測'],
    principle: ['相対湿度', '飽和水蒸気圧', '飽和蒸気圧', '水蒸気圧', '露点温度'],
    practice: ['除湿', '加湿', '空調', '結露対策'],
    number: ['100%', '100％', '40%', '70%'],
    advanced: ['クラウジウス', '不確かさ'],
    definition: ['飽和'],
    contrast: ['絶対湿度', '気温', '水蒸気量'],
  },
  'WX.09': {
    critical: ['結露'],
    principle: ['絶対湿度', '水蒸気質量', '水蒸気圧', '気体分子', '相平衡', '露点'],
    practice: ['水分収支', '除湿', '換気', '空調'],
    number: ['g/m³', 'kg/m³', '273.15'],
    advanced: ['理想気体', '不確かさ'],
    definition: ['質量濃度'],
    contrast: ['体積当たり', '相対湿度', '質量混合比', '分母'],
  },
  'WX.10': {
    critical: ['結露', '飽和は同義ではない'],
    principle: ['露点温度', '飽和蒸気圧', '飽和水蒸気圧', '水蒸気圧', '相対湿度'],
    practice: ['除湿', '断熱', '空調', '結露防止'],
    number: ['100%', '100％', '0℃'],
    advanced: ['逆関数', 'クラウジウス', '不確かさ'],
    definition: ['飽和'],
    contrast: ['表面温度', '気温と露点', '露点差'],
  },
  'WX.11': {
    critical: ['異常を断定しない', '結露'],
    principle: ['水蒸気圧', '分圧', '飽和蒸気圧', '飽和水蒸気圧', '潜熱', '露点温度'],
    practice: ['換気', '除湿', '空調', '水分収支'],
    number: ['hPa', 'Pa', '100%', '100％'],
    advanced: ['クラウジウス', '熱力学', '不確かさ'],
    contrast: ['全圧', '相対湿度', '絶対湿度'],
  },
  'WX.14': {
    critical: ['急変', '欠測'],
    principle: ['海面更正気圧', '海面気圧', '気圧傾度', '静水圧', '気圧前日差', '日平均'],
    practice: ['ポンプ場', '水位計', '圧力補正'],
    number: ['hPa', '24時間', '100Pa'],
    advanced: ['静力学平衡', '気圧傾向'],
    contrast: ['前日差', '現地気圧', '同系列'],
  },
  'WX.15': {
    critical: ['突風', '強風', '最大瞬間風速'],
    principle: ['平均風速', '風速計', '時間平均', '風向', '乱流'],
    practice: ['風力発電', '風車', '換気口', '点検', '屋上'],
    number: ['10分間', '47.4', '5.0', 'm/s'],
    advanced: ['不等式', 'べき乗則', '風速分布'],
    definition: ['速さの時間平均'],
    contrast: ['最大風速', '平均区間', 'スカラー平均', 'ベクトル平均'],
  },
  'SW.20': {
    critical: ['測位誤差', '地磁気嵐'],
    principle: ['電離圏', '自由電子', '電子密度', '電離', '再結合', 'TEC'],
    practice: ['GNSS', '衛星測位', '電波伝搬'],
    number: ['TECU', '10¹⁶'],
    advanced: ['極端紫外線', '熱圏'],
    definition: ['面積当たりの電子数'],
    contrast: ['VTEC', 'STEC', '鉛直方向', '斜め経路'],
  },
  'AIR.01': {
    critical: ['呼吸器', '環境基準', '健康影響'],
    principle: ['微小粒子', '質量濃度', '二次粒子生成', '前駆物質', '移流'],
    practice: ['大気環境', '換気', '排出対策'],
    number: ['2.5 µm', 'µg/m³'],
    advanced: ['CAMS', '空気動力学的'],
    contrast: ['モデル濃度', '実測値ではない', '固定測定局'],
  },
  'SEA.08': {
    critical: ['高潮', '浸水', '速報値'],
    principle: ['天文潮位', '引力', '地球の自転', '海洋の応答', '潮汐'],
    practice: ['検潮所', '沿岸防災', '港湾'],
    number: ['毎時'],
    advanced: ['気圧', '海岸構造'],
    definition: ['海面の高さ'],
    contrast: ['観測基準面'],
  },
  'SEA.09': {
    critical: ['高潮', '浸水', '速報値'],
    principle: ['潮位偏差', '天文潮位', '海洋の応答', '気圧', '潮汐'],
    practice: ['検潮所', '沿岸防災', '港湾'],
    number: ['毎時'],
    advanced: ['吸い上げ', '吹き寄せ'],
    definition: ['海面のずれ'],
    contrast: ['同じ基準', '実測潮位'],
  },
  'FIN.12': {
    critical: ['政策金利ではない'],
    principle: ['市場利回り', '期待インフレ', '期間プレミアム', '国債需給'],
    practice: ['資金調達', '債券価格'],
    number: ['10年'],
    advanced: ['コンスタント・マチュリティ', 'DGS10'],
    contrast: ['売買価格', 'クーポン', '政策金利'],
  },
};
const editorialRoles526 = [
  'critical',
  'contrast',
  'definition',
  'principle',
  'number',
  'practice',
  'advanced',
];

function editorialRules526(entry) {
  const custom = entry?.emphasis;
  const valid =
    custom &&
    typeof custom === 'object' &&
    !Array.isArray(custom) &&
    Object.keys(custom).length > 0 &&
    Object.keys(custom).every(
      (role) =>
        editorialRoles526.includes(role) &&
        Array.isArray(custom[role]) &&
        custom[role].length <= 40 &&
        custom[role].every(
          (term) =>
            typeof term === 'string' &&
            term.length >= 2 &&
            term.length <= 24 &&
            term === term.trim() &&
            !/[<>\r\n]/.test(term),
        ),
    );
  return valid ? custom : editorialTerms526[entry?.metric_id] || {};
}

function selectEditorial526(text, rules, maxCount = 4, maxChars = Math.floor(text.length * 0.3)) {
  const found = [];
  const seen = new Set();
  let used = 0;
  for (const role of editorialRoles526) {
    const terms = [...(rules[role] || [])].sort((a, b) => b.length - a.length);
    for (const term of terms) {
      if (seen.has(term) || found.length >= maxCount || used + term.length > maxChars) continue;
      let start = text.indexOf(term);
      while (start >= 0) {
        const end = start + term.length;
        const numberPart =
          role === 'number' &&
          ((/[0-9.]/.test(term[0]) && /[0-9.]/.test(text[start - 1] || '')) ||
            (/[0-9.]/.test(term.at(-1)) && /[0-9.]/.test(text[end] || '')));
        if (!numberPart && !found.some((item) => start < item.end && end > item.start)) {
          found.push({ start, end, role });
          used += term.length;
          seen.add(term);
          break;
        }
        start = text.indexOf(term, start + 1);
      }
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

function markerCandidate526(matches, keyBlock) {
  return (
    matches.find((match) => match.role === 'critical') ||
    matches.find((match) => match.role === 'definition') ||
    (keyBlock
      ? matches.find((match) => match.role === 'principle' || match.role === 'contrast')
      : undefined)
  );
}

function wikipediaEditorialRules526(entry) {
  const base = editorialRules526(entry);
  const result = {};
  for (const role of editorialRoles526) result[role] = [...(base[role] || [])];
  if (entry?.metric_id === 'WX.01') {
    result.definition.unshift('指定された一日の最大値', '大気の熱的な状態');
    result.principle.unshift('地表との熱交換', '日射', '日較差');
    result.contrast.unshift('地面そのものの温度とは区別する', '出典・地点・データ種別');
    result.critical.unshift('人体の熱負荷までは分からない', '取得成功を保証しない');
    result.number.unshift('地上2m');
  }
  // Only literal matches are emphasized; an unregistered entry gets no invented facts.
  if (typeof entry?.title_ja === 'string' && entry.title_ja.length >= 2)
    result.definition.push(entry.title_ja);
  result.critical.push('取得成功を保証しない', '実測ではない', '断定できない', '区別する');
  result.contrast.push('出典・地点・データ種別', '保存レコード', '日界', '予報・再解析');
  return result;
}

function wikipediaParagraphs526(text) {
  const sentences = String(text || '').match(/[^。]*。|[^。]+$/g) || [];
  const paragraphs = [];
  for (let i = 0; i < sentences.length; i += 2) {
    paragraphs.push(sentences.slice(i, i + 2).join(''));
  }
  return paragraphs;
}

function applyEditorial526(root, entry, rules = editorialRules526(entry)) {
  if (!Object.keys(rules).length) return;
  const nodes = root.querySelectorAll(
    '.world526-article p:not(.world526-note):not(.world526-kicker), .world526-quiz summary, .world526-editorial',
  );
  for (const node of nodes) {
    if (node.closest('.world526-sim, .world526-equation, .world526-figure')) continue;
    if (node.querySelector('.world526-emphasis')) continue;
    const direct = [...node.childNodes].filter((child) => child.nodeType === 3);
    let remainingCount = 4;
    let markerUsed = false;
    let remainingChars = Math.floor(direct.reduce((n, child) => n + child.data.length, 0) * 0.3);
    for (const child of direct) {
      const text = child.data;
      const matches = selectEditorial526(text, rules, remainingCount, remainingChars);
      if (!matches.length) continue;
      const marker = markerUsed
        ? undefined
        : markerCandidate526(matches, node.classList.contains('world526-key'));
      const fragment = document.createDocumentFragment();
      let cursor = 0;
      for (const match of matches) {
        fragment.append(document.createTextNode(text.slice(cursor, match.start)));
        const marked = document.createElement(match === marker ? 'mark' : 'strong');
        marked.className = 'world526-emphasis world526-ink-' + match.role;
        if (match === marker) {
          marked.classList.add('world526-marker');
          markerUsed = true;
        }
        marked.textContent = text.slice(match.start, match.end);
        fragment.append(marked);
        cursor = match.end;
        remainingCount--;
        remainingChars -= match.end - match.start;
      }
      fragment.append(document.createTextNode(text.slice(cursor)));
      child.replaceWith(fragment);
    }
  }
}

function studyExcerpt526(entry, term) {
  if (entry.title_ja === term && typeof entry.definition === 'string') {
    return { text: entry.definition, source: '登録済みの定義' };
  }
  for (const tab of ['basic', 'theory', 'evaluation', 'practice']) {
    for (const chapter of entry.article?.sections?.[tab] || []) {
      for (const block of chapter.blocks) {
        if (!['text', 'key'].includes(block.type)) continue;
        const sentence = block.text
          .split(/(?<=[。！？])|\n/u)
          .find((part) => part.includes(term) && part.length <= 220);
        if (sentence) return { text: sentence.trim(), source: chapter.title };
      }
    }
  }
  for (const key of ['definition', 'principle', 'mechanism', 'summary']) {
    const value = entry[key];
    if (typeof value === 'string' && value.includes(term) && value.length <= 220) {
      return { text: value, source: '登録済み解説' };
    }
  }
  return null;
}

function validPersonalNote526(note) {
  return (
    note &&
    typeof note.paragraph === 'string' &&
    note.paragraph.length <= 4000 &&
    typeof note.quote === 'string' &&
    note.quote.length > 0 &&
    note.quote.length <= 400 &&
    Number.isInteger(note.start) &&
    note.start >= 0 &&
    note.paragraph.slice(note.start, note.start + note.quote.length) === note.quote &&
    typeof note.memo === 'string' &&
    note.memo.length <= 500
  );
}

function studyTools526(root, entry) {
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const btn = (text, action) => {
    const node = make('button', text);
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  const selector = '.world526-article p, p.world526-editorial, li.world526-editorial';
  const paragraphs = [...root.querySelectorAll(selector)].filter(
    (node) =>
      !node.closest('.world526-quiz, .world526-sim, .world526-equation, .world526-figure') &&
      !node.matches('.world526-note, .world526-kicker') &&
      !node.querySelector('a, math, mjx-container, .world526-inline') &&
      node.textContent.trim(),
  );
  if (!paragraphs.length) return;
  const originalChildren = [...root.children];
  const bar = make('div', null, 'world526-study-tools');
  const controls = make('div', null, 'world526-study-controls');
  const mode = make('select');
  const density = make('select');
  const modeLabel = make('label', '学習モード ');
  const densityLabel = make('label', '装飾量 ');
  for (const [value, label] of [
    ['read', '通常の解説'],
    ['review', '重要事項だけ'],
    ['recall', '赤シート暗記'],
    ['terms', '専門用語を調べる'],
  ]) {
    const option = make('option', label);
    option.value = value;
    mode.append(option);
  }
  for (const [value, label] of [
    ['none', '装飾なし'],
    ['light', '控えめ'],
    ['normal', '標準'],
    ['strong', '学習重視'],
  ]) {
    const option = make('option', label);
    option.value = value;
    density.append(option);
  }
  const prefKey = 'nexus.encyclopedia.editorialDensity.v1';
  try {
    density.value = localStorage.getItem(prefKey) || 'normal';
  } catch {
    density.value = 'normal';
  }
  if (!density.value) density.value = 'normal';
  root.dataset.editorialDensity = density.value;
  const status = make('small');
  status.setAttribute('role', 'status');
  density.onchange = () => {
    root.dataset.editorialDensity = density.value;
    const wiki = root.closest('.world523-dialog')?.querySelector('.world528-wiki');
    if (wiki) wiki.dataset.editorialDensity = density.value;
    try {
      localStorage.setItem(prefKey, density.value);
    } catch {
      status.textContent = '装飾量はこの画面のみ変更しました（設定保存不可）。';
    }
  };
  modeLabel.append(mode);
  densityLabel.append(density);
  controls.append(modeLabel, densityLabel);
  const review = make('section', null, 'world526-review-panel');
  review.hidden = true;
  const important = paragraphs.filter((node) =>
    node.querySelector('.world526-marker, .world526-ink-critical, .world526-ink-definition'),
  );
  review.append(make('h3', '現在の学習範囲の重要事項（原文抜粋）'));
  review.append(make('small', '現在の深さ・タブのみ。確認問題の解答は含めません。'));
  for (const node of important) {
    const chapter = node.closest('.world526-chapter')?.querySelector('h3')?.textContent;
    if (chapter) review.append(make('small', chapter));
    review.append(make('p', node.textContent, 'world526-review-quote'));
  }
  if (!important.length) review.append(make('p', 'この範囲には指定された重要語句がありません。'));
  const notes = make('details', null, 'world526-personal-notes');
  notes.append(make('summary', '自分のマーカー・付箋（この端末のみ）'));
  const noteKey = 'nexus.encyclopedia.personalNotes.v1.' + entry.metric_id;
  let saved = [];
  try {
    const raw = JSON.parse(localStorage.getItem(noteKey) || '[]');
    if (Array.isArray(raw)) saved = raw.filter(validPersonalNote526).slice(0, 30);
  } catch {
    status.textContent = '端末の付箋保存領域を読み込めませんでした。';
  }
  const noteStatus = make('small', '本文の語句を選択してから「選択を取得」を押してください。');
  noteStatus.setAttribute('role', 'status');
  const memo = make('textarea');
  memo.maxLength = 500;
  memo.rows = 2;
  memo.placeholder = 'メモ（任意）';
  memo.setAttribute('aria-label', '付箋のメモ');
  const list = make('div');
  let pending = null;
  const capture = () => {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    const node = paragraphs.find(
      (item) => item.contains(range.startContainer) && item.contains(range.endContainer),
    );
    if (!node) return null;
    const prefix = document.createRange();
    prefix.selectNodeContents(node);
    prefix.setEnd(range.startContainer, range.startOffset);
    const note = {
      paragraph: node.textContent,
      quote: range.toString(),
      start: prefix.toString().length,
      memo: '',
    };
    return validPersonalNote526(note) ? note : null;
  };
  function clearPersonal() {
    for (const mark of root.querySelectorAll('.world526-personal-mark')) {
      const parent = mark.parentNode;
      mark.replaceWith(document.createTextNode(mark.textContent));
      parent.normalize();
    }
  }
  function paintPersonal() {
    clearPersonal();
    for (const node of paragraphs) {
      const text = node.textContent;
      const matches = saved.filter((note) => note.paragraph === text);
      if (!matches.length) continue;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const parts = [];
      let offset = 0;
      while (walker.nextNode()) {
        const child = walker.currentNode;
        parts.push({ child, start: offset });
        offset += child.data.length;
      }
      for (const part of parts) {
        const value = part.child.data;
        const fragment = document.createDocumentFragment();
        let start = 0;
        const flags = Array.from({ length: value.length }, (_, i) =>
          matches.some((note) => {
            const pos = part.start + i;
            return pos >= note.start && pos < note.start + note.quote.length;
          }),
        );
        while (start < value.length) {
          let end = start + 1;
          while (end < value.length && flags[end] === flags[start]) end++;
          fragment.append(
            flags[start]
              ? make('span', value.slice(start, end), 'world526-personal-mark')
              : document.createTextNode(value.slice(start, end)),
          );
          start = end;
        }
        if (flags.some(Boolean)) part.child.replaceWith(fragment);
      }
    }
  }
  function persist(next) {
    try {
      localStorage.setItem(noteKey, JSON.stringify(next));
      saved = next;
      return true;
    } catch {
      noteStatus.textContent = '保存できませんでした。端末の保存容量・設定を確認してください。';
      return false;
    }
  }
  function renderNotes() {
    list.replaceChildren();
    saved.forEach((note, index) => {
      const item = make('div', null, 'world526-note-item');
      item.append(make('strong', note.quote));
      if (note.memo) item.append(make('p', note.memo));
      if (!paragraphs.some((node) => node.textContent === note.paragraph)) {
        item.append(make('small', '別の学習範囲、または本文改訂により位置未照合'));
      }
      item.append(
        btn('削除', () => {
          if (persist(saved.filter((_, i) => i !== index))) {
            paintPersonal();
            renderNotes();
          }
        }),
      );
      list.append(item);
    });
  }
  const getSelectionButton = btn('選択を取得', () => {
    pending = pending || capture();
    noteStatus.textContent = pending
      ? '選択：' + pending.quote
      : '同じ本文段落内の400文字以内を選択してください。';
  });
  getSelectionButton.onpointerdown = (event) => {
    pending = capture();
    if (pending) event.preventDefault();
  };
  const saveButton = btn('付箋を保存', () => {
    if (!pending || saved.length >= 30) {
      noteStatus.textContent = '選択を取得してください（1指標30件まで）。';
      return;
    }
    const next = [...saved, { ...pending, memo: memo.value }];
    if (!persist(next)) return;
    pending = null;
    memo.value = '';
    noteStatus.textContent = 'この端末に保存しました。';
    paintPersonal();
    renderNotes();
  });
  notes.append(noteStatus, getSelectionButton, memo, saveButton, list);
  paintPersonal();
  renderNotes();
  let replaced = [];
  let termPanel;
  function restore() {
    termPanel?.remove();
    for (const [replacement, original] of replaced) replacement.replaceWith(original);
    replaced = [];
  }
  function setMode() {
    restore();
    const current = mode.value;
    for (const node of originalChildren) {
      node.classList.toggle('world526-study-hidden', current === 'review');
    }
    review.hidden = current !== 'review';
    notes.hidden = current !== 'read';
    if (current === 'read' || current === 'review') return;
    for (const paragraph of paragraphs) {
      const words = paragraph.querySelectorAll('.world526-ink-principle, .world526-ink-definition');
      for (const word of words) {
        const answer = word.textContent;
        if (current === 'recall') {
          const reveal = btn('••••', () => {
            const shown = reveal.getAttribute('aria-expanded') === 'true';
            reveal.textContent = shown ? '••••' : answer;
            reveal.setAttribute('aria-expanded', String(!shown));
            reveal.setAttribute('aria-label', shown ? '答えを表示' : '答え：' + answer);
          });
          reveal.className = 'world526-recall-word';
          reveal.setAttribute('aria-label', '答えを表示');
          reveal.setAttribute('aria-expanded', 'false');
          word.replaceWith(reveal);
          replaced.push([reveal, word]);
        } else {
          const lookup = btn(answer, () => {
            termPanel?.remove();
            termPanel = make('aside', null, 'world526-term-panel');
            termPanel.setAttribute('role', 'status');
            const excerpt = studyExcerpt526(entry, answer);
            termPanel.append(make('strong', answer));
            if (excerpt) {
              termPanel.append(make('p', excerpt.text), make('small', '出典：' + excerpt.source));
            } else {
              termPanel.append(make('p', '個別の定義・短い本文抜粋は未登録です。'));
            }
            termPanel.append(btn('閉じる', () => termPanel.remove()));
            paragraph.after(termPanel);
          });
          lookup.className = 'world526-term-word';
          word.replaceWith(lookup);
          replaced.push([lookup, word]);
        }
      }
    }
  }
  const chapters = [...root.querySelectorAll('.world526-chapter > h3')];
  const navigator = make('div', null, 'world526-chapter-nav');
  if (chapters.length) {
    const select = make('select');
    select.setAttribute('aria-label', '章を選択');
    chapters.forEach((heading, index) => {
      const label = index + 1 + ' / ' + chapters.length + ' ｜ ' + heading.textContent;
      const option = make('option', label);
      option.value = String(index);
      select.append(option);
    });
    const jump = (index) => {
      if (!chapters[index]) return;
      if (mode.value === 'review') {
        mode.value = 'read';
        setMode();
      }
      select.value = String(index);
      chapters[index].tabIndex = -1;
      chapters[index].focus({ preventScroll: true });
      chapters[index].scrollIntoView({ block: 'start' });
      previous.disabled = index === 0;
      next.disabled = index === chapters.length - 1;
    };
    const previous = btn('前の章', () => jump(Number(select.value) - 1));
    const next = btn('次の章', () => jump(Number(select.value) + 1));
    previous.disabled = true;
    next.disabled = chapters.length === 1;
    select.onchange = () => jump(Number(select.value));
    navigator.append(select, previous, next);
  }
  mode.onchange = setMode;
  bar.append(controls, navigator, status, notes, review);
  root.prepend(bar);
}
