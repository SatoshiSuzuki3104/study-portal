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

function applyEditorial526(root, entry) {
  const rules = editorialRules526(entry);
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
