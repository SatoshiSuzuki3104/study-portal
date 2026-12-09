/* GENERATED: edit frontend/encyclopedia sources; run python scripts/build_encyclopedia.py --write. */
/* NEXUS World Observation Encyclopedia 5.2.8. No external API for fixed text. */
(() => {
  'use strict';
  const VER = '5.2.8',
    SCHEMA = '5.2.4',
    BASE = new URL('assets/world-encyclopedia/', document.currentScript?.src || document.baseURI),
    states = ['未学習', '学習中', '理解済み', '要復習'];
  const E = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const button = (text, fn) => {
    const b = E('button', text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const fmt = (n) =>
    Number.isFinite(n)
      ? Number(n.toPrecision(7)).toLocaleString('ja-JP', { maximumFractionDigits: 8 })
      : '—';
  /* Existing compatibility content. Preserved verbatim from the old entrypoint. */
const bundled524 = {
  'SW.json': {
    version: '5.2.4',
    category: 'SW',
    items: {
      'SW.20': {
        metric_id: 'SW.20',
        title_ja: '電離圏全電子数（TEC）',
        unit: 'TECU',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [
          {
            path: 'figures/SW.20/tec-path.svg',
            alt: '鉛直TECと衛星への斜めTECの経路概念図',
            caption: 'VTECとSTECの区別（縮尺不同）',
            source: '自作模式図。NOAA SWPCのTEC定義を参考。',
          },
        ],
        title_en: 'Total Electron Content',
        abbreviation: 'TEC',
        summary:
          '電波の経路に沿って存在する自由電子を足し合わせた量。GNSSの測位誤差を理解する重要な指標。',
        definition:
          '電子密度を伝搬経路に沿って積分した面積当たりの電子数。鉛直方向のVTECと、衛星から受信機への斜め経路STECを区別する。地上からの高さごとの密度そのものではない。',
        purpose: '衛星測位や通信の電離圏影響を把握する。',
        unit_explanation:
          '1 TECU = 10¹⁶ 個/m²。電子密度の単位は個/m³であり、長さmを掛けて積分するため個/m²となる。',
        factors: [
          '太陽の極端紫外線による電離',
          '昼夜・季節・地磁気緯度',
          '地磁気嵐と熱圏・電離圏の輸送や再結合',
        ],
        high_meaning:
          '同一経路・時刻で電子柱密度が大きく、同じ周波数なら一次の電離圏群遅延が大きくなりやすい。',
        low_meaning: '電子柱密度が小さい。通信品質全体を直接保証するものではない。',
        example: 'GNSSの二周波受信機では周波数依存の伝搬遅延の差を使って補正する。',
        principle:
          'プラズマ中では屈折率が周波数と電子密度に依存する。第一近似では群遅延の距離換算値はTECに比例し、周波数の二乗に反比例する。',
        mechanism:
          '太陽放射による電離と、再結合・輸送のバランスで電子密度が変化する。地磁気嵐による変化は増加にも減少にもなり得る。',
        measurement:
          'GNSSの複数周波数信号から電離圏遅延を推定し、観測網を利用して格子解析する。GloTECは同化により全球の電子密度を推定するモデルであり、各格子の値を直接測ったものではない。',
        instruments: ['二周波GNSS受信機', '観測衛星・地上受信局'],
        formulas: [
          {
            kind: 'tec',
            expression: 'TEC = ∫ₗ nₑ ds',
            note: 'nₑ：電子密度（個/m³）、ds：微小経路長（m）、L：電波の伝搬経路。',
          },
          {
            expression: 'Δρ ≈ 40.3 × STEC / f²',
            note: 'Δρ：一次群遅延の距離換算（m）、STEC：個/m²、f：周波数（Hz）。係数はSI単位で使用。位相変化とは符号が異なる。',
          },
        ],
        cautions:
          '衛星仰角、観測時刻、バイアス補正、VTEC換算方法、モデル版を揃える。異なる観測高度や地域をそのまま平均しない。',
        disciplines: ['電磁気学', 'プラズマ物理', '衛星測位・測地学'],
        evaluation_rules: {
          scalar: false,
          description:
            '同地点・同時刻・同じVTEC/STEC定義と季節で比較する。現在SW.20の取得コードは未実装で、平年値や異常区分も未設定。',
        },
        applications: ['GNSS測位・測量', '衛星通信の伝搬補正', '宇宙天気監視'],
        municipal_relevance:
          '測量・GISや災害対応時の位置情報の品質を理解する参考。自治体が独自にTECを監視する義務を意味しない。',
        electrical_relevance: '電波伝搬、受信機の信号処理、通信設備の信頼性を学ぶ基礎。',
        qualifications: [
          { id: 'radio', name: '第一級陸上無線技術士', stars: 5, theme: '電波伝搬・電離層' },
          { id: 'met', name: '気象予報士', stars: 2, theme: '大気・太陽活動の周辺知識' },
          { id: 'pe', name: '技術士', stars: 4, theme: '電気電子部門・通信' },
        ],
        related_metrics: [
          { id: 'SW.01', relation: '太陽活動' },
          { id: 'SW.02', relation: '太陽放射の指標' },
          { id: 'SW.03', relation: '地磁気活動' },
          { id: 'SW.21', relation: '太陽風' },
        ],
        references: [
          {
            title: 'NOAA SWPC：Total Electron Content',
            url: 'https://prod-01-alb-www-swpc.woc.noaa.gov/phenomena/total-electron-content',
            checked_at: '2026-12-07',
          },
          {
            title: 'NOAA SWPC：GloTEC',
            url: 'https://www.spaceweather.gov/products/glotec',
            checked_at: '2026-12-07',
          },
          {
            title: 'NOAA NCEI：Total Electron Content',
            url: 'https://www.ncei.noaa.gov/products/space-weather/ionospheric-program/total-electron-content',
            checked_at: '2026-12-07',
          },
        ],
      },
    },
  },
  'SEA.json': {
    version: '5.2.4',
    category: 'SEA',
    items: {
      'SEA.08': {
        metric_id: 'SEA.08',
        title_ja: '実測潮位（時別）',
        unit: 'cm',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [],
        title_en: 'Observed hourly sea level',
        summary: '検潮所における海面の高さ。',
        definition:
          '検潮所の観測基準面からの海面の高さ。Portalは大阪検潮所の毎時速報値を保存する。',
        purpose: '沿岸防災・高潮監視や潮汐変動の把握。',
        unit_explanation:
          'cm。実測潮位の基準面を確認する。偏差の正負は天文潮位より高いか低いかを示す。',
        factors: [
          '月・太陽の引力と地球の自転（天文潮位）',
          '風・気圧・海洋の応答',
          '地形・水深・海岸構造',
        ],
        high_meaning: '観測基準面からの海面の高さが増える。',
        low_meaning: '観測基準面からの海面の高さが下がる。',
        example: '台風時は満潮と正の潮位偏差が重なると海面が高くなり得る。',
        principle:
          '潮汐は天体の起潮力と海洋の応答によって生じる周期的な変動。気圧や風による海面変動などが天文潮位に重なる。',
        mechanism:
          '低気圧による吸い上げや風による吹き寄せは海面上昇に寄与し得る。海岸地形によって応答は異なる。',
        measurement:
          '検潮所の時系列観測と公表された天文潮位・潮位偏差を利用する。現行のPortalコードは毎時24値がそろった日だけ代表日平均を数値として保存する。',
        instruments: ['検潮装置（水位センサー等。大阪局の具体的機種は未確認）'],
        formulas: [
          {
            expression: 'H標高 = H観測基準面 + Z観測基準面',
            note: 'Z：観測基準面の標高。単位を一致させる。',
          },
        ],
        cautions:
          '潮位表基準面と観測基準面を混同しない。速報は訂正される可能性があり、日平均から時間ごとの高潮危険度を断定しない。',
        disciplines: ['海洋物理', '水理学', '防災工学'],
        evaluation_rules: {
          scalar: true,
          description:
            '同じ検潮所・基準面・完全な24時刻の日平均のみ記述統計に使用。警報・避難の判断には気象庁の正式情報を確認する。',
        },
        applications: ['港湾施設・沿岸防災', '高潮対策', '排水設備の運用検討'],
        municipal_relevance: '河口部の排水・防潮設備や災害時の情報確認に関係する。',
        electrical_relevance: '排水ポンプ、遠方監視、非常電源の計画条件として水位を理解する。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 4, theme: '高潮・海洋気象' },
          { id: 'pe', name: '技術士', stars: 4, theme: '建設・上下水道関連' },
        ],
        related_metrics: [
          { id: 'SEA.09', relation: '実測潮位と偏差' },
          { id: 'WX.58', relation: '気圧変化との関係' },
        ],
        references: [
          {
            title: '気象庁：潮汐観測資料（速報値）の解説',
            url: 'https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：潮位観測情報の解説',
            url: 'https://www.data.jma.go.jp/kaiyou/db/tide/explanation.html',
            checked_at: '2026-12-07',
          },
        ],
      },
      'SEA.09': {
        metric_id: 'SEA.09',
        title_ja: '潮位偏差',
        unit: 'cm',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [],
        title_en: 'Sea level residual',
        summary: '天文潮位からの実際の海面のずれ。',
        definition:
          '同じ基準で表した実測潮位から天文潮位を差し引いた値。Portalは気象庁公表の毎時偏差を使用する。',
        purpose: '沿岸防災・高潮監視や潮汐変動の把握。',
        unit_explanation:
          'cm。実測潮位の基準面を確認する。偏差の正負は天文潮位より高いか低いかを示す。',
        factors: [
          '月・太陽の引力と地球の自転（天文潮位）',
          '風・気圧・海洋の応答',
          '地形・水深・海岸構造',
        ],
        high_meaning: '天文潮位より高い方向の偏差が増える。',
        low_meaning: '天文潮位より低い方向へ変化する。',
        example: '台風時は満潮と正の潮位偏差が重なると海面が高くなり得る。',
        principle:
          '潮汐は天体の起潮力と海洋の応答によって生じる周期的な変動。気圧や風による海面変動などが天文潮位に重なる。',
        mechanism:
          '低気圧による吸い上げや風による吹き寄せは海面上昇に寄与し得る。海岸地形によって応答は異なる。',
        measurement:
          '検潮所の時系列観測と公表された天文潮位・潮位偏差を利用する。現行のPortalコードは毎時24値がそろった日だけ代表日平均を数値として保存する。',
        instruments: ['検潮装置（水位センサー等。大阪局の具体的機種は未確認）'],
        formulas: [
          {
            expression: 'η = Hobs − Hast',
            note: 'η：潮位偏差、Hobs：実測潮位、Hast：同一基準の天文潮位。',
          },
        ],
        cautions:
          '潮位表基準面と観測基準面を混同しない。速報は訂正される可能性があり、日平均から時間ごとの高潮危険度を断定しない。',
        disciplines: ['海洋物理', '水理学', '防災工学'],
        evaluation_rules: {
          scalar: true,
          description:
            '同じ検潮所・基準面・完全な24時刻の日平均のみ記述統計に使用。警報・避難の判断には気象庁の正式情報を確認する。',
        },
        applications: ['港湾施設・沿岸防災', '高潮対策', '排水設備の運用検討'],
        municipal_relevance: '河口部の排水・防潮設備や災害時の情報確認に関係する。',
        electrical_relevance: '排水ポンプ、遠方監視、非常電源の計画条件として水位を理解する。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 4, theme: '高潮・海洋気象' },
          { id: 'pe', name: '技術士', stars: 4, theme: '建設・上下水道関連' },
        ],
        related_metrics: [
          { id: 'SEA.08', relation: '実測潮位と偏差' },
          { id: 'WX.58', relation: '気圧変化との関係' },
        ],
        references: [
          {
            title: '気象庁：潮汐観測資料（速報値）の解説',
            url: 'https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：潮位観測情報の解説',
            url: 'https://www.data.jma.go.jp/kaiyou/db/tide/explanation.html',
            checked_at: '2026-12-07',
          },
        ],
      },
    },
  },
  'FIN.json': {
    version: '5.2.4',
    category: 'FIN',
    items: {
      'FIN.12': {
        metric_id: 'FIN.12',
        title_ja: '米国10年国債利回り',
        unit: '%',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [],
        title_en: '10-year Treasury Constant Maturity Rate',
        abbreviation: 'DGS10',
        summary: '米国財務省証券の満期10年に対応する市場利回りの指標。',
        definition:
          'FRED DGS10は満期10年のコンスタント・マチュリティ利回り（投資ベース）。特定の10年債そのものの売買価格、クーポン、政策金利ではない。',
        purpose: '長期金利の水準や資金調達環境の変化を把握する。',
        unit_explanation: '年率%。差はパーセントポイント（pt）で表す。',
        factors: ['将来の短期金利予想', '期待インフレ', '期間プレミアムや国債需給'],
        high_meaning:
          '長期金利が上昇。一般に同じキャッシュフローの固定利付債の価格は下がりやすい。',
        low_meaning: '長期金利が低下。金利低下の原因は景気・政策・需給によって異なる。',
        example:
          '固定金利の住宅ローンや企業の長期資金調達の背景を考える参考。直接連動するとは限らない。',
        principle:
          '将来のキャッシュフローを利回りで割り引くと現在価値になる。公表CMTは市場情報から推計したイールドカーブの所定満期の値である。',
        mechanism:
          '債券市場の価格が変化すると利回りも変化する。固定利付債では一般に価格と利回りは逆方向に動く。',
        measurement:
          'FREDのDGS10公表系列を使用する。米国市場の観測日を採用し、公表日・日本の暦日と区別する。',
        instruments: ['市場価格データ（物理センサーは対象外）'],
        formulas: [
          {
            expression: 'P = Σ CFₜ / (1 + y)ᵗ',
            note: '年1回支払いの簡略例。P：価格、CFₜ：t年後の受取額、y：年利回り（小数）。DGS10の直接算出式ではない。',
          },
        ],
        cautions: '営業日と休場日を区別する。価格・利回り・実質金利を混同しない。',
        disciplines: ['金融経済学', '財務管理'],
        evaluation_rules: {
          scalar: true,
          market: true,
          description:
            '同一公表系列で前営業日と暦日差を区別する。保存済み営業日値のみの平均。休場日は補間しない。金融商品の売買判断ではない。',
        },
        applications: ['長期金利の把握', '企業の調達環境の理解', '公共事業の経済性検討の背景情報'],
        municipal_relevance: '自治体の資金調達環境を理解する周辺知識。国内地方債の利率とは別。',
        electrical_relevance: '設備投資の経済性評価における割引率を学ぶ周辺知識。',
        qualifications: [],
        related_metrics: [
          { id: 'FIN.11', relation: '日本長期金利との比較' },
          { id: 'FIN.57', relation: '満期の違い' },
          { id: 'FIN.65', relation: '実質金利との区別' },
        ],
        references: [
          {
            title: 'FRED：DGS10',
            url: 'https://fred.stlouisfed.org/series/DGS10',
            checked_at: '2026-12-07',
          },
          {
            title: '米財務省：Treasury Yield Curve Methodology',
            url: 'https://home.treasury.gov/policy-issues/treasury-borrowing/interest-rate-statistics/treasury-yield-curve-methodology',
            checked_at: '2026-12-07',
          },
        ],
      },
    },
  },
  'manifest.json': {
    version: '5.2.4',
    items: {
      'WX.01': { status: '作成中', file: 'WX.json' },
      'WX.02': { status: '作成中', file: 'WX.json' },
      'WX.03': { status: '作成済み', file: 'WX.json' },
      'WX.04': { status: '作成済み', file: 'WX.json' },
      'WX.05': { status: '未作成', file: null },
      'WX.06': { status: '未作成', file: null },
      'WX.07': { status: '作成済み', file: 'WX.json' },
      'WX.08': { status: '未作成', file: null },
      'WX.09': { status: '未作成', file: null },
      'WX.10': { status: '未作成', file: null },
      'WX.11': { status: '未作成', file: null },
      'WX.12': { status: '未作成', file: null },
      'WX.13': { status: '未作成', file: null },
      'WX.14': { status: '未作成', file: null },
      'WX.15': { status: '未作成', file: null },
      'WX.16': { status: '未作成', file: null },
      'WX.17': { status: '未作成', file: null },
      'WX.18': { status: '未作成', file: null },
      'WX.19': { status: '未作成', file: null },
      'WX.20': { status: '未作成', file: null },
      'WX.21': { status: '未作成', file: null },
      'WX.22': { status: '未作成', file: null },
      'WX.23': { status: '未作成', file: null },
      'WX.24': { status: '未作成', file: null },
      'WX.25': { status: '未作成', file: null },
      'WX.26': { status: '未作成', file: null },
      'WX.27': { status: '未作成', file: null },
      'WX.28': { status: '未作成', file: null },
      'WX.29': { status: '未作成', file: null },
      'WX.30': { status: '未作成', file: null },
      'WX.31': { status: '未作成', file: null },
      'WX.32': { status: '未作成', file: null },
      'WX.33': { status: '未作成', file: null },
      'WX.34': { status: '未作成', file: null },
      'WX.35': { status: '未作成', file: null },
      'WX.36': { status: '未作成', file: null },
      'WX.37': { status: '未作成', file: null },
      'WX.38': { status: '未作成', file: null },
      'WX.39': { status: '未作成', file: null },
      'WX.40': { status: '未作成', file: null },
      'WX.41': { status: '未作成', file: null },
      'WX.42': { status: '未作成', file: null },
      'WX.43': { status: '未作成', file: null },
      'WX.44': { status: '未作成', file: null },
      'WX.45': { status: '未作成', file: null },
      'WX.46': { status: '未作成', file: null },
      'WX.47': { status: '未作成', file: null },
      'WX.48': { status: '未作成', file: null },
      'UP.01': { status: '未作成', file: null },
      'UP.02': { status: '未作成', file: null },
      'UP.03': { status: '未作成', file: null },
      'UP.04': { status: '未作成', file: null },
      'UP.05': { status: '未作成', file: null },
      'UP.06': { status: '未作成', file: null },
      'UP.07': { status: '未作成', file: null },
      'UP.08': { status: '未作成', file: null },
      'UP.09': { status: '未作成', file: null },
      'UP.10': { status: '未作成', file: null },
      'UP.11': { status: '未作成', file: null },
      'UP.12': { status: '未作成', file: null },
      'UP.13': { status: '未作成', file: null },
      'UP.14': { status: '未作成', file: null },
      'UP.15': { status: '未作成', file: null },
      'UP.16': { status: '未作成', file: null },
      'UP.17': { status: '未作成', file: null },
      'UP.18': { status: '未作成', file: null },
      'UP.19': { status: '未作成', file: null },
      'UP.20': { status: '未作成', file: null },
      'UP.21': { status: '未作成', file: null },
      'UP.22': { status: '未作成', file: null },
      'UP.23': { status: '未作成', file: null },
      'UP.24': { status: '未作成', file: null },
      'UP.25': { status: '未作成', file: null },
      'UP.26': { status: '未作成', file: null },
      'UP.27': { status: '未作成', file: null },
      'UP.28': { status: '未作成', file: null },
      'UP.29': { status: '未作成', file: null },
      'UP.30': { status: '未作成', file: null },
      'UP.31': { status: '未作成', file: null },
      'UP.32': { status: '未作成', file: null },
      'UP.33': { status: '未作成', file: null },
      'UP.34': { status: '未作成', file: null },
      'UP.35': { status: '未作成', file: null },
      'UP.36': { status: '未作成', file: null },
      'UP.37': { status: '未作成', file: null },
      'AST.01': { status: '未作成', file: null },
      'AST.02': { status: '未作成', file: null },
      'AST.03': { status: '未作成', file: null },
      'AST.04': { status: '未作成', file: null },
      'AST.05': { status: '未作成', file: null },
      'AST.06': { status: '未作成', file: null },
      'AST.07': { status: '未作成', file: null },
      'AST.08': { status: '未作成', file: null },
      'AST.09': { status: '未作成', file: null },
      'AST.10': { status: '未作成', file: null },
      'AST.11': { status: '未作成', file: null },
      'AST.12': { status: '未作成', file: null },
      'AST.13': { status: '未作成', file: null },
      'AST.14': { status: '未作成', file: null },
      'AST.15': { status: '未作成', file: null },
      'AST.16': { status: '未作成', file: null },
      'AST.17': { status: '未作成', file: null },
      'AST.18': { status: '未作成', file: null },
      'AST.19': { status: '未作成', file: null },
      'AST.20': { status: '未作成', file: null },
      'AST.21': { status: '未作成', file: null },
      'AST.22': { status: '未作成', file: null },
      'AST.23': { status: '未作成', file: null },
      'AST.24': { status: '未作成', file: null },
      'AST.25': { status: '未作成', file: null },
      'AST.26': { status: '未作成', file: null },
      'AST.27': { status: '未作成', file: null },
      'AST.28': { status: '未作成', file: null },
      'AST.29': { status: '未作成', file: null },
      'AST.30': { status: '未作成', file: null },
      'SW.01': { status: '未作成', file: null },
      'SW.02': { status: '未作成', file: null },
      'SW.03': { status: '未作成', file: null },
      'SW.04': { status: '未作成', file: null },
      'SW.05': { status: '未作成', file: null },
      'SW.06': { status: '未作成', file: null },
      'SW.07': { status: '未作成', file: null },
      'SW.08': { status: '未作成', file: null },
      'SW.09': { status: '未作成', file: null },
      'SW.10': { status: '未作成', file: null },
      'SW.11': { status: '未作成', file: null },
      'SW.12': { status: '未作成', file: null },
      'SW.13': { status: '未作成', file: null },
      'SW.14': { status: '未作成', file: null },
      'SW.15': { status: '未作成', file: null },
      'SW.16': { status: '未作成', file: null },
      'SW.17': { status: '未作成', file: null },
      'SW.18': { status: '未作成', file: null },
      'SW.19': { status: '未作成', file: null },
      'SW.20': { status: '作成中', file: 'SW.json' },
      'AIR.01': { status: '作成中', file: 'AIR.json' },
      'AIR.02': { status: '未作成', file: null },
      'AIR.03': { status: '未作成', file: null },
      'AIR.04': { status: '未作成', file: null },
      'AIR.05': { status: '未作成', file: null },
      'AIR.06': { status: '未作成', file: null },
      'AIR.07': { status: '未作成', file: null },
      'AIR.08': { status: '未作成', file: null },
      'AIR.09': { status: '未作成', file: null },
      'AIR.10': { status: '未作成', file: null },
      'AIR.11': { status: '未作成', file: null },
      'AIR.12': { status: '未作成', file: null },
      'AIR.13': { status: '未作成', file: null },
      'AIR.14': { status: '未作成', file: null },
      'AIR.15': { status: '未作成', file: null },
      'SEA.01': { status: '未作成', file: null },
      'SEA.02': { status: '未作成', file: null },
      'SEA.03': { status: '未作成', file: null },
      'SEA.04': { status: '未作成', file: null },
      'SEA.05': { status: '未作成', file: null },
      'SEA.06': { status: '未作成', file: null },
      'SEA.07': { status: '未作成', file: null },
      'SEA.08': { status: '作成中', file: 'SEA.json' },
      'SEA.09': { status: '作成中', file: 'SEA.json' },
      'SEA.10': { status: '未作成', file: null },
      'SEA.11': { status: '未作成', file: null },
      'SEA.12': { status: '未作成', file: null },
      'SEA.13': { status: '未作成', file: null },
      'SEA.14': { status: '未作成', file: null },
      'SEA.15': { status: '未作成', file: null },
      'SEA.16': { status: '未作成', file: null },
      'SEA.17': { status: '未作成', file: null },
      'SEA.18': { status: '未作成', file: null },
      'SEA.19': { status: '未作成', file: null },
      'SEA.20': { status: '未作成', file: null },
      'SEA.21': { status: '未作成', file: null },
      'SEA.22': { status: '未作成', file: null },
      'SEA.23': { status: '未作成', file: null },
      'SEA.24': { status: '未作成', file: null },
      'SEA.25': { status: '未作成', file: null },
      'SEA.26': { status: '未作成', file: null },
      'SEA.27': { status: '未作成', file: null },
      'SEA.28': { status: '未作成', file: null },
      'RIV.01': { status: '未作成', file: null },
      'RIV.02': { status: '未作成', file: null },
      'RIV.03': { status: '未作成', file: null },
      'RIV.04': { status: '未作成', file: null },
      'RIV.05': { status: '未作成', file: null },
      'RIV.06': { status: '未作成', file: null },
      'RIV.07': { status: '未作成', file: null },
      'RIV.08': { status: '未作成', file: null },
      'RIV.09': { status: '未作成', file: null },
      'RIV.10': { status: '未作成', file: null },
      'RIV.11': { status: '未作成', file: null },
      'RIV.12': { status: '未作成', file: null },
      'RIV.13': { status: '未作成', file: null },
      'RIV.14': { status: '未作成', file: null },
      'RIV.15': { status: '未作成', file: null },
      'EQ.01': { status: '未作成', file: null },
      'EQ.02': { status: '未作成', file: null },
      'EQ.03': { status: '未作成', file: null },
      'EQ.04': { status: '未作成', file: null },
      'EQ.05': { status: '未作成', file: null },
      'EQ.06': { status: '未作成', file: null },
      'EQ.07': { status: '未作成', file: null },
      'EQ.08': { status: '未作成', file: null },
      'EQ.09': { status: '未作成', file: null },
      'EQ.10': { status: '未作成', file: null },
      'EQ.11': { status: '未作成', file: null },
      'EQ.12': { status: '未作成', file: null },
      'EQ.13': { status: '未作成', file: null },
      'EQ.14': { status: '未作成', file: null },
      'EQ.15': { status: '未作成', file: null },
      'PWR.01': { status: '未作成', file: null },
      'PWR.02': { status: '未作成', file: null },
      'PWR.03': { status: '未作成', file: null },
      'PWR.04': { status: '未作成', file: null },
      'PWR.05': { status: '未作成', file: null },
      'PWR.06': { status: '未作成', file: null },
      'PWR.07': { status: '未作成', file: null },
      'PWR.08': { status: '未作成', file: null },
      'PWR.09': { status: '未作成', file: null },
      'PWR.10': { status: '未作成', file: null },
      'PWR.11': { status: '未作成', file: null },
      'PWR.12': { status: '未作成', file: null },
      'PWR.13': { status: '未作成', file: null },
      'PWR.14': { status: '未作成', file: null },
      'PWR.15': { status: '未作成', file: null },
      'PWR.16': { status: '未作成', file: null },
      'PWR.17': { status: '未作成', file: null },
      'PWR.18': { status: '未作成', file: null },
      'PWR.19': { status: '未作成', file: null },
      'PWR.20': { status: '未作成', file: null },
      'FIN.01': { status: '未作成', file: null },
      'FIN.02': { status: '未作成', file: null },
      'FIN.03': { status: '未作成', file: null },
      'FIN.04': { status: '未作成', file: null },
      'FIN.05': { status: '未作成', file: null },
      'FIN.06': { status: '未作成', file: null },
      'FIN.07': { status: '未作成', file: null },
      'FIN.08': { status: '未作成', file: null },
      'FIN.09': { status: '未作成', file: null },
      'FIN.10': { status: '未作成', file: null },
      'FIN.11': { status: '未作成', file: null },
      'FIN.12': { status: '作成中', file: 'FIN.json' },
      'FIN.13': { status: '未作成', file: null },
      'FIN.14': { status: '未作成', file: null },
      'FIN.15': { status: '未作成', file: null },
      'FIN.16': { status: '未作成', file: null },
      'FIN.17': { status: '未作成', file: null },
      'FIN.18': { status: '未作成', file: null },
      'FIN.19': { status: '未作成', file: null },
      'FIN.20': { status: '未作成', file: null },
      'FIN.21': { status: '未作成', file: null },
      'FIN.22': { status: '未作成', file: null },
      'FIN.23': { status: '未作成', file: null },
      'FIN.24': { status: '未作成', file: null },
      'FIN.25': { status: '未作成', file: null },
      'BIO.01': { status: '未作成', file: null },
      'BIO.02': { status: '未作成', file: null },
      'BIO.03': { status: '未作成', file: null },
      'BIO.04': { status: '未作成', file: null },
      'BIO.05': { status: '未作成', file: null },
      'BIO.06': { status: '未作成', file: null },
      'BIO.07': { status: '未作成', file: null },
      'BIO.08': { status: '未作成', file: null },
      'BIO.09': { status: '未作成', file: null },
      'BIO.10': { status: '未作成', file: null },
      'BIO.11': { status: '未作成', file: null },
      'BIO.12': { status: '未作成', file: null },
      'BIO.13': { status: '未作成', file: null },
      'BIO.14': { status: '未作成', file: null },
      'BIO.15': { status: '未作成', file: null },
      'SOC.01': { status: '未作成', file: null },
      'SOC.02': { status: '未作成', file: null },
      'SOC.03': { status: '未作成', file: null },
      'SOC.04': { status: '未作成', file: null },
      'SOC.05': { status: '未作成', file: null },
      'SOC.06': { status: '未作成', file: null },
      'SOC.07': { status: '未作成', file: null },
      'SOC.08': { status: '未作成', file: null },
      'SOC.09': { status: '未作成', file: null },
      'SOC.10': { status: '未作成', file: null },
      'SOC.11': { status: '未作成', file: null },
      'SOC.12': { status: '未作成', file: null },
      'SOC.13': { status: '未作成', file: null },
      'SOC.14': { status: '未作成', file: null },
      'SOC.15': { status: '未作成', file: null },
      'GLB.01': { status: '未作成', file: null },
      'GLB.02': { status: '未作成', file: null },
      'GLB.03': { status: '未作成', file: null },
      'GLB.04': { status: '未作成', file: null },
      'GLB.05': { status: '未作成', file: null },
      'GLB.06': { status: '未作成', file: null },
      'GLB.07': { status: '未作成', file: null },
      'GLB.08': { status: '未作成', file: null },
      'SOIL.01': { status: '未作成', file: null },
      'SOIL.02': { status: '未作成', file: null },
      'SOIL.03': { status: '未作成', file: null },
      'SOIL.04': { status: '未作成', file: null },
      'SOIL.05': { status: '未作成', file: null },
      'SOIL.06': { status: '未作成', file: null },
      'SOIL.07': { status: '未作成', file: null },
      'SOIL.08': { status: '未作成', file: null },
      'SOIL.09': { status: '未作成', file: null },
      'SOIL.10': { status: '未作成', file: null },
      'SOIL.11': { status: '未作成', file: null },
      'SOIL.12': { status: '未作成', file: null },
      'SOL.01': { status: '未作成', file: null },
      'SOL.02': { status: '未作成', file: null },
      'SOL.03': { status: '未作成', file: null },
      'SOL.04': { status: '未作成', file: null },
      'SOL.05': { status: '未作成', file: null },
      'SOL.06': { status: '未作成', file: null },
      'AIR.16': { status: '未作成', file: null },
      'AIR.17': { status: '未作成', file: null },
      'AIR.18': { status: '未作成', file: null },
      'AIR.19': { status: '未作成', file: null },
      'AIR.20': { status: '未作成', file: null },
      'AIR.21': { status: '未作成', file: null },
      'AIR.22': { status: '未作成', file: null },
      'AIR.23': { status: '未作成', file: null },
      'WND.01': { status: '未作成', file: null },
      'WND.04': { status: '未作成', file: null },
      'WND.02': { status: '未作成', file: null },
      'WND.05': { status: '未作成', file: null },
      'WND.03': { status: '未作成', file: null },
      'WND.06': { status: '未作成', file: null },
      'UP.38': { status: '未作成', file: null },
      'UP.39': { status: '未作成', file: null },
      'UP.40': { status: '未作成', file: null },
      'UP.41': { status: '未作成', file: null },
      'UP.42': { status: '未作成', file: null },
      'UP.43': { status: '未作成', file: null },
      'UP.44': { status: '未作成', file: null },
      'UP.45': { status: '未作成', file: null },
      'WX.49': { status: '未作成', file: null },
      'WX.50': { status: '未作成', file: null },
      'WX.51': { status: '未作成', file: null },
      'WX.52': { status: '未作成', file: null },
      'SOIL.13': { status: '未作成', file: null },
      'SOIL.14': { status: '未作成', file: null },
      'SOIL.15': { status: '未作成', file: null },
      'SOIL.16': { status: '未作成', file: null },
      'GHG.01': { status: '未作成', file: null },
      'GHG.05': { status: '未作成', file: null },
      'GHG.02': { status: '未作成', file: null },
      'GHG.06': { status: '未作成', file: null },
      'GHG.03': { status: '未作成', file: null },
      'GHG.07': { status: '未作成', file: null },
      'GHG.04': { status: '未作成', file: null },
      'GHG.08': { status: '未作成', file: null },
      'SEA.29': { status: '未作成', file: null },
      'SEA.30': { status: '未作成', file: null },
      'SEA.31': { status: '未作成', file: null },
      'SEA.32': { status: '未作成', file: null },
      'SEA.33': { status: '未作成', file: null },
      'SEA.34': { status: '未作成', file: null },
      'SEA.35': { status: '未作成', file: null },
      'SEA.36': { status: '未作成', file: null },
      'SOC.16': { status: '未作成', file: null },
      'SOC.17': { status: '未作成', file: null },
      'SOC.18': { status: '未作成', file: null },
      'SOC.19': { status: '未作成', file: null },
      'SOC.20': { status: '未作成', file: null },
      'SOC.21': { status: '未作成', file: null },
      'FIN.26': { status: '未作成', file: null },
      'SOC.22': { status: '未作成', file: null },
      'AGR.01': { status: '未作成', file: null },
      'AGR.02': { status: '未作成', file: null },
      'AGR.03': { status: '未作成', file: null },
      'AGR.04': { status: '未作成', file: null },
      'AGR.05': { status: '未作成', file: null },
      'AGR.06': { status: '未作成', file: null },
      'RIV.16': { status: '未作成', file: null },
      'PWR.21': { status: '未作成', file: null },
      'WAT.01': { status: '未作成', file: null },
      'WAT.02': { status: '未作成', file: null },
      'WAT.03': { status: '未作成', file: null },
      'WAT.04': { status: '未作成', file: null },
      'WAT.05': { status: '未作成', file: null },
      'WAT.06': { status: '未作成', file: null },
      'WAT.07': { status: '未作成', file: null },
      'WAT.08': { status: '未作成', file: null },
      'WAT.09': { status: '未作成', file: null },
      'WAT.10': { status: '未作成', file: null },
      'PWR.22': { status: '未作成', file: null },
      'PWR.23': { status: '未作成', file: null },
      'PWR.24': { status: '未作成', file: null },
      'PWR.25': { status: '未作成', file: null },
      'PWR.26': { status: '未作成', file: null },
      'PWR.27': { status: '未作成', file: null },
      'PWR.28': { status: '未作成', file: null },
      'PWR.29': { status: '未作成', file: null },
      'PWR.30': { status: '未作成', file: null },
      'PWR.31': { status: '未作成', file: null },
      'PWR.32': { status: '未作成', file: null },
      'PWR.33': { status: '未作成', file: null },
      'FIN.27': { status: '未作成', file: null },
      'FIN.28': { status: '未作成', file: null },
      'FIN.29': { status: '未作成', file: null },
      'FIN.30': { status: '未作成', file: null },
      'FIN.31': { status: '未作成', file: null },
      'FIN.32': { status: '未作成', file: null },
      'FIN.33': { status: '未作成', file: null },
      'FIN.34': { status: '未作成', file: null },
      'FIN.35': { status: '未作成', file: null },
      'FIN.36': { status: '未作成', file: null },
      'IND.01': { status: '未作成', file: null },
      'IND.02': { status: '未作成', file: null },
      'IND.03': { status: '未作成', file: null },
      'IND.04': { status: '未作成', file: null },
      'IND.05': { status: '未作成', file: null },
      'IND.06': { status: '未作成', file: null },
      'IND.07': { status: '未作成', file: null },
      'IND.08': { status: '未作成', file: null },
      'ENV.01': { status: '未作成', file: null },
      'ENV.02': { status: '未作成', file: null },
      'ENV.03': { status: '未作成', file: null },
      'ENV.04': { status: '未作成', file: null },
      'ENV.05': { status: '未作成', file: null },
      'ENV.06': { status: '未作成', file: null },
      'SOC.23': { status: '未作成', file: null },
      'SOC.24': { status: '未作成', file: null },
      'SOC.25': { status: '未作成', file: null },
      'SOC.26': { status: '未作成', file: null },
      'SOC.27': { status: '未作成', file: null },
      'SOC.28': { status: '未作成', file: null },
      'SOC.29': { status: '未作成', file: null },
      'SOC.30': { status: '未作成', file: null },
      'SOC.31': { status: '未作成', file: null },
      'SOC.32': { status: '未作成', file: null },
      'SOC.33': { status: '未作成', file: null },
      'LAB.01': { status: '未作成', file: null },
      'LAB.02': { status: '未作成', file: null },
      'LAB.03': { status: '未作成', file: null },
      'LAB.04': { status: '未作成', file: null },
      'LAB.05': { status: '未作成', file: null },
      'LAB.06': { status: '未作成', file: null },
      'LAB.07': { status: '未作成', file: null },
      'LAB.08': { status: '未作成', file: null },
      'EDU.01': { status: '未作成', file: null },
      'EDU.02': { status: '未作成', file: null },
      'EDU.03': { status: '未作成', file: null },
      'EDU.04': { status: '未作成', file: null },
      'SCI.01': { status: '未作成', file: null },
      'SCI.02': { status: '未作成', file: null },
      'SCI.03': { status: '未作成', file: null },
      'SCI.04': { status: '未作成', file: null },
      'SCI.05': { status: '未作成', file: null },
      'SCI.06': { status: '未作成', file: null },
      'SCI.07': { status: '未作成', file: null },
      'ICT.01': { status: '未作成', file: null },
      'ICT.02': { status: '未作成', file: null },
      'ICT.03': { status: '未作成', file: null },
      'ICT.04': { status: '未作成', file: null },
      'AGR.07': { status: '未作成', file: null },
      'AGR.08': { status: '未作成', file: null },
      'AGR.09': { status: '未作成', file: null },
      'AGR.10': { status: '未作成', file: null },
      'AGR.11': { status: '未作成', file: null },
      'AGR.12': { status: '未作成', file: null },
      'AGR.13': { status: '未作成', file: null },
      'AGR.14': { status: '未作成', file: null },
      'AGR.15': { status: '未作成', file: null },
      'SOC.34': { status: '未作成', file: null },
      'SOC.35': { status: '未作成', file: null },
      'SOC.36': { status: '未作成', file: null },
      'SOC.37': { status: '未作成', file: null },
      'SOC.38': { status: '未作成', file: null },
      'PWR.34': { status: '未作成', file: null },
      'PWR.35': { status: '未作成', file: null },
      'FIN.37': { status: '未作成', file: null },
      'FIN.38': { status: '未作成', file: null },
      'FIN.39': { status: '未作成', file: null },
      'FIN.40': { status: '未作成', file: null },
      'RES.01': { status: '未作成', file: null },
      'RES.02': { status: '未作成', file: null },
      'RES.03': { status: '未作成', file: null },
      'RES.04': { status: '未作成', file: null },
      'RES.05': { status: '未作成', file: null },
      'RES.06': { status: '未作成', file: null },
      'FIN.41': { status: '未作成', file: null },
      'FIN.42': { status: '未作成', file: null },
      'FIN.43': { status: '未作成', file: null },
      'FIN.44': { status: '未作成', file: null },
      'FIN.45': { status: '未作成', file: null },
      'FIN.46': { status: '未作成', file: null },
      'FIN.47': { status: '未作成', file: null },
      'FIN.48': { status: '未作成', file: null },
      'FIN.49': { status: '未作成', file: null },
      'FIN.50': { status: '未作成', file: null },
      'TRD.01': { status: '未作成', file: null },
      'TRD.02': { status: '未作成', file: null },
      'TRD.03': { status: '未作成', file: null },
      'TRD.04': { status: '未作成', file: null },
      'TRD.05': { status: '未作成', file: null },
      'TRD.06': { status: '未作成', file: null },
      'TRD.07': { status: '未作成', file: null },
      'TRD.08': { status: '未作成', file: null },
      'TRD.09': { status: '未作成', file: null },
      'URB.01': { status: '未作成', file: null },
      'URB.02': { status: '未作成', file: null },
      'URB.03': { status: '未作成', file: null },
      'IND.09': { status: '未作成', file: null },
      'IND.10': { status: '未作成', file: null },
      'IND.11': { status: '未作成', file: null },
      'IND.12': { status: '未作成', file: null },
      'SOC.39': { status: '未作成', file: null },
      'SOC.40': { status: '未作成', file: null },
      'SOC.41': { status: '未作成', file: null },
      'SOC.42': { status: '未作成', file: null },
      'SOC.43': { status: '未作成', file: null },
      'SOC.44': { status: '未作成', file: null },
      'SOC.45': { status: '未作成', file: null },
      'SOC.46': { status: '未作成', file: null },
      'SOC.47': { status: '未作成', file: null },
      'ENV.07': { status: '未作成', file: null },
      'ENV.08': { status: '未作成', file: null },
      'ENV.09': { status: '未作成', file: null },
      'WAT.11': { status: '未作成', file: null },
      'WAT.12': { status: '未作成', file: null },
      'URB.04': { status: '未作成', file: null },
      'ENV.10': { status: '未作成', file: null },
      'RES.07': { status: '未作成', file: null },
      'RES.08': { status: '未作成', file: null },
      'RES.09': { status: '未作成', file: null },
      'RES.10': { status: '未作成', file: null },
      'EDU.05': { status: '未作成', file: null },
      'EDU.06': { status: '未作成', file: null },
      'LAB.09': { status: '未作成', file: null },
      'LAB.10': { status: '未作成', file: null },
      'WX.53': { status: '未作成', file: null },
      'WX.54': { status: '未作成', file: null },
      'WX.55': { status: '未作成', file: null },
      'WX.56': { status: '未作成', file: null },
      'WX.57': { status: '未作成', file: null },
      'WX.58': { status: '未作成', file: null },
      'WX.59': { status: '未作成', file: null },
      'WX.60': { status: '未作成', file: null },
      'WX.61': { status: '未作成', file: null },
      'WX.62': { status: '未作成', file: null },
      'UP.46': { status: '未作成', file: null },
      'UP.47': { status: '未作成', file: null },
      'UP.48': { status: '未作成', file: null },
      'UP.49': { status: '未作成', file: null },
      'UP.50': { status: '未作成', file: null },
      'UP.51': { status: '未作成', file: null },
      'UP.52': { status: '未作成', file: null },
      'UP.53': { status: '未作成', file: null },
      'UP.54': { status: '未作成', file: null },
      'UP.55': { status: '未作成', file: null },
      'UP.56': { status: '未作成', file: null },
      'UP.57': { status: '未作成', file: null },
      'UP.58': { status: '未作成', file: null },
      'UP.59': { status: '未作成', file: null },
      'AIR.24': { status: '未作成', file: null },
      'AIR.25': { status: '未作成', file: null },
      'AIR.26': { status: '未作成', file: null },
      'AIR.27': { status: '未作成', file: null },
      'AIR.28': { status: '未作成', file: null },
      'AIR.29': { status: '未作成', file: null },
      'WND.07': { status: '未作成', file: null },
      'WND.08': { status: '未作成', file: null },
      'WND.09': { status: '未作成', file: null },
      'SOIL.17': { status: '未作成', file: null },
      'SOIL.18': { status: '未作成', file: null },
      'RIV.17': { status: '未作成', file: null },
      'RIV.18': { status: '未作成', file: null },
      'RIV.19': { status: '未作成', file: null },
      'RIV.20': { status: '未作成', file: null },
      'RIV.21': { status: '未作成', file: null },
      'RIV.22': { status: '未作成', file: null },
      'RIV.23': { status: '未作成', file: null },
      'RIV.24': { status: '未作成', file: null },
      'EQ.16': { status: '未作成', file: null },
      'EQ.17': { status: '未作成', file: null },
      'EQ.18': { status: '未作成', file: null },
      'EQ.19': { status: '未作成', file: null },
      'EQ.20': { status: '未作成', file: null },
      'EQ.21': { status: '未作成', file: null },
      'EQ.22': { status: '未作成', file: null },
      'EQ.23': { status: '未作成', file: null },
      'EQ.24': { status: '未作成', file: null },
      'EQ.25': { status: '未作成', file: null },
      'FIN.51': { status: '未作成', file: null },
      'FIN.52': { status: '未作成', file: null },
      'FIN.53': { status: '未作成', file: null },
      'FIN.54': { status: '未作成', file: null },
      'FIN.55': { status: '未作成', file: null },
      'FIN.56': { status: '未作成', file: null },
      'FIN.57': { status: '未作成', file: null },
      'FIN.58': { status: '未作成', file: null },
      'FIN.59': { status: '未作成', file: null },
      'FIN.60': { status: '未作成', file: null },
      'FIN.61': { status: '未作成', file: null },
      'FIN.62': { status: '未作成', file: null },
      'FIN.68': { status: '未作成', file: null },
      'FIN.69': { status: '未作成', file: null },
      'FIN.70': { status: '未作成', file: null },
      'FIN.63': { status: '未作成', file: null },
      'FIN.64': { status: '未作成', file: null },
      'FIN.65': { status: '未作成', file: null },
      'FIN.66': { status: '未作成', file: null },
      'FIN.67': { status: '未作成', file: null },
      'FIN.71': { status: '未作成', file: null },
      'FIN.72': { status: '未作成', file: null },
      'FIN.73': { status: '未作成', file: null },
      'FIN.74': { status: '未作成', file: null },
      'FIN.75': { status: '未作成', file: null },
      'FIN.76': { status: '未作成', file: null },
      'FIN.77': { status: '未作成', file: null },
      'FIN.78': { status: '未作成', file: null },
      'FIN.79': { status: '未作成', file: null },
      'FIN.80': { status: '未作成', file: null },
      'FIN.81': { status: '未作成', file: null },
      'FIN.82': { status: '未作成', file: null },
      'FIN.83': { status: '未作成', file: null },
      'FIN.84': { status: '未作成', file: null },
      'FIN.85': { status: '未作成', file: null },
      'FIN.86': { status: '未作成', file: null },
      'FIN.87': { status: '未作成', file: null },
      'FIN.88': { status: '未作成', file: null },
      'FIN.89': { status: '未作成', file: null },
      'FIN.90': { status: '未作成', file: null },
      'FIN.91': { status: '未作成', file: null },
      'FIN.92': { status: '未作成', file: null },
      'FIN.93': { status: '未作成', file: null },
      'FIN.94': { status: '未作成', file: null },
      'FIN.95': { status: '未作成', file: null },
      'FIN.96': { status: '未作成', file: null },
      'FIN.97': { status: '未作成', file: null },
      'FIN.98': { status: '未作成', file: null },
      'FIN.99': { status: '未作成', file: null },
      'FIN.100': { status: '未作成', file: null },
      'FIN.101': { status: '未作成', file: null },
      'SW.21': { status: '未作成', file: null },
      'SW.22': { status: '未作成', file: null },
      'SW.23': { status: '未作成', file: null },
      'SW.24': { status: '未作成', file: null },
      'SW.25': { status: '未作成', file: null },
      'SW.26': { status: '未作成', file: null },
      'SW.27': { status: '未作成', file: null },
      'SW.28': { status: '未作成', file: null },
      'SW.29': { status: '未作成', file: null },
      'SW.30': { status: '未作成', file: null },
      'SW.31': { status: '未作成', file: null },
      'SW.32': { status: '未作成', file: null },
      'SW.33': { status: '未作成', file: null },
      'SW.34': { status: '未作成', file: null },
      'SW.35': { status: '未作成', file: null },
      'SW.36': { status: '未作成', file: null },
      'SW.37': { status: '未作成', file: null },
      'SW.38': { status: '未作成', file: null },
      'SW.39': { status: '未作成', file: null },
      'SW.40': { status: '未作成', file: null },
      'SW.41': { status: '未作成', file: null },
      'SEA.37': { status: '未作成', file: null },
      'SEA.38': { status: '未作成', file: null },
      'SEA.39': { status: '未作成', file: null },
      'SEA.40': { status: '未作成', file: null },
      'SEA.41': { status: '未作成', file: null },
      'SEA.42': { status: '未作成', file: null },
      'SEA.43': { status: '未作成', file: null },
      'SEA.44': { status: '未作成', file: null },
      'SEA.45': { status: '未作成', file: null },
      'SEA.46': { status: '未作成', file: null },
      'SEA.47': { status: '未作成', file: null },
      'SEA.48': { status: '未作成', file: null },
      'SEA.49': { status: '未作成', file: null },
      'SEA.50': { status: '未作成', file: null },
      'SEA.51': { status: '未作成', file: null },
      'SEA.52': { status: '未作成', file: null },
      'SEA.53': { status: '未作成', file: null },
      'SEA.54': { status: '未作成', file: null },
      'SEA.55': { status: '未作成', file: null },
      'SEA.56': { status: '未作成', file: null },
      'EQ.26': { status: '未作成', file: null },
      'EQ.27': { status: '未作成', file: null },
      'EQ.28': { status: '未作成', file: null },
      'EQ.29': { status: '未作成', file: null },
      'EQ.30': { status: '未作成', file: null },
      'EQ.31': { status: '未作成', file: null },
      'EQ.32': { status: '未作成', file: null },
      'EQ.33': { status: '未作成', file: null },
      'EQ.34': { status: '未作成', file: null },
      'EQ.35': { status: '未作成', file: null },
      'EQ.36': { status: '未作成', file: null },
      'EQ.37': { status: '未作成', file: null },
      'EQ.38': { status: '未作成', file: null },
      'EQ.39': { status: '未作成', file: null },
      'EQ.40': { status: '未作成', file: null },
      'EQ.41': { status: '未作成', file: null },
      'EQ.42': { status: '未作成', file: null },
      'EQ.43': { status: '未作成', file: null },
      'EQ.44': { status: '未作成', file: null },
      'EQ.45': { status: '未作成', file: null },
      'EQ.46': { status: '未作成', file: null },
      'EQ.47': { status: '未作成', file: null },
      'EQ.48': { status: '未作成', file: null },
      'EQ.49': { status: '未作成', file: null },
      'CLM.01': { status: '未作成', file: null },
      'CLM.02': { status: '未作成', file: null },
      'CLM.03': { status: '未作成', file: null },
      'CLM.04': { status: '未作成', file: null },
    },
  },
  'WX.json': {
    version: '5.2.4',
    category: 'WX',
    items: {
      'WX.01': {
        metric_id: 'WX.01',
        title_ja: '最高気温',
        unit: '℃',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [],
        title_en: 'Daily maximum air temperature',
        summary: '一日の地上付近の気温の最高値。生活、冷暖房、屋外作業の判断に役立つ。',
        definition:
          '対象日内で地上2mの気温がとる最高値。PortalのOpen-Meteo系列はモデルの地上2m気温の日別最高であり、気象官署の実測とは区別する。',
        purpose: '日内の温度変動と熱環境を把握し、健康管理や設備運転の検討に活用する。',
        unit_explanation:
          '℃は摂氏温度。温度差はKと同じ数値になるが、摂氏の0は絶対零度でないため、摂氏温度の前年比・前日比を百分率で示すことは適切でない。',
        factors: ['日射と地表面の熱収支', '雲・風・湿度・地形', '暖気・寒気の移流、都市の人工排熱'],
        high_meaning:
          '同季節の最高気温が高い場合、暖気や放射条件などの影響が考えられる。単独で原因は特定できない。',
        low_meaning: '同条件の最高気温が低い場合、寒気や夜間放射冷却などを検討する。',
        example: '冷暖房の設定や屋外作業時の服装を考える際、湿度や風も併せて確認する。',
        principle:
          '地表面が吸収する短波放射、地表面からの長波放射、顕熱・潜熱の交換が地表付近の温度に関係する。空気塊の移流も重要である。',
        mechanism:
          '晴天日には地面の加熱で日中に気温が上がり、夜間には放射冷却で低下しやすい。雲や風、前線通過で極値の時刻は変わる。',
        measurement:
          '観測なら通風された温度計の時系列から最高値を求める。モデル日別変数では提供元の定義・日界・格子に基づく。',
        instruments: ['通風式温度計（実測の場合）', '数値予報モデル（Portalの予報系列）'],
        formulas: [
          {
            expression: 'Tmax = maxₜ T(t)',
            note: 'T(t)：対象日内の気温。離散サンプルではサンプリング間隔によって真の極値を取り逃がす場合がある。',
          },
        ],
        cautions:
          'モデル格子と観測点、日界、標高、モデルの変更を区別する。最新予報の履歴は発表リードタイムが揃うとは限らない。',
        disciplines: ['気象学', '建築環境工学', '熱工学'],
        evaluation_rules: {
          scalar: true,
          description:
            '同一モデル・格子・日界の保存済み日別極値を比較。公式平年値を別途照合するまでは保存値の記述統計のみ。℃の変化率は出さない。',
        },
        applications: ['空調負荷の見通し', '屋外作業計画', '農業の熱環境'],
        municipal_relevance: '公共施設の冷暖房運用や作業計画の参考。熱中症はWBGT等も確認する。',
        electrical_relevance:
          '空調電力、変圧器・配電機器の周囲温度条件の理解に関連。設計時は設計用外気条件を別途使用する。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 5, theme: '地上気象・熱収支' },
          { id: 'arch', name: '一級建築士', stars: 4, theme: '環境・設備' },
          { id: 'energy', name: 'エネルギー管理士・電気', stars: 3, theme: '空調とエネルギー管理' },
        ],
        related_metrics: [
          { id: 'WX.02', relation: '日較差の構成要素' },
          { id: 'WX.07', relation: '日較差' },
          { id: 'WX.19', relation: '気象条件' },
        ],
        references: [
          {
            title: 'Open-Meteo：Weather Forecast API 日別変数',
            url: 'https://open-meteo.com/en/docs',
            checked_at: '2026-12-07',
          },
        ],
      },
      'WX.02': {
        metric_id: 'WX.02',
        title_ja: '最低気温',
        unit: '℃',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [],
        title_en: 'Daily minimum air temperature',
        summary: '一日の地上付近の気温の最低値。生活、冷暖房、屋外作業の判断に役立つ。',
        definition:
          '対象日内で地上2mの気温がとる最低値。PortalのOpen-Meteo系列はモデルの地上2m気温の日別最低であり、気象官署の実測とは区別する。',
        purpose: '日内の温度変動と熱環境を把握し、健康管理や設備運転の検討に活用する。',
        unit_explanation:
          '℃は摂氏温度。温度差はKと同じ数値になるが、摂氏の0は絶対零度でないため、摂氏温度の前年比・前日比を百分率で示すことは適切でない。',
        factors: ['日射と地表面の熱収支', '雲・風・湿度・地形', '暖気・寒気の移流、都市の人工排熱'],
        high_meaning:
          '同季節の最低気温が高い場合、暖気や放射条件などの影響が考えられる。単独で原因は特定できない。',
        low_meaning: '同条件の最低気温が低い場合、寒気や夜間放射冷却などを検討する。',
        example: '冷暖房の設定や屋外作業時の服装を考える際、湿度や風も併せて確認する。',
        principle:
          '地表面が吸収する短波放射、地表面からの長波放射、顕熱・潜熱の交換が地表付近の温度に関係する。空気塊の移流も重要である。',
        mechanism:
          '晴天日には地面の加熱で日中に気温が上がり、夜間には放射冷却で低下しやすい。雲や風、前線通過で極値の時刻は変わる。',
        measurement:
          '観測なら通風された温度計の時系列から最低値を求める。モデル日別変数では提供元の定義・日界・格子に基づく。',
        instruments: ['通風式温度計（実測の場合）', '数値予報モデル（Portalの予報系列）'],
        formulas: [
          {
            expression: 'Tmin = minₜ T(t)',
            note: 'T(t)：対象日内の気温。離散サンプルではサンプリング間隔によって真の極値を取り逃がす場合がある。',
          },
        ],
        cautions:
          'モデル格子と観測点、日界、標高、モデルの変更を区別する。最新予報の履歴は発表リードタイムが揃うとは限らない。',
        disciplines: ['気象学', '建築環境工学', '熱工学'],
        evaluation_rules: {
          scalar: true,
          description:
            '同一モデル・格子・日界の保存済み日別極値を比較。公式平年値を別途照合するまでは保存値の記述統計のみ。℃の変化率は出さない。',
        },
        applications: ['空調負荷の見通し', '屋外作業計画', '農業の熱環境'],
        municipal_relevance: '公共施設の冷暖房運用や作業計画の参考。熱中症はWBGT等も確認する。',
        electrical_relevance:
          '空調電力、変圧器・配電機器の周囲温度条件の理解に関連。設計時は設計用外気条件を別途使用する。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 5, theme: '地上気象・熱収支' },
          { id: 'arch', name: '一級建築士', stars: 4, theme: '環境・設備' },
          { id: 'energy', name: 'エネルギー管理士・電気', stars: 3, theme: '空調とエネルギー管理' },
        ],
        related_metrics: [
          { id: 'WX.01', relation: '日較差の構成要素' },
          { id: 'WX.07', relation: '日較差' },
          { id: 'WX.19', relation: '気象条件' },
        ],
        references: [
          {
            title: 'Open-Meteo：Weather Forecast API 日別変数',
            url: 'https://open-meteo.com/en/docs',
            checked_at: '2026-12-07',
          },
        ],
      },
      'WX.03': {
        title_en: 'Daily mean air temperature',
        summary:
          '日平均気温は一日を通じた地上付近の熱環境を一つの数値に要約したもの。最高・最低だけでは捉えにくい、暖かさや寒さの持続を把握する。',
        definition:
          '一定の日界で区切った気温の時間平均。気象庁の日平均気温は日本標準時の1時から24時までの正時24回の観測値の算術平均を用いる。一方、PortalのOpen-Meteo予報は提供元の日別2m気温平均と、om_extra_surfaceの0〜23時の時別値の平均という別系列が存在する。両者は実測値ではなく、日界の端点や欠測処理にも違い得る。',
        purpose:
          '日々の熱環境の持続、季節推移、冷暖房エネルギー需要や植物の生育条件を検討するための基礎指標。最高・最低が同じ二日でも、気温が高い時間の長さが異なれば日平均は変わる。',
        unit_explanation:
          '摂氏温度℃。温度差1℃は1 Kと等しい。摂氏の原点は任意なので、気温が10℃から20℃になっても熱力学的に2倍になったとはいえない。',
        factors: [
          '日射・雲量・地表面放射収支と日照の長さ',
          '暖気・寒気の移流、風による混合、地面と空気の熱交換',
          '海陸の熱容量、土地利用、標高、都市の人工排熱',
        ],
        high_meaning:
          '同季節・同地点で高いときは一日を通した暖かさが強い。日中のみの高温か、夜間も気温が下がらなかったかはWX.04の時別系列やWX.02で調べる。',
        low_meaning:
          '一日を通して寒さが持続した可能性がある。日平均だけでは短時間の低温や凍結の有無は決まらない。',
        example:
          '例：12時間10℃・12時間20℃なら15℃。20℃が18時間、10℃が6時間なら17.5℃。どちらも最高20℃・最低10℃だが平均は異なる（説明用の仮想値）。',
        principle:
          '温度は空気の熱的状態を表す。地表面では正味放射Rnが顕熱H、潜熱LE、地中熱Gなどへ配分される。地面と空気の熱交換、乱流混合、移流により2m付近の気温が変わる。日平均はこれらの作用を時間方向に積分して要約する統計量であり、日平均だけから各熱収支項を逆算することはできない。',
        mechanism:
          '日射を受けた地面は一般に日中に暖まり、その熱が空気へ伝わる。日没後は放射冷却が卓越しやすい。曇天や湿った地表では日射・蒸発・下向き長波放射の配分が変わる。前線の通過や海風によって典型的な日変化が崩れる場合もある。季節平均が上がる原因を日射だけに帰すのは適切でない。',
        measurement:
          '実測では日射の直接影響を抑えた温度計の時系列を集計する。Portalの基本日別系列はtemperature_2m_mean、拡張系列はtemperature_2mの時別サンプルを平均する。後者は取得コードで有効時刻数と期待24時刻を保存する。全時刻がそろった日と部分集計は区別し、モデル格子・標高・日界・モデル種類を確認する。ERA5再解析も観測点の実測値ではない。',
        instruments: [
          '通風・放射遮蔽を備えた気温計（地上観測の場合）',
          '数値気象モデル、再解析（Portalのモデル系列）',
        ],
        formulas: [
          {
            expression: 'T̄ = (1/N) Σᵢ Tᵢ',
            note: 'Tᵢ：等時間間隔の気温（℃）、N：有効標本数。完全な0〜23時の時別系列ではN=24。',
          },
          {
            expression: 'T̄ = (1/Δt) ∫ T(t) dt',
            note: '連続時間での定義。Δtは対象時間長。離散平均はこの積分の近似。',
          },
          {
            expression: 'Rn ≈ H + LE + G',
            note: '各項はW/m²。地表の簡略熱収支であり、蓄熱等を省略している。日平均気温の直接計算式ではない。',
          },
        ],
        cautions:
          '(最高＋最低)/2は、一般には時別平均と一致しない。平均値の比較では測定高度、観測点・格子、日界、時刻範囲、欠測、モデル更新の影響を考慮する。予報保存時点の違いも変動の一因となる。',
        disciplines: ['気象学・境界層気象学', '建築環境工学・熱工学', '時系列統計'],
        evaluation_rules: {
          scalar: true,
          description:
            '同一系列・地点・日界の完全日を比較する。気温差は℃で表示し、百分率にしない。7/30/365日平均は保存済みの過去値の平均であって公式平年値ではない。季節移行のある30日分のZスコアを気象学的異常とみなさない。気象庁平年値を使う場合は地点・日付・観測条件を別途照合する。',
        },
        applications: [
          '公共施設の冷暖房運転計画・気温と日電力量の相関分析',
          '農業での積算温度の基礎入力（目的により基準温度を設定）',
          '建築の熱負荷概算：外気と室内の温度差が顕熱負荷に関係する。湿度、換気、日射、蓄熱、運転時間を別途考慮する。',
        ],
        municipal_relevance:
          '公共施設・浄水場などの空調運用記録と比較すれば、気温の違いによるエネルギー使用量の変動を考える手掛かりになる。省エネ効果を判定する際は、気温のほか稼働時間・利用人数・設備改修を調整する。',
        electrical_relevance:
          '外気温と冷暖房の消費電力量、盤内温度、機器の周囲温度条件の関係を理解する。ただし設備容量は設計外気条件・最大負荷・メーカー仕様等から決める。日平均からピーク容量を決めない。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 5, theme: '地上気象、熱収支、観測統計' },
          { id: 'arch', name: '一級建築士', stars: 4, theme: '環境・設備、外気条件と熱負荷' },
          { id: 'bmee', name: '建築設備士', stars: 4, theme: '空調負荷・運転管理' },
          {
            id: 'energy',
            name: 'エネルギー管理士・電気',
            stars: 4,
            theme: 'エネルギー原単位、空調電力',
          },
        ],
        related_metrics: [
          { id: 'WX.04', relation: '時別変化の基礎' },
          { id: 'WX.01', relation: '日最高' },
          { id: 'WX.02', relation: '日最低' },
          { id: 'WX.07', relation: '日内振幅' },
          { id: 'BIO.09', relation: '生育に関わる積算温度' },
        ],
        metric_id: 'WX.03',
        title_ja: '平均気温',
        unit: '℃',
        content_status: '作成済み',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [
          {
            path: 'figures/WX.03/temperature.svg',
            alt: '同じ極値で平均の異なる二つの仮想日',
            caption: '気温の時間集計・自作模式図',
            source: '作成者による仮想例（原典の図の転載ではない）',
          },
        ],
        references: [
          {
            title: '気象庁：気温、湿度（気象用語）',
            url: 'https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Weather Forecast API（2m気温・日別/時別変数）',
            url: 'https://open-meteo.com/en/docs',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Historical Weather API（再解析）',
            url: 'https://open-meteo.com/en/docs/historical-weather-api',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：過去の気象データ・ダウンロード（データの種類と品質）',
            url: 'https://www.data.jma.go.jp/risk/obsdl/top/help1.html',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：日データの計算方法（日界・観測値）',
            url: 'https://www.data.jma.go.jp/cpd/monitor/dailyview/method.html',
            checked_at: '2026-12-07',
          },
        ],
      },
      'WX.04': {
        title_en: 'Hourly air temperature (daily record with hourly samples)',
        summary:
          '1時間ごとの地上付近の気温。日平均では隠れる、朝の冷え込み、午後の昇温、前線通過などの時刻別変化を確認できる。',
        definition:
          '気温時別値は特定の時刻に対応する気温。Portalのom_hourly／om_hourly_archiveは2m気温の0〜23時（JST）の24時刻を配列として保存し、レコードの代表数値は有効サンプルの平均である。このためカードの値はWX.03と一致することがある。時刻別値そのものは詳細画面で確認する。',
        purpose:
          '気温のピーク時刻、変化速度、寒暖の持続時間を把握する。日平均が同じでも、運転時間帯の外気温や屋外活動時の温度条件が異なることを理解する。',
        unit_explanation:
          '各時刻の気温は℃。差分は℃またはK、時間変化率は℃/hで表す。温度の比率ではなく温度差を使う。',
        factors: [
          '地表面の日射加熱と夜間放射冷却',
          '雲の出入り、風、地表面水分、海陸風',
          '前線や降水、暖気・寒気の移流、都市域の熱環境',
        ],
        high_meaning:
          '同じ時刻の比較対象より高ければ、その時間帯の暖かさが強い。単一の時刻値だけで日最高値や熱中症危険度を判断しない。',
        low_meaning:
          '同時刻の比較対象より低ければ、その時間帯が冷えている。霜や凍結は表面温度・湿度等も必要。',
        example:
          '例：12時18℃、13時20℃、14時19℃なら、13時は前時刻より2℃高い。3点だけの平均は19℃だが、一日の平均や真の日最高値はこの3点だけでは求められない。',
        principle:
          '時系列とは時間順に並べた標本列である。連続的に変わる気温を1時間間隔で取り出すと日内の緩やかな変動は追いやすいが、短時間の急変や時刻間の極値は見逃し得る。測定器の熱応答や設置環境、モデルの時間内挿も結果に影響する。時別の値は瞬間・正時の代表値として扱い、1時間平均とは原典の定義なしに同一視しない。',
        mechanism:
          '晴天で地表付近の気温は日の出後に上昇しやすいが、正午の最大日射と最高気温は必ずしも同時でない。地面と空気が受ける熱の出入りが釣り合う時刻によりピークが決まる。日没後は地面が冷え、弱風時には地表近傍に逆転層が生じることもある。風向変化や前線が通過すると、日射の周期とは異なる急変が起こる。',
        measurement:
          '気象官署では所定の環境に置いた温度計の観測を時系列化する。Portalの実装はOpen-Meteo hourly temperature_2mを取得し、JSTの0時を起点に24個の値（欠測はnull）をpayload.extra.hourly_valuesへ格納。coverage.valid_hoursとexpectedで有効時刻数を管理する。モデル予報とERA5再解析は別系列であり、同じ格子でも予報の発表時点が異なれば値が変わり得る。',
        instruments: ['地上気温計・放射遮蔽（観測の場合）', '数値予報モデルと時系列出力（Portal）'],
        formulas: [
          {
            expression: 'Tₕ = T(t₀ + hΔt)',
            note: 't₀：JST 0時、h=0,…,23、Δt=1 h。欠測値は0℃に置換しない。',
          },
          { expression: 'ΔTₕ = Tₕ − Tₕ₋₁', note: '隣接時刻の差。両値があるときだけ計算する。' },
          {
            expression: 'T̄ = (1/N) Σₕ Tₕ',
            note: 'カードの代表値は有効時刻N個の平均。24時刻の個別値とは異なる。',
          },
        ],
        cautions:
          '時別値の0時と24時の属する日を取り違えない。正時値の最大は日最高気温と常に一致するわけではない。欠測を挟んで線をつながず、部分平均を完全日平均と同列に評価しない。予報同士も発表時点・予報リードタイムを揃えるとより適切。',
        disciplines: ['地上気象・境界層', '時系列・信号処理', '建築設備・電力負荷計測'],
        evaluation_rules: {
          scalar: false,
          description:
            'この項目は時系列を本体とするため、代表平均のZスコアによる時別気温評価は行わない。選択した保存レコードに含まれる時別値を表示し、欠測は—とする。過去の日の同時刻との比較は、同一系列・時刻・日界の照合を行う追加実装が必要。既存の前日差等は代表平均の差にすぎない。',
        },
        applications: [
          '公共施設での空調起動・停止時刻と外気温の照合',
          '電力需要の時刻別変動を理解するための外部条件',
          '屋外設備や凍結対策の運用検討。実測・予報・機器表面温度を目的に応じて使い分ける。',
        ],
        municipal_relevance:
          '施設管理では日電力量だけでなく時刻別電力と外気温を組み合わせると、空調起動後の負荷の立ち上がりや運転時間帯との関係を検討しやすい。現場での作業判断には最新の警報・現地測定も必要。',
        electrical_relevance:
          '機器の周囲温度による許容電流・冷却条件、時刻別受電負荷、ピークカットの検討に関連する。外気2m気温は盤内やケーブルの温度ではない。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 5, theme: '時別観測・気温日変化' },
          { id: 'bmee', name: '建築設備士', stars: 4, theme: '時刻別空調負荷' },
          {
            id: 'energy',
            name: 'エネルギー管理士・電気',
            stars: 4,
            theme: '時系列電力負荷と外気条件',
          },
          { id: 'arch', name: '一級建築士', stars: 3, theme: '環境・設備、熱環境' },
        ],
        related_metrics: [
          { id: 'WX.03', relation: '日平均との関係' },
          { id: 'WX.01', relation: '日最高との違い' },
          { id: 'WX.02', relation: '日最低との違い' },
          { id: 'WX.07', relation: '変動幅' },
        ],
        metric_id: 'WX.04',
        title_ja: '気温（時別）',
        unit: '℃',
        content_status: '作成済み',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [
          {
            path: 'figures/WX.04/temperature.svg',
            alt: '24時刻の気温標本を示す仮想日',
            caption: '気温の時間集計・自作模式図',
            source: '作成者による仮想例（原典の図の転載ではない）',
          },
        ],
        references: [
          {
            title: '気象庁：気温、湿度（気象用語）',
            url: 'https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Weather Forecast API（2m気温・日別/時別変数）',
            url: 'https://open-meteo.com/en/docs',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Historical Weather API（再解析）',
            url: 'https://open-meteo.com/en/docs/historical-weather-api',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：過去の気象データ・ダウンロード（データの種類と品質）',
            url: 'https://www.data.jma.go.jp/risk/obsdl/top/help1.html',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：日データの計算方法（日界・観測値）',
            url: 'https://www.data.jma.go.jp/cpd/monitor/dailyview/method.html',
            checked_at: '2026-12-07',
          },
        ],
      },
      'WX.07': {
        title_en: 'Diurnal air temperature range',
        summary:
          '同じ一日の最高気温と最低気温の差。平均的な暖かさではなく、一日の寒暖の振幅を表す。',
        definition:
          '日較差DTRは同一地点・同一日界・同一系列の日最高気温から日最低気温を引いた非負の温度差。PortalではOpen-Meteoの日別最高・最低から同一応答内で計算する。気象庁の実測日較差と定義は同様でも観測点・格子・時間解像度が異なる。',
        purpose:
          '昼夜の温度変動、地表面の熱環境、雲や風の影響を理解し、設備の温度変化や農業・生活環境を考えるために使う。',
        unit_explanation:
          '℃の差として表示するが、温度差はKでも数値が同じ。日較差は原則0以上。絶対温度とは異なり温度差の比は数学上定義可能だが、基準が小さい場合は比率が過大になりやすいため、本Portalでは絶対差を優先する。',
        factors: [
          '昼間の短波放射加熱と夜間の長波放射冷却',
          '雲量、水蒸気、土壌水分、風による混合',
          '海陸の熱容量差、地形、都市の蓄熱、寒暖気の移流',
        ],
        high_meaning:
          '最高と最低の隔たりが大きい。日中の昇温、夜間の冷え込み、前線通過など複数の原因があり、値だけで晴天と断定できない。',
        low_meaning:
          '一日の変動幅が小さい。曇天、強い混合、海洋の影響などが候補となるが、ずっと暑い日とずっと寒い日を区別するには平均気温を見る。',
        example:
          '例：日最高20℃・最低8℃なら12℃。最高12℃・最低0℃でも12℃であり、寒暖の振幅は同じでも設備の冷暖房条件は異なる。',
        principle:
          '地表面に入る短波放射や大気・地面の長波放射、顕熱と潜熱、地中や建物への蓄熱によって日内温度変化が生じる。乾燥した地表では蒸発冷却が弱くなり、晴天・弱風の夜には地表付近が冷えやすい場合がある。水域は熱容量と混合により温度変動を緩和しやすい。これらの相互作用が日較差の大小に関係する。',
        mechanism:
          '日中は地面から空気への顕熱供給で昇温し、夜間は地表の放射冷却や安定層の形成で気温が低下することがある。厚い雲は昼間の日射を減らし、夜間は下向き長波放射を増やすため日較差を小さくする場合がある。ただし寒冷前線通過で最高値が早朝、最低値が夜になるなど、日較差は純粋な昼夜振幅ではない場合もある。',
        measurement:
          'Portalは日別最高temperature_2m_maxと最低temperature_2m_minが同一モデル応答で有効な場合に差を算出する。格子・対象日・データ種別を揃え、最高が最低を下回る不整合を排除する。気象観測では観測機器と極値のサンプリング間隔も確認する。',
        instruments: ['通風式気温計・極値記録（実測の場合）', '数値予報の日別極値（Portal）'],
        formulas: [
          {
            expression: 'DTR = Tmax − Tmin ≥ 0',
            note: 'Tmax,Tmin：同一対象日の気温極値（℃）。DTRの単位は温度差℃。',
          },
          {
            expression: 'DTR = 2A  （正弦波近似の場合）',
            note: 'T(t)=T̄+A cos(ωt+φ) と仮定した場合。Aは振幅（K）、ωは角周波数（rad/h）、φは位相。実際の日変化が正弦波であるとは限らない。',
          },
          {
            expression: 'ΔL = αL₀ΔT',
            note: '線膨張の近似。αは線膨張係数（1/K）、L₀は長さ（m）。部材温度差は外気日較差と同じとは限らない。',
          },
        ],
        cautions:
          '別地点・別日・別系列の最高と最低を引かない。日較差は日平均からの偏差でも前日差でもない。モデル日別極値と時別気温配列から求める最大−最小は標本条件が異なり得る。',
        disciplines: ['地上気象・都市気候', '建築環境工学', '熱膨張・材料工学'],
        evaluation_rules: {
          scalar: true,
          description:
            '同一の日界・格子・モデル系列から求めた日較差を比較する。変化は温度差で示し、過去30日分のZスコアは記述統計として扱う。季節・雲量・風などに依存するため普遍的な正常範囲を置かない。小さな基準値との百分率比較は行わない。',
        },
        applications: [
          '空調の昼夜切替・暖房と冷房の運転条件の検討',
          '屋外設備・建築部材の温度繰返し変化、結露リスクの検討（露点・部材表面温度も必要）',
          '都市気候や海陸の熱容量差の学習',
        ],
        municipal_relevance:
          '公共建築・屋外設備の温度環境を理解し、点検時の結露や熱変形を考える手掛かりになる。施設の設計温度、屋外露出部の表面温度、メーカー許容条件は別途確認する。',
        electrical_relevance:
          '屋外盤や配線、ケーブル支持部の温度変化と材料の熱伸縮に関連する。日較差だけでケーブル容量・絶縁劣化・結露の有無を判定しない。',
        qualifications: [
          { id: 'met', name: '気象予報士', stars: 5, theme: '日変化、地表面熱収支' },
          { id: 'arch', name: '一級建築士', stars: 4, theme: '環境・設備、熱環境と材料' },
          { id: 'bmee', name: '建築設備士', stars: 3, theme: '外気条件、設備運用' },
          { id: 'energy', name: 'エネルギー管理士・電気', stars: 3, theme: '冷暖房負荷の変動' },
        ],
        related_metrics: [
          { id: 'WX.01', relation: '最高気温' },
          { id: 'WX.02', relation: '最低気温' },
          { id: 'WX.03', relation: '平均とは異なる量' },
          { id: 'WX.04', relation: '日内時系列' },
          { id: 'WX.29', relation: '雲量' },
        ],
        metric_id: 'WX.07',
        title_ja: '日較差',
        unit: '℃',
        content_status: '作成済み',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [
          {
            path: 'figures/WX.07/temperature.svg',
            alt: '最高と最低の差を示す仮想日',
            caption: '気温の時間集計・自作模式図',
            source: '作成者による仮想例（原典の図の転載ではない）',
          },
        ],
        references: [
          {
            title: '気象庁：気温、湿度（気象用語）',
            url: 'https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Weather Forecast API（2m気温・日別/時別変数）',
            url: 'https://open-meteo.com/en/docs',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Historical Weather API（再解析）',
            url: 'https://open-meteo.com/en/docs/historical-weather-api',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：過去の気象データ・ダウンロード（データの種類と品質）',
            url: 'https://www.data.jma.go.jp/risk/obsdl/top/help1.html',
            checked_at: '2026-12-07',
          },
          {
            title: '気象庁：日データの計算方法（日界・観測値）',
            url: 'https://www.data.jma.go.jp/cpd/monitor/dailyview/method.html',
            checked_at: '2026-12-07',
          },
        ],
      },
    },
  },
  'AIR.json': {
    version: '5.2.4',
    category: 'AIR',
    items: {
      'AIR.01': {
        metric_id: 'AIR.01',
        title_ja: 'PM2.5',
        unit: 'μg/m³',
        content_status: '作成中',
        revision: 1,
        updated_at: '2026-12-07',
        related_questions: [],
        typical_range: null,
        figures: [],
        title_en: 'Fine particulate matter (PM2.5)',
        abbreviation: 'PM2.5',
        summary: '大気中に浮遊する微小粒子の質量濃度。呼吸器への影響や大気環境の把握に利用される。',
        definition:
          '空気動力学的な粒径約2.5 µm以下の粒子に対応する質量濃度。Portalの現行モデル系列はCAMSに由来する地表付近のモデル濃度で、固定測定局の実測値ではない。',
        purpose: '大気汚染の傾向と発生・移流を把握し、曝露低減や環境管理の参考とする。',
        unit_explanation: 'μg/m³：1立方メートルの空気当たりの粒子質量（マイクログラム）。',
        factors: [
          '燃焼などの直接排出',
          '前駆物質からの二次粒子生成',
          '風による移流・混合、降水による除去',
        ],
        high_meaning: '粒子の質量濃度が高い。濃度と曝露時間の双方が健康リスクに関係する。',
        low_meaning: '粒子質量濃度が低いが、他の汚染物質まで低いとは限らない。',
        example: '大気モデルの高濃度予報を見た際は自治体の実測や注意情報を併せて確認する。',
        principle:
          '粒径分布のうち、所定の分粒特性を満たす微粒子の質量を空気体積で割る。粒径は幾何学的直径だけでなく空気中での運動特性が関係する。',
        mechanism: '一次粒子に加え、SO₂・NOx・有機化合物等から化学反応で生成される二次粒子がある。',
        measurement:
          '実測は分粒装置を通した粒子質量の測定などを行う。PortalはOpen-Meteo/CAMSのモデル値を集計する系列を使用する。',
        instruments: ['分粒装置・フィルター秤量（実測例）', 'β線吸収式などの自動測定器（実測例）'],
        formulas: [
          {
            expression: 'C = m / V',
            note: 'm：対象粒子の質量（μg）、V：採取空気体積（m³）。実測の概念式。',
          },
        ],
        cautions:
          '単位、粒径区分、平均時間、測定法、湿度の影響を区別する。日本の法令・環境基準の達成判定にモデル値を直接用いない。',
        disciplines: ['大気化学', '環境工学', '公衆衛生'],
        evaluation_rules: {
          scalar: true,
          description:
            '同一モデル格子の日平均として保存されている値を比較する。公式環境基準との適合判定は測定法・期間が確認できるまで実施しない。',
        },
        applications: ['大気環境監視', '集じん設備・ろ過の学習', '健康リスクの情報提供'],
        municipal_relevance: '環境部門の測定・監視、公共施設の換気計画の参考。',
        electrical_relevance: '測定器の電源・通信、空調フィルター監視などに関係する。',
        qualifications: [
          { id: 'polA', name: '公害防止管理者・大気', stars: 5, theme: '大気概論・ばいじん' },
          { id: 'arch', name: '一級建築士', stars: 3, theme: '換気・空気環境' },
          { id: 'bmee', name: '建築設備士', stars: 3, theme: '空調・ろ過' },
        ],
        related_metrics: [
          { id: 'AIR.02', relation: '粒径区分' },
          { id: 'AIR.04', relation: '二次生成に関係' },
          { id: 'AIR.16', relation: '日最大との比較' },
        ],
        references: [
          {
            title: '米国EPA：Particulate Matter Basics',
            url: 'https://www.epa.gov/pm-pollution/particulate-matter-pm-basics',
            checked_at: '2026-12-07',
          },
          {
            title: 'Open-Meteo：Air Quality API',
            url: 'https://open-meteo.com/en/docs/air-quality-api',
            checked_at: '2026-12-07',
          },
        ],
      },
    },
  },
};
  /* Encyclopedia content contract: no network, storage, or DOM dependencies. */
function createEncyclopediaValidator() {
  const ID528 = /^[A-Z]+\.\d+$/,
    STATUS528 = ['未作成', '作成中', '作成済み', '出典確認済み', '検証済み', '要更新'],
    TABS528 = ['basic', 'theory', 'evaluation', 'practice'];
  const obj528 = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str528 = (x) => typeof x === 'string' && x.trim().length > 0;
  function path528(id, kind) {
    if (!ID528.test(id)) throw Error('不正な観測ID');
    return kind + '/' + id + '.json';
  }
  function https528(u) {
    try {
      return new URL(u).protocol === 'https:';
    } catch {
      return false;
    }
  }
  function wiki528(w) {
    return (
      obj528(w) &&
      str528(w.summary) &&
      str528(w.scope) &&
      str528(w.difference) &&
      str528(w.checked_at) &&
      ['ja', 'en'].some((k) => w[k] != null) &&
      ['ja', 'en'].every(
        (k) =>
          w[k] === null ||
          (obj528(w[k]) &&
            str528(w[k].title) &&
            https528(w[k].url) &&
            new URL(w[k].url).hostname === k + '.wikipedia.org'),
      )
    );
  }
  function validDepth(entry) {
    const depth = entry.learning_depth;
    if (depth === undefined) return true;
    const shape = (value, keys) =>
      obj528(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((key) => Object.hasOwn(value, key));
    const list = (value, min, max) =>
      Array.isArray(value) && value.length >= min && value.length <= max;
    const unique = (value) => new Set(value).size === value.length;
    const section = (ref) => {
      if (!TABS528.includes(ref.tab) || !Number.isInteger(ref.index) || ref.index < 0) return null;
      const chapter = entry.article.sections[ref.tab]?.[ref.index];
      return chapter?.title === ref.title ? chapter : null;
    };
    if (!shape(depth, ['version', 'L1', 'L2', 'L3']) || depth.version !== 1) return false;
    for (const [level, seconds, min, max, figMin, figMax] of [
      ['L1', 30, 3, 4, 1, 1],
      ['L2', 180, 3, 8, 2, 3],
    ]) {
      const item = depth[level];
      if (
        !shape(item, ['seconds', 'paragraphs', 'figures', 'chapters', 'refs']) ||
        item.seconds !== seconds ||
        !list(item.paragraphs, min, max) ||
        !item.paragraphs.every((p) => str528(p) && p.length <= 600) ||
        !list(item.figures, figMin, figMax) ||
        !unique(item.figures) ||
        !item.figures.every(
          (id) => typeof id === 'string' && Object.hasOwn(entry.article.figures, id),
        ) ||
        !list(item.refs, 1, 30) ||
        !unique(item.refs) ||
        !item.refs.every((id) => entry.references.some((r) => r.id === id)) ||
        !list(item.chapters, 1, 10) ||
        !item.chapters.every((ref) => shape(ref, ['tab', 'index', 'title']) && section(ref))
      )
        return false;
    }
    const item = depth.L3;
    return (
      shape(item, ['seconds', 'chapters']) &&
      item.seconds === 900 &&
      list(item.chapters, 1, 20) &&
      item.chapters.every((ref) => {
        if (!shape(ref, ['tab', 'index', 'title', 'blocks'])) return false;
        const chapter = section(ref);
        return (
          chapter &&
          list(ref.blocks, 1, 100) &&
          unique(ref.blocks.map((block) => block?.index)) &&
          ref.blocks.every(
            (block) =>
              shape(block, ['index', 'type']) &&
              Number.isInteger(block.index) &&
              block.index >= 0 &&
              chapter.blocks[block.index]?.type === block.type,
          )
        );
      })
    );
  }
  function valid528(e, m) {
    if (
      !obj528(e) ||
      e.metric_id !== m.id ||
      e.title_ja !== m.name ||
      e.unit !== m.unit ||
      !str528(e.title_en) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.updated_at || '') ||
      !Number.isSafeInteger(e.revision) ||
      e.revision < 1 ||
      !STATUS528.includes(e.content_status) ||
      e.content_status === '未作成' ||
      !wiki528(e.wikipedia) ||
      !obj528(e.article) ||
      e.article.version !== 1 ||
      !str528(e.article.title) ||
      !str528(e.article.lead) ||
      !obj528(e.article.sections) ||
      !obj528(e.article.figures) ||
      !Array.isArray(e.references) ||
      !e.references.length ||
      !Array.isArray(e.qualifications) ||
      !Array.isArray(e.related_metrics)
    )
      return false;
    const refs = new Set(e.references.map((x) => x.id));
    if (
      refs.size !== e.references.length ||
      !e.references.every(
        (x) =>
          str528(x.id) &&
          str528(x.title) &&
          str528(x.organization) &&
          https528(x.url) &&
          str528(x.section) &&
          /^\d{4}-\d{2}-\d{2}$/.test(x.checked_at || ''),
      )
    )
      return false;
    if (
      !Object.values(e.article.figures).every(
        (f) =>
          obj528(f) &&
          typeof f.path === 'string' &&
          f.path.startsWith('figures/' + m.id + '/') &&
          /^figures\/[A-Z]+\.\d+\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/.test(f.path) &&
          str528(f.alt) &&
          str528(f.caption) &&
          str528(f.source),
      )
    )
      return false;
    if (
      !e.related_metrics.every((q) => obj528(q) && ID528.test(q.id) && str528(q.relation)) ||
      !e.qualifications.every(
        (q) =>
          str528(q.id) &&
          Number.isInteger(q.stars) &&
          q.stars >= 1 &&
          q.stars <= 5 &&
          str528(q.name) &&
          str528(q.theme),
      )
    )
      return false;
    const validSections = TABS528.every(
      (k) =>
        Array.isArray(e.article.sections[k]) &&
        e.article.sections[k].length &&
        e.article.sections[k].every(
          (s) =>
            str528(s.title) &&
            str528(s.depth) &&
            Array.isArray(s.blocks) &&
            s.blocks.length &&
            Array.isArray(s.refs) &&
            s.refs.every((id) => refs.has(id)) &&
            s.blocks.every(
              (b) =>
                obj528(b) &&
                (['text', 'key'].includes(b.type)
                  ? str528(b.text)
                  : b.type === 'math'
                    ? str528(b.latex) && str528(b.note)
                    : b.type === 'figure'
                      ? Object.hasOwn(e.article.figures, b.id)
                      : b.type === 'quiz'
                        ? str528(b.question) && str528(b.answer)
                        : b.type === 'simulation' &&
                          m.id === 'WX.01' &&
                          ['lag', 'balance'].includes(b.id)),
            ),
        ),
    );
    return validSections && validDepth(e);
  }
  const stable528 = (x) =>
    Array.isArray(x)
      ? x.map(stable528)
      : obj528(x)
        ? Object.fromEntries(
            Object.keys(x)
              .sort()
              .map((k) => [k, stable528(x[k])]),
          )
        : x;
  function validStatus528(v, m) {
    return (
      obj528(v) &&
      v.contract_version === 1 &&
      v.metric_id === m.id &&
      v.title_ja === m.name &&
      v.unit === m.unit &&
      STATUS528.includes(v.status) &&
      v.status !== '未作成' &&
      Number.isSafeInteger(v.revision) &&
      v.revision >= 1
    );
  }
  return { STATUS528, wiki528, valid528, validStatus528, path528, obj528, stable528 };
}
  /* Static content retrieval, revision precedence, and verified offline cache. */
function createEncyclopediaRepository(BASE, VER, SCHEMA, bundled524, validator) {
  const { STATUS528, wiki528, valid528, validStatus528, path528, obj528, stable528 } = validator;
  const cache = new Map(),
    pending = new Map();
  const url = (path) =>
    new URL(path + '?v=' + (/^(items|status)\//.test(path) ? VER : '5.2.6'), BASE).href;
  const fallback524 = new Set();
  async function json(path) {
    if (cache.has(path)) return cache.get(path);
    if (!pending.has(path))
      pending.set(
        path,
        (async () => {
          try {
            const r = await fetch(url(path), { credentials: 'same-origin' });
            if (!r.ok) throw Error('解説ファイル HTTP ' + r.status + '：' + url(path));
            const v = await r.json();
            if (v.version !== SCHEMA || !v.items || typeof v.items !== 'object')
              throw Error('解説ファイルの版または構造不一致');
            cache.set(path, v);
            return v;
          } catch (e) {
            if (!Object.hasOwn(bundled524, path)) throw e;
            fallback524.add(path);
            console.warn('百科事典：同梱の5.2.6互換データを使用', path, e.message);
            return bundled524[path];
          }
        })().finally(() => pending.delete(path)),
      );
    return pending.get(path);
  }
  const meta528 = new Map(),
    TTL528 = 300000;
  async function fetch528(path) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 8000);
    try {
      const r = await fetch(url(path), {
        credentials: 'same-origin',
        cache: 'no-cache',
        signal: controller.signal,
      });
      if (r.status === 404) return null;
      if (!r.ok) throw Error('HTTP ' + r.status);
      const text = await r.text();
      if (text.length > (path.startsWith('status/') ? 4096 : 2000000))
        throw Error('解説ファイル容量超過');
      return JSON.parse(text);
    } finally {
      clearTimeout(timer);
    }
  }
  const verified528 = new Map(),
    warnings528 = new Map();
  async function previous528(m) {
    if (verified528.has(m.id)) return verified528.get(m.id);
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1'),
        r = await c.match(url(path528(m.id, 'items')));
      if (r) {
        const e = await r.json();
        if (valid528(e, m)) {
          verified528.set(m.id, e);
          return e;
        }
      }
    } catch (_) {}
    return null;
  }
  async function remember528(m, e) {
    verified528.set(m.id, e);
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1');
      await c.put(
        url(path528(m.id, 'items')),
        new Response(JSON.stringify(e), { headers: { 'Content-Type': 'application/json' } }),
      );
    } catch (_) {}
  }
  async function individual528(m) {
    warnings528.delete(m.id);
    const saved = await previous528(m);
    try {
      const v = await fetch528(path528(m.id, 'items'));
      if (v === null) {
        if (saved) warnings528.set(m.id, '公開個別ファイル未取得：前回確認済みの個別解説を使用');
        return saved;
      }
      const e = v.items?.[m.id];
      if (
        v.version !== SCHEMA ||
        v.contract_version !== 1 ||
        v.category !== m.category ||
        !obj528(v.items) ||
        Object.keys(v.items).length !== 1 ||
        !valid528(e, m)
      )
        throw Error('個別解説のデータ規格不一致');
      if (saved && saved.revision >= e.revision) {
        if (
          saved.revision > e.revision ||
          JSON.stringify(stable528(saved)) !== JSON.stringify(stable528(e))
        )
          warnings528.set(
            m.id,
            '公開版が古い、または同一改訂番号に異なる本文があるため保存済み版を使用',
          );
        return saved;
      }
      await remember528(m, e);
      return e;
    } catch (err) {
      if (saved) {
        warnings528.set(m.id, err.message + '：前回確認済みの個別解説を使用');
        return saved;
      }
      throw err;
    }
  }
  async function legacy528(m) {
    const mf = await json('manifest.json'),
      meta = mf.items[m.id];
    if (!meta?.file || meta.status === '未作成') return null;
    if (meta.file !== m.category + '.json' && meta.file !== m.id + '.json')
      throw Error('分類不一致');
    try {
      const e = (await json(meta.file)).items[m.id];
      if (!e || e.metric_id !== m.id) throw Error('解説ID不一致');
      return e;
    } catch (err) {
      if (meta.file === m.id + '.json') {
        const e = (await json(m.category + '.json')).items[m.id];
        if (e?.metric_id === m.id) return e;
      }
      throw err;
    }
  }
  async function resolve528(c) {
    let newer = null,
      older = null,
      error = '';
    try {
      newer = await individual528(c.m);
    } catch (e) {
      error = e.message;
    }
    try {
      older = await legacy528(c.m);
    } catch (e) {
      if (!newer) error += (error ? '／' : '') + e.message;
    }
    if (newer && (!older || newer.revision > (older.revision || 0)))
      return { entry: newer, error: warnings528.get(c.m.id) || '' };
    return {
      entry: older,
      error: error || (newer ? '個別解説が旧版より古いため既存版を使用' : ''),
    };
  }
  let metaLoaded528 = false;
  async function loadMeta528(catalog) {
    if (metaLoaded528) return;
    metaLoaded528 = true;
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1'),
        r = await c.match(new URL('status-cache-local.json', BASE).href);
      if (!r) return;
      const v = await r.json();
      for (const m of catalog) {
        const e = v[m.id];
        if (validStatus528(e, m) && !meta528.has(m.id))
          meta528.set(m.id, { time: 0, value: e, confirmed: false });
      }
    } catch (_) {}
  }
  async function saveMeta528() {
    try {
      const c = await caches.open('nexus-encyclopedia-verified-v1'),
        v = Object.fromEntries(
          [...meta528].filter(([k, x]) => x.value).map(([k, x]) => [k, x.value]),
        );
      await c.put(
        new URL('status-cache-local.json', BASE).href,
        new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } }),
      );
    } catch (_) {}
  }
  async function status528(m) {
    const old = meta528.get(m.id);
    if (old && Date.now() - old.time < TTL528) return old;
    const path = path528(m.id, 'status');
    try {
      let v;
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 5000);
      try {
        const head = await fetch(url(path), {
          method: 'HEAD',
          credentials: 'same-origin',
          cache: 'no-cache',
          signal: controller.signal,
        });
        if (head.status === 404) v = null;
      } catch (_) {
      } finally {
        clearTimeout(timer);
      }
      if (v === undefined) v = await fetch528(path);
      if (v !== null && !validStatus528(v, m)) throw Error('整備情報の規格不一致');
      if (
        old?.value &&
        (!v ||
          v.revision < old.value.revision ||
          (v.revision === old.value.revision && v.status !== old.value.status))
      )
        throw Error('整備情報の版が古い、または競合');
      const result = { time: Date.now(), value: v, confirmed: true };
      meta528.set(m.id, result);
      return result;
    } catch (e) {
      const result = { time: 0, value: old?.value || null, confirmed: false };
      meta528.set(m.id, result);
      return result;
    }
  }
  return { url, fallback524, json, meta528, resolve528, loadMeta528, saveMeta528, status528 };
}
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
  const validator = createEncyclopediaValidator();
  const { STATUS528, wiki528 } = validator;
  const { url, fallback524, json, meta528, resolve528, loadMeta528, saveMeta528, status528 } =
    createEncyclopediaRepository(BASE, VER, SCHEMA, bundled524, validator);

  function editorialLegend526() {
    const legend = E('details', null, 'world526-legend');
    legend.append(E('summary', '色・マーカーの見方'));
    const guide = E('div');
    for (const [role, label] of [
      ['critical', '注意・誤解'],
      ['principle', '科学原理'],
      ['practice', '実務'],
      ['number', '重要数値'],
      ['advanced', '発展知識'],
      ['contrast', '比較・条件'],
      ['definition world526-marker', '最重要事項'],
    ]) {
      guide.append(E('span', label, 'world526-emphasis world526-ink-' + role));
    }
    legend.append(guide);
    return legend;
  }
  function wikipedia528(c) {
    let w = c.entry?.wikipedia;
    const d = E('details', null, 'world528-wiki');
    d.open = c.wikiOpen !== false;
    d.ontoggle = () => {
      if (d.isConnected) c.wikiOpen = d.open;
    };
    d.append(E('summary', 'Wikipediaによる導入'));
    if (wiki528(w)) {
      try {
        d.dataset.editorialDensity =
          localStorage.getItem('nexus.encyclopedia.editorialDensity.v1') || 'normal';
      } catch {
        d.dataset.editorialDensity = 'normal';
      }
      const summary = E('section', null, 'world528-wiki-intro');
      summary.append(E('h4', '基本概念'));
      for (const paragraph of wikipediaParagraphs526(w.summary))
        summary.append(E('p', paragraph, 'world526-editorial world526-key'));
      const difference = E('section', null, 'world528-wiki-difference');
      difference.append(E('h4', '世界観測データとの違い'), E('small', w.scope));
      for (const paragraph of wikipediaParagraphs526(w.difference))
        difference.append(E('p', paragraph, 'world526-editorial world526-key'));
      d.append(summary, difference);
      applyEditorial526(d, c.entry, wikipediaEditorialRules526(c.entry));
      if (d.querySelector('.world526-emphasis')) d.insertBefore(editorialLegend526(), summary);
      let links = E('p');
      for (const [k, l] of [
        ['ja', '日本語'],
        ['en', 'English'],
      ]) {
        if (links.childNodes.length) links.append(document.createTextNode('　'));
        links.append(
          w[k]
            ? safeLink(w[k].url, l + '｜' + w[k].title + ' ↗')
            : E('span', l + '：対応記事未確認'),
        );
      }
      d.append(links, E('small', '独自要約・参照日：' + w.checked_at));
      if (w.attribution) d.append(E('small', w.attribution));
    } else
      d.append(
        E(
          'p',
          c.loading
            ? '導入を読み込み中…'
            : 'Wikipedia導入は未整備です。確認済みの個別解説が追加されるまで表示しません。',
        ),
      );
    return d;
  }

  function safeLink(href, label) {
    try {
      const u = new URL(href);
      if (u.protocol !== 'https:') return E('span', '出典URL未確認');
      const a = E('a', label);
      a.href = u.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      return a;
    } catch {
      return E('span', '出典URL未確認');
    }
  }
  function section(parent, title, value, editorial = false) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    parent.append(E('h3', title));
    if (Array.isArray(value)) {
      const ul = E('ul');
      for (const t of value) ul.append(E('li', t, editorial ? 'world526-editorial' : undefined));
      parent.append(ul);
    } else parent.append(E('p', value, editorial ? 'world526-editorial' : undefined));
  }
  function table(parent, rows) {
    let t = E('table');
    for (const [k, v] of rows) {
      let tr = E('tr'),
        th = E('th', k),
        td = E('td', v);
      th.scope = 'row';
      tr.append(th, td);
      t.append(tr);
    }
    parent.append(t);
    return t;
  }
  let dialog,
    main,
    header,
    body,
    footer,
    tabbar,
    context,
    serial = 0,
    returnFocus;
  function init() {
    if (dialog) return;
    let style = E('style');
    style.textContent = `.world-depth-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 14px}.world523-main .world-depth-card{display:grid;gap:6px;min-height:64px;padding:10px 12px;text-align:left;border:1px solid color-mix(in srgb,var(--depth-color) 35%,transparent);background:color-mix(in srgb,var(--depth-color) 5%,transparent)}.world523-main .world-depth-card[aria-pressed=true]{border:2px solid var(--depth-color);background:color-mix(in srgb,var(--depth-color) 12%,transparent)}.world-depth-card span{font-size:.85em}.world-depth-track{height:4px;border-radius:5px;background:#8883;overflow:hidden}.world-depth-track>span{display:block;height:100%;background:var(--depth-color)}@media(max-width:600px){.world-depth-grid{grid-template-columns:1fr}}.world523-open{font-size:.8rem;margin:3px 0;padding:4px 8px;cursor:pointer}.world523-dialog{box-sizing:border-box;width:min(880px,95vw);max-width:95vw;max-height:92dvh;padding:0;border:1px solid #8887;border-radius:18px;color:var(--text,var(--fg,CanvasText));background:var(--card,Canvas);overflow:auto;overscroll-behavior:contain}.world523-dialog::backdrop{background:#0009}.world523-main{padding:18px 22px;line-height:1.7;overflow-wrap:anywhere;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic",sans-serif}.world523-main button,.world523-main select,.world523-main input{font:inherit;color:inherit;background:transparent;border:1px solid #8886;border-radius:9px;padding:5px 10px;max-width:100%;cursor:pointer}.world523-main button:hover{background:#8881}.world523-main button:disabled{opacity:.5;cursor:default}.world523-main a{color:inherit;text-decoration:underline}.world523-main h2{font-size:1.2rem;margin:.2em 0}.world523-main h3{font-size:1rem;margin:1em 0 .3em}.world523-main p{white-space:pre-wrap;margin:.35em 0 .8em}.world523-main small{display:block;opacity:.8}.world523-top{display:flex;justify-content:space-between;gap:12px;align-items:start}.world523-head{display:flex;gap:12px;align-items:center}.world523-icon{flex:none;width:64px;height:64px;object-fit:contain;border-radius:12px;background:#64748b22;display:grid;place-items:center;font-weight:bold}.world523-value{font-size:1.65rem;font-weight:700;color:#1c9988}.world523-tabs,.world523-actions{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.world523-tabs button[aria-selected=true],.world523-actions button[aria-pressed=true]{outline:2px solid #8a5ad2;outline-offset:1px;font-weight:bold}.world523-main table{width:100%;border-collapse:collapse;font-size:.9rem;margin:8px 0}.world523-main th,.world523-main td{border-bottom:1px solid #8884;padding:8px 4px;text-align:left;vertical-align:top;white-space:normal}.world523-main th{width:42%}.world523-main figure{margin:12px 0}.world523-main figure img{max-width:100%;height:auto}.world523-main math{font-size:1.2em;max-width:100%;overflow-x:auto}.world523-formula{padding:8px;overflow:auto;text-align:center}.world523-main select{max-width:100%;white-space:normal}.world523-main a{overflow-wrap:anywhere}.world523-footer{border-top:1px solid #8885;margin-top:18px;padding-top:8px}.world523-chart{width:100%;height:auto;max-height:230px}.world523-main :focus-visible{outline:2px solid #8a5ad2;outline-offset:2px}@media(max-width:600px){.world523-dialog{width:100%;max-width:100%;height:100dvh;max-height:100dvh;margin:0;border:0;border-radius:0}.world523-main{padding:12px}.world523-icon{width:48px;height:48px}.world523-tabs button{flex:1 1 40%;font-size:.85rem}}
.world526-article{font-size:1.04rem;line-height:1.95;max-width:76ch;margin:auto}.world526-article p{margin:.7em 0 1.1em;white-space:pre-wrap}.world526-kicker{font-size:.74rem;font-weight:700;letter-spacing:.10em;color:#178372}.world526-article .world526-title{font-size:1.8rem;line-height:1.45;letter-spacing:.02em;margin:.5em 0}.world526-lead{font-size:1.12em;font-weight:550;border-left:4px solid #178372;padding-left:14px}.world526-toc{background:#64748b0c;border:1px solid #64748b35;padding:14px;border-radius:10px;margin:18px 0}.world526-toc button{display:block;text-align:left;border:0;padding:4px 0;text-decoration:underline;text-underline-offset:3px;white-space:normal}.world526-chapter{padding:20px 0 10px;border-top:1px solid #8884}.world526-chapter h3{font-size:1.3rem;line-height:1.5;margin:.2em 0 .8em;scroll-margin-top:15px}.world526-depth{font-size:.73rem;letter-spacing:.05em;color:#178372;font-weight:700}.world526-equation{overflow-x:auto;max-width:100%;padding:12px 6px;background:#64748b0a;border-radius:8px;line-height:1.6;text-align:center;margin:12px 0 3px}.world526-equation mjx-container{margin:0!important;min-width:max-content}.world526-equation svg{max-width:none}.world526-article mjx-assistive-mml{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important}.world526-inline{display:inline-block;max-width:100%;overflow-x:auto;vertical-align:middle}.world526-note{font-size:.88rem;opacity:.86;line-height:1.65;margin:.3em 0 1em!important}.world526-figure{margin:20px 0!important;border:1px solid #8883;padding:8px;border-radius:12px}.world526-figure img{display:block;width:100%;border-radius:8px}.world526-figure figcaption{font-size:.88rem;line-height:1.65;margin-top:7px}.world526-key{background:#17837210;border-left:4px solid #178372;padding:12px 15px;border-radius:3px;margin:12px 0}.world526-quiz{padding:12px;border:1px solid #8885;border-radius:8px;margin:15px 0}.world526-quiz summary{cursor:pointer;font-weight:600}.world526-sim{margin:16px 0;padding:14px;background:#64748b09;border:1px solid #8884;border-radius:12px}.world526-sim h4{margin:0 0 10px;font-size:1rem}.world526-sliders label{display:block;margin:10px 0}.world526-sliders input{display:block;width:100%;padding:0;margin:5px 0;accent-color:#178372}.world526-result strong{font-size:1.15em}.world526-sim svg{display:block;width:100%;height:auto}.world526-barrow{font-size:.86rem;margin:6px 0}.world526-track{height:9px;background:#64748b20;border-radius:4px;overflow:hidden}.world526-track i{display:block;height:100%}.world526-main .world526-article{min-width:0}@media(max-width:600px){.world526-article{font-size:1rem;line-height:1.85}.world526-article .world526-title{font-size:1.45rem}.world526-chapter h3{font-size:1.15rem}.world526-sim{padding:10px}}

.world523-dialog .world526-emphasis{font-weight:700}
.world523-dialog .world526-ink-critical{color:#a51d25}
.world523-dialog .world526-ink-principle{color:#1558a6}
.world523-dialog .world526-ink-practice{color:#176740}
.world523-dialog .world526-ink-number{color:#855400}
.world523-dialog .world526-ink-advanced{color:#75429c}
.world523-dialog .world526-ink-contrast{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.world523-dialog.world526-dark-ink .world526-ink-critical{color:#ff9da3}
.world523-dialog.world526-dark-ink .world526-ink-principle{color:#95c7ff}
.world523-dialog.world526-dark-ink .world526-ink-practice{color:#8fe1ad}
.world523-dialog.world526-dark-ink .world526-ink-number{color:#f9ce82}
.world523-dialog.world526-dark-ink .world526-ink-advanced{color:#d6b4ff}

.world523-dialog .world526-marker{background:linear-gradient(transparent 58%,#f4d65a8c 58%,#f4d65a8c 94%,transparent 94%);color:inherit;box-decoration-break:clone;-webkit-box-decoration-break:clone;border-radius:1px}
.world523-dialog .world526-marker.world526-ink-critical{color:#a51d25}
.world523-dialog .world526-marker.world526-ink-principle{color:#1558a6}
.world523-dialog.world526-dark-ink .world526-marker{background:linear-gradient(transparent 58%,#d5ab354f 58%,#d5ab354f 94%,transparent 94%)}
.world523-dialog.world526-dark-ink .world526-marker.world526-ink-critical{color:#ff9da3}
.world523-dialog.world526-dark-ink .world526-marker.world526-ink-principle{color:#95c7ff}
.world523-dialog .world526-ink-number{font-variant-numeric:tabular-nums}
.world523-dialog .world526-ink-contrast{text-decoration-thickness:2px;text-decoration-color:#758f9c;text-underline-offset:4px;text-decoration-skip-ink:auto}
.world523-dialog.world526-dark-ink .world526-ink-contrast{text-decoration-color:#aecbd8}
.world523-dialog .world526-legend{font-size:.8rem;margin:6px 0 14px;color:inherit}
.world523-dialog .world526-legend summary{cursor:pointer;width:fit-content}
.world523-dialog .world526-legend div{display:flex;flex-wrap:wrap;gap:6px 14px;padding:7px 0}
@media(forced-colors:active){.world523-dialog .world526-marker{background:transparent;text-decoration:underline double}}

.world523-dialog .world526-study-tools{border-block:1px solid #8884;margin:8px 0 16px;padding:10px 0}
.world523-dialog .world526-study-controls{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.world523-dialog .world526-study-controls label{font-size:.85rem;display:flex;gap:6px;align-items:center}
.world523-dialog .world526-chapter-nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.world523-dialog .world526-chapter-nav:empty{display:none}
.world523-dialog .world526-chapter-nav select{min-width:0;max-width:100%;flex:1 1 220px}
.world523-dialog .world526-study-hidden{display:none!important}
.world523-dialog .world526-review-panel[hidden],.world523-dialog .world526-personal-notes[hidden]{display:none}
.world523-dialog .world526-review-quote{border-left:3px solid #178372;padding-left:12px}
.world523-dialog [data-editorial-density=none] .world526-emphasis{color:inherit!important;font-weight:inherit;text-decoration:none;background:none!important}
.world523-dialog [data-editorial-density=light] .world526-emphasis:not(.world526-marker):not(.world526-ink-critical){color:inherit;font-weight:inherit;text-decoration:none;background:none}
.world523-dialog [data-editorial-density=strong] .world526-emphasis{font-weight:800;text-decoration:underline;text-underline-offset:3px}
.world523-dialog .world526-recall-word{display:inline;color:inherit;background:#d05a5a22;border:1px solid #b64545;padding:0 7px;min-width:2.8em;font-weight:700;border-radius:4px;line-height:1.5}
.world523-dialog .world526-recall-word[aria-expanded=true]{background:transparent;color:inherit}
.world523-dialog .world526-term-word{display:inline;color:#1558a6;padding:0;border:0;border-radius:0;text-decoration:underline dotted;text-underline-offset:3px;font-weight:700;line-height:inherit}
.world523-dialog.world526-dark-ink .world526-term-word{color:#95c7ff}
.world523-dialog .world526-term-panel{margin:8px 0 14px;border:1px solid #8885;border-radius:8px;padding:10px;background:#64748b0a}
.world523-dialog .world526-personal-notes{margin-top:10px;font-size:.86rem}
.world523-dialog .world526-personal-notes summary{cursor:pointer}
.world523-dialog .world526-personal-notes textarea{box-sizing:border-box;display:block;width:100%;margin:6px 0;padding:8px;font:inherit;color:inherit;background:transparent;border:1px solid #8886;border-radius:6px}
.world523-dialog .world526-note-item{margin-top:8px;padding:6px 0;border-top:1px solid #8884;overflow-wrap:anywhere}
.world523-dialog .world526-personal-mark{background:#b3df9c80;color:inherit;border-bottom:1px solid #278a58;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.world523-dialog.world526-dark-ink .world526-personal-mark{background:#478f5555;border-color:#8fe1ad}

.world528-wiki{margin:14px 0;padding:12px 15px;border:1px solid #8885;border-radius:10px;background:#64748b0a}.world528-wiki summary{font-weight:700;cursor:pointer}.world528-wiki p{margin:.65em 0}.world528-progress{margin:8px 0;min-height:1.5em}
`;
    style.textContent += `.world523-main .official-hero{position:relative;isolation:isolate;box-sizing:border-box;overflow:hidden;border:1px solid #92a7bd66;border-radius:16px;padding:clamp(12px,2.5vw,22px);margin:12px 0 20px;background:radial-gradient(ellipse at 88% 4%,var(--indicator-glow,#79b6e9) 0%,transparent 58%),linear-gradient(145deg,#f7fbff,#eef4fa);color:#142b45;overflow-wrap:anywhere}.official-hero:before{content:"";position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse 90px 28px at 91% 14%,#fff9 0 65%,transparent 70%),radial-gradient(ellipse 60px 20px at 78% 9%,#fff8 0 65%,transparent 70%);pointer-events:none}.official-hero[data-background]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto;background-image:var(--indicator-background)}.world526-dark-ink .official-hero[data-background]:before,.official-hero.dark-preview[data-background]:before{opacity:.22}.official-hero a{color:#175b9b;text-decoration:underline}.official-hero h3{margin:0 0 8px;font-size:clamp(16px,2.4vw,22px);color:inherit}.official-hero .official-meta{font-size:12px;color:#41576d;line-height:1.55;margin:5px 0}.official-hero .official-value-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:#ffffffbb;border:1px solid #9eb6cc55;border-radius:12px;padding:12px;margin:12px 0}.official-hero .official-big{font-size:clamp(24px,5vw,39px);font-weight:800;line-height:1.15;color:#124e89;max-width:100%;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.official-hero .official-state{border-radius:8px;background:#e4edf5;padding:7px 10px;font-weight:700;font-size:14px;flex:1;min-width:min(100%,160px)}.official-hero .official-zones{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,94px),1fr));gap:5px;align-items:stretch;margin:12px 0}.official-hero .official-zone{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;min-height:96px;padding:9px 6px;border:1px solid var(--zone);border-radius:10px;color:#172b42;background:color-mix(in srgb,var(--zone) 19%,#fff);text-align:center;justify-content:center}.official-hero .official-zone[aria-current=true]{outline:3px solid var(--zone);outline-offset:-2px;background:color-mix(in srgb,var(--zone) 34%,#fff)}.official-hero .official-zone strong{font-size:13px;line-height:1.45}.official-hero .official-zone small{color:#34495e;font-size:11px;line-height:1.4}.official-hero .official-pointer{display:block;background:#124e89;color:white;border-radius:6px;padding:4px 3px;font-size:11px;font-weight:800;line-height:1.4}.official-hero .official-track{position:relative;height:7px;border-radius:5px;background:var(--zone);margin:5px 3px}.official-hero .official-dot{position:absolute;top:50%;width:13px;height:13px;border:2px solid #124e89;border-radius:50%;background:white;transform:translate(-50%,-50%)}.official-hero .official-reference{border-left:4px solid #4779b7;background:#ffffffbb;border-radius:8px;padding:12px;margin:10px 0;font-size:14px;line-height:1.65}.official-hero .official-flow{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.official-hero .official-flow>span{flex:1;min-width:min(100%,105px);border:1px solid #9eb6cc;padding:8px;border-radius:8px;background:#ffffffbb;text-align:center;font-size:12px;font-weight:700}.world526-dark-ink .official-hero,.official-hero.dark-preview{background:radial-gradient(ellipse at 90% 4%,#24476b,transparent 65%),#152638;color:#e6eef8}.world526-dark-ink .official-hero .official-meta{color:#c6d8ec}.world526-dark-ink .official-hero a{color:#a8d7ff}.world526-dark-ink .official-hero .official-value-row,.world526-dark-ink .official-hero .official-reference,.world526-dark-ink .official-hero .official-flow>span{background:#21374d;color:#e6eef8}.world526-dark-ink .official-hero .official-big{color:#c6e4ff}.world526-dark-ink .official-hero .official-state{background:#30465d;color:#e6eef8}@media(max-width:480px){.official-hero .official-zones{grid-template-columns:repeat(2,minmax(0,1fr))}.official-hero .official-zone{min-height:90px}}`;
    style.textContent += `.official-hero .official-compare{display:grid;gap:12px;background:#ffffffb0;border-radius:12px;padding:12px;margin:10px 0}.official-hero .official-compare-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;font-size:13px}.official-hero .official-compare-row b{white-space:nowrap;color:#145b8f}.official-hero .official-compare-track{grid-column:1/-1;height:13px;border-radius:8px;background:#c8d8e7;overflow:hidden}.official-hero .official-compare-track span{display:block;height:100%;background:linear-gradient(90deg,#83b9dd,#2779b0);border-radius:8px}.official-hero .official-deviation{padding:12px;border-radius:12px;background:#ffffffb0;margin:10px 0}.official-hero .official-deviation-labels{display:flex;justify-content:space-between;font-size:12px;gap:4px}.official-hero .official-deviation-track{position:relative;height:20px;border-radius:8px;background:linear-gradient(90deg,#77b4e7,#e9f3fa 49%,#53667b 50%,#fff0dc 51%,#e69b66);margin:10px 0}.official-hero .official-deviation-value{display:block;text-align:center;margin:8px 0;color:#145b8f}.world526-dark-ink .official-hero .official-compare,.world526-dark-ink .official-hero .official-deviation{background:#21374d;color:#e6eef8}.world526-dark-ink .official-hero .official-compare-row b,.world526-dark-ink .official-hero .official-deviation-value{color:#c6e4ff}`;
    style.textContent += `.world523-dialog .world528-wiki-intro,.world523-dialog .world528-wiki-difference{border-radius:10px;border:1px solid #859bb833;padding:10px 12px;margin:9px 0;line-height:1.85}.world523-dialog .world528-wiki-intro{border-left:4px solid #3988b7;background:#3988b70a}.world523-dialog .world528-wiki-difference{border-left:4px solid #b78a35;background:#b78a350a}.world523-dialog .world528-wiki h4{margin:0 0 7px;font-size:14px}.world523-dialog .world528-wiki p.world526-editorial{margin:8px 0;overflow-wrap:anywhere}`;
    document.head.append(style);
    dialog = E('dialog', null, 'world523-dialog');
    dialog.setAttribute('aria-labelledby', 'world523-title');
    main = E('div', null, 'world523-main');
    dialog.append(main);
    document.body.append(dialog);
    let backdropPressed = false;
    const outsideDialog = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX >= rect.right ||
          event.clientY < rect.top ||
          event.clientY >= rect.bottom)
      );
    };
    dialog.addEventListener('pointerdown', (event) => {
      backdropPressed = event.button === 0 && outsideDialog(event);
    });
    dialog.addEventListener('pointercancel', () => {
      backdropPressed = false;
    });
    dialog.addEventListener('click', (event) => {
      if (backdropPressed && dialog.open && outsideDialog(event)) dialog.close();
      backdropPressed = false;
    });
    dialog.addEventListener('close', () => {
      backdropPressed = false;
      if (dialog.open) return;
      if (context?.depthSelector) rememberDepth(context);
      serial++;
      context = null;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    });
  }
  function shell(title, trigger) {
    init();
    if (trigger) returnFocus = trigger;
    main.replaceChildren();
    let top = E('div', null, 'world523-top'),
      h = E('h2', title);
    h.id = 'world523-title';
    top.append(
      h,
      button('閉じる', () => dialog.close()),
    );
    main.append(top);
    header = E('div');
    tabbar = E('div', null, 'world523-tabs');
    body = E('section');
    footer = E('footer', null, 'world523-footer');
    main.append(header, tabbar, body, footer);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return ++serial;
  }
  function related(parent, c) {
    if (!c.entry?.related_metrics?.length) return;
    parent.append(E('h3', '関連観測項目'));
    let bar = E('div', null, 'world523-actions');
    for (let r of c.entry.related_metrics) {
      let m = c.b.metric(r.id);
      if (m)
        bar.append(
          button(m.name + '（' + r.relation + '）', () => open(c.b, m.id, c.day, null, null, null)),
        );
    }
    parent.append(bar);
  }
  function studyFooter(c) {
    if (context !== c) return;
    footer.replaceChildren();
    let s = c.b.study()[c.id] || {};
    footer.append(
      E('h3', '学習状態'),
      E('small', '個人の学習記録・既存の端末保存／認証同期を使用。開いただけでは変更しません。'),
    );
    let actions = E('div', null, 'world523-actions'),
      msg = E('small');
    let busy = false;
    async function save(p) {
      if (busy) return;
      busy = true;
      for (let b of actions.querySelectorAll('button')) b.disabled = true;
      try {
        await c.b.saveStudy(c.id, p);
        if (context === c) {
          studyFooter(c);
          footer.append(
            E('small', '端末保存確認済み。クラウド同期は既存同期表示で確認してください。'),
          );
        }
      } catch (e) {
        msg.textContent = '保存未確認：' + e.message;
      } finally {
        busy = false;
        for (let b of actions.querySelectorAll('button')) b.disabled = false;
      }
    }
    for (let t of states) {
      let b = button(t, () => save({ status: t }));
      b.setAttribute('aria-pressed', String((s.status || '未学習') === t));
      actions.append(b);
    }
    let fav = button(s.favorite ? '★ お気に入り解除' : '☆ お気に入り登録', () =>
      save({ favorite: !s.favorite }),
    );
    fav.setAttribute('aria-pressed', String(!!s.favorite));
    actions.append(fav);
    footer.append(
      actions,
      msg,
      E(
        'small',
        s.updated_at ? '最終学習操作：' + c.b.dateFmt(s.updated_at) : '最終学習操作：未記録',
      ),
    );
    if (c.entry?.references?.length) {
      footer.append(E('h3', '学習解説の出典'));
      for (let r of c.entry.references) {
        let p = E('p');
        p.append(safeLink(r.url, r.title + ' ↗'));
        p.append(
          E(
            'small',
            [r.organization, r.section, '参照確認：' + r.checked_at].filter(Boolean).join(' ｜ '),
          ),
        );
        footer.append(p);
      }
    }
  }
  function showHeader(c) {
    header.replaceChildren();
    let p = c.r?.payload,
      h = E('div', null, 'world523-head');
    let icon = E('div', c.id, 'world523-icon');
    let iconPath = c.b.icon?.(c.id) || c.icon;
    if (iconPath) {
      try {
        let u = new URL(iconPath, document.baseURI);
        if (
          u.origin === new URL(document.baseURI).origin &&
          ['http:', 'https:'].includes(u.protocol)
        ) {
          let img = E('img', null, 'world523-icon');
          img.src = u.href;
          img.alt = '';
          img.onerror = () => img.replaceWith(icon);
          h.append(img);
        } else h.append(icon);
      } catch {
        h.append(icon);
      }
    } else h.append(icon);
    let txt = E('div');
    txt.append(
      E('small', c.id + ' ｜ ' + c.b.groups[c.m.category]),
      E('h2', c.entry?.title_ja || c.m.name),
      E('small', [c.entry?.title_en, c.entry?.abbreviation].filter(Boolean).join(' ｜ ')),
      E('div', c.r ? c.b.value(c.r) : '— 未取得', 'world523-value'),
    );
    h.append(txt);
    header.append(
      h,
      E('small', '選択日：' + c.day + ' ｜ ' + (c.entry?.content_status || '解説準備中')),
    );
    if (fallback524.has('manifest.json') || fallback524.has(c.m.category + '.json'))
      header.append(
        E(
          'small',
          '同梱の初期解説を表示中（公開JSONを読み込めませんでした）。配置を確認してください。',
        ),
      );
    if (c.editorialFallback)
      header.append(E('small', '個別解説の注意：既存の利用可能な解説を表示しています。' + c.error));
    if (c.id === 'WX.04' && p)
      header.append(
        E('small', '上の代表値は有効時刻の平均。時別24値は「数値の評価」で確認できます。'),
      );
    if (c.seriesLoading) {
      header.append(E('p', '全測定局と比較日を読み込み中…'));
      return;
    }
    if (c.seriesError) {
      header.append(
        E('p', '全局読込失敗：' + c.seriesError + '（以下は読込済み系列のみ）'),
        button('全局再読込', () => loadSeries(c, serial)),
      );
    }
    if (c.seriesStates && [...c.seriesStates.values()].includes('error'))
      header.append(
        E('small', '比較日の一部は読込失敗。未保存とは断定しません。'),
        button('比較日再読込', () => loadSeries(c, serial)),
      );
    if (c.b.osakaAirSupports?.(c.id) && typeof c.b.osakaAirHeader === 'function') {
      c.b.osakaAirHeader(c, header, () => {
        showHeader(c);
        draw(c);
      });
      return;
    }
    if (c.id === 'AIR.07' && typeof c.b.air07RegionHeader === 'function') {
      c.b.air07RegionHeader(c, header, () => {
        showHeader(c);
        draw(c);
      });
      return;
    }
    if (c.rows.length > 1) {
      let label = E('label', '表示系列：'),
        sel = E('select');
      for (let [i, r] of c.rows.entries())
        sel.append(
          new Option(
            c.b.source(r) +
              ' ｜ ' +
              c.b.type(r) +
              ' ｜ ' +
              (r.payload.location?.name || r.location_id) +
              ' ｜ ' +
              r.local_date,
            i,
          ),
        );
      sel.value = String(Math.max(0, c.rows.indexOf(c.r)));
      sel.onchange = () => {
        c.r = c.rows[Number(sel.value)];
        c.history = null;
        c.historyError = '';
        c.days = 0;
        c.busy = false;
        c.request++;
        showHeader(c);
        draw(c);
      };
      label.append(sel);
      header.append(label);
    }
    if (p) {
      const periodLabel = c.b.periodic(c.id) ? p.extra?.period_label || c.r.local_date : '';
      const targetDate = c.r.local_date;
      const suffix = periodLabel || targetDate !== c.day ? '（選択日とは別）' : '';
      const dateLabel = c.b.referenceDateLabel
        ? c.b.referenceDateLabel(targetDate, c.day, periodLabel)
        : (periodLabel || targetDate) + suffix;
      header.append(
        E(
          'small',
          (periodLabel ? '対象期間：' : '対象日：') +
            dateLabel +
            ' ｜ ' +
            (p.location?.name || c.r.location_id) +
            ' ｜ ' +
            c.b.type(c.r),
        ),
        E(
          'small',
          '対象区間：' +
            c.b.dateFmt(p.valid_from) +
            ' ～ ' +
            c.b.dateFmt(p.valid_to) +
            '（終端除外）',
        ),
        E('small', '取得：' + c.b.dateFmt(p.fetched_at) + ' ｜ ' + c.b.source(c.r)),
        safeLink(p.source_url, '観測データ原典 ↗'),
      );
      if (c.b.partial(c.r)) header.append(E('small', '不完全な集計：比較対象外'));
    } else {
      header.append(
        E('small', c.b.missing(c.m)),
        E(
          'small',
          '単位：' + (c.entry?.unit || c.m.unit || '未確定') + '（解説上の単位。実データは未取得）',
        ),
      );
      if (c.m.candidate_url) header.append(safeLink(c.m.candidate_url, '観測提供元候補 ↗'));
    }
  }
  function formula(parent, f) {
    let d = E('div', null, 'world523-formula');
    if (f.kind === 'tec') {
      let ns = 'http://www.w3.org/1998/Math/MathML',
        m = (t, v) => {
          let n = document.createElementNS(ns, t);
          if (v) n.textContent = v;
          return n;
        };
      let math = m('math');
      math.setAttribute('display', 'block');
      let sub = m('msub');
      sub.append(m('mi', 'n'), m('mi', 'e'));
      let integral = m('msub');
      integral.append(m('mo', '∫'), m('mi', 'L'));
      math.append(m('mi', 'TEC'), m('mo', '='), integral, sub, m('mi', 'd'), m('mi', 's'));
      d.append(math);
    } else d.append(E('strong', f.expression));
    parent.append(d, E('small', f.note || ''));
  }
  /* Existing embedded fallback figures. Preserved verbatim. */
const figures525 = {
  'figures/WX.03/temperature.svg':
    'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20660%20290%22%20role%3D%22img%22%3E%3Crect%20width%3D%22660%22%20height%3D%22290%22%20rx%3D%2212%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Cg%20fill%3D%22%23223b50%22%20font-size%3D%2217%22%3E%3Ctext%20x%3D%2232%22%20y%3D%2232%22%3E%E5%90%8C%E3%81%98%E6%9C%80%E9%AB%98%E3%83%BB%E6%9C%80%E4%BD%8E%E3%81%A7%E3%82%82%E5%B9%B3%E5%9D%87%E3%81%AF%E7%95%B0%E3%81%AA%E3%82%8B%3C%2Ftext%3E%3Ctext%20x%3D%2231%22%20y%3D%2277%22%3EA%EF%BC%9A12%E6%99%82%E9%96%93%E3%81%9A%E3%81%A4%20%E2%86%92%2015%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2231%22%20y%3D%22190%22%3EB%EF%BC%9A%E9%AB%98%E6%B8%A918%E6%99%82%E9%96%93%20%E2%86%92%2017.5%E2%84%83%3C%2Ftext%3E%3C%2Fg%3E%3Cg%20fill%3D%22%233b82f6%22%3E%3Crect%20x%3D%2232%22%20y%3D%2290%22%20width%3D%22280%22%20height%3D%2240%22%2F%3E%3Crect%20x%3D%2232%22%20y%3D%22203%22%20width%3D%22140%22%20height%3D%2240%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%23d97706%22%3E%3Crect%20x%3D%22312%22%20y%3D%2290%22%20width%3D%22280%22%20height%3D%2240%22%2F%3E%3Crect%20x%3D%22172%22%20y%3D%22203%22%20width%3D%22420%22%20height%3D%2240%22%2F%3E%3C%2Fg%3E%3Cg%20font-size%3D%2216%22%20fill%3D%22white%22%20text-anchor%3D%22middle%22%3E%3Ctext%20x%3D%22172%22%20y%3D%22116%22%3E10%E2%84%83%E3%83%BB12h%3C%2Ftext%3E%3Ctext%20x%3D%22452%22%20y%3D%22116%22%3E20%E2%84%83%E3%83%BB12h%3C%2Ftext%3E%3Ctext%20x%3D%22102%22%20y%3D%22229%22%3E10%E2%84%83%E3%83%BB6h%3C%2Ftext%3E%3Ctext%20x%3D%22382%22%20y%3D%22229%22%3E20%E2%84%83%E3%83%BB18h%3C%2Ftext%3E%3C%2Fg%3E%3Ctext%20x%3D%2232%22%20y%3D%22275%22%20fill%3D%22%23475569%22%20font-size%3D%2214%22%3E%E8%87%AA%E4%BD%9C%E6%A8%A1%E5%BC%8F%E5%9B%B3%E3%83%BB%E8%AA%AC%E6%98%8E%E7%94%A8%E4%BB%AE%E6%83%B3%E5%80%A4%EF%BC%88%E5%AE%9F%E6%B8%AC%E3%83%BB%E4%BA%88%E5%A0%B1%E3%81%A7%E3%81%AF%E3%81%AA%E3%81%84%EF%BC%89%3C%2Ftext%3E%3C%2Fsvg%3E%0A',
  'figures/WX.04/temperature.svg':
    'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20660%20290%22%20role%3D%22img%22%3E%3Crect%20width%3D%22660%22%20height%3D%22290%22%20rx%3D%2212%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Cg%20stroke%3D%22%23aab9c8%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M55%2040V195H610%22%2F%3E%3Cpath%20d%3D%22M55%20185H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3Cpath%20d%3D%22M55%20150H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3Cpath%20d%3D%22M55%20115H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3Cpath%20d%3D%22M55%2080H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%23223b50%22%20font-size%3D%2213%22%3E%3Ctext%20x%3D%2225%22%20y%3D%22189%22%3E5%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2225%22%20y%3D%22154%22%3E10%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2225%22%20y%3D%22119%22%3E15%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2225%22%20y%3D%2284%22%3E20%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2255%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E0%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22193%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E6%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22331%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E12%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22469%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E18%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22584%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E23%E6%99%82%3C%2Ftext%3E%3C%2Fg%3E%3Cpolyline%20fill%3D%22none%22%20stroke%3D%22%232563eb%22%20stroke-width%3D%223%22%20points%3D%2255%2C150%2078%2C157%20101%2C164%20124%2C171%20147%2C171%20170%2C178%20193%2C171%20216%2C157%20239%2C143%20262%2C122%20285%2C108%20308%2C94%20331%2C87%20354%2C80%20377%2C87%20400%2C94%20423%2C108%20446%2C115%20469%2C122%20492%2C129%20515%2C136%20538%2C143%20561%2C150%20584%2C157%22%2F%3E%3Ccircle%20cx%3D%2255%22%20cy%3D%22150%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%2278%22%20cy%3D%22157%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22101%22%20cy%3D%22164%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22124%22%20cy%3D%22171%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22147%22%20cy%3D%22171%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22170%22%20cy%3D%22178%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22193%22%20cy%3D%22171%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22216%22%20cy%3D%22157%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22239%22%20cy%3D%22143%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22262%22%20cy%3D%22122%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22285%22%20cy%3D%22108%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22308%22%20cy%3D%2294%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22331%22%20cy%3D%2287%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22354%22%20cy%3D%2280%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22377%22%20cy%3D%2287%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22400%22%20cy%3D%2294%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22423%22%20cy%3D%22108%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22446%22%20cy%3D%22115%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22469%22%20cy%3D%22122%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22492%22%20cy%3D%22129%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22515%22%20cy%3D%22136%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22538%22%20cy%3D%22143%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22561%22%20cy%3D%22150%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ccircle%20cx%3D%22584%22%20cy%3D%22157%22%20r%3D%223%22%20fill%3D%22%232563eb%22%2F%3E%3Ctext%20x%3D%2255%22%20y%3D%2230%22%20font-size%3D%2217%22%20fill%3D%22%23223b50%22%3E%E6%AD%A3%E6%99%82%E3%82%B5%E3%83%B3%E3%83%97%E3%83%AB%EF%BC%9A1%E6%99%82%E9%96%93%E9%96%93%E9%9A%94%3C%2Ftext%3E%3Ctext%20x%3D%22415%22%20y%3D%2247%22%20font-size%3D%2213%22%20fill%3D%22%23223b50%22%3E%E6%99%82%E5%88%BB%E9%96%93%E3%81%AE%E7%9C%9F%E3%81%AE%E6%A5%B5%E5%80%A4%E3%81%AF%E6%9C%AA%E7%9F%A5%3C%2Ftext%3E%3Ctext%20x%3D%2232%22%20y%3D%22275%22%20fill%3D%22%23475569%22%20font-size%3D%2214%22%3E%E8%87%AA%E4%BD%9C%E6%A8%A1%E5%BC%8F%E5%9B%B3%E3%83%BB%E8%AA%AC%E6%98%8E%E7%94%A8%E4%BB%AE%E6%83%B3%E5%80%A4%EF%BC%88%E5%AE%9F%E6%B8%AC%E3%83%BB%E4%BA%88%E5%A0%B1%E3%81%A7%E3%81%AF%E3%81%AA%E3%81%84%EF%BC%89%3C%2Ftext%3E%3C%2Fsvg%3E%0A',
  'figures/WX.07/temperature.svg':
    'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20660%20290%22%20role%3D%22img%22%3E%3Crect%20width%3D%22660%22%20height%3D%22290%22%20rx%3D%2212%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Cg%20stroke%3D%22%23aab9c8%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M55%2040V195H610%22%2F%3E%3Cpath%20d%3D%22M55%20185H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3Cpath%20d%3D%22M55%20150H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3Cpath%20d%3D%22M55%20115H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3Cpath%20d%3D%22M55%2080H610%22%20stroke-dasharray%3D%223%205%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%23223b50%22%20font-size%3D%2213%22%3E%3Ctext%20x%3D%2225%22%20y%3D%22189%22%3E5%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2225%22%20y%3D%22154%22%3E10%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2225%22%20y%3D%22119%22%3E15%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2225%22%20y%3D%2284%22%3E20%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%2255%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E0%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22193%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E6%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22331%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E12%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22469%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E18%E6%99%82%3C%2Ftext%3E%3Ctext%20x%3D%22584%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%3E23%E6%99%82%3C%2Ftext%3E%3C%2Fg%3E%3Cpolyline%20fill%3D%22none%22%20stroke%3D%22%232563eb%22%20stroke-width%3D%223%22%20points%3D%2255%2C150%2078%2C157%20101%2C164%20124%2C171%20147%2C171%20170%2C178%20193%2C171%20216%2C157%20239%2C143%20262%2C122%20285%2C108%20308%2C94%20331%2C87%20354%2C80%20377%2C87%20400%2C94%20423%2C108%20446%2C115%20469%2C122%20492%2C129%20515%2C136%20538%2C143%20561%2C150%20584%2C157%22%2F%3E%3Cg%20stroke%3D%22%23d97706%22%20stroke-width%3D%222%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M354%2080H625M170%20178H625M620%2080V178M614%2086L620%2080L626%2086M614%20172L620%20178L626%20172%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%239a5300%22%20font-size%3D%2214%22%3E%3Ctext%20x%3D%22422%22%20y%3D%2272%22%3E%E6%9C%80%E9%AB%9820%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%22425%22%20y%3D%22193%22%3E%E6%9C%80%E4%BD%8E6%E2%84%83%3C%2Ftext%3E%3Ctext%20x%3D%22468%22%20y%3D%22124%22%3E%E6%97%A5%E8%BC%83%E5%B7%AE14%E2%84%83%3C%2Ftext%3E%3C%2Fg%3E%3Ctext%20x%3D%2255%22%20y%3D%2230%22%20font-size%3D%2217%22%20fill%3D%22%23223b50%22%3E%E6%97%A5%E8%BC%83%E5%B7%AE%EF%BC%9D%E6%9C%80%E9%AB%98%20%E2%88%92%20%E6%9C%80%E4%BD%8E%3C%2Ftext%3E%3Ctext%20x%3D%2232%22%20y%3D%22275%22%20fill%3D%22%23475569%22%20font-size%3D%2214%22%3E%E8%87%AA%E4%BD%9C%E6%A8%A1%E5%BC%8F%E5%9B%B3%E3%83%BB%E8%AA%AC%E6%98%8E%E7%94%A8%E4%BB%AE%E6%83%B3%E5%80%A4%EF%BC%88%E5%AE%9F%E6%B8%AC%E3%83%BB%E4%BA%88%E5%A0%B1%E3%81%A7%E3%81%AF%E3%81%AA%E3%81%84%EF%BC%89%3C%2Ftext%3E%3C%2Fsvg%3E%0A',
};
  function figures(parent, entry) {
    for (let f of entry.figures || []) {
      if (!/^figures\/[A-Z]+\.\d+\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/.test(f.path)) continue;
      let fig = E('figure'),
        img = E('img');
      img.src = url(f.path);
      if (f.path === 'figures/SW.20/tec-path.svg')
        img.onerror = () => {
          img.onerror = null;
          img.src =
            'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20680%20340%22%20role%3D%22img%22%20aria-labelledby%3D%22title%20desc%22%3E%3Ctitle%20id%3D%22title%22%3EVTEC%E3%81%A8STEC%E3%81%AE%E6%A8%A1%E5%BC%8F%E5%9B%B3%3C%2Ftitle%3E%3Cdesc%20id%3D%22desc%22%3E%E5%9C%B0%E4%B8%8A%E5%8F%97%E4%BF%A1%E6%A9%9F%E3%81%8B%E3%82%89%E9%89%9B%E7%9B%B4%E6%96%B9%E5%90%91%E3%81%8A%E3%82%88%E3%81%B3%E6%96%9C%E3%82%81%E3%81%AE%E8%A1%9B%E6%98%9F%E6%96%B9%E5%90%91%E3%81%B8%E3%81%AE%E9%9B%BB%E5%AD%90%E5%AF%86%E5%BA%A6%E7%A9%8D%E5%88%86%E3%82%92%E7%A4%BA%E3%81%99%E3%80%82%E7%B8%AE%E5%B0%BA%E4%B8%8D%E5%90%8C%E3%80%82%3C%2Fdesc%3E%3Crect%20width%3D%22680%22%20height%3D%22340%22%20rx%3D%2216%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Cpath%20d%3D%22M0%20250%20Q340%20170%20680%20250%20L680%20340%20H0Z%22%20fill%3D%22%238dc9a0%22%2F%3E%3Cpath%20d%3D%22M0%20125%20Q340%2045%20680%20125%20L680%20199%20Q340%20119%200%20199Z%22%20fill%3D%22%239fc7f2%22%2F%3E%3Ctext%20x%3D%2240%22%20y%3D%22150%22%20fill%3D%22%23183451%22%20font-size%3D%2218%22%3E%E9%9B%BB%E9%9B%A2%E5%9C%8F%EF%BC%88%E9%9B%BB%E5%AD%90%E5%AF%86%E5%BA%A6%20n%E2%82%91%EF%BC%89%3C%2Ftext%3E%3Cg%20fill%3D%22%23356db0%22%20opacity%3D%22.65%22%3E%3Ccircle%20cx%3D%22110%22%20cy%3D%22172%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22195%22%20cy%3D%22145%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22260%22%20cy%3D%22122%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%22140%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22410%22%20cy%3D%22115%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22487%22%20cy%3D%22142%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22566%22%20cy%3D%22161%22%20r%3D%224%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M260%20209%20V50%22%20stroke%3D%22%2317695d%22%20stroke-width%3D%225%22%20stroke-dasharray%3D%228%205%22%2F%3E%3Cpath%20d%3D%22M260%20209%20L570%2032%22%20stroke%3D%22%23b74742%22%20stroke-width%3D%225%22%2F%3E%3Ccircle%20cx%3D%22260%22%20cy%3D%22209%22%20r%3D%228%22%20fill%3D%22%23172e48%22%2F%3E%3Cg%20transform%3D%22translate%28570%2032%29%22%20fill%3D%22%232e4f77%22%3E%3Crect%20x%3D%22-10%22%20y%3D%22-12%22%20width%3D%2220%22%20height%3D%2224%22%20rx%3D%222%22%2F%3E%3Crect%20x%3D%22-44%22%20y%3D%22-6%22%20width%3D%2230%22%20height%3D%2212%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%22-6%22%20width%3D%2230%22%20height%3D%2212%22%2F%3E%3C%2Fg%3E%3Cg%20font-family%3D%22sans-serif%22%20fill%3D%22%23172e48%22%20font-size%3D%2217%22%3E%3Ctext%20x%3D%22274%22%20y%3D%2275%22%3EVTEC%EF%BC%88%E9%89%9B%E7%9B%B4%EF%BC%89%3C%2Ftext%3E%3Ctext%20x%3D%22425%22%20y%3D%2277%22%3ESTEC%EF%BC%88%E6%96%9C%E3%82%81%EF%BC%89%3C%2Ftext%3E%3Ctext%20x%3D%22205%22%20y%3D%22238%22%3E%E5%9C%B0%E4%B8%8A%E5%8F%97%E4%BF%A1%E6%A9%9F%3C%2Ftext%3E%3Ctext%20x%3D%22530%22%20y%3D%2221%22%3EGNSS%E8%A1%9B%E6%98%9F%3C%2Ftext%3E%3Ctext%20x%3D%2220%22%20y%3D%22310%22%3E%E8%87%AA%E4%BD%9C%E6%A8%A1%E5%BC%8F%E5%9B%B3%E3%83%BB%E7%B8%AE%E5%B0%BA%E4%B8%8D%E5%90%8C%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fsvg%3E%0A';
        };
      if (figures525[f.path])
        img.onerror = () => {
          img.onerror = null;
          img.src = figures525[f.path];
        };
      img.loading = 'lazy';
      img.alt = f.alt;
      fig.append(img, E('figcaption', f.caption + ' ｜ ' + f.source));
      parent.append(fig);
    }
  }
  function latest(c, rows) {
    let map = new Map();
    for (let r of rows) {
      if (!c.r || c.b.key(r) !== c.b.key(c.r) || r.local_date > c.r.local_date) continue;
      let old = map.get(r.local_date);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at))
        map.set(r.local_date, r);
    }
    return map;
  }
  function graph(parent, points, end, start) {
    if (!points.length) return;
    let ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 620 200');
    svg.setAttribute('class', 'world523-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '同一系列の保存値時系列、欠測区間は線を結ばない');
    let put = (tag, a, t) => {
      let e = document.createElementNS(ns, tag);
      for (let [k, v] of Object.entries(a)) e.setAttribute(k, v);
      if (t != null) e.textContent = t;
      svg.append(e);
      return e;
    };
    let vs = points.map((x) => x[1]),
      lo = Math.min(...vs),
      hi = Math.max(...vs),
      span = hi - lo || 1,
      days = (Date.parse(end) - Date.parse(start)) / 864e5 || 1,
      xx = (d) => 55 + ((Date.parse(d) - Date.parse(start)) / 864e5 / days) * 540,
      yy = (v) => 160 - ((v - lo) / span) * 130;
    for (let n = 0; n <= 4; n++) {
      let v = lo + (span * n) / 4;
      put('line', {
        x1: 55,
        x2: 595,
        y1: yy(v),
        y2: yy(v),
        stroke: 'currentColor',
        opacity: '.15',
      });
      put(
        'text',
        { x: 49, y: yy(v) + 4, 'text-anchor': 'end', 'font-size': '10', fill: 'currentColor' },
        fmt(v),
      );
    }
    let prev;
    for (let [d, v] of points) {
      if (prev && Date.parse(d) - Date.parse(prev[0]) === 864e5)
        put('line', {
          x1: xx(prev[0]),
          x2: xx(d),
          y1: yy(prev[1]),
          y2: yy(v),
          stroke: '#239786',
          'stroke-width': 2,
        });
      let p = put('circle', { cx: xx(d), cy: yy(v), r: 3, fill: '#239786' });
      let t = document.createElementNS(ns, 'title');
      t.textContent = d + ' ' + fmt(v);
      p.append(t);
      prev = [d, v];
    }
    put('text', { x: 55, y: 185, 'font-size': '11', fill: 'currentColor' }, start);
    put(
      'text',
      { x: 595, y: 185, 'font-size': '11', fill: 'currentColor', 'text-anchor': 'end' },
      end,
    );
    parent.append(svg);
  }
  function summaryStats(a) {
    let x = [...a].sort((a, b) => a - b),
      mean = x.reduce((s, v) => s + v, 0) / x.length,
      sd = Math.sqrt(x.reduce((s, v) => s + (v - mean) ** 2, 0) / x.length);
    return {
      mean,
      sd,
      min: x[0],
      max: x.at(-1),
      median: (x[Math.floor((x.length - 1) / 2)] + x[Math.floor(x.length / 2)]) / 2,
    };
  }
  function hourly525(c) {
    const p = c.r?.payload,
      e = p?.extra || {},
      v = e.hourly_values;
    body.append(E('h3', '選択系列の時別気温（JST）'));
    if (
      !Array.isArray(v) ||
      v.length !== 24 ||
      e.hourly_start_jst !== c.r.local_date + 'T00:00' ||
      e.variable !== 'temperature_2m' ||
      p.canonical_unit !== '℃' ||
      !v.every((x) => x === null || Number.isFinite(x))
    ) {
      body.append(
        E('p', '時別配列が未取得、または時刻・単位の照合不可。平均値から時別値を復元しません。'),
      );
      return;
    }
    const a = v.filter(Number.isFinite);
    body.append(
      E('small', '有効 ' + a.length + ' / 24時刻。選択レコードの値のみ。欠測時刻は—、補間なし。'),
    );
    if (a.length) {
      let ns = 'http://www.w3.org/2000/svg',
        svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 600 200');
      svg.setAttribute('class', 'world523-chart');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', '選択日の時別気温グラフ');
      const put = (tag, attrs, t) => {
        let n = document.createElementNS(ns, tag);
        for (let [k, z] of Object.entries(attrs)) n.setAttribute(k, z);
        if (t != null) n.textContent = t;
        svg.append(n);
        return n;
      };
      let lo = Math.min(...a),
        hi = Math.max(...a),
        span = hi - lo || 1,
        xx = (i) => 50 + i * 23,
        yy = (x) => 150 - ((x - lo) / span) * 110;
      for (let j = 0; j <= 4; j++) {
        let x = lo + (span * j) / 4;
        put('line', {
          x1: 50,
          y1: yy(x),
          x2: 579,
          y2: yy(x),
          stroke: 'currentColor',
          opacity: '.14',
        });
        put(
          'text',
          { x: 44, y: yy(x) + 4, 'text-anchor': 'end', 'font-size': '11', fill: 'currentColor' },
          fmt(x),
        );
      }
      for (let i = 0; i < 24; i++) {
        if (!Number.isFinite(v[i])) continue;
        if (i > 0 && Number.isFinite(v[i - 1]))
          put('line', {
            x1: xx(i - 1),
            y1: yy(v[i - 1]),
            x2: xx(i),
            y2: yy(v[i]),
            stroke: '#239786',
            'stroke-width': 2,
          });
        put('circle', { cx: xx(i), cy: yy(v[i]), r: 3, fill: '#239786' });
      }
      for (let i of [0, 6, 12, 18, 23])
        put(
          'text',
          { x: xx(i), y: 175, 'text-anchor': 'middle', 'font-size': '11', fill: 'currentColor' },
          i + '時',
        );
      body.append(svg);
    }
    table(
      body,
      v.map((x, i) => [
        String(i).padStart(2, '0') + ':00',
        Number.isFinite(x) ? fmt(x) + ' ℃' : '—',
      ]),
    );
    body.append(E('small', '過去の同時刻比較は未実装。以下に日代表平均の比較を示します。'));
  }
  function evaluate(c) {
    section(
      body,
      '評価方法',
      c.entry?.evaluation_rules?.description ||
        '個別の評価ルールは準備中。保存済みの同一系列の基準日差を表示します。',
    );
    let r = c.r;
    if (!r) {
      body.append(E('p', '判定不可：選択日の有効な数値なし。'));
      return;
    }
    if (c.id === 'WX.04') hourly525(c);
    let rows = [[c.id === 'WX.04' ? '日代表平均' : '現在値', c.b.value(r)]];
    let map = latest(c, [...c.b.known(r), ...(c.seriesPrior || []), ...(c.history || []), r]);
    for (let [label, d] of c.b.compareDates(r)) {
      let prior = map.get(d) || c.b.prior(r, d),
        z = c.b.change(r, prior);
      rows.push(
        [label + '値（' + (d || '—') + '）', prior ? c.b.value(prior) : '—'],
        [label + '差', z.text + ' ｜ ' + z.note],
      );
    }
    table(body, rows);
    if (c.b.periodic(c.id)) {
      body.append(E('small', '期間統計は日次平均・日次Zスコアの対象外。前月／前年比較のみ。'));
      return;
    }
    if (!c.b.numeric(r) || c.b.partial(r) || !c.entry?.evaluation_rules?.scalar) {
      body.append(E('p', '判定不可：数値・完全性・項目別評価ルールのいずれかが不足。'));
      return;
    }
    let actions = E('div', null, 'world523-actions');
    for (let n of [30, 366]) {
      let b = button(n === 30 ? '過去30日を照会' : '過去1年を照会', async () => {
        let req = ++c.request;
        c.busy = true;
        c.historyError = '';
        draw(c);
        try {
          let h = await c.b.history(r, n);
          if (context !== c || c.request !== req) return;
          c.history = h;
          c.days = n;
        } catch (e) {
          if (context === c && c.request === req) c.historyError = e.message;
        } finally {
          if (context === c && c.request === req) {
            c.busy = false;
            if (c.tab === 2) draw(c);
          }
        }
      });
      b.disabled = c.busy;
      actions.append(b);
    }
    body.append(actions);
    if (c.busy) body.append(E('small', '同一系列の保存履歴を照会中…'));
    if (c.entry.evaluation_rules.market && c.history) {
      let prior = [...latest(c, c.history)]
        .filter(([d, x]) => d < r.local_date && c.b.numeric(x) && !c.b.partial(x))
        .sort((a, b) => b[0].localeCompare(a[0]))[0];
      if (prior) {
        let z = c.b.change(r, prior[1]);
        table(body, [
          ['直前の保存営業日（欠測有無は未確認）', prior[0] + ' ｜ ' + c.b.value(prior[1])],
          ['その日との差', z.text],
        ]);
      }
    }
    if (c.historyError) body.append(E('p', '比較履歴の読込失敗：' + c.historyError));
    if (!c.history) {
      body.append(
        E('small', '平均・分布は明示的な履歴照会後に算出します。公式平年値は未登録です。'),
      );
      return;
    }
    map = latest(c, c.history);
    map.set(r.local_date, r);
    let valid = [...map].filter(([d, x]) => c.b.numeric(x) && !c.b.partial(x));
    let prev = valid.filter(([d]) => d < r.local_date),
      unit = r.payload.canonical_unit || '',
      v = r.payload.value_numeric,
      stats = [];
    const market = c.entry.evaluation_rules.market === true;
    for (let n of [7, 30, 365]) {
      if (c.days < n) {
        stats.push([n + '日平均', '—（期間未照会）']);
        continue;
      }
      let start = c.b.shift(r.local_date, -n),
        a = prev.filter(([d]) => d >= start).map(([d, x]) => x.payload.value_numeric),
        min = market ? Math.max(3, Math.ceil(n * 0.45)) : Math.max(3, Math.ceil(n * 0.7));
      stats.push([
        n + '日平均（現在日除外）',
        a.length >= min
          ? fmt(summaryStats(a).mean) +
            ' ' +
            unit +
            ' ｜ ' +
            a.length +
            '/' +
            n +
            '暦日保存（' +
            (n - a.length) +
            '日値なし・' +
            (market ? '休場含む' : '欠測等含む') +
            '）'
          : '比較データ不足（' + a.length + '/' + n + '暦日、必要 ' + min + '）',
      ]);
      if (n === 30 && a.length >= min) {
        let s = summaryStats(a);
        stats.push(
          ['30日標準偏差（母標準偏差）', fmt(s.sd) + ' ' + unit],
          [
            '30日Zスコア（記述統計）',
            s.sd > 0 ? fmt((v - s.mean) / s.sd) : '判定不可（標準偏差0）',
          ],
          [
            '30日パーセンタイル（同値中順位）',
            fmt(
              (100 * (a.filter((x) => x < v).length + 0.5 * a.filter((x) => x === v).length)) /
                a.length,
            ) + '%',
          ],
          [
            '30日最大／最小／中央値',
            fmt(s.max) + ' / ' + fmt(s.min) + ' / ' + fmt(s.median) + ' ' + unit,
          ],
        );
      }
    }
    let yd = new Date(r.local_date + 'T00:00:00Z');
    let mon = yd.getUTCMonth();
    yd.setUTCFullYear(yd.getUTCFullYear() - 1);
    let yr = yd.getUTCMonth() === mon ? map.get(yd.toISOString().slice(0, 10)) : null;
    stats.push(
      [
        '前年同日',
        c.days >= 366 && yr && c.b.numeric(yr) && !c.b.partial(yr) ? c.b.value(yr) : '—',
      ],
      ['公式平年値・平年偏差', '未登録（保存履歴平均とは別）'],
      ['異常度・管理基準判定', '判定不可（公式基準・季節別分布未整備）'],
    );
    table(body, stats);
    body.append(
      E(
        'small',
        '平均・分布は保存済み最新版の記述統計。予報・実測は混ぜず、季節性・発表時点の違いを補正した異常判定ではありません。',
      ),
    );
    let start = c.b.shift(r.local_date, -c.days);
    graph(
      body,
      valid
        .filter(([d]) => d >= start)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([d, x]) => [d, x.payload.value_numeric]),
      r.local_date,
      start,
    );
  }
  /* Structured editorial articles: all content is inserted as text, never HTML. */
  let math526Promise;
  function math526() {
    if (math526Promise) return math526Promise;
    math526Promise = new Promise((resolve, reject) => {
      if (window.MathJax?.tex2svgPromise) {
        reject(Error('既存MathJaxとの競合を回避'));
        return;
      }
      window.MathJax = {
        loader: { load: [] },
        tex: { packages: ['base', 'ams'], maxBuffer: 8192, maxMacros: 1000 },
        svg: { fontCache: 'none' },
        options: { enableAssistiveMml: false, enableMenu: false },
        startup: { typeset: false },
      };
      let s = E('script');
      s.src = url('vendor/mathjax/tex-svg-full.js');
      s.onload = () => {
        let p = window.MathJax?.startup?.promise;
        if (!p) {
          reject(Error('MathJax初期化不可'));
          return;
        }
        p.then(() => resolve(window.MathJax), reject);
      };
      s.onerror = () => {
        s.remove();
        reject(Error('数式ライブラリ未取得'));
      };
      document.head.append(s);
    }).catch((e) => {
      math526Promise = null;
      throw e;
    });
    return math526Promise;
  }
  function mathNode526(parent, latex, note = '', inline = false) {
    const wrap = E(inline ? 'span' : 'div', null, inline ? 'world526-inline' : 'world526-equation');
    const waiting = E('span', '数式を表示中…');
    wrap.append(waiting);
    parent.append(wrap);
    if (note) parent.append(E('p', note, 'world526-note'));
    if (
      typeof latex !== 'string' ||
      latex.length > 8192 ||
      /\\(?:require|href|url|html\w*|class|style|cssId|unicode|includegraphics|input|def|gdef|edef|newcommand|renewcommand|catcode|csname|let)\b/i.test(
        latex,
      )
    ) {
      waiting.textContent = '数式の安全性を確認できません。' + note;
      return;
    }
    math526()
      .then((m) => m.tex2svgPromise(latex, { display: !inline }))
      .then((node) => {
        if (!wrap.isConnected) return;
        if (node.querySelector('[data-mml-node="merror"]')) throw Error('数式構文エラー');
        node.setAttribute('aria-label', note || latex);
        for (const a of node.querySelectorAll('mjx-assistive-mml'))
          a.style.cssText =
            'position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important';
        wrap.replaceChildren(node);
      })
      .catch(() => {
        if (wrap.isConnected) {
          wrap.replaceChildren(E('span', '数式の描画不可。記号・関係は直後の説明を参照。'));
          let d = E('details');
          d.append(E('summary', '数式原文（代替表示）'), E('code', latex));
          wrap.append(d);
        }
      });
  }
  function prose526(parent, text, cls) {
    for (const piece of text.split(/(\\\[.*?\\\])/gs)) {
      if (!piece) continue;
      if (piece.startsWith('\\[') && piece.endsWith('\\]')) {
        mathNode526(parent, piece.slice(2, -2));
        continue;
      }
      const p = E('p', null, cls);
      let last = 0;
      for (const m of piece.matchAll(/\\\((.*?)\\\)/gs)) {
        p.append(document.createTextNode(piece.slice(last, m.index)));
        mathNode526(p, m[1], '', true);
        last = m.index + m[0].length;
      }
      p.append(document.createTextNode(piece.slice(last)));
      parent.append(p);
    }
  }
  function figure526(parent, entry, id) {
    let f = entry.article.figures?.[id];
    if (!f || !/^figures\/[A-Z]+\.\d+\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/.test(f.path)) return;
    let fig = E('figure', null, 'world526-figure'),
      img = E('img');
    img.src = url(f.path);
    img.loading = 'lazy';
    img.alt = f.alt;
    img.onerror = () => {
      img.replaceWith(E('p', '図解ファイル未取得：' + f.alt));
    };
    fig.append(img, E('figcaption', f.caption), E('small', f.source));
    parent.append(fig);
  }
  function sim526(parent, id) {
    const card = E('section', null, 'world526-sim');
    card.append(E('h4', id === 'lag' ? '操作教材｜熱の蓄積と時間遅れ' : '操作教材｜熱収支の配分'));
    let ctl = E('div', null, 'world526-sliders'),
      result = E('div', null, 'world526-result');
    result.setAttribute('aria-live', 'polite');
    card.append(ctl, result);
    function slider(title, min, max, step, value, unit) {
      let l = E('label'),
        n = E('span'),
        i = E('input');
      i.type = 'range';
      i.min = min;
      i.max = max;
      i.step = step;
      i.value = value;
      l.append(n, i);
      ctl.append(l);
      let update = () => {
        n.textContent = title + '：' + i.value + ' ' + unit;
      };
      i.addEventListener('input', () => {
        update();
        draw();
      });
      update();
      return i;
    }
    let a, b, c, d;
    function draw() {
      if (!a || !b) return;
      result.replaceChildren();
      if (id === 'lag') {
        let tau = +a.value,
          F = +b.value,
          w = (2 * Math.PI) / 24,
          phi = Math.atan(w * tau),
          lag = phi / w,
          amp = F / Math.sqrt(1 + (w * tau) ** 2);
        result.append(E('strong', '温度の振幅：' + fmt(amp) + ' K ／ 遅れ：' + fmt(lag) + ' 時間'));
        let ns = 'http://www.w3.org/2000/svg',
          svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 500 200');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', '正弦波強制と温度応答の計算曲線');
        function put(tag, attrs, t) {
          let n = document.createElementNS(ns, tag);
          for (let [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
          if (t) n.textContent = t;
          svg.append(n);
        }
        for (let t of [0, 6, 12, 18, 24]) {
          let x = 34 + 18 * t;
          put('line', { x1: x, x2: x, y1: 12, y2: 164, stroke: 'currentColor', opacity: 0.15 });
          put(
            'text',
            { x, y: 181, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 12 },
            t + 'h',
          );
        }
        for (let [color, fn] of [
          ['#d18b20', (t) => F * Math.cos(w * (t - 12))],
          ['#c84e32', (t) => amp * Math.cos(w * (t - 12) - phi)],
        ]) {
          put('polyline', {
            points: Array.from({ length: 97 }, (_, i) => {
              let t = i / 4;
              return 34 + 18 * t + ',' + (88 - (65 * fn(t)) / Math.max(F, 1));
            }).join(' '),
            fill: 'none',
            stroke: color,
            'stroke-width': 3,
          });
        }
        result.append(
          svg,
          E(
            'small',
            '橙：平衡温度の強制、赤：温度応答。縦軸は強制振幅基準。24時間周期・線形一層モデル。実際の気温予報ではありません。',
          ),
        );
      } else if (c && d) {
        let rn = +a.value,
          h = +b.value,
          le = +c.value,
          g = +d.value,
          storage = rn - h - le - g;
        result.append(
          E('strong', '蓄熱率：' + fmt(storage) + ' W/m²'),
          E(
            'p',
            storage > 0
              ? '対象層にエネルギーが蓄積される条件です。'
              : storage < 0
                ? '対象層からエネルギーが失われる条件です。'
                : '対象層のエネルギー収支は釣り合っています。',
          ),
        );
        let bar = E('div', null, 'world526-bars');
        for (let [name, val, col] of [
          ['正味放射', rn, '#d18b20'],
          ['顕熱', h, '#c84e32'],
          ['潜熱', le, '#178372'],
          ['地中熱', g, '#2367aa'],
        ]) {
          let row = E('div', null, 'world526-barrow'),
            track = E('div', null, 'world526-track'),
            fill = E('i');
          fill.style.width = (Math.abs(val) / Math.max(1, rn, h, le, g)) * 100 + '%';
          fill.style.background = col;
          track.append(fill);
          row.append(E('span', name + ' ' + val + ' W/m²'), track);
          bar.append(row);
        }
        result.append(
          bar,
          E(
            'small',
            '仮想の瞬間収支。人工排熱なし。入力は独立に設定できるため、物理的に実現可能とは限りません。気温への直接換算はしません。',
          ),
        );
      }
    }
    if (id === 'lag') {
      a = slider('時定数 C/k', 0, 12, 0.25, 3, 'h');
      b = slider('F₀/k（平衡温度振幅）', 1, 15, 0.5, 8, 'K');
    } else {
      a = slider('正味放射 Rn', 0, 900, 10, 500, 'W/m²');
      b = slider('顕熱 H', 0, 600, 10, 200, 'W/m²');
      c = slider('潜熱 LE', 0, 600, 10, 220, 'W/m²');
      d = slider('地中熱 G', 0, 200, 10, 50, 'W/m²');
    }
    draw();
    parent.append(card);
  }
  function evalVisual526(c) {
    if (!c.r || !c.b.numeric(c.r) || c.b.partial(c.r)) return;
    let v = c.r.payload.value_numeric;
    if (c.r.payload.canonical_unit !== '℃') return;
    const cls =
      v >= 40
        ? '酷暑日相当（40℃以上）'
        : v >= 35
          ? '猛暑日相当（35℃以上）'
          : v >= 30
            ? '真夏日相当（30℃以上）'
            : v >= 25
              ? '夏日相当（25℃以上）'
              : v < 0
                ? '真冬日相当（0℃未満）'
                : '上記の気温用語区分に該当なし';
    let panel = E('section', null, 'world526-key');
    panel.append(
      E('strong', '日最高気温の用語上の位置：' + cls),
      E(
        'p',
        '選択系列の値 ' +
          fmt(v) +
          ' ℃。モデル・解析値の場合は観測日数の確定ではありません。健康リスクや平年からの異常度ではありません。',
      ),
    );
    body.append(panel);
    if (!c.history || c.days < 30) return;
    let prior = [...latest(c, c.history)]
      .filter(
        ([d, r]) =>
          d >= c.b.shift(c.r.local_date, -30) &&
          d < c.r.local_date &&
          c.b.numeric(r) &&
          !c.b.partial(r),
      )
      .map(([d, r]) => r.payload.value_numeric);
    if (prior.length < 21) return;
    let st = summaryStats(prior),
      lo = Math.min(st.min, v),
      hi = Math.max(st.max, v),
      span = hi - lo || 1;
    let box = E('section', null, 'world526-sim');
    box.append(
      E('h4', '過去30暦日の有効保存値と現在値'),
      E('small', prior.length + '/30暦日。同一系列。現在日を平均から除外。正常範囲ではない。'),
    );
    let ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 500 150');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '過去保存値の範囲・平均・選択値');
    let x = (n) => 50 + ((n - lo) / span) * 400;
    function put(tag, attrs, t) {
      let n = document.createElementNS(ns, tag);
      for (let [k, z] of Object.entries(attrs)) n.setAttribute(k, z);
      if (t) n.textContent = t;
      svg.append(n);
    }
    put('line', {
      x1: x(st.min),
      x2: x(st.max),
      y1: 48,
      y2: 48,
      stroke: '#94a3b8',
      'stroke-width': 12,
      'stroke-linecap': 'round',
    });
    prior.forEach((n) => put('circle', { cx: x(n), cy: 48, r: 3, fill: '#2367aa', opacity: 0.6 }));
    put('line', {
      x1: x(st.mean),
      x2: x(st.mean),
      y1: 28,
      y2: 76,
      stroke: '#178372',
      'stroke-width': 3,
    });
    put('line', { x1: x(v), x2: x(v), y1: 25, y2: 95, stroke: '#c84e32', 'stroke-width': 3 });
    put(
      'text',
      { x: 50, y: 119, fill: 'currentColor', 'font-size': 12 },
      '最小 ' + fmt(st.min) + '℃　平均 ' + fmt(st.mean) + '℃　最大 ' + fmt(st.max) + '℃',
    );
    put('text', { x: 50, y: 138, fill: '#c84e32', 'font-size': 12 }, '選択値 ' + fmt(v) + '℃');
    box.append(svg);
    body.append(box);
  }
  const depthChoices = [
    ['L1', '30秒で理解', '定義・重要事項・代表図解', '#31946d', 20],
    ['L2', '3分で理解', '観測原理・発生メカニズム', '#4488d2', 40],
    ['L3', '15分で学習', '数式・測定機器・データ分析', '#c79a36', 70],
    ['L4', '専門探究', '全章・図・問題・実務応用', '#9060c5', 100],
  ];
  const depthTabs = ['basic', 'theory', 'evaluation', 'practice'];
  const depthMemory = new Map();
  function rememberDepth(c) {
    if (!c.entry || c.loading) return;
    c.depthPositions[c.depth] = dialog.scrollTop;
    depthMemory.set(c.id, { level: c.depth, tab: c.tab, positions: c.depthPositions });
  }
  function depthReady(c, level) {
    return level === 'L4' || !!c.entry?.learning_depth?.[level];
  }
  function selectDepth(c, level, ref = null) {
    if (context !== c || !depthReady(c, level)) return;
    c.depthPositions ??= {};
    c.depthPositions[c.depth] = dialog.scrollTop;
    c.depth = level;
    if (ref) c.tab = depthTabs.indexOf(ref.tab);
    depthMemory.set(c.id, { level, tab: c.tab, positions: c.depthPositions });
    draw(c);
    if (ref) {
      const h = document.getElementById('world526-chapter-' + ref.index);
      if (h) {
        h.tabIndex = -1;
        h.focus();
        h.scrollIntoView({ block: 'start' });
      }
    } else {
      const h = body.querySelector('h2, h3');
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
      if (Object.hasOwn(c.depthPositions, level)) dialog.scrollTop = c.depthPositions[level];
      else body.scrollIntoView({ block: 'start' });
    }
  }
  // Reference register: unreviewed does not mean no standard exists.
  const officialIndicatorRules = JSON.parse(
    '{"WX.01":{"org":"気象庁","kind":"予報用語","unit":"℃","period":"日最高気温","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","extra":"https://www.jma.go.jp/jma/press/2604/17a/40degree_name.html","note":"2026年4月17日酷暑日決定。該当する最上位名称を表示。熱中症危険度・警報とは別。","bands":[[null,0,"真冬日"],[0,25,"夏日・真冬日には該当しない"],[25,30,"夏日"],[30,35,"真夏日"],[35,40,"猛暑日"],[40,null,"酷暑日"]]},"WX.02":{"org":"気象庁","kind":"予報用語","unit":"℃","period":"日最低気温","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"熱帯夜は夜間最低気温であり、日最低気温のみで判定しない。","bands":[[null,0,"冬日"],[0,null,"冬日には該当しない"]]},"WX.08":{"org":"気象庁","kind":"予報用語の参考目安","unit":"%","period":"相対湿度（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"概略表現。日平均・日最低・日最高から瞬時の状態は断定しない。室内管理基準・実効湿度とは別。","bands":[[0,50,"乾燥した空気の目安"],[50,80,"中間範囲（独自表示）"],[80,100,"湿潤な空気の目安"]],"maxInclusive":true},"WX.55":{"org":"気象庁","kind":"予報用語の参考目安","unit":"%","period":"相対湿度（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"概略表現。日平均・日最低・日最高から瞬時の状態は断定しない。室内管理基準・実効湿度とは別。","bands":[[0,50,"乾燥した空気の目安"],[50,80,"中間範囲（独自表示）"],[80,100,"湿潤な空気の目安"]],"maxInclusive":true},"WX.56":{"org":"気象庁","kind":"予報用語の参考目安","unit":"%","period":"相対湿度（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"概略表現。日平均・日最低・日最高から瞬時の状態は断定しない。室内管理基準・実効湿度とは別。","bands":[[0,50,"乾燥した空気の目安"],[50,80,"中間範囲（独自表示）"],[80,100,"湿潤な空気の目安"]],"maxInclusive":true},"WX.20":{"org":"気象庁","kind":"予報用語","unit":"mm","period":"最大1時間雨量","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/amehyo.html","note":"日雨量・3時間雨量には適用不可。警報発表の判定ではない。","bands":[[0,10,"強雨区分未満"],[10,20,"やや強い雨"],[20,30,"強い雨"],[30,50,"激しい雨"],[50,80,"非常に激しい雨"],[80,null,"猛烈な雨"]]},"AIR.01":{"org":"環境省","kind":"環境基準（原典参照のみ）","unit":"μg/m³","period":"1日平均・1年平均","source":"https://www.env.go.jp/kijun/taiki4.html","note":"測定法・年間98パーセンタイル等を含む正式な達成評価ではない。モデル値・日最大には適用不可。 WHO 2021年指針（年平均5、24時間平均15 μg/m³）は国内環境基準と別。","reference":"1日平均35 μg/m³以下、かつ1年平均15 μg/m³以下","extra":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants"},"AIR.16":{"org":"環境省","kind":"環境基準（原典参照のみ）","unit":"μg/m³","period":"1日平均・1年平均","source":"https://www.env.go.jp/kijun/taiki4.html","note":"測定法・年間98パーセンタイル等を含む正式な達成評価ではない。モデル値・日最大には適用不可。 WHO 2021年指針（年平均5、24時間平均15 μg/m³）は国内環境基準と別。","reference":"1日平均35 μg/m³以下、かつ1年平均15 μg/m³以下","extra":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants"},"SEA.10":{"org":"気象庁","kind":"波浪表（参考）","unit":"m","period":"有義波高（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/harou.html","note":"日平均・日最大は集計値のみの比較。海域の常時状態や警報を断定しない。","upperBands":[[0.1,"おだやか"],[0.5,"おだやかなほう"],[1.25,"多少波がある"],[2.5,"波がやや高い"],[4,"波が高い"],[6,"しける"],[9,"大しけ"],[null,"猛烈にしける"]]},"SEA.21":{"org":"気象庁","kind":"波浪表（参考）","unit":"m","period":"有義波高（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/harou.html","note":"日平均・日最大は集計値のみの比較。海域の常時状態や警報を断定しない。","upperBands":[[0.1,"おだやか"],[0.5,"おだやかなほう"],[1.25,"多少波がある"],[2.5,"波がやや高い"],[4,"波が高い"],[6,"しける"],[9,"大しけ"],[null,"猛烈にしける"]]},"SEA.49":{"org":"気象庁","kind":"波浪表（参考）","unit":"m","period":"有義波高（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/harou.html","note":"日平均・日最大は集計値のみの比較。海域の常時状態や警報を断定しない。","upperBands":[[0.1,"おだやか"],[0.5,"おだやかなほう"],[1.25,"多少波がある"],[2.5,"波がやや高い"],[4,"波が高い"],[6,"しける"],[9,"大しけ"],[null,"猛烈にしける"]]},"WX.10":{"org":"気象庁","kind":"物理的定義（関連指標）","unit":"℃","period":"露点温度","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"露点単独の危険階級は未確認。同時刻・同地点の気温と比較する。","reference":"気温＝露点温度：相対湿度100%（同一条件）"},"WX.48":{"org":"気象庁","kind":"物理的定義（関連指標）","unit":"℃","period":"露点温度","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"露点単独の危険階級は未確認。同時刻・同地点の気温と比較する。","reference":"気温＝露点温度：相対湿度100%（同一条件）"},"WX.28":{"org":"WHO","kind":"紫外線の指標（参考）","unit":"指数","period":"UVインデックス","source":"https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index","note":"晴天仮定値は実際の紫外線とは異なる。日最大等の集計条件に注意。","reference":"UVインデックス0～2、3～7、8以上で紫外線対策の目安を区分。"},"AIR.26":{"org":"WHO","kind":"紫外線の指標（参考）","unit":"指数","period":"UVインデックス","source":"https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index","note":"晴天仮定値は実際の紫外線とは異なる。日最大等の集計条件に注意。","reference":"UVインデックス0～2、3～7、8以上で紫外線対策の目安を区分。"},"WX.15":{"org":"気象庁","kind":"風の強さ（参考）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"10分間平均風速","reference":"10～15未満：やや強い風、15～20未満：強い風、20～30未満：非常に強い風、30以上：猛烈な風（m/s）","note":"日平均風速やモデル値の集計条件を確認するまで自動判定しない。","unit":"m/s"},"WX.16":{"org":"気象庁","kind":"風の強さ（参考）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"10分間平均風速","reference":"10～15未満：やや強い風、15～20未満：強い風、20～30未満：非常に強い風、30以上：猛烈な風（m/s）","note":"日平均風速やモデル値の集計条件を確認するまで自動判定しない。","unit":"m/s"},"WX.17":{"org":"気象庁","kind":"関連指標（適用外）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"瞬間風速・突風","reference":"風の強さの公式区分は10分間平均風速に基づく。","note":"瞬間風速や突風の平均に直接適用しない。","unit":"m/s"},"WX.62":{"org":"気象庁","kind":"関連指標（適用外）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"瞬間風速・突風","reference":"風の強さの公式区分は10分間平均風速に基づく。","note":"瞬間風速や突風の平均に直接適用しない。","unit":"m/s"},"WX.21":{"org":"気象庁","kind":"予報用語","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/yoho.html","period":"指定期間の降水確率","reference":"1 mm以上の降水が生じる確率。30%は同条件の予報100回中約30回に相当する。","note":"降水量や降水時間割合ではない。モデル提供者の確率定義は別途照合。","unit":"%"},"SW.12":{"org":"NOAA","kind":"地磁気嵐Gスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"Kp（3時間）または正式G階級","reference":"G1～G5はKp 5、6、7、8（9-を含む）、9に対応。","note":"Kpの端数符号、日最大集計、既に発表されたG階級を区別し、自動変換はしない。","unit":"Kp"},"SW.13":{"org":"NOAA","kind":"地磁気嵐Gスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"Kp（3時間）または正式G階級","reference":"G1～G5はKp 5、6、7、8（9-を含む）、9に対応。","note":"Kpの端数符号、日最大集計、既に発表されたG階級を区別し、自動変換はしない。","unit":"Kp"},"SW.15":{"org":"NOAA","kind":"地磁気嵐Gスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"Kp（3時間）または正式G階級","reference":"G1～G5はKp 5、6、7、8（9-を含む）、9に対応。","note":"Kpの端数符号、日最大集計、既に発表されたG階級を区別し、自動変換はしない。","unit":"G"},"SW.03":{"org":"NOAA","kind":"電波障害Rスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"ピークX線フラックス・正式R階級","reference":"R1: M1、R2: M5、R3: X1、R4: X10、R5: X20。","note":"波長帯・ピーク値・集計条件の一致が必要。日平均やフレア件数には適用しない。","unit":"W/m²"},"SW.04":{"org":"NOAA","kind":"電波障害Rスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"ピークX線フラックス・正式R階級","reference":"R1: M1、R2: M5、R3: X1、R4: X10、R5: X20。","note":"波長帯・ピーク値・集計条件の一致が必要。日平均やフレア件数には適用しない。","unit":"class"},"SW.17":{"org":"NOAA","kind":"電波障害Rスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"ピークX線フラックス・正式R階級","reference":"R1: M1、R2: M5、R3: X1、R4: X10、R5: X20。","note":"波長帯・ピーク値・集計条件の一致が必要。日平均やフレア件数には適用しない。","unit":"R"},"SW.16":{"org":"NOAA","kind":"太陽放射線嵐Sスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"10 MeV以上の陽子フラックス","reference":"S1～S5の下限：10、100、1000、10000、100000 pfu。","note":"エネルギー閾値、測定系列、正式発表の区別が必要。","unit":"S"},"SW.18":{"org":"NOAA","kind":"太陽放射線嵐Sスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"10 MeV以上の陽子フラックス","reference":"S1～S5の下限：10、100、1000、10000、100000 pfu。","note":"エネルギー閾値、測定系列、正式発表の区別が必要。","unit":"pfu"},"EQ.07":{"org":"気象庁","kind":"震度階級","source":"https://www.jma.go.jp/jma/kishou/know/shindo/index.html","period":"観測地点の揺れ","reference":"0、1、2、3、4、5弱、5強、6弱、6強、7の10階級。","note":"マグニチュードとは異なる。震度の符号化を確認するまで自動変換しない。","unit":"震度"},"EQ.10":{"org":"気象庁","kind":"長周期地震動階級","source":"https://www.jma.go.jp/jma/kishou/know/jishin/ltpgm_explain/about_level.html","period":"長周期地震動","reference":"階級1～4。高層建物の長周期の揺れを評価する指標。","note":"通常の震度とは異なる。","unit":"階級"},"EQ.14":{"org":"気象庁","kind":"噴火警戒レベル","source":"https://www.jma.go.jp/jma/kishou/know/kazan/level_toha/level_toha.htm","period":"火山別の公式発表","reference":"1：活火山であることに留意、2：火口周辺規制、3：入山規制、4：高齢者等避難、5：避難。","note":"火山性地震数等から独自に警戒レベルを決定しない。","unit":"レベル"},"AIR.03":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"SPM 1時間値と日平均","reference":"日平均0.10 mg/m³以下、1時間値0.20 mg/m³以下。","note":"PM10とは粒径定義が異なる。測定法と単位を確認するまで適合判定しない。","unit":"未設定"},"AIR.04":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"NO₂の1時間値の日平均","reference":"日平均0.04～0.06 ppmのゾーン内またはそれ以下。","note":"日最大値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.18":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"NO₂の1時間値の日平均","reference":"日平均0.04～0.06 ppmのゾーン内またはそれ以下。","note":"日最大値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.07":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"SO₂の1時間値と日平均","reference":"日平均0.04 ppm以下、1時間値0.1 ppm以下。","note":"質量濃度への変換条件と測定法を確認するまで適合判定しない。","unit":"μg/m³"},"AIR.19":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"SO₂の1時間値と日平均","reference":"日平均0.04 ppm以下、1時間値0.1 ppm以下。","note":"質量濃度への変換条件と測定法を確認するまで適合判定しない。","unit":"μg/m³"},"AIR.08":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"COの1時間値の日平均および8時間平均","reference":"日平均10 ppm以下、8時間平均20 ppm以下。","note":"日最大の1時間値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.20":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"COの1時間値の日平均および8時間平均","reference":"日平均10 ppm以下、8時間平均20 ppm以下。","note":"日最大の1時間値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.11":{"org":"環境省","kind":"指針（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"非メタン炭化水素6～9時の3時間平均","reference":"0.20～0.31 ppmC（光化学オキシダント生成防止のための指針）。","note":"日平均や別の測定期間に適用しない。 0.06 ppmは旧光化学オキシダント基準に対応する指針の説明であり、2026年改定後の環境基準と混同しない。","unit":"未設定"},"RIV.01":{"org":"国土交通省 淀川河川事務所","kind":"観測所別水位基準（参考）","source":"https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html","period":"枚方水位観測所","reference":"氾濫注意4.5m、避難判断5.4m、氾濫危険5.5m。","note":"観測所・水位基準面・時刻を照合するまで自動判定しない。避難は公式情報を確認。","unit":"m","extra":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606090"},"RIV.15":{"org":"国土交通省 淀川河川事務所","kind":"観測所別水位基準（参考）","source":"https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html","period":"枚方水位観測所","reference":"氾濫注意4.5m、避難判断5.4m、氾濫危険5.5m。","note":"観測所・水位基準面・時刻を照合するまで自動判定しない。避難は公式情報を確認。","unit":"区分","extra":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606090"},"RIV.02":{"org":"国土交通省 淀川河川事務所","kind":"関連基準（適用外）","source":"https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html","period":"枚方水位の前日差","reference":"絶対水位の基準は4.5m、5.4m、5.5m。","note":"差分では絶対水位の基準を判定できない。","unit":"m"},"PWR.07":{"org":"資源エネルギー庁","kind":"広域予備率の発令条件（参考）","source":"https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/2024jyukyu/index.html","period":"追加供給力対策後の広域予備率","reference":"3%未満：ひっ迫警報の条件、前日段階で5%未満：ひっ迫注意報の条件。","note":"関西エリア独自の予備率に直接適用しない。正式発令と区別。","unit":"%"},"PWR.06":{"org":"資源エネルギー庁","kind":"関連基準（適用外）","source":"https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/2024jyukyu/index.html","period":"電力使用率","reference":"広域予備率5%未満・3%未満に対応する注意報・警報の条件がある。","note":"使用率と予備率は分母が異なり、直接適用しない。","unit":"%"},"FIN.28":{"org":"日本銀行","kind":"金融政策目標","source":"https://www.boj.or.jp/mopo/outline/target.htm","period":"消費者物価の前年比","reference":"物価安定の目標：前年比2%。","note":"年平均CPI上昇率は参考比較。単一観測値の安全・危険や政策達成を判定しない。","unit":"%"},"SEA.31":{"org":"気象庁","kind":"エルニーニョ・ラニーニャの公式定義（参考）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3海域の基準値差","reference":"5か月移動平均が+0.5℃以上または−0.5℃以下で6か月以上継続。","note":"前年までの30年間の各月平均が基準。単月・絶対水温・別基準の偏差で判定しない。","unit":"℃"},"SEA.32":{"org":"気象庁","kind":"エルニーニョ・ラニーニャの公式定義（参考）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3海域の基準値差","reference":"5か月移動平均が+0.5℃以上または−0.5℃以下で6か月以上継続。","note":"前年までの30年間の各月平均が基準。単月・絶対水温・別基準の偏差で判定しない。","unit":"℃"},"SEA.29":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.30":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.33":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.34":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.35":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.36":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"RIV.13":{"org":"環境省","kind":"河川環境基準（参考）","source":"https://www.env.go.jp/kijun/wt2-1-1.html","period":"水域類型別pH","reference":"河川の類型によりpH基準が設定される。農業用利水点では6.0～7.5。","note":"枚方大橋の指定類型・測定条件を別途照合するまで適合判定しない。","unit":"pH"},"SEA.20":{"org":"環境省","kind":"海域環境基準（参考）","source":"https://www.env.go.jp/kijun/wt2-2.html","period":"海域類型別の溶存酸素","reference":"類型・測定層・水域に応じた溶存酸素基準がある。","note":"類型と採水条件を照合するまで適合判定しない。","unit":"mg/L"},"SOC.21":{"org":"国際連合","kind":"SDG 3.2 政策目標","source":"https://sdgs.un.org/goals/goal3","period":"5歳未満死亡率","reference":"2030年までに出生千人当たり25以下。","note":"国際目標であり日次危険度ではない。","unit":"件/出生千人"},"SOC.34":{"org":"国際連合","kind":"SDG 3.2 政策目標","source":"https://sdgs.un.org/goals/goal3","period":"新生児死亡率","reference":"2030年までに出生千人当たり12以下。","note":"乳児死亡率とは年齢定義が異なる。","unit":"人/千出生"},"SOC.35":{"org":"国際連合","kind":"関連目標（年齢区分相違）","source":"https://sdgs.un.org/goals/goal3","period":"乳児死亡率","reference":"SDG 3.2の数値目標は新生児死亡率と5歳未満死亡率に設定。","note":"乳児死亡率にその閾値を直接適用しない。","unit":"人/千出生"},"SOC.40":{"org":"国際連合","kind":"SDG 3.1 世界全体の政策目標","source":"https://sdgs.un.org/goals/goal3","period":"妊産婦死亡比","reference":"2030年までに世界全体の出生10万当たり70未満。","note":"日本の法的基準や各国個別の義務ではない。","unit":"人/10万出生"},"SOC.47":{"org":"国際連合","kind":"SDG 3.4 政策目標","source":"https://sdgs.un.org/goals/goal3","period":"非感染性疾患の早期死亡","reference":"2030年までに非感染性疾患による早期死亡を3分の1削減する目標。","note":"基準年・対象死因・年齢定義を確認するまで達成判定しない。","unit":"%"},"WAT.01":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"基礎的飲料水サービス","reference":"2030年までに全員が安全で安価な飲料水を利用できること。","note":"基礎的サービスと安全に管理されたサービスは区別。","unit":"%"},"WAT.02":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"安全に管理された飲料水サービス","reference":"SDG 6.1：2030年までに普遍的かつ公平なアクセス。","note":"水質の個別検査合格を意味しない。","unit":"%"},"WAT.03":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"基礎的衛生設備","reference":"SDG 6.2：2030年までに全員が適切で公平な衛生設備を利用。","note":"基礎的サービスと安全に管理されたサービスは別。","unit":"%"},"WAT.04":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"安全に管理された衛生設備","reference":"SDG 6.2：2030年までに全員が適切で公平な衛生設備を利用。","note":"個別施設の法令適合を意味しない。","unit":"%"},"WAT.08":{"org":"FAO","kind":"SDG 6.4.2 公式指標","source":"https://www.fao.org/sustainable-development-goals-data-portal/data/indicators/642-water-stress/","period":"淡水取水量と利用可能資源","reference":"環境流量を考慮した利用可能淡水資源に対する取水割合。","note":"国内再生可能資源だけを分母とする指標とは区別。","unit":"%"},"WAT.12":{"org":"FAO","kind":"関連指標（分母相違）","source":"https://www.fao.org/sustainable-development-goals-data-portal/data/indicators/642-water-stress/","period":"国内淡水資源に対する取水割合","reference":"SDG 6.4.2では環境流量を考慮した利用可能資源を分母とする。","note":"本系列と同じとは限らない。","unit":"%"},"PWR.22":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal7","period":"電力アクセス","reference":"2030年までに全員に近代的なエネルギーサービスへのアクセスを確保。","note":"国際目標と国内の個別数値目標・法令基準を区別する。","unit":"%"},"PWR.33":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal7","period":"クリーンな調理用燃料・技術","reference":"SDG 7.1：2030年までに全員に近代的なエネルギーサービスへのアクセスを確保。","note":"国際目標と国内の個別数値目標・法令基準を区別する。","unit":"%"},"PWR.21":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal7","period":"最終エネルギー消費の再エネ割合","reference":"SDG 7.2：2030年までに世界のエネルギーミックスで再エネ割合を大幅に増加。","note":"国際目標と国内の個別数値目標・法令基準を区別する。","unit":"%"},"CLM.01":{"org":"NOAA CPC","kind":"公式指数の定義","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao.shtml","period":"北極振動の日指数","reference":"北緯20度以北の1000hPa高度偏差をAOパターンに射影した指数。","note":"正負は位相を示し、一律の危険階級ではない。","unit":"指数"},"AST.01":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"日の出入り時刻","reference":"太陽上辺が視地平線または水平線に一致する時刻。地平大気差35分8秒。","note":"観測地点、標高、地平線、時刻系を確認。","unit":"JST"},"AST.02":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"日の出入り時刻","reference":"太陽上辺が視地平線または水平線に一致する時刻。地平大気差35分8秒。","note":"観測地点、標高、地平線、時刻系を確認。","unit":"JST"},"AST.03":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中時刻","reference":"天体中心が子午線を東から西へ通過する時刻。","note":"現地の時計の正午と一致するとは限らない。","unit":"JST"},"AST.19":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中時刻","reference":"天体中心が子午線を東から西へ通過する時刻。","note":"現地の時計の正午と一致するとは限らない。","unit":"JST"},"AST.04":{"org":"国立天文台","kind":"天文座標の定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中高度","reference":"地平線から測る南中時の角度。90度が天頂。","note":"地平線下の通過や北側通過を考慮。危険度の基準ではない。","unit":"°"},"AST.20":{"org":"国立天文台","kind":"天文座標の定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中高度","reference":"地平線から測る南中時の角度。90度が天頂。","note":"地平線下の通過や北側通過を考慮。危険度の基準ではない。","unit":"°"},"AST.05":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.06":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.21":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.22":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.09":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"市民薄明の境界時刻","reference":"太陽中心の伏角6度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.10":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"市民薄明の境界時刻","reference":"太陽中心の伏角6度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.11":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"航海薄明の境界時刻","reference":"太陽中心の伏角12度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.12":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"航海薄明の境界時刻","reference":"太陽中心の伏角12度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.13":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"天文薄明の境界時刻","reference":"太陽中心の伏角18度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.14":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"天文薄明の境界時刻","reference":"太陽中心の伏角18度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.15":{"org":"国立天文台","kind":"月齢の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html","period":"朔からの経過日数","reference":"朔の瞬間が月齢0。朔望月は平均約29.5日。","note":"満月の正確な時刻は月齢14.8に固定されない。","unit":"日"},"AST.17":{"org":"国立天文台","kind":"月の出入りの定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"月出・月入時刻","reference":"月の中心が視地平線または水平線に一致する時刻。","note":"太陽上辺を使う日の出入りと異なる。","unit":"JST"},"AST.18":{"org":"国立天文台","kind":"月の出入りの定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"月出・月入時刻","reference":"月の中心が視地平線または水平線に一致する時刻。","note":"太陽上辺を使う日の出入りと異なる。","unit":"JST"},"AST.25":{"org":"国立天文台","kind":"月相の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html","period":"朔の時刻","reference":"月と太陽の視黄経の差が0度になる時刻。","note":"月齢の概算で正確な時刻を置換しない。","unit":"JST"},"AST.26":{"org":"国立天文台","kind":"月相の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html","period":"望の時刻","reference":"月と太陽の視黄経の差が180度になる時刻。","note":"月齢の概算で正確な時刻を置換しない。","unit":"JST"},"AST.27":{"org":"国立天文台","kind":"暦要項","source":"https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou262.html","period":"二十四節気","reference":"太陽黄経15度ごとの節気。春分0度、夏至90度、秋分180度、冬至270度。","note":"2026年暦要項を参照。年別時刻は該当年の原典で照合する。","unit":"節気"},"BIO.01":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"標本木の花が5～6輪開いた最初の日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.02":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"開花し得る花の約80%以上が咲いた最初の日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.03":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"葉の大部分が黄色となり緑色がほぼ見られなくなった日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.04":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"葉の大部分が紅色となり緑色がほぼ見られなくなった日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.05":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"葉のおよそ80%が落ちた日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"WX.33":{"org":"気象庁","kind":"視程に関する予報用語","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"水平視程","reference":"霧：浮遊水滴によって1km未満。濃霧：陸上およそ100m、海上500m以下の霧。","note":"視程だけでは霧・煙霧・降水等の原因を特定できない。地方別注意報や日最低値と区別する。","unit":"m"},"WX.57":{"org":"気象庁","kind":"視程に関する予報用語","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"水平視程","reference":"霧：浮遊水滴によって1km未満。濃霧：陸上およそ100m、海上500m以下の霧。","note":"視程だけでは霧・煙霧・降水等の原因を特定できない。地方別注意報や日最低値と区別する。","unit":"m"},"WX.24":{"org":"気象庁","kind":"日照時間の公式定義","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"日照時間","reference":"直達日射120 W/m²以上の時間。","note":"秒・時間の変換と測定方法を確認。全天日射や可照時間と異なる。","unit":"s"},"WX.26":{"org":"気象庁","kind":"関連する日照の境界値","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"直達日射","reference":"日照時間の定義には120 W/m²以上の直達日射を用いる。","note":"日平均や日最大の単一値から日照時間を求めない。","unit":"W/m²"},"WX.03":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"℃"},"WX.05":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"℃"},"WX.06":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"℃"},"WX.19":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"mm"},"WX.22":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"cm"},"WX.23":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"m"},"WX.29":{"org":"気象庁","kind":"天気区分の関連定義","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"観測時の全天雲量","reference":"雲量1割以下が快晴、2～8割が晴れ、9割以上が曇りの目安。","note":"観測時の雲量階級に関する定義。連続値の端数や日平均、降水を伴う天気は直接判定しない。","unit":"%"},"WX.60":{"org":"気象庁","kind":"関連定義（時刻数）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"全雲量10%以下の時刻数","reference":"快晴の雲量条件は1割以下。","note":"この条件の時刻数だけから快晴日数を判定しない。","unit":"h"},"WX.30":{"org":"気象庁","kind":"関連定義（対象層相違）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"個別高度層の雲量","reference":"晴れ・曇りの雲量条件は全天雲量に対するもの。","note":"低・中・上層の単独雲量に全天の分類を適用しない。","unit":"%"},"WX.31":{"org":"気象庁","kind":"関連定義（対象層相違）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"個別高度層の雲量","reference":"晴れ・曇りの雲量条件は全天雲量に対するもの。","note":"低・中・上層の単独雲量に全天の分類を適用しない。","unit":"%"},"WX.32":{"org":"気象庁","kind":"関連定義（対象層相違）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"個別高度層の雲量","reference":"晴れ・曇りの雲量条件は全天雲量に対するもの。","note":"低・中・上層の単独雲量に全天の分類を適用しない。","unit":"%"},"AIR.09":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"μg/m³","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.10":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"未設定","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.21":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"μg/m³","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.29":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"μg/m³","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.14":{"org":"米国EPA","kind":"米国AQI公式分類（参考）","source":"https://www.airnow.gov/aqi/aqi-basics/","period":"米国AQI","reference":"0～50 良好、51～100 中程度、101～150 敏感群に不健康、151～200 不健康、201～300 非常に不健康、301以上 危険。","note":"米国AQIの定義・整数化・対象物質・平均時間を確認。日本の環境基準や他国AQIに代用しない。","unit":"US AQI"},"SOIL.05":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–1cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.06":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 1–3cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.07":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 3–9cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.08":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 9–27cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.09":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 27–81cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.12":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–27cm 層平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.13":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–81cm 層平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.14":{"org":"FAO","kind":"関連指標（絶対含水率と差分の区別）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–1cm 日較差","reference":"FCとPWPは絶対的な土壌水分状態の参照値。","note":"日較差に絶対含水率の基準を適用しない。水分変化の評価には土質と降雨・蒸発散の履歴が必要。","unit":"m³/m³"},"SOIL.18":{"org":"FAO","kind":"関連指標（絶対含水率と差分の区別）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分27–81cm 日較差","reference":"FCとPWPは絶対的な土壌水分状態の参照値。","note":"日較差に絶対含水率の基準を適用しない。水分変化の評価には土質と降雨・蒸発散の履歴が必要。","unit":"m³/m³"},"WX.38":{"org":"FAO","kind":"蒸発散の科学的定義","source":"https://www.fao.org/4/X0490E/x0490e04.htm","period":"対象期間の蒸発散量","reference":"蒸発と植物の蒸散を合わせた水分損失。","note":"基準蒸発散ET₀とは異なり、作物・土壌・水分供給に依存。固定の危険階級は設定しない。","unit":"mm"},"WX.39":{"org":"FAO","kind":"基準蒸発散の公式手法","source":"https://www.fao.org/4/X0490E/x0490e04.htm","period":"対象期間のET₀","reference":"十分な水分のある基準面の蒸発散。FAO Penman–Monteith法を推奨。","note":"実際の作物蒸発散と区別。モデルの計算法・単位を照合するまで数値評価しない。","unit":"mm"},"WX.46":{"org":"FAO","kind":"関連指標（基準蒸発散）","source":"https://www.fao.org/4/X0490E/x0490e04.htm","period":"同一期間のP−ET₀","reference":"ET₀は水不足のない基準面の蒸発散。P−ET₀は降水との差を示す。","note":"負値は降水が基準蒸発散を下回ることを表すが、土壌貯留や流出を含まないので渇水・農業被害を断定しない。","unit":"mm"},"GHG.01":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://www.gml.noaa.gov/ccgg/trends/gl_data.html","period":"CO₂ 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppm"},"GHG.05":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends/gl_gr.html","period":"CO₂ 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppm/年"},"GHG.02":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://gml.noaa.gov/ccgg/trends_ch4/","period":"CH₄ 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppb"},"GHG.06":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends_ch4/","period":"CH₄ 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppb/年"},"GHG.03":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://gml.noaa.gov/ccgg/trends_n2o/","period":"N₂O 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppb"},"GHG.07":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends_n2o/","period":"N₂O 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppb/年"},"GHG.04":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://gml.noaa.gov/ccgg/trends_sf6/","period":"SF₆ 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppt"},"GHG.08":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends_sf6/","period":"SF₆ 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppt/年"},"AIR.02":{"org":"WHO","kind":"2021年大気質ガイドライン（参考）","source":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants","period":"PM10 年平均・24時間平均","reference":"年平均15 μg/m³、24時間平均45 μg/m³。","note":"WHO推奨値であり日本のSPM環境基準ではない。モデル値・測定条件・長短期を区別。","unit":"μg/m³"},"AIR.17":{"org":"WHO","kind":"関連指針（集計期間相違）","source":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants","period":"PM10 時別モデルの日最大","reference":"年平均15 μg/m³、24時間平均45 μg/m³。","note":"1時間モデル値の日最大を年平均・24時間平均に直接比較しない。","unit":"μg/m³"},"ENV.01":{"org":"WHO","kind":"健康指針（人口加重曝露との区別）","source":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants","period":"人口加重PM2.5年平均曝露","reference":"WHO 2021年指針：年平均5 μg/m³、24時間平均15 μg/m³。","note":"人口加重推計は地点別測定値の適合評価ではない。","unit":"μg/m³"},"ENV.10":{"org":"WHO","kind":"旧指針と改定指針の区別","source":"https://www.who.int/news-room/questions-and-answers/item/who-global-air-quality-guidelines","period":"旧指針を超過する人口割合","reference":"2005年PM2.5年平均指針10 μg/m³、2021年改定値5 μg/m³。","note":"元統計の閾値と年を確認。人口割合を濃度と比較しない。新指針の曝露割合へ読み替えない。","unit":"%"},"EDU.01":{"org":"世界銀行","kind":"統計指標の解釈","source":"https://datahelpdesk.worldbank.org/knowledgebase/articles/1986157-how-can-school-enrollment-and-completion-indicator","period":"日本 初等教育総就学率（年次）","reference":"総就学率は対象教育段階の全就学者数を公式就学年齢人口で割った比率。","note":"年齢外の就学者や留年者を含むため100%を超え得る。純就学率や修了率と区別。","unit":"%"},"EDU.02":{"org":"世界銀行","kind":"統計指標の解釈","source":"https://datahelpdesk.worldbank.org/knowledgebase/articles/1986157-how-can-school-enrollment-and-completion-indicator","period":"日本 中等教育総就学率（年次）","reference":"総就学率は対象教育段階の全就学者数を公式就学年齢人口で割った比率。","note":"年齢外の就学者や留年者を含むため100%を超え得る。純就学率や修了率と区別。","unit":"%"},"EDU.03":{"org":"世界銀行","kind":"統計指標の解釈","source":"https://datahelpdesk.worldbank.org/knowledgebase/articles/1986157-how-can-school-enrollment-and-completion-indicator","period":"日本 高等教育総就学率（年次）","reference":"総就学率は対象教育段階の全就学者数を公式就学年齢人口で割った比率。","note":"年齢外の就学者や留年者を含むため100%を超え得る。純就学率や修了率と区別。","unit":"%"},"FIN.36":{"org":"国際連合","kind":"SDG 9.5 政策指標","source":"https://sdgs.un.org/goals/goal9","period":"研究開発支出の対GDP比","reference":"研究開発支出の拡大を目指す国際目標。対GDP比は進捗指標9.5.1。","note":"すべての国に共通の数値閾値を設定しない。","unit":"%"},"SCI.01":{"org":"国際連合","kind":"SDG 9.5 政策指標","source":"https://sdgs.un.org/goals/goal9","period":"人口百万人当たり研究者数","reference":"研究者数の増加を目指す国際目標。進捗指標9.5.2は人口百万人当たり研究者数（FTE）。","note":"当該統計のFTE定義を確認。技術者や研究者以外の人数と区別。","unit":"人/百万人"},"SCI.02":{"org":"国際連合","kind":"関連政策指標（対象職種相違）","source":"https://sdgs.un.org/goals/goal9","period":"人口百万人当たり研究開発技術者数","reference":"SDG 9.5.2は研究者数（FTE）を対象とする。","note":"技術者数を研究者数の目標・統計に読み替えない。","unit":"人/百万人"},"UP.01":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"925hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.02":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"850hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.03":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"700hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.04":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"500hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.05":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"300hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.08":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"%","period":"850hPa湿度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の相対湿度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.09":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"%","period":"700hPa湿度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の相対湿度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.10":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"%","period":"500hPa湿度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の相対湿度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.11":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"850hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.12":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"700hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.13":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"500hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.14":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"300hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.15":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"850hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.16":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"°","period":"850hPa風向（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の風向。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.17":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"700hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.18":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"500hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.19":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"300hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.20":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"°","period":"300hPa風向（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の風向。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"WX.04":{"org":"気象庁","kind":"観測定義","unit":"℃","period":"正時","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","reference":"日平均気温は1時から24時の正時観測24回の平均。","note":"時別気温を日最高・最低の区分に直接適用しない。"},"WX.18":{"org":"気象庁","kind":"風向の用語定義","unit":"°","period":"地点・対象期間","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kaze.html","reference":"卓越風向は月または年を通じて最も吹きやすい方向。","note":"日別集計の定義との一致は未監査。方向を大小で危険分類しない。"},"WX.25":{"org":"気象庁","kind":"日射観測の定義","unit":"MJ/m²","period":"積算期間","source":"https://www.data.jma.go.jp/kousou/obs_third_div/rad/rad_sol.html","reference":"全天日射量は水平面の単位面積が受ける太陽放射エネルギー。","note":"積算量と瞬時照度は異なる。期間・単位・地点の一致は未監査。"},"WX.27":{"org":"気象庁","kind":"日射観測の定義","unit":"W/m²","period":"散乱日射照度","source":"https://www.jma.go.jp/jma/kishou/know/env/radiation/term_rad.html","reference":"水平面に入射する散乱日射の単位面積当たりの強さ。","note":"瞬時照度と積算量を区別。保存系列の集計条件は未監査。"},"WX.07":{"org":"気象庁","kind":"公式技術資料・定義（参考）","unit":"℃","period":"日較差","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","reference":"日較差は日最高気温と日最低気温の差。","note":"同一地点・日界・系列の極値を照合。温度差に一律の危険区分を適用しない。"},"WX.11":{"org":"気象庁 福岡管区気象台","kind":"公式技術資料・定義（参考）","unit":"hPa","period":"水蒸気圧","source":"https://www.data.jma.go.jp/fukuoka/chosa/kaisetsu.html","reference":"気象月表の日平均蒸気圧は毎時24回の平均（hPa）。","note":"保存値が時別値か日平均か未監査。水蒸気圧を相対湿度と区別する。"},"WX.12":{"org":"気象庁 福岡管区気象台","kind":"公式技術資料・定義（参考）","unit":"hPa","period":"現地気圧","source":"https://www.data.jma.go.jp/fukuoka/chosa/kaisetsu.html","reference":"現地気圧は観測地点での気圧。日平均は毎時24回の平均。","note":"海面更正値と区別。標高・時刻・集計条件を照合する。"},"WX.13":{"org":"気象庁 福岡管区気象台","kind":"公式技術資料・定義（参考）","unit":"hPa","period":"海面更正気圧","source":"https://www.data.jma.go.jp/fukuoka/chosa/kaisetsu.html","reference":"海面気圧は東京湾平均海面の高さに換算した気圧。","note":"現地気圧と区別。モデルの平均海面気圧との定義・更正方法の一致は未監査。"},"UP.06":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"850hPa相当温位","source":"https://www.weather.gov/mlb/adas_glossary","reference":"相当温位は凝結による潜熱の効果を考慮し、1000 hPaに断熱的に換算した温度。","note":"850 hPaでの算出式・水分・凝結過程の仮定を照合。温位と同一視しない。"},"UP.07":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"850hPa温位","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。指定気圧面と地点・時刻を照合する。"},"UP.34":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"700hPa 温位","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。指定気圧面と地点・時刻を照合する。"},"UP.35":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"500hPa 温位","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。指定気圧面と地点・時刻を照合する。"},"UP.43":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"925hPa温位 日平均","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。日平均は本システムの派生集計であり、原典の定義と日平均の算出方法を区別する。"},"UP.25":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"J/kg","period":"CAPE","source":"https://www.weather.gov/oun/spotterglossary","reference":"CAPEは対流に利用可能な浮力エネルギー（J/kg）。","note":"出発気塊の選択・積分方法・湿潤過程の仮定に依存。単一の値で荒天の発生を断定できない。"},"UP.26":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"J/kg","period":"CIN","source":"https://www.weather.gov/oun/spotterglossary","reference":"CINは対流開始までに越える必要のある負の浮力に対応するエネルギー。","note":"負値の積分と正の絶対量の表記を区別。気塊・積分範囲の一致は未監査。"},"UP.27":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m","period":"LCL","source":"https://forecast.weather.gov/glossary.php?word=a","reference":"LCLは湿った気塊を乾燥断熱的に持ち上げたとき飽和に達する高度。","note":"気塊の選択、高度の基準面、圧力から高さへの換算を照合する。"},"UP.28":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m","period":"LFC","source":"https://www.weather.gov/lmk/indices","reference":"LFCは持ち上げた気塊が正の浮力を得て自由対流を開始するレベル。","note":"気塊・高度基準・複数の交差点の扱いを照合。LFCなしを0 mと扱わない。"},"UP.29":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m","period":"EL","source":"https://marine.weather.gov/glossary.php?word=equilibrium+level","reference":"ELはLFCより上で上昇気塊の温度が環境と再び一致するレベル。","note":"浮力判定の温度定義・高度基準・気塊を照合。ELなしを0 mと扱わない。"},"UP.30":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"mm","period":"可降水量","source":"https://forecast.weather.gov/glossary.php?word=b","reference":"可降水量は気柱中の水蒸気を凝結・降水させた場合の液体水の深さ。","note":"積分上端・下端の定義は資料により異なる。降水予報量と同じではない。"},"UP.31":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m/s","period":"850–500hPa 鉛直風シア","source":"https://www.weather.gov/oun/spotterglossary","reference":"鉛直風シアは高度に伴う風向・風速の変化。","note":"指定された2気圧面での風ベクトル差の大きさと、風速のみの差や単位高度当たりの勾配を区別。保存系列の算出式は未監査。"},"UP.33":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m/s","period":"925–850hPa 鉛直風シア","source":"https://www.weather.gov/oun/spotterglossary","reference":"鉛直風シアは高度に伴う風向・風速の変化。","note":"指定された2気圧面での風ベクトル差の大きさと、風速のみの差や単位高度当たりの勾配を区別。保存系列の算出式は未監査。"},"UP.32":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"℃/km","period":"850–500hPa 気温減率","source":"https://www.weather.gov/lmk/indices","reference":"環境気温減率は高度に伴う気温の変化率。","note":"指定2気圧面間の高度差・気温差および符号規約を確認。乾燥・湿潤断熱減率を環境気温減率の普遍的な危険基準として使用しない。"},"UP.44":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"℃/km","period":"700–500hPa気温減率","source":"https://www.weather.gov/lmk/indices","reference":"環境気温減率は高度に伴う気温の変化率。","note":"指定2気圧面間の高度差・気温差および符号規約を確認。乾燥・湿潤断熱減率を環境気温減率の普遍的な危険基準として使用しない。"},"UP.45":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"℃/km","period":"850–700hPa気温減率","source":"https://www.weather.gov/lmk/indices","reference":"環境気温減率は高度に伴う気温の変化率。","note":"指定2気圧面間の高度差・気温差および符号規約を確認。乾燥・湿潤断熱減率を環境気温減率の普遍的な危険基準として使用しない。"},"FIN.71":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/AUD","period":"豪ドル対円 ECB換算（AUD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/AUD = (JPY/EUR) ÷ (AUD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.72":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CAD","period":"カナダドル対円 ECB換算（CAD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CAD = (JPY/EUR) ÷ (CAD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.73":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CHF","period":"スイスフラン対円 ECB換算（CHF）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CHF = (JPY/EUR) ÷ (CHF/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.74":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CNY","period":"人民元対円 ECB換算（CNY）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CNY = (JPY/EUR) ÷ (CNY/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.75":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/HKD","period":"香港ドル対円 ECB換算（HKD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/HKD = (JPY/EUR) ÷ (HKD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.76":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/SGD","period":"シンガポールドル対円 ECB換算（SGD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/SGD = (JPY/EUR) ÷ (SGD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.77":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/KRW","period":"韓国ウォン対円 ECB換算（KRW）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/KRW = (JPY/EUR) ÷ (KRW/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.78":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/INR","period":"インドルピー対円 ECB換算（INR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/INR = (JPY/EUR) ÷ (INR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.79":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/IDR","period":"インドネシアルピア対円 ECB換算（IDR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/IDR = (JPY/EUR) ÷ (IDR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.80":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/MYR","period":"マレーシアリンギット対円 ECB換算（MYR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/MYR = (JPY/EUR) ÷ (MYR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.81":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/THB","period":"タイバーツ対円 ECB換算（THB）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/THB = (JPY/EUR) ÷ (THB/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.82":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/PHP","period":"フィリピンペソ対円 ECB換算（PHP）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/PHP = (JPY/EUR) ÷ (PHP/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.83":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/NZD","period":"NZドル対円 ECB換算（NZD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/NZD = (JPY/EUR) ÷ (NZD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.84":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/SEK","period":"スウェーデンクローナ対円 ECB換算（SEK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/SEK = (JPY/EUR) ÷ (SEK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.85":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/NOK","period":"ノルウェークローネ対円 ECB換算（NOK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/NOK = (JPY/EUR) ÷ (NOK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.86":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/DKK","period":"デンマーククローネ対円 ECB換算（DKK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/DKK = (JPY/EUR) ÷ (DKK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.87":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/PLN","period":"ポーランドズロチ対円 ECB換算（PLN）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/PLN = (JPY/EUR) ÷ (PLN/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.88":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CZK","period":"チェココルナ対円 ECB換算（CZK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CZK = (JPY/EUR) ÷ (CZK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.89":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/HUF","period":"ハンガリーフォリント対円 ECB換算（HUF）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/HUF = (JPY/EUR) ÷ (HUF/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.90":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/RON","period":"ルーマニアレウ対円 ECB換算（RON）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/RON = (JPY/EUR) ÷ (RON/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.91":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/ISK","period":"アイスランドクローナ対円 ECB換算（ISK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/ISK = (JPY/EUR) ÷ (ISK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.92":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/MXN","period":"メキシコペソ対円 ECB換算（MXN）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/MXN = (JPY/EUR) ÷ (MXN/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.93":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/BRL","period":"ブラジルレアル対円 ECB換算（BRL）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/BRL = (JPY/EUR) ÷ (BRL/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.94":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/ZAR","period":"南アフリカランド対円 ECB換算（ZAR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/ZAR = (JPY/EUR) ÷ (ZAR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.95":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/TRY","period":"トルコリラ対円 ECB換算（TRY）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/TRY = (JPY/EUR) ÷ (TRY/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.96":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/ILS","period":"イスラエルシェケル対円 ECB換算（ILS）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/ILS = (JPY/EUR) ÷ (ILS/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.51":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債1か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"1か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.52":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債2か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"2か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.53":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債3か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"3か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.54":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債4か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"4か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.55":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債6か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"6か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.56":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債1年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"1年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.57":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債2年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"2年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.58":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債3年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"3年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.59":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債5年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"5年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.60":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債7年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"7年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.61":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債20年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"20年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.62":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債30年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"30年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.63":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債5年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"5年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.64":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債7年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"7年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.65":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債10年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"10年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.66":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債20年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"20年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.67":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債30年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"30年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.68":{"org":"米国財務省","kind":"公式名目利回りに基づく派生差","unit":"pt","period":"米国債10年−2年利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"10年 CMT − 2年 CMT（パーセントポイント）。","note":"同じ米国営業日の名目利回り2本が必要。正・負は利回り曲線の傾きを表し、単独で景気後退を断定しない。計算・保存系列との一致は未監査。"},"FIN.69":{"org":"米国財務省","kind":"公式名目利回りに基づく派生差","unit":"pt","period":"米国債10年−3か月利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"10年 CMT − 3か月 CMT（パーセントポイント）。","note":"同じ米国営業日の名目利回り2本が必要。正・負は利回り曲線の傾きを表し、単独で景気後退を断定しない。計算・保存系列との一致は未監査。"},"FIN.70":{"org":"米国財務省","kind":"公式名目利回りに基づく派生差","unit":"pt","period":"米国債30年−5年利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"30年 CMT − 5年 CMT（パーセントポイント）。","note":"同じ米国営業日の名目利回り2本が必要。正・負は利回り曲線の傾きを表し、単独で景気後退を断定しない。計算・保存系列との一致は未監査。"},"FIN.97":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債5年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"5年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.98":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債7年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"7年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.99":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債10年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"10年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.100":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債20年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"20年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.101":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債30年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"30年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"SOC.16":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.TOTL?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.POP.TOTL?format=json","reference":"年央の人口推計。法的地位・国籍を問わず居住者を数える。","note":"指標コード SP.POP.TOTL。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.17":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.POP.65UP.TO.ZS?format=json","reference":"65歳以上の人口が総人口に占める割合。","note":"指標コード SP.POP.65UP.TO.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.18":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"人/女性","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.TFRT.IN?format=json","reference":"当該年の年齢別出生率が続くと仮定した女性1人当たりの出生児数。","note":"指標コード SP.DYN.TFRT.IN。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.19":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"年","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.LE00.IN?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.LE00.IN?format=json","reference":"出生時の年齢別死亡率が生涯続くと仮定した新生児の平均生存年数。","note":"指標コード SP.DYN.LE00.IN。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.20":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.URB.TOTL.IN.ZS?format=json","reference":"各国の統計機関が定める都市地域の居住人口が総人口に占める割合。","note":"指標コード SP.URB.TOTL.IN.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"FIN.26":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"USD/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.PCAP.CD?locations=JP","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.PCAP.CD?format=json","reference":"当年価格の米ドル建て国内総生産を人口で除した値。物価変動の調整なし。","note":"指標コード NY.GDP.PCAP.CD。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.22":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SL.UEM.TOTL.ZS?format=json","reference":"就業しておらず、就業可能で求職している人が労働力人口に占める割合（ILOモデル推計）。","note":"指標コード SL.UEM.TOTL.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.FRST.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.FRST.ZS?format=json","reference":"自然林・人工林の面積が陸地面積に占める割合。農業生産用樹木や都市公園の樹木を除く。","note":"指標コード AG.LND.FRST.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.AGRI.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.AGRI.ZS?format=json","reference":"耕地・永年作物栽培地・永年牧草地の合計が陸地面積に占める割合。","note":"指標コード AG.LND.AGRI.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.ARBL.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.ARBL.ZS?format=json","reference":"一時作物の栽培地、一時牧草地、一時休閑地などの陸地面積に対する割合。","note":"指標コード AG.LND.ARBL.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"kg/ha","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.YLD.CREL.KG?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.YLD.CREL.KG?format=json","reference":"乾燥穀粒として収穫した穀物の収穫面積1 ha当たり生産量。","note":"指標コード AG.YLD.CREL.KG。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.IRIG.AG.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.IRIG.AG.ZS?format=json","reference":"農用地に占める灌漑農地面積の割合。","note":"指標コード AG.LND.IRIG.AG.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.13":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"ha","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.CREL.HA","extra":"https://api.worldbank.org/v2/indicator/AG.LND.CREL.HA?format=json","reference":"穀物の収穫面積。国によっては播種・栽培面積による報告。","note":"指標コード AG.LND.CREL.HA。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"UP.24":{"org":"米国気象局 NOAA/NWS","kind":"公式気象用語定義","unit":"m","period":"気温鉛直分布","source":"https://forecast.weather.gov/glossary.php?word=Freezing+Level","reference":"気温が初めて氷点下になる高度。0℃の等温線との交差から求める。","note":"複数交差点、高度基準、補間法、モデル値と観測値の区別は未監査。着氷危険の直接判定ではない。"},"AGR.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"kg/ha","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.CON.FERT.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.CON.FERT.ZS?format=json","reference":"公式指標名：Fertilizer consumption (kilograms per hectare of arable land)（AG.CON.FERT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RIV.16":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"十億m³","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWTL.K3?locations=JP","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWTL.K3?format=json","reference":"公式指標名：Annual freshwater withdrawals, total (billion cubic meters)（ER.H2O.FWTL.K3）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。日本全国の年間取水量であり、個別河川の流量ではない。"},"WAT.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWAG.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWAG.ZS?format=json","reference":"公式指標名：Annual freshwater withdrawals, agriculture (% of total freshwater withdrawal)（ER.H2O.FWAG.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWDM.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWDM.ZS?format=json","reference":"公式指標名：Annual freshwater withdrawals, domestic (% of total freshwater withdrawal)（ER.H2O.FWDM.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWIN.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWIN.ZS?format=json","reference":"公式指標名：Annual freshwater withdrawals, industry (% of total freshwater withdrawal)（ER.H2O.FWIN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"2015 USD/m³","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD","extra":"https://api.worldbank.org/v2/indicator/ER.GDP.FWTL.M3.KD?format=json","reference":"公式指標名：Water productivity, total (constant 2015 US$ GDP per cubic meter of total freshwater withdrawal)（ER.GDP.FWTL.M3.KD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"m³/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.INTR.PC","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.INTR.PC?format=json","reference":"公式指標名：Renewable internal freshwater resources per capita (cubic meters)（ER.H2O.INTR.PC）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.23":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.COAL.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.COAL.ZS?format=json","reference":"公式指標名：Electricity production from coal sources (% of total)（EG.ELC.COAL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.24":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.NGAS.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.NGAS.ZS?format=json","reference":"公式指標名：Electricity production from natural gas sources (% of total)（EG.ELC.NGAS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.25":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.NUCL.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.NUCL.ZS?format=json","reference":"公式指標名：Electricity production from nuclear sources (% of total)（EG.ELC.NUCL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.26":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.HYRO.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.HYRO.ZS?format=json","reference":"公式指標名：Electricity production from hydroelectric sources (% of total)（EG.ELC.HYRO.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.27":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.RNWX.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.RNWX.ZS?format=json","reference":"公式指標名：Electricity production from renewable sources, excluding hydroelectric (% of total)（EG.ELC.RNWX.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.28":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.LOSS.ZS?format=json","reference":"公式指標名：Electric power transmission and distribution losses (% of output)（EG.ELC.LOSS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。分母は原典の electricity output。"},"PWR.29":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"kWh/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC","extra":"https://api.worldbank.org/v2/indicator/EG.USE.ELEC.KH.PC?format=json","reference":"公式指標名：Electric power consumption (kWh per capita)（EG.USE.ELEC.KH.PC）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.30":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"MJ/2021 PPP USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.EGY.PRIM.PP.KD","extra":"https://api.worldbank.org/v2/indicator/EG.EGY.PRIM.PP.KD?format=json","reference":"公式指標名：Energy intensity level of primary energy (MJ/$2021 PPP GDP)（EG.EGY.PRIM.PP.KD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.31":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.USE.COMM.FO.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.USE.COMM.FO.ZS?format=json","reference":"公式指標名：Fossil fuel energy consumption (% of total)（EG.USE.COMM.FO.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.32":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.IMP.CONS.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.IMP.CONS.ZS?format=json","reference":"公式指標名：Energy imports, net (% of energy use)（EG.IMP.CONS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.27":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.MKTP.KD.ZG?format=json","reference":"公式指標名：GDP growth (annual %)（NY.GDP.MKTP.KD.ZG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.29":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.DEFL.KD.ZG","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.DEFL.KD.ZG?format=json","reference":"公式指標名：Inflation, GDP deflator (annual %)（NY.GDP.DEFL.KD.ZG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.30":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.GDI.FTOT.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.GDI.FTOT.ZS?format=json","reference":"公式指標名：Gross fixed capital formation (% of GDP)（NE.GDI.FTOT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.31":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDS.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDS.TOTL.ZS?format=json","reference":"公式指標名：Gross domestic savings (% of GDP)（NY.GDS.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.32":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.EXP.GNFS.ZS?format=json","reference":"公式指標名：Exports of goods and services (% of GDP)（NE.EXP.GNFS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.33":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.IMP.GNFS.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.IMP.GNFS.ZS?format=json","reference":"公式指標名：Imports of goods and services (% of GDP)（NE.IMP.GNFS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.34":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BN.CAB.XOKA.GD.ZS?format=json","reference":"公式指標名：Current account balance (% of GDP)（BN.CAB.XOKA.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.35":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BX.KLT.DINV.WD.GD.ZS?format=json","reference":"公式指標名：Foreign direct investment, net inflows (% of GDP)（BX.KLT.DINV.WD.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.IND.MANF.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.IND.MANF.ZS?format=json","reference":"公式指標名：Manufacturing, value added (% of GDP)（NV.IND.MANF.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.IND.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.IND.TOTL.ZS?format=json","reference":"公式指標名：Industry (including construction), value added (% of GDP)（NV.IND.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.SRV.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.SRV.TOTL.ZS?format=json","reference":"公式指標名：Services, value added (% of GDP)（NV.SRV.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.AGR.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.AGR.TOTL.ZS?format=json","reference":"公式指標名：Agriculture, forestry, and fishing, value added (% of GDP)（NV.AGR.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.TECH.MF.ZS?format=json","reference":"公式指標名：High-technology exports (% of manufactured exports)（TX.VAL.TECH.MF.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.AIR.PSGR","extra":"https://api.worldbank.org/v2/indicator/IS.AIR.PSGR?format=json","reference":"公式指標名：Air transport, passengers carried（IS.AIR.PSGR）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"百万t·km","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.AIR.GOOD.MT.K1","extra":"https://api.worldbank.org/v2/indicator/IS.AIR.GOOD.MT.K1?format=json","reference":"公式指標名：Air transport, freight (million ton-km)（IS.AIR.GOOD.MT.K1）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"TEU","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.SHP.GOOD.TU","extra":"https://api.worldbank.org/v2/indicator/IS.SHP.GOOD.TU?format=json","reference":"公式指標名：Container port traffic (TEU: 20 foot equivalent units)（IS.SHP.GOOD.TU）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.LND.PTLD.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.LND.PTLD.ZS?format=json","reference":"公式指標名：Terrestrial protected areas (% of total land area)（ER.LND.PTLD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.MRN.PTMR.ZS?format=json","reference":"公式指標名：Marine protected areas (% of territorial waters)（ER.MRN.PTMR.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。原典の territorial waters の定義を確認してから適用する。"},"ENV.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t CO₂e/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5","extra":"https://api.worldbank.org/v2/indicator/EN.GHG.CO2.PC.CE.AR5?format=json","reference":"公式指標名：Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)（EN.GHG.CO2.PC.CE.AR5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"Mt CO₂e","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.GHG.CH4.MT.CE.AR5","extra":"https://api.worldbank.org/v2/indicator/EN.GHG.CH4.MT.CE.AR5?format=json","reference":"公式指標名：Methane (CH4) emissions (total) excluding LULUCF (Mt CO2e)（EN.GHG.CH4.MT.CE.AR5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"Mt CO₂e","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.GHG.N2O.MT.CE.AR5","extra":"https://api.worldbank.org/v2/indicator/EN.GHG.N2O.MT.CE.AR5?format=json","reference":"公式指標名：Nitrous oxide (N2O) emissions (total) excluding LULUCF (Mt CO2e)（EN.GHG.N2O.MT.CE.AR5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.23":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.MED.PHYS.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.MED.PHYS.ZS?format=json","reference":"公式指標名：Physicians (per 1,000 people)（SH.MED.PHYS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.24":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"床/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.MED.BEDS.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.MED.BEDS.ZS?format=json","reference":"公式指標名：Hospital beds (per 1,000 people)（SH.MED.BEDS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.25":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.CHEX.GD.ZS?format=json","reference":"公式指標名：Current health expenditure (% of GDP)（SH.XPD.CHEX.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.26":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.NET.USER.ZS","extra":"https://api.worldbank.org/v2/indicator/IT.NET.USER.ZS?format=json","reference":"公式指標名：Individuals using the Internet (% of population)（IT.NET.USER.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.27":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.GROW","extra":"https://api.worldbank.org/v2/indicator/SP.POP.GROW?format=json","reference":"公式指標名：Population growth (annual %)（SP.POP.GROW）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.28":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.CBRT.IN","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.CBRT.IN?format=json","reference":"公式指標名：Birth rate, crude (per 1,000 people)（SP.DYN.CBRT.IN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.29":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.CDRT.IN","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.CDRT.IN?format=json","reference":"公式指標名：Death rate, crude (per 1,000 people)（SP.DYN.CDRT.IN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.30":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SM.POP.NETM","extra":"https://api.worldbank.org/v2/indicator/SM.POP.NETM?format=json","reference":"公式指標名：Net migration（SM.POP.NETM）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.31":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.DPND.OL","extra":"https://api.worldbank.org/v2/indicator/SP.POP.DPND.OL?format=json","reference":"公式指標名：Age dependency ratio, old (% of working-age population)（SP.POP.DPND.OL）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.32":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.DPND.YG","extra":"https://api.worldbank.org/v2/indicator/SP.POP.DPND.YG?format=json","reference":"公式指標名：Age dependency ratio, young (% of working-age population)（SP.POP.DPND.YG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.33":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.0014.TO.ZS","extra":"https://api.worldbank.org/v2/indicator/SP.POP.0014.TO.ZS?format=json","reference":"公式指標名：Population ages 0-14 (% of total population)（SP.POP.0014.TO.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.TLF.CACT.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.TLF.CACT.ZS?format=json","reference":"公式指標名：Labor force participation rate, total (% of total population ages 15+) (modeled ILO estimate)（SL.TLF.CACT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.TLF.CACT.FE.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.TLF.CACT.FE.ZS?format=json","reference":"公式指標名：Labor force participation rate, female (% of female population ages 15+) (modeled ILO estimate)（SL.TLF.CACT.FE.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.TLF.CACT.MA.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.TLF.CACT.MA.ZS?format=json","reference":"公式指標名：Labor force participation rate, male (% of male population ages 15+) (modeled ILO estimate)（SL.TLF.CACT.MA.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.UEM.1524.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.UEM.1524.ZS?format=json","reference":"公式指標名：Unemployment, youth total (% of total labor force ages 15-24) (modeled ILO estimate)（SL.UEM.1524.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.AGR.EMPL.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.AGR.EMPL.ZS?format=json","reference":"公式指標名：Employment in agriculture (% of total employment) (modeled ILO estimate)（SL.AGR.EMPL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.IND.EMPL.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.IND.EMPL.ZS?format=json","reference":"公式指標名：Employment in industry (% of total employment) (modeled ILO estimate)（SL.IND.EMPL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.SRV.EMPL.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.SRV.EMPL.ZS?format=json","reference":"公式指標名：Employment in services (% of total employment) (modeled ILO estimate)（SL.SRV.EMPL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.EMP.TOTL.SP.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.EMP.TOTL.SP.ZS?format=json","reference":"公式指標名：Employment to population ratio, 15+, total (%) (modeled ILO estimate)（SL.EMP.TOTL.SP.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EDU.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/SE.XPD.TOTL.GD.ZS?format=json","reference":"公式指標名：Government expenditure on education, total (% of GDP)（SE.XPD.TOTL.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"件","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.PAT.RESD","extra":"https://api.worldbank.org/v2/indicator/IP.PAT.RESD?format=json","reference":"公式指標名：Patent applications, residents（IP.PAT.RESD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"件","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.PAT.NRES","extra":"https://api.worldbank.org/v2/indicator/IP.PAT.NRES?format=json","reference":"公式指標名：Patent applications, nonresidents（IP.PAT.NRES）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"意匠数","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.IDS.RSCT","extra":"https://api.worldbank.org/v2/indicator/IP.IDS.RSCT?format=json","reference":"公式指標名：Industrial design applications, resident, by count（IP.IDS.RSCT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"意匠数","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.IDS.NRCT","extra":"https://api.worldbank.org/v2/indicator/IP.IDS.NRCT?format=json","reference":"公式指標名：Industrial design applications, nonresident, by count（IP.IDS.NRCT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"件","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.JRN.ARTC.SC","extra":"https://api.worldbank.org/v2/indicator/IP.JRN.ARTC.SC?format=json","reference":"公式指標名：Scientific and technical journal articles（IP.JRN.ARTC.SC）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"契約/百人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.CEL.SETS.P2","extra":"https://api.worldbank.org/v2/indicator/IT.CEL.SETS.P2?format=json","reference":"公式指標名：Mobile cellular subscriptions (per 100 people)（IT.CEL.SETS.P2）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"契約/百人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.MLT.MAIN.P2","extra":"https://api.worldbank.org/v2/indicator/IT.MLT.MAIN.P2?format=json","reference":"公式指標名：Fixed telephone subscriptions (per 100 people)（IT.MLT.MAIN.P2）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"契約/百人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.NET.BBND.P2","extra":"https://api.worldbank.org/v2/indicator/IT.NET.BBND.P2?format=json","reference":"公式指標名：Fixed broadband subscriptions (per 100 people)（IT.NET.BBND.P2）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"台/百万人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.NET.SECR.P6","extra":"https://api.worldbank.org/v2/indicator/IT.NET.SECR.P6?format=json","reference":"公式指標名：Secure Internet servers (per 1 million people)（IT.NET.SECR.P6）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.FOOD.XD","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.FOOD.XD?format=json","reference":"公式指標名：Food production index (2014-2016 = 100)（AG.PRD.FOOD.XD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.CROP.XD","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.CROP.XD?format=json","reference":"公式指標名：Crop production index (2014-2016 = 100)（AG.PRD.CROP.XD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.LVSK.XD","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.LVSK.XD?format=json","reference":"公式指標名：Livestock production index (2014-2016 = 100)（AG.PRD.LVSK.XD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.CREL.MT","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.CREL.MT?format=json","reference":"公式指標名：Cereal production (metric tons)（AG.PRD.CREL.MT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.11":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.FSH.CAPT.MT","extra":"https://api.worldbank.org/v2/indicator/ER.FSH.CAPT.MT?format=json","reference":"公式指標名：Capture fisheries production (metric tons)（ER.FSH.CAPT.MT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.12":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.FSH.AQUA.MT","extra":"https://api.worldbank.org/v2/indicator/ER.FSH.AQUA.MT?format=json","reference":"公式指標名：Aquaculture production (metric tons)（ER.FSH.AQUA.MT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.14":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.CROP.ZS","extra":"https://api.worldbank.org/v2/indicator/AG.LND.CROP.ZS?format=json","reference":"公式指標名：Permanent cropland (% of land area)（AG.LND.CROP.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.15":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.CON.FERT.PT.ZS","extra":"https://api.worldbank.org/v2/indicator/AG.CON.FERT.PT.ZS?format=json","reference":"公式指標名：Fertilizer consumption (% of fertilizer production)（AG.CON.FERT.PT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.36":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.IMM.IDPT","extra":"https://api.worldbank.org/v2/indicator/SH.IMM.IDPT?format=json","reference":"公式指標名：Immunization, DPT (% of children ages 12-23 months)（SH.IMM.IDPT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.37":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.IMM.MEAS","extra":"https://api.worldbank.org/v2/indicator/SH.IMM.MEAS?format=json","reference":"公式指標名：Immunization, measles (% of children ages 12-23 months)（SH.IMM.MEAS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.38":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.OOPC.CH.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.OOPC.CH.ZS?format=json","reference":"公式指標名：Out-of-pocket expenditure (% of current health expenditure)（SH.XPD.OOPC.CH.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.34":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.RNEW.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.RNEW.ZS?format=json","reference":"公式指標名：Renewable electricity output (% of total electricity output)（EG.ELC.RNEW.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.35":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"kg石油換算/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.USE.PCAP.KG.OE","extra":"https://api.worldbank.org/v2/indicator/EG.USE.PCAP.KG.OE?format=json","reference":"公式指標名：Energy use (kg of oil equivalent per capita)（EG.USE.PCAP.KG.OE）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.37":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.MKTP.CD","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.MKTP.CD?format=json","reference":"公式指標名：GDP (current US$)（NY.GDP.MKTP.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.38":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/GC.DOD.TOTL.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/GC.DOD.TOTL.GD.ZS?format=json","reference":"公式指標名：Central government debt, total (% of GDP)（GC.DOD.TOTL.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.39":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/FI.RES.TOTL.CD","extra":"https://api.worldbank.org/v2/indicator/FI.RES.TOTL.CD?format=json","reference":"公式指標名：Total reserves (includes gold, current US$)（FI.RES.TOTL.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.40":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.CON.PRVT.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.CON.PRVT.ZS?format=json","reference":"公式指標名：Households and NPISHs final consumption expenditure (% of GDP)（NE.CON.PRVT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.TOTL.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.TOTL.RT.ZS?format=json","reference":"公式指標名：Total natural resources rents (% of GDP)（NY.GDP.TOTL.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.PETR.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.PETR.RT.ZS?format=json","reference":"公式指標名：Oil rents (% of GDP)（NY.GDP.PETR.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.NGAS.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.NGAS.RT.ZS?format=json","reference":"公式指標名：Natural gas rents (% of GDP)（NY.GDP.NGAS.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.COAL.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.COAL.RT.ZS?format=json","reference":"公式指標名：Coal rents (% of GDP)（NY.GDP.COAL.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.MINR.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.MINR.RT.ZS?format=json","reference":"公式指標名：Mineral rents (% of GDP)（NY.GDP.MINR.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.FRST.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.FRST.RT.ZS?format=json","reference":"公式指標名：Forest rents (% of GDP)（NY.GDP.FRST.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.41":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GNP.MKTP.CD","extra":"https://api.worldbank.org/v2/indicator/NY.GNP.MKTP.CD?format=json","reference":"公式指標名：GNI (current US$)（NY.GNP.MKTP.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.42":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GNP.PCAP.CD","extra":"https://api.worldbank.org/v2/indicator/NY.GNP.PCAP.CD?format=json","reference":"公式指標名：GNI per capita, Atlas method (current US$)（NY.GNP.PCAP.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.43":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.PCAP.KD.ZG","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.PCAP.KD.ZG?format=json","reference":"公式指標名：GDP per capita growth (annual %)（NY.GDP.PCAP.KD.ZG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.44":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.CON.GOVT.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.CON.GOVT.ZS?format=json","reference":"公式指標名：General government final consumption expenditure (% of GDP)（NE.CON.GOVT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.45":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/FS.AST.PRVT.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/FS.AST.PRVT.GD.ZS?format=json","reference":"公式指標名：Domestic credit to private sector (% of GDP)（FS.AST.PRVT.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.46":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/CM.MKT.LCAP.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/CM.MKT.LCAP.GD.ZS?format=json","reference":"公式指標名：Market capitalization of listed domestic companies (% of GDP)（CM.MKT.LCAP.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.47":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/GC.TAX.TOTL.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/GC.TAX.TOTL.GD.ZS?format=json","reference":"公式指標名：Tax revenue (% of GDP)（GC.TAX.TOTL.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.48":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/GC.REV.XGRT.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/GC.REV.XGRT.GD.ZS?format=json","reference":"公式指標名：Revenue, excluding grants (% of GDP)（GC.REV.XGRT.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.49":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.RSB.GNFS.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.RSB.GNFS.ZS?format=json","reference":"公式指標名：External balance on goods and services (% of GDP)（NE.RSB.GNFS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.50":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BM.KLT.DINV.WD.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BM.KLT.DINV.WD.GD.ZS?format=json","reference":"公式指標名：Foreign direct investment, net outflows (% of GDP)（BM.KLT.DINV.WD.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.MRCH.CD.WT","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.MRCH.CD.WT?format=json","reference":"公式指標名：Merchandise exports (current US$)（TX.VAL.MRCH.CD.WT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/TM.VAL.MRCH.CD.WT","extra":"https://api.worldbank.org/v2/indicator/TM.VAL.MRCH.CD.WT?format=json","reference":"公式指標名：Merchandise imports (current US$)（TM.VAL.MRCH.CD.WT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BG.GSR.NFSV.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BG.GSR.NFSV.GD.ZS?format=json","reference":"公式指標名：Trade in services (% of GDP)（BG.GSR.NFSV.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/TT.PRI.MRCH.XD.WD","extra":"https://api.worldbank.org/v2/indicator/TT.PRI.MRCH.XD.WD?format=json","reference":"公式指標名：Net barter terms of trade index (2015 = 100)（TT.PRI.MRCH.XD.WD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。基準年2015年。"},"TRD.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.FOOD.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.FOOD.ZS.UN?format=json","reference":"公式指標名：Food exports (% of merchandise exports)（TX.VAL.FOOD.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TM.VAL.FOOD.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TM.VAL.FOOD.ZS.UN?format=json","reference":"公式指標名：Food imports (% of merchandise imports)（TM.VAL.FOOD.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.FUEL.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.FUEL.ZS.UN?format=json","reference":"公式指標名：Fuel exports (% of merchandise exports)（TX.VAL.FUEL.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TM.VAL.FUEL.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TM.VAL.FUEL.ZS.UN?format=json","reference":"公式指標名：Fuel imports (% of merchandise imports)（TM.VAL.FUEL.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.MANF.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.MANF.ZS.UN?format=json","reference":"公式指標名：Manufactures exports (% of merchandise exports)（TX.VAL.MANF.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/km²","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.POP.DNST","extra":"https://api.worldbank.org/v2/indicator/EN.POP.DNST?format=json","reference":"公式指標名：Population density (people per sq. km of land area)（EN.POP.DNST）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.URB.GROW","extra":"https://api.worldbank.org/v2/indicator/SP.URB.GROW?format=json","reference":"公式指標名：Urban population growth (annual %)（SP.URB.GROW）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.URB.LCTY.UR.ZS","extra":"https://api.worldbank.org/v2/indicator/EN.URB.LCTY.UR.ZS?format=json","reference":"公式指標名：Population in the largest city (% of urban population)（EN.URB.LCTY.UR.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"km","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.RRS.TOTL.KM","extra":"https://api.worldbank.org/v2/indicator/IS.RRS.TOTL.KM?format=json","reference":"公式指標名：Rail lines (total route-km)（IS.RRS.TOTL.KM）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"百万人km","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.RRS.PASG.KM","extra":"https://api.worldbank.org/v2/indicator/IS.RRS.PASG.KM?format=json","reference":"公式指標名：Railways, passengers carried (million passenger-km)（IS.RRS.PASG.KM）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.11":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"百万tkm","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.RRS.GOOD.MT.K6","extra":"https://api.worldbank.org/v2/indicator/IS.RRS.GOOD.MT.K6?format=json","reference":"公式指標名：Railways, goods transported (million ton-km)（IS.RRS.GOOD.MT.K6）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.12":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"便","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.AIR.DPRT","extra":"https://api.worldbank.org/v2/indicator/IS.AIR.DPRT?format=json","reference":"公式指標名：Air transport, registered carrier departures worldwide（IS.AIR.DPRT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.39":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/10万人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.TBS.INCD","extra":"https://api.worldbank.org/v2/indicator/SH.TBS.INCD?format=json","reference":"公式指標名：Incidence of tuberculosis (per 100,000 people)（SH.TBS.INCD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.41":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.MED.NUMW.P3","extra":"https://api.worldbank.org/v2/indicator/SH.MED.NUMW.P3?format=json","reference":"公式指標名：Nurses and midwives (per 1,000 people)（SH.MED.NUMW.P3）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.42":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.CHEX.PC.CD","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.CHEX.PC.CD?format=json","reference":"公式指標名：Current health expenditure per capita (current US$)（SH.XPD.CHEX.PC.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.43":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.GHED.CH.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.GHED.CH.ZS?format=json","reference":"公式指標名：Domestic general government health expenditure (% of current health expenditure)（SH.XPD.GHED.CH.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.44":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"L/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.ALC.PCAP.LI","extra":"https://api.worldbank.org/v2/indicator/SH.ALC.PCAP.LI?format=json","reference":"公式指標名：Total alcohol consumption per capita (liters of pure alcohol, projected estimates, 15+ years of age)（SH.ALC.PCAP.LI）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.45":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.PRV.SMOK","extra":"https://api.worldbank.org/v2/indicator/SH.PRV.SMOK?format=json","reference":"公式指標名：Prevalence of current tobacco use (% of adults)（SH.PRV.SMOK）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.46":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/10万人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.STA.SUIC.P5","extra":"https://api.worldbank.org/v2/indicator/SH.STA.SUIC.P5?format=json","reference":"公式指標名：Suicide mortality rate (per 100,000 population)（SH.STA.SUIC.P5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"種","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.BIR.THRD.NO","extra":"https://api.worldbank.org/v2/indicator/EN.BIR.THRD.NO?format=json","reference":"公式指標名：Bird species, threatened（EN.BIR.THRD.NO）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"種","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.MAM.THRD.NO","extra":"https://api.worldbank.org/v2/indicator/EN.MAM.THRD.NO?format=json","reference":"公式指標名：Mammal species, threatened（EN.MAM.THRD.NO）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"種","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.FSH.THRD.NO","extra":"https://api.worldbank.org/v2/indicator/EN.FSH.THRD.NO?format=json","reference":"公式指標名：Fish species, threatened（EN.FSH.THRD.NO）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.11":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"十億m³","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.INTR.K3","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.INTR.K3?format=json","reference":"公式指標名：Renewable internal freshwater resources, total (billion cubic meters)（ER.H2O.INTR.K3）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.EL5M.ZS","extra":"https://api.worldbank.org/v2/indicator/AG.LND.EL5M.ZS?format=json","reference":"公式指標名：Land area where elevation is below 5 meters (% of total land area)（AG.LND.EL5M.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.DRES.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.DRES.GN.ZS?format=json","reference":"公式指標名：Adjusted savings: natural resources depletion (% of GNI)（NY.ADJ.DRES.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.DNGY.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.DNGY.GN.ZS?format=json","reference":"公式指標名：Adjusted savings: energy depletion (% of GNI)（NY.ADJ.DNGY.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.DFOR.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.DFOR.GN.ZS?format=json","reference":"公式指標名：Adjusted savings: net forest depletion (% of GNI)（NY.ADJ.DFOR.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.SVNG.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.SVNG.GN.ZS?format=json","reference":"公式指標名：Adjusted net savings, including particulate emission damage (% of GNI)（NY.ADJ.SVNG.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EDU.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SE.PRM.TCHR","extra":"https://api.worldbank.org/v2/indicator/SE.PRM.TCHR?format=json","reference":"公式指標名：Primary education, teachers（SE.PRM.TCHR）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EDU.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/教員","period":"日本・年次","source":"https://data.worldbank.org/indicator/SE.PRM.ENRL.TC.ZS","extra":"https://api.worldbank.org/v2/indicator/SE.PRM.ENRL.TC.ZS?format=json","reference":"公式指標名：Pupil-teacher ratio, primary（SE.PRM.ENRL.TC.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"2021国際ドル/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.GDP.PCAP.EM.KD","extra":"https://api.worldbank.org/v2/indicator/SL.GDP.PCAP.EM.KD?format=json","reference":"公式指標名：GDP per person employed (constant 2021 PPP $)（SL.GDP.PCAP.EM.KD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.EMP.VULN.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.EMP.VULN.ZS?format=json","reference":"公式指標名：Vulnerable employment, total (% of total employment) (modeled ILO estimate)（SL.EMP.VULN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EQ.01":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"世界M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。世界M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.02":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"日本周辺M3以上地震数（定義域固定）","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺M3以上地震数（定義域固定）は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.05":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"世界最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。世界最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.08":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"km","period":"最大規模地震の深さ","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。最大規模地震の深さは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.09":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"地名","period":"最大規模地震の震央","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。最大規模地震の震央は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.16":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"全球 M5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.17":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"全球 M6以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M6以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.18":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"全球 M7以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M7以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.19":{"org":"米国地質調査所（USGS）","kind":"震源深さ分類・カタログ参照","unit":"件","period":"全球 M4.5以上 浅発地震数（70km未満）","source":"https://www.usgs.gov/programs/earthquake-hazards/determining-depth-earthquake","reference":"震源深さ70 km未満の区分。","note":"USGSの浅発・中深発・深発の区分を参照。境界70・300 kmの重複を避ける半開区間はNEXUSの集計規約。保存事象・日界・完全性は未監査。","extra":"https://earthquake.usgs.gov/fdsnws/event/1/"},"EQ.20":{"org":"米国地質調査所（USGS）","kind":"震源深さ分類・カタログ参照","unit":"件","period":"全球 M4.5以上 中深発地震数（70–300km未満）","source":"https://www.usgs.gov/programs/earthquake-hazards/determining-depth-earthquake","reference":"震源深さ70 km以上300 km未満の区分。","note":"USGSの浅発・中深発・深発の区分を参照。境界70・300 kmの重複を避ける半開区間はNEXUSの集計規約。保存事象・日界・完全性は未監査。","extra":"https://earthquake.usgs.gov/fdsnws/event/1/"},"EQ.21":{"org":"米国地質調査所（USGS）","kind":"震源深さ分類・カタログ参照","unit":"件","period":"全球 M4.5以上 深発地震数（300km以上）","source":"https://www.usgs.gov/programs/earthquake-hazards/determining-depth-earthquake","reference":"震源深さ300 km以上の区分。","note":"USGSの浅発・中深発・深発の区分を参照。境界70・300 kmの重複を避ける半開区間はNEXUSの集計規約。保存事象・日界・完全性は未監査。","extra":"https://earthquake.usgs.gov/fdsnws/event/1/"},"EQ.22":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"km","period":"全球 M4.5以上 地震深さ中央値","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M4.5以上 地震深さ中央値は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.23":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"日本周辺固定矩形 M4以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺固定矩形 M4以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.24":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"日本周辺固定矩形 M5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺固定矩形 M5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.25":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"日本周辺固定矩形 最大マグニチュード（M3以上）","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺固定矩形 最大マグニチュード（M3以上）は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.26":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"アラスカ周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アラスカ周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.27":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"アラスカ周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アラスカ周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.28":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"カリフォルニア周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。カリフォルニア周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.29":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"カリフォルニア周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。カリフォルニア周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.30":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"中米周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。中米周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.31":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"中米周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。中米周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.32":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"アンデス西岸周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アンデス西岸周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.33":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"アンデス西岸周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アンデス西岸周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.34":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"アイスランド周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アイスランド周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.35":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"アイスランド周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アイスランド周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.36":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"地中海周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。地中海周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.37":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"地中海周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。地中海周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.38":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"ヒマラヤ周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ヒマラヤ周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.39":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"ヒマラヤ周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ヒマラヤ周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.40":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"台湾周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。台湾周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.41":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"台湾周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。台湾周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.42":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"インドネシア周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。インドネシア周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.43":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"インドネシア周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。インドネシア周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.44":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"フィリピン周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。フィリピン周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.45":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"フィリピン周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。フィリピン周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.46":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"ニュージーランド周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ニュージーランド周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.47":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"ニュージーランド周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ニュージーランド周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.48":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"トンガ・フィジー東方周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。トンガ・フィジー東方周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.49":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"トンガ・フィジー東方周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。トンガ・フィジー東方周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"SEA.01":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"JST","period":"満潮時刻（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"満潮となる時刻。潮位表には満潮・干潮の時刻と高さを掲載。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.02":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"満潮潮位（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"満潮時の海面の高さ。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.03":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"JST","period":"干潮時刻（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"干潮となる時刻。潮位表の時刻を参照。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.04":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"干潮潮位（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"干潮時の海面の高さ。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.05":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"日内潮位差","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"日内の潮位の最大値と最小値との差として扱う。大潮・小潮では干満差が変化する。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.06":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"","period":"潮回り","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"新月・満月前後は大潮、上弦・下弦前後は小潮となる。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.07":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"推算潮位（時別）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"天文潮位は天体の周期的な影響に基づく予測潮位。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.08":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"実測潮位（時別）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html","reference":"検潮所の観測資料に掲載される毎時潮位。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.09":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"潮位偏差","source":"https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html","reference":"実測潮位から同一基準面の天文潮位を差し引いた偏差。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SW.06":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"km/s","period":"太陽風速度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風速度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.07":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"個/cm³","period":"太陽風密度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風密度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.08":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"K","period":"太陽風温度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風温度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.09":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場強度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場強度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.10":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"磁場Bz","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。磁場Bzに対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.21":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"km/s","period":"太陽風速度 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風速度 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.22":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"km/s","period":"太陽風速度 早朝最大","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風速度 早朝最大に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.23":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"個/cm³","period":"太陽風陽子密度 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風陽子密度 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.24":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"個/cm³","period":"太陽風陽子密度 早朝最大","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風陽子密度 早朝最大に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.25":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"K","period":"太陽風陽子温度 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風陽子温度 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.27":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bt 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bt 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.28":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bt 早朝最大","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bt 早朝最大に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.29":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bz GSM 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bz GSM 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.30":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bz GSM 早朝最小","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bz GSM 早朝最小に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.31":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場By GSM 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場By GSM 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.32":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"%","period":"南向き磁場Bz 早朝時間割合","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。南向き磁場Bz 早朝時間割合に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.05":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"M級以上フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"M級以上は軟X線ピーク10⁻⁵ W/m²以上の事象。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"SW.35":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"C級X線フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"C級は軟X線ピーク10⁻⁶以上10⁻⁵ W/m²未満。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"SW.36":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"M級X線フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"M級は軟X線ピーク10⁻⁵以上10⁻⁴ W/m²未満。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"SW.37":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"X級X線フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"X級は軟X線ピーク10⁻⁴ W/m²以上。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"CLM.02":{"org":"NOAA/NWS 気候予測センター","kind":"公式日別気候指数","unit":"指数","period":"南極振動 AAO 日指数","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/aao_index.html","reference":"AAOの日指数は1979～2000年を基準として標準化される。","note":"指数の正負は循環パターンの位相であり、単純な安全・危険の分類ではない。基準期間・観測解析と予報の区別・保存値の一致は未監査。"},"CLM.03":{"org":"NOAA/NWS 気候予測センター","kind":"公式日別気候指数","unit":"指数","period":"北大西洋振動 NAO 日指数","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_index.html","reference":"NAOの日指数は1950～2000年を基準として標準化される。","note":"指数の正負は循環パターンの位相であり、単純な安全・危険の分類ではない。基準期間・観測解析と予報の区別・保存値の一致は未監査。"},"CLM.04":{"org":"NOAA/NWS 気候予測センター","kind":"公式日別気候指数","unit":"指数","period":"太平洋・北米パターン PNA 日指数","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/new.pna_body.html","reference":"PNAの日指数は1950～2000年を基準として標準化される。","note":"指数の正負は循環パターンの位相であり、単純な安全・危険の分類ではない。基準期間・観測解析と予報の区別・保存値の一致は未監査。"},"PWR.01":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"関西電力需要","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"関西エリア需要の公表値。30分値はkWの30分平均を基にする。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.02":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"関西最大需要","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"同一日・同一系列の需要の最大値として参照する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.03":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MWh","period":"関西日電力量","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"需要電力の時間積分。30分平均MW値の場合は各値に0.5hを掛けて合計する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.04":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"需要予測","source":"https://www.kansai-td.co.jp/denkiyoho/explanation/notice.html","reference":"でんき予報で公表する使用電力の見通し。実績値ではない。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.05":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"供給力","source":"https://www.kansai-td.co.jp/denkiyoho/explanation/notice.html","reference":"需要予測に対応する時間帯の供給力。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.08":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"太陽光発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"太陽光発電実績。推計を含み自家消費分を含まない。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.09":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"風力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"風力発電実績。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.10":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"水力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"水力発電実績。揚水発電は含まない。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.11":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"火力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"LNG・石炭・石油・その他の火力発電区分。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.12":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"原子力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"原子力発電実績。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.13":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"バイオマス発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"バイオマス発電実績。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.14":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"揚水発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"揚水発電の発電側の値。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.15":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"揚水動力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"揚水に用いる動力。発電と区別する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.16":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"蓄電池充放電","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"蓄電池の放電を正、充電を負として合算する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.17":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"連系線潮流","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"連系線は受電を正とする公表区分。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.18":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"%","period":"再エネ比率","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"公表される電源別発電実績を利用する派生比率。分母・再エネの範囲はNEXUS側の集計規約を確認する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.19":{"org":"日本卸電力取引所（JEPX）","kind":"公式スポット市場結果","unit":"未設定","period":"JEPX関西エリア価格","source":"https://www.jepx.jp/electricpower/market-data/spot/","reference":"関西エリアプライス。","note":"受渡日・時間帯・価格単位・日平均の計算方法・保存系列の一致は未監査。小売電気料金とは異なる。"},"PWR.20":{"org":"日本卸電力取引所（JEPX）","kind":"公式スポット市場結果","unit":"未設定","period":"JEPXシステム価格","source":"https://www.jepx.jp/electricpower/market-data/spot/","reference":"システムプライス。","note":"受渡日・時間帯・価格単位・日平均の計算方法・保存系列の一致は未監査。小売電気料金とは異なる。"},"UP.38":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"%","period":"925hPa相対湿度 日平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa相対湿度 日平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.39":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"%","period":"300hPa相対湿度 日平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa相対湿度 日平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.40":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"925hPaジオポテンシャル高度 日平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPaジオポテンシャル高度 日平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.41":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"°","period":"700hPa風向 円平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa風向 円平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.42":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"°","period":"500hPa風向 円平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa風向 円平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.46":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"925hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.47":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"850hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.48":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"700hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.49":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"500hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.50":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"300hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.51":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"925hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.52":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"850hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.53":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"700hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.54":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"500hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.55":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"300hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.56":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"850hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.57":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"700hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.58":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"500hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.59":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"300hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.23":{"org":"ECMWF","kind":"ジオポテンシャル高度の定義・派生量参照","unit":"m","period":"1000–500hPa層厚","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719","reference":"1000–500hPaの層厚は500hPa面と1000hPa面のジオポテンシャル高度差。","note":"同一時刻・地点・モデルの高度差を用いる。地表下気圧面、欠測、単位換算、保存値は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"SEA.11":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"平均波周期","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.12":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"波向","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.13":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"うねり波高","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.14":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"うねり周期","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.22":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"風浪波高 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.23":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"風浪波高 日最大","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.24":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"風浪平均周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.25":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"全波平均周期 日最大","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.26":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"風浪ピーク周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.27":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"うねりピーク周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.28":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"うねり波高 日最大","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.42":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"大阪湾モデル 風浪波向 円平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.43":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"大阪湾モデル うねり波向 円平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.50":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"紀伊水道沖モデル 全波平均周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.51":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"紀伊水道沖モデル 波向 円平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.52":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"紀伊水道沖モデル うねり波高 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.53":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"紀伊水道沖モデル うねり周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.15":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"海面水温","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.16":{"org":"気象庁（関連公式定義）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"海水温平年差","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"気象庁の海面水温平年差は1991〜2020年の平均を基準とする資料がある。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。"},"SEA.37":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"大阪湾モデル 海面水温 日最低","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.38":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"大阪湾モデル 海面水温 日最高","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.54":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"紀伊水道沖モデル 海面水温 日平均","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.17":{"org":"気象庁（関連公式定義）","kind":"関連公式定義・集計条件参照","unit":"無次元","period":"塩分","source":"https://www.data.jma.go.jp/kaiyou/db/vessel_obs/description/obs_expr.html","reference":"海水の塩分は蒸発・降水・海水の移動等で変化する。","note":"実用塩分・絶対塩分の定義、観測深度、単位、保存系列の一致は未監査。"},"SEA.18":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"海流速度","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.19":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"海流方向","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.39":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"大阪湾モデル 海流速度 日最大","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.40":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"大阪湾モデル 海流東向き成分 日平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.41":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"大阪湾モデル 海流北向き成分 日平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.55":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"紀伊水道沖モデル 海流速度 日平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.56":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"紀伊水道沖モデル 海流方向 速度加重円平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"WX.34":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"体感温度","source":"https://open-meteo.com/en/docs","reference":"体感温度は気温・風・湿度・日射の影響を含む推定量。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.53":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"体感温度 日最低","source":"https://open-meteo.com/en/docs","reference":"体感温度は気温・風・湿度・日射の影響を含む推定量。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.54":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"体感温度 日最高","source":"https://open-meteo.com/en/docs","reference":"体感温度は気温・風・湿度・日射の影響を含む推定量。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.35":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"WMO","period":"天気コード","source":"https://open-meteo.com/en/docs","reference":"天気コードはWMOコードに基づくモデル由来の天気分類。","note":"観測された天気現象と同一とは限らない。 保存値との一致・適用条件は未監査。"},"WX.36":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"kPa","period":"水蒸気圧不足量 VPD 日平均","source":"https://open-meteo.com/en/docs","reference":"VPDは飽和水蒸気圧と実際の水蒸気圧の差。単位kPa。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.37":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"kPa","period":"水蒸気圧不足量 VPD 日最大","source":"https://open-meteo.com/en/docs","reference":"VPDは飽和水蒸気圧と実際の水蒸気圧の差。単位kPa。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.41":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"湿球温度 日平均","source":"https://open-meteo.com/en/docs","reference":"湿球温度は蒸発冷却を考慮した温度。WBGTとは異なる。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.42":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"湿球温度 日最大","source":"https://open-meteo.com/en/docs","reference":"湿球温度は蒸発冷却を考慮した温度。WBGTとは異なる。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.01":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 0cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ0 cmは陸面の表面温度を表すモデル変数。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.10":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地表面最低温度","source":"https://open-meteo.com/en/docs","reference":"深さ0 cmは陸面の表面温度を表すモデル変数。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.11":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地表面最高温度","source":"https://open-meteo.com/en/docs","reference":"深さ0 cmは陸面の表面温度を表すモデル変数。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.02":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 6cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ6 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.15":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 6cm 日較差","source":"https://open-meteo.com/en/docs","reference":"深さ6 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.03":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 18cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ18 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.16":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 18cm 日較差","source":"https://open-meteo.com/en/docs","reference":"深さ18 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.04":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 54cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ54 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.17":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温54cm 日較差","source":"https://open-meteo.com/en/docs","reference":"深さ54 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"FIN.01":{"org":"日本経済新聞社","kind":"公式・配信元定義の参考","unit":"未設定","period":"日経平均","source":"https://indexes.nikkei.co.jp/nkave/index/profile","reference":"日経平均は選定225銘柄の株価平均型指数。前営業日比はNEXUSの派生量。","note":"指数値と円建て株価を区別し、配信時刻・差分の単位・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.22":{"org":"日本経済新聞社","kind":"公式・配信元定義の参考","unit":"未設定","period":"日経平均前営業日比","source":"https://indexes.nikkei.co.jp/nkave/index/profile","reference":"日経平均は選定225銘柄の株価平均型指数。前営業日比はNEXUSの派生量。","note":"指数値と円建て株価を区別し、配信時刻・差分の単位・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.02":{"org":"JPX","kind":"公式・配信元定義の参考","unit":"未設定","period":"TOPIX","source":"https://www.jpx.co.jp/markets/indices/topix/index.html","reference":"TOPIXは日本株式市場を広く対象とする市場ベンチマーク。","note":"配信時刻・指数系列・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.03":{"org":"JPX","kind":"公式・配信元定義の参考","unit":"未設定","period":"東証グロース250指数","source":"https://www.jpx.co.jp/markets/indices/realvalues/index.html","reference":"東証グロース市場250指数の公式公表系列。","note":"指数の採用銘柄・配信時刻・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.08":{"org":"ECB","kind":"公式・配信元定義の参考","unit":"円/EUR","period":"ユーロ円","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"ユーロを基準通貨とする公式参考為替レート。","note":"取引レートではない。時刻・通貨の向き・系列を確認する。 保存値との一致・適用条件は未監査。"},"FIN.09":{"org":"ECB","kind":"公式・配信元定義の参考","unit":"USD/EUR","period":"ユーロドル","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"ユーロを基準通貨とする公式参考為替レート。","note":"取引レートではない。時刻・通貨の向き・系列を確認する。 保存値との一致・適用条件は未監査。"},"FIN.12":{"org":"米国財務省","kind":"公式・配信元定義の参考","unit":"%","period":"米国10年国債利回り","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"米国債10年のパーイールド曲線に基づく参考利回り。","note":"特定債券の取引利回りと区別する。 保存値との一致・適用条件は未監査。"},"FIN.13":{"org":"Cboe","kind":"公式・配信元定義の参考","unit":"未設定","period":"VIX","source":"https://www.cboe.com/tradable-products/vix","reference":"VIXは株式市場の予想変動性を示す指数。","note":"指数本体と先物・取引商品を区別する。 保存値との一致・適用条件は未監査。"},"FIN.14":{"org":"EIA","kind":"公式・配信元定義の参考","unit":"USD/bbl","period":"WTI原油","source":"https://www.eia.gov/dnav/pet/tbldefs/pet_pri_spt_tbldef2.asp","reference":"WTIは米国クッシングの原油価格指標。","note":"現物価格と先物限月・終値を区別する。 保存値との一致・適用条件は未監査。"},"FIN.15":{"org":"EIA","kind":"公式・配信元定義の参考","unit":"USD/bbl","period":"ブレント原油","source":"https://www.eia.gov/dnav/pet/tbldefs/pet_pri_spt_tbldef2.asp","reference":"ブレントは北海原油の価格指標。","note":"現物価格と先物限月・終値を区別する。 保存値との一致・適用条件は未監査。"},"FIN.16":{"org":"EIA","kind":"公式・配信元定義の参考","unit":"USD/MMBtu","period":"天然ガス","source":"https://www.eia.gov/dnav/ng/TblDefs/ng_pri_fut_tbldef2.asp","reference":"Henry Hubは米国ルイジアナの天然ガス受渡地点。","note":"現物・先物、受渡地点、USD/MMBtuを確認する。 保存値との一致・適用条件は未監査。"},"WND.01":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上80m風速 日平均","source":"https://open-meteo.com/en/docs","reference":"地上80mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.07":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上80m風速 日最大","source":"https://open-meteo.com/en/docs","reference":"地上80mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.02":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上120m風速 日平均","source":"https://open-meteo.com/en/docs","reference":"地上120mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.08":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上120m風速 日最大","source":"https://open-meteo.com/en/docs","reference":"地上120mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.03":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上180m風速 日平均","source":"https://open-meteo.com/en/docs","reference":"地上180mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.09":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上180m風速 日最大","source":"https://open-meteo.com/en/docs","reference":"地上180mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.04":{"org":"米国エネルギー省（関連物理式）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"地上80m 理論風力密度（標準密度）","source":"https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook","reference":"理論風力密度は0.5ρv³（W/m²）。","note":"固定空気密度の仮定を確認。実発電量とは異なり、平均風速の3乗と風速3乗の平均も異なる。 保存値との一致・適用条件は未監査。"},"WND.05":{"org":"米国エネルギー省（関連物理式）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"地上120m 理論風力密度（標準密度）","source":"https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook","reference":"理論風力密度は0.5ρv³（W/m²）。","note":"固定空気密度の仮定を確認。実発電量とは異なり、平均風速の3乗と風速3乗の平均も異なる。 保存値との一致・適用条件は未監査。"},"WND.06":{"org":"米国エネルギー省（関連物理式）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"地上180m 理論風力密度（標準密度）","source":"https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook","reference":"理論風力密度は0.5ρv³（W/m²）。","note":"固定空気密度の仮定を確認。実発電量とは異なり、平均風速の3乗と風速3乗の平均も異なる。 保存値との一致・適用条件は未監査。"},"SOL.01":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"kWh/m²","period":"直達法線日射 日積算","source":"https://open-meteo.com/en/docs","reference":"直達法線日射は太陽光線に垂直な面の直達放射。","note":"時間平均W/m²から積算kWh/m²への換算を確認する。 保存値との一致・適用条件は未監査。"},"SOL.02":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"kWh/m²","period":"南向き30°傾斜面日射 日積算","source":"https://open-meteo.com/en/docs","reference":"傾斜面全天日射は指定傾斜角・方位の面に入射する総放射。","note":"南向き30度設定を確認。時間平均最大W/m²と積算kWh/m²を区別する。 保存値との一致・適用条件は未監査。"},"SOL.06":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"南向き30°傾斜面日射 1時間平均最大","source":"https://open-meteo.com/en/docs","reference":"傾斜面全天日射は指定傾斜角・方位の面に入射する総放射。","note":"南向き30度設定を確認。時間平均最大W/m²と積算kWh/m²を区別する。 保存値との一致・適用条件は未監査。"},"SOL.03":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"kWh/m²","period":"大気上端水平面日射 日積算","source":"https://open-meteo.com/en/docs","reference":"大気上端の日射は太陽位置から計算される放射で、雲やエアロゾルの影響を含まない。","note":"水平面の日積算の換算を確認する。 保存値との一致・適用条件は未監査。"},"SOL.04":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"%","period":"散乱日射割合","source":"https://open-meteo.com/en/docs","reference":"散乱日射と全天日射は別の放射成分。散乱割合は両者の比に基づく派生指標。","note":"日積算比と時別比平均を区別し、分母ゼロを欠測扱いとする。 保存値との一致・適用条件は未監査。"},"SOL.05":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"全天日射 1時間平均最大","source":"https://open-meteo.com/en/docs","reference":"水平面全天日射の直前1時間平均値。","note":"時間平均最大であり瞬時最大ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"RIV.17":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"淀川下流流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.19":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"木津川流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.21":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"桂川流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.23":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"宇治川流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.18":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"淀川下流流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"RIV.20":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"木津川流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"RIV.22":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"桂川流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"RIV.24":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"宇治川流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"AIR.05":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"未設定","period":"NO","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"一酸化窒素NOの濃度は二酸化窒素NO₂と区別される。","note":"モデル濃度と測定局実測、単位を確認する。 保存値との一致・適用条件は未監査。"},"AIR.13":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"1","period":"エアロゾル光学的厚さ","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"エアロゾル光学的厚さは550nmの大気全層に対する無次元量。","note":"地表質量濃度や視程とは異なる。日最大の集計を確認する。 保存値との一致・適用条件は未監査。"},"AIR.22":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"1","period":"エアロゾル光学的厚さ 日最大","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"エアロゾル光学的厚さは550nmの大気全層に対する無次元量。","note":"地表質量濃度や視程とは異なる。日最大の集計を確認する。 保存値との一致・適用条件は未監査。"},"AIR.27":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"μg/m³","period":"ダストモデル濃度 日最大","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"ダストのモデル質量濃度。","note":"黄砂の観測濃度と同一とは限らない。 保存値との一致・適用条件は未監査。"},"AIR.23":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"%","period":"PM2.5／PM10 日平均濃度比","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"PM2.5とPM10の質量濃度から計算する粒径別濃度比。","note":"同一時間・場所・単位の系列を使用し、分母ゼロを除く。日平均の比と比の平均を区別する。 保存値との一致・適用条件は未監査。"},"AIR.28":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"UV指数6以上の時刻数","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"UV指数は紫外線の強度を表す指標。6以上の時刻数はNEXUS独自集計。","note":"時刻数を連続曝露時間と断定しない。晴天仮定と全天を区別する。 保存値との一致・適用条件は未監査。"},"EQ.03":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"件","period":"国内有感地震数","source":"https://www.data.jma.go.jp/eqev/data/","reference":"震度1以上を観測した地震の公表情報。","note":"近畿の対象地域・震源域と観測地点の区別、イベント重複排除、日界を確認する。 保存値との一致・適用条件は未監査。"},"EQ.04":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"件","period":"近畿有感地震数","source":"https://www.data.jma.go.jp/eqev/data/","reference":"震度1以上を観測した地震の公表情報。","note":"近畿の対象地域・震源域と観測地点の区別、イベント重複排除、日界を確認する。 保存値との一致・適用条件は未監査。"},"EQ.06":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"M","period":"国内最大M","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq27.html?vm=r","reference":"マグニチュードは地震規模の指標で、震度とは異なる。","note":"国内の地理範囲、対象カタログ、マグニチュード種別、最大値の集計を確認する。 保存値との一致・適用条件は未監査。"},"EQ.11":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"","period":"津波情報","source":"https://www.jma.go.jp/jma/menu/bunyaeq.html","reference":"津波警報・注意報・観測情報等の公式発表。","note":"発表種別・更新・解除を区別する。 保存値との一致・適用条件は未監査。"},"EQ.12":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"","period":"噴火情報","source":"https://www.jma.go.jp/jma/menu/report.html","reference":"噴火に関する火山観測報などの公式情報。","note":"発表と実際の噴火件数を混同しない。 保存値との一致・適用条件は未監査。"},"EQ.13":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"件","period":"代表火山火山性地震数","source":"https://www.jma.go.jp/jma/kishou/know/kazan/kazanyougo/shindou.html","reference":"火山活動に関係する地震の観測回数。","note":"火山・観測点・地震型・振幅・検出基準を確認する。回数のみで噴火警戒レベルを判定しない。 保存値との一致・適用条件は未監査。"},"EQ.15":{"org":"IERS","kind":"公式・配信元定義の参考","unit":"ms","period":"地球自転LOD","source":"https://www.iers.org/iers/en/service/glossary/functions/glossary/L","reference":"LODは地球の自転に関する一日の長さ。","note":"ミリ秒表示は86400秒からの偏差かどうかを確認する。 保存値との一致・適用条件は未監査。"},"WX.49":{"org":"ECMWF","kind":"公式・配信元定義の参考","unit":"mm","period":"非対流性雨量（モデル区分）","source":"https://codes.ecmwf.int/grib/param-db/142","reference":"大規模降水はモデルの雲過程による降水成分。","note":"モデル変数の降水相・積算期間を確認。観測から区分した値ではない。 保存値との一致・適用条件は未監査。"},"WX.50":{"org":"ECMWF","kind":"公式・配信元定義の参考","unit":"mm","period":"対流性雨量（モデル区分）","source":"https://codes.ecmwf.int/grib/param-db/143","reference":"対流性降水はモデルの対流過程で生成される降水成分。","note":"モデル変数の降水相・積算期間を確認する。 保存値との一致・適用条件は未監査。"},"WX.51":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"mm","period":"日内最大3時間降水量","source":"https://open-meteo.com/en/docs","reference":"時間別降水量から求める3時間または6時間の積算最大値。","note":"移動窓と固定時間帯、日界をまたぐ窓、欠測処理を区別する。 保存値との一致・適用条件は未監査。"},"WX.52":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"mm","period":"日内最大6時間降水量","source":"https://open-meteo.com/en/docs","reference":"時間別降水量から求める3時間または6時間の積算最大値。","note":"移動窓と固定時間帯、日界をまたぐ窓、欠測処理を区別する。 保存値との一致・適用条件は未監査。"},"WX.40":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"降水時間数（0.1mm以上）","source":"https://open-meteo.com/en/docs","reference":"降水時間数は降水を伴う時間の数。","note":"0.1mm以上という閾値はNEXUSの集計条件として扱い、APIの標準定義と同一とは断定しない。 保存値との一致・適用条件は未監査。"},"WX.43":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"氷点下気温 時間数","source":"https://open-meteo.com/en/docs","reference":"時別気温・相対湿度・風速から指定閾値を満たす時刻数を求める派生指標。","note":"閾値はNEXUS独自条件。時刻数と実際の継続時間を区別する。 保存値との一致・適用条件は未監査。"},"WX.47":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"高湿度 時間数（90%以上）","source":"https://open-meteo.com/en/docs","reference":"時別気温・相対湿度・風速から指定閾値を満たす時刻数を求める派生指標。","note":"閾値はNEXUS独自条件。時刻数と実際の継続時間を区別する。 保存値との一致・適用条件は未監査。"},"WX.61":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"弱風時刻数（0.5m/s未満）","source":"https://open-meteo.com/en/docs","reference":"時別気温・相対湿度・風速から指定閾値を満たす時刻数を求める派生指標。","note":"閾値はNEXUS独自条件。時刻数と実際の継続時間を区別する。 保存値との一致・適用条件は未監査。"},"WX.58":{"org":"気象庁（関連定義）","kind":"公式・配信元定義の参考","unit":"hPa","period":"海面更正気圧 日最低","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq5.html","reference":"海面気圧は海面高度に換算した気圧。","note":"現地気圧とは異なる。日最低・最高は同一系列から計算する。 保存値との一致・適用条件は未監査。"},"WX.59":{"org":"気象庁（関連定義）","kind":"公式・配信元定義の参考","unit":"hPa","period":"海面更正気圧 日最高","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq5.html","reference":"海面気圧は海面高度に換算した気圧。","note":"現地気圧とは異なる。日最低・最高は同一系列から計算する。 保存値との一致・適用条件は未監査。"},"AST.07":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"s","period":"可照時間","source":"https://open-meteo.com/en/docs","reference":"可照時間は昼間の長さを秒で表す。前日差は派生集計。","note":"日照時間（実際に日が照った時間）と区別する。 保存値との一致・適用条件は未監査。"},"AST.08":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"s","period":"可照時間前日差","source":"https://open-meteo.com/en/docs","reference":"可照時間は昼間の長さを秒で表す。前日差は派生集計。","note":"日照時間（実際に日が照った時間）と区別する。 保存値との一致・適用条件は未監査。"},"SW.01":{"org":"NOAA SWPC","kind":"公式・配信元定義の参考","unit":"個","period":"太陽黒点数","source":"https://prod-01-alb-www-swpc.woc.noaa.gov/products/solar-cycle-progression","reference":"太陽黒点数と10.7cm太陽電波フラックスは太陽活動の指標。","note":"日値、月平均、平滑値と予測を区別する。 保存値との一致・適用条件は未監査。"},"SW.02":{"org":"NOAA SWPC","kind":"公式・配信元定義の参考","unit":"sfu","period":"F10.7太陽電波フラックス","source":"https://prod-01-alb-www-swpc.woc.noaa.gov/products/solar-cycle-progression","reference":"太陽黒点数と10.7cm太陽電波フラックスは太陽活動の指標。","note":"日値、月平均、平滑値と予測を区別する。 保存値との一致・適用条件は未監査。"},"SW.14":{"org":"京都大学地磁気世界資料解析センター","kind":"公式・配信元定義の参考","unit":"nT","period":"Dst指数","source":"https://wdc.kugi.kyoto-u.ac.jp/dstdir/","reference":"Dst指数は赤道付近の地磁気擾乱を表す指数。","note":"速報・暫定・確定の系列を区別し、利用条件と引用要件を確認する。 保存値との一致・適用条件は未監査。"},"SW.19":{"org":"NOAA SWPC","kind":"公式・配信元定義の参考","unit":"particles/(cm² s sr)","period":"電子フラックス","source":"https://prod-01-alb-www-swpc.woc.noaa.gov/products/goes-electron-flux","reference":"GOES電子フラックスはエネルギーチャンネル別に提供される。","note":"積分と微分フラックス、エネルギー閾値、衛星、集計を確認する。 保存値との一致・適用条件は未監査。"},"SW.20":{"org":"NOAA NCEI","kind":"公式・配信元定義の参考","unit":"TECU","period":"電離圏TEC","source":"https://www.ncei.noaa.gov/products/space-weather/ionospheric-program/total-electron-content","reference":"TECは電波伝搬経路に沿った電子密度の積分量。","note":"鉛直TECと斜めTECを区別する。1 TECUは10^16電子/m²。 保存値との一致・適用条件は未監査。"},"SEA.44":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m","period":"大阪湾モデル 全球平均海面基準 海面高度 日最低","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"全球平均海面基準のモデル海面高度。","note":"潮位基準面・格子・日界を確認。日較差は同一系列の最大と最小の差で、実測潮位ではない。 保存値との一致・適用条件は未監査。"},"SEA.45":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m","period":"大阪湾モデル 全球平均海面基準 海面高度 日最高","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"全球平均海面基準のモデル海面高度。","note":"潮位基準面・格子・日界を確認。日較差は同一系列の最大と最小の差で、実測潮位ではない。 保存値との一致・適用条件は未監査。"},"SEA.46":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m","period":"大阪湾モデル 全球平均海面基準 海面高度 日較差","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"全球平均海面基準のモデル海面高度。","note":"潮位基準面・格子・日界を確認。日較差は同一系列の最大と最小の差で、実測潮位ではない。 保存値との一致・適用条件は未監査。"},"UP.21":{"org":"ECMWF","kind":"公式・関連定義の参考","unit":"m/s","period":"700hPa鉛直流","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"ERA5の気圧面鉛直速度はPa/sで提供される。","note":"NEXUSのm/sとは単位が異なる。密度・重力・符号を含む変換を確認する。 保存値との一致・適用条件は未監査。"},"UP.22":{"org":"ECMWF","kind":"公式・関連定義の参考","unit":"s⁻¹","period":"500hPa渦度","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"気圧面の相対渦度はs⁻¹で表現される。","note":"絶対渦度・ポテンシャル渦度と区別し、500hPa面を確認する。 保存値との一致・適用条件は未監査。"},"UP.36":{"org":"ECMWF（関連物理量）","kind":"公式・関連定義の参考","unit":"g/kg","period":"850hPa 水蒸気混合比（水面基準近似）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"比湿qは湿潤空気質量に対する水蒸気質量の比。混合比r=q/(1−q)。","note":"水面飽和水蒸気圧から推定した混合比は別の計算経路。気圧面・温度・湿度・g/kg換算を確認する。 保存値との一致・適用条件は未監査。"},"UP.37":{"org":"ECMWF（関連物理量）","kind":"公式・関連定義の参考","unit":"g/kg","period":"700hPa 水蒸気混合比（水面基準近似）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"比湿qは湿潤空気質量に対する水蒸気質量の比。混合比r=q/(1−q)。","note":"水面飽和水蒸気圧から推定した混合比は別の計算経路。気圧面・温度・湿度・g/kg換算を確認する。 保存値との一致・適用条件は未監査。"},"GLB.03":{"org":"ECMWF（関連モデル仕様）","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最高気温（モデル/解析）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"再解析は格子化された大気状態を提供する。全球の日極値・平均はそこから計算する派生統計。","note":"全球平均の面積加重、日界、格子解像度、対象気温の高さを確認する。観測網の極値とは別。 保存値との一致・適用条件は未監査。"},"GLB.04":{"org":"ECMWF（関連モデル仕様）","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最低気温（モデル/解析）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"再解析は格子化された大気状態を提供する。全球の日極値・平均はそこから計算する派生統計。","note":"全球平均の面積加重、日界、格子解像度、対象気温の高さを確認する。観測網の極値とは別。 保存値との一致・適用条件は未監査。"},"GLB.05":{"org":"ECMWF（関連モデル仕様）","kind":"公式・関連定義の参考","unit":"℃","period":"全球平均気温（モデル/解析）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"再解析は格子化された大気状態を提供する。全球の日極値・平均はそこから計算する派生統計。","note":"全球平均の面積加重、日界、格子解像度、対象気温の高さを確認する。観測網の極値とは別。 保存値との一致・適用条件は未監査。"},"GLB.01":{"org":"NOAA NCEI","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最高気温（観測網）","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"世界の地上観測所の日別気候資料を集約したデータベース。観測網の極値は利用可能な地点の最大・最小。","note":"地球全体の真の極値と断定しない。観測網の範囲、欠測、日界を確認する。 保存値との一致・適用条件は未監査。"},"GLB.02":{"org":"NOAA NCEI","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最低気温（観測網）","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"世界の地上観測所の日別気候資料を集約したデータベース。観測網の極値は利用可能な地点の最大・最小。","note":"地球全体の真の極値と断定しない。観測網の範囲、欠測、日界を確認する。 保存値との一致・適用条件は未監査。"},"GLB.06":{"org":"NOAA NCEI（関連観測定義）","kind":"公式・関連定義の参考","unit":"℃","period":"世界主要地点の日最高気温","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"観測所の日最高・最低・平均気温は別の統計量。","note":"対象地点、観測所ID、平均値の算出法、日界を確認する。モデル値の場合は別系列として扱う。 保存値との一致・適用条件は未監査。"},"GLB.07":{"org":"NOAA NCEI（関連観測定義）","kind":"公式・関連定義の参考","unit":"℃","period":"世界主要地点の日最低気温","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"観測所の日最高・最低・平均気温は別の統計量。","note":"対象地点、観測所ID、平均値の算出法、日界を確認する。モデル値の場合は別系列として扱う。 保存値との一致・適用条件は未監査。"},"GLB.08":{"org":"NOAA NCEI（関連観測定義）","kind":"公式・関連定義の参考","unit":"℃","period":"世界主要地点の日平均気温","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"観測所の日最高・最低・平均気温は別の統計量。","note":"対象地点、観測所ID、平均値の算出法、日界を確認する。モデル値の場合は別系列として扱う。 保存値との一致・適用条件は未監査。"},"AST.16":{"org":"米国海軍天文台","kind":"公式・関連定義の参考","unit":"%","period":"月照明率","source":"https://aa.usno.navy.mil/data/MoonFraction","reference":"地球から見える月面のうち太陽光で照らされた割合。","note":"0〜1の比率と百分率を区別し、基準日時を確認する。 保存値との一致・適用条件は未監査。"},"AST.23":{"org":"NASA JPL","kind":"公式・関連定義の参考","unit":"km","period":"地球月距離","source":"https://ssd.jpl.nasa.gov/horizons/manual.html","reference":"天体暦から観測者と対象天体の距離を計算できる。","note":"地心・地表観測者、光行時間補正、kmとAUを区別する。 保存値との一致・適用条件は未監査。"},"AST.24":{"org":"NASA JPL","kind":"公式・関連定義の参考","unit":"AU","period":"地球太陽距離","source":"https://ssd.jpl.nasa.gov/horizons/manual.html","reference":"天体暦から観測者と対象天体の距離を計算できる。","note":"地心・地表観測者、光行時間補正、kmとAUを区別する。 保存値との一致・適用条件は未監査。"},"AST.29":{"org":"NASA JPL","kind":"公式・関連定義の参考","unit":"","period":"惑星可視情報","source":"https://ssd.jpl.nasa.gov/horizons/manual.html","reference":"観測者位置と時刻に応じた天体の位置・観測可能性に関する天体暦。","note":"高度・太陽離角などの条件と、天候や地平線の遮蔽を区別する。 保存値との一致・適用条件は未監査。"},"SW.11":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"nPa","period":"太陽風動圧","source":"https://www.spaceweather.gov/products/solar-wind","reference":"太陽風の速度と粒子密度から動圧を求める関連観測系列。","note":"陽子のみか全質量密度かを区別し、早朝平均の時間帯・欠測を確認する。 保存値との一致・適用条件は未監査。"},"SW.26":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"nPa","period":"太陽風陽子動圧 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"太陽風の速度と粒子密度から動圧を求める関連観測系列。","note":"陽子のみか全質量密度かを区別し、早朝平均の時間帯・欠測を確認する。 保存値との一致・適用条件は未監査。"},"SW.33":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"百万分の太陽半球","period":"黒点総面積","source":"https://www.spaceweather.gov/products/solar-region-summary","reference":"太陽活動領域の毎日の観測報告。黒点面積と領域番号等を扱う。","note":"面積の補正、領域の重複、初出判定、UTC日界を確認する。 保存値との一致・適用条件は未監査。"},"SW.34":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"新活動領域数","source":"https://www.spaceweather.gov/products/solar-region-summary","reference":"太陽活動領域の毎日の観測報告。黒点面積と領域番号等を扱う。","note":"面積の補正、領域の重複、初出判定、UTC日界を確認する。 保存値との一致・適用条件は未監査。"},"SW.38":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア S級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SW.39":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア 1級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SW.40":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア 2級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SW.41":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア 3級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SOC.01":{"org":"国立健康危機管理研究機構","kind":"公式・関連定義の参考","unit":"未設定","period":"インフルエンザ定点報告","source":"https://id-info.jihs.go.jp/surveillance/idwr/","reference":"感染症発生動向調査の週単位の定点報告。","note":"定点あたり報告数と報告総数を区別し、全患者数・日別発生数に読み替えない。定点変更と速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.02":{"org":"国立健康危機管理研究機構","kind":"公式・関連定義の参考","unit":"未設定","period":"新型コロナ定点報告","source":"https://id-info.jihs.go.jp/surveillance/idwr/","reference":"感染症発生動向調査の週単位の定点報告。","note":"定点あたり報告数と報告総数を区別し、全患者数・日別発生数に読み替えない。定点変更と速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.03":{"org":"国立健康危機管理研究機構","kind":"公式・関連定義の参考","unit":"未設定","period":"感染性胃腸炎定点報告","source":"https://id-info.jihs.go.jp/surveillance/idwr/","reference":"感染症発生動向調査の週単位の定点報告。","note":"定点あたり報告数と報告総数を区別し、全患者数・日別発生数に読み替えない。定点変更と速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.04":{"org":"消防庁","kind":"公式・関連定義の参考","unit":"未設定","period":"熱中症搬送数","source":"https://www.fdma.go.jp/disaster/heatstroke/post3.html","reference":"熱中症による救急搬送人員の調査。","note":"搬送人員と発症者全数を区別する。集計対象期間・地域・速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.05":{"org":"厚生労働省","kind":"公式・関連定義の参考","unit":"未設定","period":"食中毒発表","source":"https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/04.html","reference":"食中毒事件・患者等の統計。","note":"発表件数、事件数、患者数は別。発生日・公表日・訂正を区別する。 保存値との一致・適用条件は未監査。"},"SOC.06":{"org":"警察庁","kind":"公式・関連定義の参考","unit":"未設定","period":"交通事故公表件数","source":"https://www.npa.go.jp/publications/statistics/koutsuu/index_jiko.html","reference":"死傷者を伴う道路交通事故に関する公的統計。","note":"発生件数と公表件数を区別し、地域・期間・物損事故の扱いを確認する。 保存値との一致・適用条件は未監査。"},"SOC.07":{"org":"消防庁","kind":"公式・関連定義の参考","unit":"未設定","period":"火災公表件数","source":"https://www.fdma.go.jp/pressrelease/statistics/","reference":"火災に関する公的統計。","note":"公表件数と実際の出火件数、速報と確定値を区別する。 保存値との一致・適用条件は未監査。"},"FIN.04":{"org":"S&P Dow Jones Indices","kind":"公式・関連定義の参考","unit":"未設定","period":"NYダウ","source":"https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/","reference":"米国の代表的30銘柄による株価加重型指数。","note":"指数値の単位・価格系列・配信条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.05":{"org":"Nasdaq","kind":"公式・関連定義の参考","unit":"未設定","period":"NASDAQ総合","source":"https://indexes.nasdaqomx.com/Index/Overview/COMP","reference":"NASDAQ CompositeはNASDAQ上場株式を対象とする総合指数。","note":"NASDAQ100や配当込み指数と区別する。 保存値との一致・適用条件は未監査。"},"FIN.06":{"org":"S&P Dow Jones Indices","kind":"公式・関連定義の参考","unit":"未設定","period":"S&P500","source":"https://www.spglobal.com/spdji/jp/indices/equity/sp-500/","reference":"米国大型株を代表するS&P 500指数。","note":"価格指数と配当込み指数・通貨を区別する。 保存値との一致・適用条件は未監査。"},"FIN.07":{"org":"日本銀行","kind":"公式・関連定義の参考","unit":"円/USD","period":"ドル円","source":"https://www.boj.or.jp/statistics/market/forex/fxdaily/index.htm","reference":"日次外国為替市況のドル円レート。前日差はNEXUSの派生値。","note":"同じ時刻・同じ系列の前営業日差かを確認する。 保存値との一致・適用条件は未監査。"},"FIN.23":{"org":"日本銀行","kind":"公式・関連定義の参考","unit":"円","period":"ドル円前日比","source":"https://www.boj.or.jp/statistics/market/forex/fxdaily/index.htm","reference":"日次外国為替市況のドル円レート。前日差はNEXUSの派生値。","note":"同じ時刻・同じ系列の前営業日差かを確認する。 保存値との一致・適用条件は未監査。"},"FIN.11":{"org":"財務省","kind":"公式・関連定義の参考","unit":"%","period":"日本10年国債利回り","source":"https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm","reference":"国債の残存期間別金利情報。","note":"10年参考金利と特定銘柄の取引利回り、入札利回りを区別する。 保存値との一致・適用条件は未監査。"},"RIV.06":{"org":"国土交通省 琵琶湖河川事務所","kind":"公式・関連定義の参考","unit":"m","period":"琵琶湖水位（6時）","source":"https://www.kkr.mlit.go.jp/biwako/","reference":"午前6時の琵琶湖水位。前日差は同じ基準・時刻の値の差。","note":"基準面、測定時刻、欠測を確認する。 保存値との一致・適用条件は未監査。"},"RIV.07":{"org":"国土交通省 琵琶湖河川事務所","kind":"公式・関連定義の参考","unit":"m","period":"琵琶湖水位前日差（6時）","source":"https://www.kkr.mlit.go.jp/biwako/","reference":"午前6時の琵琶湖水位。前日差は同じ基準・時刻の値の差。","note":"基準面、測定時刻、欠測を確認する。 保存値との一致・適用条件は未監査。"},"SEA.47":{"org":"Open-Meteo（配信元仕様）","kind":"公式・関連定義の参考","unit":"m","period":"大阪湾モデル 気圧による海面高度変化 日平均","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"海面高度の成分には気圧に対する逆気圧効果が含まれる。","note":"全海面高度と逆気圧効果の成分を区別する。実測潮位への適用は未確認。 保存値との一致・適用条件は未監査。"},"WX.09":{"org":"NASA","kind":"公式・関連定義の参考","unit":"g/m³","period":"絶対湿度","source":"https://www.grc.nasa.gov/www/k-12/TRC/laefs/laefs_a.html","reference":"絶対湿度は単位体積の湿潤空気に含まれる水蒸気の質量（g/m³）。","note":"相対湿度、比湿と区別する。 保存値との一致・適用条件は未監査。"},"WX.44":{"org":"米国EIA（関連算式）","kind":"公式・関連定義の参考","unit":"℃・日","period":"暖房度日 基準18℃","source":"https://www.eia.gov/energyexplained/units-and-calculators/degree-days.php","reference":"暖房度日は日平均気温が基準温度を下回る差の正部分。NEXUS基準18℃。","note":"EIAの標準基準65°Fとは異なる。平均気温の算出法も確認する。 保存値との一致・適用条件は未監査。"},"WX.45":{"org":"米国EIA（関連算式）","kind":"公式・関連定義の参考","unit":"℃・日","period":"冷房度日 基準24℃","source":"https://www.eia.gov/energyexplained/units-and-calculators/degree-days.php","reference":"冷房度日は日平均気温が基準温度を上回る差の正部分。NEXUS基準24℃。","note":"EIAの標準基準65°Fとは異なる。平均気温の算出法も確認する。 保存値との一致・適用条件は未監査。"},"AST.30":{"org":"国立天文台","kind":"公式・関連定義の参考","unit":"","period":"流星群活動予定","source":"https://www.nao.ac.jp/astro/basic/major-meteor-shower.html","reference":"主な流星群の活動時期、極大時期および観察条件に関する解説。","note":"年別の極大予測、地域、時刻系、実際の観測件数を区別する。 保存値との一致・適用条件は未監査。"},"AIR.06":{"org":"環境省","kind":"公式・関連定義の参考","unit":"未設定","period":"NOx","source":"https://www.env.go.jp/hourei/04/000073.html","reference":"窒素酸化物等の大気汚染常時監視に関する処理基準。","note":"NOxをNO₂単独の環境基準と比較しない。NOとNO₂の合算方法、単位、測定法を確認する。 保存値との一致・適用条件は未監査。"},"AIR.12":{"org":"気象庁","kind":"公式・関連定義の参考","unit":"μg/m³","period":"黄砂濃度","source":"https://www.jma.go.jp/jma/kishou/know/env/kosahp/4-5kosa.html","reference":"地表付近の黄砂濃度の解析予測図。","note":"ライダーの消散係数は質量濃度そのものではない。観測・モデル・濃度単位を確認する。 保存値との一致・適用条件は未監査。"},"AIR.15":{"org":"原子力規制委員会","kind":"公式・関連定義の参考","unit":"未設定","period":"空間放射線量率","source":"https://radioactivity.nra.go.jp/ja","reference":"環境放射線モニタリングの空間線量率。","note":"測定局、高さ、時間平均、μSv/hと吸収線量率を区別する。 保存値との一致・適用条件は未監査。"},"RIV.04":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"mm","period":"日吉ダム流域平均日雨量","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の流域平均雨量（mm）。","note":"流域平均と単一雨量局の値を区別し、日集計を確認する。 保存値との一致・適用条件は未監査。"},"RIV.08":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"m³","period":"日吉ダム貯水量","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の貯水量。","note":"時刻と原表の体積単位を確認する。 保存値との一致・適用条件は未監査。"},"RIV.09":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"%","period":"日吉ダム貯水率","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の貯水率。","note":"洪水期制限水位等で貯水率の基準が変わるため、季節別の分母を確認する。 保存値との一致・適用条件は未監査。"},"RIV.10":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"m³/s","period":"日吉ダム放流量","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の平均放流量（m³/s）。","note":"瞬時放流量や流入量と区別する。 保存値との一致・適用条件は未監査。"},"RIV.12":{"org":"国土交通省","kind":"公式・関連定義の参考","unit":"度","period":"桂川濁度（渡月橋）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=406041286606200","reference":"渡月橋の採水水質観測項目に濁度が含まれる。","note":"測定方式、採水時刻、単位、観測頻度を確認し、欠測をゼロにしない。 保存値との一致・適用条件は未監査。"},"RIV.14":{"org":"国土交通省","kind":"公式・関連定義の参考","unit":"mS/m","period":"桂川電気伝導率（渡月橋）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=406041286606200","reference":"渡月橋の採水水質観測項目に導電率が含まれる。","note":"温度補償、単位換算、採水時刻と観測頻度を確認する。 保存値との一致・適用条件は未監査。"},"FIN.10":{"org":"ECB（関連為替系列）","kind":"公式・関連定義の参考","unit":"円/GBP","period":"ポンド円","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"ユーロ基準のJPYとGBPの参考レートから円/ポンドのクロスレートを算出可能。","note":"直接取引レートと区別。算出に用いた同一時刻・系列・通貨方向を確認する。 保存値との一致・適用条件は未監査。"},"FIN.17":{"org":"LBMA（関連ベンチマーク）","kind":"公式・関連定義の参考","unit":"未設定","period":"金","source":"https://www.lbma.org.uk/prices-and-data/lbma-precious-metal-prices","reference":"ロンドンの金・銀の国際的な価格ベンチマーク。","note":"通貨、トロイオンス、金の午前午後別値、先物と現物、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.18":{"org":"LBMA（関連ベンチマーク）","kind":"公式・関連定義の参考","unit":"未設定","period":"銀","source":"https://www.lbma.org.uk/prices-and-data/lbma-precious-metal-prices","reference":"ロンドンの金・銀の国際的な価格ベンチマーク。","note":"通貨、トロイオンス、金の午前午後別値、先物と現物、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.19":{"org":"LME（関連ベンチマーク）","kind":"公式・関連定義の参考","unit":"未設定","period":"銅","source":"https://www.lme.com/Market-data/Reports-and-data/LME-Official-Prices","reference":"LMEの現物受渡し等に関する公式金属価格。","note":"銅の現金価格と先物、通貨・重量単位・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.24":{"org":"e-Stat（関連公表予定）","kind":"公式・関連定義の参考","unit":"未設定","period":"経済指標発表予定","source":"https://www.e-stat.go.jp/release-calendar","reference":"政府統計の公表予定一覧。","note":"経済指標全体や民間予測を網羅するものではない。公表予定変更と時刻を確認する。 保存値との一致・適用条件は未監査。"},"FIN.25":{"org":"日本銀行（関連統計）","kind":"公式・関連定義の参考","unit":"未設定","period":"経済指標発表値","source":"https://www.boj.or.jp/statistics/","reference":"金融経済に関する公表統計。","note":"対象指標ごとの原表・改定・季節調整・単位の確認が必要。 保存値との一致・適用条件は未監査。"},"BIO.06":{"org":"環境省","kind":"公式・関連定義の参考","unit":"未設定","period":"スギ花粉","source":"https://www.env.go.jp/chemi/anzen/kafun/","reference":"スギ・ヒノキの花粉飛散に関する調査・情報。","note":"合計と樹種別、観測方式、観測地点、個/cm²等の単位を区別する。 保存値との一致・適用条件は未監査。"},"BIO.07":{"org":"環境省","kind":"公式・関連定義の参考","unit":"未設定","period":"ヒノキ花粉","source":"https://www.env.go.jp/chemi/anzen/kafun/","reference":"スギ・ヒノキの花粉飛散に関する調査・情報。","note":"合計と樹種別、観測方式、観測地点、個/cm²等の単位を区別する。 保存値との一致・適用条件は未監査。"},"BIO.10":{"org":"気象庁","kind":"公式・関連定義の参考","unit":"未設定","period":"霜観測","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","reference":"霜に関する気象用語。","note":"霜の実観測と氷点下気温を区別し、観測の有無を確認する。 保存値との一致・適用条件は未監査。"},"BIO.11":{"org":"大阪管区気象台（関連・過去資料）","kind":"公式・関連定義の参考","unit":"未設定","period":"セミ初鳴","source":"https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html","reference":"生物季節観測の目的と過去の観測結果。","note":"セミの初鳴は観測種・観測地点を指定する。現行の気象庁の継続観測を保証しない。 保存値との一致・適用条件は未監査。"},"BIO.12":{"org":"環境省（関連観測事業）","kind":"公式・関連定義の参考","unit":"未設定","period":"渡り鳥観察","source":"https://www.env.go.jp/press/files/jp/3382.html","reference":"モニタリングサイト1000の鳥類・昆虫等に関する長期定点観測の事業説明。","note":"観測努力量、調査範囲、対象種、季節、調査頻度を確認。NEXUSの日別観測データの提供を保証しない。 保存値との一致・適用条件は未監査。"},"BIO.13":{"org":"環境省（関連観測事業）","kind":"公式・関連定義の参考","unit":"未設定","period":"野鳥種数","source":"https://www.env.go.jp/press/files/jp/3382.html","reference":"モニタリングサイト1000の鳥類・昆虫等に関する長期定点観測の事業説明。","note":"観測努力量、調査範囲、対象種、季節、調査頻度を確認。NEXUSの日別観測データの提供を保証しない。 保存値との一致・適用条件は未監査。"},"BIO.14":{"org":"環境省（関連観測事業）","kind":"公式・関連定義の参考","unit":"未設定","period":"昆虫観察","source":"https://www.env.go.jp/press/files/jp/3382.html","reference":"モニタリングサイト1000の鳥類・昆虫等に関する長期定点観測の事業説明。","note":"観測努力量、調査範囲、対象種、季節、調査頻度を確認。NEXUSの日別観測データの提供を保証しない。 保存値との一致・適用条件は未監査。"},"SOC.08":{"org":"関西電力送配電","kind":"公式・関連定義の参考","unit":"未設定","period":"停電情報","source":"https://www.kansai-td.co.jp/teiden-info/index.php","reference":"関西電力送配電が把握する停電情報。","note":"全停電の件数や戸数の完全把握を保証しない。復旧・更新・対象範囲を確認する。 保存値との一致・適用条件は未監査。"},"SOC.09":{"org":"大阪市水道局","kind":"公式・関連定義の参考","unit":"未設定","period":"断水情報","source":"https://www.city.osaka.lg.jp/suido/page/0000548794.html","reference":"配水管布設等に伴う計画断水・にごり情報（掲載条件あり）。","note":"突発断水をすべて含むものではない。緊急発表との区別・対象地域・件数を確認する。 保存値との一致・適用条件は未監査。"},"SOC.10":{"org":"JR西日本（関連運行情報）","kind":"公式・関連定義の参考","unit":"未設定","period":"鉄道運行障害","source":"https://trafficinfo.westjr.co.jp/","reference":"JR西日本の列車運行情報。","note":"他社線・全遅延を含まない。発表条件、地域、更新重複を確認する。 保存値との一致・適用条件は未監査。"},"SOC.12":{"org":"大阪市","kind":"公式・関連定義の参考","unit":"件","period":"大阪市行政発表","source":"https://www.city.osaka.lg.jp/hodoshiryo/0-Curr.html","reference":"大阪市の報道発表資料一覧。","note":"同一資料の更新と新規発表を区別する。ページ切替・日付・対象部局を確認する。 保存値との一致・適用条件は未監査。"},"SOC.13":{"org":"吹田市","kind":"公式・関連定義の参考","unit":"件","period":"吹田市行政発表","source":"https://www.city.suita.osaka.jp/shisei/1018880/1018886/1043885/index.html","reference":"令和8年度の報道機関向け情報提供資料。","note":"年度別URLの切替、公表日とイベント日、更新重複を確認する。 保存値との一致・適用条件は未監査。"},"SOC.15":{"org":"官報","kind":"公式・関連定義の参考","unit":"未設定","period":"法令公布・施行情報","source":"https://www.kanpo.go.jp/index.html","reference":"法令等の公布を含む官報情報。","note":"公布日と施行日は異なる。施行日・経過措置は個別法令を確認する。 保存値との一致・適用条件は未監査。"},"AIR.24":{"org":"ECMWF（関連モデル）","kind":"公式・関連定義の参考","unit":"ppm","period":"地表付近CO₂モデル濃度 日平均","source":"https://www.ecmwf.int/en/forecasts/datasets/cams-global-greenhouse-gas-forecasts","reference":"CAMS全球温室効果ガス予報はCO₂とCH₄のモデル濃度を扱う。","note":"地表付近のモデル層、混合比・質量濃度の換算、気圧・温度・分子量、日平均を確認する。 保存値との一致・適用条件は未監査。"},"AIR.25":{"org":"ECMWF（関連モデル）","kind":"公式・関連定義の参考","unit":"μg/m³","period":"地表付近メタンモデル濃度 日平均","source":"https://www.ecmwf.int/en/forecasts/datasets/cams-global-greenhouse-gas-forecasts","reference":"CAMS全球温室効果ガス予報はCO₂とCH₄のモデル濃度を扱う。","note":"地表付近のモデル層、混合比・質量濃度の換算、気圧・温度・分子量、日平均を確認する。 保存値との一致・適用条件は未監査。"},"SEA.48":{"org":"NOAA NDBC（関連定義）","kind":"公式・関連定義の参考","unit":"無次元","period":"大阪湾モデル 深海波近似 波形勾配 日平均","source":"https://www.ndbc.noaa.gov/faq/wavecalc.shtml","reference":"波形勾配は波高と波長の比に関連する指標。","note":"深海近似L=gT²/(2π)の適用水深と代表周期、日平均の算出順序を確認する。公式の海況判定とは区別する。 保存値との一致・適用条件は未監査。"},"WX.14":{"org":"気象庁（基礎観測系列）","kind":"公式・関連定義の参考","unit":"hPa","period":"気圧前日差","source":"https://ds.data.jma.go.jp/risk/obsdl/","reference":"現地気圧・海面気圧の観測統計から求める前日差。","note":"同一地点、同じ種類・時間集計の気圧を比較する。日平均同士か同時刻差かを確認し、前日差はNEXUSの派生量として扱う。 保存値との一致・適用条件は未監査。"},"AST.28":{"org":"国立天文台暦計算室","kind":"公式・関連定義の参考","unit":"","period":"七十二候","source":"https://eco.mtk.nao.ac.jp/koyomi/wiki/B5A8C0E12FBCB7BDBDC6F3B8F5.html","reference":"七十二候は伝統暦における季節区分。","note":"歴史的な候名の違い、採用する暦の版、切替日を確認する。実際の生物季節観測とは別。 保存値との一致・適用条件は未監査。"},"RIV.03":{"org":"国土交通省淀川河川事務所","kind":"公式・関連定義の参考","unit":"m³/s","period":"淀川流量（高浜）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606080","reference":"淀川の高浜水位流量観測所（記号306041286606080）。","note":"日平均と瞬時流量、水位からの換算、観測品質を確認する。 保存値との一致・適用条件は未監査。"},"RIV.05":{"org":"京都市（関連観測局）","kind":"公式・関連定義の参考","unit":"mm","period":"桂川上流日降水量（京北）","source":"https://www.bousai.city.kyoto.lg.jp/weather/rainfall/172","reference":"京都市管理の京北出張所雨量観測局。","note":"気象庁アメダス京北とは別の観測局。NEXUSが採用する観測局の同定が必要。累加雨量と暦日雨量は別。 保存値との一致・適用条件は未監査。"},"RIV.11":{"org":"国土交通省（関連観測所）","kind":"公式・関連定義の参考","unit":"℃","period":"淀川水温（枚方大橋）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=406041286606070","reference":"枚方大橋中央の採水水質観測項目に水温を含む。","note":"右岸など別観測点との区別、採水時刻・頻度を確認する。日々の観測を保証しない。 保存値との一致・適用条件は未監査。"},"FIN.20":{"org":"bitFlyer（関連取引所仕様）","kind":"公式・関連定義の参考","unit":"円","period":"ビットコイン円","source":"https://api.bitflyer.com/docs/api","reference":"BTC_JPY・ETH_JPYの取引所ティッカー仕様。","note":"現物とCFDを区別する。取引所固有の最終約定値、時刻、日終値、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.21":{"org":"bitFlyer（関連取引所仕様）","kind":"公式・関連定義の参考","unit":"円","period":"イーサリアム円","source":"https://api.bitflyer.com/docs/api","reference":"BTC_JPY・ETH_JPYの取引所ティッカー仕様。","note":"現物とCFDを区別する。取引所固有の最終約定値、時刻、日終値、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"BIO.08":{"org":"気象庁（基礎気温系列）","kind":"公式・関連定義の参考","unit":"℃・日","period":"積算気温","source":"https://ds.data.jma.go.jp/risk/obsdl/","reference":"日平均気温を積算する派生指標。","note":"起算日・基準温度の有無・欠測・負温度の扱いをNEXUS仕様で確認する。気象庁の公表する積算値とは断定しない。 保存値との一致・適用条件は未監査。"},"BIO.09":{"org":"農研機構","kind":"公式・関連定義の参考","unit":"℃・日","period":"有効積算温度","source":"https://www.naro.go.jp/project/results/4th_laboratory/iam/2019/19_020.html","reference":"発育零点を差し引いた有効温度の積算を昆虫世代予測に利用する。","note":"対象種、発育段階、零点、上限、積算法、起算日を確認する。種に共通の閾値とはしない。 保存値との一致・適用条件は未監査。"},"SOC.11":{"org":"関西国際空港（関連運航情報）","kind":"公式・関連定義の参考","unit":"未設定","period":"航空運航障害","source":"https://www.kansai-airport.or.jp/faq/401","reference":"遅延・欠航・時刻変更等の運航情報の案内。","note":"航空会社の最新情報を優先し、空港・便・対象時刻・重複・掲載範囲を確認する。 保存値との一致・適用条件は未監査。"},"SOC.14":{"org":"科学技術振興機構","kind":"公式・関連定義の参考","unit":"未設定","period":"科学技術ニュース","source":"https://scienceportal.jst.go.jp/newsflash/","reference":"JSTの科学技術ニュース一覧。","note":"記事公表日と研究発表日を区別し、記事数を科学研究成果の総数とみなさない。 保存値との一致・適用条件は未監査。"}}',
  );
  function indicatorZoneData(rule) {
    if (rule.bands) {
      return rule.bands.map(([lo, hi, name]) => ({
        lo,
        hi,
        name,
        lowerClosed: true,
        upperClosed: Boolean(rule.maxInclusive && hi === 100),
      }));
    }
    if (rule.upperBands) {
      return rule.upperBands.map(([hi, name], i) => ({
        lo: i ? rule.upperBands[i - 1][0] : 0,
        hi,
        name,
        lowerClosed: i === 0,
        upperClosed: true,
      }));
    }
    return [];
  }
  function indicatorZoneIndex(zones, v) {
    if (!Number.isFinite(v)) return -1;
    return zones.findIndex(
      (z) =>
        (z.lo === null || (z.lowerClosed ? v >= z.lo : v > z.lo)) &&
        (z.hi === null || (z.upperClosed ? v <= z.hi : v < z.hi)),
    );
  }
  function indicatorRange(z, unit) {
    const lo = z.lo === null ? '' : z.lo + (z.lowerClosed ? '以上' : '超');
    const hi = z.hi === null ? '' : z.hi + (z.upperClosed ? '以下' : '未満');
    return lo + (lo && hi ? '～' : '') + hi + ' ' + unit;
  }
  function indicatorPeriodMatch(c) {
    const expected = c.m?.period_type;
    const extra = c.r?.payload?.extra;
    const actual = extra?.period_type;
    if (['year', 'month'].includes(expected) && actual !== expected) return false;
    if (!['year', 'month'].includes(actual)) return true;
    const label = extra?.period_label;
    return (
      typeof label === 'string' &&
      (actual === 'year' ? /^\d{4}$/.test(label) : /^\d{4}-(0[1-9]|1[0-2])$/.test(label))
    );
  }
  function indicatorRecord(c, rule) {
    const r = c.r;
    const p = r?.payload;
    const numeric =
      r &&
      p &&
      r.metric_id === c.id &&
      c.b.numeric(r) &&
      Number.isFinite(p.value_numeric) &&
      !/欠測|INVALID|MISSING|REJECTED/i.test(String(p.quality_flag || ''));
    const unitMatch = Boolean(numeric && rule && p.canonical_unit === rule.unit);
    const partial = Boolean(numeric && c.b.partial(r));
    const periodMatch = indicatorPeriodMatch(c);
    const requiresObservation = ['WX.01', 'WX.02', 'WX.20'].includes(c.id);
    const observationTypeMatch = !requiresObservation || r?.data_type === 'OBS';
    const isProvisionalMax = partial && requiresObservation && observationTypeMatch;
    return {
      numeric: Boolean(numeric),
      unitMatch,
      partial,
      observationTypeMatch,
      periodMatch,
      comparable:
        unitMatch && periodMatch && observationTypeMatch && (!partial || isProvisionalMax),
      value: numeric ? p.value_numeric : null,
    };
  }
  // Structured display values transcribed from the existing reference register.
  // These diagrams do not certify applicability of the selected observation.
  const indicatorComparisons = {
    'WX.15': {
      unit: 'm/s',
      rows: [
        ['やや強い風', 10],
        ['強い風', 15],
        ['非常に強い風', 20],
        ['猛烈な風', 30],
      ],
    },
    'WX.16': {
      unit: 'm/s',
      rows: [
        ['やや強い風', 10],
        ['強い風', 15],
        ['非常に強い風', 20],
        ['猛烈な風', 30],
      ],
    },
    'WX.33': {
      unit: 'm',
      rows: [
        ['陸上濃霧の目安', 100],
        ['海上濃霧の目安', 500],
        ['霧の視程境界（未満）', 1000],
      ],
    },
    'WX.57': {
      unit: 'm',
      rows: [
        ['陸上濃霧の目安', 100],
        ['海上濃霧の目安', 500],
        ['霧の視程境界（未満）', 1000],
      ],
    },
    'WX.28': {
      unit: 'UV指数',
      rows: [
        ['紫外線対策の目安', 3],
        ['強い対策の目安', 8],
      ],
    },
    'AIR.26': {
      unit: 'UV指数',
      rows: [
        ['紫外線対策の目安', 3],
        ['強い対策の目安', 8],
      ],
    },
    'AIR.14': {
      unit: 'AQI',
      rows: [
        ['良好・上限', 50],
        ['中程度・上限', 100],
        ['敏感群に不健康・上限', 150],
        ['不健康・上限', 200],
        ['非常に不健康・上限', 300],
      ],
    },
    'RIV.13': {
      unit: 'pH',
      rows: [
        ['農業用利水点・下限', 6],
        ['農業用利水点・上限', 7.5],
      ],
    },
    'RIV.15': {
      unit: 'm',
      rows: [
        ['氾濫注意水位', 4.5],
        ['避難判断水位', 5.4],
        ['氾濫危険水位', 5.5],
      ],
    },
    'WX.44': { unit: '℃', rows: [['NEXUS暖房度日・基準気温', 18]] },
    'WX.45': { unit: '℃', rows: [['NEXUS冷房度日・基準気温', 24]] },
    'AST.09': { unit: '°', rows: [['常用薄明・太陽伏角', 6]] },
    'AST.10': { unit: '°', rows: [['常用薄明・太陽伏角', 6]] },
    'AST.11': { unit: '°', rows: [['航海薄明・太陽伏角', 12]] },
    'AST.12': { unit: '°', rows: [['航海薄明・太陽伏角', 12]] },
    'AST.13': { unit: '°', rows: [['天文薄明・太陽伏角', 18]] },
    'AST.14': { unit: '°', rows: [['天文薄明・太陽伏角', 18]] },
    'AST.15': { unit: '日', rows: [['朔望月の平均（概数）', 29.5]] },
    'AIR.03': {
      unit: 'mg/m³',
      rows: [
        ['日平均・上限', 0.1],
        ['1時間値・上限', 0.2],
      ],
    },
    'AIR.04': {
      unit: 'ppm',
      rows: [
        ['日平均・ゾーン下端', 0.04],
        ['日平均・ゾーン上端', 0.06],
      ],
    },
    'AIR.18': {
      unit: 'ppm',
      rows: [
        ['日平均・ゾーン下端', 0.04],
        ['日平均・ゾーン上端', 0.06],
      ],
    },
    'AIR.07': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 0.04],
        ['1時間値・上限', 0.1],
      ],
    },
    'AIR.19': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 0.04],
        ['1時間値・上限', 0.1],
      ],
    },
    'AIR.08': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 10],
        ['8時間平均・上限', 20],
      ],
    },
    'AIR.20': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 10],
        ['8時間平均・上限', 20],
      ],
    },
    'SW.12': {
      unit: 'Kp',
      rows: [
        ['G1', 5],
        ['G2', 6],
        ['G3', 7],
        ['G4（9-を含む）', 8],
        ['G5', 9],
      ],
    },
    'SW.13': {
      unit: 'Kp',
      rows: [
        ['G1', 5],
        ['G2', 6],
        ['G3', 7],
        ['G4（9-を含む）', 8],
        ['G5', 9],
      ],
    },
    'SW.15': {
      unit: 'Kp',
      rows: [
        ['G1', 5],
        ['G2', 6],
        ['G3', 7],
        ['G4（9-を含む）', 8],
        ['G5', 9],
      ],
    },
    'SW.16': {
      unit: 'pfu',
      rows: [
        ['S1', 10],
        ['S2', 100],
        ['S3', 1000],
        ['S4', 10000],
        ['S5', 100000],
      ],
    },
    'SW.18': {
      unit: 'pfu',
      rows: [
        ['S1', 10],
        ['S2', 100],
        ['S3', 1000],
        ['S4', 10000],
        ['S5', 100000],
      ],
    },
    'SW.03': {
      unit: 'μW/m²',
      rows: [
        ['R1（M1）', 10],
        ['R2（M5）', 50],
        ['R3（X1）', 100],
        ['R4（X10）', 1000],
        ['R5（X20）', 2000],
      ],
    },
    'SW.04': {
      unit: 'μW/m²',
      rows: [
        ['R1（M1）', 10],
        ['R2（M5）', 50],
        ['R3（X1）', 100],
        ['R4（X10）', 1000],
        ['R5（X20）', 2000],
      ],
    },
    'SW.17': {
      unit: 'μW/m²',
      rows: [
        ['R1（M1）', 10],
        ['R2（M5）', 50],
        ['R3（X1）', 100],
        ['R4（X10）', 1000],
        ['R5（X20）', 2000],
      ],
    },
    'WX.29': {
      unit: '%',
      rows: [
        ['快晴・上限', 10],
        ['晴れ・下限', 20],
        ['晴れ・上限', 80],
        ['曇り・下限', 90],
      ],
    },
    'AIR.01': {
      unit: 'μg/m³',
      rows: [
        ['日本・日平均', 35],
        ['日本・年平均', 15],
        ['WHO・24時間平均', 15],
        ['WHO・年平均', 5],
      ],
    },
    'AIR.16': {
      unit: 'μg/m³',
      rows: [
        ['日本・日平均', 35],
        ['日本・年平均', 15],
        ['WHO・24時間平均', 15],
        ['WHO・年平均', 5],
      ],
    },
    'AIR.02': {
      unit: 'μg/m³',
      rows: [
        ['WHO・24時間平均', 45],
        ['WHO・年平均', 15],
      ],
    },
    'AIR.17': {
      unit: 'μg/m³',
      rows: [
        ['WHO・24時間平均', 45],
        ['WHO・年平均', 15],
      ],
    },
    'AIR.09': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'AIR.10': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'AIR.21': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'AIR.29': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'RIV.01': {
      unit: 'm',
      rows: [
        ['氾濫注意水位', 4.5],
        ['避難判断水位', 5.4],
        ['氾濫危険水位', 5.5],
      ],
    },
    'PWR.07': {
      unit: '%',
      rows: [
        ['広域予備率・警報の数値条件（未満）', 3],
        ['広域予備率・前日注意報の数値条件（未満）', 5],
      ],
    },
    'ENV.01': {
      unit: 'μg/m³',
      rows: [
        ['WHO・24時間平均', 15],
        ['WHO・年平均', 5],
      ],
    },
    'FIN.28': { unit: '%', rows: [['日銀・物価安定の目標', 2]], policy: true },
    'SOC.21': { unit: '件/出生千人', rows: [['2030年目標（以下）', 25]], policy: true },
    'SOC.34': { unit: '人/千出生', rows: [['2030年目標（以下）', 12]], policy: true },
  };
  const indicatorAnomalyIds = ['WX.05', 'WX.06', 'SEA.32'];
  const indicatorSignedIds = [
    'FIN.27',
    'FIN.29',
    'FIN.43',
    'SOC.27',
    'SOC.30',
    'URB.02',
    'CLM.01',
    'CLM.02',
    'CLM.03',
    'CLM.04',
    'SW.10',
    'SW.29',
    'SW.30',
    'SW.31',
    'SW.14',
    'WX.14',
    'RIV.02',
    'FIN.68',
    'FIN.69',
    'FIN.70',
    'FIN.97',
    'FIN.98',
    'FIN.99',
    'FIN.100',
    'FIN.101',
    'AST.08',
    'RIV.07',
    'FIN.23',
    'SEA.09',
    'SEA.16',
    'SEA.40',
    'SEA.41',
    'PWR.16',
    'PWR.17',
    'WX.46',
    'GHG.05',
    'GHG.06',
    'GHG.07',
    'GHG.08',
    'SEA.31',
    'SEA.29',
    'SEA.30',
    'SEA.33',
    'SEA.34',
    'SEA.35',
    'SEA.36',
  ];
  const indicatorAngleIds = ['AST.04', 'AST.20', 'AST.05', 'AST.06', 'AST.21', 'AST.22'];
  function renderIndicatorAngle(panel, c) {
    panel.dataset.displayType = 'angular_reference';
    const altitude = ['AST.04', 'AST.20'].includes(c.id);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 180');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '180');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', altitude ? '高度の基準図' : '方位の基準図');
    const add = (tag, attrs, label) => {
      const el = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
      if (label) el.textContent = label;
      svg.append(el);
    };
    const line = (x1, y1, x2, y2) =>
      add('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': 1.5 });
    const label = (x, y, value) => {
      const attrs = { x, y, fill: 'currentColor', 'text-anchor': 'middle', 'font-size': 12 };
      add('text', attrs, value);
    };
    if (altitude) {
      add('path', {
        d: 'M 70 145 A 100 100 0 0 1 170 45',
        fill: 'none',
        stroke: '#638ebb',
        'stroke-width': 3,
      });
      line(170, 45, 170, 145);
      line(70, 145, 220, 145);
      label(170, 32, '天頂 90°');
      label(65, 163, '水平 0°');
    } else {
      add('circle', {
        cx: 140,
        cy: 90,
        r: 56,
        fill: 'none',
        stroke: '#638ebb',
        'stroke-width': 3,
      });
      line(140, 34, 140, 146);
      line(84, 90, 196, 90);
      label(140, 22, '北 0°');
      label(225, 94, '東 90°');
      label(140, 166, '南 180°');
      label(52, 94, '西 270°');
    }
    panel.append(svg);
    const note = '角度の定義図。観測地点・時刻・角度規約の照合前は現在位置を表示しません。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorLayerRefs = {
    'SOIL.01': ['soil', 0, 0],
    'SOIL.10': ['soil', 0, 0],
    'SOIL.11': ['soil', 0, 0],
    'SOIL.02': ['soil', 6, 6],
    'SOIL.15': ['soil', 6, 6],
    'SOIL.03': ['soil', 18, 18],
    'SOIL.16': ['soil', 18, 18],
    'SOIL.04': ['soil', 54, 54],
    'SOIL.17': ['soil', 54, 54],
    'SOIL.05': ['soil', 0, 1],
    'SOIL.14': ['soil', 0, 1],
    'SOIL.06': ['soil', 1, 3],
    'SOIL.07': ['soil', 3, 9],
    'SOIL.08': ['soil', 9, 27],
    'SOIL.09': ['soil', 27, 81],
    'SOIL.18': ['soil', 27, 81],
    'SOIL.12': ['soil', 0, 27],
    'SOIL.13': ['soil', 0, 81],
    'WND.01': ['wind', 80, 80],
    'WND.07': ['wind', 80, 80],
    'WND.02': ['wind', 120, 120],
    'WND.08': ['wind', 120, 120],
    'WND.03': ['wind', 180, 180],
    'WND.09': ['wind', 180, 180],
    'EQ.19': ['quake', 0, 70],
    'EQ.20': ['quake', 70, 300],
    'EQ.21': ['quake', 300, 700],
  };
  const indicatorPowerIds = ['WND.04', 'WND.05', 'WND.06'];
  const indicatorFractionIds = ['AST.16', 'AST.07'];
  function indicatorReferencePosition(kind, value) {
    const max = kind === 'wind' ? 180 : kind === 'quake' ? 700 : 81;
    if (!Number.isFinite(value) || value < 0 || value > max) return null;
    return kind === 'wind' ? 1 - value / max : value / max;
  }
  function renderIndicatorLayer(panel, definition) {
    panel.dataset.displayType = 'layer_reference';
    const [kind, lo, hi] = definition;
    const unit = kind === 'wind' ? 'm' : kind === 'quake' ? 'km' : 'cm';
    const titles = { wind: '地上高', quake: '震源深さの分類', soil: '地表からの深さ' };
    const title = titles[kind];
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 220');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '220');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', title);
    const add = (tag, attrs, label) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
      if (label) node.textContent = label;
      svg.append(node);
    };
    const y = (v) => 20 + indicatorReferencePosition(kind, v) * 180;
    const ground = kind === 'wind' ? 200 : 20;
    add('rect', {
      x: 75,
      y: 20,
      width: 105,
      height: 180,
      fill: kind === 'wind' ? '#83b9dd' : '#b7926b',
      opacity: 0.18,
    });
    add('line', {
      x1: 55,
      x2: 200,
      y1: ground,
      y2: ground,
      stroke: 'currentColor',
      'stroke-width': 2,
    });
    const ticksByKind = {
      wind: [0, 80, 120, 180],
      quake: [0, 70, 300, 700],
      soil: [0, 27, 54, 81],
    };
    const ticks = ticksByKind[kind];
    for (const tick of ticks) {
      add('line', {
        x1: 70,
        x2: 180,
        y1: y(tick),
        y2: y(tick),
        stroke: 'currentColor',
        opacity: 0.3,
      });
      add(
        'text',
        { x: 65, y: y(tick) + 4, fill: 'currentColor', 'text-anchor': 'end', 'font-size': 11 },
        tick + ' ' + unit,
      );
    }
    const top = Math.min(y(lo), y(hi));
    if (lo === hi) {
      add('line', { x1: 75, x2: 180, y1: top, y2: top, stroke: '#2876a9', 'stroke-width': 4 });
    } else {
      add('rect', {
        x: 75,
        y: top,
        width: 105,
        height: Math.abs(y(hi) - y(lo)),
        fill: '#2876a9',
        opacity: 0.65,
      });
    }
    let range = lo === hi ? String(lo) : lo + '–' + hi;
    if (kind === 'quake') range = lo === 300 ? '300以上' : lo + '以上 ' + hi + '未満';
    svg.setAttribute('aria-label', title + '：' + range + ' ' + unit);
    panel.append(E('strong', title + '：' + range + ' ' + unit), svg);
    const note = '観測・モデルの対象位置を示す定義図。現在値の適否を示すものではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorPower(panel) {
    panel.dataset.displayType = 'physical_relation';
    const graph = E('div', null, 'official-compare');
    for (const speed of [1, 2, 3]) {
      const factor = speed ** 3;
      const row = E('div', null, 'official-compare-row');
      row.append(E('strong', '風速 ' + speed + '倍'), E('b', '風力密度 ' + factor + '倍'));
      const track = E('div', null, 'official-compare-track');
      const fill = E('span');
      fill.style.width = (factor / 27) * 100 + '%';
      track.append(fill);
      row.append(track);
      graph.append(row);
    }
    panel.append(graph);
    const formula = 'P/A = ½ρv³（密度一定の理論値。実発電量ではない）';
    panel.append(E('p', formula, 'official-reference'));
  }
  function renderIndicatorFraction(panel, c, rec) {
    panel.dataset.displayType = 'bounded_quantity';
    const moon = c.id === 'AST.16';
    const max = moon ? 100 : 86400;
    const unit = moon ? '%' : 's';
    const graph = E('div', null, 'official-deviation');
    const labels = E('div', null, 'official-deviation-labels');
    for (const tick of [0, max / 2, max]) labels.append(E('span', tick + ' ' + unit));
    const track = E('div', null, 'official-compare-track');
    const valid = indicatorBoundedValue(rec, max);
    if (valid) {
      const fill = E('span');
      fill.style.width = (rec.value / max) * 100 + '%';
      track.append(fill);
    }
    graph.append(labels, track);
    panel.append(graph);
    panel.append(
      E(
        'small',
        moon
          ? '照明率0～100%。月の満ち欠けの方向は判定しない。'
          : '昼間の長さ0～86400秒。実際の日照時間とは別。',
        'official-meta',
      ),
    );
    if (!valid) panel.append(E('small', '選択値未確認：マーカーなし', 'official-meta'));
  }
  const indicatorMaturityRefs = {
    'FIN.51': ['nominal', 1],
    'FIN.52': ['nominal', 2],
    'FIN.53': ['nominal', 3],
    'FIN.54': ['nominal', 4],
    'FIN.55': ['nominal', 6],
    'FIN.56': ['nominal', 12],
    'FIN.57': ['nominal', 24],
    'FIN.58': ['nominal', 36],
    'FIN.59': ['nominal', 60],
    'FIN.60': ['nominal', 84],
    'FIN.12': ['nominal', 120],
    'FIN.61': ['nominal', 240],
    'FIN.62': ['nominal', 360],
    'FIN.63': ['real', 60],
    'FIN.64': ['real', 84],
    'FIN.65': ['real', 120],
    'FIN.66': ['real', 240],
    'FIN.67': ['real', 360],
  };
  function renderIndicatorMaturity(panel, definition) {
    panel.dataset.displayType = 'maturity_reference';
    const [kind, months] = definition;
    const unit = months < 12 ? 'か月' : '年';
    const duration = months < 12 ? months : months / 12;
    const name = kind === 'real' ? '実質パー利回り' : '名目パー利回り';
    const graph = E('div', null, 'official-deviation');
    graph.append(E('strong', name + '：固定満期 ' + duration + unit));
    const labels = E('div', null, 'official-deviation-labels');
    for (const tick of [0, 15, 30]) labels.append(E('span', tick + '年'));
    const track = E('div', null, 'official-compare-track');
    const fill = E('span');
    fill.style.width = (months / 360) * 100 + '%';
    track.append(fill);
    graph.append(labels, track);
    panel.append(graph);
    const note = '満期の位置図。利回りの大小や投資成果を示すものではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorCrossRates = {
    'FIN.71': 'AUD',
    'FIN.72': 'CAD',
    'FIN.73': 'CHF',
    'FIN.74': 'CNY',
    'FIN.75': 'HKD',
    'FIN.76': 'SGD',
    'FIN.77': 'KRW',
    'FIN.78': 'INR',
    'FIN.79': 'IDR',
    'FIN.80': 'MYR',
    'FIN.81': 'THB',
    'FIN.82': 'PHP',
    'FIN.83': 'NZD',
    'FIN.84': 'SEK',
    'FIN.85': 'NOK',
    'FIN.86': 'DKK',
    'FIN.87': 'PLN',
    'FIN.88': 'CZK',
    'FIN.89': 'HUF',
    'FIN.90': 'RON',
    'FIN.91': 'ISK',
    'FIN.92': 'MXN',
    'FIN.93': 'BRL',
    'FIN.94': 'ZAR',
    'FIN.95': 'TRY',
    'FIN.96': 'ILS',
  };
  const indicatorMagnitudeFilters = {
    'EQ.25': 3,
    'EQ.26': 4.5,
    'EQ.27': 4.5,
    'EQ.28': 4.5,
    'EQ.29': 4.5,
    'EQ.30': 4.5,
    'EQ.31': 4.5,
    'EQ.32': 4.5,
    'EQ.33': 4.5,
    'EQ.34': 4.5,
    'EQ.35': 4.5,
    'EQ.36': 4.5,
    'EQ.37': 4.5,
    'EQ.38': 4.5,
    'EQ.39': 4.5,
    'EQ.40': 4.5,
    'EQ.41': 4.5,
    'EQ.42': 4.5,
    'EQ.43': 4.5,
    'EQ.44': 4.5,
    'EQ.45': 4.5,
    'EQ.46': 4.5,
    'EQ.47': 4.5,
    'EQ.48': 4.5,
    'EQ.49': 4.5,
    'EQ.01': 4.5,
    'EQ.02': 3,
    'EQ.16': 5,
    'EQ.17': 6,
    'EQ.18': 7,
    'EQ.23': 4,
    'EQ.24': 5,
  };
  function indicatorConversion(value, amount) {
    if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(amount) || amount < 0)
      return null;
    const result = value * amount;
    return Number.isFinite(result) ? result : null;
  }
  function renderIndicatorCrossRate(panel, rec, currency) {
    panel.dataset.displayType = 'cross_rate_reference';
    const flow = E('div', null, 'official-flow');
    flow.append(
      E('span', 'JPY/EUR'),
      E('span', '÷ ' + currency + '/EUR'),
      E('span', '= JPY/' + currency),
    );
    panel.append(flow);
    const graph = E('div', null, 'official-compare');
    const valid = rec.unitMatch && rec.periodMatch && !rec.partial;
    for (const amount of [1, 10, 100]) {
      const row = E('div', null, 'official-compare-row');
      const value = valid ? indicatorConversion(rec.value, amount) : null;
      row.append(
        E('strong', amount + ' ' + currency),
        E('b', value === null ? '未確認' : fmt(value) + ' 円'),
      );
      const track = E('div', null, 'official-compare-track');
      if (value !== null) {
        const fill = E('span');
        fill.style.width = amount + '%';
        track.append(fill);
      }
      row.append(track);
      graph.append(row);
    }
    panel.append(graph);
    const note = '同一原典日の参考換算。取引価格・手数料・実際の受取額ではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorMagnitudeFilter(panel, threshold) {
    panel.dataset.displayType = 'magnitude_filter';
    const graph = E('div', null, 'official-deviation');
    graph.append(E('strong', '抽出対象：M ' + threshold + ' 以上'));
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(E('span', 'M 0'), E('span', 'M 8'));
    const track = E('div', null, 'official-compare-track');
    const fill = E('span');
    fill.style.marginLeft = (threshold / 8) * 100 + '%';
    fill.style.width = ((8 - threshold) / 8) * 100 + '%';
    track.append(fill);
    graph.append(labels, track);
    panel.append(graph);
    const note = '抽出条件の模式図。0～8は図示範囲であり、地震規模の限界ではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorPressureRefs = {
    'UP.01': [925, 925],
    'UP.02': [850, 850],
    'UP.03': [700, 700],
    'UP.04': [500, 500],
    'UP.05': [300, 300],
    'UP.08': [850, 850],
    'UP.09': [700, 700],
    'UP.10': [500, 500],
    'UP.11': [850, 850],
    'UP.12': [700, 700],
    'UP.13': [500, 500],
    'UP.14': [300, 300],
    'UP.15': [850, 850],
    'UP.16': [850, 850],
    'UP.17': [700, 700],
    'UP.18': [500, 500],
    'UP.19': [300, 300],
    'UP.20': [300, 300],
    'UP.06': [850, 850],
    'UP.07': [850, 850],
    'UP.34': [700, 700],
    'UP.35': [500, 500],
    'UP.43': [925, 925],
    'UP.31': [850, 500],
    'UP.33': [925, 850],
    'UP.32': [850, 500],
    'UP.44': [700, 500],
    'UP.45': [850, 700],
    'UP.38': [925, 925],
    'UP.39': [300, 300],
    'UP.40': [925, 925],
    'UP.41': [700, 700],
    'UP.42': [500, 500],
    'UP.46': [925, 925],
    'UP.47': [850, 850],
    'UP.48': [700, 700],
    'UP.49': [500, 500],
    'UP.50': [300, 300],
    'UP.51': [925, 925],
    'UP.52': [850, 850],
    'UP.53': [700, 700],
    'UP.54': [500, 500],
    'UP.55': [300, 300],
    'UP.56': [850, 850],
    'UP.57': [700, 700],
    'UP.58': [500, 500],
    'UP.59': [300, 300],
    'UP.23': [1000, 500],
    'UP.21': [700, 700],
    'UP.22': [500, 500],
    'UP.36': [850, 850],
    'UP.37': [700, 700],
  };
  function indicatorPressurePosition(value) {
    if (!Number.isFinite(value) || value < 300 || value > 1000) return null;
    return 20 + ((value - 300) / 700) * 210;
  }
  function renderIndicatorPressure(panel, definition) {
    panel.dataset.displayType = 'pressure_reference';
    const [first, second] = definition;
    const label = first === second ? first + ' hPa面' : first + '–' + second + ' hPa層';
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 250');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '250');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label + 'の気圧座標');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
      if (value) node.textContent = value;
      svg.append(node);
    };
    add('rect', { x: 95, y: 20, width: 140, height: 210, fill: '#83b9dd', opacity: 0.15 });
    const y = indicatorPressurePosition;
    const top = Math.min(y(first), y(second));
    const height = Math.abs(y(first) - y(second));
    if (height > 0) {
      add('rect', { x: 95, y: top, width: 140, height, fill: '#2876a9', opacity: 0.35 });
    }
    for (const tick of [300, 500, 700, 850, 925, 1000]) {
      const selected = tick === first || tick === second;
      const color = selected ? '#2876a9' : 'currentColor';
      add('line', {
        x1: 95,
        x2: 235,
        y1: y(tick),
        y2: y(tick),
        stroke: color,
        'stroke-width': selected ? 4 : 1,
        opacity: selected ? 1 : 0.35,
      });
      const attrs = { x: 85, y: y(tick) + 4, fill: 'currentColor', 'text-anchor': 'end' };
      add('text', { ...attrs, 'font-size': 12 }, tick + ' hPa');
    }
    panel.append(E('strong', label), svg);
    const note = '気圧座標の定義図。実際の高度は気温・気圧分布で変化します。';
    panel.append(E('small', note, 'official-meta'));
    const caution = '地表より下になる気圧面もあります。現在値の適否は判定しません。';
    panel.append(E('small', caution, 'official-meta'));
  }
  const indicatorWaveRefs = {
    'SEA.11': 'period',
    'SEA.13': 'height',
    'SEA.14': 'period',
    'SEA.22': 'height',
    'SEA.23': 'height',
    'SEA.24': 'period',
    'SEA.25': 'period',
    'SEA.26': 'period',
    'SEA.27': 'period',
    'SEA.28': 'height',
    'SEA.50': 'period',
    'SEA.52': 'height',
    'SEA.53': 'period',
  };
  const indicatorTideRefs = {
    'SEA.01': 'high',
    'SEA.02': 'high',
    'SEA.03': 'low',
    'SEA.04': 'low',
    'SEA.05': 'range',
    'SEA.07': 'predicted',
    'SEA.08': 'observed',
  };
  const indicatorQuantileRefs = {
    'RIV.17': 'median',
    'RIV.18': 'iqr',
    'RIV.19': 'median',
    'RIV.20': 'iqr',
    'RIV.21': 'median',
    'RIV.22': 'iqr',
    'RIV.23': 'median',
    'RIV.24': 'iqr',
  };
  function indicatorConceptSvg(panel, label) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 150');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '150');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    panel.append(svg);
    return (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
      if (value) node.textContent = value;
      svg.append(node);
    };
  }
  function renderIndicatorWave(panel, kind) {
    panel.dataset.displayType = 'wave_reference';
    const height = kind === 'height';
    const label = height ? '波高 H（m）' : '周期 T（s）';
    const add = indicatorConceptSvg(panel, label);
    add('path', {
      d: 'M 15 80 Q 45 10 75 80 T 135 80 T 195 80 T 255 80',
      stroke: '#2876a9',
      fill: 'none',
      'stroke-width': 3,
    });
    const line = height
      ? { x1: 105, x2: 105, y1: 45, y2: 115 }
      : { x1: 45, x2: 165, y1: 128, y2: 128 };
    add('line', { ...line, stroke: 'currentColor', 'stroke-width': 2 });
    const attrs = { x: height ? 110 : 90, y: height ? 80 : 145, fill: 'currentColor' };
    add('text', { ...attrs, 'font-size': 12 }, height ? 'H' : 'T');
    const note = height
      ? '模式図：山と谷の高さの差。波高統計量は個別の波高と区別します。'
      : '模式図：固定地点での繰り返し時間。平均周期とピーク周期は異なります。';
    panel.append(E('strong', label), E('small', note, 'official-meta'));
  }
  function renderIndicatorTide(panel, kind) {
    panel.dataset.displayType = 'tide_reference';
    const labels = {
      high: '満潮',
      low: '干潮',
      range: '日内潮位差',
      predicted: '推算潮位',
      observed: '実測潮位',
    };
    const add = indicatorConceptSvg(panel, labels[kind] + 'の模式図');
    add('path', {
      d: 'M 15 80 Q 45 10 75 80 T 135 80 T 195 80 T 255 80',
      stroke: '#2876a9',
      fill: 'none',
      'stroke-width': 3,
      'stroke-dasharray': kind === 'predicted' ? '6 4' : 'none',
    });
    const point = kind === 'high' ? [45, 45] : kind === 'low' ? [105, 115] : null;
    if (point) add('circle', { cx: point[0], cy: point[1], r: 6, fill: '#2876a9' });
    if (kind === 'range') {
      add('line', { x1: 265, x2: 265, y1: 45, y2: 115, stroke: 'currentColor' });
    }
    add('text', { x: 18, y: 143, fill: 'currentColor', 'font-size': 12 }, '時刻 →');
    panel.append(E('strong', labels[kind]));
    const note = '模式図（実測・予報値ではない）。実際の時刻・潮位・基準面は原典で確認。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorQuantile(panel, kind) {
    panel.dataset.displayType = 'quantile_reference';
    const graph = E('div', null, 'official-deviation');
    const labels = E('div', null, 'official-deviation-labels');
    for (const p of [0, 25, 50, 75, 100]) labels.append(E('span', p + '%'));
    const track = E('div', null, 'official-compare-track');
    const fill = E('span');
    fill.style.marginLeft = kind === 'median' ? '49.5%' : '25%';
    fill.style.width = kind === 'median' ? '1%' : '50%';
    track.append(fill);
    graph.append(labels, track);
    const title = kind === 'median' ? '中央値 Q50' : '四分位範囲 Q75 − Q25';
    panel.append(E('strong', title), graph);
    const note = '順位の模式図。流量軸ではなく、予報の確率・実測値・信頼区間でもない。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorShareRefs = {
    'WAT.01': ['基礎的飲料水サービス利用人口', '全人口'],
    'WAT.02': ['安全に管理された飲料水サービス利用人口', '全人口'],
    'WAT.03': ['基礎的衛生設備利用人口', '全人口'],
    'WAT.04': ['安全に管理された衛生設備利用人口', '全人口'],
    'WAT.05': ['農業用淡水取水量', '総淡水取水量'],
    'WAT.06': ['生活用淡水取水量', '総淡水取水量'],
    'WAT.07': ['工業用淡水取水量', '総淡水取水量'],
    'SOC.17': ['65歳以上人口', '全人口'],
    'SOC.20': ['都市人口', '全人口'],
    'SOC.22': ['失業者', '労働力人口'],
    'SOC.26': ['インターネット利用者', '全人口'],
    'SOC.33': ['0～14歳人口', '全人口'],
    'SOC.36': ['DPT接種済み対象児', '12～23か月児'],
    'SOC.37': ['麻疹ワクチン接種済み対象児', '12～23か月児'],
    'SOC.38': ['家計自己負担医療支出', '経常医療支出'],
    'SOC.43': ['国内一般政府医療支出', '経常医療支出'],
    'SOC.45': ['現在たばこを使用する成人', '対象成人'],
    'URB.03': ['最大都市人口', '全都市人口'],
    'URB.04': ['標高5m未満の陸地面積', '総陸地面積'],
    'IND.05': ['ハイテク製品輸出額', '製造品輸出額'],
    'PWR.21': ['再エネ最終消費', '最終エネルギー消費'],
    'PWR.22': ['電力利用可能人口', '全人口'],
    'PWR.23': ['石炭発電量', '総発電量'],
    'PWR.24': ['天然ガス発電量', '総発電量'],
    'PWR.25': ['原子力発電量', '総発電量'],
    'PWR.26': ['水力発電量', '総発電量'],
    'PWR.27': ['水力を除く再エネ発電量', '総発電量'],
    'PWR.31': ['化石燃料エネルギー消費', '総エネルギー消費'],
    'PWR.33': ['クリーン調理燃料・技術利用人口', '全人口'],
    'PWR.34': ['再エネ発電量', '総発電量'],
    'AGR.01': ['森林面積', '陸地面積'],
    'AGR.02': ['農用地面積', '陸地面積'],
    'AGR.03': ['耕地面積', '陸地面積'],
    'AGR.05': ['灌漑農地面積', '農用地面積'],
    'AGR.14': ['永年作物栽培地面積', '陸地面積'],
    'ENV.02': ['陸域保護区面積', '総陸地面積'],
    'ENV.03': ['海洋保護区面積', '領海面積'],
    'ENV.10': ['旧指針超過曝露人口', '全人口'],
    'LAB.01': ['労働力人口', '15歳以上人口'],
    'LAB.02': ['女性労働力人口', '15歳以上女性人口'],
    'LAB.03': ['男性労働力人口', '15歳以上男性人口'],
    'LAB.04': ['15～24歳失業者', '15～24歳労働力人口'],
    'LAB.05': ['農業就業者', '全就業者'],
    'LAB.06': ['工業就業者', '全就業者'],
    'LAB.07': ['サービス業就業者', '全就業者'],
    'LAB.08': ['15歳以上就業者', '15歳以上人口'],
    'LAB.10': ['脆弱な就業形態の就業者', '全就業者'],
    'TRD.05': ['食料輸出額', '商品輸出額'],
    'TRD.06': ['食料輸入額', '商品輸入額'],
    'TRD.07': ['燃料輸出額', '商品輸出額'],
    'TRD.08': ['燃料輸入額', '商品輸入額'],
    'TRD.09': ['工業製品輸出額', '商品輸出額'],
    'WX.21': ['1mm以上の降水が生じる確率', '確率の全体'],
    'WX.30': ['対象高度層の雲量', '対象領域'],
    'WX.31': ['対象高度層の雲量', '対象領域'],
    'WX.32': ['対象高度層の雲量', '対象領域'],
  };
  const indicatorRatioRefs = {
    'WAT.08': ['淡水取水量', '環境流量を除いた利用可能淡水資源', '%'],
    'WAT.12': ['淡水取水量', '国内再生可能淡水資源', '%'],
    'WAT.09': ['実質GDP（2015年米ドル）', '総淡水取水量', '2015 USD/m³'],
    'WAT.10': ['国内再生可能淡水資源量', '人口', 'm³/人'],
    'FIN.26': ['名目GDP（米ドル）', '人口', 'USD/人'],
    'FIN.30': ['総固定資本形成', 'GDP', '%'],
    'FIN.31': ['国内総貯蓄', 'GDP', '%'],
    'FIN.32': ['財・サービス輸出額', 'GDP', '%'],
    'FIN.33': ['財・サービス輸入額', 'GDP', '%'],
    'FIN.34': ['経常収支', 'GDP', '%'],
    'FIN.35': ['直接投資純流入額', 'GDP', '%'],
    'FIN.36': ['研究開発支出', 'GDP', '%'],
    'FIN.38': ['中央政府債務残高', 'GDP', '%'],
    'FIN.40': ['家計・対家計民間非営利団体最終消費支出', 'GDP', '%'],
    'FIN.42': ['GNI（アトラス方式）', '人口', 'USD/人'],
    'FIN.44': ['一般政府最終消費支出', 'GDP', '%'],
    'FIN.45': ['民間部門向け国内信用', 'GDP', '%'],
    'FIN.46': ['国内上場企業時価総額', 'GDP', '%'],
    'FIN.47': ['税収', 'GDP', '%'],
    'FIN.48': ['贈与を除く歳入', 'GDP', '%'],
    'FIN.49': ['財・サービス輸出額－輸入額', 'GDP', '%'],
    'FIN.50': ['直接投資純流出額', 'GDP', '%'],
    'IND.01': ['製造業付加価値', 'GDP', '%'],
    'IND.02': ['工業（建設含む）付加価値', 'GDP', '%'],
    'IND.03': ['サービス業付加価値', 'GDP', '%'],
    'IND.04': ['農林水産業付加価値', 'GDP', '%'],
    'SOC.25': ['経常医療支出', 'GDP', '%'],
    'SOC.31': ['65歳以上人口', '15～64歳人口', '%'],
    'SOC.32': ['0～14歳人口', '15～64歳人口', '%'],
    'SOC.42': ['経常医療支出（米ドル）', '人口', 'USD/人'],
    'RES.01': ['天然資源総レント', 'GDP', '%'],
    'RES.02': ['石油レント', 'GDP', '%'],
    'RES.03': ['天然ガスレント', 'GDP', '%'],
    'RES.04': ['石炭レント', 'GDP', '%'],
    'RES.05': ['鉱物レント', 'GDP', '%'],
    'RES.06': ['森林レント', 'GDP', '%'],
    'RES.07': ['天然資源減耗額', 'GNI', '%'],
    'RES.08': ['エネルギー資源減耗額', 'GNI', '%'],
    'RES.09': ['森林純減耗額', 'GNI', '%'],
    'RES.10': ['調整後純貯蓄（粒子状物質排出被害含む）', 'GNI', '%'],
    'URB.01': ['人口', '陸地面積', '人/km²'],
    'PWR.28': ['送配電損失量', '電力出力量', '%'],
    'PWR.32': ['純エネルギー輸入量', 'エネルギー使用量', '%'],
    'SOL.04': ['散乱日射量', '全天日射量', '%'],
    'AIR.23': ['PM2.5質量濃度', 'PM10質量濃度', '%'],
    'SOC.23': ['医師数 × 1,000', '人口', '人/千人'],
    'SOC.24': ['病床数 × 1,000', '人口', '床/千人'],
    'SOC.28': ['出生数 × 1,000', '年央人口', '人/千人'],
    'SOC.29': ['死亡数 × 1,000', '年央人口', '人/千人'],
    'SOC.41': ['看護師・助産師数 × 1,000', '人口', '人/千人'],
    'SOC.35': ['乳児死亡の確率 × 1,000', '1（確率の全体）', '人/千出生'],
    'SOC.40': ['妊産婦死亡数 × 100,000', '出生数', '人/10万出生'],
    'ICT.01': ['携帯電話契約数 × 100', '人口', '契約/百人'],
    'ICT.02': ['固定電話契約数 × 100', '人口', '契約/百人'],
    'ICT.03': ['固定ブロードバンド契約数 × 100', '人口', '契約/百人'],
    'ICT.04': ['安全なインターネットサーバー数 × 1,000,000', '人口', '台/百万人'],
    'SCI.01': ['研究者数（FTE） × 1,000,000', '人口', '人/百万人'],
    'SCI.02': ['研究開発技術者数 × 1,000,000', '人口', '人/百万人'],
    'EDU.01': ['初等教育全就学者', '公式初等就学年齢人口', '%'],
    'EDU.02': ['中等教育全就学者', '公式中等就学年齢人口', '%'],
    'EDU.03': ['高等教育全就学者', '公式高等就学年齢人口', '%'],
    'EDU.04': ['政府教育支出', 'GDP', '%'],
    'PWR.29': ['電力消費量', '人口', 'kWh/人'],
    'PWR.30': ['一次エネルギー消費', '2021年PPP GDP', 'MJ/2021 PPP USD'],
    'PWR.35': ['エネルギー消費（石油換算）', '人口', 'kg石油換算/人'],
    'AGR.04': ['穀物収穫量', '穀物収穫面積', 'kg/ha'],
    'AGR.06': ['肥料消費量', '耕地面積', 'kg/ha'],
    'AGR.15': ['肥料消費量', '肥料生産量', '%'],
    'EDU.06': ['初等教育児童数', '初等教育教員数', '人/教員'],
    'LAB.09': ['GDP（2021年PPP）', '就業者数', '2021国際ドル/人'],
    'ENV.04': ['CO₂排出量（LULUCF除外）', '人口', 't CO₂e/人'],
    'TRD.03': ['サービス貿易額', 'GDP', '%'],
  };
  const indicatorBaseRefs = {
    'AGR.07': ['2014～2016年', 100],
    'AGR.08': ['2014～2016年', 100],
    'AGR.09': ['2014～2016年', 100],
    'TRD.04': ['2015年', 100],
  };
  const indicatorGasRefs = {
    'GHG.01': ['CO₂', 'ppm', 6],
    'GHG.02': ['CH₄', 'ppb', 9],
    'GHG.03': ['N₂O', 'ppb', 9],
    'GHG.04': ['SF₆', 'ppt', 12],
  };
  const indicatorDurationRefs = {
    'WX.40': ['降水量 0.1mm以上', 24],
    'WX.43': ['気温 0℃未満', 24],
    'WX.47': ['相対湿度 90%以上', 24],
    'WX.60': ['全雲量 10%以下', 24],
    'WX.61': ['風速 0.5m/s未満', 24],
  };
  const indicatorSolarRefs = {
    'SOL.01': 'normal',
    'SOL.02': 'tilted',
    'SOL.03': 'top',
    'SOL.05': 'horizontal',
    'SOL.06': 'tilted',
    'WX.25': 'horizontal',
    'WX.26': 'normal',
    'WX.27': 'diffuse',
  };
  function indicatorBoundedValue(rec, max) {
    return (
      rec.unitMatch &&
      rec.periodMatch !== false &&
      !rec.partial &&
      Number.isFinite(rec.value) &&
      rec.value >= 0 &&
      rec.value <= max
    );
  }
  function renderIndicatorShare(panel, rec, definition) {
    panel.dataset.displayType = 'share_reference';
    const [part, total] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', part), E('span', '÷ ' + total), E('span', '× 100'));
    panel.append(flow);
    const valid = indicatorBoundedValue(rec, 100);
    const track = E('div', null, 'official-compare-track');
    if (valid) {
      const fill = E('span');
      fill.style.width = rec.value + '%';
      track.append(fill);
    }
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(E('span', '0%'), E('span', '50%'), E('span', '100%'));
    panel.append(track, labels);
    const note = valid
      ? '選択値の割合表示。原典の対象範囲・分母の一致は未監査。'
      : '単位・品質・範囲を確認できないため値の位置表示なし。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorRatio(panel, definition) {
    panel.dataset.displayType = 'ratio_reference';
    const [numerator, denominator, unit] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', numerator), E('span', '÷ ' + denominator));
    if (unit === '%') flow.append(E('span', '× 100'));
    panel.append(flow, E('strong', '単位：' + unit));
    const note = '算出構造の図。分母ゼロ・対象期間・単位換算を確認。上限100%とは限りません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorBase(panel, definition) {
    panel.dataset.displayType = 'index_reference';
    const [period, base] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(
      E('span', '基準期間：' + period),
      E('span', '基準指数：' + base),
      E('span', '選択期間の指数'),
    );
    panel.append(flow);
    const note = '基準100の定義図。実額・実数量や増減率と同一ではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorGas(panel, definition) {
    panel.dataset.displayType = 'concentration_reference';
    const [gas, unit, exponent] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(
      E('span', gas + 'の混合比'),
      E('span', '1 ' + unit),
      E('span', '1 / 10^' + exponent),
    );
    panel.append(flow);
    const note = 'モル分率の単位の関係。質量濃度や排出量とは異なります。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorDuration(panel, rec, definition) {
    panel.dataset.displayType = 'duration_reference';
    const [condition, max] = definition;
    panel.append(E('strong', '抽出条件：' + condition));
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(E('span', '0 h'), E('span', '12 h'), E('span', '24 h'));
    const track = E('div', null, 'official-compare-track');
    if (indicatorBoundedValue(rec, max)) {
      const fill = E('span');
      fill.style.width = (rec.value / max) * 100 + '%';
      track.append(fill);
    }
    panel.append(track, labels);
    const note = '対象時刻数の参照尺度。実際の連続継続時間とは区別します。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorSolar(panel, kind) {
    panel.dataset.displayType = 'solar_geometry';
    const labels = {
      normal: '直達法線方向',
      tilted: '南向き30°傾斜面',
      top: '大気上端水平面',
      horizontal: '地表水平面',
      diffuse: '散乱日射',
    };
    const add = indicatorConceptSvg(panel, labels[kind]);
    add('circle', { cx: 45, cy: 25, r: 12, fill: '#d9a343' });
    const surface = kind === 'tilted' ? 'M 100 125 L 220 55' : 'M 85 125 H 245';
    add('path', { d: surface, fill: 'none', stroke: 'currentColor', 'stroke-width': 3 });
    if (kind === 'top') {
      add('path', { d: 'M 85 135 H 245', stroke: '#638ebb', 'stroke-dasharray': '4 4' });
    }
    if (kind === 'normal') {
      add('path', { d: 'M 120 110 L 165 50', stroke: '#638ebb', 'stroke-width': 4 });
    }
    const rays =
      kind === 'diffuse'
        ? ['M 45 45 L 105 75 L 130 125', 'M 65 50 L 190 125']
        : ['M 55 38 L 150 109.25', 'M 75 32 L 170 103.25'];
    for (const d of rays) {
      add('path', { d, fill: 'none', stroke: '#d9a343', 'stroke-width': 2 });
    }
    panel.append(E('strong', labels[kind]));
    const note = '入射面・放射成分の模式図。日射量と日射照度は区別します。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorDirectionRefs = {
    'WX.18': '風向（吹いてくる方向）',
    'SEA.12': '波向（原典の方位規約を確認）',
    'SEA.42': '風浪波向（円平均）',
    'SEA.43': 'うねり波向（円平均）',
    'SEA.51': '波向（円平均）',
    'SEA.19': '海流方向（流れる方向）',
    'SEA.56': '海流方向（速度加重円平均）',
  };
  const indicatorGridPowerRefs = {
    'PWR.01': ['需要電力', 'MW'],
    'PWR.02': ['日最大需要', 'MW'],
    'PWR.03': ['日電力量', 'MWh'],
    'PWR.04': ['需要予測', 'MW'],
    'PWR.05': ['供給力', 'MW'],
    'PWR.08': ['太陽光発電出力', 'MW'],
    'PWR.09': ['風力発電出力', 'MW'],
    'PWR.10': ['一般水力発電出力', 'MW'],
    'PWR.11': ['火力発電出力', 'MW'],
    'PWR.12': ['原子力発電出力', 'MW'],
    'PWR.13': ['バイオマス発電出力', 'MW'],
    'PWR.14': ['揚水発電出力', 'MW'],
    'PWR.15': ['揚水動力（消費側）', 'MW'],
  };
  function renderIndicatorDirection(panel, label) {
    panel.dataset.displayType = 'direction_reference';
    const add = indicatorConceptSvg(panel, label + '・方位の模式図');
    add('circle', { cx: 140, cy: 75, r: 48, fill: 'none', stroke: 'currentColor' });
    add('path', { d: 'M 140 27 V 123 M 92 75 H 188', stroke: 'currentColor' });
    for (const [x, y, name] of [
      [140, 18, '北 0°'],
      [220, 79, '東 90°'],
      [140, 145, '南 180°'],
      [53, 79, '西 270°'],
    ]) {
      add('text', { x, y, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 }, name);
    }
    panel.append(E('strong', label));
    panel.append(
      E(
        'small',
        '方位の参照図。0°と360°は同方向。原典の向き・座標・集計規約が未監査のため現在方向は描画しない。',
        'official-meta',
      ),
    );
  }
  function renderIndicatorGridPower(panel, definition) {
    panel.dataset.displayType = 'grid_power_reference';
    const [label, unit] = definition;
    const add = indicatorConceptSvg(panel, label + '・電力時間関係の模式図');
    add('path', { d: 'M 30 15 V 125 H 255', fill: 'none', stroke: 'currentColor' });
    if (unit === 'MWh') {
      add('path', {
        d: 'M 30 125 V 95 L 90 65 L 150 82 L 210 40 L 250 65 V 125 Z',
        fill: '#638ebb',
        opacity: 0.35,
      });
    }
    add('path', {
      d: 'M 30 95 L 90 65 L 150 82 L 210 40 L 250 65',
      fill: 'none',
      stroke: '#638ebb',
      'stroke-width': 3,
    });
    add('text', { x: 4, y: 12, fill: 'currentColor', 'font-size': 10 }, 'MW');
    add('text', { x: 230, y: 142, fill: 'currentColor', 'font-size': 10 }, '時間');
    panel.append(E('strong', label + '（' + unit + '）'));
    const note =
      unit === 'MWh' ? '電力量は電力の時間積分（面積）。' : '電力は単位時間当たりのエネルギー。';
    panel.append(E('small', note + ' 曲線は説明用で実測・予測の値ではない。', 'official-meta'));
  }
  const indicatorScienceRefs = {
    'WX.10': 'dew',
    'WX.48': 'dew',
    'WX.36': 'vpd',
    'WX.37': 'vpd',
    'WX.41': 'wet',
    'WX.42': 'wet',
    'WX.07': 'range',
    'WX.12': 'station',
    'WX.13': 'seaPressure',
    'WX.58': 'seaPressure',
    'WX.59': 'seaPressure',
    'WX.51': 'rain3',
    'WX.52': 'rain6',
    'WX.24': 'sunshine',
    'AIR.28': 'uv',
    'AST.01': 'sunHorizon',
    'AST.02': 'sunHorizon',
    'AST.17': 'moonHorizon',
    'AST.18': 'moonHorizon',
    'AST.03': 'transit',
    'AST.19': 'transit',
    'AST.25': 'newMoon',
    'AST.26': 'fullMoon',
    'AST.27': 'season',
    'AST.23': 'moonDistance',
    'AST.24': 'sunDistance',
    'SEA.44': 'seaLow',
    'SEA.45': 'seaHigh',
    'SEA.46': 'seaRange',
    'SEA.47': 'inversePressure',
    'SEA.48': 'steepness',
    'RIV.03': 'flow',
    'RIV.10': 'flow',
    'RIV.08': 'storage',
    'RIV.09': 'storageRate',
    'RIV.06': 'lakeLevel',
    'SW.05': 'flareMplus',
    'SW.35': 'flareC',
    'SW.36': 'flareM',
    'SW.37': 'flareX',
    'SW.11': 'dynamic',
    'SW.26': 'dynamic',
    'SW.20': 'tec',
    'GLB.01': 'stationMax',
    'GLB.02': 'stationMin',
    'GLB.03': 'gridMax',
    'GLB.04': 'gridMin',
    'GLB.05': 'gridMean',
    'GLB.06': 'pointMax',
    'GLB.07': 'pointMin',
    'GLB.08': 'pointMean',
  };
  const indicatorScienceDefinitions = {
    dew: [
      '露点：冷却して飽和に達する温度',
      '気温と露点が一致する飽和状態',
      '実際の冷却過程・日集計値の一致は未監査。',
    ],
    vpd: ['飽和水蒸気圧', '実際の水蒸気圧', 'VPD = 飽和水蒸気圧 − 実際の水蒸気圧（kPa）'],
    wet: ['乾球温度', '湿球温度', '蒸発冷却による温度差。WBGTとは異なる。'],
    range: ['日最高気温', '日最低気温', '日較差 = 最高 − 最低（同じ地点・日界）'],
    station: ['観測地点の高度', '現地気圧', '測定地点の気圧。海面への更正値ではない。'],
    seaPressure: [
      '観測地点の高度',
      '海面更正気圧',
      '海面高度への換算。更正方法・標高・気温を確認。',
    ],
    rain3: ['3時間の積算窓', '窓ごとの積算量の最大', '固定窓か移動窓か、日界・欠測を確認。'],
    rain6: ['6時間の積算窓', '窓ごとの積算量の最大', '固定窓か移動窓か、日界・欠測を確認。'],
    sunshine: [
      '直達日射強度 120 W/m²以上',
      '該当する時間の合計',
      '日照時間は可照時間や全天日射量と異なる。',
    ],
    uv: ['UV指数 6以上', '該当する観測・モデル時刻数', '連続曝露時間とは限らない。'],
    sunHorizon: ['太陽上辺', '視地平線・水平線', '地平大気差・標高・観測地点・時刻系を確認。'],
    moonHorizon: ['月の中心', '視地平線・水平線', '月出入の暦定義。太陽上辺の定義とは異なる。'],
    transit: ['天体中心', '観測地点の子午線', '時計の正午と必ずしも一致しない。'],
    newMoon: [
      '朔：視黄経差 0°',
      '太陽と月は同じ黄経方向',
      '黄経差の模式図。食の発生を意味しない。',
    ],
    fullMoon: [
      '望：視黄経差 180°',
      '太陽と月は反対の黄経方向',
      '黄経差の模式図。食の発生を意味しない。',
    ],
    season: [
      '太陽視黄経を15°ずつ区分',
      '春分0°・夏至90°・秋分180°・冬至270°',
      '年別時刻は該当年の暦で確認。',
    ],
    moonDistance: ['地球と月', '距離（km）', '地心・観測者基準、光行時間補正を区別。'],
    sunDistance: ['地球と太陽', '距離（AU）', '模式図は実際の距離・大きさの比ではない。'],
    seaLow: ['海面高度の日最低値', '全球平均海面基準', 'モデル値。潮位表・観測基準面と区別。'],
    seaHigh: ['海面高度の日最高値', '全球平均海面基準', 'モデル値。潮位表・観測基準面と区別。'],
    seaRange: ['海面高度の日最高値', '海面高度の日最低値', '日較差 = 同一系列の最高 − 最低。'],
    inversePressure: [
      '気圧上昇・低下',
      '逆気圧効果による海面変化',
      '全海面高度の変化と区別。平衡状態の模式図。',
    ],
    steepness: ['波高 H', '波長 L', '波形勾配 H/L。深海近似と周期の条件を確認。'],
    flow: ['河川・放流断面', '断面を通過する水量 / 時間', 'Q = 断面積 × 断面平均流速（m³/s）'],
    storage: ['ダム貯水量 V', '水面下の体積（m³）', '水位からの体積換算はダム固有。'],
    storageRate: [
      'ダム貯水量',
      '対象期の基準貯水容量',
      '貯水率 = 貯水量 ÷ 基準容量 × 100。分母は要確認。',
    ],
    lakeLevel: ['湖の水面', '基準面からの高さ（m）', '6時の水位。貯水量とは異なる。'],
    flareMplus: ['M級以上', 'ピーク ≥ 10⁻⁵ W/m²', '件数の集計対象。放射照度の値・危険度とは別。'],
    flareC: ['C級', '10⁻⁶ ≤ ピーク < 10⁻⁵ W/m²', '件数の集計対象。GOES軟X線0.1–0.8 nm。'],
    flareM: ['M級', '10⁻⁵ ≤ ピーク < 10⁻⁴ W/m²', '件数の集計対象。GOES軟X線0.1–0.8 nm。'],
    flareX: ['X級', 'ピーク ≥ 10⁻⁴ W/m²', '件数の集計対象。GOES軟X線0.1–0.8 nm。'],
    dynamic: ['質量密度 ρ', '流速 v', '太陽風動圧 P = ρv²。陽子のみか全質量かを確認。'],
    tec: ['電波経路', '経路上の電子密度の積分', '1 TECU = 10¹⁶ 電子/m²。鉛直・斜めTECを区別。'],
    stationMax: [
      '利用可能な観測所',
      '日最高値の最大',
      '観測網の極値であって地球の真の極値とは限らない。',
    ],
    stationMin: [
      '利用可能な観測所',
      '日最低値の最小',
      '観測網の極値であって地球の真の極値とは限らない。',
    ],
    gridMax: ['モデル・解析格子', '日最高値の最大', '格子解像度・日界・欠測条件を確認。'],
    gridMin: ['モデル・解析格子', '日最低値の最小', '格子解像度・日界・欠測条件を確認。'],
    gridMean: [
      'モデル・解析格子',
      '面積加重平均',
      '単純な格子平均とは区別。面積重みと日界を確認。',
    ],
    pointMax: ['指定地点の日内値', '日最高気温', '観測所・日界・測定条件を確認。'],
    pointMin: ['指定地点の日内値', '日最低気温', '観測所・日界・測定条件を確認。'],
    pointMean: ['指定地点の日内値', '日平均気温', '平均の定義・時間間隔・日界を確認。'],
  };
  function renderIndicatorScience(panel, kind) {
    panel.dataset.displayType = 'science_reference';
    const [first, second, note] = indicatorScienceDefinitions[kind];
    const add = indicatorConceptSvg(panel, first + '・' + second + 'の模式図');
    const blue = '#638ebb';
    const gold = '#d9a343';
    const line = (d, color = 'currentColor') =>
      add('path', { d, stroke: color, fill: 'none', 'stroke-width': 2 });
    const dot = (cx, cy, r, fill) => add('circle', { cx, cy, r, fill });
    const label = (x, y, value) =>
      add('text', { x, y, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'middle' }, value);
    if (['dew', 'vpd', 'wet', 'range', 'seaRange'].includes(kind)) {
      line('M 45 120 H 235');
      line('M 75 105 V 80 H 205 V 105', blue);
      dot(75, 105, 5, blue);
      dot(205, 105, 5, gold);
      label(140, 69, '差・比較');
      if (kind === 'dew') label(140, 35, '冷却 → 飽和');
      if (kind === 'vpd') label(140, 35, '水蒸気圧の差');
      if (kind === 'wet') label(140, 35, '蒸発冷却');
    } else if (['station', 'seaPressure', 'seaLow', 'seaHigh', 'lakeLevel'].includes(kind)) {
      line('M 20 122 H 260', blue);
      line('M 20 110 L 85 65 L 150 110 L 260 110');
      const level = kind === 'seaLow' ? 105 : kind === 'seaHigh' ? 50 : 70;
      line('M 185 122 V ' + level, gold);
      line('M 165 ' + level + ' H 205', gold);
      label(230, 138, '基準面');
      if (kind === 'station' || kind === 'seaPressure') label(80, 53, '観測点');
    } else if (['rain3', 'rain6', 'sunshine', 'uv'].includes(kind)) {
      const hours = kind === 'rain3' ? 3 : kind === 'rain6' ? 6 : 4;
      for (let i = 0; i < 12; i += 1) {
        const selected = i >= 3 && i < 3 + hours;
        add('rect', {
          x: 20 + i * 20,
          y: 65,
          width: 17,
          height: 35,
          fill: selected ? blue : '#a7afb8',
        });
      }
      label(140, 45, kind === 'rain3' ? '3時間窓' : kind === 'rain6' ? '6時間窓' : '条件該当枠');
      label(140, 127, '時系列の模式図（実際の時刻数ではない）');
    } else if (['sunHorizon', 'moonHorizon', 'transit'].includes(kind)) {
      line('M 20 110 H 260', blue);
      line('M 35 110 Q 140 -15 245 110');
      line('M 140 35 V 125', gold);
      if (kind === 'transit') dot(140, 48, 12, gold);
      else dot(55, kind === 'sunHorizon' ? 122 : 110, 12, gold);
      label(140, 140, kind === 'transit' ? '子午線' : '視地平線');
    } else if (['newMoon', 'fullMoon', 'moonDistance', 'sunDistance'].includes(kind)) {
      dot(140, 75, 15, blue);
      label(140, 105, '地球');
      const isFull = kind === 'fullMoon';
      if (kind !== 'moonDistance') {
        dot(35, 75, 22, gold);
        label(35, 115, '太陽');
      }
      if (kind !== 'sunDistance') {
        const moonX = isFull || kind === 'moonDistance' ? 230 : 88;
        dot(moonX, 75, 9, '#9ca3af');
        label(moonX, 115, '月');
      }
      line(kind === 'moonDistance' ? 'M 158 75 H 218' : 'M 60 75 H 122', blue);
    } else if (kind === 'season') {
      add('circle', { cx: 140, cy: 75, r: 50, fill: 'none', stroke: 'currentColor' });
      for (let i = 0; i < 24; i += 1) {
        const theta = (i * Math.PI) / 12;
        dot(140 + 50 * Math.cos(theta), 75 - 50 * Math.sin(theta), i % 6 === 0 ? 4 : 2, gold);
      }
      label(220, 79, '0°');
      label(140, 15, '90°');
      label(60, 79, '180°');
      label(140, 143, '270°');
    } else if (kind === 'steepness') {
      line('M 20 75 Q 50 15 80 75 T 140 75 T 200 75 T 260 75', blue);
      line('M 50 30 H 170 M 50 25 V 35 M 170 25 V 35', gold);
      label(110, 20, 'L');
      line('M 170 45 H 245 M 230 105 H 245 M 245 45 V 105', gold);
      label(258, 78, 'H');
    } else if (kind === 'inversePressure') {
      line('M 20 90 H 260', blue);
      line('M 20 70 Q 75 65 140 95 T 260 70', blue);
      line('M 140 20 V 60 L 135 53 M 140 60 L 145 53', gold);
      label(140, 15, '気圧');
    } else if (['flow', 'storage', 'storageRate'].includes(kind)) {
      add('path', { d: 'M 25 65 H 170 V 120 H 25 Z', fill: blue, opacity: 0.25 });
      line('M 25 65 H 170 V 120 H 25');
      line('M 25 120 H 255');
      if (kind === 'flow') {
        line('M 55 85 H 225 L 215 78 M 225 85 L 215 92', blue);
        label(140, 50, '流れ・断面');
      } else {
        line('M 170 35 V 120', gold);
        label(95, 95, '貯水体積');
      }
    } else if (kind.startsWith('flare')) {
      const classes = ['C', 'M', 'X'];
      for (const [i, name] of classes.entries()) {
        const selected = kind === 'flareMplus' ? i >= 1 : kind === 'flare' + name;
        add('rect', {
          x: 30 + i * 73,
          y: 63,
          width: 70,
          height: 32,
          fill: selected ? gold : '#a7afb8',
        });
        label(65 + i * 73, 83, name);
      }
      label(30, 113, '10⁻⁶');
      label(103, 113, '10⁻⁵');
      label(176, 113, '10⁻⁴');
      label(140, 140, 'ピーク放射照度 W/m²（対数区分）');
    } else if (kind === 'dynamic' || kind === 'tec') {
      for (let i = 0; i < 8; i += 1) {
        dot(35 + (i % 4) * 60, 45 + Math.floor(i / 4) * 45, 4, blue);
      }
      line('M 20 72 H 260 L 250 65 M 260 72 L 250 79', gold);
      label(140, 130, kind === 'tec' ? '電子密度の経路積分' : '粒子密度と流速');
    } else if (kind.startsWith('grid') || kind.startsWith('station')) {
      for (let i = 0; i < 12; i += 1) {
        const x = 48 + (i % 4) * 60;
        const y = 42 + Math.floor(i / 4) * 34;
        const chosen = kind.endsWith('Max') ? i === 5 : kind.endsWith('Min') ? i === 9 : true;
        if (kind.startsWith('grid')) {
          add('rect', {
            x: x - 21,
            y: y - 12,
            width: 42,
            height: 24,
            fill: chosen ? blue : '#a7afb8',
            opacity: 0.8,
          });
        } else {
          dot(x, y, chosen ? 8 : 4, chosen ? gold : blue);
        }
      }
      label(140, 145, kind.endsWith('Mean') ? '面積加重' : '選択集合の極値');
    } else {
      line('M 20 120 H 260 M 20 15 V 120');
      line('M 20 95 L 80 45 L 140 65 L 200 105 L 260 80', blue);
      if (kind.endsWith('Max')) dot(80, 45, 5, gold);
      else if (kind.endsWith('Min')) dot(200, 105, 5, gold);
      else line('M 20 76 H 260', gold);
      label(140, 140, '同一地点の時間系列（模式）');
    }
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', first), E('span', second));
    panel.append(flow, E('small', note + ' 図は説明用で、実測・予測値ではない。', 'official-meta'));
  }
  const indicatorProcessRefs = {
    'WX.03': ['normal', '気温', '対応する日・月の平年値'],
    'WX.19': ['normal', '降水量', '対応期間の平年値'],
    'WX.22': ['normal', '降雪量', '対応期間の平年値'],
    'WX.23': ['normal', '積雪深', '対応期間の平年値'],
    'WX.17': ['gust', '瞬間風速・突風', '10分平均風速とは別'],
    'WX.62': ['gust', '瞬間風速の集計値', '10分平均風速とは別'],
    'WX.38': ['evapo', '地表からの蒸発＋植物の蒸散', '実際の水分供給に依存'],
    'WX.39': ['evapo', '基準面の蒸発散 ET₀', '十分な水分のある基準面'],
    'WX.04': ['mean', '時別気温', '正時の観測値・日平均との区別'],
    'WX.11': ['gas', '水蒸気圧 e', '水蒸気の分圧（hPa）'],
    'WX.09': ['gas', '絶対湿度', '水蒸気質量 / 空気体積（g/m³）'],
    'WX.49': ['rain', '大規模降水成分', 'モデルの雲過程'],
    'WX.50': ['rain', '対流性降水成分', 'モデルの対流過程'],
    'UP.24': ['freeze', '0℃高度', '気温鉛直分布との交点'],
    'UP.25': ['cape', 'CAPE', '正の浮力の鉛直積分（J/kg）'],
    'UP.26': ['cin', 'CIN', '負の浮力の積分・絶対量の規約'],
    'UP.27': ['lcl', 'LCL', '持ち上げた気塊が飽和する高さ'],
    'UP.28': ['lfc', 'LFC', '気塊が自由対流を開始する高さ'],
    'UP.29': ['el', 'EL', '正浮力層の上端の平衡高度'],
    'UP.30': ['column', '可降水量', '気柱水蒸気を液体水に換算した深さ'],
    'PWR.06': ['ratio', '需要電力 ÷ 供給力 × 100', '使用率と予備率は別'],
    'PWR.18': ['ratio', '対象再エネ出力 ÷ 対象総出力 × 100', '分母・電源範囲は要照合'],
    'SW.32': ['ratio', '南向きBzの該当時間 ÷ 対象時間 × 100', '有効標本・集計窓の定義は要照合'],
    'SEA.15': ['surface', '海面水温', '海面付近の温度'],
    'SEA.37': ['surface', '海面水温の日最低', 'モデル格子の日内最低'],
    'SEA.38': ['surface', '海面水温の日最高', 'モデル格子の日内最高'],
    'SEA.54': ['surface', '海面水温の日平均', 'モデル格子の日内平均'],
    'SEA.17': ['gas', '海水塩分', '実用塩分と絶対塩分の区別'],
    'SEA.18': ['vector', '海流速度', '水平速度の大きさ'],
    'SEA.39': ['vector', '海流速度の日最大', '速度の最大と最大成分は異なる'],
    'SEA.55': ['vector', '海流速度の日平均', '速度の平均と平均ベクトルは異なる'],
    'SEA.06': ['tidePhase', '潮回り', '新月・満月前後と上弦・下弦前後'],
    'EQ.05': ['eventsMax', '世界最大マグニチュード', '対象イベント集合の最大M'],
    'EQ.06': ['eventsMax', '国内最大マグニチュード', '国内の対象イベント集合の最大M'],
    'EQ.08': ['quakeDepth', '最大規模イベントの深さ', '震源から地表までの鉛直距離'],
    'EQ.09': ['quakeEpicenter', '最大規模イベントの震央', '震源の地表投影'],
    'EQ.22': ['median', '震源深さの中央値', 'M4.5以上の対象集合を深さ順に並べる'],
    'EQ.03': ['events', '国内有感地震数', '震度1以上の観測がある対象地震'],
    'EQ.04': ['events', '近畿有感地震数', '地域条件と震度1以上を照合'],
    'EQ.07': ['intensity', '震度', '0・1・2・3・4・5弱・5強・6弱・6強・7'],
    'EQ.10': ['longPeriod', '長周期地震動階級', '1・2・3・4（通常震度とは別）'],
    'SW.06': ['speed', '太陽風速度', '距離 / 時間（km/s）'],
    'SW.07': ['density', '太陽風密度', '単位体積当たり粒子数'],
    'SW.08': ['thermal', '太陽風温度', '粒子の熱運動に対応する温度'],
    'SW.09': ['vector', '惑星間磁場強度', '磁場ベクトルの大きさ'],
    'SW.21': ['speed', '太陽風速度 早朝平均', '対象窓の速度の平均'],
    'SW.22': ['speed', '太陽風速度 早朝最大', '対象窓の速度の最大'],
    'SW.23': ['density', '陽子密度 早朝平均', '対象窓の粒子数密度の平均'],
    'SW.24': ['density', '陽子密度 早朝最大', '対象窓の粒子数密度の最大'],
    'SW.25': ['thermal', '陽子温度 早朝平均', '対象窓の温度の平均'],
    'SW.27': ['vector', '磁場Bt 早朝平均', '磁場の大きさの平均'],
    'SW.28': ['vector', '磁場Bt 早朝最大', '磁場の大きさの最大'],
    'SW.01': ['sunspot', '太陽黒点数', '黒点・群を用いる指数の定義を確認'],
    'SW.02': ['radio', 'F10.7太陽電波フラックス', '波長10.7cmの電波フラックス'],
    'SW.33': ['sunspot', '黒点総面積', '太陽半球の百万分の一単位'],
    'SW.34': ['sunspot', '新活動領域数', '新規領域の同定・重複排除'],
    'SW.19': ['flux', '電子フラックス', '面積・時間・立体角とエネルギー条件'],
    'AIR.13': ['optical', 'エアロゾル光学的厚さ', '550nm・大気全層の光学量'],
    'AIR.22': ['optical', '光学的厚さの日最大', '同一系列の日内最大'],
    'AIR.24': ['gas', 'CO₂モデル混合比', 'ppm：百万分率'],
    'AIR.25': ['gas', 'CH₄モデル質量濃度', 'μg/m³：単位体積当たり質量'],
    'FIN.07': ['fx', '1 USD', 'JPY（円/USD）'],
    'FIN.08': ['fx', '1 EUR', 'JPY（円/EUR）'],
    'FIN.09': ['fx', '1 EUR', 'USD（USD/EUR）'],
    'FIN.10': ['fx', '1 GBP', 'JPY（円/GBP）'],
    'FIN.11': ['bond', '残存期間10年', '年率利回り（%）'],
    'FIN.14': ['commodity', 'WTI原油', 'USD / バレル'],
    'FIN.15': ['commodity', 'ブレント原油', 'USD / バレル'],
    'FIN.16': ['commodity', 'Henry Hub天然ガス', 'USD / MMBtu'],
    'IND.07': ['transport', '航空貨物重量 × 輸送距離', '百万トンkm'],
    'IND.08': ['container', '20フィートコンテナ相当', '1 TEU、40フィート相当は2 TEU'],
    'IND.09': ['rail', '鉄道路線延長', '複線の線路総延長とは別'],
    'IND.10': ['transport', '鉄道旅客人数 × 輸送距離', '百万人km'],
    'IND.11': ['transport', '鉄道貨物重量 × 輸送距離', '百万トンkm'],
    'SOC.39': ['ratio', '結核の推定新規・再発症例 ÷ 人口 × 100,000', '人口10万人当たり'],
    'SOC.44': ['ratio', '純アルコール消費量 ÷ 15歳以上人口', 'L/人・推計定義を確認'],
    'SOC.46': ['ratio', '自殺死亡の推計率', '人口10万人当たり・年齢標準化の定義を確認'],
    'ENV.05': ['co2e', 'CH₄排出量 × GWP', 'Mt CO₂e、AR5・LULUCF除外'],
    'ENV.06': ['co2e', 'N₂O排出量 × GWP', 'Mt CO₂e、AR5・LULUCF除外'],
    'WAT.11': ['water', '国内再生可能淡水資源量', '年間の十億m³'],
    'RIV.16': ['water', '全国年間淡水取水量', '年間の十億m³、個別河川流量ではない'],
    'RIV.04': ['basin', '日吉ダム流域平均日雨量', '流域の面積平均'],
    'RIV.05': ['basin', '桂川上流・京北の日降水量', '観測局の地点雨量'],
    'RIV.11': ['surface', '淀川水温（枚方大橋）', '採水地点・時刻の水温'],
  };
  function renderIndicatorProcess(panel, definition) {
    panel.dataset.displayType = 'process_reference';
    const [kind, name, detail] = definition;
    const add = indicatorConceptSvg(panel, name + '・' + detail + 'の模式図');
    const blue = '#638ebb';
    const gold = '#d9a343';
    const line = (d, color = 'currentColor') =>
      add('path', { d, stroke: color, fill: 'none', 'stroke-width': 2 });
    const dot = (cx, cy, r, fill) => add('circle', { cx, cy, r, fill });
    const label = (x, y, value) =>
      add('text', { x, y, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'middle' }, value);
    const rect = (x, y, width, height, fill) =>
      add('rect', { x, y, width, height, fill, opacity: 0.7 });
    if (kind === 'normal') {
      for (let i = 0; i < 30; i += 1) {
        rect(14 + i * 8.4, 58, 6, 22, blue);
      }
      label(30, 45, '1991');
      label(249, 45, '2020');
      line('M 14 94 H 264');
      label(140, 112, '30年間の基準期間');
    } else if (kind === 'gust' || kind === 'mean') {
      line('M 25 15 V 125 H 260');
      line('M 25 94 L 60 80 L 95 92 L 130 38 L 165 83 L 200 75 L 260 93', blue);
      line('M 25 80 H 260', gold);
      label(215, 68, '平均の例');
      label(130, 25, '時系列値の例');
      label(236, 140, '時間');
    } else if (kind === 'evapo') {
      rect(25, 99, 230, 20, '#8b765e');
      line('M 140 99 V 42 M 140 73 L 108 54 M 140 65 L 170 45', '#559969');
      line('M 62 95 V 40 L 56 49 M 62 40 L 68 49', blue);
      line('M 190 68 V 20 L 184 29 M 190 20 L 196 29', blue);
      label(62, 27, '蒸発');
      label(206, 15, '蒸散');
    } else if (kind === 'rain') {
      line('M 25 112 H 255');
      add('ellipse', { cx: 140, cy: 42, rx: 85, ry: 22, fill: '#a7afb8' });
      for (let i = 0; i < 7; i += 1) {
        line('M ' + (65 + i * 25) + ' 70 l -7 30', blue);
      }
      if (name.includes('対流')) line('M 140 110 V 35 L 135 44 M 140 35 L 145 44', gold);
      label(140, 140, 'モデル降水成分');
    } else if (kind === 'freeze') {
      line('M 140 12 V 126 M 35 126 H 255');
      line('M 210 126 L 140 74 L 75 15', blue);
      dot(140, 74, 5, gold);
      label(140, 140, '0℃');
      label(199, 68, '交差高度');
    } else if (kind === 'cape' || kind === 'cin' || kind === 'lfc' || kind === 'el') {
      line('M 140 15 V 128 M 30 128 H 250');
      const buoyancy = 'M 112 125 Q 90 104 140 86 Q 220 60 140 24';
      if (kind === 'cape') {
        add('path', { d: 'M 140 86 Q 220 60 140 24 Z', fill: gold, opacity: 0.35 });
      }
      if (kind === 'cin') {
        add('path', { d: 'M 140 125 H 112 Q 90 104 140 86 Z', fill: blue, opacity: 0.35 });
      }
      line(buoyancy, blue);
      dot(140, kind === 'el' ? 24 : 86, 4, gold);
      label(175, 23, 'EL');
      label(175, 90, 'LFC');
      label(30, 20, '高度 z');
      label(56, 140, '負浮力 B');
      label(214, 140, '正浮力 B');
    } else if (kind === 'lcl') {
      line('M 90 120 L 140 40 L 205 40');
      line('M 140 40 H 250', blue);
      dot(140, 40, 6, gold);
      label(177, 28, '飽和');
      label(90, 138, '持ち上げ');
    } else if (kind === 'column' || kind === 'optical') {
      rect(100, 20, 80, 105, '#c4dbe8');
      for (let i = 0; i < 9; i += 1) {
        dot(115 + (i % 3) * 25, 35 + Math.floor(i / 3) * 30, 4, blue);
      }
      line('M 140 15 V 132', gold);
      label(140, 145, kind === 'column' ? '気柱の積分' : '光路の積分');
    } else if (kind === 'surface' || kind === 'water' || kind === 'basin') {
      rect(20, 72, 240, 48, blue);
      line('M 20 72 H 260', blue);
      if (kind === 'surface') {
        dot(140, 77, 6, gold);
        label(140, 58, '対象水面・採水点');
      } else if (kind === 'basin') {
        line('M 20 72 L 80 27 L 140 72 L 200 27 L 260 72');
        label(140, 18, '地点・流域の区別');
      } else {
        label(140, 100, '対象期間の水量');
      }
    } else if (kind === 'vector' || kind === 'speed') {
      line('M 42 118 H 245 M 42 118 V 20');
      line('M 42 118 L 212 42 L 198 42 M 212 42 L 202 55', blue);
      line('M 212 42 V 118 H 42', gold);
      label(145, 65, '大きさ');
      label(140, 139, '成分と大きさを区別');
    } else if (kind === 'tidePhase') {
      dot(25, 75, 17, gold);
      dot(140, 75, 12, blue);
      for (const [x, y] of [
        [95, 75],
        [185, 75],
        [140, 30],
        [140, 120],
      ]) {
        dot(x, y, 7, '#a7afb8');
      }
      label(140, 145, '朔・望と上弦・下弦の方向');
    } else if (kind === 'quakeDepth' || kind === 'quakeEpicenter') {
      line('M 15 40 H 265');
      line('M 140 40 V 112', blue);
      dot(140, 40, 5, gold);
      dot(140, 112, 6, blue);
      label(185, 32, '震央');
      label(185, 115, '震源');
      label(100, 78, '深さ');
    } else if (kind === 'intensity' || kind === 'longPeriod') {
      const levels =
        kind === 'intensity'
          ? ['0', '1', '2', '3', '4', '5弱', '5強', '6弱', '6強', '7']
          : ['1', '2', '3', '4'];
      const width = 240 / levels.length;
      for (const [i, level] of levels.entries()) {
        rect(20 + i * width, 58, width - 2, 34, blue);
        label(20 + (i + 0.5) * width, 109, level);
      }
      label(140, 39, '公式の順序尺度・自動判定なし');
    } else if (kind === 'events' || kind === 'eventsMax' || kind === 'median') {
      for (let i = 0; i < 7; i += 1) {
        const selected = kind === 'eventsMax' ? i === 6 : kind === 'median' ? i === 3 : true;
        dot(25 + i * 38, 75, selected ? 8 : 5, selected ? gold : blue);
      }
      label(
        140,
        45,
        kind === 'median' ? '順序の中央' : kind === 'eventsMax' ? '最大' : '対象事象を数える',
      );
      const order = kind === 'events' ? '対象事象の集合' : '値の昇順（模式図）';
      label(140, 115, order);
    } else if (kind === 'sunspot' || kind === 'radio') {
      dot(125, 75, 53, gold);
      if (kind === 'sunspot') {
        dot(103, 55, 6, '#5f5143');
        dot(148, 91, 8, '#5f5143');
        dot(157, 66, 4, '#5f5143');
      } else {
        line('M 180 75 Q 198 45 216 75 T 252 75', blue);
      }
      label(140, 145, kind === 'radio' ? '電波観測' : '太陽面の模式図');
    } else if (kind === 'density' || kind === 'thermal' || kind === 'gas' || kind === 'flux') {
      line('M 45 30 H 235 V 120 H 45 Z');
      for (let i = 0; i < 12; i += 1) {
        const x = 65 + (i % 4) * 48;
        const y = 45 + Math.floor(i / 4) * 29;
        dot(x, y, 4, blue);
        if (kind === 'thermal') line('M ' + x + ' ' + y + ' l 11 -7', gold);
      }
      if (kind === 'flux') line('M 15 75 H 260 L 250 69 M 260 75 L 250 81', gold);
      label(140, 140, kind === 'thermal' ? '熱運動' : '対象粒子・体積');
    } else if (kind === 'rail' || kind === 'transport' || kind === 'container') {
      if (kind === 'container') {
        rect(25, 45, 70, 36, blue);
        rect(120, 45, 140, 36, gold);
        label(60, 104, '1 TEU');
        label(190, 104, '2 TEU');
      } else {
        line('M 30 90 H 250', blue);
        dot(30, 90, 6, gold);
        dot(250, 90, 6, gold);
        label(140, 73, '輸送・路線距離');
        label(140, 112, kind === 'rail' ? '路線延長' : '人数・重量 × 距離');
      }
    } else if (kind === 'bond') {
      line('M 30 76 H 250', blue);
      dot(30, 76, 5, gold);
      dot(250, 76, 5, gold);
      label(30, 100, '現在');
      label(250, 100, '10年');
      label(140, 55, '残存期間');
    } else if (kind === 'fx' || kind === 'commodity' || kind === 'co2e' || kind === 'ratio') {
      const left =
        kind === 'fx'
          ? '基準通貨'
          : kind === 'co2e'
            ? '排出質量'
            : kind === 'ratio'
              ? '分子'
              : '商品単位';
      const right =
        kind === 'fx'
          ? '相手通貨'
          : kind === 'co2e'
            ? 'CO₂換算量'
            : kind === 'ratio'
              ? '分母'
              : '価格';
      rect(20, 50, 95, 40, blue);
      rect(165, 50, 95, 40, gold);
      label(67, 74, left);
      label(212, 74, right);
      line('M 119 70 H 160 L 153 64 M 160 70 L 153 76');
    }
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', name), E('span', detail));
    panel.append(flow, E('small', '定義・集計の模式図。実測・予測値ではない。', 'official-meta'));
  }
  const indicatorFinalRefs = {
    'EQ.14': [
      'alert',
      '噴火警戒レベル',
      '1・2・3・4・5',
      '火山ごとの公式発表。レベルを観測値から推定しない。',
    ],
    'AIR.11': [
      'sample',
      '非メタン炭化水素',
      '6時→9時',
      '3時間平均の指針。ppmCと他の濃度単位を区別。',
    ],
    'SEA.20': [
      'waterTest',
      '溶存酸素 DO',
      '水中の酸素濃度 mg/L',
      '水域類型・測定層により基準が異なる。',
    ],
    'SOC.47': [
      'target',
      '非感染性疾患の早期死亡',
      '基準年→2030年',
      '3分の1削減目標。対象年齢・死因・基準年を確認。',
    ],
    'BIO.01': ['tree', '開花', '5～6輪の開花', '標本木の初該当日。'],
    'BIO.02': ['tree', '満開', '約80%以上の花が開花', '標本木の初該当日。'],
    'BIO.03': ['tree', '黄葉', '葉の大部分が黄色', '標本木の観測日。'],
    'BIO.04': ['tree', '紅葉', '葉の大部分が紅色', '標本木の観測日。'],
    'BIO.05': ['tree', '落葉', '約80%の葉が落葉', '標本木の観測日。'],
    'SOC.16': ['people', '人口', '年央人口', '対象地域の居住者の推計。'],
    'SOC.18': [
      'life',
      '合計特殊出生率',
      '年齢別出生率の合計',
      '当該年の出生率が継続する仮定の指標。',
    ],
    'SOC.19': ['life', '平均寿命', '出生時→生涯', '当該年の年齢別死亡率を仮定する生命表指標。'],
    'AGR.13': ['field', '穀物収穫面積', 'ha', '収穫面積と耕地面積は異なる。'],
    'IND.06': ['travel', '航空旅客数', '輸送した旅客数', '路線距離との積ではない。'],
    'SCI.03': ['document', '居住者特許出願', '出願件数', '登録件数とは異なる。'],
    'SCI.04': ['document', '非居住者特許出願', '出願件数', '登録件数とは異なる。'],
    'SCI.05': ['document', '居住者意匠出願', '意匠数', '出願書類数と意匠数は異なり得る。'],
    'SCI.06': ['document', '非居住者意匠出願', '意匠数', '出願書類数と意匠数は異なり得る。'],
    'SCI.07': ['document', '科学技術論文', '対象誌の掲載記事数', '収録範囲・年を確認。'],
    'AGR.10': ['field', '穀物生産量', '収穫重量 t', '面積・単収とは別の量。'],
    'AGR.11': ['fish', '漁獲生産', '捕獲による生産量 t', '養殖生産とは区別。'],
    'AGR.12': ['fish', '養殖生産', '養殖による生産量 t', '漁獲生産とは区別。'],
    'FIN.37': ['economy', '名目GDP', '国内の付加価値', '当年価格・米ドル。実質GDPではない。'],
    'FIN.39': ['economy', '外貨準備等', '金を含む準備資産', '残高と期間中の増減を区別。'],
    'FIN.41': ['economy', 'GNI', 'GDP＋海外との純第一次所得', '当年価格・米ドル。'],
    'TRD.01': ['trade', '商品輸出', '国内→海外', 'サービス輸出を含むとは限らない。'],
    'TRD.02': ['trade', '商品輸入', '海外→国内', 'サービス輸入を含むとは限らない。'],
    'IND.12': ['travel', '航空便出発数', '登録航空会社の出発回数', '旅客人数ではない。'],
    'ENV.07': ['species', '絶滅危惧鳥類', '対象種数', '個体数と区別。'],
    'ENV.08': ['species', '絶滅危惧哺乳類', '対象種数', '個体数と区別。'],
    'ENV.09': ['species', '絶滅危惧魚類', '対象種数', '個体数と区別。'],
    'EDU.05': ['people', '初等教育教員数', '教員人数', '児童数・教員当たり児童数とは異なる。'],
    'PWR.19': [
      'market',
      'JEPX関西エリア価格',
      '関西エリアの約定価格',
      '対象コマ・単位・日集計方法を確認。',
    ],
    'PWR.20': ['market', 'JEPXシステム価格', 'システムプライス', 'エリア価格と区別。'],
    'WX.34': ['comfort', '体感温度', '気温・湿度・風・日射', 'モデルの推定値。実測気温と異なる。'],
    'WX.53': ['comfort', '体感温度 日最低', '日内の推定値の最低', '集計期間・モデル式を確認。'],
    'WX.54': ['comfort', '体感温度 日最高', '日内の推定値の最高', '集計期間・モデル式を確認。'],
    'WX.35': ['weather', 'WMO天気コード', '天気分類', '順序尺度や危険度として扱わない。'],
    'FIN.01': ['index', '日経平均', '選定225銘柄の株価平均型指数', '算出方法・除数を確認。'],
    'FIN.22': [
      'indexChange',
      '日経平均前営業日比',
      '当日と前営業日の差',
      'ポイント差と変化率を区別。',
    ],
    'FIN.02': ['index', 'TOPIX', '市場ベンチマーク', '対象銘柄・算出法を確認。'],
    'FIN.03': ['index', '東証グロース250指数', '対象銘柄の指数', '基準時点・算出法を確認。'],
    'FIN.13': ['index', 'VIX', '予想変動性の指数', '方向の予測・実現変動率とは異なる。'],
    'AIR.05': ['particle', '一酸化窒素 NO', 'NOの濃度', 'NO₂・NOxと区別。'],
    'AIR.27': ['particle', 'ダストモデル濃度', '日最大の質量濃度', '粒径・高度・モデルを確認。'],
    'EQ.11': [
      'alert',
      '津波情報',
      '警報・注意報・観測情報',
      '発表区分と実測値を区別。公式情報を優先。',
    ],
    'EQ.12': ['alert', '噴火情報', '火山観測報など', '公式発表の内容と時刻を確認。'],
    'EQ.13': ['volcano', '火山性地震数', '対象火山の観測事象数', '件数のみで噴火を予測しない。'],
    'EQ.15': ['rotation', '地球自転 LOD', '一日の長さ・基準との差', 'ms表示の参照値・符号を確認。'],
    'AST.29': ['sky', '惑星可視情報', '観測地点・時刻・地平線', '明るさ・離角・天候などにも依存。'],
    'SW.38': ['flareArea', '光学フレア S級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SW.39': ['flareArea', '光学フレア 1級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SW.40': ['flareArea', '光学フレア 2級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SW.41': ['flareArea', '光学フレア 3級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SOC.01': ['sentinel', 'インフルエンザ', '週単位の定点報告', '全数把握ではない。'],
    'SOC.02': ['sentinel', '新型コロナ', '週単位の定点報告', '全数把握ではない。'],
    'SOC.03': ['sentinel', '感染性胃腸炎', '週単位の定点報告', '全数把握ではない。'],
    'SOC.04': ['event', '熱中症救急搬送', '搬送人員', '発症者全体の人数ではない。'],
    'SOC.05': ['event', '食中毒発表', '事件・患者の統計', '件数と患者数を区別。'],
    'SOC.06': ['event', '交通事故公表', '死傷を伴う道路交通事故', '公表条件と事象重複を確認。'],
    'SOC.07': ['event', '火災公表', '火災の公表統計', '件数と被害規模は別。'],
    'FIN.04': ['index', 'NYダウ', '代表的30銘柄の株価加重指数', '時価総額加重指数とは別。'],
    'FIN.05': ['index', 'NASDAQ総合', 'NASDAQ上場株式の総合指数', '対象銘柄と算出法を確認。'],
    'FIN.06': ['index', 'S&P500', '米国大型株の代表指数', '対象銘柄と算出法を確認。'],
    'AST.30': ['sky', '流星群活動予定', '活動期間・極大時期', '観測地・月明かり・天候を確認。'],
    'AIR.06': [
      'particle',
      '窒素酸化物 NOx',
      'NO・NO₂などの対象成分',
      '原典の合算方法・単位を確認。',
    ],
    'AIR.12': ['particle', '黄砂濃度', '地表付近の解析・予測濃度', 'ライダー消散係数とは別。'],
    'AIR.15': [
      'radiation',
      '空間放射線量率',
      '測定器・時間当たりの線量',
      '測定高さ・単位・平均条件を確認。',
    ],
    'RIV.12': ['waterTest', '濁度', '水中粒子による光学的濁り', '測定法と単位を確認。'],
    'RIV.14': [
      'conductivity',
      '電気伝導率',
      '電極間の電気伝導',
      '温度補償・セル定数・単位を確認。',
    ],
    'FIN.17': ['metal', '金価格', '国際ベンチマーク', '通貨・重量単位・現物/先物を確認。'],
    'FIN.18': ['metal', '銀価格', '国際ベンチマーク', '通貨・重量単位・現物/先物を確認。'],
    'FIN.19': ['metal', '銅価格', '金属価格ベンチマーク', '現金価格・先物・重量単位を確認。'],
    'FIN.24': ['calendar', '経済指標発表予定', '予定日時', '実際の発表・対象期間と区別。'],
    'FIN.25': ['calendar', '経済指標発表値', '発表日時・対象期間', '改定値・速報値を区別。'],
    'BIO.06': ['pollen', 'スギ花粉', '対象樹種の花粉', '捕集法・単位・地点を確認。'],
    'BIO.07': ['pollen', 'ヒノキ花粉', '対象樹種の花粉', '捕集法・単位・地点を確認。'],
    'BIO.10': ['frost', '霜観測', '表面の氷晶', '気温が氷点下であることと区別。'],
    'BIO.11': ['species', 'セミ初鳴', '対象種の初鳴日', '観測地・継続観測の有無を確認。'],
    'BIO.12': ['species', '渡り鳥観察', '対象種・観察日時', '調査努力量・観察条件を確認。'],
    'BIO.13': ['species', '野鳥種数', '確認された異なる種の数', '個体数と区別。'],
    'BIO.14': ['species', '昆虫観察', '対象種・観察日時', '調査範囲・同定を確認。'],
    'SOC.08': ['network', '停電情報', '配電設備・供給先', '公表範囲と復旧・更新を確認。'],
    'SOC.09': ['network', '断水情報', '配水設備・供給先', '計画断水と突発断水を区別。'],
    'SOC.10': ['network', '鉄道運行障害', '路線・運行情報', '対象事業者と公表条件を確認。'],
    'SOC.12': ['document', '大阪市行政発表', '公表資料件数', '更新と新規発表を区別。'],
    'SOC.13': ['document', '吹田市行政発表', '公表資料件数', '更新と新規発表を区別。'],
    'SOC.15': ['calendar', '法令公布・施行', '公布日→施行日', '同日とは限らない。個別法令を確認。'],
    'AST.28': ['calendar', '七十二候', '伝統暦の季節区分', '実際の生物季節観測とは別。'],
    'FIN.20': [
      'market',
      'ビットコイン円',
      'BTC/JPYの取引所価格',
      '現物・CFD・時刻・取引所を確認。',
    ],
    'FIN.21': [
      'market',
      'イーサリアム円',
      'ETH/JPYの取引所価格',
      '現物・CFD・時刻・取引所を確認。',
    ],
    'BIO.08': [
      'degreeDays',
      '積算気温',
      '対象日の日平均気温の積算',
      '起算日・負温度の扱いを確認。',
    ],
    'BIO.09': [
      'degreeDays',
      '有効積算温度',
      '発育零点を差し引く積算',
      '種・発育段階・上限・積算規約を確認。',
    ],
    'SOC.11': ['travel', '航空運航障害', '対象便の遅延・欠航等', '航空会社の情報・時刻を確認。'],
    'SOC.14': ['document', '科学技術ニュース', '対象媒体の記事', '研究成果全体の件数ではない。'],
    'BIO.15': [
      'memo',
      '季節観察メモ',
      '日時・場所・対象・内容・記録者',
      '本人の一次記録。未記録は欠測。公式統計ではない。',
    ],
  };
  function renderIndicatorFinal(panel, definition) {
    const [kind, name, subject, note] = definition;
    panel.dataset.displayType = kind === 'memo' ? 'personal_observation' : 'specific_reference';
    const add = indicatorConceptSvg(panel, name + 'の定義模式図');
    const blue = '#638ebb';
    const gold = '#d9a343';
    const green = '#659d75';
    const line = (d, color = 'currentColor') =>
      add('path', { d, stroke: color, fill: 'none', 'stroke-width': 2 });
    const dot = (cx, cy, r, fill) => add('circle', { cx, cy, r, fill });
    const label = (x, y, value) =>
      add('text', { x, y, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'middle' }, value);
    const rect = (x, y, width, height, fill) =>
      add('rect', { x, y, width, height, fill, opacity: 0.7 });
    const arrow = (x, y) => line('M ' + x + ' ' + y + ' h 40 l -7 -6 m 7 6 l -7 6', blue);
    if (kind === 'tree' || kind === 'pollen' || kind === 'field') {
      line('M 140 125 V 40 M 140 85 L 75 50 M 140 80 L 205 45', green);
      const fall = name === '落葉';
      const bloom = name === '開花' || name === '満開';
      const color =
        name === '紅葉' ? '#c97862' : name === '黄葉' ? gold : bloom ? '#d59ab4' : green;
      for (let i = 0; i < 10; i += 1) {
        const x = 70 + (i % 5) * 35;
        const y = fall && i < 8 ? 118 - (i % 2) * 12 : 40 + Math.floor(i / 5) * 25;
        const fill = name === '開花' && i >= 5 ? green : color;
        dot(x, y, 8, fill);
      }
      if (bloom || fall) label(140, 15, '状態の模式図・個数判定不可');
      if (kind === 'pollen') {
        for (let i = 0; i < 7; i += 1) dot(35 + i * 35, 110, 2, gold);
      }
      label(140, 144, '対象植物・観察条件');
    } else if (kind === 'species' && /鳥類|渡り鳥|野鳥/.test(name)) {
      for (const x of [65, 140, 215]) {
        line('M ' + (x - 26) + ' 64 Q ' + (x - 14) + ' 43 ' + x + ' 69', blue);
        line('M ' + x + ' 69 Q ' + (x + 14) + ' 43 ' + (x + 26) + ' 64', blue);
        dot(x, 69, 3, gold);
      }
      label(140, 115, '鳥類・観察対象種');
    } else if (kind === 'species' && name.includes('哺乳類')) {
      for (const x of [65, 140, 215]) {
        add('ellipse', { cx: x, cy: 72, rx: 20, ry: 11, fill: green });
        dot(x + 21, 65, 8, green);
        line('M ' + (x - 12) + ' 81 v 18 m 24 -18 v 18', green);
      }
      label(140, 115, '哺乳類・対象種');
    } else if (kind === 'species' && /セミ|昆虫/.test(name)) {
      add('ellipse', { cx: 140, cy: 77, rx: 10, ry: 31, fill: green });
      add('ellipse', { cx: 115, cy: 78, rx: 22, ry: 10, fill: blue, opacity: 0.5 });
      add('ellipse', { cx: 165, cy: 78, rx: 22, ry: 10, fill: blue, opacity: 0.5 });
      dot(140, 40, 8, green);
      line('M 136 34 l -9 -12 m 17 12 l 9 -12', green);
      for (const y of [63, 77, 91]) {
        line('M 130 ' + y + ' l -17 12 m 37 -12 l 17 12', green);
      }
      label(140, 135, '昆虫・観察対象');
    } else if (kind === 'fish' || kind === 'species') {
      for (let i = 0; i < 3; i += 1) {
        const x = 45 + i * 95;
        add('ellipse', { cx: x, cy: 70, rx: 22, ry: 12, fill: blue });
        line('M ' + (x + 20) + ' 70 l 13 -11 v 22 z', blue);
      }
      label(140, 115, kind === 'fish' ? '生産対象・重量' : '種と個体数を区別');
    } else if (kind === 'people' || kind === 'sentinel' || kind === 'life') {
      for (let i = 0; i < 5; i += 1) {
        const x = 40 + i * 50;
        dot(x, 48, 7, blue);
        line('M ' + x + ' 56 v 28 m -10 -18 h 20 m -10 18 l -8 15 m 8 -15 l 8 15');
      }
      if (kind === 'sentinel') {
        line('M 15 20 H 115 V 108 H 15 Z', gold);
        label(140, 132, '対象定点・週集計');
      } else {
        label(140, 132, kind === 'life' ? '年齢別率に基づく推計' : '対象集団');
      }
    } else if (kind === 'alert' || kind === 'event' || kind === 'document' || kind === 'memo') {
      for (let i = 0; i < 3; i += 1) {
        const x = 25 + i * 90;
        line('M ' + x + ' 28 h 50 v 80 h -50 z');
        line('M ' + (x + 8) + ' 48 h 34 m -34 13 h 34 m -34 13 h 25', blue);
      }
      if (name === '噴火警戒レベル') {
        label(140, 126, '1 → 2 → 3 → 4 → 5（公式発表）');
      } else if (kind === 'memo') {
        label(140, 126, '日時・場所 → 観察対象 → 記録');
      } else {
        label(140, 126, '対象資料・事象・公表条件');
      }
    } else if (kind === 'sample' || kind === 'calendar') {
      line('M 25 70 H 255');
      for (let i = 0; i < 4; i += 1) dot(35 + i * 70, 70, 5, blue);
      if (kind === 'sample') {
        line('M 35 47 H 245', gold);
        label(35, 99, '6時');
        label(245, 99, '9時');
        label(140, 36, '3時間平均');
      } else {
        label(35, 99, '対象期間');
        label(245, 99, '公表・予定等');
        label(140, 36, '時刻の定義を区別');
      }
    } else if (kind === 'waterTest' || kind === 'conductivity' || kind === 'particle') {
      line('M 55 30 V 120 H 225 V 30');
      if (kind !== 'particle') rect(56, 65, 168, 54, blue);
      for (let i = 0; i < 8; i += 1) {
        dot(75 + (i % 4) * 42, 76 + Math.floor(i / 4) * 24, 3, gold);
      }
      if (kind === 'conductivity') {
        line('M 95 20 V 95 M 185 20 V 95', green);
        line('M 95 20 H 185', green);
      }
      label(140, 141, '測定対象・単位');
    } else if (kind === 'target') {
      rect(35, 28, 65, 90, blue);
      rect(180, 58, 65, 60, green);
      label(67, 21, '基準');
      label(212, 50, '目標');
      label(140, 140, '3分の1削減の模式比（実績値ではない）');
    } else if (kind === 'economy' || kind === 'trade' || kind === 'market' || kind === 'metal') {
      rect(25, 42, 95, 58, blue);
      rect(165, 42, 90, 58, gold);
      if (name === '商品輸入') line('M 160 72 H 125 l 7 -6 m -7 6 l 7 6', blue);
      else arrow(122, 72);
      label(72, 76, kind === 'trade' ? '国内' : '対象');
      label(210, 76, kind === 'trade' ? '海外' : '金額');
      label(140, 128, '対象範囲・価格単位');
    } else if (kind === 'index' || kind === 'indexChange') {
      line('M 28 20 V 120 H 255');
      line('M 28 95 L 80 65 L 130 84 L 185 43 L 255 56', blue);
      if (kind === 'indexChange') {
        dot(185, 43, 5, gold);
        dot(255, 56, 5, gold);
        line('M 185 43 H 265 V 56', gold);
      }
      label(140, 140, '指数の模式系列（実際の値ではない）');
    } else if (kind === 'comfort' || kind === 'weather') {
      dot(55, 38, 16, gold);
      add('ellipse', { cx: 145, cy: 62, rx: 45, ry: 20, fill: '#a7afb8' });
      line('M 30 96 H 105 M 30 108 H 85', blue);
      line('M 195 85 v 30 m 15 -30 v 30 m 15 -30 v 30', blue);
      label(140, 140, kind === 'comfort' ? '気象要素による体感推定' : '天気の分類例');
    } else if (kind === 'volcano') {
      line('M 25 120 L 115 35 L 165 35 L 255 120');
      line('M 140 110 V 50', gold);
      dot(140, 110, 6, blue);
      label(140, 140, '観測事象の集計');
    } else if (kind === 'rotation' || kind === 'sky' || kind === 'flareArea') {
      dot(140, 67, 48, kind === 'flareArea' ? gold : blue);
      if (kind === 'flareArea') {
        const size = name.includes('S級')
          ? 3
          : name.includes('1級')
            ? 6
            : name.includes('2級')
              ? 10
              : 15;
        dot(155, 75, size, '#c67559');
        label(140, 137, 'Hαの発光領域（縮尺・判定不可）');
      } else if (kind === 'rotation') {
        line('M 65 67 Q 140 20 215 67 Q 140 115 65 67', gold);
        label(140, 137, '自転周期と基準');
      } else {
        line('M 20 115 H 260');
        dot(222, 28, 5, gold);
        label(140, 137, '観測地点・時刻・地平線');
      }
    } else if (kind === 'radiation') {
      dot(55, 70, 12, gold);
      rect(205, 48, 48, 45, blue);
      for (let i = 0; i < 3; i += 1) arrow(85 + i * 39, 70);
      label(140, 128, '線量率測定の模式図');
    } else if (kind === 'frost') {
      line('M 20 112 H 260', blue);
      for (let i = 0; i < 5; i += 1) {
        const x = 45 + i * 45;
        line('M ' + x + ' 105 v -25 m -12 6 l 24 13 m -24 0 l 24 -13', blue);
      }
      label(140, 140, '表面の氷晶');
    } else if (kind === 'degreeDays') {
      line('M 20 25 V 120 H 260');
      line('M 20 95 H 260', gold);
      for (let i = 0; i < 6; i += 1) {
        rect(28 + i * 38, 58 - (i % 3) * 10, 25, 37 + (i % 3) * 10, blue);
      }
      label(140, 140, '日ごとの積算対象（基準は要確認）');
    } else if (kind === 'travel' || kind === 'network') {
      line('M 30 70 H 250 M 140 70 V 112', blue);
      for (const x of [30, 140, 250]) dot(x, 70, 9, gold);
      dot(140, 112, 7, blue);
      label(140, 40, kind === 'travel' ? '対象便・輸送区間' : '供給・運行の対象範囲');
    }
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', name), E('span', subject));
    panel.append(flow, E('small', note + ' 図は説明用で実測値ではない。', 'official-meta'));
  }
  function indicatorDeviationPosition(value) {
    if (!Number.isFinite(value)) return null;
    const span = Math.max(1, Math.abs(value));
    return { span, position: 50 + (value / span) * 50 };
  }
  function renderIndicatorComparison(panel, c, rec, definition) {
    panel.dataset.displayType = definition.policy ? 'policy_target' : 'threshold_comparison';
    const graph = E('div', null, 'official-compare');
    const largest = Math.max(...definition.rows.map((row) => row[1]));
    for (const [label, value] of definition.rows) {
      const row = E('div', null, 'official-compare-row');
      row.append(E('strong', label), E('b', value + ' ' + definition.unit));
      const track = E('div', null, 'official-compare-track');
      const fill = E('span');
      fill.style.width = (value / largest) * 100 + '%';
      track.append(fill);
      row.append(track);
      graph.append(row);
    }
    panel.append(graph);
    panel.append(
      E(
        'p',
        '基準値の比較図。選択値との適用条件は未監査のため、現在値のマーカー・適合判定は保留。',
        'official-meta',
      ),
    );
    if (definition.policy && rec.numeric && rec.unitMatch && rec.periodMatch && !rec.partial) {
      const pair = E('div', null, 'official-flow');
      pair.append(
        E('span', '選択値：' + rec.value + ' ' + definition.unit),
        E('span', '政策目標：' + definition.rows[0][1] + ' ' + definition.unit),
      );
      panel.append(pair);
      panel.append(E('small', '参考並列表示。政策達成率ではありません。', 'official-meta'));
    }
  }
  function renderIndicatorAnomaly(panel, c, rec, rule) {
    const signed = indicatorSignedIds.includes(c.id);
    panel.dataset.displayType = signed ? 'signed_difference' : 'anomaly';
    const valid = rec.unitMatch && rec.periodMatch && !rec.partial;
    const position = valid ? indicatorDeviationPosition(rec.value) : null;
    const diagram = E('div', null, 'official-deviation');
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(
      E('span', signed ? '負の値' : '負の偏差'),
      E('strong', '基準 0'),
      E('span', signed ? '正の値' : '正の偏差'),
    );
    diagram.append(labels);
    const track = E('div', null, 'official-deviation-track');
    if (position) {
      const dot = E('span', null, 'official-dot');
      dot.style.left = position.position + '%';
      track.append(dot);
      diagram.append(
        E('strong', '選択値：' + rec.value + ' ' + rule.unit, 'official-deviation-value'),
      );
    }
    diagram.append(track);
    if (position) {
      const ticks = E('div', null, 'official-deviation-labels');
      ticks.append(E('span', '−' + position.span), E('span', '0'), E('span', '+' + position.span));
      diagram.append(ticks);
    }
    panel.append(diagram);
    panel.append(
      E(
        'small',
        signed
          ? '選択系列の符号を表示。比較対象・期間・算出条件の一致は未監査。'
          : '選択系列の符号と偏差量を表示。公式平年値との基準期間・地点の一致は未監査。',
        'official-meta',
      ),
    );
  }

  function indicatorPeriodLabel(c) {
    const expected = c.m?.period_type;
    const extra = c.r?.payload?.extra;
    const actual = extra?.period_type;
    const periodic = ['year', 'month'].includes(expected) || ['year', 'month'].includes(actual);
    if (!periodic) return c.r?.local_date ? '対象日：' + c.r.local_date : '';
    if (['year', 'month'].includes(expected) && actual !== expected)
      return '対象期間：未確認（登録周期と記録の不一致・欠落）';
    const label = extra?.period_label;
    const valid =
      typeof label === 'string' &&
      (actual === 'year' ? /^\d{4}$/.test(label) : /^\d{4}-(0[1-9]|1[0-2])$/.test(label));
    if (!valid) return '対象期間：未確認（期間ラベル欠落・不正）';
    return '対象期間：' + label + (actual === 'year' ? '（年次）' : '（月次）');
  }

  function indicatorScopeNote(c) {
    const r = c.r;
    const extra = r?.payload?.extra;
    if (c.id === 'UP.25')
      return 'モデルCAPEの日最大系列と個別気塊の計算値を区別。気塊・モデル・積分条件は未照合。';
    if (c.id === 'UP.26')
      return 'モデルCINの絶対値の日最大系列。CAPEと同時刻・同一気塊とは限らない。';
    if (c.id === 'UP.28' || c.id === 'UP.29')
      return 'IGRA観測由来系列は地表基準（AGL）の個別ゾンデ解析。モデル系列と混同しない。';
    if (c.id !== 'EQ.14') return '';
    if (!r) return '桜島の公式発表記録は未取得。';
    const level = r.payload?.value_numeric;
    const valid =
      r.metric_id === c.id &&
      r.source_id === 'jma_volcano_level509' &&
      r.data_type === 'DERIVED' &&
      r.payload?.canonical_unit === 'レベル' &&
      Number.isInteger(level) &&
      level >= 1 &&
      level <= 5 &&
      extra?.volcano_id === '506' &&
      extra?.not_historical_backfill === true &&
      typeof extra?.status_as_of === 'string' &&
      Number.isFinite(Date.parse(extra.status_as_of));
    return valid
      ? '桜島の取得時点記録：' + extra.status_as_of + '（現時点の警報は原典を確認）'
      : '桜島の公式発表由来・取得時点を未確認。現在の警報として扱わない。';
  }

  // Lossless SVG tag dictionary. Frequency-ranked textual tokens.
  let indicatorBackgroundIndex;
  function expandIndicatorBackground(value, resolve) {
    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
    const singles = '!%*+,?[]{}';
    return value.replace(
      /([!%*+,?\[\]{}])|~([0-9A-Za-z_-])|\^([0-9A-Za-z_-])([0-9A-Za-z_-])/g,
      (_, single, short, high, low) => {
        const offset = single
          ? singles.indexOf(single)
          : short
            ? singles.length + alphabet.indexOf(short)
            : singles.length + 64 + alphabet.indexOf(high) * 64 + alphabet.indexOf(low);
        return resolve(offset);
      },
    );
  }
  function indicatorBackground(id) {
    if (!indicatorBackgroundIndex) {
      const tagData = `path d='M
' fill='
,#91b2c9%none
'/><circle cx='
' stroke='
circle cx='
%~c!
rect x='
~3none"~L
Z,none%#
' height='
' width='
' rx='3%#
" fill="
%#a5b5c0+
%none'/
</g>
c9%none
%none+
) scale(0.
</text>
<path d=
' r='6%#
^17~c!
,#92b3
g transform='translate(
"/>~B"M
" stroke
)'>^0R~h~6
' r='5%#
?^7y37%^80
 stroke=
</svg>
 opacity=".
^6_*'/
<g opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'>
<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'>
' r='4%#
8'/><!
%#7e9db4,none'>
' r='7%#
"#87aac3"/
<text x='
,#82b1ce
l-10 24{~b
^0A~B"M
circle cx=
~V>~B"M
none'/><
2'/><!
~2c6dce8
' cy='161' r='
^84^85^8D~3#d0e0ec"~L
<path d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='#91b2c9' fill='none'/>
25^1656%#edd5a8'/>
' font^6j^6l
"/><~a"
~A^8E~5
80 0t80 0
]^86~1150~0^87%^81
^6w~B"M
735' cy='
 r='17%#dcb4c5+
<!760 
<!510 
H805,#8eafc8
b5cac9'/><!
^8L}a6cde
v17l13 7*
~130~0
'http:/^8FV280M741 
~nBOND~A^2K
^0A<~a"
~j18~T
' cy='115' r='
700' cy='
30^1w42%#bad6e3'/>
4%#b99ea6
,#a9bac8
780' cy='
705 130L
-width="
translate(
' cy='100' r='
g~N52~H^63~H^6k~H^7x
' cy='120' r='
" width="25"^4a"
 r='12%#c6d8da
%#dce7
 35 0t35 0q17.5
<!750 
' cy='138~R^8U
^71^8G#a7a0b^67
^1x^0T />~B"M
~3#dceaf2~G
^71#d3dfe6+
 70l-13 28
h155^75^67
<g^2V"^08
^00^03+
700' y='
<circle cx='0' cy='0' r='16' fill='#b9d0de'/>
<path d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='#a3becc' fill='none'/>
-linecap="round"
^6U<!^6v,#a3b9
?705^1w65%#dce7ed'/>
' r='10%#
' r='8%#
<!740 55q-30-
^8O-55 30 55h85*
q^8T 0-80}a8cce1
~3#f2d297~G
!530 202~t
!530 168~t
!^89}^8e
,#d6a48c
'/>^0U~7
/><path 
/><rect x=
opacity=".
transform=
,#92b3c9
"~L^6w~B"M
' r='9%#
^6u25 22-5 0-25
%#d4e3ed
' cy='65' r='
='37%#e1d1b0+
' r='13%#
?^01130' r='
-8^8c^8mC23 1 8-^8V
^6E^3U0~X
!530 115~t
)" d="M0-28C
h^8W-18M610 
^1yd8~5>^7a
' r='26%#
v60m-^8X^8k
%#d2a596
^18'/><!
96b4c9+
^76~5>^6V
<rect x='669' y='176' width='22' height='24' rx='3' fill='#eef3f4'/>
<text x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='#7e9db4' stroke='none'>
' cy='105' r='
,#91b2c9%
' r='9%#d6a182
570 105~972~I^6X^0R~h~6^7g^0R
h18,#a98e79%~c]760
,#91adbd
H810,#a9b8c5%none
h20,#a8b2c4%none
'/><!650 
v30m-10-30h20m-20
" rx="3~3#8eb9d
a0c9e1'/><
95l-^8bl-42-43h25}
510^72}d4dfc3'/>^6W
^8J~2d9e5ed'/>^7e^7f
' rx^6F6d5e1'/>
b4c9b3'/>^7b^7c^7d
^8M}ccdce4'/>
 stop-color="#
^70}c4
m-8 0^8I~5>
<!730 
^8ah65l15-
<circle cx='695' cy='80' r='4' fill='#bca18e'/>
<path d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='#9dbbb9'/>
text x='
ed'/><!
225H810,#9bb2c3%none
 640 145T800 145,#86b
' cy='85' r='
40%#e1cfab'/><!
+750' cy='
a4'/>^7h<^8N12^62^6znone
^8PM^8gm-34-32^8Sh80^8d
20 25 0^8H#a6cce2^0m
~112~042~2f6f4^1W
^8R^8f}d8e7ef'/><
^8Z}dfd5ca'/>^7k^7l
^6Dv85H570}d3e0e7
h-20q-14 0^8l 0^8n
!535 ^6A}^6H
~148~037~2d6b6
v27,#d6a182~8
!480 145Q560 
^70}c4^8Yq90-
18 28-55 28^8Q
v60,#b9a681
115 65 0 1 0
' r='18%#
<circle cx='714' cy='103' r='5' fill='#bca18e'/>
<path d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='#91b2c9' fill='none'/>
' cy='116' r='
' cy='125' r='
~H^63~H
!440 200H820,#b3c9
' r='17%#
b5cac9'/>
' r='29%~c^1V
638' cy='112' r='
711' cy='159' r='
622' cy='113' r='
695' cy='160' r='
<!650 
784' cy='66' r='
!480 195^6E^3U0~X[
l22-33 23 33h50~E~7
 52-73h-32l16-34}
-65 110 0-55 65-110
0Zm0 0-32-27v54}
?785' cy='55' r=
V131,#d1a18b~8
l-32 62h29l-12 45
<!765 
+730' cy='
131^0Wd1a18b
~Rbbad96+
<path d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='#91b2c9' fill='none'/>
<text x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='#7e9db4' stroke='none'>
<text x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='#7e9db4' stroke='none'>
<path d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='#a0b9d4' fill='none'/>
<circle cx='733' cy='126' r='6' fill='#bca18e'/>
<rect x='540' y='211' width='26' height='19' rx='3' fill='#c6dce8'/>
<rect x='585' y='192' width='26' height='38' rx='3' fill='#c6dce8'/>
<circle cx='760' cy='130' r='12' fill='#d4b29f'/>
<text x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='#7e9db4' stroke='none'>
<path d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='#91b2c9' fill='none'/>
<rect x='682' y='90' width='110' height='128' rx='3' fill='#d9e6ed'/>
 52 0t52 0q26 -
#a5b5c0'/><
 transform=
' y='65' 
font^6j^6l
0-29Z~3#a6cce2"~L
q-20 25 0 29 20-
!505 215q65-30 105-12
H820,#
t95-45 100-33,#9bb
<!550 
!510 226h90l22-18 22
 700 135)%none,#aab7cd
H810,#
768' cy='67' r='
650 130L705 130^04~5>^6Y
^1x^0T />
 27^742 30 30,#afbb92
^7p<!765 48v30h30*'
'/><^8i='24'^2V'rotate
!670 145l22 22 39-47
^4x<!689 102h22v20h20
 25 60-20 84}b4cbae
20h-20v-22h20}9dbbb
?^01133' r='55^0Ee8
-63h-13m113 0h13{
-20 38 51-21 42Z,
-125m0 40^742 30 30
' y='130~132~055
 0 1-13-44}a4bad
^6Z^6a^6b^6c^6d^6e^7m^7n^7o
l40 57 23-77,#e1
 28q35-10 30-30-25
~F710 132~954~I
v-13m0 113v13m-50
l45-105,#93b397
1b9bf%#c6c9c~S
^0917%#b4cbd~S
230h295,#b2c4cf
 1 0 13 44 30 30
q28 -38 56 0t56 
v22h-20v20h-22v-
{~V><~a"
690' cy='
^0o}a0c9e1^1E
27%#d8e3f0'/>
' cy='110' r='
q40-18 ~mt~m
^02^2L<!
<path d='M665 169h30' stroke='#91b2c9' fill='none'/>
<rect x="-8" y="0" width="16" height="70" rx="8" fill="#edf5fb"/>
<circle cx='752' cy='102' r='4' fill='#bca18e'/>
<circle cx='603' cy='144' r='4' fill='#b4bdd6'/>
<path d='M580 160l96-70 96 70M657 232v-50h38v50' stroke='#91b2c9' fill='none'/>
<circle cx='705' cy='130' r='15' fill='#b9b4cc'/>
<path d='M720 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='#b4c9b3'/>
<path d='M720 211v29' stroke='#aab7a6' fill='none'/>
<path d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='#c4d9ce'/>
<rect x='606' y='95' width='62' height='139' rx='3' fill='#c6dce8'/>
<rect x='678' y='65' width='64' height='169' rx='3' fill='#c6dce8'/>
<rect x='752' y='125' width='55' height='109' rx='3' fill='#c6dce8'/>
<rect x='615' y='65' width='150' height='175' rx='3' fill='#e1e9ee'/>
<circle cx='710' cy='132' r='13' fill='#d7c5c4'/>
<path d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='#c6dbd5'/>
<path d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='#91b2c9' fill='none'/>
q26 -18 52 0t52 
<rect x=
-width="3"
9%none
' rx='4%#
%#a6c5d8
'/><!740 
%~c]
h18,#a98e
-36-34 30 2 36 34
!620 246Q700 180 655 118
~112~044^3Yf7f4^1W690 
v25,#dba282~8690' cy=
]540' y='140~156~094
{"#e3b879
705 95l^8K^8j,#e0c092
!540 235v-90^8h38l65-
25t-30-20M450 140h220
' y='190~136~012~2
96-70 96 70v72H580}
~A^3E^6f^6gN - R</text
470 100h140q35 0 35-
0 34 22t-32 22{~V
~H^077"^4Zcy="70" r
m-9 0h18~E~7+755
19 17-20-27 16-57}
" r="5~3#8caeca~k
~Cb98d6d'/><]684
7-7,#a88d7f%~c
~4606' cy='114' r=
10 8 -10 8 10~E~7
-46h-10m82 0h10,
 45 24-12 27-31 45
"/><stop offset="
10m0 86v10m-38-48
T700 54,#8eabc3
 73-31 83-65-7-35
,#9dbda7%none
38v128}c8d9e0'/
v-10m0 82v10m-36
^02^7q^7r^7s<!
<path d="M-49 23A54 54 0 1 1 49 23" fill="#eef5fb" stroke="#91aec8" stroke-width="3"/>
<path d="M-36-21l7 5M0-45v9M36-21l-7 5M0 0l23-23" stroke="#7299bc" stroke-width="3" stroke-linecap="round"/>
<circle r="5" fill="#7299bc"/>
<rect x='729' y='166' width='12' height='42' rx='3' fill='#f6f4ed'/>
<path d='M735 183v27' stroke='#d6a182' fill='none'/>
<rect x='729' y='77' width='12' height='54' rx='3' fill='#f0f3f4'/>
<path d='M675 170l35-70h45l-25 145' stroke='#a6b7c3' fill='none'/>
<path d='M480 140q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0' stroke='#82b1ce' fill='none'/>
<circle cx='709' cy='125' r='5' fill='#bca18e'/>
<path d='M652 170a56 56 0 1 1 96 0M700 140l32-35' stroke='#91b2c9' fill='none'/>
<circle cx='695' cy='108' r='10' fill='#a6c5d8'/>
<path d='M664 165l40-70h45l-25 145' stroke='#91b2c9' fill='none'/>
<path d='M490 140q40-18 80 0t80 0t80 0t80 0' stroke='#91b2c9' fill='none'/>
<rect x='647' y='145' width='35' height='15' rx='3' fill='#c6dce8'/>
<rect x='744' y='166' width='38' height='15' rx='3' fill='#c6dce8'/>
<path d='M650 100h86m-86 100h86M693 116q-28 36 0 42 28-6 0-42Z' stroke='#91b2c9' fill='none'/>
<circle cx='765' cy='75' r='28' fill='#dce7ed'/>
<path d='M660 139h112M715 108v31' stroke='#91b2c9' fill='none'/>
<rect x='748' y='78' width='27' height='157' rx='3' fill='#c6dce8'/>
<path d='M654 184h90l18 25q4 15-15 15h-94q-19 0-15-15Z' stroke='none' fill='#b0cfd8'/>
<path d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='#e7eef2' fill='none'/>
<path d='M744 130L759 130' stroke='#91b2c9' fill='none'/>
<circle cx='759' cy='130' r='6' fill='#b5cac9'/>
<path d='M656 130L641 130' stroke='#91b2c9' fill='none'/>
<circle cx='641' cy='130' r='6' fill='#b5cac9'/>
<circle cx='790' cy='200' r='37' fill='#e1d1b0'/>
<circle cx='790' cy='200' r='29' fill='none'/>
<text x='790' y='207' font-family='sans-serif' text-anchor='middle' font-size='20' fill='#7e9db4' stroke='none'>
/><circle 
 height=
opacity="
~H^63~H^6k~H
%#c6dce
%#a6c5d
 35 0t35 0
]760' y='
v103m45-103v103m45-103
~112~0
!480 145
?730^0B58^0p'/>^7w<!730
-45 48 45^1B~5>^7t^7u^7v
510 170h165l35^7B}d3dee
 275-20L795 250H520}bad
!510 165h154l40^7B}c8
]650' y='75~186~0154
y='120~136~030~2e8eff
]530' y='115~1275~0
h92M625 232h92M640 118
100 20-50-55-100-20}
 35q-40-5^3d,#aebd98
^01140' r='66%#dfe9
!695 230V108m0 0-57
<circle cx='700' cy='133' r='55' fill='#dce7e8'/>
</linearGradient>
<path d="M440 234H820" fill="none" stroke="#87aac3"/>
<circle cx="710" cy="67" r="18" fill="#bdd1e1"/>
<path d="M710 90v62m-40-33 40-20 40 20m-40 33-28 51m28-51 28 51" fill="none" stroke="#9eb7cb"/>
<path d="M690 175V83m-10 12 10-12 10 12M740 160V65m-10 12 10-12 10 12" fill="none" stroke="#87aac3"/>
<path d='M750 100V280M741 100h18' stroke='#a98e79' fill='none'/>
<circle cx='750' cy='100' r='6' fill='#b98d6d'/>
<rect x='684' y='70' width='12' height='44' rx='4' fill='#f7f4ed'/>
<path d='M685 98q-22 30 0 25 22-5 0-25Z' stroke='none' fill='#a0c9e1'/>
<path d='M475 150h245q32 0 32-22t-29-22M525 167h260q25 0 25 17t-25 17' stroke='#87b4ca' fill='none'/>
<path d='M475 115h245q32 0 32-22t-29-22M525 132h260q25 0 25 17t-25 17' stroke='#87b4ca' fill='none'/>
<path d='M475 65h245q32 0 32-22t-29-22M525 82h260q25 0 25 17t-25 17' stroke='#87b4ca' fill='none'/>
<rect x='729' y='188' width='12' height='42' rx='3' fill='#f6f4ed'/>
<path d='M735 205v27' stroke='#d6a182' fill='none'/>
<rect x='729' y='132' width='12' height='42' rx='3' fill='#f6f4ed'/>
<path d='M735 149v27' stroke='#d6a182' fill='none'/>
<rect x='729' y='79' width='12' height='42' rx='3' fill='#f6f4ed'/>
<path d='M735 96v27' stroke='#d6a182' fill='none'/>
<circle cx='735' cy='210' r='9' fill='#d6a182'/>
<path d='M650 246Q655 180 710 118T680 54' stroke='#d3a88e' fill='none'/>
<path d='M565 194h150q29 0 29-18t-22-18M610 210h169' stroke='#92b3c9' fill='none'/>
<circle cx='665' cy='110' r='26' fill='#efd09a'/>
<path d='M665 74v-10m0 82v10m-36-46h-10m82 0h10' stroke='#e3bd86' fill='none'/>
<circle cx='750' cy='85' r='26' fill='#e3edf4'/>
<rect x='710' y='90' width='37' height='48' rx='3' fill='#bed0da'/>
<circle cx='728' cy='101' r='6' fill='#bca18e'/>
<circle cx='640' cy='185' r='4' fill='#b4bdd6'/>
<circle cx='677' cy='81' r='4' fill='#b4bdd6'/>
<circle cx='494' cy='122' r='4' fill='#b4bdd6'/>
<rect x='630' y='173' width='26' height='57' rx='3' fill='#c6dce8'/>
<circle cx='700' cy='140' r='7' fill='#a6c5d8'/>
<path d='M580 156h168m-112-43-45 77m105-77-45 77' stroke='#e0ebf2' fill='none'/>
<path d='M650 190v40m70-40v40' stroke='#91b2c9' fill='none'/>
<path d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='#a7c1d2' fill='none'/>
<path d='M755 103q-56 70 0 80 56-10 0-80Z' stroke='none' fill='#a8cce1'/>
<rect x='640' y='145' width='106' height='40' rx='3' fill='#c6dce8'/>
<rect x='715' y='115' width='22' height='30' rx='3' fill='#c6dce8'/>
<path d='M490 245q40-18 80 0t80 0t80 0t80 0' stroke='#91b2c9' fill='none'/>
<circle cx='650' cy='130' r='15' fill='#d4b29f'/>
<circle cx='705' cy='130' r='12' fill='#aebbc4'/>
<path d='M705 130L750 88' stroke='#a9bac8' fill='none'/>
<path d='M705 130L660 172' stroke='#a9bac8' fill='none'/>
<path d='M705 130L750 172' stroke='#a9bac8' fill='none'/>
<circle cx='660' cy='88' r='12' fill='#c6d8da'/>
<circle cx='750' cy='88' r='12' fill='#c6d8da'/>
<circle cx='660' cy='172' r='12' fill='#c6d8da'/>
<circle cx='750' cy='172' r='12' fill='#c6d8da'/>
<circle cx='650' cy='130' r='15' fill='#b7bfd8'/>
<circle cx='705' cy='130' r='12' fill='#b7bfd8'/>
<rect x='570' y='128' width='35' height='28' rx='3' fill='#e6eef3'/>
<rect x='622' y='128' width='35' height='28' rx='3' fill='#e6eef3'/>
<rect x='674' y='128' width='35' height='28' rx='3' fill='#e6eef3'/>
<rect x='726' y='128' width='35' height='28' rx='3' fill='#e6eef3'/>
<circle cx='600' cy='200' r='13' fill='#a6c5d8'/>
<circle cx='746' cy='200' r='13' fill='#a6c5d8'/>
<path d='M510 224h310m-270 10h240' stroke='#91b2c9' fill='none'/>
<path d='M785 12v-10m0 96v10m-43-53h-10m96 0h10' stroke='#d6bc8b' fill='none'/>
<text x='705' y='156' font-family='sans-serif' text-anchor='middle' font-size='26' fill='#7e9db4' stroke='none'>
<path d='M510 230h290M530 230V75' stroke='#b8cbd8' fill='none'/>
<rect x='660' y='108' width='112' height='98' rx='3' fill='#cddbdc'/>
<path d='M676 70h46m-35 0v55l-48 83q-7 20 14 20h92q21 0 14-20l-48-83V70' stroke='none' fill='#d6e6e9'/>
<g transform='translate(774 120) scale(0.72)'>
<circle cx='585' cy='105' r='14' fill='#a6c5d8'/>
<circle cx='700' cy='143' r='14' fill='#a6c5d8'/>
<circle cx='786' cy='78' r='14' fill='#a6c5d8'/>
<circle cx='785' cy='209' r='14' fill='#a6c5d8'/>
<path d='M674 143l19 20 35-45' stroke='#91b3aa' fill='none'/>
<rect x='565' y='90' width='110' height='128' rx='3' fill='#c2d5e2'/>
 fill="#
-width="3" 
 52 0t52 0
-width="3
"none"/><
610' cy='
,#91b2c9
8%none
,#91adbd%none
'http://www^6p='0^6s
230v-83^8234l60-34v117
17%#dcb4c5+
~1150~0
!570 150l105-80 105 80
^3U0^3U0
='4%#b
105-12t95-45 100-33,
c6d7df'/>^7U^7V^7W
" r="5~3#8caeca"
' cy='85' r
l-10 24{
~2c6dce
^1x^0T /
 ^6A}^6H^14
!640 232V80h62v152M625
!525 120h140v72h100v-
<circle cx='758' cy='116' r='37' fill='#e1d1b0'/>
<circle cx='758' cy='116' r='29' fill='none'/>
<text x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='#7e9db4' stroke='none'>
<path d='M650 103L715 103M704 96L715 103 704 110' stroke='#91b2c9' fill='none'/>
<circle cx='765' cy='80' r='29' fill='#d7e3ea'/>
<path d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='#91b2c9' fill='none'/>
<path d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='#a9bea1' fill='none'/>
<g transform='translate(638 120) scale(0.72)'>
<path d='M705 130L760 130' stroke='#a9bac8' fill='none'/>
<circle cx='490' cy='65' r='4' fill='#b4bdd6'/>
<circle cx='527' cy='106' r='4' fill='#b4bdd6'/>
<circle cx='564' cy='147' r='4' fill='#b4bdd6'/>
<circle cx='601' cy='188' r='4' fill='#b4bdd6'/>
<circle cx='638' cy='84' r='4' fill='#b4bdd6'/>
<circle cx='675' cy='125' r='4' fill='#b4bdd6'/>
<path d='M560 236h240' stroke='#91b2c9' fill='none'/>
<text x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='#7e9db4' stroke='none'>
><circle 
 fill="none"
-family='sans-serif' text-anchor
-linecap="round
='middle' font-size='
715 145L650 145M661 152L
#87aac3"/
650 145 661 138
.w3.org/2000/svg' viewBox
http://www.w3.org/2000
) scale(
 0 820 360'>~P^7R^7S^7T
' cy='125
q-22 30 0 
765 51v29h29
"none"/>
,none%#
H805,#8eafc8%
,#82b1ce%
^6U<!^6v,#a3b9c9
^7-!^6m^6o
540 45Q690 80^7_^83
Z,#a7bac8%
 235l65-80h180l65 80
' r='10%
q-35-10-30-30 25 
,#a7a0b
!^88,#b8cbd8
' r='12%#
510 226h90l22-18 22 
' cy='112' r='
%#ccb69b+
-70h45l-25 145H510
%#c9b598+
+638' cy='112
+711' cy='159
+622' cy='113
+695' cy='160
^72}d4dfc3'/>
535 ^6A}^6H
,#dba282~8690
 130^04~5>^6Y
 56 0t56 0q28 -
606' cy='114
760 100v100m-9-100h18
100v100m-9-100h18M751
<circle cx='610' cy='116' r='29' fill='none'/>
<text x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='#7e9db4' stroke='none'>
<path d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='#d9c5b2'/>
<path d='M480 100Q610 90 820 100' stroke='#9bb58b' fill='none'/>
<path d='M500 133H820M500 174H820M500 225H820' stroke='#c1a58c' fill='none'/>
<rect x='735' y='82' width='28' height='148' rx='3' fill='#c6dce8'/>
<rect x='565' y='176' width='22' height='24' rx='3' fill='#eef3f4'/>
<rect x='617' y='176' width='22' height='24' rx='3' fill='#eef3f4'/>
<rect x='620' y='136' width='130' height='45' rx='3' fill='#c6dce8'/>
<rect x='700' y='102' width='27' height='34' rx='3' fill='#c6dce8'/>
<path d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='#91b2c9' fill='none'/>
<path d='M510 200Q665 20 820 200' stroke='#a5bbd0' fill='none'/>
<path d='M570 211v29' stroke='#aab7a6' fill='none'/>
<path d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='#b4c9b3'/>
<path d='M645 191v29' stroke='#aab7a6' fill='none'/>
<rect x='690' y='89' width='110' height='123' rx='3' fill='#c5d7e5'/>
<text x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='#7e9db4' stroke='none'>
<g transform='translate(706 105) scale(0.72)'>
<path d='M530 158h270' stroke='#a7bfce' fill='none'/>
<path d='M650 90L695 140M692 126L695 140 682 136' stroke='#91b2c9' fill='none'/>
<path d='M690 185L750 215M742 203L750 215 736 216' stroke='#91b2c9' fill='none'/>
<path d='M500 155h320M500 205h320' stroke='#b8aa9e' fill='none'/>
<path d='M725 110l-90 150' stroke='#a58d8d' fill='none'/>
<circle cx='492' cy='166' r='4' fill='#b4bdd6'/>
<circle cx='529' cy='207' r='4' fill='#b4bdd6'/>
<circle cx='566' cy='103' r='4' fill='#b4bdd6'/>
<circle cx='765' cy='78' r='30' fill='#dce7ed'/>
<path d='M475 75L595 75M583 68L595 75 583 82' stroke='#91b2c9' fill='none'/>
<path d='M475 111L595 111M583 104L595 111 583 118' stroke='#91b2c9' fill='none'/>
<path d='M475 147L595 147M583 140L595 147 583 154' stroke='#91b2c9' fill='none'/>
<circle cx='663' cy='127' r='15' fill='#d2a596'/>
<circle cx='711' cy='82' r='15' fill='#d2a596'/>
<circle cx='759' cy='127' r='15' fill='#d2a596'/>
<path d='M730 62v116M672 120h116M690 80l80 80m-80 0 80-80' stroke='#92b3c9' fill='none'/>
-linejoin="round">
610' cy='116' r='
 cx='700' cy='
~A^6Q^6R^6SJPY~A^6T<
 610 145T745 260L805 260
#e1d1b0'/>^7P^7Q
#e1e9ee'/>^2I^2J
l60-34v34l60-34v
Q660 175 690 135T610 45
-25-30 12-39 13-36
 45-18 29-12 39 17
615' y='65
175' rx='3
510 230h290M530 230V75
520 181h285l-36 47H560
480 245h65l15-15 14 
#d3dfe6'/><
 60 15-45 15 15h155
 28 7 13 40Z
<!550 245h245,#a3bdcf
/www^6p='0^6s<!750 100
^8B!^8A30 14-45 15^8C,
 29 20-4 0-29Z~3
h16M500 245H820,#91adbd
]560' y='89~1110~0123
-90 100m115-100-90 100
^6u29 22-1 0-29
!550 110l120-65 120 65
!480 220q26 -12^2T12^2T
h85l22-15 24 15 30
!640 240l45-156 45 156
 55h88,#86a8be%none
!520 85Q640 48 800 85
h26M630 120h110M645 145
-56 70 0 80 56-10
b99ea6+
15 0-28Z~3#9ac9df
150q29 0 29-18t-22
24-38h48m-24 38-25
dce8'/>^7i^7j<!520 240
!500 120h320v130H500
<!480 220
41 73h25l-42 43h116
-15-23 1-23 13a23
M645 120l75 120m0-120
b7cedc'/>^7X^7Y^7Z
V205Q650 235 520 205
655 190h60m-51-32h42
l65-38v38l65-38v
ellipse^7z135' rx='67' ry
m115-100-90 100
 42m25-42 25 42
-14 12t14 12h12q14
 23 0 0 0 46 0
 14 12t-14 12h-20`;
      const rowData = `@WX|<svg xmlns="^6q/svg" viewBox="0 0 820 360"><|>~6~M
01|defs><radialGradient id="sun"><stop^1Offcf72" stop-^0j75^3_1"^1Offcf72" stop-^4b0"/></radialGradient><linearGradient id="fade"><stop^1Offf" stop-^4b0^3_1"^1Of9c480" stop-^0j3"/>^4y</defs><~a"724" cy="76" r="113~3url(#sun)~k724" cy="76" r="36~3#fff0b8"~N85"/><g~L"#ffe3a2~H^078~H^0T>~B"M724 22v-13M770 34l12-10M781 76h15"/>~6<g^6i~L"#fff8e7~H^074"~N8~H^0T>~B"M650 116q-10 14 0 28t0 28M669 108q-10 14 0 28t0 28"/>~6~B"M340 236Q440 195 520 222T660 184T820 220V360H340Z~3url(#fade)~G340 236Q440 195 520 222T660 184T820 220{"#f5bc73~H-^0j45~H^3W/><~a"660" cy="184" r="6~3#f5bc73"/>^0O756 117)"~N85">^3V"-8" y="0" width="16"^4a"56" rx="8~3#fff9ed~G0 14V56"~L"#ef9e74~H^076~H^0T^4Zcy="55" r="12~3#f3a27b"~L"#fff9ed~H^3W/
02|~a"728" cy="76" r="43~3#c7d9f3"~N45~G738 43a34 34 0 1 0 19 54 38 38 0 0 1-19-54Z~3#f1f5ff"~N9"/><g^60fff"~N8"><~a"665" cy="44" r="3~k785" cy="37" r="2.5~k680" cy="95" r="2"/>~6~B"M410 216Q500 250 590 267T820 210{"#779ac6~H^61^0j35~k590" cy="267" r="6~3#779ac6"~N45"/>^0O778 116)"~N72">^3V"-7" width="14"^4a"54" rx="7~3#f5f9ff~G0 39V54"~L"#739fc8~H^076~H^0T^4Zcy="54" r="10~3#739fc8"~L"#f5f9ff~H^3W/
03|path d="M405 210Q490 120 570 170T820 151V360H405Z~3#9bb9d2"~N12~G405 210Q490 120 570 170T820 151{"#7faac9~H^61^0j38~G400 183H820"~L"#7faac9^1x-dasharray="9 9"~N5"/>^0O720 82)"~N65"^6hr="44~3#edf5fc"~L"#9ab7cb~H^072~G-19 -9H19M-19 9H19"~L"#89a9c3~H^075~H^0T/><~a"-26" cy="-27" r="4~3#e6b679~k25" cy="28" r="4~3#91b6d3"/
04|g^2V"^08732 79)"~N66"^6hr="44~3#f4f9ff"~L"#8db0ce~H^3W/>~B"M0-33V-28M33 0H28M0 33V28M-33 0H-28M0 0V-21M0 0L17 10"~L"#779cbe^1x^0T^4Zr="4~3#779cbe"/>~6<g^6i~L"#9ab9d2"~N28">~B"M435 250H820M435 207H820M435 164H820M490 145V260M550 145V260M610 145V260M670 145V260M730 145V260M790 145V260"/>~6~B"M435 238L490 222 550 232 610 179 670 155 730 187 790 208 820 218{"#80abc9~H^61^0j48"/><g^6080abc9"~N55"><~a"490" cy="222" r="4~k550" cy="232" r="4~k610" cy="179" r="4~k670" cy="155" r="4~k730" cy="187" r="4~k790" cy="208" r="4"/
05|g~N54">~B"M440 180H810{"#95adc1^4c-dasharray="8 9~G460 205Q540 218 620 156T810 120{"#d8a77c^0J710 180V142m-7 7 7-7 7 7{"#d8a77c^0J560 180V214m-7-7 7 7 7-7{"#88accd^2j<~a"620" cy="156" r="6~3#d8a77c"/
06|g~N54">~B"M440 180H810{"#95adc1^4c-dasharray="8 9~G455 148Q525 115 600 186T810 207{"#8daecb^0J725 180V211m-7-7 7 7 7-7{"#8daecb^0J530 180V125m-7 7 7-7 7 7{"#d8a77c^2j<~a"725" cy="211^6I/
07|g~N54">~B"M435 211Q500 251 560 227T670 108T810 189{"#8caeca^2j<~a"670" cy="108" r="7~3#e1b486~k500" cy="239" r="7~3#8caeca~G759 108V239M746 108h26M746 239h26{"#9ea6b9^0J760 117l-7 9m7-9 7 9M760 230l-7-9m7 9 7-9{"#9ea6b9^6M
08|g~N54"><path^2V"^08730 88^6r1.7^0x^0u"^0h^0k"^08785 130~955^0x^0u"^0h^0k"^08655 128~97^0x^0u~G470 219H800M470 235H710{"#a0b9d0^0J715 87h30m-27 12 24-24"~L"#f7fbff^1x^0T/
09|g~N54"><g^60d7e9f4"~L"#8fb5ce~H^072">~B"M650 78l90-36 60 42-90 37Z~G650 78v100l60 43V121Z~G710 121v100l90-38V84Z"/>~6<path^2V"^08690 133~948^0x^0u"^0h^0k"^08755 155~955^0x^0u"^0h^0k"^08745 74~93^0x^0u"/
10|g~N54"><path^2V"^08740 105^6r1.05^0x^0u~G470 70Q570 102 810 170{"#88aacb^0J470 205Q570 185 810 124{"#a7bdce^2j<~a"698" cy="146" r="7~3#8caeca~G640 244H810{"#a0b9d0^1x^0T ^0h^0k"^08670 226~932^0x^0u"^0h^0k"^08775 226~938^0x^0u"/
11|g~N54"><g~L"#9cb6cc~3none~H^072">^3V"645" y="47" width="158"^4a"160" rx="14~G632 87h35m-9-8 9 8-9 8M785 165h35m-9-8 9 8-9 8"/>~6<~a"668" cy="77^3u722" cy="94^3u773" cy="122^3u684" cy="169^3u742" cy="183^3u774" cy="66^6I^0h^0k"^08720 138~955^0x^0u"/
12|g~N54">~B"M435 230L560 204 650 143 700 175 810 132{"#9aaeb2^2j^0O745 84)">^47^48^49~6~B"M745 136V160{"#88a3b6^4c-dasharray="5 5~k745" cy="160^6I/
13|g~N54">~B"M440 224Q480 210 520 224T600 224T680 224T760 224T820 224{"#7eafca^0J520 216L630 95 720 216{"#a4b5b3^2j^0O751 74)">^47^48^49~6~B"M751 128V215{"#88a3b6^4c-dasharray="6 6"/
14|g~N54">^0O635 94)">^47^48^49~6^0O775 94)">^47^48^49~6~B"M658 207H752m-12-10 12 10-12 10{"#91a8bd^0J635 150v35M775 150v35{"#a3b7ca^6M
15|g~N54">~B"M470 83H699Q737 83 737 59T700 35{"#8fb6cc^0J430 128H775Q810 128 810 101T780 77{"#8fb6cc^0J470 170H695Q729 170 729 193T695 215{"#8fb6cc^0J555 240H790{"#a6c2d5^6M
16|~Z440 82h280q45 0 45-28t-42-25M440 126h335q38 0 38-25t-32-24M510 170h200q35 0 35 22t-32 22{~b768 145h45m-13-10 13 10-13 10{~V
17|~Z465 90h130l28-22 27 62 40-96 26 56h84{~b455 184h240q37 0 37 24t-34 24{~V
18|~-730" cy="113" r="62~3#e0ecf4~G730 49v128M666 113h128M685 158l90-90m-90 0 90 90{~b730 113l28-43-11 48Z~3#91b5cb"~L"none"/
19|~Z682 84q~g~o700 105~Y728 105~Y756 105~Y465 217H810M495 217v-45h28v45m27 0v-67h28v67m27 0v-31h28v31m27 0v-83h28v83{~V
20|~Z690 81q~g~o690 97~Y710 97~Y730 97~Y750 97~Y770 97^6K~V><~a"624" cy="155" r="35^0K624 133v22l16 9{~b445 238h360m-138 0v-63h32v63m28 0v-36h32v36{~V
21|~Z690 81q~g~o738 100^2Z4 ^2Y^64~a"646" cy="165" r="39^0K632 179l28-28^37632" cy="151" r="5~3#86aec8~k660" cy="179" r="5~3#86aec8"/
22|~Z693 85q~g~o686 124h24m-12-12v24m-8-20 16 16m0-16-16 16{~b723 143h24m-12-12v24m-8-20 16 16m0-16-16 16{~b761 115h24m-12-12v24m-8-20 16 16m0-16-16 16{~b440 230H810M545 230v-25h30v25m28 0v-57h30v57m28 0v-38h30v38{~V
23|~Z450 220Q530 196 610 207T810 179V250H450Z~3#dcecf8^0m755 77v153m0-130h18m-18 25h10m-10 25h18m-18 25h10m-10 25h18{~b678 85h24m-12-12v24m-8-20 16 16m0-16-16 16{~V
24|~-743" cy="80" r="31^0b743 30^2_^2s"#e3b879~k630" cy="155" r="35^0K630 133v22l16 9{~b460 236h350M530 236q110-150 220 0{"#dcb97c"/
25|~-745" cy="65" r="31^0b745 15^2_^2s"#e3b879~G704 107l-64 108m98-107-37 108m70-101-11 101{"#dcb97c~G510 218h300l-45 28H465Z~3#d5e4ec"~L"none"/
26|~-743" cy="65" r="31^0b743 15^2_^2s"#e3b879~G719 104l-90 98m119-95-90 98m116-89-90 98{"#dcb97c~G585 182l116 65 22-35-116-65Z~3#bfd9e9"~L"none"/
27|~-741" cy="65" r="31^0b741 15^2_^2s"#e3b879~G610 100q~g~o682 111l-96 102m115-94-10 94m33-97 58 97{"#bdc8b2~G440 234H820{~V
28|~-749" cy="77" r="31^0b749 27^2_^2s"#e3b879~G693 117l-72 105m104-100-32 100m66-99 9 99{"#b8a6d0~G480 231h335{"#b8a6d0"/
29|~Z590 85q~g~o682 123q~g~o707 69q~g^64~a"766" cy="46" r="31^0b766 -4^2_^2s"#e3b879"/
30|^0A^4z~B"M620 185q~g~o718 175q~g~o460 185h100{"#a4b7c6"/
31|^0A^4z~B"M620 120q~g~o718 103q~g~o460 115h100{"#a4b7c6"/
32|^0A^4z~B"M585 61q50-18 97 0t115-10M600 83q50-18 96 0t110-10M620 100q35-10 78 1t93-8{~V
33|~Z490 230l110-93 100 93m-32 0 70-78 78 78~3#c9dce7^0m450 100h358M510 130h305M450 160h325M500 190h315{"#c8d9e5"/
34|^0A^4-^4_<~a"780" cy="79" r="26^0b780 41v-^40h-10m86 0h10^3i~G^3p^3lq34 ^3q
35|~-653" cy="68" r="26^0b653 30v-^40h-10m86 0h10^3i~G706 111q~g~o732 126~Y757 126~Y782 126~Y650 150^2Z4 ^2Y"none"/
36|~Z460 128q130-70 320-32M460 185q130-70 320-32{~b729 110v57m-8-47 8-10 8 10m-8 37-8 10-8-10{~b620 196^2Z4 ^2Y"none"/
37|~Z455 112q130-100 340-48M455 188q130-50 340-52{~b690 67v92m-8-82 8-10 8 10m-8 72-8 10-8-10{~b770 196^2Z4 ^2Y"none"/
38|~Z680 205q-80-75 35-92-4 77-35 92Z~3#bed6bb^0m665 223l45-100{"#9dbd9c"/>^50~B"M460 233h355{"#a8c5b7~G592 173^2Z4 ^2Y"none"/
39|~Z500 223h305m-280 0 5-26m35 26 5-25m35 25 5-26m35 26 5-25m35 25 5-26m35 26 5-25{"#a0c2a0"/>^50<~a"775" cy="80" r="26^0b775 42v-^40h-10m86 0h10^3i"/
40|~-730" cy="81" r="34^0K730 61v20l15 9{~b640 140q~g~o665 157~Y690 157~Y715 157^6K~V
41|^0A^0O680 78)">^3F~B"M0 40V70"~L"#80b5cf^3r="13~3#80b5cf"/>~6~B"M668 145q12 13 24 0v25h-24Z~3#a9d6e6^0m750 131q-^1e^3p^3lq34 ^3q
42|^0A^0O680 78)">^3F~B"M0 22V70"~L"#80b5cf^3r="13~3#80b5cf"/>~6~B"M668 145q12 13 24 0v25h-24Z~3#a9d6e6^0m750 131q-^1e^3p^3lq34 ^3q><~a"765" cy="60" r="12~3#e3bc8c"/
43|~-745" cy="75" r="34^0K745 55v20l15 9{~V>^0O645 97)">^3F~B"M0 56V70"~L"#83afd4^3r="13~3#83afd4"/>~6~B"M760 145h36m-18-18v36m-13-31 26 26m0-26-26 26{~V
44|~Z622 148l86-62 86 62v88H622Z~3#dbe5ee^0m605 151l103-75 103 75M704 236v-55h37v55{~b640 199q-10-12 0-24t0-24m18 48q-10-12 0-24t0-24{"#d6a27d"/
45|~Z622 148l86-62 86 62v88H622Z~3#dbe5ee^0m605 151l103-75 103 75M704 236v-55h37v55{~b650 179h103m-103 20h103{"#83b5d1~k710" cy="144" r="14~3#dceaf2"/
46|~Z590 90q~g~o615 110~Y640 110~Y665 110~Y680 205q-80-75 35-92-4 77-35 92Z~3#bed6bb^0m665 223l45-100{"#9dbd9c"/>^50~B"M630 236h140{~V
47|~-720" cy="78" r="34^0K720 58v20l15 9{~b655 131q-^1e710 147q-^1e765 129^2Z4 ^2Y"none"/
48|~Z740 81q-^1e475 84q150 10 318 88M475 212q150-50 318-96^37705" cy="142" r="7~3#9ebfd5"/
49|~Z610 88q~g~o695 88q~g~o635 106~Y665 106~Y695 106~Y725 106~Y755 106~Y785 106^6K~V
50|~Z690 90q~g~o713 60q~g~o710 108~Y735 108~Y760 108~Y785 108~Y748 103l-24 46h21l-17 41 47-55h-24l17-32Z~3#e7c683"~L"none"/
51|^0A^3V"510" y="204^0C21^1G1"^0i"554" y="191^0C34^1G1"^0i"598" y="156^0C69^1G1"^0i"642" y="172^0C53" rx="3~3#d5e5ee"^0i"686" y="198^0C27" rx="3~3#d5e5ee"^0i"730" y="210^0C15" rx="3~3#d5e5ee~k757" cy="78" r="34^0K757 58v20l15 9{~b510 238v8h113v-8{~V
52|^0A^3V"510" y="204^0C21^1G1"^0i"554" y="191^0C34^1G1"^0i"598" y="156^0C69^1G1"^0i"642" y="172^0C53^1G1"^0i"686" y="198^0C27^1G1"^0i"730" y="210^0C15^1G1~k757" cy="78" r="34^0K757 58v20l15 9{~b510 238v8h245v-8{~V
53|^0A^4-^4_~B"M^3p^3lq34 ^3q>^0O780 120)">^3F~B"M0 56V70"~L"#83afd4^3r="13~3#83afd4"/></g
54|^0A^4-^4_<~a"780" cy="65" r="26^0b780 27v-^40h-10m86 0h10^3i"/>^0O780 120)">^3F~B"M0 18V70"~L"#dca883^3r="13~3#dca883"/></g
55|~Z720 81q-^1e480 190q100-10 200 30t120-10^37680" cy="220" r="6~3#8eb4ce"/
56|~Z720 81q-^1e768 103q-^1e480 195q110 30 190-60t130 10^37670" cy="135" r="6~3#8eb4ce"/
57|~Z485 230l105-100 100 100 65-72 65 72~3#d6e4ec^0m460 100h350M460 130h350M460 160h350M460 190h350{"#c7d9e5~G520 245h120m-120-7v14m120-14v14{~V
58|~-740" cy="98" r="52^0K704 83l8 5M740 56v9M776 83l-8 5M740 98l-26 12^37740" cy="98" r="5~3^6n>~B"M455 230q40-12 ~mt~m{~V
59|~-740" cy="98" r="52^0K704 83l8 5M740 56v9M776 83l-8 5M740 98l26 -28^37740" cy="98" r="5~3^6n>~B"M455 230q40-12 ~mt~m{~V
60|~-755" cy="78" r="26^0b755 40v-^40h-10m86 0h10^3i~G625 100q~g^64~a"665" cy="170" r="34^0K665 150v20l15 9{~V
61|~-750" cy="82" r="34^0K750 62v20l15 9{~b470 145h135q23 0 23-16t-20-16M490 180h100{~V
62|~Z460 190h90l24-16 23 16 35-90 28 60 23-28 37 58h90{~b^3p^3lq34 ^3q
@SOIL|<svg xmlns=|>~M
04|"^6q/svg" viewBox="0 0 820 360"><defs><linearGradient id="fade"><stop^1Offf" stop-^4b0^3_.55"^1Ocba78a" stop-^0j16^3_1"^1Ocba78a" stop-^0j46"/>^4y<linearGradient id="heat"><stop^1Of4bc85" stop-^4b0^3_1"^1Of4bc85" stop-^0j5"/>^4y</defs>~B"M290 107Q480 116 620 97T820 95V360H290Z~3url(#fade)~G430 106Q600 111 820 92{"#b5bc8d~H^075"~N65~G390 153Q590 139 820 154M390 209Q590 196 820 210M390 269Q590 256 820 270{"#b38f74~H-^0j2~H^0716~G390 220Q600 229 820 212V245Q600 260 390 246Z~3url(#heat)"/><g~L"#fff6e7~H^072~3none"~N9">~B"M725 110V292M716 110h18M718 155h14M718 200h14M718 245h14M716 292h18~k725" cy="230" r="6~3#efb17f~G754 95Q750 117 738 127M754 95Q760 114 771 128"/>~6~B"M754 96V72"~L"#a7af79~H^3W/>~B"M754 78Q729 74 731 58Q753 58 754 78M754 72Q756 50 779 51Q778 71 754 72~3#a7af79"~N8"/
01|^69^51^52^53<!690 91v25^7J^1v9%#dba282'/></g
02|~y121^3c7^3X^1b121^3v' y='91^3f112^3g'137^0ndba282'/></g
03|~y158^3c7^3X^1b158^3v' y='128^3f149^3g'174^0ndba282'/></g
05|~y100h18M741 105^1A' y='100~x5^1L^54^24102^0o}^1H/g
06|~y105h18M741 113^1A' y='105~x8^1L^54^24106^0o}^1H/g
07|~y113h18M741 130^1A' y='113~x17^1L<!685 109.5^39118.5^0o}^1H/g
08|~y130h18M741 183^1A' y='130~x53^1L<!685 144.5^39153.5^0o}^1H/g
09|~y183h18M741 278^1A' y='183~x95^1L<!685 218.5^39227.5^0o}^1H/g
10|^69^51^52^53<!690 108v8,#89b4d1~8690^1v9%#89b4d1'/></g
11|^69^51^52^53<!690 79v37^7J^1v9%#dba282'/></g
12|~y100h18M741 183^1A' y='100~x83^1L<!685 129.5^39138.5^0o}^1H/g
13|~y100h18M741 278^1A' y='100~x178^1L<!685 177^39186^0o}^1H/g
14|~y100h18M741 105^1A' y='100~x5^1L^54^24102^0o}^1H!610 107v36m-7-29 7-7 7 7m-7 22-7 7 ^3w/g
15|~y121^3c7^3X^1b121^3v' y='91^3f112^3g'137^0ndba28~d610 107v36m-7-29 7-7 7 7m-7 22-7 7 ^3w/g
16|~y158^3c7^3X^1b158^3v' y='128^3f149^3g'174^0ndba28~d610 140v36m-7-29 7-7 7 7m-7 22-7 7 ^3w/g
17|~y239^3c7^3X^1b239^3v' y='209^3f230^3g'255^0ndba28~d610 221v36m-7-29 7-7 7 7m-7 22-7 7 ^3w/g
18|~y183h18M741 278^1A' y='183~x95^1L<!685 218.5^39227.5^0o}^1H!610 212.5v36m-7-29 7-7 7 7m-7 22-7 7 ^3w/g
@WND|~Q~P<!710 245V|~5>~6~M
01|150^1Q^55<!685 175h70,#a6b9c4
02|115^1Q^56<!685 140h70,#a6b9c4
03|65^1Q^57<!685 90h70,#a6b9c4
04|150^1Q^55<?710' cy='150^0Wa9c3d~d710 150l-36-24m36 24 40-20m-40 20-2 43,#82a9be
05|115^1Q^56<?710^0010%#a9c3d~d710 115l-36-24m36 24 40-20m-40 20-2 43,#82a9be
06|65^1Q^57<?710' cy='65^0Wa9c3d~d710 65l-36-24m36 24 40-20m-40 20-2 43,#82a9be
07|150^1Q^55^24198h35l18-33 16 33h44,#89a6b9
08|115^1Q^56^24163h35l18-33 16 33h44,#89a6b9
09|65^1Q^57^24113h35l18-33 16 33h44,#89a6b9
@AIR|~Q~P<|'/>~6~M
01|?565^0q5~4^203~4^213~4^255~4^223~4^233~4^2h5^3x'3~4679~f3~4752' cy='68' r='5~4590^003~4663' cy='162' r='3~4736' cy='69' r='5~4574^1v3~4647' cy='163' r='3%^2U!510 ^1X
02|?565^0q10~4^208~4^218~4^2510~4^228~4^238~4^2h10^3x'8~4679~f8~4752' cy='68^73^2U!510 ^1X
03|?565^0q8~4^206~4^216~4^258~4^226~4^236~4^2h8^3x'6~4679~f6~4752' cy='68' r='8~4590^006~4663' cy='162' r='6%^2U!510 215H805m-295 10h295^68
04|!670 94l45 40 49-40^1B~8715' cy='134' r='16%#^12670' cy='94' r='14^10+764' cy='94' r='14^10'/>~s^1X
05|!675 99L728 139,#96b4~7+675' cy='99^0s^12728' cy='139' r='11^4d8
06|!630 95L668 118,#96b4~7+630' cy='95^0s^12668' cy='118' r='11^4d~S705 164l35-35 35 35^1B~8740' cy='129^0s^12705' cy='164^0Wd2a596+775' cy='164^0Wd2a596
07|!665 100l50 32 48-32^1B~8715' cy='132' r='19%#d9c68b+665^0913^10+763^0913^10'/>~s^1X
08|!668 118L734 118,#a3b0bd~8668' cy='118^0sa3b0bd+734' cy='118' r='11^4d~S510 ^1X
09|!663 127l48^4l<!685 76l-80 146m115-146-34 146m69-146 20 146,#b6a9d4~8728' cy='56' r='24%#f0d39d
10|!663 127l48^4l~s215h295,#a5bdce%none
11|!640 120l45-35 45 35 45-35^1B~8640^0B13%#^12685^1Z13%#^12730^0B13%#^12775^1Z13%#96b4c9'/>~s^1X
12|?565' cy='65^0Xccb69b^7D~Cccb69b^7E~Cccb69b+784' cy='66^0Xccb69b^7F~Cccb69b^7G~Cccb69b+768' cy='67^0Xccb69b+^7M~Cccb69b+679~f6^7A752' cy='68^0Xccb69b+590^006^7A663' cy='162~Cccb69b+736' cy='69^0Xccb69b'/><!475 170h245q32 0 32-22t-29-22M525 187h260q25 0 25 17t-25 17,#87b4ca%none
13|!480 210H820M480 100^2bb1c3d0[520 48l245 184M570 48l245 184,#c7b98e~8565^0q7~4^205~4^215~4^257~4^225~4^235~4768' cy='67~Ua5b5c0
14|]545^2v^3Ya6c7ab'/><]587^2v^3Ycfcea0'/><]629^2v^3Ydfbd91'/><]671^2v^3Yd5a3a0'/><]713^2v' rx^6F5a5c8'/><]755^2v' rx^6F19aa7
15|?720^1v48%#e1e7eb+720^1v8%#a0b1bf'^0h^0k'rotate(0 720 116)' d='M710 99l-13-21a44 44 0 0 1 46 0l-13 21Z%#a0b1bf'^0h^0k'rotate(120 720 116)' d='M710 99l-13-21a44 44 0 0 1 46 0l-13 21Z%#a0b1bf'^0h^0k'rotate(240 720 116)' d='M710 99l-13-21a44 44 0 0 1 46 0l-13 21Z%#a0b1bf
16|?565^0q5~4^203~4^213~4^255~4^223~4^233~4^2h5^3x'3~4679~f3~4752' cy='68' r='5~4590^003~4663' cy='162' r='3~4736' cy='69' r='5~4574^1v3~4647' cy='163' r='3%^2U^2e ^1p
17|?565^0q10~4^208~4^218~4^2510~4^228~4^238~4^2h10^3x'8~4679~f8~4752' cy='68^73^2U^2e ^1p
18|!670 94l45 40 49-40^1B~8715' cy='134' r='16%#^12670' cy='94' r='14^10+764' cy='94' r='14^10'/><^2e ^1p
19|!665 100l50 32 48-32^1B~8715' cy='132' r='19%#d9c68b+665^0913^10+763^0913^10'/><^2e ^1p
20|!668 118L734 118,#a3b0bd~8668' cy='118^0sa3b0bd+734' cy='118' r='11^4d~S^78^1p
21|!663 127l48^4l<^2e ^1p
22|!480 210H820M480 100^2bb1c3d0[520 48l245 184M570 48l245 184,#c7b98e~8565^0q7~4^205~4^215~4^257~4^225~4^235~4^2h7%^2U^2e ^1p
23|?670^3B42%#dce6ec+670' cy='110^1z9cbdd2+765^3B42%#b7c9d3^1E180h140m-140 10h80^68
24|!650 120h132^1B~8650^0B15^10+716' cy='120^1z^12782^0B15^10'/>~s^1X
25|!715 125l-48-42m48 42 48-42m-48 42-48 42m48-42 48 42^1B~8715^1w19%#^12667' cy='83^0Wdbe6eb+763' cy='83^0Wdbe6eb+667' cy='167^0Wdbe6eb+763' cy='167^0Wdbe6eb'/>~s^1X
26|!685 76l-80 146m115-146-34 146m69-146 20 146,#b6a9d4~8728' cy='56' r='24%#f0d39d
27|?565' cy='65^0nc9b598^7D~Uc9b598^7E~Uc9b598+784' cy='66^0nc9b598^7F~Uc9b598^7G~Uc9b598+768' cy='67^0nc9b598+^7M~Uc9b598+679~f7^7C752' cy='68^0nc9b598+590^007^7C663' cy='162~Uc9b59~S^78^1p
28|!685 76l-80 146m115-146-34 146m69-146 20 146,#b6a9d4~8728' cy='56' r='24%#f0d39d+635' cy='175' r='27^0Ef1'/><!635 157v18l13 7^68
29|!663 127l48^4l~s225h295m-240-12h50m10-15h50m10-15h50,#99b1c5%none
@UP|~Q~P<!470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54^2bc3d6e3%~c|'/>~6~M
01|!530 224~t~5>^58^59<?~p232^18
02|^0c~5>^4A^4B<?~p210^18
03|^0d~5>^5A^5B<?~p176^18
04|^0w~5>^5C^5D<?~p123^18
05|!530 54^6y~c]729' y='18^1f735 35^1m~p62^18
06|^0c~5>^4A^4B^5E<!680 161~v~d630 220V145m-8 ^3y
07|^0c~5>^4A^4B^5E<!630 220V145m-8 ^3y
08|^0c[735 168~v~d680 176~v2
09|^0d[735 134~v~d680 142~v2
10|^0w[735 81~v~d680 89~v2
11|^0c[755 246V202^3s' cy='202~Jd4e3ed
12|^0d[755 246V168^3s' cy='168~Jd4e3ed
13|^0w[755 246V115^3s^005^0p
14|!530 54~t[755 246V54^3s' cy='54~Jd4e3ed
15|^0c[565 194^0y210h169~E~7
16|^0c~8737' cy='202' r='27^0p'/><!737 179v46M714 202h46M737 202l17-15~E~7
17|^0d[565 160^0y176h169~E~7
18|^0w[565 107^0y123h169~E~7
19|!530 54~t[565 46^0y62h169~E~7
20|!530 54~t~8737' cy='54' r='27^0p'/><!737 31v46M714 54h46M737 54l17-15~E~7
21|^0d[710 230V100m-8 10 8 -10 8 10^0l[765 100V220m-8 -10 8 10 8 -10~E~7
22|^0w[745 78a40 40 0 1 0 20 55l-14-2 14 2 2-14~E~7
23|^4r131~2c2d9e6'/><!775 115v131m-10-131h20m-20 131h20~E~7
24|!720 246l-30-44 20-34-55-53 25-61,#d5a48d[620 153h170,#a7bb~7
25|!660 165Q700 140 680 95L655 118}d6bda0'/><^3e^41[650 246Q655 180 710 118T680 54,#d3a88e%none
26|!620 246Q655 212 665 190L650 246}a7c8de'/><^3e^41[650 246Q655 180 710 118T680 54,#d3a88e%none
27|^3e^41~5>^5F<?660' cy='198~U8eafc8
28|^3e^41~5>^5F<?681' cy='160~U8eafc8
29|^3e^41~5>^5F<?687' cy='91~U8eafc8
30|]677' y='54~185~0192~2c8e0^1W719 61~v~d719 111~v~d719 161~v~d719 211~v2
31|^4r87~2c2d9e6'/>^5G<!565 107^0y123h169^0l[790 202l-24 -87~E~7
32|^4r87~2c2d9e6'/><]674' y='166^1f680 183^1m680' cy='210^18'/><]749' y='79^1f755 96^1m755' cy='123^11680 202L755 115,#c9a990%none
33|]530' y='202~1275~022~2c2d9e6'/><!565 216^0y232h169~E~7'/>^5G<!790 224l-24 -22~E~7
34|^0d~5>^5A^5B<?~p176^11635 240V100m-8 ^3y
35|^0w~5>^5C^5D<?~p123^11635 240V100m-8 ^3y
36|^0c[710 173~v2+758' cy='182^0Xd4e3ed+^05197~Cd4e3ed
37|^0d[710 139~v2+758' cy='148^0Xd4e3ed+^05163~Cd4e3ed
38|!530 224~t[735 200~v~d620 242h70~E~7
39|!530 54~t[735 30~v~d620 72h70~E~7
40|!530 224~t[755 246V224^3s' cy='224~Jd4e3ed
41|^0d~8737' cy='168' r='27^0p'/><!737 145v46M714 168h46M737 168l17-15~E~7
42|^0w~8737^0027^0p'/><!737 92v46M714 115h46M737 115l17-15~E~7
43|!530 224~t~5>^58^59<?~p232^11630 240V150m-8 ^3y
44|^4r53~2c2d9e6'/><]674' y='132^1f680 149^1m680' cy='176^18'/><]749' y='79^1f755 96^1m755' cy='123^11680 168L755 115,#c9a990%none
45|]530' y='168~1275~034~2c2d9e6'/><]674' y='166^1f680 183^1m680' cy='210^18'/><]749' y='132^1f755 149^1m755' cy='176^11680 202L755 168,#c9a990%none
46|!530 224~t[565 216^0y232h169^0l[590 247h45^27
47|^0c~5>^5G<!590 225h45^27
48|^0d[565 160^0y176h169^0l[590 191h45^27
49|^0w[565 107^0y123h169^0l[590 138h45^27
50|!530 54~t[565 46^0y62h169^0l[590 77h45^27
51|!530 224~t~5>^58^59<?~p232^11770 209^1F 30^1D
52|^0c~5>^4A^4B^5E<!770 187^1F 30^1D
53|^0d~5>^5A^5B<?~p176^11770 153^1F 30^1D
54|^0w~5>^5C^5D<?~p123^11770 100^1F 30^1D
55|!530 54^6y~c]729' y='18^1f735 35^1m~p62^11770 39^1F 30^1D
56|^0c[720 246V202^0l[770 187^1F 30^1D
57|^0d[720 246V168^0l[770 153^1F 30^1D
58|^0w[720 246V115^0l[770 100^1F 30^1D
59|!530 54~t[720 246V54^0l[770 39^1F 30^1D
@AST|~Q~P<|'/>~6~M
01|^0z<?560' cy='191^0-efd09a'/><!560 155^45^3z#e3bd86%none
02|^0z<?^05191^0-efd09a'/><!780 155^45^3z#e3bd86%none
03|^0z^5H^5I<?765' cy='70' r='23^0p'/>^2E55v15l10 6~E~7
04|^0z^5H^5I<!665 200V110m0 90h110~E~7
05|^4k 120l48-26~E~7
06|^4k 120l-48-26~E~7
07|^0z^5H^5I~s220h310m-310-8v16m310-16v16~E~7
08|^0z~s222h310M550 240h230m-270-25v14m310-14v14~E~7
09|^1yd8[510 210^2ga4b3cf~8560' cy='210^1seacda6'/>~r200v10~E~7
10|^1yd8[510 210^2ga4b3cf~8^05210^1seacda6'/>~r200v10~E~7
11|^1yd8[510 221^2ga4b3cf~8560' cy='221^1sb9c9e1'/>~r200v21~E~7
12|^1yd8[510 221^2ga4b3cf~8^05221^1sb9c9e1'/>~r200v21~E~7
13|^1yd8[510 232^2ga4b3cf~8560' cy='232^1s9daed0'/>~r200v32~E~7
14|^1yd8[510 232^2ga4b3cf~8^05232^1s9daed0'/>~r200v32~E~7
15|!560 125a^1r 230 0 ^1r-230 0,#b5c9dc~8665^1w30%#d1e0ec+760' cy='90' r='^3A<!768 65a25 25 0^34 0^2w2
16|?720^0B55%#b1c3da'/><!720 65a55 55 0 0 1 0 110}f2f3e8
17|^0z<?560' cy='191' r='^3A<!568 166a25 25 0^34 0^2w2
18|^0z<?^05191' r='^3A<!788 166a25 25 0^34 0^2w2
19|^0z<?665^3B^3A<!673 85a25 25 0^34 0^2w2+765' cy='70' r='23^0p'/>^2E55v15l10 6~E~7
20|^0z<?665^3B^3A<!673 85a25 25 0^34 0^2w~d665 200V110m0 90h110~E~7
21|^4k 120l43 32~E~7
22|^4k 120l-43 32~E~7
23|?575^0B40%#a7c9d7+785^0B^3A<!793 95a25 25 0^34 0^2w~d620 120h133~E~7
24|?565^0B26%#efd09a'/><!565 84^45^3z#e3bd86~8785^0B21%#a7c9d7'/><!600 120h155~E~7
25|?720^3B48%#a4b6cd+620' cy='182' r='23^0p'/><!620 167v15l10 6~E~7
26|?720^3B48%#f0efdf+620' cy='182' r='23^0p'/><!620 167v15l10 6~E~7
27|!560 125a^1r 230 0 ^1r-230 0,#b5c9dc~8675^1w26%#efd09a'/><!675 89^45^3z#e3bd86~8785^1w8%#b1c9ad+675' cy='190^0Xe7cd9e+565^6t.00000000000001^0Xd4b0a2+675' cy='60^0Xb4c9e0
28|!560 125a^1r 230 0 ^1r-230 0,#b5c9dc~8785^1w7%#b0c9ad^2F181.2916512459885~Uc4d5b5+620' cy='181.29165124598853~Ue5ce9d+565^6t.00000000000001~Ue0b69e+620' cy='68.7083487540115~Ub9c6dc^2F68.7083487540115~Ua8bdd9
29|!560 125a^1r 230 0 ^1r-230 0,#b5c9dc~8620^0921%#e3c19b+765' cy='155' r='15%#a6bfd8+710' cy='70~Cd4e3ed
30|!550 76l100 70m-20-102 100 70m-15-80 90 60,#9db6d2~8590' cy='190~Rd4e3ed+770' cy='200~Rd4e3ed
@SOL|~Q~P<?750' cy='60^0-efd09a'/>^0G24^45^3z#e3bd86[|'/>~6~M
01|^3j[580 165l120 108~E~7
02|^3j[565 205l205-78 15 28-205 78}b7cedd
03|510 200Q660 110 820 200,#afc6db[^3j%none
04|700 95l-130 100m130-100 15 100m0-100 85 100,#b9c8be%none
05|^3j[440 200^2bb3c9d8[590 243h45^27
06|^3j[565 205l205-78 15 28-205 78}b7cedd'/><!590 263h45^27
@SEA|~Q~P<|'/>~6~M
01|^1n65^1Y1ca~5>^5J^0G68~w+560^165^3Z
02|^1n65^1Y1ca[560 100v50m-9-50h18M551 150h18*
03|^1n225^1Y1ca~5>^5J^0G68~w+560' cy='185~Ja6c5d8
04|^1n225^1Y1ca[560 140v50m-9-50h18M551 190h18*
05|^1n65^1Y1ca[755 105v80m-9-80h18M746 185h18*
06|?645^7924^4ea+755^7921%#e1d0a~S535 195Q630 160 730 195T820 195*
07|^1n65^1Y1ca[485 145H815,#b7c9d^67
08|^1n225^1Y1ca[732 130h36l-8 12h-20}b3c8d4'/>^0G130v-33m-9 8h18*^1b94~Cdbbd91
09|^1n65^1Y1ca[480 170Q560 100 640 170T800 170,#c1a9a1[600 127v36m-9-36h18M591 163h18*
10|^4j^350^350^350~X[770 109v72m-9-72h18M761 181h18*
11|!480 155q36 -20 72 0t72 0q36 -20 72 0t72 0~X[550 205h144m-144-8v16m144-16v16*
12|!480 150^0v[610 100L760 134M750 125L760 134 747 138*
13|!480 150q39 -32 78 0t78 0q39 -32 78 0t78 0~X[770 120v60m-9-60h18M761 180h18*
14|!480 155q40 -24 ~mq40 -24 ~m~X~5>^5J^0G68~w
15|!480 190^0v~5>^4C<!735 97^2C~p^2G
16|!480 190^0v~5>^4C<!735 105^2C~p^2G'/>~s220h290m-220-12 45 12 50-26 45 26,#cda88f%none
17|!480 185^0v~8630' cy='110~Jb3c4d0+670' cy='133~Jb3c4d0+710' cy='110~Jb3c4d0^1b133~Jb3c4d0
18|^26550 110L730 110M718 103L730 110 718 117*
19|^26660 150L755 85M741 86L755 85 749 98*
20|!480 95^0v~8660' cy='155~Uaac7d7+694' cy='185^0Xaac7d7+728' cy='155^0naac7d7+762' cy='185^0Waac7d7
21|^4j^350^350^350~X[500 225^0Z
22|!480 155q17.5 -19^0F -19^0F -19^0F -19^4f~X[500 220^1C
23|!480 155q17.5 -29^0F -29^0F -29^0F -29^4f~X[500 220^0Z
24|^4jq17.5 -19^0F -19^0F -19^0F -19^4f~X~8750' cy='74^0-e3edf4'/>^0G57~w
25|!480 155q32.5 -24 65 0t65 0q32.5 -24 65 0t65 0~X~8750' cy='74^0-e3edf4'/>^0G57v17l13 7~D500 220^0Z
26|!480 150q19 -30 38 0t38 0q19 -30 38 0t38 0q19 -30 38 0t38 0q19 -30 38 0t38 0~X~8750' cy='72^0-e3edf4'/>^0G55~w+620' cy='104~Ca6c5d8
27|!480 160q39 -28 78 0t78 0q39 -28 78 0t78 0~X~8750' cy='72^0-e3edf4'/>^0G55~w+640' cy='108~Ca6c5d8
28|!480 160q39 -40 78 0t78 0q39 -40 78 0t78 0~X[500 240^0Z
29|^1g]540' y='112^1l^1c
30|^1g]569' y='142^1l^1c
31|^1g]598' y='112^1l^1c
32|^1g]627' y='142^1l^1c
33|^1g]656' y='112^1l^1c
34|^1g]685' y='142^1l^1c
35|^1g]714' y='112^1l^1c
36|^1g]743' y='142^1l^1c
37|!480 190^0v~5>^4C<!735 114^2C~p^2G
38|!480 190^0v~5>^4C<!735 82^2C~p^2G
39|^26550 110L730 110M718 103L730 110 718 117~D500 238^0Z
40|^26590 115L745 115M733 108L745 115 733 122*
41|^26690 155L690 55M683 67L690 55 697 67*
42|!480 175q17.5 -24^0F -24^0F -24^0F -24^4f~X[560 85L730 130M720 120L730 130 717 134*
43|!480 175q40 -24 ~mq40 -24 ~m~X[560 85L730 130M720 120L730 130 717 134*
44|!480 175^0v[480 130^2bb0c6d4[760 138v50m-9-50h18M751 188h18*
45|!480 115^0v[480 170^2bb0c6d4[760 110v50m-9-50h18M751 160h18*
46|!480 130q26 -30^2T30^2T30^62~X[480 190q26 -30^2T30^2T30^62~X[770 130v60m-9-60h18M761 190h18*
47|!480 185^0v~8740^1Z36%#e1ebf2^3a58L740 120M747 108L740 120 733 108*
48|!510 205l80-68 80 68 80-68 60 68~D590 137v68h80,#b9b9ad%none
49|^4jq28 -34^7L34^7L34 56 0t56 0~X[702 110h36l-8 12h-20}b3c8d4'/><!720 110v-33m-9 8h18*+720' cy='74~Cdbbd91
50|!480 160q32.5 -18 65 0t65 0q32.5 -18 65 0t65 0~X~8650' cy='75^0-e3edf4^1E58~w
51|!480 150q27.5 -18 55 0t55 0q27.5 -18 55 0t55 0q27.5 -18 55 0t55 0~X[620 75L750 120M741 109L750 120 736 123*
52|!480 150q40 -33 ~mq40 -33 ~m~X[620 118v64m-9-64h18M611 182h18*
53|!480 155q40 -25 ~mq40 -25 ~m~X~8650' cy='75^0-e3edf4^1E58~w
54|!480 195^6E^3U0^6z~c]644' y='82^4i54~2f0f3f4^1E102V136,#d1a18b~8650' cy='136^0Wd1a18b
55|^26535 135L745 135M733 128L745 135 733 142*
56|^26590 150L720 95M706 93L720 95 712 106*+590' cy='150~Ua6c5d8
@RIV|~Q~P<!|'/>~6~M
01|^1Pdce~S^7NM751 200h18*
02|^1Pdce~S^7NM751 200h18~D735 175L735 120M728 132L735 120 742 132*
03|^1Pdce~S590 110L715 145M705 135L715 145 702 149*
04|^4m6'/>^4D^4E<!580^0M~D619^0M~D658^0M~D697^0M~D736^0M~D775^0M*
05|^1Pdce~S580^0M~D619^0M~D658^0M~D697^0M~D736^0M~D775^0M*
06|575 104Q630 55 702 90T775 180Q715 235 630 203T575 104}c2dce9'/>~r^7O 200h18*
07|575 104Q630 55 702 90T775 180Q715 235 630 203T575 104}c2dce9'/>~r^7O 200h18~D735 175L735 120M728 132L735 120 742 132*
08|^4m6'/>^4D^4E<]545' y='155~1120~065~e
09|^4m6'/>^4D^4E<]545' y='155~195~065^6L~S545 155h120v65*
10|^4m6'/>^4D^4E^1R225L810 225M798 218L810 225 798 232*
11|^1Pdce8'/><]734' y='77^4i54~2f0f3f4^3a95^2C740' cy='^2G
12|^1Pdce8+620' cy='95^2H653' cy='109^2H686' cy='123^2H719' cy='137^2H642' cy='151^2H675' cy='165^2H708' cy='179^2H631' cy='193~Rbbad96
13|690 102q-21 28 0 26 21-2 0-26}a9d0e3'/><!545 195h260^17~c]550^3md2b1a0'/><]600^3me2caa0'/><]650^3mb7cbb5'/><]700^3ma6c9cf'/><]750^3maebed8
14|^1Pdce~S675 95v72m55-72v72m-55-36h55*
15|^1Pdce8'/><]745' y='85~143~022~2c6dbe8'/><]745' y='118~143~022~2c8d2b6'/><]745' y='151~143~022~2e4cca0'/><]745' y='184~143~022~2d7aea7
16|575 104Q630 55 702 90T775 180Q715 235 630 203T575 104}c2dce9'/><!^1Pdce~S780 62q-21 28 0 26 21-2 0-26}a9d0e3
17|^1o20 275-30*
18|^1o30^4n3e4
19|^1o25 275-30*
20|^1o34^4n3e4
21|^1o30 275-30*
22|^1o38^4n3e4
23|^1o35 275-30*
24|^1o42^4n3e4
@EQ|~Q~P<|'/>~6~M
01|^0V^0S<?662' cy='90~Rb899a0+689' cy='133~Rb899a0+716' cy='106~Rb899a0+743' cy='149~Rb899a0+680' cy='122~Rb899a0
02|^0V^0S<]720' y='92~x40~2bacbd6'/>^1S6 14 12 14-18 15 24 15-18 15 6^0N
03|^1h^1S8 14 16 14-24 15 32 15-24 15 8^0N
04|^1h<!480 205h65l15-6 14 12 14-18 15 24 15-18 15 6^0N
05|^0V^0S^1S20 14 40 14-60 15 80 15-60 15 20^0N
06|^1h^1S17 14 34 14-51 15 68 15-51 15 17^0N
07|!600 200v-65l52-43 52 43v65}d1dce4'/><!480 230h65l15-13.5 14 27 14-40.5 15 54 15-40.5 15 13.5^0N
08|^1h<!770 120v110m-9-110h18M761 230h18*
09|^0V^0S<?720^168%#bc999b'/><!720 90v-25*
10|!480 130h65l15-7.5 14 15 14-22.5 15 30 15-22.5 15 7.5h155^758[510 220q45-52 90 0t90 0t90 0*
11|!480 170q40 -38 ~mq40 -38 ~m~X[690 235l80-65 50 65^6xb8c7c8
12|!510 238l120-130 30 18 23-18 130 130}d4c0b5^1E120q-30-40 0-65t35-12M670 115q32-38 10-65,#b9a5a1%none
13|!510 238l120-130 30 18 23-18 130 130}d4c0b5^1E120q-30-40 0-65t35-12M670 115q32-38 10-65,#b9a5a1[480 250h65l15-6.5 14 13 14-19.5 15 26 15-19.5 15 6.5^0N
14|!510 238l120-130 30 18 23-18 130 130}d4c0b5^1E120q-30-40 0-65t35-12M670 115q32-38 10-65,#b9a5a1^3b760' y='65~x20~2c7d6c1'/><^4g92~x20~2d7d8b0'/><^4g119~x20~2e0c5a0'/><^4g146~x20~2d6aca1'/><^4g173~x20~2c0a6b9
15|^0V^0S<!620 125a85 85 0 1 1 25 60l-5-18m5 18 18-5*
16|^0V^0S^1S11 14 22 14-33 15 44 15-33 15 11^0N
17|^0V^0S^1S16 14 32 14-48 15 64 15-48 15 16^0N
18|^0V^0S^1S21.5 14 43 14-64.5 15 86 15-64.5 15 21.5^0N
19|^1h<?^38143~Ub899a0
20|^1h<?670' cy='185~Ub899a0
21|^1h<?640' cy='235~Ub899a0
22|^1h~r152v66m-9-66h18M751 218h18*+760' cy='185~Ca6c5d8
23|^0V^0S^5K^1S8.5 14 17 14-25.5 15 34 15-25.5 15 8.5^0N
24|^0V^0S^5K^1S13.5 14 27 14-40.5 15 54 15-40.5 15 13.5^0N
25|^0V^0S^5K<!500 240^0Z
26|!590 102q60-38 140-5l38 35-110 40-68-33^0L625^0P653^0H681~f^03
27|!590 102q60-38 140-5l38 35-110 40-68-33^0I
28|!610 70l45 28 75 108-20 22-50-40-56-88^0L633^0P661^0H689~f^03
29|!610 70l45 28 75 108-20 22-50-40-56-88^0I
30|!580 104l85 16 25 32 77 28-25 25-92-37^0L641^0P669^0H697~f^03
31|!580 104l85 16 25 32 77 28-25 25-92-37^0I
32|!650 55q55 40 50 90t-35 95l-34-30 20-75^0L649^0P677^0H705~f^03
33|!650 55q55 40 50 90t-35 95l-34-30 20-75^0I
34|!630 98q45-45 85-8l45 38-70 35-65-28^0L657^0P685^0H713~f^03
35|!630 98q45-45 85-8l45 38-70 35-65-28^0I
36|!570 110q80-40 132 0t100 30l-55 30-85-22-92 4^0L665^0P693^0H721~f^03
37|!570 110q80-40 132 0t100 30l-55 30-85-22-92 4^0I
38|!560 184l45-70 50 36 60-80 75 115^0L673^0P701^0H729~f^03
39|!560 184l45-70 50 36 60-80 75 115^0I
40|!685 55l35 26-25 125-35-20^0L681^0P709^0H737~f^03
41|!685 55l35 26-25 125-35-20^0I
42|!570 130l70-8 32 17 45-10 75 25-30 16-85-8-77 7^0L689^0P717^0H745~f^03
43|!570 130l70-8 32 17 45-10 75 25-30 16-85-8-77 7^0I
44|!665 70l36 42-15 32 32 48-32 20-44-60^0L697^0P725^0H753~f^03
45|!665 70l36 42-15 32 32 48-32 20-44-60^0I
46|!720 55l35 30-64 65-43 68-24-24 54-78^0L705^0P733^0H761~f^03
47|!720 55l35 30-64 65-43 68-24-24 54-78^0I
48|!620 90l15 20-15 20-15-20ZM715 125l15 20-15 20-15-20ZM770 190l12 15-12 15-12-15^0L713^0P741^0H769~f^03
49|!620 90l15 20-15 20-15-20ZM715 125l15 20-15 20-15-20ZM770 190l12 15-12 15-12-15^0I
@SW|~Q~P<?7|'/>~6~M
01|~i^1T^1t^2M^3G^4F^5L<?747' cy='124~Rbca18e
02|~i<!640 80q-50 25 0 50M615 65q-85 45 0 90M590 50q-110 60 0 120,#a8b6d2%none
03|~i^0Y35 20-35t25 27^0f[500 220^0Z
04|~i^0Y22 20-22t25 14^0f^3b530' y='195~122~020~2d7bba1'/><]565' y='183~122~032~2d7bba1'/><]600' y='171~122~044~2d7bba1'/><]635' y='159~122~056~2d7bba1
05|~i^0Y30 20-30t25 22^0f~5>^1T^1t<?733' cy='126~Cbca18e
06|^46475 183L595 183M583 176L595 183 583 190*
07|^02^2x^3H^5M^5N^5O<?531' cy='163~Rb4bdd6
08|~i^6Z^6a^6b^6c^6d^6e<]604' y='77^4i54~2f0f3f4'/><!610 85^2C^65^2G
09|^02^1R55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180,#a0b9d4%none
10|^02^2L^1R45L730 111M737 99L730 111 723 99*
11|^46475 183L595 183M583 176L595 183 583 190~D610 125L675 125M663 118L675 125 663 132*
12|^3D500 230^0Z
13|^3D500 230^1C
14|^3D490 145q70-65 140 0t140 0,#abb9d4%none
15|^02^2L<]500' y='230~120~015~2c2b2cd'/><]530' y='216~120~029~2c2b2cd'/><]560' y='202~120~043~2c2b2cd'/><]590' y='188~120~057~2c2b2cd'/><]620' y='174~120~071~2c2b2cd
16|~i^2x<!505 220h180,#d2b8a2%none
17|~i^0Y30 20-30t25 22^0f[640 80q-50 25 0 50M615 65q-85 45 0 90M590 50q-110 60 0 120,#a8b6d2%none
18|~i^2x^3H^5M^5N^5O<?531' cy='163~Rb4bdd6+568' cy='204~Rb4bdd6
19|^02^2x^3H^5M^5N^5O<?531' cy='163~Rb4bdd6+568' cy='204~Rb4bdd6+605^094%#b4bdd6+642' cy='141~Rb4bdd6'/><!525 215h210*
20|^02<!675 125a55 55 0 0 1 110 0M660 125a70 70 0 0 1 140 0,#9bbbd0%none
21|^46500 220^1C
22|^46500 220^0Z
23|^02^2x^3H<!500 220^1C
24|^02^2x^3H<!500 220^0Z
25|~i<]604' y='77^4i54~2f0f3f4'/><!610 85^2C^65^2G'/><!500 220^1C
26|^46475 183L595 183M583 176L595 183 583 190~D500 220^1C
27|^3D500 240^1C
28|^3D500 240^0Z
29|^02^2L^1R50L730 110M737 98L730 110 723 98~D500 240^1C
30|^02^2L^1R50L730 135M737 123L730 135 723 123~D795 150v50m-9-50h18M786 200h18*
31|^3D680 125L785 125M773 118L785 125 773 132~D500 240^1C
32|^02^2L^1R50L730 110M737 98L730 110 723 98^17~c]510' y='215~1140~011~2b0c3d8
33|~i^1T^1t^2M^3G^4F^5L<?747' cy='124~Rbca18e+704^095%#bca18e+723' cy='123~Cbca18e+742' cy='99~Rbca18e+699' cy='122~Jbca18e+718' cy='98~Cbca18e
34|~i^1T^1t^2M^3G<?745^1Z22[723 85h44m-22-22v44*
35|~i^0Y13 20-13t25 5^0f^3b545' y='210~125~015~2d8c6ab
36|~i^0Y23 20-23t25 15^0f^3b545' y='195~125~030~2d8bda3
37|~i^0Y38 20-38t25 30^0f^3b545' y='173~125~052~2d4ae98
38|~i^0Y12 20-12t25 4^0f~5>^1T<?714' cy='103~Jbca18e
39|~i^0Y19 20-19t25 11^0f~5>^1T^1t^2M<?752' cy='102~Rbca18e
40|~i^0Y26 20-26t25 18^0f~5>^1T^1t^2M^3G^4F<?728' cy='101~Cbca18e
41|~i^0Y34 20-34t25 26^0f~5>^1T^1t^2M^3G^4F^5L<?747' cy='124~Rbca18e+704^095%#bca18e
@PWR|~Q~P<|'/>~6~M
01|^1d-75 120~D700 100^2D^28e3c594'/><^2a^2c5ca%none
02|^1d-75 120~D510 230h60l25-35 30 35h25l40-65 30 65h85*
03|^1d-75 120*'/>^2N^2O^5P<]675' y='211~126~019~e'/><]720' y='192~126~038~e
04|^1d-75 120~D510 220q70-75 140-35t155-38,#b6bccd%none
05|^1d-75 120~D^7I<]669' y='176~122~024~2eef3f4
06|?^4vef'/>^4G^5Q<!780 120^2D^28e3c594
07|?^4vef'/>^4G^5Q<!540 220h92m-92 10h120*
08|!560 190l45-77h167l-45 77}a5bfd3'/>^5R^5S<?740^0q30%#ead3a2^3a22v-10m0 96v10m-43-53h-10m96 0h10,#d6bc8b%none
09|^4w-43m57 43 67-28m-67 28-9 76*'/>^4H<!490 235^3C*
10|^4od9e4'/>^4I^4J^0G210L800 210M789 203L800 210 789 217*
11|^1k^14<!690 40q25 30 4^3-^42-57 2 22 ^3td7b09b
12|^1k^14<?^01135^77b3b3ce^2m(0^2f^2m(60^2f^2m(120^2f
13|^1k^14<!680 98q-75-60 20-84^2p'/><!660 125^30%none
14|^4od9e4'/>^4I^4J<!755 90L755 195M762 184L755 195 748 184*
15|^4od9e4'/>^4I^4J<!755 210L755 105M748 116L755 105 762 116*
16|]575' y='106~1178~088~2c3d8df'/><]753' y='130~113~040~e'/><]585' y='116~198~068~2afc9b~d607 150h29m-14-14v28M711 150h25~D600 225L730 225M719 218L730 225 719 232~D730 246L600 246M611 253L600 246 611 239*
17|^1d-75 120~D520 205L625 205M614 198L625 205 614 212~D810 205L745 205M756 212L745 205 756 198*
18|!560 190l45-77h167l-45 77}a5bfd3'/>^5R^5S<^4w-43m57 43 67-28m-67 28-9 76*'/>^4H^0U~7
19|^1d-75 120*+760^0B^1a772 104^1jM760 95^1q%none
20|^0t76^0Eee'/>^5T<?765^0B^1a777 104^1jM765 95^1q%none
21|!700 130q-75-60 20-84^2p'/><!680 157^30[770 110^2D^28e3c594^0g
22|!580 160l^3nd2dee5'/>^3I^1R110^2D^28e3c594
23|^1k^14<!642 125l18-60 63^2t#b^31660 65^2ye5e6~5>^0U~7
24|^1k^14<!720 57q25 30 4^3-^42-57 2 22 ^3td7b09b^0g
25|?^01135^77b3b3ce^2m(0^2f^2m(60^2f^2m(120^2f^0g
26|^4od9e4'/>^4I^4J^0U~7
27|^4w-43m57 43 67-28m-67 28-9 76*'/>^4H<!560 190l45-77h167l-45 77}a5bfd3'/>^5R^5S^0U~7
28|^1d-75 120~D520 215h135m80 0h70,#c5afaa%none
29|?650^32650 118^0_~D760 100^2D^28e3c594
30|^1k^14~r100^2D^28e3c594'/>^2N^2O<]630' y='173~126~057~e
31|^6O 80^4sh62M640 194h62*'/>^5U~r62q25 30 4^3-^42-57 2 22 ^3td7b09b^0g
32|!520 185h285l-32 45H560}b9cfdd'/>^5V^5W^5X~r75^2D^28e3c594'/><!570 95L680 95M669 88L680 95 669 102*
33|!580 160l^3nd2dee5'/>^3I<!630 190h110m-95 0v-12h80v12~D680 102q25 30 4^3-^42-57 2 22 ^3td7b09b
34|^4w-43m57 43 67-28m-67 28-9 76*'/>^4H<?770' cy='72' r='30%#ead3a~d770 29v-10m0 96v10m-43-53h-10m96 0h10,#d6bc8b~5>^0U~7
35|?620^32620 118^0_~D640 232V80h62v152M625 80^4sh62M640 194h62~D755 103^0a
@GHG|~Q~P<!|~5>~6~M
01|^2i^5Y^5Z^2P~s^33
02|^06660 88^04~5>^5a^5b^5c^3J^5d^5e^5f^5g~s^33
03|^2i^5h^5i^2P~s^33
04|^06650^7K<!^06705 75^04[^06705 185^04[^06668 93^04[^06742 167^04~5>^3J<?650' cy='130'^0D+760' cy='130'^0D+705' cy='75'^0D+705' cy='185'^0D+668' cy='93'^0D+742' cy='167'^0D'/>~s^33
05|^2i^5Y^5Z^2P<^2a^2c5ca
06|^06660 88^04~5>^5a^5b^5c^3J^5d^5e^5f^5g<^2a^2c5ca
07|^2i^5h^5i^2P<^2a^2c5ca
08|^06650^7K<!^06705 75^04[^06705 185^04[^06668 93^04[^06742 167^04~5>^3J<?650' cy='130'^0D+760' cy='130'^0D+705' cy='75'^0D+705' cy='185'^0D+668' cy='93'^0D+742' cy='167'^0D'/><^2a^2c5ca
@AGR|~Q~P<!|'/>~6~M
01|570 ^1I^1M^3K^3L^0U~7
02|^1J<!570 ^1I^1M^0U~7
03|^1J^0U~7
04|^1J<!710 228v^2um0^2z 2-30 30m0^2k~5>^2N^2O<]630' y='173~126~057~e
05|^1J^0G58^0a^0g
06|^1J<]665' y='85~172~075~2d8d7bd'/><!665 85l36-18 36 18M680 132h42*
07|630 208v^2um0^2z 2-30 30m0^2k[700 105q55^29 ^2Aa9c7d8+790^094%#879eaf'/>^2N^2O^5P<]675' y='211~126~019~e
08|^1J<!755 208v^2um0^2z 2-30 30m0^2k[505 215q65-30 ^6G#9bb5ca%none
09|565 135h145l25-28 35 12 18 45-42 10-22 51h-15v-53h-90v53h-15v-54h-39}c6d4cf'/><^2a^2c5ca%none
10|600 208v^2um0^2z 2-30 30m0^2k[690 198v^2um0^2z 2-30 30m0^2k[780 218v^2um0^2z 2-30 30m0^2k%none
11|520 185h285l-32 45H560}b9cfdd'/>^5V^5W^5X<!655 90q55^29 ^2Aa9c7d8+745' cy='85~R879eaf
12|595 145q55^29 ^2Aa9c7d8+685' cy='140~R879eaf'/><!700 180q55^29 ^2Aa9c7d8+790' cy='175~R879eaf'/><!560 90h245v146H560Z*
13|^1J~s245h310m-310-8v16m310-16v16*
14|570 ^1I^1M^3K^3L<!^1J<?785' cy='70' r='29%#d7e3ea'/><!785 41v29h29,#a3b9~7
15|^7I^14<]710' y='90~165~068~2d7d8bf^0g
@WAT|~Q~P<|'/>~6~M
01|^6P52h55*'/>^4K^4L<!780 153^0a
02|!700 78^0a'/>^3M<^2n^43
03|!580 160l^3nd2dee5'/>^3I<!655 150h70v32h-38v45m-22 0h44*
04|^6P52h55*'/>^4K^4L^3M<^2n^43
05|!^1J~r58^0a^0g
06|!580 160l^3nd2dee5'/>^3I~r68^0a^0g
07|^1k^14~r53^0a^0g
08|!490 200^3C*+^4vef'/>^4G^5Q<!780 23^0a
09|!630 68^0a^1b145' r='^1a762 129^1jM750 120^1q%none
10|?630' cy='95^1zb4cbd~S630 113^0_~D760 88^0a
11|!490 125^3C~D490 175^3C~D490 225^3C~D780 33^0a
12|!490 200^3C~D525 120h140v72h100v-52h55*'/>^4K^4L^0U~7
@IND|~Q~P<!5|'/>~6~M
01|35^6N^0U~7
02|35^6N^2d120V58h170m-130 0v62m130-62v70*
03|80 160l^3nd2dee5'/>^3I<?740^32740 118^0_*^0g
04|10^7H^6W<!695 100q55^29 ^2Aa9c7d8+785' cy='95~R879eaf^0g
05|35^6N<]^0Q100~160~060^6L~S715 115h30v30h-30Z M700 110h-18m18 18h-18m18 18h-18m78-36h18m-18 18h18m-18 18h18*
06|00 145l145-14 65-65 25 5-32 61 84 12 24 20-108-3 32 60-25 5-65-65-145-10}bacfdd^2F90^1zb4cbd~S730 108^0_*
07|00 145l145-14 65-65 25 5-32 61 84 12 24 20-108-3 32 60-25 5-65-65-145-10}bacfdd'/><]^0Q180~170~046~e
08|20 185h285l-32 45H560}b9cfdd'/>^5V^5W^5X<]570' y='145~162~038~2b8cbd5'/><]642' y='145~162~038~2c7d5ce'/><]714' y='145~162~038~2d8c8b6
09|50 190v-65q0-15 15-15h210q20 0 20 20v60}c5d6e2'/>^5j^5k^5l^5m^5n^5o^5p<!520 242h300*
10|50 190v-65q0-15 15-15h210q20 0 20 20v60}c5d6e2'/>^5j^5k^5l^5m^5n^5o^5p<?750' cy='55^1zb4cbd~S750 73^0_*
11|50 190v-65q0-15 15-15h210q20 0 20 20v60}c5d6e2'/>^5j^5k^5l^5m^5n^5o^5p<]720' y='64~165~040~e
12|00 145l145-14 65-65 25 5-32 61 84 12 24 20-108-3 32 60-25 5-65-65-145-10}bacfdd+765' cy='80^0-e0eaf0'/>^2E63v17l12 8*
@ENV|~Q~P<|'/>~6~M
01|?675^32675 118^0_*+555' cy='70~Jbec5cc+592' cy='101~Jbec5cc+629' cy='132~Jbec5cc+666' cy='83~Jbec5cc+703' cy='114~Jbec5cc+740' cy='145~Jbec5cc+777' cy='96~Jbec5cc
02|!570 ^1I^1M^3K^3L^3M<^2n^43
03|!645 145q55^29 ^2Aa9c7d8+~p140~R879eaf'/>^3M<^2n^43
04|!^2i^5Y^5Z^2P<?590' cy='90^1zb4cbd~S590 108^0_*
05|!^06660 88^04~5>^5a^5b^5c^3J^5d^5e^5f^5g<^1k<]669' y='176~122~024~2eef3f4
06|!^2i^5h^5i^2P<!510^7H<!575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80,#a9bea1%none
07|!600 145q45-70 100 0 55-70 100 0q-50-35-^4ta7bdce'/>^3M<^2n^43
08|!700 60l70 25v65q0 45-70 85-70-40-70-85V85}c4d9ce'/><^2n,#9dbda7[620 164h104l30-27 40 20-30 25h-30l-10 44h-17v-45h-60v45h-17}bdcbd0
09|!645 145q55^29 ^2Aa9c7d8+~p140~R879eaf'/>~s230h295*
10|?680^32680 118^0_*+^4vef'/>^4G<?^01140~Ua6c5d8
@RES|~Q~P<|~5>~6~M
01|!570 ^1I^1M<!707 180l18-60 63^2t#b^31725 120^2ye5e6~5>^6-
02|^6O 80^4sh62M640 194h62*'/>^5U<?780^00^1a792 99^1jM780 90^1q
03|^6P52h55*'/>^4K^4L<!745 72q25 30 4^3-^42-57 2 22 ^3td7b09b+^6590' r='^1a622 74^1jM610 65^1q
04|!642 170l18-60 63^2t#b^31660 110^2ye5e6~8780^09^1a792 84^1jM780 75^1q
05|!562 175l18-60 63^2t#b^31580 115^2ye5e6[692 205l18-60 63^2t#b^31710 145^2ye5e6~5>^6-
06|!570 ^1I^1M^3K^3L<?^0590' r='^1a792 74^1jM780 65^1q
07|!642 170l18-60 63^2t#b^31660 110^2ye5e6[510 100l295 125,#baaeb2
08|^6O 80^4sh62M640 194h62*'/>^5U<!780 85L780 195M787 184L780 195 773 184^66
09|!570 ^1I^1M^1R205h75m-45 0v-55m-30 55 30-25 30 25^66
10|?650^09^1a662 84^1jM650 75^1q[505 215q65-30 ^6G#9bb5ca~8780^32780 118^0_^66
@BIO|~Q~P<|'/>~6~M
01|?744^16^6B727' cy='128'~q701' cy='119'~q701' cy='91'~q727' cy='82'~q720^1611%#e1c99a'/><!720 138v100,#a5bd9f%none
02|?639^00^6B622' cy='138'~q596' cy='129'~q596' cy='101'~q622' cy='92'~q615^0011%#e1c99a'/><!615 148v100,#a5bd9f~8759' cy='85'~q742' cy='108'~q716' cy='99'~q716' cy='71'~q742' cy='62'~q735^1Z11%#e1c99a'/><!735 118v100,#a5bd9f~8814' cy='175'~q797' cy='198'~q771' cy='189'~q771~f^6B797' cy='152'~q790' cy='175' r='11%#e1c99a'/><!790 208v100,#a5bd9f%none
03|!700 150q-75-60 20-84^2p'/><!680 177^30[570 150q80-100 120 30-50 75-120-30}d7cc95
04|!700 70l25 48 45-8-18 39 35 30-60 12-27 46-23-46-60-12 35-30-18-39 45 8}d6b2a6
05|!630 95q-75-60 20-84^2p'/><!610 122^30[750 180q-75-60 20-84^2p'/>^1R207^30[490 244h330,#a6b8ac%none
06|!570 ^1I^1M<?710' cy='65~Jd9c99b+728' cy='96~Jd9c99b+746' cy='127~Jd9c99b+764' cy='78~Jd9c99b+782' cy='109~Jd9c99b
07|!570 ^1I^1M^3K^3L<?740' cy='65~Ud5c4a0+757' cy='83~Ud5c4a0+774' cy='101~Ud5c4a0+791' cy='119~Ud5c4a0
08|?740^0q30%#ead3a2^3a22v-10m0 96v10m-43-53h-10m96 0h10,#d6bc8b~5>^2N^2O^5P<]675' y='211~126~019~e'/><]720' y='192~126~038^6L~S505 215q65-30 ^6G#9bb5ca%none
09|?740^0q30%#ead3a2^3a22v-10m0 96v10m-43-53h-10m96 0h10,#d6bc8b[650 170q-75-60 20-84^2p'/><!630 197^30~5>^2N^2O<]630' y='173~126~057~e
10|!490 244h330,#a6b8ac[620 145v80m-35-60 70 40m-70 0 70-40M745 175v50m-22-38 44 26m-44 0 44-26,#b5d1e5%none
11|?705' cy='140' r='24%#b8c4b~d705 116q-80-70-68 35 38 50 68-11 30 61 68 11 12-105-68-35M705 116V98m-15-10 15 10 15-10~D780 100q20 20 0 40m10-60q40 40 0 80*
12|!590 120q45-70 100 0 55-70 100 0q-50-35-^4ta7bdce'/><!570 220L775 180M763 175L775 180 766 189*
13|!520 120q45-70 100 0 55-70 100 0q-50-35-^4ta7bdce'/><!630 185q45-70 100 0 55-70 100 0q-50-35-^4ta7bdce
14|?^01140' r='20%#b4c7b~d700 120q-75-75-70-10 5 60 70 30 65 30 70-30 5-65-70 10M700 120V80m-15-15 15 15 15-15*
15|]570' y='75~1210~0160~2dbe7e7'/><!595 115h160m-160 30h160m-160 30h100M745 210l50-110*
@GLB|~Q~P<^0t76^0Eee'/>^5T<|'/>~6~M
01|^2B'30%#ead3a2'/>^5q<?658^165%#9fb5c7+685' cy='155~J9fb5c7+712^165%#9fb5c7+739' cy='155~J9fb5c7
02|^2B'25%#b9cfe4+658^165%#9fb5c7+685' cy='155~J9fb5c7+712^165%#9fb5c7+739' cy='155~J9fb5c7
03|^2B'30%#ead3a2'/>^5q^2480v100m25-120v140m50-140v140m25-120v100,#bfd0dd%none
04|^2B'25%#b9cfe4^1E80v100m25-120v140m50-140v140m25-120v100,#bfd0dd%none
05|!510 ^33[650 80v100m25-120v140m50-140v140m25-120v100,#bfd0dd%none
06|^2B'30%#ead3a2'/>^5q<!645 95v60*
07|^2B'25%#b9cfe4'/><!685 95v60*
08|!510 ^33[725 95v60*
@CLM|~Q~P<^0t76^0Eee'/>^5T<|'/>~6~M
01|!650 75q50-35 100 0m-100 15q50-35 100 0~D650 105L750 105M739 98L750 105 739 112*
02|!650 185q50 35 100 0m-100-15q50 35 100 0~D650 160L750 160M739 153L750 160 739 167*
03|?680' cy='92^1sd3b9b1+680' cy='165^1sa8c5d9
04|?650' cy='92^0sd3b9b1+^38135^0sa8c5d9+740' cy='95^0sd3b9b1+770' cy='155^0sa8c5d9
@FIN|~Q~P<|>~6~M
01|^13^2QN225</text
02|^13^2QTOPIX</text
03|^13^2QG250</text
04|^13^2QDJIA</text
05|^13^2QNASDAQ</text
06|^13^2QS&amp;P 500</text
07|~KUSD~O
08|~KEUR~O
09|~KEUR~A^6Q^6R^6SUSD~A^6T<!^6m^6o*'/
10|~KGBP~O
11|~zJP 10Y~l
12|~zUS 10Y~l
13|!510 200l36-20 28 39 44-102 35 82 34-120 31 115 42-35 45 15^17~c^1V740^2W^2X20~TVIX</text
14|^4p~2c4ced4'/>^4M~W740' y='57~_WTI</text
15|^4p~2c4ced4'/>^4M~W740' y='57~_BRENT</text
16|!700 68q30 35 0 65 35-12 36-48 53 92-36 125-80-24-43-88 0 30 20 25-22-44 23-79}dbb5a0'/>~W740' y='55~_HH</text
17|]630' y='105^6C87~2e5d3a5'/>^5rAu</text
18|]630' y='105^6C87~2d8e0e5'/>^5rAg</text
19|]630' y='105^6C87~2d8b6a6'/>^5rCu</text
20|?^01135' r^0r^01135^1_^0Q142~j20~TBTC~A~W780' y='205~_JPY</text
21|?^01135' r^0r^01135^1_^0Q142~j20~TETH~A~W780' y='205~_JPY</text
22|^13~W710' y='66~_N225 Δ</text
23|~KUSD^6_^17~c^1V^0Q210~j24~TΔ</text
24|~nRELEASE~A^4N^2E58~w'/
25|~nSTATISTICS~A<]545' y='195~128~030~e'/><]588' y='173~128~052~e'/><]631' y='151~128~074~e'/
26|~F590 95~98~I<?745' cy='140' r^0r745' cy='140^1_745' y='147~j20~TGDP</text
27|^13~W710' y='67~_GDP Δ</text
28|]660' y='108~1112~098~2cddbdc'/>^4O<?^0590' r^0r^0590^1_780' y='97~j20~TCPI</text
29|^13~W700^2W^2X18~TDEFLATOR</text
30|^3k^44>^4P^2l/
31|^1N^1u<?^0586' r^0r^0586^1_780' y='93~j20~TS</text
32|^0e<!580 85L760 85M749 78L760 85 749 92*'/
33|^0e~r85L580 85M591 92L580 85 591 78*'/
34|^0e<!580 77L760 77M749 70L760 77 749 84~D760 100L580 100M591 107L580 100 591 93*'/
35|^3k^44>^4P^2d85L680 85M669 78L680 85 669 92*'/
36|!676 70h46m-35 0v55l-48 83q-7 20 14 20h92q21 0 14-20l-48-83V70^6xd6e6e9'/>^4Q<?^38195~Ja6c5d8'/>^2l/
37|^3h~e'/>^3N^3O^3P^4R~W720' y='50~_GDP</text
38|^1N^1u^3Q^2I^2JDEBT</text
39|^1N^1u<?780^6J^0r780^1Z29%~c^1V780' y='92~j20~TAu</text
40|^1i'/>^2R<?765' cy='90' r^0r765' cy='90^1_765' y='97~j20~TC</text
41|^3h~e'/>^3N^3O^3P^4R~W720' y='50~_GNI</text
42|~F590 95~98~I<?745' cy='140' r^0r745' cy='140^1_745' y='147~j20~TGNI</text
43|~F590 80~97~I^5s^6V~W730^2W^2X18~TGDP / P</text
44|^1N^1u^2l/
45|^1N^1u<!560 245L780 245M769 238L780 245 769 252*'/
46|^13<^3h~e'/>^3N^3O^3P^2d160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30,#e7eef2~5
47|^1N^1u^3Q^2I^2JTAX</text
48|^1N^1u<?780^6J^0r780^1Z29%~c^1V780' y='92~j20~TREV</text
49|^0e<!570 100h210m-210-18v36m210-36v36^17~c^1V675' y='80~_X - M</text
50|^3k^44>^4P~r85L630 85M641 92L630 85 641 78*'/
51|~z1M~l
52|~z2M~l
53|~z3M~l
54|~z4M~l
55|~z6M~l
56|~z1Y~l
57|~z2Y~l
58|~z3Y~l
59|~z5Y~l
60|~z7Y~l
61|~z20Y~l
62|~z30Y~l
63|~nTIPS~A^2K5Y~l
64|~nTIPS~A^2K7Y~l
65|~nTIPS~A^2K10Y~l
66|~nTIPS~A^2K20Y~l
67|~nTIPS~A^2K30Y~l
68|^1K10Y~A^152Y~A^3E<!560 236h240*'/
69|^1K10Y~A^153M~A^3E<!560 236h240*'/
70|^1K30Y~A^155Y~A^3E<!560 236h240*'/
71|~KAUD~O
72|~KCAD~O
73|~KCHF~O
74|~KCNY~O
75|~KHKD~O
76|~KSGD~O
77|~KKRW~O
78|~KINR~O
79|~KIDR~O
80|~KMYR~O
81|~KTHB~O
82|~KPHP~O
83|~KNZD~O
84|~KSEK~O
85|~KNOK~O
86|~KDKK~O
87|~KPLN~O
88|~KCZK~O
89|~KHUF~O
90|~KRON~O
91|~KISK~O
92|~KMXN~O
93|~KBRL~O
94|~KZAR~O
95|~KTRY~O
96|~KILS~O
97|^1K5Y N~A^155Y R^3o
98|^1K7Y N~A^157Y R^3o
99|^1K10Y N~A^1510Y R^3o
100|^1K20Y N~A^1520Y R^3o
101|^1K30Y N~A^1530Y R^3o
@SOC|~Q~P<|>~6~M
01|^0t44%#c2d4d2'/>^4S^4T<!731 161L742 172*+742' cy='172~C~u700 174L700 189*+^01189~C~u669 161L658 172*+658' cy='172~C^1-^4U^4V<!669 99L658 88*+658' cy='88~C~u700 86L700 71*+^0171~C~u731 99L742 88*+742' cy='88~C^1-^3Q^2I^2JFLU</text
02|^0t44%#c2d4d2'/>^4S^4T<!736 156L748 165*+748' cy='165~C~u714 172L718 186*+718' cy='186~C~u686 172L682 186*+682' cy='186~C~u664 156L652 165*+652' cy='165~C^1-^4U^4V<!664 104L652 95*+652' cy='95~C~u686 88L682 74*+682' cy='74~C~u714 88L718 74*+718' cy='74~C~u736 104L748 95*+748' cy='95~C^1-~W^0Q216~j15~TCOVID-19</text
03|^0t44%#c2d4d2'/>^4S^4T<!722 168L730 181*^2F181~C~u678 168L671 181*+671' cy='181~C^1-^4U^4V<!678 92L671 79*+671' cy='79~C~u722 92L730 79*^2F79~C~u665 100q-24 25 0 55t65 35*'/
04|~F610 95~98~I<]690' y='63~124~0125~2e8edef'/><!702 112v78,#d4a69c~8702' cy='196' r='24%#d4a69c'/
05|!700 235V75m0 47q-40-5^3dm0 32q40-5 36-34-30 2-36 34m0^4u~5>^5t^4O^2o^36^2q9'/
06|!555 155l35-53h137l50 53v46H555}c8dbe4+603' cy='201' r='18^3Z+736' cy='201' r='18^4e~S590 155h145~D520 240h290*'/
07|^1i'/>^2R<!700 68q30 35 0 65 35-12 36-48 53 92-36 125-80-24-43-88 0 30 20 25-22-44 23-79}dbb5a0'/
08|^1i'/>^2R<!630 172l32-48-8 42h38l-32 48*'/
09|^1i'/>^2R<!700 70q-83 105 0 130 83-25 0-130}b6d4e5'/
10|]550' y='100~1240~0104~2c7d9e4'/><]570' ^4q3'/><]622' ^4q3'/><]674' ^4q3'/><]726' ^4q3+602' cy='210' r='12^3Z+740' cy='210' r='12^4e~S530 233h280*'/>^4N^2E58~w'/
11|!510 144l140-10 67-62 23 7-31 56 85 13 20 17-106-3 32 58-23 7-67-64-140-9}bcd1df'/>^4N^2E58~w'/
12|~nNEWS~A~W690' y='60~_OSAKA</text
13|~nNEWS~A~W690' y='60~_SUITA</text
14|~nNEWS~A^5u^4Q<?^38195~Ja6c5d8'/
15|~nLAW~A<^1N^2d229h240M560 215h220M578 112^4h^4hv103*'/
16|~F^19~h~6^5v^0R~h</g
17|~F^19~h~6<!780 170v53q12 0 12-12*'/
18|~F620 90~98~I<^2-<?710' cy='132^0sd7c5c4'/
19|~F610 100~97~I<?760^0028^0E^1W760 98~w'/
20|^3h~e'/>^3N^3O^3P^4R<~F^19~h</g
21|^2-^3R^3S<!674 143l19 20 35-45,#91b3aa~5
22|]620' y='120~1154~093~2cadce4'/><!669 120V95h56v25m-105 35h154^17~c~F590 90~97)'>^0R~h</g
23|~F640 100~98~I^2o^36^2q9'/
24|]560' y='150~1220~053~2d6e4e8+592' cy='134^1za6c5d~S550 120v110m240-80v80M550 203h240*'/>^2o^36^2q9'/
25|^2r'/>^1U^4W^4X^4Y$~A^2l/
26|]652' y='65~194~0173~2b9d0de'/><]661' y='80~176~0130~2e6edf1+699' cy='223~Ca6c5d~S585 105l115 38 86-65m-86 65 85 66m-85-66-112 70*'/>^5w^5x^5y^5z<?588' cy='213' r='14^3Z'/
27|~F^19~h~6^5s<!540 203l52-30 44 15 52-60 45 25 58-50*'/
28|^2-^3R^3Q^2I^2JBIRTH</text
29|~F610 105~98~I^3Q^2I^2JMORTALITY</text
30|~F570 105~972~I^6X^0R~h~6<!690 110L790 110M779 103L790 110 779 117*'/
31|~F630 100~985~I<~F755 110~975~I<!780 170v53q12 0 12-12*'/
32|~F650 95~99~I<~F755 145~948)'>^0R~h</g
33|~F620 130~955~I<~F700 130~955~I<~F780 130~955~I^2l/
34|^2-^3R^4x^1U~W720^2W^2X15~TNEONATAL</text
35|^2-^3R<?765' cy='76' r='28^0E^1W765 59~w'/
36|!637 170l78-78 27 27-78 78}c4d9dc'/><!725 88l20-20m-5-5 20 20M651 195l-30 30*'/>^3S^5-~W^0Q56~_DPT</text
37|!637 170l78-78 27 27-78 78}c4d9dc'/><!725 88l20-20m-5-5 20 20M651 195l-30 30*'/>^4x^1U~W^0Q56~j15~TMEASLES</text
38|^2r'/>^1U^4W^4X^4Y$~A<~F580 95~97)'>^0R~h</g
39|^2r'/>^1U<^0t44%#c2d4d2'/>^4S^4T<!722 168L730 181*^2F181~C~u678 168L671 181*+671' cy='181~C^1-^4U^4V<!678 92L671 79*+671' cy='79~C~u722 92L730 79*^2F79~C^1-~W^0Q60~_TB</text
40|~F650 95~99~I<^2-^3R^2o^36^2q9'/
41|~F610 90~985~I<~F755 90~985~I<!695 110h18v21h21v18h-21v21h-18v-21h-21v-18h21}a6bfb9'/
42|^2r'/>^1U^4W^4X^4Y$~A<~F590 90~97~I~W^0Q58~j15~TPER CAPITA</text
43|^2r'/>^1U^4W^4X^4Y$~A<^1N^2d229h240M560 215h220M578 112^4h^4hv103*'/
44|~nL / CAPITA~A^2o^36^2q9'/
45|~nPREVALENCE~A^2o^36^2q9'/
46|!700 58l63 24v59q0 52-63 88-63-36-63-88V82}c6dbd5'/>^5-<~F600 95~98~I~W730' y='250~j15~TPUBLIC HEALTH</text
47|^2r'/>^1U^3S^5-<?^0575' r='28^0E^1W780 58~w'/
@LAB|~Q~P<~F|>~6~M
01|^19~h~6<]620' y='120~1154~093~2cadce4'/><!669 120V95h56v25m-105 35h154*'/
02|^19~h~6~W700^2W^2X22~TF</text
03|^19~h~6~W700^2W^2X22~TM</text
04|610 115~97~I<]620' y='120~1154~093~2cadce4'/><!669 120V95h56v25m-105 35h154*'/>^4N^2E58~w'/
05|620 95~98~I<!700 235V75m0 47q-40-5^3dm0 32q40-5 36-34-30 2-36 34m0^4u~5
06|590 95~98~I<^3k^44><]748' y='78~127~0157~e'/
07|590 95~98~I<^1i'/><^6DM655 235v-58h40v58*'/
08|^19~h~6^5v^0R~h~6^2l/
09|610 105~98~I^5s<!540 203l52-30 44 15 52-60 45 25 58-50*'/
10|610 105~98~I^3S<!674 143l19 20 35-45,#91b3aa~5
@EDU|~Q~P<|>~6~M
01|^1i'/>^2R<!675 70v-34h70v24h-70*'/>^5_^2S^3T~W^0Q56~j16~TPRIMARY</text
02|^1i'/>^2R<!675 70v-34h70v24h-70*'/>^5_^2S^3T~W^0Q56~j16~TSECONDARY</text
03|]565' y='90~1110~0128~2c2d5e2'/>^2S^3T^2d95l150-55 105 55-105 43}b6cddd'/
04|]565' y='90~1110~0128~2c2d5e2'/>^2S^3T<?790^6J^0r790^1Z29%~c^1V790' y='92~j20~T$</text
05|~F615 95~98~I^5_^2S<!678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58*'/
06|~F575 90~99~I<~F700 145~955~I<~F770 145~955)'>^0R~h</g
@SCI|~Q~P<|'/>~6~M
01|~F610 90~98~I^5u^4Q<?^38195~Ja6c5d8
02|~F610 90~98~I<]650' y='95~1102~098~2c4d7de'/><]675' y='119~152~050~2e4ea^1W670 95V75m20 20V75m20 20V75m20 20V75M670 193v20m20-20v20m20-20v20m20-20v20M650 118h-20m20 25h-20m20 25h-20m122-50h20m-20 25h20m-20 25h20*
03|~nPATENT~A<^1i'/><^6DM655 235v-58h40v58*
04|~nPATENT~A<^0t74^0Eee'/><!626 130h148M700 56q-60 74 0 148m0-148q60 74 0 148M637 94h126M637 166h126*
05|~nDESIGN~A<!655 100l80 44-80 44Z*
06|~nDESIGN~A<^0t74^0Eee'/><!626 130h148M700 56q-60 74 0 148m0-148q60 74 0 148M637 94h126M637 166h126*
07|]565' y='90~1110~0128~2c2d5e2'/>^2S^3T^5u^4Q<?^38195~Ja6c5d8
@ICT|~Q~P<|'/>~6~M
01|]652' y='65~194~0173~2b9d0de'/><]661' y='80~176~0130~2e6edf1+699' cy='223~Ca6c5d~S755 80q40 30 0 60m15-75q60 45 0 90*
02|!570 116q35-60 125-60t125 60l-48 25-38-28h-68l-38 28}b9cfdc'/><]610' y='150~1180~070~e
03|!585 105l115 38 86-65m-86 65 85 66m-85-66-112 70*'/>^5w^5x^5y^5z<?588' cy='213' r='14^4e~S560 232h245*
04|!585 105l115 38 86-65m-86 65 85 66m-85-66-112 70*'/>^5w^5x^5y^5z<?588' cy='213' r='14^3Z'/>^3S<!674 143l19 20 35-45,#91b3aa%none
@TRD|~Q~P<|>~6~M
01|^0e^5t^4O<!570 75L750 75M739 68L750 75 739 82*'/
02|^0e^5t^4O^0G75L570 75M581 82L570 75 581 68*'/
03|^0t74^0Eee'/><!626 130h148M700 56q-60 74 0 148m0-148q60 74 0 148M637 94h126M637 166h126^17~c~F600 90~97~I<!580 232L790 232M779 225L790 232 779 239*'/
04|^1KEXPORT~A^15IMPORT~A^3E^6f^6gPRICE INDEX</text
05|^0e<!700 235V75m0 47q-40-5^3dm0 32q40-5 36-34-30 2-36 34m0^4u[570 75L720 75M709 68L720 75 709 82*'/
06|^0e<!700 235V75m0 47q-40-5^3dm0 32q40-5 36-34-30 2-36 34m0^4u[720 75L570 75M581 82L570 75 581 68*'/
07|^0e<^4p~2c4ced4'/>^4M<!570 75L720 75M709 68L720 75 709 82*'/
08|^0e<^4p~2c4ced4'/>^4M<!720 75L570 75M581 82L570 75 581 68*'/
09|^0e<^3k^44>^4P<!570 75L720 75M709 68L720 75 709 82*'/
@URB|~Q~P<^3h~e'/>^3N^3O^3P^4R<|>~6~M
01|~F^19~h~6^5v^0R~h</g
02|^76[540 203l52-30 44 15 52-60 45 25 58-50*'/
03|^2B'30^0E^1W785 25v30h30*'/
04|!510 205q40-10 ~mt~m,#9ebdd3[790 205v-40m-9 0h18^17~c^1V775' y='155~j15~T5 m</text`;
      const tags = tagData.split('\n');
      const dictionary = [];
      const visiting = new Set();
      const resolve = (offset) => {
        if (!Number.isInteger(offset) || offset < 0 || offset >= tags.length || visiting.has(offset))
          throw new Error('Invalid background token');
        if (dictionary[offset] !== undefined) return dictionary[offset];
        visiting.add(offset);
        const value = expandIndicatorBackground(tags[offset], resolve);
        visiting.delete(offset);
        dictionary[offset] = value;
        return value;
      };
      const index = new Map();
      let category = '';
      let prefix = '';
      let suffix = '';
      for (const row of rowData.split('\n')) {
        const [key, value, end] = row.split('|');
        if (key.startsWith('@')) {
          category = key.slice(1);
          prefix = value;
          suffix = end;
        } else {
          index.set(category + '.' + key, { prefix, value, suffix });
        }
      }
      indicatorBackgroundIndex = { resolve, index };
    }
    const { resolve, index } = indicatorBackgroundIndex;
    const entry = index.get(id);
    if (!entry) return null;
    const svg = [entry.prefix, entry.value, entry.suffix]
      .map((part) => expandIndicatorBackground(part, resolve))
      .join('');
    return { key: id.toLowerCase().replace('.', ''), svg };
  }

  function renderOfficialIndicator(c) {
    const panel = E('section', null, 'official-hero');
    const theme = {
      WX: '#9cd3fa',
      UP: '#a4c6f2',
      AIR: '#c0d5d8',
      SEA: '#71cedb',
      RIV: '#83d7cf',
      AST: '#aaa4e5',
      SW: '#b39edb',
      SOIL: '#d2b89c',
      BIO: '#b6d49f',
      PWR: '#f1d18c',
      FIN: '#b0c6e0',
      GHG: '#a9c9bb',
    };
    panel.style.setProperty('--indicator-glow', theme[c.id.split('.')[0]] || '#b6d2e6');
    const background = indicatorBackground(c.id);
    if (background) {
      panel.dataset.background = background.key;
      panel.style.setProperty(
        '--indicator-background',
        'url("data:image/svg+xml,' + encodeURIComponent(background.svg) + '")',
      );
    }
    const isPersonalMemo = c.id === 'BIO.15';
    panel.append(
      E('h3', (c.m?.name || c.id) + (isPersonalMemo ? '｜個人観察記録' : '｜公式指標と現在の状態')),
    );
    const rule = Object.prototype.hasOwnProperty.call(officialIndicatorRules, c.id)
      ? officialIndicatorRules[c.id]
      : null;
    if (rule) {
      panel.append(E('p', rule.org + ' ｜ ' + rule.kind + ' ｜ ' + rule.period, 'official-meta'));
      const citation = E('p', null, 'official-meta');
      citation.append(
        document.createTextNode('出典：'),
        safeLink(rule.source, rule.org + '・公式原典'),
      );
      if (rule.extra)
        citation.append(document.createTextNode(' ｜ '), safeLink(rule.extra, '追加公式資料'));
      panel.append(citation);
    }
    const rec = indicatorRecord(c, rule);
    const zones = rule ? indicatorZoneData(rule) : [];
    const index = rec.comparable ? indicatorZoneIndex(zones, rec.value) : -1;
    const summary = E('div', null, 'official-value-row');
    const number = E('div');
    number.append(
      E('small', '選択中の記録値', 'official-meta'),
      E('div', c.r ? c.b.value(c.r) : isPersonalMemo ? '— 未記録' : '— 未取得', 'official-big'),
    );
    if (c.r)
      number.append(
        E(
          'div',
          [indicatorPeriodLabel(c), c.b.type(c.r), c.b.source(c.r)].filter(Boolean).join(' ｜ '),
          'official-meta',
        ),
      );
    let status = isPersonalMemo ? '個人観察記録：公式統計ではない' : '原典未照合：評価保留';
    if (rule) {
      status = '公式基準・定義の参照';
      if (index >= 0) status = '参考分類：' + zones[index].name;
      else if (zones.length)
        status = !rec.numeric
          ? '値未確認：位置表示なし'
          : !rec.unitMatch
            ? '単位不一致：位置表示なし'
            : !rec.observationTypeMatch
              ? '観測種別不一致・未確認：位置表示なし'
              : rec.partial
                ? '暫定・不完全な集計：位置表示なし'
                : '基準範囲外：位置表示なし';
      if (index >= 0 && rec.partial) status = '暫定値の' + status;
    }
    if (!rec.periodMatch && c.r) status = '対象期間未確認：数値図の評価・位置表示なし';
    summary.append(number, E('div', status, 'official-state'));
    panel.append(summary);
    const scopeNote = indicatorScopeNote(c);
    if (scopeNote) panel.append(E('p', scopeNote, 'official-meta'));
    if (zones.length) {
      panel.dataset.displayType = 'band_scale';
      const scale = E('div', null, 'official-zones');
      scale.setAttribute('role', 'list');
      scale.setAttribute('aria-label', '公式指標の区分。' + status);
      const colors = ['#528ec8', '#4a9a78', '#c7a335', '#d58a3b', '#ca6554', '#b6456b'];
      for (const [i, z] of zones.entries()) {
        const cell = E('div', null, 'official-zone');
        cell.setAttribute('role', 'listitem');
        cell.style.setProperty('--zone', colors[Math.min(i, colors.length - 1)]);
        if (i === index) {
          cell.setAttribute('aria-current', 'true');
          cell.append(
            E(
              'span',
              '▼ ' + (rec.partial ? '暫定値 ' : '現在値 ') + rec.value + ' ' + rule.unit,
              'official-pointer',
            ),
          );
        }
        cell.append(E('strong', z.name), E('small', indicatorRange(z, rule.unit)));
        const track = E('div', null, 'official-track');
        if (i === index) {
          const dot = E('span', null, 'official-dot');
          const pos =
            z.lo !== null && z.hi !== null && z.hi > z.lo
              ? Math.max(0, Math.min(100, ((rec.value - z.lo) / (z.hi - z.lo)) * 100))
              : 50;
          dot.style.left = pos + '%';
          track.append(dot);
        }
        cell.append(track);
        scale.append(cell);
      }
      panel.append(scale);
      panel.append(
        E(
          'small',
          '区分図（各区分の幅は数値間隔に比例しません。開放区間のマーカーは区分内の目印です。）',
          'official-meta',
        ),
      );
    } else if (rule && indicatorComparisons[c.id]) {
      renderIndicatorComparison(panel, c, rec, indicatorComparisons[c.id]);
    } else if (rule && (indicatorAnomalyIds.includes(c.id) || indicatorSignedIds.includes(c.id))) {
      renderIndicatorAnomaly(panel, c, rec, rule);
    } else if (rule && indicatorAngleIds.includes(c.id)) {
      renderIndicatorAngle(panel, c);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorLayerRefs, c.id)) {
      renderIndicatorLayer(panel, indicatorLayerRefs[c.id]);
    } else if (rule && indicatorPowerIds.includes(c.id)) {
      renderIndicatorPower(panel);
    } else if (rule && indicatorFractionIds.includes(c.id)) {
      renderIndicatorFraction(panel, c, rec);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorMaturityRefs, c.id)) {
      renderIndicatorMaturity(panel, indicatorMaturityRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorCrossRates, c.id)) {
      renderIndicatorCrossRate(panel, rec, indicatorCrossRates[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorMagnitudeFilters, c.id)) {
      renderIndicatorMagnitudeFilter(panel, indicatorMagnitudeFilters[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorPressureRefs, c.id)) {
      renderIndicatorPressure(panel, indicatorPressureRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorWaveRefs, c.id)) {
      renderIndicatorWave(panel, indicatorWaveRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorTideRefs, c.id)) {
      renderIndicatorTide(panel, indicatorTideRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorQuantileRefs, c.id)) {
      renderIndicatorQuantile(panel, indicatorQuantileRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorShareRefs, c.id)) {
      renderIndicatorShare(panel, rec, indicatorShareRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorRatioRefs, c.id)) {
      renderIndicatorRatio(panel, indicatorRatioRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorBaseRefs, c.id)) {
      renderIndicatorBase(panel, indicatorBaseRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorGasRefs, c.id)) {
      renderIndicatorGas(panel, indicatorGasRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorDurationRefs, c.id)) {
      renderIndicatorDuration(panel, rec, indicatorDurationRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorSolarRefs, c.id)) {
      renderIndicatorSolar(panel, indicatorSolarRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorDirectionRefs, c.id)) {
      renderIndicatorDirection(panel, indicatorDirectionRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorGridPowerRefs, c.id)) {
      renderIndicatorGridPower(panel, indicatorGridPowerRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorScienceRefs, c.id)) {
      renderIndicatorScience(panel, indicatorScienceRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorProcessRefs, c.id)) {
      renderIndicatorProcess(panel, indicatorProcessRefs[c.id]);
    } else if (
      Object.prototype.hasOwnProperty.call(indicatorFinalRefs, c.id) &&
      (rule || isPersonalMemo)
    ) {
      renderIndicatorFinal(panel, indicatorFinalRefs[c.id]);
    } else if (isPersonalMemo) {
      panel.dataset.displayType = 'personal_observation';
      panel.append(E('span', '観察記録の定義を確認中'));
    } else {
      panel.dataset.displayType = rule ? 'reference_definition' : 'pending';
      const flow = E('div', null, 'official-flow');
      flow.append(
        E('span', '① 選択値'),
        E('span', '② ' + (rule ? '公式定義・条件' : '原典照合中')),
        E('span', '③ ' + (rule ? '適用条件の確認' : '評価保留')),
      );
      panel.append(flow);
    }
    if (isPersonalMemo) {
      panel.append(
        E(
          'p',
          '原典は本人の観察記録。未記録は欠測であり、公式統計・数値評価の対象外。',
          'official-reference',
        ),
      );
    } else if (!rule) {
      panel.append(
        E(
          'p',
          '個別原典の照合未完了（基準なしとは限りません）。架空の境界値は設定しません。',
          'official-reference',
        ),
      );
    } else {
      if (rule.reference) panel.append(E('p', rule.reference, 'official-reference'));
      panel.append(
        E(
          'p',
          rule.note + ' 選択系列の参考比較であり、公式の警報・適合判定ではありません。',
          'official-meta',
        ),
      );
      panel.append(
        E('small', '試験公開版：原典・適用条件の最終監査は継続中です。', 'official-meta'),
      );
    }
    c.depthSelector.append(panel);
  }

  function renderDepthSelector(c) {
    const root = c.depthSelector;
    if (!root) return;
    const active = root.querySelector(':focus');
    const activeLevel = active?.dataset.level;
    root.replaceChildren();
    renderOfficialIndicator(c);
    root.append(
      E('h3', '理解したい深さを選択'),
      E('small', '時間・バーは学習量の目安です（達成率ではありません）。'),
    );
    const grid = E('div', null, 'world-depth-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', '理解したい深さを選択');
    for (const [level, title, subtitle, color, amount] of depthChoices) {
      const available = depthReady(c, level);
      const card = button('', () => selectDepth(c, level));
      card.className = 'world-depth-card';
      card.dataset.level = level;
      card.style.setProperty('--depth-color', color);
      card.setAttribute('aria-pressed', String(c.depth === level));
      card.disabled = !available;
      const label = E('strong', title + (c.depth === level ? '　✓ 選択中' : ''));
      const note = E('span', available ? subtitle : '準備中');
      const track = E('span', null, 'world-depth-track');
      const fill = E('span');
      fill.style.width = amount + '%';
      track.setAttribute('aria-hidden', 'true');
      track.append(fill);
      card.append(label, note, track);
      grid.append(card);
    }
    root.append(grid);
    if (activeLevel) root.querySelector('[data-level="' + activeLevel + '"]')?.focus();
  }
  function renderDepth(c) {
    const data = c.entry.learning_depth[c.depth];
    const wrap = E('article', null, 'world526-article');
    const choice = depthChoices.find((item) => item[0] === c.depth);
    wrap.append(E('h2', choice[1] + ' ｜ ' + c.entry.title_ja, 'world526-title'));
    if (c.depth === 'L3') {
      for (const ref of data.chapters) {
        const chapter = c.entry.article.sections[ref.tab][ref.index];
        const node = E('section', null, 'world526-chapter');
        node.append(E('h3', chapter.title));
        for (const block of ref.blocks) renderDepthBlock(node, c, chapter.blocks[block.index]);
        const sources = E('p', null, 'world526-note');
        for (const id of chapter.refs) {
          const source = c.entry.references.find((item) => item.id === id);
          sources.append(safeLink(source.url, source.organization + ' ' + id), E('span', '　'));
        }
        if (chapter.refs.length) node.append(sources);
        node.append(button('専門探究で章全体を読む', () => selectDepth(c, 'L4', ref)));
        wrap.append(node);
      }
    } else {
      for (const paragraph of data.paragraphs) prose526(wrap, paragraph);
      for (const id of data.figures) figure526(wrap, c.entry, id);
      wrap.append(E('h3', '関連する章'));
      for (const ref of data.chapters)
        wrap.append(button(ref.title, () => selectDepth(c, 'L4', ref)));
      wrap.append(E('h3', 'この解説の出典'));
      for (const id of data.refs) {
        const ref = c.entry.references.find((item) => item.id === id);
        const line = E('p');
        line.append(safeLink(ref.url, ref.organization + ' ｜ ' + ref.title));
        wrap.append(line);
      }
    }
    const actions = E('div', null, 'world523-actions');
    const next = 'L' + (Number(c.depth.slice(1)) + 1);
    if (next !== 'L4' && depthReady(c, next))
      actions.append(button('次の深さへ', () => selectDepth(c, next)));
    actions.append(
      button('専門探究を開く', () => selectDepth(c, 'L4')),
      button('出典を見る', () => footer.scrollIntoView({ block: 'start' })),
    );
    wrap.append(actions);
    body.append(wrap);
    related(body, c);
  }
  function renderDepthBlock(node, c, block) {
    if (block.type === 'text') prose526(node, block.text);
    else if (block.type === 'key') prose526(node, block.text, 'world526-key');
    else if (block.type === 'math') mathNode526(node, block.latex, block.note);
    else if (block.type === 'figure') figure526(node, c.entry, block.id);
    else if (block.type === 'simulation') sim526(node, block.id);
    else if (block.type === 'quiz') {
      const details = E('details', null, 'world526-quiz');
      details.append(E('summary', '理解度チェック｜' + block.question), E('p', block.answer));
      node.append(details);
    }
  }

  function rich526(c) {
    const a = c.entry.article,
      tab = ['basic', 'theory', 'evaluation', 'practice'][c.tab],
      sections = a.sections?.[tab] || [];
    let wrap = E('article', null, 'world526-article');
    body.append(wrap);
    if (c.tab === 0) {
      wrap.append(
        E('p', 'WORLD OBSERVATION ENCYCLOPEDIA / ' + c.id, 'world526-kicker'),
        E('h2', a.title || c.entry.title_ja, 'world526-title'),
        E('p', a.lead, 'world526-lead'),
      );
    } else
      wrap.append(
        E(
          'p',
          c.entry.title_ja + ' ｜ ' + ['基本解説', '原理・数式', '数値の評価', '実務・資格'][c.tab],
          'world526-kicker',
        ),
      );
    let toc = E('nav', null, 'world526-toc');
    toc.setAttribute('aria-label', '章内目次');
    toc.append(E('strong', 'このタブの目次'));
    wrap.append(toc);
    sections.forEach((s, i) => {
      let node = E('section', null, 'world526-chapter');
      let h = E('h3', s.title);
      h.id = 'world526-chapter-' + i;
      node.append(E('small', s.depth, 'world526-depth'), h);
      let btn = button(s.title, () => h.scrollIntoView({ block: 'start', behavior: 'smooth' }));
      toc.append(btn);
      for (let b of s.blocks) {
        if (b.type === 'text') prose526(node, b.text);
        else if (b.type === 'key') prose526(node, b.text, 'world526-key');
        else if (b.type === 'math') mathNode526(node, b.latex, b.note);
        else if (b.type === 'figure') figure526(node, c.entry, b.id);
        else if (b.type === 'simulation') sim526(node, b.id);
        else if (b.type === 'quiz') {
          let d = E('details', null, 'world526-quiz');
          d.append(E('summary', '理解度チェック｜' + b.question), E('p', b.answer));
          node.append(d);
        }
      }
      if (s.refs?.length) {
        let notes = E('p', null, 'world526-note');
        notes.append(document.createTextNode('章の参考資料：'));
        for (let ref of s.refs) {
          let r = c.entry.references?.find((x) => x.id === ref);
          if (r) {
            notes.append(
              safeLink(r.url, r.organization + ' ' + ref),
              document.createTextNode('　'),
            );
          }
        }
        node.append(notes);
      }
      wrap.append(node);
    });
    if (c.tab === 0) related(body, c);
    if (c.tab === 2) {
      /* existing data comparison remains authoritative */
    }
    if (c.tab === 3) {
      body.append(E('h3', '関連資格（学習上の目安）'));
      let qs = c.b.qualifications();
      for (let q of c.entry.qualifications || []) {
        let m = qs.find((x) => x.id === q.id);
        body.append(
          E(
            'p',
            (m?.name || q.name) +
              ' ｜ ' +
              '★'.repeat(q.stars) +
              '☆'.repeat(5 - q.stars) +
              ' ｜ ' +
              q.theme,
          ),
        );
      }
      body.append(E('small', '関連過去問：個別問題の照合済み登録なし。'));
      related(body, c);
    }
  }

  function draw(c) {
    if (context !== c) return;
    drawContent526(c);
    if (!c.entry) return;
    const rgb = getComputedStyle(dialog).backgroundColor.match(/\d+(?:\.\d+)?/g);
    if (rgb && rgb.length >= 3) {
      const [r, g, b] = rgb.map(Number);
      dialog.classList.toggle('world526-dark-ink', r * 0.2126 + g * 0.7152 + b * 0.0722 < 128);
    }
    applyEditorial526(body, c.entry);
    if (body.querySelector('.world526-emphasis')) {
      const article = body.querySelector('.world526-article');
      (article || body).prepend(editorialLegend526());
    }
    studyTools526(body, c.entry);
  }
  function drawContent526(c) {
    if (context !== c) return;
    body.replaceChildren();
    if (c.depthSelector) {
      renderDepthSelector(c);
      tabbar.hidden = c.depth !== 'L4';
      tabbar.style.display = tabbar.hidden ? 'none' : '';
      if (c.depth !== 'L4' && depthReady(c, c.depth)) {
        body.setAttribute('role', 'region');
        body.removeAttribute('aria-labelledby');
        body.setAttribute('aria-label', '段階別学習内容');
        renderDepth(c);
        return;
      }
      body.setAttribute('role', 'tabpanel');
      body.removeAttribute('aria-label');
    }
    body.setAttribute('aria-labelledby', 'world523-tab-' + c.tab);
    for (let [i, b] of [...tabbar.children].entries()) {
      b.setAttribute('aria-selected', String(i === c.tab));
      b.tabIndex = i === c.tab ? 0 : -1;
    }
    let e = c.entry;
    if (c.tab === 2) {
      if (e?.article) {
        if (c.id === 'WX.01') evalVisual526(c);
        evaluate(c);
        rich526(c);
      } else evaluate(c);
      return;
    }
    if (e?.article) {
      rich526(c);
      return;
    }
    if (!e) {
      body.append(
        E(
          'p',
          c.error
            ? '解説の読み込み失敗：' + c.error
            : c.loading
              ? '解説を読み込み中…'
              : '解説準備中。未作成の内容や数値を生成して表示しません。',
        ),
      );
      return;
    }
    if (c.tab === 0) {
      for (let [k, v] of [
        ['一言でいうと', e.summary],
        ['正式な定義', e.definition],
        ['観測目的', e.purpose],
        ['単位の意味', e.unit_explanation],
        ['主な変動要因', e.factors],
        ['上昇時の意味', e.high_meaning],
        ['低下時の意味', e.low_meaning],
        ['身近な具体例', e.example],
      ])
        section(body, k, v, true);
      related(body, c);
    } else if (c.tab === 1) {
      for (let [k, v] of [
        ['基本原理', e.principle],
        ['発生メカニズム', e.mechanism],
        ['観測・算出方法', e.measurement],
        ['観測機器', e.instruments],
        ['測定・計算上の注意', e.cautions],
        ['関連分野', e.disciplines],
      ])
        section(body, k, v, true);
      if (e.formulas?.length) {
        body.append(E('h3', '数式・記号'));
        for (let f of e.formulas) formula(body, f);
      }
      figures(body, e);
    } else {
      for (let [k, v] of [
        ['関連技術・産業・社会での利用', e.applications],
        ['自治体技術職との関連', e.municipal_relevance],
        ['電気設備との関連', e.electrical_relevance],
      ])
        section(body, k, v, true);
      body.append(E('h3', '関連資格（学習上の目安）'));
      let qs = c.b.qualifications();
      for (let q of e.qualifications || []) {
        let m = qs.find((x) => x.id === q.id);
        if (m)
          body.append(
            E(
              'p',
              m.name + ' ｜ ' + '★'.repeat(q.stars) + '☆'.repeat(5 - q.stars) + ' ｜ ' + q.theme,
            ),
          );
        else body.append(E('small', q.name + '：資格マスタ未照合'));
      }
      body.append(E('small', '関連過去問：個別問題の照合済み登録なし。推測リンクは表示しません。'));
      related(body, c);
    }
  }
  async function loadSeries(c, ticket) {
    if (!c.b.ensureMetric || !c.b.osakaAirSupports?.(c.id)) return;
    c.seriesLoading = true;
    c.seriesError = '';
    showHeader(c);
    try {
      const result = await c.b.ensureMetric(c.id, c.day);
      if (context !== c || ticket !== serial || !dialog.open) return;
      const selected = c.r?.record_id;
      c.rows = result.rows;
      c.r = c.rows.find((r) => r.record_id === selected) || c.rows[0] || null;
      c.seriesPrior = result.prior;
      c.seriesIndex = result.index;
      c.seriesStates = result.states;
    } catch (err) {
      if (context === c && ticket === serial) c.seriesError = err.message;
    } finally {
      if (context === c && ticket === serial && dialog.open) {
        c.seriesLoading = false;
        showHeader(c);
        draw(c);
      }
    }
  }
  function open(b, id, day, r = null, icon = null, trigger = null) {
    let m = b.metric(id);
    if (!m) return;
    if (context?.depthSelector) rememberDepth(context);
    let ticket = shell('観測項目詳細解説', trigger),
      rows = b.records(id, day);
    if (r && !rows.includes(r)) rows = [r, ...rows];
    let c = {
      b,
      id,
      m,
      day,
      r: r || rows[0] || null,
      rows,
      icon,
      tab: depthMemory.get(id)?.tab ?? 0,
      depth: 'L4',
      depthPositions: depthMemory.get(id)?.positions || {},
      loading: true,
      entry: null,
      history: null,
      days: 0,
      request: 0,
      busy: false,
    };
    context = c;
    tabbar.setAttribute('role', 'tablist');
    body.setAttribute('role', 'tabpanel');
    body.id = 'world523-panel';
    for (let [i, t] of ['基本解説', '原理・数式', '数値の評価', '実務・資格'].entries()) {
      let bt = button(t, () => {
        c.positions ??= {};
        c.positions[c.tab] = dialog.scrollTop;
        c.tab = i;
        draw(c);
        dialog.scrollTop = c.positions[i] ?? 0;
      });
      bt.setAttribute('role', 'tab');
      bt.setAttribute('aria-controls', 'world523-panel');
      bt.id = 'world523-tab-' + i;
      bt.onkeydown = (e) => {
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
          e.preventDefault();
          c.tab =
            e.key === 'Home' ? 0 : e.key === 'End' ? 3 : (i + (e.key === 'ArrowRight' ? 1 : 3)) % 4;
          draw(c);
          tabbar.children[c.tab].focus();
        }
      };
      tabbar.append(bt);
    }
    header.before(button('百科事典一覧へ戻る', () => index(b, day, null)));
    showHeader(c);
    let intro = E('div');
    tabbar.before(intro);
    intro.append(wikipedia528(c), E('h3', 'Study Portal 専門百科事典'));
    c.depthSelector = E('section');
    tabbar.before(c.depthSelector);
    studyFooter(c);
    draw(c);
    void loadSeries(c, ticket);
    (async () => {
      try {
        let result = await resolve528(c);
        c.entry = result.entry;
        c.error = result.error;
        if (c.entry && c.error) c.editorialFallback = true;
      } catch (e) {
        c.error = e.message;
      } finally {
        c.loading = false;
        if (context === c && ticket === serial) {
          showHeader(c);
          intro.replaceChildren(wikipedia528(c), E('h3', 'Study Portal 専門百科事典'));
          const savedDepth = depthMemory.get(id)?.level;
          c.depth =
            savedDepth && depthReady(c, savedDepth)
              ? savedDepth
              : c.entry?.learning_depth
                ? 'L1'
                : 'L4';
          studyFooter(c);
          draw(c);
          if (savedDepth && Object.hasOwn(c.depthPositions, c.depth)) {
            dialog.scrollTop = c.depthPositions[c.depth];
          }
        }
      }
    })();
  }

  function index(b, day, trigger) {
    if (context?.depthSelector) rememberDepth(context);
    let ticket = shell('世界観測百科事典・整備率', trigger);
    context = null;
    body.append(E('p', '整備状況を読み込み中…'));
    (async () => {
      try {
        const mf = await json('manifest.json');
        if (ticket !== serial) return;
        body.replaceChildren();
        const merged = { ...mf.items };
        await loadMeta528(b.catalog);
        if (ticket !== serial) return;
        for (const m of b.catalog) {
          const v = meta528.get(m.id)?.value;
          if (v && v.revision > (mf.items[m.id]?.revision || (mf.items[m.id]?.file ? 1 : 0)))
            merged[m.id] = {
              status: v.status,
              revision: v.revision,
              file: 'items/' + m.id + '.json',
            };
        }
        if (fallback524.has('manifest.json'))
          body.append(E('small', '公開マニフェスト未取得：同梱台帳を基準に表示中。'));
        const progress = E('p', null, 'world528-progress');
        progress.setAttribute('role', 'status');
        const summary = E('div'),
          search = E('input'),
          filter = E('select'),
          list = E('div');
        search.type = 'search';
        search.placeholder = 'ID・名称・分類を検索';
        for (let [v, t] of [
          ['all', '全項目'],
          ['ready', '解説あり'],
          ['missing', '未作成'],
          ['favorite', 'お気に入り'],
          ['review', '要復習'],
        ])
          filter.append(new Option(t, v));
        body.append(progress, summary, search, filter, list);
        let st = b.study(),
          done = 0,
          failed = 0,
          next = 0;
        const total = b.catalog.length;
        const current = () => ticket === serial && dialog.open;
        function status(id) {
          return merged[id]?.status || '未作成';
        }
        function counts() {
          summary.replaceChildren();
          let count = Object.fromEntries(STATUS528.map((s) => [s, 0]));
          for (let m of b.catalog) count[status(m.id)] = (count[status(m.id)] || 0) + 1;
          table(summary, [
            ['全観測項目', String(total)],
            ...Object.entries(count),
            [
              '理解済み',
              b.catalog.filter((m) => st[m.id]?.status === '理解済み').length + ' / ' + total,
            ],
            ['お気に入り', String(b.catalog.filter((m) => st[m.id]?.favorite).length)],
          ]);
          progress.textContent =
            '個別整備情報：' +
            done +
            '/' +
            total +
            ' 確認' +
            (failed ? ' ｜ ' + failed + '件未確認（既存台帳・保存済み整備情報を使用）' : '') +
            (done < total ? ' ｜ 集計更新中' : ' ｜ 確認終了。本文は開いた項目だけ取得します。');
        }
        function render() {
          let expanded = new Map(
            [...list.querySelectorAll('details')].map((d) => [d.dataset.group, d.open]),
          );
          list.replaceChildren();
          let q = search.value.trim().toLowerCase(),
            f = filter.value;
          for (let [code, name] of Object.entries(b.groups)) {
            let ms = b.catalog.filter((m) => m.category === code),
              items = ms.filter(
                (m) =>
                  (!q || (m.id + ' ' + m.name + ' ' + name).toLowerCase().includes(q)) &&
                  (f === 'all' ||
                    (f === 'ready' && status(m.id) !== '未作成') ||
                    (f === 'missing' && status(m.id) === '未作成') ||
                    (f === 'favorite' && st[m.id]?.favorite) ||
                    (f === 'review' && st[m.id]?.status === '要復習')),
              );
            if (!items.length) continue;
            let d = E('details');
            d.dataset.group = code;
            d.open = !!q || f !== 'all' || expanded.get(code) === true;
            d.append(
              E(
                'summary',
                name +
                  ' ｜ 解説あり ' +
                  ms.filter((m) => status(m.id) !== '未作成').length +
                  '/' +
                  ms.length +
                  ' ｜ 理解済み ' +
                  ms.filter((m) => st[m.id]?.status === '理解済み').length +
                  '/' +
                  ms.length,
              ),
            );
            for (let m of items) {
              let p = E('p');
              p.append(
                button(m.id + ' ' + m.name, () => open(b, m.id, day, null, null, null)),
                E('small', status(m.id) + ' ｜ ' + (st[m.id]?.status || '未学習')),
              );
              d.append(p);
            }
            list.append(d);
          }
        }
        search.oninput = render;
        filter.onchange = render;
        counts();
        render();
        let dirty = false,
          lastPaint = 0;
        async function worker() {
          while (current() && next < total && !(done >= 24 && failed === done)) {
            const m = b.catalog[next++];
            try {
              let result = await status528(m);
              if (!result.confirmed) failed++;
              let v = result.value;
              if (
                v &&
                v.revision > (mf.items[m.id]?.revision || (mf.items[m.id]?.file ? 1 : 0)) &&
                v.revision >= (merged[m.id]?.revision || 0)
              ) {
                merged[m.id] = {
                  status: v.status,
                  revision: v.revision,
                  file: 'items/' + m.id + '.json',
                };
                dirty = true;
              }
            } catch (e) {
              failed++;
            }
            done++;
            if (!current()) return;
            if (Date.now() - lastPaint > 250) {
              counts();
              if (dirty) {
                render();
                dirty = false;
              }
              lastPaint = Date.now();
            }
          }
        }
        await Promise.all(Array.from({ length: Math.min(12, total) }, worker));
        await saveMeta528();
        if (current()) {
          counts();
          if (done < total)
            progress.append(
              document.createTextNode(' ｜ 通信不良のため残り未確認。再度一覧を開いて再試行。'),
            );
          if (dirty) render();
        }
      } catch (e) {
        if (ticket === serial) body.replaceChildren(E('p', '整備台帳読込失敗：' + e.message));
      }
    })();
  }

  window.WorldEncyclopedia = { open, index, summaryStats };
})();
