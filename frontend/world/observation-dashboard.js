/* Observation dashboard: explicit chart families, strict series identity, bounded requests. */
function createObservationDashboard({
  catalog,
  groups,
  req,
  cfg,
  validate,
  numeric,
  metricDataKind = (row) => row.data_type,
  partialRecord,
  shift,
  validDate,
  el,
  $,
  sources,
  types,
  getAstronomySelection = () => null,
  sharedHistory = null,
  isHistorical = () => false,
  onRefresh = () => {},
}) {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  function storageNotice(metric) {
    if (!metric.supported) return '';
    if (metric.candidate_source === 'jepx_spot_daily') {
      return 'JEPXは利用条件の確認と保存設定の有効化が必要です。取得試験だけでは保存されません。';
    }
    if (
      metric.candidate_source?.startsWith('wb_') &&
      /probeのみ|保存.*停止/.test(metric.blocker || '')
    ) {
      return '第三者の利用条件を確認するまで保存を保留しています。';
    }
    return '';
  }
  const waterQuantities = new Map([
    ['RIV.01', 'level'],
    ['RIV.06', 'level'],
    ['RIV.02', 'daily-change'],
    ['RIV.07', 'daily-change'],
    ['SEA.02', 'high-tide'],
    ['SEA.04', 'low-tide'],
    ['SEA.05', 'daily-range'],
    ['SEA.07', 'level'],
    ['SEA.08', 'level'],
    ['SEA.09', 'departure'],
  ]);
  const specs = [
    [
      '気温・体感・露点・湿球温度',
      'line',
      [-10, 50],
      'WX.01 WX.02 WX.03 WX.10 WX.34 WX.41 WX.42 WX.48 WX.53 WX.54',
    ],
    ['気温平年差', 'line', [-15, 15], 'WX.05 WX.06'],
    ['日較差', 'line', [0, 25], 'WX.07'],
    ['相対湿度', 'line', [0, 100], 'WX.08 WX.55 WX.56'],
    ['地上気圧', 'line', [950, 1050], 'WX.12 WX.13 WX.58 WX.59'],
    ['河川・湖沼水位（基準面は系列別）', 'line', null, 'RIV.01 RIV.06'],
    ['河川・湖沼水位前日差', 'line', null, 'RIV.02 RIV.07'],
    ['流域・上流雨量', 'bar', [0, 100], 'RIV.04 RIV.05'],
    ['河川流量・ダム放流量', 'line', null, 'RIV.03 RIV.10'],
    ['風速', 'line', [0, 40], 'WX.15 WX.16 WX.17 WX.62'],
    ['卓越風向（日別の出現頻度）', 'rose', [0, 100], 'WX.18'],
    ['降水量・最大時間雨量', 'line', [0, 100], 'WX.19 WX.20 WX.49 WX.50 WX.51 WX.52'],
    ['雲量', 'line', [0, 100], 'WX.29 WX.30 WX.31 WX.32'],
    ['日射強度', 'line', [0, 1200], 'WX.26 WX.27'],
    ['日射積算', 'bar', [0, 12], 'SOL.01 SOL.02 SOL.03'],
    ['日射最大強度', 'line', [0, 1200], 'SOL.05 SOL.06'],
    ['蒸発散量', 'line', [0, 15], 'WX.38 WX.39'],
    ['水蒸気圧不足量', 'line', [0, 8], 'WX.36 WX.37'],
    ['視程', 'line', [0, 30000], 'WX.33 WX.57'],
    ['高層気温', 'line', [-80, 40], 'UP.01 UP.02 UP.03 UP.04 UP.05'],
    [
      '高層風速・鉛直風シア',
      'line',
      [0, 50],
      'UP.15 UP.17 UP.18 UP.19 UP.31 UP.33 UP.46 UP.47 UP.48 UP.49 UP.50',
    ],
    ['高層ジオポテンシャル高度・層厚', 'line', null, 'UP.11 UP.12 UP.13 UP.14 UP.23 UP.40'],
    ['高層湿度', 'line', [0, 100], 'UP.08 UP.09 UP.10 UP.38 UP.39'],
    ['粒子状物質', 'line', [0, 100], 'AIR.01 AIR.02 AIR.16 AIR.17'],
    ['窒素酸化物', 'line', [0, 150], 'AIR.04 AIR.05 AIR.06 AIR.18'],
    ['二酸化硫黄', 'line', [0, 100], 'AIR.07 AIR.19'],
    ['一酸化炭素', 'line', [0, 3000], 'AIR.08 AIR.20'],
    ['オゾン', 'line', [0, 250], 'AIR.09 AIR.21 AIR.29'],
    ['地温', 'line', [-10, 60], 'SOIL.01 SOIL.02 SOIL.03 SOIL.04 SOIL.10 SOIL.11'],
    ['土壌水分', 'line', [0, 1], 'SOIL.05 SOIL.06 SOIL.07 SOIL.08 SOIL.09 SOIL.12 SOIL.13'],
    ['高度別風速', 'line', [0, 50], 'WND.01 WND.02 WND.03 WND.07 WND.08 WND.09'],
    ['高度別理論風力密度', 'line', [0, 2000], 'WND.04 WND.05 WND.06'],
    ['電力需要・供給力', 'line', [0, 40000], 'PWR.01 PWR.02 PWR.04 PWR.05'],
    ['発電出力（電源別）', 'stack', [0, 40000], 'PWR.08 PWR.09 PWR.10 PWR.11 PWR.12 PWR.13'],
    ['電力使用率・予備率・再エネ比率', 'line', [0, 100], 'PWR.06 PWR.07 PWR.18'],
    ['日本の電源別発電量割合', 'line', [0, 100], 'PWR.23 PWR.24 PWR.25 PWR.26 PWR.27 PWR.34'],
    ['世界主要地点の気温', 'line', [-60, 60], 'GLB.06 GLB.07 GLB.08'],
    ['地震発生数（定義域別）', 'line', [0, 150], 'EQ.01 EQ.02 EQ.03 EQ.04 EQ.16 EQ.17 EQ.18'],
    ['最大マグニチュード（日別）', 'line', [0, 10], 'EQ.05 EQ.06 EQ.25'],
    ['太陽風磁場', 'line', [-40, 40], 'SW.09 SW.10 SW.27 SW.28 SW.29 SW.30 SW.31'],
    ['高層風向', 'rose', [0, 100], 'UP.16 UP.20'],
    ['原油価格', 'line', [0, 200], 'FIN.14 FIN.15'],
    ['日米国債利回り', 'line', [-2, 10], 'FIN.11 FIN.12'],
    ['気候循環指数', 'line', [-6, 6], 'CLM.01 CLM.02 CLM.03 CLM.04'],
    ['水道・衛生サービス普及率', 'line', [0, 100], 'WAT.01 WAT.02 WAT.03 WAT.04'],
    ['用途別淡水取水割合', 'line', [0, 100], 'WAT.05 WAT.06 WAT.07'],
    ['産業別付加価値の対GDP比', 'line', [0, 100], 'IND.01 IND.02 IND.03 IND.04'],
    ['食料・作物・畜産生産指数', 'line', [0, 200], 'AGR.07 AGR.08 AGR.09'],
    ['労働力率', 'line', [0, 100], 'LAB.01 LAB.02 LAB.03'],
    ['産業別就業者割合', 'line', [0, 100], 'LAB.05 LAB.06 LAB.07'],
    ['居住者・非居住者特許出願', 'line', null, 'SCI.03 SCI.04'],
    ['居住者・非居住者意匠出願', 'line', null, 'SCI.05 SCI.06'],
    ['天然資源レント対GDP比', 'line', null, 'RES.01 RES.02 RES.03 RES.04 RES.05 RES.06'],
    ['商品輸出・輸入総額', 'line', null, 'TRD.01 TRD.02'],
    ['気象現象の継続時間', 'line', [0, 24], 'WX.40 WX.43 WX.47 WX.60 WX.61'],
    ['暖房・冷房度日', 'line', [0, 40], 'WX.44 WX.45'],
    ['温位・相当温位', 'line', [230, 370], 'UP.06 UP.07 UP.34 UP.35 UP.43'],
    ['鉛直風シア', 'line', [0, 50], 'UP.31 UP.33'],
    ['気温減率', 'line', [-5, 15], 'UP.32 UP.44 UP.45'],
    ['高層高度日較差', 'line', [0, 400], 'UP.56 UP.57 UP.58 UP.59'],
    [
      '太陽の時刻・薄明',
      'event',
      null,
      'AST.01 AST.02 AST.03 AST.09 AST.10 AST.11 AST.12 AST.13 AST.14',
    ],
    ['太陽の出没方位', 'line', [0, 360], 'AST.05 AST.06'],
    ['月の出没・南中時刻', 'event', null, 'AST.17 AST.18 AST.19'],
    ['月の出没方位', 'line', [0, 360], 'AST.21 AST.22'],
    ['月相イベント', 'event', null, 'AST.25 AST.26'],
    ['暦・天文イベント', 'event', null, 'AST.27 AST.28 AST.29 AST.30'],
    ['太陽風速度', 'line', [0, 1500], 'SW.06 SW.21 SW.22'],
    ['太陽風陽子密度', 'line', [0, 100], 'SW.07 SW.23 SW.24'],
    ['太陽風温度', 'line', [0, 2000000], 'SW.08 SW.25'],
    ['太陽風動圧', 'line', [0, 30], 'SW.11 SW.26'],
    ['Kp指数', 'line', [0, 9], 'SW.12 SW.13'],
    ['宇宙天気警報等級', 'event', null, 'SW.04 SW.15 SW.16 SW.17'],
    ['X線フレア数', 'bar', [0, 50], 'SW.05 SW.35 SW.36 SW.37'],
    ['光学フレア件数', 'bar', [0, 50], 'SW.38 SW.39 SW.40 SW.41'],
    ['粒子光学的厚さ', 'line', [0, 3], 'AIR.13 AIR.22'],
    ['ダスト濃度', 'line', [0, 500], 'AIR.12 AIR.27'],
    ['地上炭化水素', 'line', [0, 10], 'AIR.11 AIR.30 AIR.31'],
    ['満干潮時刻', 'event', null, 'SEA.01 SEA.03'],
    ['満干潮位', 'event', null, 'SEA.02 SEA.04'],
    ['潮位の日内差・偏差', 'line', [-200, 300], 'SEA.05 SEA.09'],
    ['潮位の時別推算値', 'event', null, 'SEA.07'],
    ['潮位時別保存値（集計条件別）', 'line', [-200, 400], 'SEA.08'],
    [
      '有義波・風浪・うねり波高',
      'line',
      [0, 15],
      'SEA.10 SEA.13 SEA.21 SEA.22 SEA.23 SEA.28 SEA.49 SEA.52',
    ],
    ['波の周期', 'line', [0, 30], 'SEA.11 SEA.14 SEA.24 SEA.25 SEA.26 SEA.27 SEA.50 SEA.53'],
    ['海面水温', 'line', [0, 40], 'SEA.15 SEA.37 SEA.38 SEA.54'],
    ['海流速度', 'line', [0, 5], 'SEA.18 SEA.39 SEA.55'],
    ['海流東西・南北成分', 'line', [-5, 5], 'SEA.40 SEA.41'],
    ['波向', 'rose', [0, 100], 'SEA.12 SEA.42 SEA.43 SEA.51'],
    ['海流方向', 'rose', [0, 100], 'SEA.19 SEA.56'],
    ['モデル海面高度', 'line', [-3, 3], 'SEA.44 SEA.45 SEA.47'],
    ['Niño海面水温', 'line', [10, 35], 'SEA.29 SEA.31 SEA.33 SEA.35'],
    ['Niño海面水温平年差', 'line', [-5, 5], 'SEA.30 SEA.32 SEA.34 SEA.36'],
    ['深度別地震数', 'line', [0, 150], 'EQ.19 EQ.20 EQ.21'],
    ['日本周辺地震数', 'line', [0, 100], 'EQ.23 EQ.24'],
    ['地震深さ', 'line', [0, 700], 'EQ.08 EQ.22'],
    [
      '地域別M4.5以上地震数',
      'line',
      [0, 100],
      'EQ.26 EQ.28 EQ.30 EQ.32 EQ.34 EQ.36 EQ.38 EQ.40 EQ.42 EQ.44 EQ.46 EQ.48',
    ],
    [
      '地域別最大M',
      'line',
      [0, 10],
      'EQ.27 EQ.29 EQ.31 EQ.33 EQ.35 EQ.37 EQ.39 EQ.41 EQ.43 EQ.45 EQ.47 EQ.49',
    ],
    ['蓄電・揚水・連系線潮流', 'line', [-10000, 10000], 'PWR.14 PWR.15 PWR.16 PWR.17'],
    ['エネルギー消費構成', 'line', [0, 100], 'PWR.21 PWR.31'],
    ['エネルギーアクセス', 'line', [0, 100], 'PWR.22 PWR.33'],
    [
      '米国債名目パー利回り',
      'line',
      [-2, 12],
      'FIN.51 FIN.52 FIN.53 FIN.54 FIN.55 FIN.56 FIN.57 FIN.58 FIN.59 FIN.60 FIN.61 FIN.62',
    ],
    ['米国債実質パー利回り', 'line', [-5, 10], 'FIN.63 FIN.64 FIN.65 FIN.66 FIN.67'],
    ['米国債イールドスプレッド', 'line', [-5, 5], 'FIN.68 FIN.69 FIN.70'],
    ['米国債名目実質利回り差', 'line', [-5, 10], 'FIN.97 FIN.98 FIN.99 FIN.100 FIN.101'],
    ['GDP・一人当たりGDP成長率', 'line', [-15, 15], 'FIN.27 FIN.43'],
    ['物価上昇率', 'line', [-10, 20], 'FIN.28 FIN.29'],
    ['投資・貯蓄比率', 'line', [0, 100], 'FIN.30 FIN.31'],
    ['財サービス貿易・経常収支', 'line', [-20, 60], 'FIN.32 FIN.33 FIN.34 FIN.49'],
    ['直接投資対GDP比', 'line', [-20, 30], 'FIN.35 FIN.50'],
    ['GDP・GNI総額', 'line', null, 'FIN.37 FIN.41'],
    ['GDP・GNI一人当たり', 'line', null, 'FIN.26 FIN.42'],
    ['家計・政府消費対GDP比', 'line', [0, 100], 'FIN.40 FIN.44'],
    ['政府税収・歳入対GDP比', 'line', [0, 100], 'FIN.47 FIN.48'],
    ['生物季節観測', 'event', null, 'BIO.01 BIO.02 BIO.03 BIO.04 BIO.05'],
    ['積算温度', 'line', null, 'BIO.08 BIO.09'],
    ['自治体公表件数', 'bar', [0, 100], 'SOC.12 SOC.13'],
    ['年齢階級人口割合', 'line', [0, 100], 'SOC.17 SOC.33'],
    ['出生率・死亡率', 'line', [0, 30], 'SOC.28 SOC.29'],
    ['従属人口指数', 'line', [0, 120], 'SOC.31 SOC.32'],
    ['新生児・乳児死亡率', 'line', [0, 50], 'SOC.34 SOC.35'],
    ['予防接種率', 'line', [0, 100], 'SOC.36 SOC.37'],
    ['医療人員（人口千人当たり）', 'line', [0, 30], 'SOC.23 SOC.41'],
    ['医療費負担構成', 'line', [0, 100], 'SOC.38 SOC.43'],
    ['土壌水分の日較差', 'line', [0, 1], 'SOIL.14 SOIL.18'],
    ['土地利用割合', 'line', [0, 100], 'AGR.01 AGR.02 AGR.03 AGR.14'],
    ['漁業・養殖生産量', 'line', null, 'AGR.11 AGR.12'],
    ['水資源取水・ストレス', 'line', [0, 200], 'WAT.08 WAT.12'],
    ['保護地域割合', 'line', [0, 100], 'ENV.02 ENV.03'],
    ['温室効果ガス排出量', 'line', null, 'ENV.05 ENV.06'],
    ['絶滅危惧種数', 'line', null, 'ENV.07 ENV.08 ENV.09'],
    ['就学率（総就学率）', 'line', [0, 150], 'EDU.01 EDU.02 EDU.03'],
    ['研究者・技術者密度', 'line', null, 'SCI.01 SCI.02'],
    ['電話・ブロードバンド契約率', 'line', [0, 200], 'ICT.01 ICT.02 ICT.03'],
    ['天然資源枯渇費用', 'line', null, 'RES.07 RES.08 RES.09'],
    ['品目別貿易割合', 'line', [0, 100], 'TRD.05 TRD.06 TRD.07 TRD.08 TRD.09'],
  ];
  const extraGraphSpecs = [
    [
      '対円為替・基準日100',
      'index',
      [70, 130],
      'FIN.07 FIN.08 FIN.10 FIN.71 FIN.72 FIN.73 FIN.74 FIN.75 FIN.76 FIN.77 FIN.78 FIN.79 FIN.80 FIN.81 FIN.82 FIN.83 FIN.84 FIN.85 FIN.86 FIN.87 FIN.88 FIN.89 FIN.90 FIN.91 FIN.92 FIN.93 FIN.94 FIN.95 FIN.96',
    ],
    ['暗号資産・基準日100', 'index', [50, 150], 'FIN.20 FIN.21'],
    ['全球温室効果ガス月平均・基準月100', 'index', [80, 120], 'GHG.01 GHG.02 GHG.03 GHG.04'],
    ['温室効果ガス年増加量（ppb/年）', 'line', null, 'GHG.06 GHG.07'],
    ['高層対流安定度 CAPE・CIN', 'line', [-1000, 6000], 'UP.25 UP.26'],
    ['凝結高度・0℃高度', 'line', [0, 8000], 'UP.24 UP.27'],
    ['河川別流量予報中央値', 'line', [0, 10000], 'RIV.17 RIV.19 RIV.21 RIV.23'],
    ['河川別流量予報四分位範囲（幅）', 'line', [0, 10000], 'RIV.18 RIV.20 RIV.22 RIV.24'],
    ['国内信用・上場企業時価総額の対GDP比', 'line', [0, 250], 'FIN.45 FIN.46'],
  ];
  const annualGraphSpecs = [
    ['航空輸送活動・基準年100', 'index', [50, 200], 'IND.06 IND.07 IND.12'],
    ['鉄道輸送活動・基準年100', 'index', [50, 200], 'IND.09 IND.10 IND.11'],
    ['水資源量と水利用効率・基準年100', 'index', [50, 200], 'WAT.09 WAT.10 WAT.11'],
    ['農業生産規模・基準年100', 'index', [50, 200], 'AGR.04 AGR.10 AGR.13'],
    ['肥料利用・基準年100', 'index', [50, 200], 'AGR.06 AGR.15'],
    ['教育支出・教員数・児童教員比・基準年100', 'index', [50, 200], 'EDU.04 EDU.05 EDU.06'],
    ['エネルギー利用効率・一人当たり消費・基準年100', 'index', [50, 200], 'PWR.29 PWR.30 PWR.35'],
    ['医療費支出・基準年100', 'index', [50, 200], 'SOC.25 SOC.42'],
    ['長期人口変化・基準年100', 'index', [50, 200], 'SOC.16 SOC.18 SOC.19'],
    ['温室効果ガス年増加量（単位換算・ppb/年）', 'convert', null, 'GHG.05 GHG.06 GHG.07 GHG.08'],
  ];
  const themeRules = {
    WX: [
      ['気温・体感・熱環境', '01-07 10 34 41-45 48 53-54'],
      ['水蒸気・湿度', '08-09 11 36-37 47 55-56'],
      ['気圧・気圧変化', '12-14 58-59'],
      ['風況・風向', '15-18 61-62'],
      ['降水・雪・水収支', '19-23 38-40 46 49-52'],
      ['日照・放射・雲・視程・天気', '24-33 35 57 60'],
    ],
    UP: [
      ['高層温度・熱力学・安定度', '01-07 24-30 32 43-45'],
      ['高層湿度・水蒸気', '08-10 38-39'],
      ['高層高度・厚さ', '11-14 23 40 56-59'],
      ['高層風・鉛直シア・渦度', '15-22 31 33-37 41-42 46-55'],
    ],
    AST: [
      ['太陽・日照・薄明', '01-14 24'],
      ['月・月相・月軌道', '15-23 25-26'],
      ['暦・天文イベント', '27-30'],
    ],
    SW: [
      ['太陽活動・フレア・黒点', '01-05 33-41'],
      ['太陽風・惑星間磁場', '06-11 21-32'],
      ['地磁気・宇宙天気警報・放射線', '12-20'],
    ],
    AIR: [
      ['粒子状物質・ダスト・エアロゾル', '01-03 12-13 16-17 22-23 27'],
      ['気体汚染物質・炭化水素・交通', '04-11 18-21 29-32'],
      ['大気環境指数・紫外線・温室効果ガス', '14-15 24-26 28'],
    ],
    SEA: [
      ['潮汐・海面高度', '01-09 44-47'],
      ['波浪・波向・波形', '10-14 21-28 42-43 48-53'],
      ['海水温・海流', '15-20 37-41 54-56'],
      ['ENSO・熱帯太平洋海水温', '29-36'],
    ],
    RIV: [['河川・湖沼・水資源・流量予報', '01-24']],
    EQ: [['地震発生頻度・規模・深度', '01-09 16-49 10-15']],
    PWR: [
      ['電力需給・系統運用', '01-07 14-17 19-20'],
      ['電源別発電・再エネ', '08-13 18 23-27 34'],
      ['エネルギー利用・効率・アクセス', '21-22 28-33 35'],
    ],
    FIN: [
      ['為替・通貨・暗号資産', '07-10 20-21 23 71-96'],
      ['金利・国債・利回り差', '11-12 51-70 97-101'],
      ['市場指数・商品エネルギー', '01-06 13-19 22 24-25'],
      ['マクロ経済・所得・成長・物価', '26-29 37 39 41-43'],
      ['国民経済計算・投資・財政・貿易', '30-36 38 40 44-50'],
    ],
    BIO: [['生物季節・積算温度', '01-99']],
    SOC: [
      ['自治体・日常の社会指標', '01-15'],
      ['人口・出生・死亡・移民', '16-21 27-35'],
      ['雇用・情報利用', '22 26'],
      ['医療資源・医療費・公衆衛生', '23-25 36-47'],
    ],
    GLB: [['世界主要地点・全球気温', '01-99']],
    SOIL: [['土壌温度・水分・地表環境', '01-99']],
    SOL: [['太陽放射・日射', '01-99']],
    WND: [['高度別風況・風力密度', '01-99']],
    GHG: [['全球温室効果ガス濃度・増加量', '01-99']],
    AGR: [['土地利用・作物・肥料・漁業', '01-99']],
    WAT: [['水道・衛生・水資源', '01-99']],
    IND: [
      ['産業構成・技術輸出', '01-05'],
      ['交通・物流・輸送インフラ', '06-12'],
    ],
    ENV: [['環境曝露・排出量・生物多様性', '01-99']],
    LAB: [['労働力・雇用・生産性', '01-99']],
    EDU: [['就学・教員・教育支出', '01-99']],
    SCI: [['研究開発・知的財産・論文', '01-99']],
    ICT: [['通信・デジタルインフラ', '01-99']],
    RES: [['天然資源レント・枯渇・環境経済', '01-99']],
    TRD: [['国際貿易・輸出入構造', '01-99']],
    URB: [['都市化・人口密度・地形', '01-99']],
    CLM: [['大気循環・気候指数', '01-99']],
  };
  const colors = [
    '#187ca4',
    '#c44d36',
    '#23835b',
    '#8257b8',
    '#ac7416',
    '#b43d84',
    '#4970c5',
    '#627d36',
    '#d07d37',
    '#536477',
    '#00a1a1',
    '#a64848',
  ];
  function seriesColor(index) {
    if (index < colors.length) return colors[index];
    const hue = ((index - colors.length) * 137.508 + 28) % 360;
    return 'hsl(' + hue.toFixed(2) + ', 72%, 43%)';
  }
  const unitRange = {
    '%': [0, 100],
    '℃': [-10, 50],
    'm/s': [0, 40],
    mm: [0, 100],
    hPa: [0, 1100],
    'W/m²': [0, 1200],
    Kp: [0, 9],
    h: [0, 24],
    s: [0, 86400],
    '°': [0, 360],
  };
  const nonnumeric = new Set(['JST', 'WMO', 'class', 'G', 'S', 'R', '震度', '節気', '地名']);
  function makeCards(items = catalog) {
    const allowed = new Map(items.filter((m) => m.supported).map((m) => [m.id, m])),
      used = new Set(),
      cards = [];
    for (const [title, style, axis, ids] of [...annualGraphSpecs, ...specs, ...extraGraphSpecs]) {
      const buckets = new Map();
      for (const id of ids.split(' ')) {
        const m = allowed.get(id);
        if (!m || used.has(id)) continue;
        const k = JSON.stringify([
          m.category,
          style === 'event'
            ? 'event'
            : style === 'index'
              ? 'index'
              : style === 'convert'
                ? 'converted'
                : m.unit,
          m.period_type || 'day',
        ]);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(m);
        used.add(id);
      }
      for (const ms of buckets.values())
        cards.push({
          id: ms[0].id,
          title,
          style,
          axis,
          metrics: ms,
          category: ms[0].category,
          unit: style === 'index' ? '基準日100' : style === 'convert' ? 'ppb/年' : ms[0].unit,
          period: ms[0].period_type || 'day',
        });
    }
    // Conservative automatic families: only same physical quantity at different pressure/depth levels.
    const families = new Map();
    for (const m of allowed.values()) {
      if (used.has(m.id) || !['UP', 'SOIL', 'WND'].includes(m.category)) continue;
      const name = m.name.replace(
        /\d+(?:\.\d+)?\s*(?:hPa|cm|m)(?=気温|湿度|高度|風|日| |$)/g,
        '〈高度・深さ〉',
      );
      if (name === m.name) continue;
      const key = JSON.stringify([m.category, m.unit, m.period_type || 'day', name]);
      if (!families.has(key)) families.set(key, []);
      families.get(key).push(m);
    }
    for (const ms of families.values())
      if (ms.length > 1) {
        for (const m of ms) used.add(m.id);
        cards.push({
          id: ms[0].id,
          title: ms.map((m) => m.name).join(' / '),
          style: 'line',
          axis: unitRange[ms[0].unit] || null,
          metrics: ms,
          category: ms[0].category,
          unit: ms[0].unit,
          period: ms[0].period_type || 'day',
        });
      }
    for (const m of allowed.values())
      if (!used.has(m.id)) {
        const style =
          nonnumeric.has(m.unit) || !m.unit
            ? 'event'
            : /風向|波向/.test(m.name) && m.unit === '°'
              ? 'rose'
              : 'line';
        const axis = /前日差|偏差|平年差|収支|増減|利回り|水ストレス|総就学率|増加率/.test(m.name)
          ? null
          : unitRange[m.unit] || null;
        cards.push({
          id: m.id,
          title: m.name,
          style,
          axis,
          metrics: [m],
          category: m.category,
          unit: m.unit,
          period: m.period_type || 'day',
        });
      }
    return cards.sort(
      (a, b) =>
        Object.keys(groups).indexOf(a.category) - Object.keys(groups).indexOf(b.category) ||
        Number(a.period !== 'day') - Number(b.period !== 'day'),
    );
  }
  function themeFor(m) {
    const n = Number(m.id.split('.')[1]);
    for (const [title, ranges] of themeRules[m.category] || []) {
      if (
        ranges.split(' ').some((token) => {
          const [a, b = a] = token.split('-').map(Number);
          return n >= a && n <= b;
        })
      )
        return { key: m.category + ':' + title, title, category: m.category, explicit: true };
    }
    return {
      key: m.category + ':未分類',
      title: (groups[m.category] || m.category) + '・未分類',
      category: m.category,
      explicit: false,
    };
  }
  function makeIntegratedCards(cards) {
    const airIds = new Set([
      'AIR.01',
      'AIR.02',
      'AIR.04',
      'AIR.07',
      'AIR.09',
      'AIR.16',
      'AIR.17',
      'AIR.18',
      'AIR.19',
      'AIR.21',
      'AIR.29',
    ]);
    const merged = new Map();
    for (const card of cards) {
      let theme = themeFor(card.metrics[0]);
      if (card.category === 'AIR' && /粒子状物質|気体汚染物質/.test(theme.title)) {
        theme = { ...theme, key: 'AIR:汚染物質', title: '粒子・気体汚染物質' };
      }
      const air =
        card.style === 'line' &&
        card.unit === 'μg/m³' &&
        card.period === 'day' &&
        card.metrics.every((metric) => airIds.has(metric.id));
      const compatible =
        ['line', 'bar', 'point'].includes(card.style) &&
        card.unit &&
        card.unit !== '未設定' &&
        !nonnumeric.has(card.unit) &&
        card.axis;
      const key = air
        ? 'AIR:common-concentration'
        : compatible
          ? JSON.stringify([theme.key, card.style, card.unit, card.period, card.axis])
          : 'separate:' + card.id;
      if (!merged.has(key)) {
        merged.set(key, {
          ...card,
          themeOverride: theme,
          metrics: [...card.metrics],
          ...(air ? { title: '大気汚染物質・濃度比較', axis: [0, 250] } : {}),
        });
      } else {
        const previous = merged.get(key);
        previous.metrics.push(...card.metrics);
        previous.integrated = true;
        if (!air) previous.title = theme.title + '・' + card.unit + '比較';
      }
    }
    const result = [...merged.values()];
    const comparisonRules = [
      ['高層ジオポテンシャル高度・層厚', 'line', 'm', null, 'UP.11 UP.12 UP.13 UP.14 UP.23 UP.40'],
      ['温位・相当温位', 'line', 'K', [230, 370], 'UP.06 UP.07 UP.34 UP.35 UP.43'],
      [
        '高層風速・鉛直風シア',
        'line',
        'm/s',
        [0, 50],
        'UP.15 UP.17 UP.18 UP.19 UP.31 UP.33 UP.46 UP.47 UP.48 UP.49 UP.50',
      ],
      [
        '太陽活動・フレア・活動領域数',
        'bar',
        '件',
        [0, 50],
        'SW.05 SW.34 SW.35 SW.36 SW.37 SW.38 SW.39 SW.40 SW.41',
      ],
      ['特許出願件数・科学技術論文数', 'line', '件', null, 'SCI.03 SCI.04 SCI.07'],
      ['原油・天然ガス価格・基準日100', 'index', '基準日100', [50, 200], 'FIN.14 FIN.15 FIN.16'],
    ];
    for (const [title, style, unit, axis, ids] of comparisonRules) {
      const wanted = new Set(ids.split(' '));
      const matches = result.filter((card) =>
        card.metrics.every((metric) => wanted.has(metric.id)),
      );
      if (matches.length < 2 || new Set(matches.map((card) => card.period)).size !== 1) continue;
      const first = matches[0];
      const index = result.indexOf(first);
      const combined = {
        ...first,
        title,
        style,
        unit,
        axis,
        integrated: true,
        metrics: matches.flatMap((card) => card.metrics),
      };
      for (const match of matches.slice(1)) result.splice(result.indexOf(match), 1);
      result[index] = combined;
    }
    return result;
  }
  function availableKinds(rows) {
    const priority = ['OBS', 'ANALYSIS', 'DERIVED', 'CALC', 'FCST'];
    const counts = new Map();
    for (const record of rows) {
      if (!priority.includes(record.data_type)) continue;
      if (!counts.has(record.data_type)) counts.set(record.data_type, new Set());
      counts.get(record.data_type).add(record.metric_id);
    }
    return [...counts]
      .sort((a, b) => b[1].size - a[1].size || priority.indexOf(a[0]) - priority.indexOf(b[0]))
      .map(([kind, metrics]) => ({ kind, count: metrics.size }));
  }
  function makePanels(cards) {
    const map = new Map();
    for (const card of cards) {
      const theme = card.themeOverride || themeFor(card.metrics[0]);
      if (!map.has(theme.key)) map.set(theme.key, { ...theme, cards: [], metrics: [] });
      const p = map.get(theme.key);
      p.cards.push(card);
      p.metrics.push(...card.metrics);
    }
    return [...map.values()];
  }
  function auditClassification(items = catalog) {
    const cards = makeCards(items),
      panels = makePanels(cards),
      supported = items.filter((m) => m.supported),
      pending = items.filter((m) => !m.supported),
      assigned = panels.flatMap((p) => p.metrics.map((m) => m.id)),
      unclassified = items.filter((m) => !themeFor(m).explicit);
    return {
      total: items.length,
      supported: supported.length,
      pending: pending.length,
      assigned: new Set(assigned).size,
      duplicate: assigned.length - new Set(assigned).size,
      missing: supported.filter((m) => !assigned.includes(m.id)),
      unclassified,
      orphanPanels: panels.filter((p) => p.metrics.length === 1),
      panels,
      cards,
    };
  }
  const missingStatuses = new Set(['MISSING', 'OFFICIAL_MISSING']);
  const blockedStatuses = new Set([
    'NOT_APPLICABLE',
    'NOT_PUBLISHED',
    'FETCH_FAILED',
    'NOT_FETCHED',
    'INVALID',
    'REJECTED',
  ]);
  function invalidQualityFlag(value) {
    const flag = String(value || '').trim();
    // Providers also save prose in this field. A disclaimer about missing samples
    // or market closures does not mark this record's value as missing.
    return (
      /^(?:(?:OFFICIAL_)?MISSING|INVALID|REJECTED)(?=$|[:：])/i.test(flag) ||
      /^(?:(?:OFFICIAL_)?MISSING|INVALID|REJECTED)_[A-Z0-9_]+$/.test(flag) ||
      /^(?:欠測|未受信)(?=$|[／/:：])/.test(flag)
    );
  }
  function isCompletePublishedWindow(row) {
    if (!row) return false;
    const p = row.payload;
    // NRA publishes the 09:00–10:00 JST mean. Its coverage flag expressly
    // states that the one-hour publication is not a 24-hour mean.
    if (
      row.metric_id !== 'AIR.15' ||
      row.source_id !== 'nra_air_dose_obs' ||
      row.data_type !== 'OBS' ||
      p.canonical_unit !== 'μSv/h' ||
      p.extra?.aggregation !== '09:00–10:00 JST mean; not daily mean' ||
      p.coverage?.observed_hours !== 1
    )
      return false;
    const first = Date.parse(row.local_date + 'T00:00:00Z');
    return Date.parse(p.valid_from) === first && Date.parse(p.valid_to) === first + 3600000;
  }
  function collectEvents(rows, card, kind) {
    const ids = new Set(card.metrics.map((m) => m.id)),
      latest = new Map();
    for (const r of rows) {
      if (
        !r?.payload ||
        !ids.has(r.metric_id) ||
        r.data_type !== kind ||
        !validate([r], r.local_date).length ||
        partialRecord(r) ||
        blockedStatuses.has(r.payload.status) ||
        missingStatuses.has(r.payload.status) ||
        invalidQualityFlag(r.payload.quality_flag)
      )
        continue;
      const p = r.payload,
        value =
          typeof p.value_text === 'string' && p.value_text.trim()
            ? p.value_text
            : Number.isFinite(p.value_numeric)
              ? String(p.value_numeric)
              : '';
      if (!value) continue;
      const key = JSON.stringify([identity(r), r.local_date]),
        old = latest.get(key);
      if (
        !old ||
        String(p.fetched_at || '') > String(old.payload.fetched_at || '') ||
        (String(p.fetched_at || '') === String(old.payload.fetched_at || '') &&
          (r.revision || 0) > (old.revision || 0))
      )
        latest.set(key, r);
    }
    return [...latest.values()].sort(
      (a, b) => b.local_date.localeCompare(a.local_date) || a.metric_id.localeCompare(b.metric_id),
    );
  }
  function identity(r) {
    const p = r.payload,
      e = p.extra || {},
      l = p.location || {};
    const begin = Date.parse(p.valid_from),
      end = Date.parse(p.valid_to),
      day = Date.parse(r.local_date + 'T00:00:00Z');
    const window =
      Number.isFinite(begin) && Number.isFinite(end) && !e.period_type
        ? [begin - day, end - begin]
        : null;
    return JSON.stringify([
      r.metric_id,
      r.source_id,
      r.location_id,
      r.data_type,
      p.canonical_unit || '',
      p.dataset_id || '',
      p.adapter_version || '',
      l.latitude ?? null,
      l.longitude ?? null,
      l.altitude ?? null,
      l.depth ?? null,
      l.datum ?? null,
      e.model ?? null,
      e.source_variable ?? null,
      e.variable ?? null,
      e.series_id ?? null,
      e.formula ?? null,
      e.date_basis ?? null,
      e.aggregation_timezone ?? null,
      e.aggregation ?? null,
      e.aggregation_method ?? null,
      e.aggregation_window ?? null,
      e.height ?? null,
      e.depth ?? null,
      e.height_m ?? null,
      e.depth_m ?? null,
      e.pressure_hpa ?? null,
      e.datum ?? null,
      e.period_type ?? null,
      e.time_basis ?? null,
      window,
      r.data_type === 'FCST' ? snapshot(r) : null,
    ]);
  }
  function marketIdentity(row, savedKey) {
    if (
      row.source_id !== 'ecb_cross521' ||
      row.payload.extra?.date_basis !== 'ECB European business date'
    )
      return savedKey;
    const key = JSON.parse(savedKey);
    const window = key.at(-2);
    const hour = 3600000;
    if (
      !window ||
      ![-hour, -2 * hour].includes(window[0]) ||
      ![23 * hour, 24 * hour, 25 * hour].includes(window[1])
    )
      return savedKey;
    // The provider date is a Berlin calendar date in both seasons.
    key[key.length - 2] = [-hour, UTC_DAY_MS];
    return JSON.stringify(key);
  }
  function snapshot(r) {
    const p = r.payload;
    return JSON.stringify([p.model_run_at || '', p.issued_at || '', p.fetched_at || '']);
  }
  function forecastSnapshotTime(key, requireZone = false) {
    const stamps = JSON.parse(key);
    const value = [...stamps]
      .reverse()
      .find(
        (stamp) =>
          (!requireZone || /(?:Z|[+-]\d{2}:\d{2})$/i.test(stamp)) &&
          Number.isFinite(Date.parse(stamp)),
      );
    const milliseconds = value ? Date.parse(value) : -Infinity;
    const fraction = value?.match(/\.(\d+)(?:Z|[+-]\d{2}:\d{2})$/i)?.[1] || '';
    return [milliseconds, fraction.padEnd(9, '0')];
  }
  function newerForecastSnapshot(next, previous, requireZone = false) {
    const [time, fraction] = forecastSnapshotTime(next, requireZone);
    const [oldTime, oldFraction] = forecastSnapshotTime(previous, requireZone);
    return time > oldTime || (time === oldTime && fraction > oldFraction);
  }
  // Keep the entire newest snapshot per physical series, never stitch different runs.
  function latestForecastSeries(series) {
    const latest = new Map();
    for (const item of series) {
      const identityKey = JSON.stringify(JSON.parse(item.key).slice(0, -1));
      const previous = latest.get(identityKey);
      if (!previous || newerForecastSnapshot(item.snapshot, previous.snapshot))
        latest.set(identityKey, item);
    }
    return [...latest.values()];
  }
  // A separate daily archive of saved forecasts, not one forecast run or observations.
  // Preserve every row's original identity and never fill absent dates.
  function dailyForecastHistory(series) {
    const groups = new Map();
    for (const item of series) {
      if (item.kind !== 'FCST' || !item.snapshot) continue;
      if (!Number.isFinite(forecastSnapshotTime(item.snapshot, true)[0])) continue;
      // Never combine different sources, grids, parameters, windows or adapter versions.
      const key = JSON.stringify([...JSON.parse(item.key).slice(0, -1), null]);
      let group = groups.get(key);
      if (!group) {
        group = { ...item, key, snapshot: null, dateMap: new Map(), values: new Map() };
        groups.set(key, group);
      }
      for (const [day, row] of item.dateMap) {
        const old = group.dateMap.get(day);
        if (!old || newerForecastSnapshot(item.snapshot, snapshot(old), true)) {
          group.dateMap.set(day, row);
          group.values.set(day, item.values.get(day));
        }
      }
    }
    return [...groups.values()].filter((item) => item.values.size);
  }
  function formatSnapshotLabel(key) {
    const labels = ['モデル初期時刻', '発表時刻', '取得時刻'];
    const formatter = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    return (
      JSON.parse(key)
        .map((value, index) => {
          if (!value) return '';
          const date = new Date(value);
          if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) || !Number.isFinite(date.getTime()))
            return labels[index] + '：' + value + '（JST未確認）';
          const fraction = value.match(/\.(\d+)(?:Z|[+-]\d{2}:\d{2})$/i);
          return (
            labels[index] +
            '：' +
            formatter.format(date) +
            (fraction ? '.' + fraction[1] : '') +
            ' JST'
          );
        })
        .filter(Boolean)
        .join(' ｜ ') || '時刻不明'
    );
  }
  function calendarStep(date, period) {
    if (period === 'year') return Number(date.slice(0, 4));
    if (period === 'month') return Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
    return utcDayNumber(date);
  }
  function fullCalendarPeriod(row, period) {
    const extra = row.payload.extra;
    if (extra?.period_type !== period) return false;
    const { period_start: start, period_end_exclusive: end } = extra;
    const boundary = period === 'month' ? /^\d{4}-(0[1-9]|1[0-2])-01$/ : /^\d{4}-01-01$/;
    return (
      typeof start === 'string' &&
      typeof end === 'string' &&
      boundary.test(start) &&
      boundary.test(end) &&
      calendarStep(end, period) === calendarStep(start, period) + 1 &&
      utcDayNumber(end) === utcDayNumber(row.local_date) + 1
    );
  }
  function knownDatum(value) {
    return (
      typeof value === 'string' &&
      value.trim() !== '' &&
      !/^(?:unknown|unspecified|unverified|none|null|n\/?a|[-—–]+)$|不明|未確認|不詳/i.test(
        value.trim(),
      )
    );
  }
  function waterBasis(row) {
    const extra = row.payload.extra || {};
    const location = row.payload.location || {};
    const quantity = waterQuantities.get(row.metric_id);
    if (extra.datum != null && location.datum != null && extra.datum !== location.datum)
      return null;
    const datum =
      extra.vertical_datum_id ?? location.vertical_datum_id ?? extra.datum ?? location.datum;
    if (!knownDatum(datum)) return null;
    const conversion = extra.datum_conversion;
    if (conversion) {
      const representation = extra.observation_representation || extra.definition || extra.formula;
      const verified =
        conversion.verified === true &&
        conversion.applied === true &&
        conversion.target_datum_id === datum &&
        knownDatum(conversion.source_datum_id) &&
        Number.isFinite(conversion.offset) &&
        knownDatum(conversion.method) &&
        /^https:\/\/[^/\s]+/.test(conversion.source_url || '') &&
        knownDatum(conversion.version) &&
        knownDatum(representation);
      // Values in a documented common datum must already be converted upstream.
      return verified ? JSON.stringify([quantity, row.location_id, representation, datum]) : null;
    }
    const zero = extra.gauge_zero_id ?? location.gauge_zero_id ?? extra.gauge_zero_elevation_m;
    if (zero != null && !knownDatum(zero) && !Number.isFinite(zero)) return null;
    if (zero == null && !knownDatum(extra.datum ?? location.datum)) return null;
    // Existing provider datum names are local to a source and station.
    return JSON.stringify([
      quantity,
      row.metric_id,
      row.source_id,
      row.location_id,
      datum,
      zero ?? null,
    ]);
  }
  function seriesWaterBasis(series) {
    const basis = waterBasis(series.dateMap.values().next().value);
    if (!basis) return null;
    for (const row of series.dateMap.values()) if (waterBasis(row) !== basis) return null;
    return basis;
  }
  function collectSeries(rows, card, kind) {
    const ids = new Set(card.metrics.map((m) => m.id)),
      map = new Map(),
      blockedDays = new Map(),
      periodEvidence = new Map();
    const periodic = card.period === 'month' || card.period === 'year';
    const scheduledIds = new Set(
      periodic ? card.metrics.filter((m) => m.period_type === card.period).map((m) => m.id) : [],
    );
    for (const r of rows) {
      if (
        !r?.payload ||
        !ids.has(r.metric_id) ||
        r.data_type !== kind ||
        !validate([r], r.local_date, true).length ||
        nonnumeric.has(r.payload.canonical_unit)
      )
        continue;
      const p = r.payload;
      const scheduled = scheduledIds.has(r.metric_id);
      const hasValue = numeric(r);
      const isPartial = partialRecord(r) && !isCompletePublishedWindow(r);
      const blocked = blockedStatuses.has(p.status) || invalidQualityFlag(p.quality_flag);
      const validValue = !blocked && !missingStatuses.has(p.status) && hasValue && !isPartial;
      if (!scheduled && !validValue && !blocked && !isPartial) continue;
      const savedKey = identity(r);
      const key = marketIdentity(r, savedKey);
      if (scheduled) {
        const step = calendarStep(r.local_date, card.period);
        const evidence = periodEvidence.get(key) || new Map();
        let state = 'blocked';
        if (fullCalendarPeriod(r, card.period)) {
          if (missingStatuses.has(p.status)) {
            const disqualified =
              /NOT_APPLICABLE|NOT_PUBLISHED|FETCH_FAILED|NOT_FETCHED|未公表|取得失敗/i.test(
                String(p.quality_flag || ''),
              );
            if (!hasValue && !isPartial && !disqualified) state = 'missing';
          } else if (validValue) {
            state = 'value';
          }
        }
        if (!evidence.has(step)) evidence.set(step, state);
        else if (state !== evidence.get(step)) evidence.set(step, 'blocked');
        periodEvidence.set(key, evidence);
      }
      if (!validValue) {
        if (!periodic && (blocked || isPartial)) {
          if (!blockedDays.has(key)) blockedDays.set(key, new Set());
          blockedDays.get(key).add(utcDayNumber(r.local_date));
        }
        continue;
      }
      let s = map.get(key);
      if (!s) {
        const window = JSON.parse(key).at(-2);
        s = {
          key,
          id: r.metric_id,
          source: r.source_id,
          location: r.location_id,
          locationName: displayLocation(r.location_id, p.location?.name),
          unit: p.canonical_unit || '',
          snapshot: kind === 'FCST' ? snapshot(r) : null,
          model: p.extra?.model || '',
          kind,
          window,
          dateBasis: p.extra?.date_basis,
          context: JSON.stringify([
            p.dataset_id || '',
            p.adapter_version || '',
            p.extra?.date_basis || '',
            p.extra?.aggregation_timezone || '',
            p.extra?.aggregation || '',
            p.extra?.aggregation_method || '',
            p.extra?.aggregation_window || '',
            p.extra?.time_basis || '',
            window,
          ]),
          dateMap: new Map(),
        };
        map.set(key, s);
      }
      if (key !== savedKey) {
        s.selectionAliases ??= new Set();
        s.selectionAliases.add(savedKey);
      }
      const old = s.dateMap.get(r.local_date);
      if (
        !old ||
        String(p.fetched_at || '') > String(old.payload.fetched_at || '') ||
        (String(p.fetched_at || '') === String(old.payload.fetched_at || '') &&
          (r.revision || 0) > (old.revision || 0))
      )
        s.dateMap.set(r.local_date, r);
    }
    return [...map.values()]
      .map((s) => ({
        ...s,
        outsideSchedule: blockedDays.get(s.key),
        periodEvidence: periodEvidence.get(s.key),
        waterBasis: waterQuantities.has(s.id) ? seriesWaterBasis(s) : undefined,
        values: new Map([...s.dateMap].map(([d, r]) => [d, r.payload.value_numeric])),
      }))
      .sort(
        (a, b) =>
          card.metrics.findIndex((m) => m.id === a.id) -
            card.metrics.findIndex((m) => m.id === b.id) || a.key.localeCompare(b.key),
      );
  }
  function missingBridge(series, card) {
    if (ecbSeries(series)) return null;
    if (card.period !== 'day') {
      const evidence = series.periodEvidence;
      if (!evidence) return null;
      return (start, end) => {
        if (evidence.get(start) !== 'value' || evidence.get(end) !== 'value') return false;
        for (let step = start + 1; step < end; step++)
          if (evidence.get(step) !== 'missing') return false;
        return true;
      };
    }
    if (!isDailyScalar(series, card) || !series.dateMap || series.window?.[1] !== UTC_DAY_MS)
      return null;
    return (start, end) => {
      for (let step = start + 1; step < end; step++)
        if (series.outsideSchedule?.has(step)) return false;
      return true;
    };
  }
  function ecbSeries(series) {
    return series.source === 'ecb_fx' || series.source === 'ecb_cross521';
  }
  function ecbClosed(day) {
    const date = new Date(day * UTC_DAY_MS);
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) return true;
    const year = date.getUTCFullYear();
    if (year < 2002) return false;
    const month = date.getUTCMonth() + 1;
    const dateOfMonth = date.getUTCDate();
    // ECB reference rates follow TARGET closing days. Gregorian Easter uses the
    // Meeus/Jones/Butcher computus to resolve Good Friday and Easter Monday.
    if (
      (month === 1 && dateOfMonth === 1) ||
      (month === 5 && dateOfMonth === 1) ||
      (month === 12 && (dateOfMonth === 25 || dateOfMonth === 26))
    )
      return true;
    if (month !== 3 && month !== 4) return false;
    const golden = year % 19;
    const century = Math.floor(year / 100);
    const remainder = year % 100;
    const correction = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
    const epact = (19 * golden + century - Math.floor(century / 4) - correction + 15) % 30;
    const weekdayCorrection =
      (32 + 2 * (century % 4) + 2 * Math.floor(remainder / 4) - epact - (remainder % 4)) % 7;
    const offset =
      epact +
      weekdayCorrection -
      7 * Math.floor((golden + 11 * epact + 22 * weekdayCorrection) / 451) +
      114;
    const easter = Date.UTC(year, Math.floor(offset / 31) - 1, (offset % 31) + 1) / UTC_DAY_MS;
    return day === easter - 2 || day === easter + 1;
  }
  function ecbConsecutive(series, previous, current, first, last) {
    const evidence = series.dateMap?.get(current)?.payload?.extra?.previous_business_date;
    if (evidence === previous) return true;
    for (let day = first + 1; day < last; day++) if (!ecbClosed(day)) return false;
    return true;
  }
  function circularPeriod(unit) {
    if (unit === 'JST 時') return 24;
    if (/^(°|度|deg)$/.test(unit)) return 360;
    return 0;
  }
  function chartSegments(points, series, card, x, y, axis) {
    const cycle = circularPeriod(series.unit);
    const market = card.period === 'day' && ecbSeries(series);
    let previous;
    return points.map(([date, value]) => {
      const step = calendarStep(date, card.period);
      const connected = Boolean(
        previous &&
        step > previous.step &&
        (!cycle || Math.abs(value - previous.value) <= cycle / 2) &&
        (step - previous.step === 1 ||
          (market && ecbConsecutive(series, previous.date, date, previous.step, step))),
      );
      const point = {
        x: x(date),
        y: y(value),
        step,
        connected,
        inBounds: value >= axis.lo && value <= axis.hi,
      };
      previous = { date, value, step };
      return point;
    });
  }
  function canShadeSeries(series, card) {
    const first = series[0];
    const ecbIndex = first.indexBase && series.every(ecbSeries);
    return (
      Boolean(first.unit) &&
      first.unit !== '未設定' &&
      series.every(
        (item) =>
          !circularPeriod(item.unit) &&
          item.unit === first.unit &&
          item.kind === first.kind &&
          item.snapshot === first.snapshot &&
          item.indexBase === first.indexBase &&
          (!item.indexBase || item.unit === card.unit) &&
          (ecbIndex || item.context === first.context),
      )
    );
  }
  function sameWaterBasis(series) {
    if (!series.some((s) => waterQuantities.has(s.id))) return true;
    const first = series[0].waterBasis;
    return Boolean(first) && series.every((s) => s.waterBasis === first);
  }
  function indexSeries(series) {
    // One actual common reference date for all positive-valued selected series.
    if (series.length < 2) return null;
    const dates = [...series[0].values.keys()].sort();
    const base = dates.find((d) =>
      series.every((s) => Number.isFinite(s.values.get(d)) && s.values.get(d) > 0),
    );
    if (!base) return null;
    return {
      base,
      series: series.map((s) => ({
        ...s,
        indexBase: base,
        rawUnit: s.unit,
        rawValues: s.values,
        unit: '基準日100',
        values: new Map(
          [...s.values]
            .filter(([d, v]) => d >= base && Number.isFinite(v) && v > 0)
            .map(([d, v]) => [d, (v / s.values.get(base)) * 100])
            .filter(([, value]) => Number.isFinite(value) && value > 0),
        ),
      })),
    };
  }
  function convertGasGrowth(series) {
    const factors = { 'ppm/年': 1000, 'ppb/年': 1, 'ppt/年': 0.001 };
    return series.map((s) => {
      const factor = factors[s.unit];
      if (!Number.isFinite(factor)) return s;
      return {
        ...s,
        rawUnit: s.unit,
        rawValues: s.values,
        unit: 'ppb/年',
        values: new Map(
          [...s.values]
            .map(([date, value]) => [date, value * factor])
            .filter(([, value]) => Number.isFinite(value)),
        ),
      };
    });
  }
  function clockSeries(rows) {
    const out = new Map();
    for (const r of rows) {
      const p = r.payload;
      if (p.canonical_unit !== 'JST' || typeof p.value_text !== 'string') continue;
      const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(p.value_text.trim());
      if (!match) continue; // multi-event strings and dates remain in the event ledger
      const key = identity(r);
      let s = out.get(key);
      if (!s) {
        s = {
          key,
          id: r.metric_id,
          source: r.source_id,
          location: r.location_id,
          locationName: displayLocation(r.location_id, p.location?.name),
          model: p.extra?.model || '',
          unit: 'JST 時',
          values: new Map(),
          rawValues: new Map(),
          rawUnit: 'JST',
        };
        out.set(key, s);
      }
      s.values.set(r.local_date, Number(match[1]) + Number(match[2]) / 60);
      s.rawValues.set(r.local_date, p.value_text);
    }
    return [...out.values()];
  }
  function averageAccumulator(count, exact) {
    if (exact) {
      // Each finite binary64 value is an integer multiple of 2^-1074. Use integer
      // units when the running sum can overflow or span widely separated scales.
      const bits = new DataView(new ArrayBuffer(8));
      const divisor = BigInt(count);
      const zero = BigInt(0);
      const one = BigInt(1);
      const two = BigInt(2);
      const fractionBits = BigInt(52);
      const exponentMask = BigInt(0x7ff);
      const fractionMask = BigInt(0xfffffffffffff);
      const implicitBit = one << fractionBits;
      let sum = zero;
      return {
        add(value) {
          bits.setFloat64(0, value);
          const word = bits.getBigUint64(0);
          const exponent = (word >> fractionBits) & exponentMask;
          const fraction = word & fractionMask;
          const units = exponent ? (fraction | implicitBit) << (exponent - one) : fraction;
          sum += value < 0 ? -units : units;
        },
        mean() {
          const negative = sum < zero;
          const magnitude = negative ? -sum : sum;
          const shift = Math.max(0, (magnitude / divisor).toString(2).length - 53);
          const quantum = divisor << BigInt(shift);
          const significand = magnitude / quantum;
          const remainder = two * (magnitude % quantum);
          const roundUp = remainder > quantum || (remainder === quantum && significand % two);
          const result = Number(significand + (roundUp ? one : zero)) * 2 ** (shift - 1074);
          return negative ? -result : result;
        },
        reset() {
          sum = zero;
        },
      };
    }
    const abs = Math.abs;
    let sum = 0;
    let correction = 0;
    return {
      add(value) {
        const next = sum + value;
        // Neumaier compensation works for both entering and leaving samples.
        correction += abs(sum) >= abs(value) ? sum - next + value : value - next + sum;
        sum = next;
      },
      mean() {
        return (sum + correction) / count;
      },
      reset() {
        sum = 0;
        correction = 0;
      },
    };
  }
  function centeredSample(values, magnitude) {
    // Power-of-two scaling preserves nearby values and keeps products in range.
    const scale = magnitude ? 2 ** Math.min(1023, Math.floor(Math.log2(magnitude))) : 1;
    const origin = values[0];
    const shifted = values.map((value) => {
      const delta = value - origin;
      return Number.isFinite(delta) ? delta / scale : value / scale - origin / scale;
    });
    const mean = shifted.reduce((sum, value) => sum + value, 0) / shifted.length;
    return { scale, centered: shifted.map((value) => value - mean) };
  }
  function sampleMagnitude(values) {
    return values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  }
  function sampleMean(values, magnitude) {
    const small = (magnitude * Number.EPSILON) / 2;
    const sum = averageAccumulator(
      values.length,
      magnitude > Number.MAX_VALUE / (values.length + 1) ||
        values.some((value) => value && Math.abs(value) < small),
    );
    for (const value of values) sum.add(value);
    return sum.mean();
  }
  function summary(values) {
    const a = [...values].filter(Number.isFinite).sort((x, y) => x - y);
    if (!a.length) return null;
    const min = a[0];
    const max = a.at(-1);
    const magnitude = Math.max(-min, max);
    const { scale, centered } = centeredSample(a, magnitude);
    const lower = a[(a.length - 1) >> 1];
    const upper = a[a.length >> 1];
    const middle = lower + upper;
    const sd = Math.sqrt(centered.reduce((sum, value) => sum + value ** 2, 0) / a.length);
    return {
      n: a.length,
      min,
      max,
      mean: sampleMean(a, magnitude),
      median: Number.isFinite(middle) ? middle / 2 : lower / 2 + upper / 2,
      sd: Math.min(magnitude, sd * scale),
    };
  }
  function heatmapRows(series, start, end, period = 'day') {
    const dates = [];
    const first = utcDayNumber(start);
    const last = utcDayNumber(end);
    if (!Number.isFinite(first) || !Number.isFinite(last) || first > last) return [];
    if (period === 'month' || period === 'year') {
      // A period's cell represents its end date, as on the time-series axis.
      const date = new Date(first * UTC_DAY_MS);
      date.setUTCDate(1);
      if (period === 'year') date.setUTCMonth(0);
      while (dates.length < 366) {
        date.setUTCMonth(date.getUTCMonth() + (period === 'year' ? 12 : 1));
        const day = date.getTime() / UTC_DAY_MS - 1;
        if (day > last) break;
        if (day >= first) dates.push(new Date(day * UTC_DAY_MS).toISOString().slice(0, 10));
      }
    } else {
      for (let day = first; day <= last && dates.length < 366; day++)
        dates.push(new Date(day * UTC_DAY_MS).toISOString().slice(0, 10));
    }
    if (!dates.length) return [];
    return series.map((s) => {
      const cells = dates.map((date) => {
        const value = s.values.get(date);
        return { date, value: Number.isFinite(value) ? value : null };
      });
      const stats = summary(cells.map((c) => c.value));
      return { cells, stats };
    });
  }
  function appendHeatmap(details, series, card, start, end) {
    if (['clock', 'rose', 'event'].includes(card.style)) return;
    const eligible = series.filter((s) => !/^(°|度|deg|JST 時)$/.test(s.unit));
    if (!eligible.length) return;
    const section = el('details');
    const cadence = card.period === 'year' ? '年別' : card.period === 'month' ? '月別' : '日別';
    section.append(el('summary', cadence + 'ヒートマップ'));
    section.addEventListener('toggle', () => {
      if (!section.open || section.childElementCount > 1) return;
      const shown = eligible.slice(0, 12);
      const rows = heatmapRows(shown, start, end, card.period);
      if (!rows.length) {
        section.append(el('p', '表示期間に該当する集計終了日がありません。', 'muted'));
        return;
      }
      const explanation = '系列内の最小～最大を着色。灰色は欠測・未取得、同一値は中間色。';
      section.append(el('p', explanation, 'muted'));
      section.append(el('p', '色は系列間で比較不可。', 'muted'));
      const truncated = calendarStep(end, card.period) - calendarStep(start, card.period) >= 366;
      if (eligible.length > shown.length || truncated) {
        const message = '先頭12系列・366区間まで表示。期間や系列を絞って確認してください。';
        section.append(el('p', message, 'muted'));
      }
      const palette = ['#d9eaf5', '#a6cee3', '#6baed6', '#3182bd', '#08519c'];
      rows.forEach(({ cells, stats }, i) => {
        const line = el('div');
        line.append(el('small', labelSeries(shown[i])));
        const grid = el('div');
        grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:2px;margin:4px 0 10px';
        const readout = el('small', '日付を選択すると数値を表示');
        cells.forEach(({ date, value }) => {
          const cell = el('button');
          cell.type = 'button';
          const display = formatSeriesValue(value, shown[i].unit);
          const label = date + '：' + display;
          cell.title = label;
          cell.setAttribute('aria-label', label);
          const ratio = value !== null && stats ? rangeFraction(value, stats.min, stats.max) : 0.5;
          const colorIndex = Math.min(4, Math.floor(ratio * 5));
          const color = value === null ? '#929292' : palette[colorIndex];
          cell.style.cssText = 'width:16px;height:16px;min-width:16px;padding:0;border:0';
          cell.style.borderRadius = '2px';
          cell.style.background = color;
          cell.onpointerenter =
            cell.onfocus =
            cell.onclick =
              () => {
                readout.textContent = label;
              };
          grid.append(cell);
        });
        line.append(grid, readout);
        section.append(line);
      });
    });
    details.append(section);
  }
  function correlation(a, b) {
    const pairs = [...a]
      .filter(([d, x]) => Number.isFinite(x) && Number.isFinite(b.get(d)))
      .map(([d, x]) => ({ x, y: b.get(d) }));
    const moments = pairedMoments(pairs);
    return moments ? { n: pairs.length, r: moments.r } : null;
  }
  function dailyPoints(values) {
    const points = [];
    let previousDay = -Infinity;
    let sorted = true;
    for (const [date, value] of values) {
      if (!Number.isFinite(value)) continue;
      const day = utcDayNumber(date);
      if (!Number.isFinite(day)) continue;
      if (day < previousDay) sorted = false;
      points.push({ date, day, value });
      previousDay = day;
    }
    return sorted ? points : points.sort((a, b) => a.day - b.day);
  }
  function movingAverage(values, window) {
    const result = new Map();
    if (!Number.isInteger(window) || window < 2 || window > 365) return result;
    const points = dailyPoints(values);
    const limit = Number.MAX_VALUE / (window + 1);
    let smallest = Infinity;
    let largest = 0;
    for (const { value } of points) {
      const magnitude = value < 0 ? -value : value;
      if (magnitude > largest) largest = magnitude;
      if (magnitude && magnitude < smallest) smallest = magnitude;
    }
    const sum = averageAccumulator(
      window,
      largest > limit || smallest < (largest * Number.EPSILON) / 2,
    );
    let first = 0;
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      if (i && point.day - points[i - 1].day !== 1) {
        first = i;
        sum.reset();
      }
      if (i - first + 1 > window) sum.add(-points[first++].value);
      sum.add(point.value);
      if (i - first + 1 === window) result.set(point.date, sum.mean());
    }
    return result;
  }
  function dailyTrend(values) {
    const points = dailyPoints(values);
    if (points.length < 3) return null;
    const origin = points[0].day;
    const days = points.map((p) => p.day - origin);
    const span = days.at(-1);
    const meanX = days.reduce((a, b) => a + b, 0) / days.length;
    const readings = points.map((p) => p.value);
    const { scale, centered } = centeredSample(readings, sampleMagnitude(readings));
    let xx = 0;
    let xy = 0;
    let largest = null;
    let largestMagnitude = -1;
    for (let i = 0; i < points.length; i++) {
      const dx = days[i] - meanX;
      xx += dx * dx;
      xy += dx * centered[i];
      if (i && days[i] - days[i - 1] === 1) {
        const delta = readings[i] - readings[i - 1];
        const overflow = !Number.isFinite(delta);
        const magnitude = overflow
          ? Math.abs(readings[i] / 2 - readings[i - 1] / 2)
          : Math.abs(delta);
        const previousOverflow = largest?.delta === null;
        if (
          (overflow && !previousOverflow) ||
          (overflow === previousOverflow && magnitude > largestMagnitude)
        ) {
          largestMagnitude = magnitude;
          largest = { date: points[i].date, delta: overflow ? null : delta };
        }
      }
    }
    const slope = (xy / xx) * scale;
    return {
      n: points.length,
      span,
      coverage: points.length / (span + 1),
      slope: Number.isFinite(slope) ? slope : null,
      largest,
    };
  }
  function pairedDays(a, b, lag) {
    if (!Number.isInteger(lag) || Math.abs(lag) > 90) return [];
    const lookup = new Map(dailyPoints(b).map((p) => [p.day, p]));
    return dailyPoints(a).flatMap((p) => {
      const q = lookup.get(p.day + lag);
      return q ? [{ dateA: p.date, dateB: q.date, x: p.value, y: q.value }] : [];
    });
  }
  function pairedMoments(pairs) {
    if (pairs.length < 3) return null;
    const xs = pairs.map((p) => p.x);
    const ys = pairs.map((p) => p.y);
    const a = centeredSample(xs, sampleMagnitude(xs));
    const b = centeredSample(ys, sampleMagnitude(ys));
    let xx = 0;
    let xy = 0;
    let yy = 0;
    for (let i = 0; i < pairs.length; i++) {
      const dx = a.centered[i];
      const dy = b.centered[i];
      xx += dx * dx;
      xy += dx * dy;
      yy += dy * dy;
    }
    if (!(xx > 0 && yy > 0)) return null;
    const r = Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
    return { a, b, xs, ys, scaledSlope: xy / xx, r };
  }
  function pairRegression(pairs) {
    const moments = pairedMoments(pairs);
    if (!moments) return null;
    const { a, b, xs, ys, scaledSlope, r } = moments;
    const ratio = b.scale / a.scale;
    const slope =
      Number.isFinite(ratio) && ratio > 0 ? scaledSlope * ratio : (scaledSlope / a.scale) * b.scale;
    const meanX = sampleMean(xs, sampleMagnitude(xs));
    const meanY = sampleMean(ys, sampleMagnitude(ys));
    let intercept = meanY - slope * meanX;
    if (!Number.isFinite(intercept)) intercept = (meanY / 2 - (slope / 2) * meanX) * 2;
    const rmse =
      Math.sqrt(
        b.centered.reduce((sum, dy, i) => sum + (dy - scaledSlope * a.centered[i]) ** 2, 0) /
          pairs.length,
      ) * b.scale;
    if (![slope, intercept, r, rmse].every(Number.isFinite)) return null;
    return { n: pairs.length, slope, intercept, r, r2: r * r, rmse };
  }
  function lagCorrelation(a, b, lag) {
    const pairs = pairedDays(a, b, lag);
    const moments = pairedMoments(pairs);
    return moments ? { n: pairs.length, r: moments.r } : null;
  }
  function averageRanks(values) {
    const ordered = values.map((value, index) => ({ value, index }));
    ordered.sort((a, b) => a.value - b.value);
    const ranks = new Array(values.length);
    for (let i = 0; i < ordered.length;) {
      let j = i + 1;
      while (j < ordered.length && ordered[j].value === ordered[i].value) j++;
      for (let k = i; k < j; k++) ranks[ordered[k].index] = (i + j + 1) / 2;
      i = j;
    }
    return ranks;
  }
  function rankCorrelation(pairs) {
    if (pairs.length < 3) return null;
    const xs = averageRanks(pairs.map((p) => p.x));
    const ys = averageRanks(pairs.map((p) => p.y));
    const ranked = xs.map((x, i) => ({ x, y: ys[i] }));
    const result = pairedMoments(ranked);
    return result ? { n: ranked.length, r: result.r } : null;
  }
  function lagProfile(a, b, maxLag = 30) {
    if (!Number.isInteger(maxLag) || maxLag < 0 || maxLag > 90) return [];
    return Array.from({ length: maxLag * 2 + 1 }, (_, i) => {
      const lag = i - maxLag;
      const pairs = pairedDays(a, b, lag);
      const moments = pairedMoments(pairs);
      return { lag, n: pairs.length, r: moments?.r ?? null };
    });
  }
  function appendLagProfile(root, profile) {
    const svg = analysisSvg(270, '時間差別Pearson相関');
    const put = (tag, attrs, value) => svgNode(svg, tag, attrs, value);
    const x = (lag) => 55 + ((lag + 30) * 650) / 60;
    const y = (r) => 120 - r * 90;
    for (const r of [-1, -0.5, 0, 0.5, 1]) {
      const grid = { stroke: 'currentColor', opacity: 0.2 };
      put('line', { x1: 48, x2: 712, y1: y(r), y2: y(r), ...grid });
      const label = { x: 42, y: y(r) + 4, fill: 'currentColor', 'text-anchor': 'end' };
      put('text', label, String(r));
    }
    for (const point of profile) {
      const title = point.lag + '日 ｜ n=' + point.n;
      if (point.r === null) {
        const marker = put('text', { x: x(point.lag), y: 229, fill: 'currentColor' }, '×');
        svgNode(marker, 'title', {}, title + ' ｜ 算出不可');
        continue;
      }
      const bar = put('rect', {
        x: x(point.lag) - 4,
        y: Math.min(y(0), y(point.r)),
        width: 8,
        height: Math.max(1, Math.abs(y(point.r) - y(0))),
        fill: point.r < 0 ? colors[0] : colors[1],
      });
      svgNode(bar, 'title', {}, title + ' ｜ r=' + point.r.toFixed(3));
    }
    for (const lag of [-30, -15, 0, 15, 30]) {
      const label = { x: x(lag), y: 252, fill: 'currentColor', 'text-anchor': 'middle' };
      put('text', label, String(lag) + '日');
    }
    root.append(svg);
    const table = el('details');
    table.append(el('summary', '全時間差の標本数と相関係数'));
    for (const point of profile) {
      const r = point.r === null ? '算出不可' : point.r.toFixed(3);
      table.append(el('p', point.lag + '日 ｜ n=' + point.n + ' ｜ r=' + r));
    }
    root.append(table);
  }
  function distributionSummary(values) {
    const sorted = [...values].filter(Number.isFinite).sort((a, b) => a - b);
    if (!sorted.length) return null;
    const quantile = (p) => {
      const i = (sorted.length - 1) * p;
      const lo = Math.floor(i);
      return sorted[lo] + (sorted[Math.ceil(i)] - sorted[lo]) * (i - lo);
    };
    const min = sorted[0];
    const max = sorted.at(-1);
    const range = max - min;
    if (!Number.isFinite(range)) return null;
    const q1 = quantile(0.25);
    const median = quantile(0.5);
    const q3 = quantile(0.75);
    const iqr = q3 - q1;
    const lowFence = q1 - 1.5 * iqr;
    const highFence = q3 + 1.5 * iqr;
    const inliers = sorted.filter((v) => v >= lowFence && v <= highFence);
    let count = min === max ? 1 : Math.min(30, Math.ceil(Math.sqrt(sorted.length)));
    let edges;
    // Reduce bin count if floating-point rounding collapses adjacent boundaries.
    do {
      edges = Array.from({ length: count + 1 }, (_, i) =>
        i === count ? max : min + range * (i / count),
      );
      if (count === 1 || edges.every((v, i) => i === 0 || v > edges[i - 1])) break;
      count--;
    } while (count > 0);
    const bins = Array.from({ length: count }, (_, i) => ({
      start: edges[i],
      end: edges[i + 1],
      n: 0,
    }));
    let index = 0;
    for (const value of sorted) {
      // Sorted values permit one forward scan; last bin includes max.
      while (index < count - 1 && value >= edges[index + 1]) index++;
      bins[index].n++;
    }
    return {
      n: sorted.length,
      min,
      max,
      q1,
      median,
      q3,
      iqr,
      whiskerLow: inliers[0],
      whiskerHigh: inliers.at(-1),
      outside: sorted.length - inliers.length,
      bins,
    };
  }
  function appendDistribution(details, series, card) {
    const eligible = series.filter((item) => isDailyScalar(item, card));
    if (!eligible.length) return;
    const section = el('details');
    section.append(el('summary', '分布・箱ひげ図・ヒストグラム'));
    section.addEventListener('toggle', () => {
      if (!section.open || section.childElementCount > 1) return;
      const method =
        '四分位数は線形補間。ひげは1.5 IQR以内の実値。階級数は√nの切上げ（最大30、数値境界が重なる場合は縮小）。';
      section.append(el('p', method, 'muted'));
      const output = el('div');
      function paint(index) {
        output.replaceChildren();
        const item = eligible[Number(index)];
        const stat = distributionSummary(item.values.values());
        if (!stat) {
          output.append(el('p', '有効値なし、または数値範囲が計算可能範囲外', 'muted'));
          return;
        }
        output.append(el('p', labelSeries(item)), el('p', 'n=' + stat.n + ' ｜ 単位 ' + item.unit));
        for (const [name, value] of [
          ['最小', stat.min],
          ['第1四分位', stat.q1],
          ['中央値', stat.median],
          ['第3四分位', stat.q3],
          ['最大', stat.max],
          ['IQR', stat.iqr],
        ]) {
          output.append(el('small', name + '：' + fmtNumber(value)));
        }
        const svg = analysisSvg(280, '箱ひげ図とヒストグラム');
        const put = (tag, attrs, value) => svgNode(svg, tag, attrs, value);
        const x = (v) => 65 + 610 * rangeFraction(v, stat.min, stat.max);
        const stroke = { stroke: 'currentColor', 'stroke-width': 2 };
        const low = x(stat.whiskerLow);
        const high = x(stat.whiskerHigh);
        put('line', { x1: low, x2: high, y1: 32, y2: 32, ...stroke });
        for (const v of [stat.whiskerLow, stat.whiskerHigh]) {
          put('line', { x1: x(v), x2: x(v), y1: 18, y2: 46, ...stroke });
        }
        put('rect', {
          x: x(stat.q1),
          y: 12,
          width: Math.max(1, x(stat.q3) - x(stat.q1)),
          height: 40,
          fill: colors[0],
          'fill-opacity': 0.3,
          ...stroke,
        });
        put('line', { x1: x(stat.median), x2: x(stat.median), y1: 12, y2: 52, ...stroke });
        const maxN = Math.max(...stat.bins.map((bin) => bin.n));
        const barW = 610 / stat.bins.length;
        stat.bins.forEach((bin, i) => {
          const h = (135 * bin.n) / maxN;
          const bar = put('rect', {
            x: 65 + i * barW,
            y: 215 - h,
            width: Math.max(1, barW - 1),
            height: h,
            fill: colors[0],
          });
          const interval = fmtNumber(bin.start) + ' ～ ' + fmtNumber(bin.end);
          svgNode(bar, 'title', {}, interval + ' ｜ ' + bin.n + '件');
        });
        put('text', { x: 65, y: 240, fill: 'currentColor' }, fmtNumber(stat.min));
        const end = { x: 675, y: 240, fill: 'currentColor', 'text-anchor': 'end' };
        put('text', end, fmtNumber(stat.max));
        put('text', { x: 12, y: 72, fill: 'currentColor' }, '件数');
        for (const count of new Set([0, Math.ceil(maxN / 2), maxN])) {
          const y = 215 - (135 * count) / maxN;
          put('line', { x1: 65, x2: 675, y1: y, y2: y, stroke: 'currentColor', opacity: 0.22 });
          put('text', { x: 60, y: y + 4, 'text-anchor': 'end', fill: 'currentColor' }, count);
        }
        output.append(svg);
        output.append(el('p', 'ひげ範囲外 ' + stat.outside + '件（元値は除外しません）'));
      }
      const choices = eligible.map((item, i) => [String(i), labelSeries(item)]);
      addSelect(section, '分布の対象系列', choices, '0', paint);
      section.append(output);
      paint('0');
    });
    details.append(section);
  }
  function madCandidates(values, threshold = 3.5) {
    const points = dailyPoints(values);
    if (points.length < 10 || !Number.isFinite(threshold) || threshold <= 0) return null;
    const center = summary(points.map((p) => p.value)).median;
    const divisor = points.some((p) => !Number.isFinite(p.value - center)) ? 2 : 1;
    const deviations = points.map((p) => p.value / divisor - center / divisor);
    const scaledMad = summary(deviations.map(Math.abs)).median;
    const mad = scaledMad * divisor;
    if (!(mad > 0) || !Number.isFinite(mad)) return null;
    const candidates = points
      .map((p, i) => {
        const ratio = deviations[i] / scaledMad;
        const score = Number.isFinite(ratio)
          ? 0.67448975 * ratio
          : (0.67448975 * deviations[i]) / scaledMad;
        return { ...p, score };
      })
      .filter((p) => Math.abs(p.score) > threshold)
      .sort((a, b) => Math.abs(b.score) - Math.abs(a.score) || a.day - b.day);
    return { n: points.length, center, mad, threshold, candidates };
  }
  function appendMadAnalysis(details, series, card) {
    const eligible = series.filter((item) => isDailyScalar(item, card));
    if (!eligible.length) return;
    const section = el('details');
    section.append(el('summary', '外れ値候補（MAD）'));
    section.addEventListener('toggle', () => {
      if (!section.open || section.childElementCount > 1) return;
      section.append(
        el('p', '修正Zスコア：0.67448975 ×（値 − 中央値）÷ MAD。絶対値 > 3.5。', 'muted'),
        el('p', '期間内の分布を基準とする探索的な候補。誤測定・災害とは断定しません。', 'muted'),
      );
      for (const item of eligible) {
        section.append(el('h4', labelSeries(item)));
        const result = madCandidates(item.values);
        if (!result) {
          section.append(el('p', '有効日10日未満、またはMADが0等のため判定保留。', 'muted'));
          continue;
        }
        const info = 'n=' + result.n + ' ｜ 中央値 ' + fmtNumber(result.center);
        section.append(
          el('p', info + ' ｜ MAD ' + fmtNumber(result.mad) + ' ' + item.unit),
          el('p', '外れ値候補 ' + result.candidates.length + '件（上位20件まで表示）'),
        );
        for (const p of result.candidates.slice(0, 20)) {
          const value = p.date + ' ｜ ' + fmtNumber(p.value) + ' ' + item.unit;
          const score = Number.isFinite(p.score) ? fmtNumber(p.score) : '数値の表現範囲外';
          section.append(el('small', value + ' ｜ 修正Z=' + score));
        }
      }
    });
    details.append(section);
  }
  function appendScatter(root, pairs, fit, a, b) {
    if (!fit) return;
    const xs = summary(pairs.map((p) => p.x));
    const ys = summary(pairs.map((p) => p.y));
    const yAt = (value) => {
      const estimate = fit.intercept + fit.slope * value;
      return Number.isFinite(estimate)
        ? estimate
        : (fit.intercept / 2 + (fit.slope / 2) * value) * 2;
    };
    const first = yAt(xs.min);
    const last = yAt(xs.max);
    const showFit = Number.isFinite(first) && Number.isFinite(last);
    const lo = showFit ? Math.min(ys.min, first, last) : ys.min;
    const hi = showFit ? Math.max(ys.max, first, last) : ys.max;
    const x = (v) => 80 + 580 * rangeFraction(v, xs.min, xs.max);
    const y = (v) => 248 - 210 * rangeFraction(v, lo, hi);
    const svg = analysisSvg(300, '散布図と最小二乗回帰直線');
    const put = (tag, attrs, value) => svgNode(svg, tag, attrs, value);
    for (let i = 0; i <= 4; i++) {
      const xv = rangeValue(xs.min, xs.max, i / 4);
      const yv = rangeValue(lo, hi, i / 4);
      const grid = { stroke: 'currentColor', opacity: 0.15 };
      put('line', { x1: x(xv), x2: x(xv), y1: 38, y2: 248, ...grid });
      put('line', { x1: 80, x2: 660, y1: y(yv), y2: y(yv), ...grid });
      const xl = { x: x(xv), y: 267, 'text-anchor': 'middle', fill: 'currentColor' };
      const yl = { x: 74, y: y(yv) + 4, 'text-anchor': 'end', fill: 'currentColor' };
      put('text', xl, fmtNumber(xv));
      put('text', yl, fmtNumber(yv));
    }
    const step = Math.max(1, Math.ceil(pairs.length / 1000));
    for (let i = 0; i < pairs.length; i += step) {
      const p = pairs[i];
      const point = put('circle', {
        cx: x(p.x),
        cy: y(p.y),
        r: 3,
        fill: colors[0],
        opacity: 0.7,
        class: 'nexus-chart-marker',
      });
      svgNode(point, 'title', {}, p.dateA + ' / ' + p.dateB + ' ｜ ' + p.x + ' / ' + p.y);
    }
    if (showFit)
      put('line', {
        x1: x(xs.min),
        x2: x(xs.max),
        y1: y(first),
        y2: y(last),
        stroke: 'currentColor',
        'stroke-dasharray': '6 3',
        'stroke-width': 2,
      });
    put('text', { x: 80, y: 20, fill: 'currentColor' }, 'B：' + b.unit);
    put('text', { x: 660, y: 289, 'text-anchor': 'end', fill: 'currentColor' }, 'A：' + a.unit);
    root.append(svg);
    if (!showFit) root.append(el('small', '回帰直線の端点が数値の表現範囲外です。', 'muted'));
    if (step > 1) root.append(el('small', '点のみ間引き。計算は全対応日を使用。', 'muted'));
  }
  function isDailyScalar(series, card) {
    return (
      !card.forecastHistory &&
      card.period === 'day' &&
      !['clock', 'rose', 'event', 'stack'].includes(card.style) &&
      !/^(°|度|deg|JST 時|JST)$/.test(series.unit)
    );
  }
  function appendDailyAnalysis(details, series, card) {
    const eligible = series.filter((item) => isDailyScalar(item, card));
    if (!eligible.length) return;
    const section = el('details');
    section.append(el('summary', '日別トレンド・最大前日変化'));
    section.addEventListener('toggle', () => {
      if (!section.open || section.childElementCount > 1) return;
      section.append(
        el('p', '最小二乗法の傾き。前日差は連続した2日だけで計算。', 'muted'),
        el('p', '季節調整・有意性検定・異常判定なし。予測値は予測値の分析。', 'muted'),
      );
      for (const item of eligible) {
        const result = dailyTrend(item.values);
        section.append(el('h4', labelSeries(item)));
        if (!result) {
          section.append(el('p', '有効な3日分の値が必要です。', 'muted'));
          continue;
        }
        const slope = result.slope === null ? '数値の表現範囲外' : fmtNumber(result.slope);
        const coverage = fmtNumber(result.coverage * 100);
        section.append(
          el('p', '傾き ' + slope + ' ' + item.unit + '/日 ｜ 有効日 ' + result.n),
          el('small', '最初～最後の観測日：' + (result.span + 1) + '日・充足率 ' + coverage + '%'),
        );
        if (result.largest) {
          const delta =
            result.largest.delta === null ? '数値の表現範囲外' : fmtNumber(result.largest.delta);
          section.append(
            el('p', '最大前日変化：' + result.largest.date + ' ｜ ' + delta + ' ' + item.unit),
          );
        }
      }
    });
    details.append(section);
  }
  const analysisPlots = new WeakMap();
  const crossAnalysisPreferences = 'crossAnalysis';
  const crossMatrixPreferences = 'crossAnalysis.observations';
  const correlationSeriesLimit = 12;
  function crossDomainObservation(series) {
    const row = series.dateMap?.values().next().value;
    const metadata = row?.payload.extra;
    return Boolean(
      row &&
      series.kind === 'OBS' &&
      metricDataKind(row) === 'OBS' &&
      !series.rawValues &&
      series.unit &&
      series.location &&
      series.source &&
      (!metadata?.period_type || metadata.period_type === 'day') &&
      !/^(°|度|deg|JST 時|JST)$/.test(series.unit),
    );
  }
  function crossSeriesLabel(series) {
    const metadata = series.dateMap?.values().next().value?.payload.extra || {};
    const basis = [
      metadata.date_basis,
      metadata.aggregation_timezone,
      metadata.aggregation,
      metadata.aggregation_method,
      metadata.aggregation_window,
      metadata.time_basis,
    ].filter(Boolean);
    return (
      labelSeries(series) +
      ' ｜ ' +
      series.unit +
      ' ｜ ' +
      (basis.join(' / ') || '集計条件の記録なし')
    );
  }
  function appendCrossObservationMatrix(root, list) {
    const candidates = list.filter(crossDomainObservation);
    if (candidates.length < 2) {
      root.append(el('p', '比較には読み込み済みの日別実測が2系列以上必要です。', 'muted'));
      return;
    }
    const saved = new Set(selectedSeriesByCard.get(crossMatrixPreferences) || []);
    const chosen = new Set(
      candidates
        .filter((item) => saved.has(item.key))
        .slice(0, correlationSeriesLimit)
        .map((item) => item.key),
    );
    const options = el('div');
    options.style.cssText = 'max-height:220px;overflow:auto;overflow-wrap:anywhere';
    const status = el('p', '', 'muted');
    status.setAttribute('role', 'status');
    const matrix = el('div');
    const controls = candidates.map((item) => {
      const label = el('label');
      label.style.display = 'block';
      const input = el('input');
      input.type = 'checkbox';
      input.onchange = () => {
        if (input.checked && chosen.size < correlationSeriesLimit) chosen.add(item.key);
        if (!input.checked) chosen.delete(item.key);
        persistSeriesPreferences(crossMatrixPreferences, chosen);
        paint();
      };
      label.append(input, document.createTextNode(' ' + crossSeriesLabel(item)));
      options.append(label);
      return [input, item];
    });
    function paint() {
      for (const [input, item] of controls) {
        input.checked = chosen.has(item.key);
        input.disabled = chosen.size >= correlationSeriesLimit && !input.checked;
      }
      status.textContent = '選択 ' + chosen.size + ' / ' + correlationSeriesLimit;
      matrix.replaceChildren();
      if (chosen.size >= 2) {
        drawCorrelationMatrix(
          matrix,
          candidates.filter((item) => chosen.has(item.key)),
          crossSeriesLabel,
        );
      }
    }
    root.append(
      el('p', '日付ラベルが一致する実測値を比較。観測・集計時刻の一致は保証しません。', 'muted'),
      options,
      status,
      matrix,
    );
    paint();
  }
  function appendCrossAnalysis(root) {
    const section = el('details');
    section.append(el('summary', '分野横断・時間差相関（読み込み済み系列）'));
    const refresh = el('button', '比較候補を更新');
    refresh.type = 'button';
    const area = el('div');
    const controls = el('div');
    const saved = () => selectedSeriesByCard.get(crossAnalysisPreferences) || [];
    let method = saved()[0] === 'matrix' ? 'matrix' : 'lag';
    addSelect(
      controls,
      '相関分析の方法',
      [
        ['lag', '時間差相関'],
        ['matrix', '日別実測の相関行列'],
      ],
      method,
      (value) => {
        method = value;
        persistSeriesPreferences(crossAnalysisPreferences, [method, ...saved().slice(1)]);
        populate();
      },
    );
    controls.append(refresh);
    section.append(
      el('p', '読み込み後に候補を更新。同じ保存種別の日別数値を比較。', 'muted'),
      controls,
      area,
    );
    function populate() {
      area.replaceChildren();
      const candidates = new Map();
      for (const plot of root.querySelectorAll('svg.world500-interactive-plot')) {
        for (const item of analysisPlots.get(plot) || []) {
          if (candidates.size >= 200) break;
          if (!candidates.has(item.key)) candidates.set(item.key, item);
        }
      }
      const list = [...candidates.values()];
      if (method === 'matrix') {
        appendCrossObservationMatrix(area, list);
        return;
      }
      if (list.length < 2) {
        area.append(el('p', '比較には読み込み済みの2系列以上が必要です。', 'muted'));
        return;
      }
      const items = list.map((item, i) => [String(i), labelSeries(item) + ' ｜ ' + item.unit]);
      const [, savedA, savedB, savedLag] = saved();
      function restoredIndex(key, fallback) {
        const index = list.findIndex((item) => item.key === key);
        return index < 0 ? fallback : String(index);
      }
      let ai = restoredIndex(savedA, '0');
      let bi = restoredIndex(savedB, '1');
      const offsets = Array.from({ length: 61 }, (_, i) => [String(i - 30), String(i - 30) + '日']);
      let lag = offsets.some(([value]) => value === savedLag) ? savedLag : '0';
      function savePair() {
        persistSeriesPreferences(crossAnalysisPreferences, [
          method,
          list[Number(ai)].key,
          bi === '' ? '' : list[Number(bi)].key,
          lag,
        ]);
      }
      const output = el('p');
      output.setAttribute('role', 'status');
      const availability = el('p', '', 'muted');
      const scatter = el('div');
      const lagGraph = el('div');
      const lagButton = el('button', '時間差相関グラフを計算');
      lagButton.type = 'button';
      let results = [];
      function assess(a, b) {
        if (a === b) return { reason: '同一系列' };
        if (JSON.parse(a.key)[3] !== JSON.parse(b.key)[3]) return { reason: '保存種別が異なる' };
        const pairs = pairedDays(a.values, b.values, Number(lag));
        const n = pairs.length;
        if (n < 3) return { reason: '共通標本不足', n };
        if (pairs.every((p) => p.x === pairs[0].x) || pairs.every((p) => p.y === pairs[0].y)) {
          return { reason: '定数系列', n };
        }
        const fit = pairRegression(pairs);
        return fit ? { fit, n } : { reason: '数値計算条件を満たさない', n };
      }
      function updateCandidates() {
        const a = list[Number(ai)];
        results = list.map((b) => assess(a, b));
        selectB.querySelector('[data-empty-candidate]')?.remove();
        let valid = 0;
        for (const [i, option] of Array.from(selectB.options).entries()) {
          const result = results[i];
          option.disabled = !result.fit;
          if (result.fit) valid++;
          option.textContent =
            items[i][1] +
            (result.fit
              ? '【比較可能・n=' + result.n + '】'
              : '【' + result.reason + (result.n === undefined ? '' : '・n=' + result.n) + '】');
        }
        if (bi === '' || !results[Number(bi)]?.fit) {
          const index = results.findIndex((result) => result.fit);
          bi = index < 0 ? '' : String(index);
        }
        if (!valid) {
          const placeholder = new Option('比較可能な系列なし', '');
          placeholder.dataset.emptyCandidate = 'true';
          selectB.prepend(placeholder);
        }
        selectB.value = bi;
        const total = list.length - 1;
        availability.textContent = `現在のA系列・時間差で比較可能：${valid} / ${total}系列（Aを除く）`;
        calculate();
      }
      function calculate() {
        scatter.replaceChildren();
        lagGraph.replaceChildren();
        lagButton.disabled = true;
        const result = bi === '' ? null : results[Number(bi)];
        output.classList.toggle('world500-analysis-warning', !result?.fit);
        if (!result?.fit) {
          const reasons = [...new Set(results.map((item) => item.reason))].filter(
            (reason) => reason && reason !== '同一系列',
          );
          const reason = reasons.join('・');
          output.textContent = `算出不可：${reason}。A系列・時間差を変更してください。`;
          return;
        }
        const a = list[Number(ai)];
        const b = list[Number(bi)];
        const { fit } = result;
        const pairs = pairedDays(a.values, b.values, Number(lag));
        const kindA = JSON.parse(a.key)[3];
        output.textContent = `r = ${fit.r.toFixed(3)} ｜ n = ${result.n} ｜ ${kindA} ｜ 相関は因果関係を示しません。`;
        const rank = rankCorrelation(pairs);
        const rho = rank ? rank.r.toFixed(3) : '算出不可';
        scatter.append(el('p', 'Spearman ρ = ' + rho + '（同順位は平均順位）'));
        lagButton.disabled = false;
        const sign = fit.slope < 0 ? ' − ' : ' + ';
        const coefficient = fmtNumber(Math.abs(fit.slope));
        const formula = 'B = ' + fmtNumber(fit.intercept) + sign + coefficient + ' × A';
        scatter.append(
          el('p', '最小二乗回帰（切片あり）：' + formula),
          el('p', 'R² = ' + fit.r2.toFixed(3) + ' ｜ RMSE = ' + fmtNumber(fit.rmse) + ' ' + b.unit),
          el('small', 'A：' + labelSeries(a) + ' ｜ B：' + labelSeries(b), 'muted'),
          el('small', '説明的な当てはめ。予測・因果・有意性を保証しません。', 'muted'),
        );
        appendScatter(scatter, pairs, fit, a, b);
      }
      addSelect(area, '比較系列A', items, ai, (value) => {
        ai = value;
        updateCandidates();
        savePair();
      });
      const selectB = addSelect(area, '比較系列B', items, bi, (value) => {
        bi = value;
        calculate();
        savePair();
      });
      addSelect(area, '時間差（Bの日付－Aの日付）', offsets, lag, (value) => {
        lag = value;
        updateCandidates();
        savePair();
      });
      const note = el('small', '最大200系列。欠測補完なし・対応日3日以上。', 'muted');
      lagButton.onclick = () => {
        lagGraph.replaceChildren();
        const a = list[Number(ai)];
        const b = list[Number(bi)];
        if (bi === '' || !results[Number(bi)]?.fit) return;
        const warning = '時間差ごとに標本数が異なります。最大相関を因果と解釈しないでください。';
        lagGraph.append(el('p', warning, 'muted'));
        appendLagProfile(lagGraph, lagProfile(a.values, b.values));
      };
      area.append(availability, output, scatter, lagButton, lagGraph, note);
      updateCandidates();
    }
    refresh.onclick = populate;
    section.addEventListener('toggle', () => {
      if (section.open) populate();
    });
    root.append(section);
  }
  function correlationMatrix(series) {
    const selected = series.slice(0, correlationSeriesLimit);
    return selected.map((a) =>
      selected.map((b) => {
        const count = [...a.values].filter(([d, x]) => {
          return Number.isFinite(x) && Number.isFinite(b.values.get(d));
        }).length;
        const result = correlation(a.values, b.values);
        const r = result && Number.isFinite(result.r) ? Math.max(-1, Math.min(1, result.r)) : null;
        return { n: count, r };
      }),
    );
  }
  function appendCorrelationMatrix(details, series, card) {
    if (['clock', 'rose', 'event'].includes(card.style)) return;
    const eligible = series.filter((s) => !/^(°|度|deg|JST 時)$/.test(s.unit));
    if (eligible.length < 2) return;
    const section = el('details');
    section.append(el('summary', '系列間相関行列'));
    section.addEventListener('toggle', () => {
      if (!section.open || section.childElementCount > 1) return;
      if (eligible.length > correlationSeriesLimit) {
        section.append(el('p', '先頭12系列を表示。', 'muted'));
      }
      drawCorrelationMatrix(section, eligible.slice(0, correlationSeriesLimit));
    });
    details.append(section);
  }
  function drawCorrelationMatrix(section, selected, seriesLabel = labelSeries) {
    const matrix = correlationMatrix(selected);
    section.append(el('p', 'Pearson r：共通日だけで計算。因果関係を示しません。', 'muted'));
    section.append(el('p', '灰色：算出不可（3日未満または定数系列）。', 'muted'));
    selected.forEach((s, i) => {
      section.append(el('p', String(i + 1) + '：' + seriesLabel(s), 'muted'));
    });
    const wrap = el('div');
    wrap.style.overflowX = 'auto';
    const table = el('table');
    const head = el('tr');
    head.append(el('th', 'r'));
    selected.forEach((s, i) => {
      const th = el('th', String(i + 1));
      th.scope = 'col';
      th.title = seriesLabel(s);
      head.append(th);
    });
    const thead = el('thead');
    thead.append(head);
    table.append(thead);
    const tbody = el('tbody');
    matrix.forEach((row, i) => {
      const tr = el('tr');
      const th = el('th', String(i + 1));
      th.scope = 'row';
      tr.append(th);
      row.forEach(({ n, r }, j) => {
        const td = el('td');
        const coefficient = r === null ? '—' : r.toFixed(2);
        const button = el('button', coefficient + ' / ' + n);
        button.type = 'button';
        button.style.whiteSpace = 'nowrap';
        button.style.color = '#111827';
        const opacity = r === null ? 0 : Math.abs(r) * 0.65;
        const rgb = r < 0 ? '59,130,246' : '239,68,68';
        button.style.background =
          r === null
            ? '#d1d5db'
            : 'linear-gradient(rgba(' +
              rgb +
              ',' +
              opacity +
              '),rgba(' +
              rgb +
              ',' +
              opacity +
              ')),#fff';
        const label = seriesLabel(selected[i]) + ' × ' + seriesLabel(selected[j]);
        button.title = label + '：r=' + coefficient + '、共通日 n=' + n;
        button.setAttribute('aria-label', button.title);
        button.addEventListener('click', () => {
          readout.textContent = button.title;
        });
        td.append(button);
        tr.append(td);
      });
      tbody.append(tr);
    });
    const readout = el('p', 'セルを選択すると系列名と共通日数を表示します。', 'muted');
    table.append(tbody);
    wrap.append(table);
    section.append(wrap, readout);
  }
  // Readable numeric ticks, preserving all finite values and zero for magnitude bars.
  function niceAxisStep(span, integerCounts) {
    const target = span / 4;
    if (target === 0 && span > 0 && !integerCounts) return Number.MIN_VALUE;
    if (!Number.isFinite(target) || target <= 0) return 1;
    const power = 10 ** Math.floor(Math.log10(target));
    const scale = target / power;
    const factor = [1, 2, 2.5, 5, 10].find((value) => value >= scale) || 10;
    const step = factor * power;
    return integerCounts ? Math.max(1, Math.ceil(step)) : step || target;
  }
  function seriesExtent(series) {
    let min = Infinity;
    let max = -Infinity;
    for (const item of series) {
      for (const value of item.values.values()) {
        if (!Number.isFinite(value)) continue;
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
    return min <= max ? { min, max } : null;
  }
  function bounds(series, fixed, style) {
    const a = seriesExtent(series);
    if (!a) return { lo: 0, hi: 1, overflow: false };
    const integerCounts = series.some((item) => item.unit === '件');
    const zeroBase = style === 'bar' || style === 'stack' || integerCounts;
    let min = zeroBase ? Math.min(0, a.min) : a.min,
      max = zeroBase ? Math.max(0, a.max) : a.max;
    if (fixed) return { lo: fixed[0], hi: fixed[1], overflow: min < fixed[0] || max > fixed[1] };
    if (min === 0 && max === 0 && zeroBase)
      return { lo: 0, hi: 1, step: integerCounts ? 1 : 0.25, overflow: false };
    const span = max - min || (max === 0 ? 1 : Math.max(Math.abs(max) * 0.02, Number.MIN_VALUE));
    if (!Number.isFinite(span)) return { lo: min, hi: max, overflow: false };
    const pad = Math.max(Number.MIN_VALUE, span * 0.08);
    if (!zeroBase || min < 0) min = Math.max(-Number.MAX_VALUE, min - pad);
    if (!zeroBase || max > 0) max = Math.min(Number.MAX_VALUE, max + pad);
    const step = niceAxisStep(max - min, integerCounts);
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    // Degenerate floating-point ranges must not produce a zero-width or nonfinite axis.
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > min || hi < max || hi <= lo)
      return { lo: min, hi: max, overflow: false };
    return { lo: lo || 0, hi: hi || 0, step, overflow: false };
  }
  function clockBounds(series, fixed) {
    if (fixed) return bounds(series, fixed, 'line');
    const a = seriesExtent(series);
    if (!a) return { lo: 0, hi: 24, step: 6, overflow: false };
    const min = Math.round(a.min * 60);
    const max = Math.round(a.max * 60);
    const pad = Math.max(1, Math.ceil((max - min) * 0.08));
    const target = (max - min + 2 * pad) / 4;
    const steps = [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 240, 360];
    const step = steps.find((value) => value >= target) || 360;
    const lo = Math.max(0, Math.floor((min - pad) / step) * step);
    const hi = Math.min(1440, Math.ceil((max + pad) / step) * step);
    return { lo: lo / 60, hi: hi / 60, step: step / 60, overflow: false };
  }
  function clockTickLabel(value) {
    const minutes = Math.round(value * 60);
    const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
    const remainder = String(minutes % 60).padStart(2, '0');
    return hours + ':' + remainder;
  }
  function axisTickLabel(value, step) {
    if (Math.abs(value) >= 1e9 || (Math.abs(value) > 0 && Math.abs(step) < 1e-6)) {
      const rounded = Number(value.toPrecision(12));
      return (Number.isFinite(rounded) ? rounded : value).toExponential();
    }
    const rounded = Number(value.toPrecision(12));
    return rounded.toLocaleString('ja-JP', { maximumFractionDigits: 12 });
  }
  function rangeFraction(value, lo, hi) {
    if (hi === lo) return 0.5;
    const span = hi - lo;
    return Number.isFinite(span) ? (value - lo) / span : (value / 2 - lo / 2) / (hi / 2 - lo / 2);
  }
  function rangeValue(lo, hi, fraction) {
    if (fraction === 0) return lo;
    if (fraction === 1) return hi;
    const span = hi - lo;
    return Number.isFinite(span) ? lo + span * fraction : lo * (1 - fraction) + hi * fraction;
  }
  function axisStep({ lo, hi }, count) {
    const span = hi - lo;
    return Number.isFinite(span) ? span / count : hi / count - lo / count;
  }
  function chartAxisTicks(axis, clock = false) {
    const count = axis.step ? Math.max(1, Math.min(10, Math.round(axisStep(axis, axis.step)))) : 4;
    const step = axisStep(axis, count);
    const hasZero = !clock && axis.lo <= 0 && axis.hi >= 0;
    const ticks = [];
    for (let index = 0; index <= count; index++) {
      const raw = rangeValue(axis.lo, axis.hi, index / count);
      const zero =
        hasZero && (raw === 0 || (index > 0 && index < count && Math.abs(raw) <= step * 1e-10));
      const value = zero ? 0 : raw;
      if (ticks.length && value <= ticks.at(-1).value) continue;
      ticks.push({
        value,
        zero,
        label: clock ? clockTickLabel(value) : axisTickLabel(value, step),
      });
    }
    if (!clock && new Set(ticks.map((tick) => tick.label)).size !== ticks.length)
      for (const tick of ticks) tick.label = tick.zero ? '0' : tick.value.toExponential();
    return ticks;
  }
  function chartAxisLeft(ticks) {
    // Allow for the largest axis font (16 SVG units) without a DOM measurement.
    return Math.max(72, ...ticks.map((tick) => 14 + tick.label.length * 11));
  }
  function canStack(series) {
    if (
      series.length < 2 ||
      new Set(series.map((s) => s.id)).size !== series.length ||
      new Set(
        series.map((s) =>
          JSON.stringify([s.source, s.location, s.unit, s.model, s.snapshot, s.context]),
        ),
      ).size !== 1
    )
      return false;
    const dates = [...series[0].values.keys()].sort();
    return (
      dates.length > 0 &&
      dates.every((d, i) => !i || Date.parse(d) - Date.parse(dates[i - 1]) === 86400000) &&
      series.every(
        (s) =>
          s.values.size === dates.length &&
          dates.every((d) => {
            const value = s.values.get(d);
            return Number.isFinite(value) && value >= 0;
          }),
      )
    );
  }
  function stackTotals(series) {
    const totals = new Map();
    for (const date of series[0].values.keys()) {
      const total = series.reduce((sum, item) => sum + item.values.get(date), 0);
      if (!Number.isFinite(total)) return null;
      totals.set(date, total);
    }
    return totals;
  }
  const cache = new Map(),
    axisMemory = new Map(),
    customAxes = new Map();
  let pending = 0,
    queue = [],
    generation = 0,
    observer = null,
    generationController = null;
  function limited(task, token) {
    return new Promise((resolve, reject) => {
      queue.push({ task, token, resolve, reject });
      pump();
    });
  }
  function pump() {
    while (pending < 2 && queue.length) {
      const job = queue.shift();
      if (job.token !== generation) {
        job.reject(Error('cancelled'));
        continue;
      }
      pending++;
      generationController ||= new AbortController();
      const signal = generationController.signal;
      Promise.resolve()
        .then(() => {
          if (signal.aborted) throw signal.reason;
          return job.task(signal);
        })
        .then(job.resolve, job.reject)
        .finally(() => {
          pending--;
          pump();
        });
    }
  }
  function cached(key, task, token, force = false) {
    const old = cache.get(key);
    if (!force && old && (old.settled || old.token === token) && Date.now() - old.at < 120000)
      return old.promise;
    const entry = { at: Date.now(), token, settled: false, promise: limited(task, token) };
    cache.set(key, entry);
    entry.promise.then(
      () => {
        entry.settled = true;
      },
      () => {},
    );
    while (cache.size > 24) cache.delete(cache.keys().next().value);
    entry.promise.catch(() => {
      if (cache.get(key) === entry) cache.delete(key);
    });
    return entry.promise;
  }
  function params(card, kind, start, end) {
    return {
      metric_id: 'in.(' + card.metrics.map((m) => m.id).join(',') + ')',
      ...(kind === 'AUTO' ? {} : { data_type: 'eq.' + kind }),
      local_date: 'gte.' + start,
      and: '(local_date.lte.' + end + ')',
    };
  }
  async function discover(card, kind, start, end, c, token, force = false) {
    const p = params(card, kind, start, end);
    // Metadata only, bounded sample. Explicitly label sampling and offer manual exact-ID selection.
    return cached(
      JSON.stringify(['locations', c.root, c.key, p]),
      (signal) =>
        req(
          'world500_records',
          {
            ...p,
            select: 'metric_id,location_id,source_id,local_date,data_type',
            order: 'local_date.desc,record_id.asc',
            limit: 200,
          },
          c,
          signal,
        ),
      token,
      force,
    );
  }
  async function records(card, kind, start, end, c, location, token, force) {
    const locationFilter = Array.isArray(location)
      ? 'in.(' + location.map((x) => JSON.stringify(x)).join(',') + ')'
      : 'eq.' + location;
    const p = { ...params(card, kind, start, end), location_id: locationFilter };
    return cached(
      JSON.stringify(['records', c.root, c.key, p]),
      async (signal) => {
        const ticket = sharedHistory?.use(c);
        const result = [];
        for (let offset = 0; offset < 6000; offset += 500) {
          if (token !== generation) throw Error('cancelled');
          const rows = await req(
            'world500_records',
            {
              ...p,
              select:
                'record_id,metric_id,local_date,data_type,source_id,location_id,revision,payload',
              order: 'record_id.asc',
              limit: 500,
              offset,
            },
            c,
            signal,
          );
          result.push(...rows);
          if (rows.length < 500) {
            if (sharedHistory && isHistorical(end) && !signal.aborted && token === generation) {
              sharedHistory.remember(
                ticket,
                {
                  start,
                  end,
                  kind,
                  metrics: card.metrics.map((m) => m.id),
                  locations: Array.isArray(location) ? location : [location],
                },
                result,
              );
            }
            return result;
          }
        }
        throw Error('6,000行の取得上限。期間または項目を絞ってください。');
      },
      token,
      force,
    );
  }
  function fmtNumber(n) {
    if (!Number.isFinite(n)) return '数値の表現範囲外';
    return Math.abs(n) >= 100000 || (Math.abs(n) > 0 && Math.abs(n) < 0.001)
      ? n.toExponential(4)
      : Number(n.toPrecision(5)).toLocaleString('ja-JP', { maximumSignificantDigits: 5 });
  }
  function formatSeriesValue(value, unit) {
    if (!Number.isFinite(value)) return '欠測・未取得';
    return fmtNumber(value) + (unit ? ' ' + unit : '');
  }
  function formatEventValue(payload) {
    const text = typeof payload.value_text === 'string' ? payload.value_text.trim() : '';
    const numeric = Number.isFinite(payload.value_numeric) ? String(payload.value_numeric) : '';
    const value = text || numeric;
    if (!value) return '欠測・未取得';
    const unit = payload.canonical_unit || '';
    return unit && !value.endsWith(' ' + unit) ? value + ' ' + unit : value;
  }
  function astroSharedMetric(id) {
    const ids = ['AST.15', 'AST.16', 'AST.23', 'AST.24', 'AST.25', 'AST.26', 'AST.27', 'AST.28'];
    return ids.includes(id);
  }
  function preferSharedAstroRows(rows) {
    const keys = new Set(
      rows.filter(isSharedAstroRow).map((r) => JSON.stringify([r.metric_id, r.local_date])),
    );
    return rows.filter((r) => {
      if (isSharedAstroRow(r)) return true;
      const key = JSON.stringify([r.metric_id, r.local_date]);
      return r.data_type !== 'CALC' || !keys.has(key);
    });
  }
  function isSharedAstroRow(row) {
    return (
      astroSharedMetric(row.metric_id) &&
      row.location_id === 'astro-common:jst' &&
      row.data_type === 'CALC' &&
      row.payload?.extra?.spatial_scope === 'common_jst'
    );
  }
  function preferredAstroLocations(card, kind, candidates, selected) {
    if (card.category !== 'AST' || !Array.isArray(selected)) return null;
    const result = new Set();
    if (kind === 'CALC' && card.metrics.some((metric) => astroSharedMetric(metric.id))) {
      result.add('astro-common:jst');
    }
    if (card.metrics.some((metric) => metric.id !== 'AST.30')) {
      for (const id of selected) {
        if (id === 'tsukamoto-model-grid') {
          for (const candidate of candidates) {
            if (candidate.startsWith('tsukamoto-grid:')) result.add(candidate);
          }
        } else if (typeof id === 'string' && id) {
          result.add(id);
        }
      }
    }
    if (kind === 'CALC' && card.metrics.some((metric) => metric.id === 'AST.30')) {
      result.add('meteor_calendar511');
    }
    return [...result];
  }
  function displayLocation(id, name = '') {
    if (typeof id === 'string' && id.startsWith('tsukamoto-grid:')) {
      const coordinates = id.slice('tsukamoto-grid:'.length).split(',').map(Number);
      const standard =
        coordinates.length === 2 && coordinates[0] === 34.75 && coordinates[1] === 135.5;
      const suffix =
        coordinates.length === 2 && coordinates.every(Number.isFinite) && !standard
          ? ' ' + coordinates.map((v) => v.toFixed(4)).join(', ')
          : '';
      return '大阪・塚本周辺（モデル格子）' + suffix;
    }
    if (id === 'astro-common:jst') return '日本標準時共通（地点によらない暦計算）';
    if (id?.startsWith('naoj-astro:') && name && name !== id) {
      return name.replace(/（標高\s*0\s*m）/g, '');
    }
    if (name && /^cpc-(ao|aao|nao|pna)$/.test(id)) {
      return name + '（' + id.slice(4).toUpperCase() + '）';
    }
    if (name && name !== id) return name;
    return id ? '地点名未確認（' + id + '）' : '地点不明';
  }
  function duplicateSeriesIds(series) {
    const seen = new Set();
    const duplicates = new Set();
    for (const item of series) {
      const id = item.id;
      // The original comparison used strict equality, so NaN never matches.
      if (Number.isNaN(id)) continue;
      if (seen.has(id)) duplicates.add(id);
      else seen.add(id);
    }
    return duplicates;
  }
  function labelSeries(s) {
    return (
      (byId.get(s.id)?.name || s.id) +
      ' ｜ ' +
      (sources?.[s.source]?.[0] || s.source || '出典不明') +
      (s.model ? ' ｜ ' + s.model : '') +
      ' ｜ ' +
      (s.locationName || displayLocation(s.location))
    );
  }
  function analysisSvg(height, label) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 740 ' + height);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.classList.add('nexus-chart-surface');
    svg.style.cssText = 'width:100%;height:auto;display:block;min-height:0';
    return svg;
  }
  function svgNode(svg, tag, attrs, text) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    svg.append(n);
    return n;
  }
  // Pure, deterministic chart commentary. No model, network, or causal inference.
  function factComment(series, card, start, end) {
    const candidates = series
      .map((s) => ({
        s,
        points: [...s.values]
          .filter(([date, value]) => date >= start && date <= end && Number.isFinite(value))
          .sort((a, b) => a[0].localeCompare(b[0])),
      }))
      .filter((x) => x.points.length);
    if (!candidates.length) return '有効な数値がないため、変化を判断できません。';
    const { s, points } = candidates[0];
    const name = byId.get(s.id)?.name || s.id;
    const label =
      name +
      '（' +
      (s.locationName || s.location || '地点不明') +
      '・' +
      (sources?.[s.source]?.[0] || s.source || '出典不明') +
      '）';
    const unit = s.unit || '';
    const prefix = candidates.length > 1 ? '表示' + candidates.length + '系列のうち、' : '';
    if (card.style === 'rose' || (unit === '°' && /風向|波向|海流方向/.test(name))) {
      const directions = [
        '北',
        '北北東',
        '北東',
        '東北東',
        '東',
        '東南東',
        '南東',
        '南南東',
        '南',
        '南南西',
        '南西',
        '西南西',
        '西',
        '西北西',
        '北西',
        '北北西',
      ];
      const count = Array(16).fill(0);
      let n = 0;
      for (const [, value] of points)
        if (value >= 0 && value <= 360) {
          count[Math.round(value / 22.5) % 16]++;
          n++;
        }
      if (!n) return label + '：有効な方位値がありません。';
      const max = Math.max(...count);
      const leaders = directions.filter((_, i) => count[i] === max);
      return (
        prefix +
        label +
        '：' +
        (leaders.length > 3 ? '最多方位が複数に分散' : leaders.join('・') + 'が最多') +
        '（' +
        max +
        '/' +
        n +
        '件）。'
      );
    }
    if (card.style === 'clock')
      return (
        prefix +
        label +
        '：' +
        points.length +
        '日の時刻を表示。日付をまたぐ変化は記録で確認してください。'
      );
    if (points.length < 2)
      return (
        prefix +
        label +
        '：有効値は' +
        points.length +
        '件のみ（' +
        points[0][0] +
        '、' +
        fmtNumber(points[0][1]) +
        ' ' +
        unit +
        '）。傾向判断には追加データが必要です。'
      );
    const first = points[0],
      last = points.at(-1),
      change = last[1] - first[1];
    const max = points.reduce((a, b) => (b[1] > a[1] ? b : a));
    const min = points.reduce((a, b) => (b[1] < a[1] ? b : a));
    const validDays =
      card.period === 'day'
        ? Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
        : null;
    const coverage =
      validDays && points.length < validDays
        ? '、対象' + validDays + '日のうち' + points.length + '日'
        : '、有効' + points.length + '件';
    if (change === 0 && max[1] === min[1])
      return (
        prefix +
        label +
        '：保存値はすべて' +
        fmtNumber(first[1]) +
        ' ' +
        unit +
        '（' +
        points.length +
        '件）。'
      );
    return (
      prefix +
      label +
      '：' +
      first[0] +
      'から' +
      last[0] +
      'の保存値は' +
      fmtNumber(first[1]) +
      '→' +
      fmtNumber(last[1]) +
      ' ' +
      unit +
      '（差 ' +
      (change > 0 && Number.isFinite(change) ? '+' : '') +
      fmtNumber(change) +
      '、最大 ' +
      fmtNumber(max[1]) +
      ' ' +
      unit +
      ' ' +
      max[0] +
      coverage +
      '）。'
    );
  }
  // Heuristic screening of the displayed period, not a climatological or safety standard.
  function commentThreshold(s, name, points) {
    const unit = s.unit;
    if (unit === '℃') return 2;
    if (unit === 'K') return 3;
    if (unit === 'pt' || (/利回り/.test(name) && unit === '%')) return 0.25;
    // Cloud cover fluctuates naturally by tens of percentage points from day to day.
    // This is an attention filter, not a climatological anomaly or safety threshold.
    if (unit === '%' && /雲量/.test(name)) return 35;
    if (unit === '%') return 5;
    if (unit === 'hPa') return 4;
    if (unit === 'm/s') return 3;
    if (unit === 'km/s') return 100;
    if (unit === 'mm' && /降水|雨量|水収支/.test(name)) return 5;
    if (unit === 'Kp') return 1;
    if (unit === 'M') return 0.5;
    if (unit === '基準日100') return 3;
    if (unit === 'MW')
      return Math.max(200, Math.abs(summary(points.map((p) => p[1])).median) * 0.05);
    if (unit === '件' || unit === '個') return 1;
    if (unit === 'μg/m³') return 5;
    // No guessed physical threshold for unknown units, flags, clocks or arbitrary indices.
    if (!unit || /^(未設定|無次元|指数|JST|WMO|class|G|S|R|震度|地名|節気|°)$/.test(unit))
      return null;
    const scale = Math.abs(summary(points.map((p) => p[1])).median);
    return scale > 0 ? scale * 0.05 : null;
  }
  function possibleInfluence(id, name, change) {
    const family = id.split('.')[0];
    if (family === 'WX' || family === 'UP' || family === 'GLB') {
      if (/気温|体感|露点|湿球|温位|層厚/.test(name))
        return change < 0
          ? '寒気移流・日射減少などの影響が候補。風向と雲量、高層気温を照合したい。'
          : '暖気移流・日射増加などの影響が候補。風向と雲量、高層気温を照合したい。';
      if (/気圧/.test(name)) return '高低気圧の移動などが候補。気圧配置と風向の照合が必要。';
      if (/降水|雨量|雪|水収支|可降水量/.test(name))
        return '前線・低気圧・水蒸気流入などが候補。気圧配置と雲・降水の分布を確認したい。';
      if (/雲量/.test(name))
        return '気圧配置や湿潤層の変化が候補。雲量・日射・気圧配置を照合したい。';
      if (/湿度|水蒸気/.test(name))
        return '気温変化や水蒸気の移流が候補。露点・風向と合わせて確認したい。';
      if (/風|渦度/.test(name)) return '気圧傾度や大気循環の変化が候補。気圧・高層風を確認したい。';
      if (/CAPE|CIN|安定|凝結|気温減率/.test(name))
        return '下層の温湿度や上層寒気の影響が候補。鉛直温湿度を確認したい。';
      return '雲量・日射・気圧配置などの関連データを確認したい。';
    }
    if (family === 'AIR')
      return '排出量・風による輸送・大気の拡散や降雨の影響が候補。風向風速と測定地点を照合したい。';
    if (family === 'PWR')
      return '気温・曜日・発電設備の運用などが候補。需要・供給・電源構成の内訳を確認したい。';
    if (family === 'SW')
      return '太陽活動や太陽風・惑星間磁場の変化が候補。フレア記録・Bz・Kpを照合したい。';
    if (family === 'SEA')
      return /潮位|潮汐|海面高度/.test(name)
        ? '天文潮汐・気圧・風の影響が候補。推算潮位と実測潮位を照合したい。'
        : '風・うねり・海流や季節変化が候補。周辺海域の記録を確認したい。';
    if (family === 'RIV' || family === 'WAT')
      return '流域降水・貯留・取水や放流の影響が候補。雨量と流域の水管理記録を確認したい。';
    if (family === 'EQ')
      return '地震活動の集中や観測・集計条件の影響が候補。震源の時空間分布を確認したい。';
    if (family === 'FIN')
      return '金利差・経済指標・需給・市場心理などが候補。発表時刻と関連市場を照合したい。';
    if (family === 'AST')
      return '地球の公転・自転や月の軌道による周期変化が候補。暦と計算条件を確認したい。';
    if (family === 'SOIL' || family === 'AGR')
      return '気温・降水・日射・土地利用の変化が候補。季節と管理条件を確認したい。';
    if (family === 'SOL' || family === 'WND')
      return '気象条件や季節・日射角度の影響が候補。雲量・風況と観測条件を確認したい。';
    if (family === 'GHG' || family === 'ENV')
      return '排出・吸収・輸送や集計条件の影響が候補。原典と関連する長期統計を確認したい。';
    if (family === 'BIO')
      return '季節・積算温度・観測条件の影響が候補。地点と過去の季節記録を確認したい。';
    if (family === 'CLM') return '大規模な大気循環・海洋変動との関係を確認したい。';
    return '制度・人口・経済活動・集計定義などの変化を、原典と関連統計で確認したい。';
  }
  function observationComment(series, card, start, end, structured = false) {
    if (!series.length || card.style === 'rose' || card.style === 'clock' || card.style === 'event')
      return factComment(series, card, start, end);
    const evaluations = [];
    let incomplete = 0;
    const expected =
      card.period === 'day'
        ? Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
        : null;
    for (const s of series) {
      const points = [...s.values]
        .filter(([date, value]) => date >= start && date <= end && Number.isFinite(value))
        .sort((a, b) => a[0].localeCompare(b[0]));
      const name = byId.get(s.id)?.name || s.id;
      const threshold = points.length ? commentThreshold(s, name, points) : null;
      // A quiet verdict requires a well-covered daily window; long-period data need a different baseline.
      const adequate =
        card.period === 'day' &&
        Number.isFinite(expected) &&
        expected >= 5 &&
        points.length >= Math.max(5, Math.ceil(expected * 0.8));
      const circular = s.unit === '°';
      if (!adequate || !threshold || circular) incomplete++;
      if (points.length < 2 || !threshold || circular) continue;
      const first = points[0],
        last = points.at(-1);
      const max = points.reduce((a, b) => (b[1] > a[1] ? b : a));
      const min = points.reduce((a, b) => (b[1] < a[1] ? b : a));
      const range = max[1] - min[1];
      let jump = null;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i];
        const consecutive =
          card.period === 'day' && Date.parse(b[0]) - Date.parse(a[0]) === 86400000;
        if (consecutive && (!jump || Math.abs(b[1] - a[1]) > Math.abs(jump[1][1] - jump[0][1])))
          jump = [a, b];
      }
      const overall = last[1] - first[1];
      const jumpSize = jump ? jump[1][1] - jump[0][1] : 0;
      const score = Math.max(Math.abs(overall), Math.abs(jumpSize), range / 2) / threshold;
      const nonzeroCount =
        /地震数|発生数|フレア数|件数/.test(name) &&
        points.some((p) => p[1] > 0) &&
        points.every((p) => p[1] === first[1]);
      let dataType = '';
      try {
        const identity = JSON.parse(s.key);
        if (
          Array.isArray(identity) &&
          identity.length === 32 &&
          identity[0] === s.id &&
          identity[1] === s.source &&
          identity[2] === s.location &&
          identity[4] === s.unit &&
          s.rawUnit == null &&
          (identity[3] !== 'OBS' || identity[31] === null)
        )
          dataType = identity[3] || '';
      } catch {
        // Missing or malformed provenance cannot establish an observed quiet period.
      }
      const forecast = s.snapshot != null || dataType === 'FCST';
      const observed = dataType === 'OBS' && !forecast;
      evaluations.push({
        s,
        points,
        name,
        threshold,
        score,
        range,
        first,
        last,
        min,
        max,
        jump,
        jumpSize,
        overall,
        nonzeroCount,
        forecast,
        observed,
      });
    }
    if (!evaluations.length)
      return '判定保留（有効な変動評価対象なし）。' + factComment(series, card, start, end);
    const best = evaluations.slice().sort((a, b) => b.score - a.score)[0];
    if (
      !incomplete &&
      evaluations.length === series.length &&
      evaluations.every(
        (e) => e.score < 1 && e.range < e.threshold && !e.nonzeroCount && e.observed,
      )
    )
      return '日常';
    if (best.score < 1) {
      if (incomplete) return '判定保留（記録数・期間・単位に制約あり）。';
      if (evaluations.some((e) => e.forecast))
        return '予報期間内の変化は小さい。実測による確認が必要。';
      if (evaluations.some((e) => !e.observed))
        return '判定保留（実測以外、またはデータ種別未確認）。';
      if (evaluations.some((e) => e.range >= e.threshold))
        return '判定保留（期間内の変動幅が簡易閾値以上）。' + factComment(series, card, start, end);
      return factComment(series, card, start, end);
    }
    if (best.points.length < 3)
      return '判定保留（有効な記録が3点未満）。' + factComment([best.s], card, start, end);
    const { s, name, first, last, min, max, jump, jumpSize, overall } = best;
    let a = first,
      b = last;
    if (jump && Math.abs(jumpSize) >= Math.max(Math.abs(overall), best.range / 2)) {
      [a, b] = jump;
    } else if (best.range / 2 > Math.abs(overall)) {
      [a, b] = min[0] < max[0] ? [min, max] : [max, min];
    }
    const delta = b[1] - a[1],
      unit = s.unit || '';
    const change = (delta > 0 && Number.isFinite(delta) ? '+' : '') + fmtNumber(delta);
    const location = s.locationName || s.location || '地点不明';
    const provenance = sources?.[s.source]?.[0] || s.source || '出典不明';
    const limited =
      best.points.length < 5 || incomplete || (!best.observed && !best.forecast)
        ? '（記録・判定条件に制約あり）'
        : '';
    const evidence =
      name +
      '（' +
      location +
      '・' +
      provenance +
      '）' +
      a[0] +
      '→' +
      b[0] +
      '：' +
      fmtNumber(a[1]) +
      '→' +
      fmtNumber(b[1]) +
      ' ' +
      unit +
      '（' +
      change +
      '）' +
      limited +
      '。';
    const influence = possibleInfluence(s.id, name, delta);
    if (!structured) return evidence + ' ' + influence + '（仮説・未照合）';
    // Only curated, internally generated sentences are separated here, never arbitrary model output.
    const sentences = influence.split('。').filter(Boolean);
    const hypothesis = sentences
      .filter((sentence) => sentence.includes('候補'))
      .map((sentence) => sentence + '。')
      .join('');
    const followUp = sentences
      .filter((sentence) => !sentence.includes('候補'))
      .map((sentence) => sentence + '。')
      .join('');
    const changeLabel = best.forecast ? '予報上の変化' : '保存値の注目変化';
    const day = (date) => date.slice(5).replace('-', '/');
    const isJump = jump && a === jump[0] && b === jump[1];
    let direction = delta > 0 ? '増加' : '減少';
    if (isJump) direction = delta > 0 ? '急増' : '急減';
    const concise =
      (best.forecast ? '予報では、' : '') +
      day(a[0]) +
      '→' +
      day(b[0]) +
      'に' +
      name +
      'が' +
      direction +
      '。' +
      (hypothesis ? hypothesis.replace(/。$/, '（未照合）。') : '') +
      (limited ? '記録に制約あり。' : '');
    return {
      concise,
      kind: 'notable',
      context: name + '（' + location + '・' + provenance + '）' + a[0] + '→' + b[0] + '：',
      evidence:
        changeLabel +
        ' ' +
        fmtNumber(a[1]) +
        '→' +
        fmtNumber(b[1]) +
        ' ' +
        unit +
        '（' +
        change +
        '）',
      changeLabel,
      changeText: fmtNumber(a[1]) + '→' + fmtNumber(b[1]) + ' ' + unit + '（' + change + '）',
      limitation: limited,
      hypothesis,
      followUp,
    };
  }
  function eventComment(rows) {
    if (!rows.length) return '有効なイベント記録がありません。未発生と欠測は区別してください。';
    const dates = new Set(rows.map((r) => r.local_date));
    const newest = rows.reduce((a, b) => (b.local_date > a.local_date ? b : a));
    const name = byId.get(newest.metric_id)?.name || newest.metric_id;
    return (
      dates.size +
      '日分・' +
      rows.length +
      '件の有効記録。最新対象日は' +
      newest.local_date +
      '（' +
      name +
      '）。'
    );
  }
  function installObservationCommentStyle() {
    if (document.getElementById('world500-comment-style')) return;
    const style = el('style');
    style.id = 'world500-comment-style';
    style.textContent = `
    :is(.world500-observation-comment,.world500-scientific-insight) { --comment-important: #ff9d95; --comment-hypothesis: #9bc7ff; --comment-followup: #8be3b1; }
    :root:is([data-theme='light'],[data-theme='green'],[data-theme='sepia']) :is(.world500-observation-comment,.world500-scientific-insight) { --comment-important: #a61b1b; --comment-hypothesis: #174ea6; --comment-followup: #14663e; }
    :root:not([data-theme]) :is(.world500-observation-comment,.world500-scientific-insight) { --comment-important: #a61b1b; --comment-hypothesis: #174ea6; --comment-followup: #14663e; }
    :is(.world500-observation-comment,.world500-scientific-insight) { border-top:1px solid rgba(127,127,127,.24); padding:12px 0; margin:8px 0; font-size:13px; line-height:1.7; overflow-wrap:anywhere; }
    :is(.world500-observation-comment,.world500-scientific-insight) p { margin: 4px 0; }
    .world500-comment-important { color: var(--comment-important); font-weight: 750; }
    .world500-comment-hypothesis { color: var(--comment-hypothesis); }
    .world500-comment-followup { color: var(--comment-followup); }
    .world500-comment-key-number { background: #fde047; color: #222; }
    .world500-comment-cross-domain { color: #a78bfa; }
    :root:is([data-theme='light'],[data-theme='green'],[data-theme='sepia']) .world500-comment-cross-domain { color: #6d28d9; }
    .world500-comment-underline { text-decoration: underline; }
    #world500Chart .world500-analysis-workspace { display:grid; grid-template-columns:minmax(0,1fr); gap:16px; align-items:start; min-width:0; }
    #world500Chart .world500-analysis-workspace > div { min-width:0; }
    #world500Chart .world500-chart-picker { min-width:0; padding:12px; border:1px solid rgba(127,127,127,.24); border-radius:12px; }
    #world500Chart .world500-picker-list { max-height:260px; overflow:auto; margin-top:8px; }
    #world500Chart .world500-picker-list summary { cursor:pointer; font-weight:600; padding:6px 0; }
    #world500Chart .world500-picker-row { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:8px; align-items:start; padding:5px 2px; font-size:13px; overflow-wrap:anywhere; }
    #world500Chart .world500-picker-row[hidden] { display:none; }
    #world500Chart .world500-picker-row input { margin:3px 0 0; width:16px; height:16px; }
    #world500Chart .world500-picker-tools { display:flex; flex-wrap:wrap; gap:6px; margin:8px 0; }
    #world500Chart .world500-picker-toggles { display:flex; flex-wrap:wrap; gap:8px; margin:8px 0; }
    #world500Chart .world500-picker-toggles button[aria-pressed='true'] { outline:2px solid currentColor; outline-offset:-3px; font-weight:700; }
    #world500Chart .world500-analysis-warning { background:#fef3c7; color:#78350f; border:1px solid #d97706; border-radius:8px; padding:8px 10px; overflow-wrap:anywhere; }
    #world500Chart .world500-picker-search { box-sizing:border-box; width:100%; min-width:0; }
    @media (min-width:1280px) {
      #world500Chart .world500-analysis-workspace { grid-template-columns:230px minmax(0,1fr); }
      #world500Chart .world500-chart-picker { position:sticky; top:12px; }
      #world500Chart .world500-picker-list { max-height:65vh; }
    }
    #world500Chart .world500-theme-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:20px; align-items:start; }
    #world500Chart .world500-scientific-insight { min-width:0; max-width:100%; }
    #world500Chart :is(.world500-chart-card,.world500-scientific-insight) :is(input,select,button) { box-sizing:border-box; min-width:0; max-width:100%; }
    #world500Chart .world500-chart-card button { white-space:normal; overflow-wrap:anywhere; }
    #world500Chart .world500-scientific-insight [hidden] { display:none !important; }
    #world500Chart .world500-chart-card:fullscreen { overflow:auto; background:Canvas; color:CanvasText; padding:24px; }
    #world500Chart .world500-chart-card { container-type:inline-size; min-width:0; padding:20px; border:1px solid rgba(127,127,127,.24); border-radius:12px; overflow-wrap:anywhere; }
    #world500Chart .world500-chart-preview { position:relative; min-height:44px; }
    #world500Chart .world500-chart-preview .world500-event-history,
    #world500Chart .world500-chart-preview :is(div, section):not(.world500-chart-legend, .world500-chart-legend *) > :not(.world500-main-plot, .world500-chart-legend, :has(.world500-main-plot, .world500-chart-legend)),
    #world500Chart .world500-chart-preview > .world500-card-status { display:none !important; }
    #world500Chart .world500-chart-preview:not(:has(.world500-main-plot))::before { content:"グラフ未表示（タップで詳細）"; font-size:13px; }
    #world500Chart .world500-chart-details-button { position:absolute; inset:0; width:100%; height:100%; border:none; background:transparent; box-shadow:none; padding:0; margin:0; appearance:none; touch-action:pan-y pinch-zoom; cursor:pointer; z-index:1; }
    #world500Chart .world500-chart-details-button:focus-visible { outline:2px solid currentColor; }
    #world500Chart .nexus-chart-sheet { cursor:auto; box-sizing:border-box; }
    #world500Chart .world500-chart-detail-content[hidden] { display:none; }
    #world500Chart .world500-chart-card h4 { margin:0 0 10px; font-size:15px; line-height:1.55; }
    #world500Chart .world500-chart-card details { margin:10px 0; }
    #world500Chart .world500-chart-card summary { cursor:pointer; font-size:12px; }
    #world500Chart .world500-event-ledger { margin:12px 0; }
    #world500Chart .world500-event-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:8px; }
    #world500Chart .world500-event-group { min-width:0; padding:10px 12px; border:1px solid rgba(127,127,127,.36); border-radius:8px; }
    #world500Chart .world500-event-group h5 { margin:0 0 6px; font-size:13px; }
    #world500Chart .world500-event-group p { margin:4px 0; }
    #world500Chart .world500-event-value { font-weight:600; }
    #world500Chart .world500-chart-card .world500-event-ledger summary { align-content:center; min-height:44px; font-size:14px; }
    #world500Chart .world500-chart-card .world500-event-history .world500-select-field select { min-height:44px; font-size:16px; }
    #world500Chart .world500-event-ledger .world500-event-details { margin:0; font-size:12px; }
    #world500Chart .world500-event-details ul { margin:0 0 8px; padding-inline-start:20px; }
    #world500Chart .world500-event-details li + li { margin-top:8px; }
    #world500Chart .world500-card-controls { display:grid; gap:8px; margin:10px 0; min-width:0; }
    #world500Chart .world500-chart-card .world500-select-field { display:grid; grid-template-columns: 10em minmax(0, 1fr); gap:8px; align-items:center; margin:0 0 8px; font-size:12px; min-width:0; width:100%; overflow:hidden; }
    #world500Chart .world500-card-controls .world500-select-field { margin:0; }
    #world500Chart .world500-chart-card .world500-select-field select { width:100%; font-size:12px; overflow:hidden; text-overflow:ellipsis; }
    #world500Chart .world500-chart-card .world500-select-field select:focus-visible { outline-offset:-2px; }
    #world500Chart .world500-chart-card .world500-card-advanced { margin:0; }
    #world500Chart .world500-advanced-controls { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:8px; }
    #world500Chart .world500-card-status { font-size:12px; line-height:1.6; margin:8px 0 12px; overflow-wrap:anywhere; }
    #world500Chart .world500-chart-legend { display:flex; flex-wrap:wrap; gap:6px 12px; font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
    #world500Chart .world500-chart-legend > span, #world500Chart .world500-chart-readout-values > span { min-width:0; max-width:100%; overflow-wrap:anywhere; }
    #world500Chart .world500-chart-statistics { font-size:12px; line-height:1.65; overflow-wrap:anywhere; }
    #world500Chart .world500-chart-statistics > p { margin:8px 0; }
    #world500Chart .world500-chart-statistics > small { display:block; margin:6px 0; }
    @container (max-width:270px) { #world500Chart .world500-chart-card .world500-select-field { grid-template-columns:minmax(0,1fr); gap:4px; } }
    #world500Chart .world500-chart-readout { padding:10px 12px; margin:6px 0 14px; border:1px solid rgba(127,127,127,.22); border-radius:8px; font-size:12px; line-height:1.65; }
    #world500Chart .world500-chart-readout-values { display:flex; flex-wrap:wrap; gap:4px 14px; }
    #world500Chart .world500-interactive-plot { touch-action:pan-y; cursor:crosshair; }
    #world500Chart .world500-plot-wrap { position:relative; min-width:0; }
    #world500Chart .world500-axis-label { font-size:14px; font-weight:500; }
    #world500Chart .world500-axis-year { font-size:14px; opacity:.78; }
    @media (max-width:600px) { #world500Chart .world500-axis-label { font-size:16px; } }
    #world500Chart .world500-interactive-plot { user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; }
    #world500Chart .world500-interactive-plot:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
    @media (max-width:600px) { #world500Chart .world500-chart-card { padding:12px; } #world500Chart .world500-theme-grid { gap:14px; } }
  `;
    document.head.append(style);
  }
  // Only known technical terms from curated comments are colored, never entire clauses.
  const COMMENT_KEYWORDS = {
    hypothesis: [
      '寒気移流',
      '暖気移流',
      '日射減少',
      '日射増加',
      '高低気圧',
      '水蒸気流入',
      '低気圧',
      '前線',
      '気圧配置',
      '湿潤層',
      '気温変化',
      '水蒸気の移流',
      '気圧傾度',
      '大気循環',
      '上層寒気',
      '下層の温湿度',
      '排出量',
      '風による輸送',
      '大気の拡散',
      '降雨',
      '発電設備の運用',
      '曜日',
      '気温',
      '太陽活動',
      '太陽風',
      '惑星間磁場',
      '天文潮汐',
      '気圧',
      'うねり',
      '海流',
      '季節変化',
      '流域降水',
      '貯留',
      '取水',
      '放流',
      '地震活動の集中',
      '観測・集計条件',
      '金利差',
      '経済指標',
      '需給',
      '市場心理',
      '地球の公転・自転',
      '月の軌道',
      '土地利用',
      '日射角度',
      '排出・吸収・輸送',
      '積算温度',
      '集計条件',
    ],
    followup: [
      '高層気温',
      '風向風速',
      '風向',
      '雲量',
      '気圧配置',
      '降水の分布',
      '露点',
      '高層風',
      '鉛直温湿度',
      '測定地点',
      '電源構成',
      '需要・供給',
      'フレア記録',
      'Bz',
      'Kp',
      '推算潮位',
      '実測潮位',
      '周辺海域',
      '流域の水管理記録',
      '雨量',
      '震源の時空間分布',
      '発表時刻',
      '関連市場',
      '暦',
      '計算条件',
      '季節',
      '管理条件',
      '日射',
      '風況',
      '観測条件',
      '原典',
      '長期統計',
      '過去の季節記録',
      '大気循環',
      '海洋変動',
      '関連統計',
      '地点',
    ],
  };
  function commentKeywordParts(text, role) {
    const words = COMMENT_KEYWORDS[role] || [];
    const parts = [];
    let cursor = 0,
      highlighted = 0;
    while (cursor < text.length && highlighted < 2) {
      let match = '',
        index = text.length;
      for (const word of words) {
        const position = text.indexOf(word, cursor);
        if (
          position >= 0 &&
          (position < index || (position === index && word.length > match.length))
        ) {
          index = position;
          match = word;
        }
      }
      if (!match) break;
      if (index > cursor) parts.push({ text: text.slice(cursor, index), highlight: false });
      parts.push({ text: match, highlight: true });
      cursor = index + match.length;
      highlighted++;
    }
    if (cursor < text.length) parts.push({ text: text.slice(cursor), highlight: false });
    return parts;
  }
  function appendCommentKeywords(parent, text, role) {
    for (const part of commentKeywordParts(text, role)) {
      parent.append(el('span', part.text, part.highlight ? 'world500-comment-' + role : ''));
    }
  }
  function appendObservationComment(root, value, heading = '自動考察（統計ルール）') {
    installObservationCommentStyle();
    const box = el('div');
    box.setAttribute('role', 'note');
    box.className = 'world500-observation-comment';
    box.append(el('strong', heading));
    if (typeof value === 'string') {
      box.append(el('p', value, 'muted'));
      if (value === '日常')
        box.title =
          '表示された日別系列の変化スコアが簡易判定閾値未満、かつ有効日数80%以上・5日以上。平年値・安全基準との比較ではありません。';
    } else if (value && value.kind === 'notable') {
      const concise = el('p', value.concise, 'world500-comment-summary');
      box.append(concise);
      const detail = el('details');
      detail.append(el('summary', '判定根拠・関連確認'));
      const evidence = el('p');
      evidence.append(
        el('span', value.context + value.changeLabel + ' '),
        el('strong', value.changeText, 'world500-comment-important'),
      );
      if (value.limitation) evidence.append(el('span', value.limitation, 'muted'));
      detail.append(evidence);
      if (value.hypothesis) {
        const paragraph = el('p', '要因候補（未照合）：');
        appendCommentKeywords(paragraph, value.hypothesis, 'hypothesis');
        detail.append(paragraph);
      }
      if (value.followUp) {
        const paragraph = el('p', '関連確認：');
        appendCommentKeywords(paragraph, value.followUp, 'followup');
        detail.append(paragraph);
      }
      box.append(detail);
      box.title =
        '赤は簡易閾値を超えた注目変化であり、公的な警報や安全判定ではありません。青は未検証の仮説、緑は確認候補です。';
    }
    root.append(box);
  }
  function chartBarWidth(plotWidth, days, seriesCount) {
    // One slot per calendar date, including both endpoints. A fixed minimum
    // width would overlap adjacent groups at long spans or high series counts.
    return Math.min(18, (plotWidth * 0.8) / (Math.max(1, days) + 1) / Math.max(1, seriesCount));
  }
  function chartBarNeedsDetail(barWidth) {
    // Two SVG units are roughly one CSS pixel on a half-width chart.
    return barWidth < 2;
  }
  function chartDateLabels(start, end) {
    const span = Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / 86400000));
    const dates = [
      ...new Set(Array.from({ length: 5 }, (_, i) => shift(start, Math.round((span * i) / 4)))),
    ];
    const years = new Set(dates.map((date) => date.slice(0, 4)));
    const yearOnly = span >= 1095 && years.size === dates.length;
    const monthOnly = !yearOnly && span >= 180;
    let previousYear = '';
    return dates.map((date) => {
      const year = date.slice(0, 4);
      const label = yearOnly
        ? year
        : monthOnly
          ? date.slice(5, 7) + '月'
          : date.slice(5).replace('-', '/');
      const secondary = !yearOnly && year !== previousYear ? year : '';
      previousYear = year;
      return { date, label, secondary };
    });
  }
  function chartDateAtFraction(fraction, dates) {
    if (!dates.length) return null;
    const bounded = Math.max(0, Math.min(1, fraction));
    return dates[Math.round(bounded * (dates.length - 1))];
  }
  function attachChartCursor(
    root,
    svg,
    series,
    card,
    start,
    end,
    x0,
    x1,
    y0,
    y1,
    x,
    onZoom,
    hitLeft = x0,
    hitRight = x1,
  ) {
    const calendarDays = Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / 86400000));
    const dates =
      card.period === 'day'
        ? Array.from({ length: calendarDays + 1 }, (_, i) => shift(start, i))
        : [...new Set(series.flatMap((s) => [...s.values.keys()]))].sort();
    if (!dates.length) return;
    const dateSuffix = series.every((s) => s.dateBasis === 'CPC analysis date UTC')
      ? ' UTC（原典日）'
      : ' JST';
    const latest = [...new Set(series.flatMap((s) => [...s.values.keys()]))].sort().at(-1);
    const readout = el('div', '', 'world500-chart-readout');
    const heading = el('strong');
    const values = el('div', '', 'world500-chart-readout-values');
    readout.append(heading, values, el('small', 'マウス・タップ・左右キーで日付を選択', 'muted'));
    const wrap = el('div', '', 'world500-plot-wrap');
    root.insertBefore(wrap, svg);
    wrap.append(svg);
    wrap.after(readout);
    const guide = svgNode(svg, 'line', {
      x1: x0,
      x2: x0,
      y1: y0,
      y2: y1,
      stroke: 'currentColor',
      opacity: 0.55,
      'stroke-dasharray': '4 4',
      'pointer-events': 'none',
      'data-chart-guide': 'true',
    });
    svg.classList.add('world500-interactive-plot');
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', card.title + '。左右キーで日付を選択');
    let selected = null;
    const family = svg.closest('.world500-theme');
    const dashboard = svg.closest('#world500Chart');
    function syncTarget() {
      if (cursorScope === 'all') return dashboard;
      if (cursorScope === 'theme') return family;
      return null;
    }
    function select(date, broadcast = false) {
      if (!date) return;
      if (date < start || date > end) {
        selected = null;
        heading.textContent = date + dateSuffix + '（表示期間外）';
        readout.dataset.date = date;
        guide.setAttribute('visibility', 'hidden');
        values.replaceChildren(el('span', 'このグラフの表示範囲外です。', 'muted'));
        svg.dispatchEvent(new CustomEvent('nexus-profile-date', { detail: date }));
        return;
      }
      if (date === selected) return;
      selected = date;
      guide.removeAttribute('visibility');
      heading.textContent = date + dateSuffix;
      readout.dataset.date = date;
      guide.setAttribute('x1', x(date));
      guide.setAttribute('x2', x(date));
      values.replaceChildren();
      for (const [index, s] of series.entries()) {
        const value = s.values.get(date);
        const item = el('span');
        const dot = el(
          'span',
          markerSymbols[(s.markerIndex ?? index) % markerSymbols.length] + ' ',
        );
        dot.style.color = s.plotColor || seriesColor(index);
        const name = byId.get(s.id)?.name || s.id;
        const provenance = [
          sources?.[s.source]?.[0] || s.source || '出典不明',
          s.model,
          s.locationName || displayLocation(s.location),
        ]
          .filter(Boolean)
          .join(' ｜ ');
        const original = s.rawValues?.has(date)
          ? '（原値 ' + s.rawValues.get(date) + ' ' + s.rawUnit + '）'
          : '';
        item.title = labelSeries(s);
        if (value == null) item.style.opacity = '0.65';
        item.append(dot, el('span', name + ' '), el('strong', formatSeriesValue(value, s.unit)));
        if (original) item.append(el('small', original));
        item.append(el('small', '（' + provenance + '）', 'muted'));
        const shot =
          s.snapshot ||
          (card.forecastHistory && s.dateMap.get(date) ? snapshot(s.dateMap.get(date)) : null);
        if (shot) item.append(el('small', formatSnapshotLabel(shot), 'muted'));
        values.append(item);
      }
      svg.dispatchEvent(new CustomEvent('nexus-profile-date', { detail: date }));
      if (broadcast) {
        const scope = syncTarget();
        if (scope) {
          scope.dataset.cursorDate = date;
          for (const plot of scope.querySelectorAll('svg.world500-interactive-plot')) {
            if (plot !== svg)
              plot.dispatchEvent(new CustomEvent('nexus-chart-date', { detail: date }));
          }
        }
      }
    }
    svg.addEventListener('nexus-chart-date', (event) => select(event.detail));
    let drag = null;
    function localPoint(event) {
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      return point.matrixTransform(matrix.inverse());
    }
    function pointerDate(event) {
      const local = localPoint(event);
      if (!local) return;
      if (drag) {
        const px = Math.max(x0, Math.min(x1, local.x));
        drag.selection.setAttribute('x', Math.min(drag.x, px));
        drag.selection.setAttribute('width', Math.abs(px - drag.x));
        return;
      }
      if (local.x < hitLeft || local.x > hitRight || local.y < y0 || local.y > y1) {
        return;
      }
      if (card.period === 'day') {
        select(chartDateAtFraction((local.x - x0) / (x1 - x0), dates), true);
      } else {
        const nearest = dates.reduce((best, date) =>
          Math.abs(x(date) - local.x) < Math.abs(x(best) - local.x) ? date : best,
        );
        select(nearest, true);
      }
    }
    svg.addEventListener('pointermove', pointerDate);
    svg.addEventListener('pointerdown', (event) => {
      const local = localPoint(event);
      if (
        onZoom &&
        card.period === 'day' &&
        event.pointerType === 'mouse' &&
        event.shiftKey &&
        event.button === 0 &&
        local &&
        local.x >= x0 &&
        local.x <= x1 &&
        local.y >= y0 &&
        local.y <= y1
      ) {
        event.preventDefault();
        const selection = svgNode(svg, 'rect', {
          x: local.x,
          y: y0,
          width: 0,
          height: y1 - y0,
          fill: '#538cc1',
          opacity: 0.2,
          'pointer-events': 'none',
        });
        drag = { x: local.x, selection, pointer: event.pointerId };
        svg.setPointerCapture(event.pointerId);
        return;
      }
      pointerDate(event);
    });
    function cancelDrag() {
      if (!drag) return;
      drag.selection.remove();
      drag = null;
    }
    svg.addEventListener('pointercancel', cancelDrag);
    svg.addEventListener('lostpointercapture', cancelDrag);
    svg.addEventListener('pointerup', (event) => {
      if (!drag || drag.pointer !== event.pointerId) return;
      const local = localPoint(event);
      const first = drag.x;
      cancelDrag();
      if (!local || Math.abs(local.x - first) < 5) return;
      const a = chartDateAtFraction((Math.min(first, local.x) - x0) / (x1 - x0), dates);
      const b = chartDateAtFraction((Math.max(first, local.x) - x0) / (x1 - x0), dates);
      if (a && b && a < b) onZoom(a, b);
    });
    svg.addEventListener('keydown', (event) => {
      const index = Math.max(0, dates.indexOf(selected));
      const next = {
        ArrowLeft: Math.max(0, index - 1),
        ArrowRight: Math.min(dates.length - 1, index + 1),
        Home: 0,
        End: dates.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(dates[next], true);
    });
    const scope = syncTarget();
    const savedDate = scope?.dataset.cursorDate;
    select(savedDate || latest || dates.at(-1));
  }
  // Match saved identity context. Variable names and pressure level may differ.
  function comparisonContext(series, profile = false) {
    if (typeof series.key !== 'string') return null;
    try {
      const key = JSON.parse(series.key);
      if (!Array.isArray(key) || key.length !== 32 || !key[1] || !key[2] || !key[3]) return null;
      const fields = [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 28, 29,
        30, 31,
      ];
      if (!profile) fields.push(26);
      return JSON.stringify(fields.map((index) => key[index]));
    } catch {
      return null;
    }
  }
  function rangeBands(series) {
    const pairs = [
      ['WX.01', 'WX.02', '気温'],
      ['WX.56', 'WX.55', '相対湿度'],
    ];
    const bands = [];
    for (const [highId, lowId, title] of pairs) {
      for (const high of series.filter((s) => s.id === highId && comparisonContext(s))) {
        const context = comparisonContext(high);
        const highs = series.filter((s) => s.id === highId && comparisonContext(s) === context);
        const lows = series.filter((s) => s.id === lowId && comparisonContext(s) === context);
        if (highs.length !== 1 || lows.length !== 1) continue;
        const low = lows[0];
        const runs = [];
        let previous = null;
        for (const [date, upper] of [...high.values].sort((a, b) => a[0].localeCompare(b[0]))) {
          const lower = low.values.get(date);
          if (!Number.isFinite(upper) || !Number.isFinite(lower) || lower > upper) {
            previous = null;
            continue;
          }
          if (!previous || Date.parse(date) - Date.parse(previous) !== 86400000) runs.push([]);
          runs.at(-1).push({ date, upper, lower });
          previous = date;
        }
        if (runs.length) bands.push({ title, high, low, runs });
      }
    }
    return bands;
  }
  const PRESSURE_LEVELS = [
    ['UP.01', 925],
    ['UP.02', 850],
    ['UP.03', 700],
    ['UP.04', 500],
    ['UP.05', 300],
  ];
  const PROFILE_TYPES = [
    { title: '高層気温', unit: '℃', levels: PRESSURE_LEVELS, min: -80, max: 40, step: 20 },
    {
      title: '高層湿度',
      unit: '%',
      levels: [
        ['UP.08', 850],
        ['UP.09', 700],
        ['UP.10', 500],
      ],
      min: 0,
      max: 100,
      step: 20,
    },
    {
      title: '高層風速',
      unit: 'm/s',
      levels: [
        ['UP.15', 850],
        ['UP.17', 700],
        ['UP.18', 500],
        ['UP.19', 300],
      ],
      min: 0,
      max: 50,
      step: 10,
    },
    {
      title: '高層風速 日最大',
      unit: 'm/s',
      levels: [
        ['UP.46', 925],
        ['UP.47', 850],
        ['UP.48', 700],
        ['UP.49', 500],
        ['UP.50', 300],
      ],
      min: 0,
      max: 50,
      step: 10,
    },
  ];
  function pressureProfiles(series, date, type = PROFILE_TYPES[0]) {
    const profiles = new Map();
    for (const s of series) {
      const level = type.levels.find(([id]) => id === s.id);
      const context = comparisonContext(s, true);
      if (!level || s.unit !== type.unit || !context) continue;
      if (!profiles.has(context)) profiles.set(context, []);
      profiles.get(context).push({ s, pressure: level[1], value: s.values.get(date) });
    }
    return [...profiles.values()]
      .filter((items) => new Set(items.map((item) => item.pressure)).size === items.length)
      .map((items) =>
        items.filter((item) => Number.isFinite(item.value)).sort((a, b) => b.pressure - a.pressure),
      )
      .filter((items) => items.length >= 2);
  }
  function appendPressureProfile(root, plot, series) {
    for (const type of PROFILE_TYPES) appendTypedPressureProfile(root, plot, series, type);
  }
  function appendTypedPressureProfile(root, plot, series, type) {
    if (!series.some((s) => type.levels.some(([id]) => id === s.id))) return;
    const panel = el('details');
    panel.className = 'world500-pressure-profile';
    panel.open = true;
    panel.append(el('summary', type.title + '・鉛直プロファイル'));
    const content = el('div');
    panel.append(content);
    root.append(panel);
    function update(date) {
      content.replaceChildren();
      content.append(
        el(
          'small',
          date + ' JST ｜ 気圧は対数軸。日別保存値の比較であり、瞬時のゾンデ観測ではありません。',
          'muted',
        ),
      );
      const profiles = pressureProfiles(series, date, type);
      if (!profiles.length) {
        content.append(el('p', '同一条件で比較できる気圧面が2点未満です。', 'muted'));
        return;
      }
      for (const items of profiles.slice(0, 4)) {
        const svg = analysisSvg(230, type.title + 'の鉛直分布 ' + date);
        const min = Math.min(type.min, ...items.map((item) => item.value));
        const max = Math.max(type.max, ...items.map((item) => item.value));
        const axis = bounds(
          [
            {
              values: new Map([
                [0, min],
                [1, max],
              ]),
            },
          ],
          null,
          'line',
        );
        const x = (v) => 72 + 643 * rangeFraction(v, axis.lo, axis.hi);
        const y = (p) => 190 - (168 * Math.log(1000 / p)) / Math.log(1000 / 250);
        for (const [, pressure] of type.levels) {
          svgNode(svg, 'line', {
            x1: 72,
            x2: 715,
            y1: y(pressure),
            y2: y(pressure),
            stroke: 'currentColor',
            opacity: 0.15,
          });
          svgNode(
            svg,
            'text',
            {
              x: 65,
              y: y(pressure) + 4,
              'text-anchor': 'end',
              'font-size': 11,
              fill: 'currentColor',
            },
            String(pressure),
          );
        }
        for (const { value, label } of chartAxisTicks(axis)) {
          svgNode(svg, 'line', {
            x1: x(value),
            x2: x(value),
            y1: 22,
            y2: 190,
            stroke: 'currentColor',
            opacity: 0.12,
          });
          svgNode(
            svg,
            'text',
            {
              x: x(value),
              y: 208,
              'text-anchor': 'middle',
              'font-size': 11,
              fill: 'currentColor',
            },
            label + type.unit,
          );
        }
        svgNode(svg, 'text', { x: 4, y: 14, fill: 'currentColor', 'font-size': 11 }, 'hPa');
        for (const [index, item] of items.entries()) {
          const previous = items[index - 1];
          if (
            previous &&
            type.levels.findIndex((level) => level[1] === item.pressure) -
              type.levels.findIndex((level) => level[1] === previous.pressure) ===
              1
          ) {
            svgNode(svg, 'line', {
              x1: x(previous.value),
              x2: x(item.value),
              y1: y(previous.pressure),
              y2: y(item.pressure),
              stroke: colors[0],
              'stroke-width': 2,
            });
          }
          const point = svgNode(svg, 'circle', {
            cx: x(item.value),
            cy: y(item.pressure),
            r: 4,
            fill: colors[0],
          });
          svgNode(point, 'title', {}, item.pressure + 'hPa: ' + fmtNumber(item.value) + type.unit);
        }
        content.append(el('small', labelSeries(items[0].s), 'muted'), svg);
      }
      if (profiles.length > 4)
        content.append(
          el('small', '先頭4条件を表示。地点・系列を絞って確認してください。', 'muted'),
        );
    }
    plot.addEventListener('nexus-profile-date', (event) => update(event.detail));
  }
  // One plot per comparable unit. Series are selected locally, without querying or mutating data.
  const seriesStorageKey = 'nexus.world.analysis.seriesSelection.v1';
  function parseSeriesPreferences(raw) {
    if (typeof raw !== 'string' || raw.length > 500000) return new Map();
    try {
      const entries = JSON.parse(raw);
      if (!Array.isArray(entries)) return new Map();
      const valid = entries.slice(-100).filter((entry) => {
        if (!Array.isArray(entry) || typeof entry[0] !== 'string') return false;
        if (entry[0].length > 4000 || !Array.isArray(entry[1])) return false;
        if (entry[1].length > 1000) return false;
        return entry[1].every((key) => typeof key === 'string' && key.length <= 4000);
      });
      return new Map(valid);
    } catch {
      return new Map();
    }
  }
  function readSeriesPreferences() {
    try {
      return parseSeriesPreferences(localStorage.getItem(seriesStorageKey));
    } catch {
      return new Map();
    }
  }
  const selectedSeriesByCard = readSeriesPreferences();
  function persistSeriesPreferences(key, chosen) {
    selectedSeriesByCard.delete(key);
    selectedSeriesByCard.set(key, [...chosen]);
    let encoded = JSON.stringify([...selectedSeriesByCard]);
    while (selectedSeriesByCard.size > 100 || encoded.length > 500000) {
      selectedSeriesByCard.delete(selectedSeriesByCard.keys().next().value);
      encoded = JSON.stringify([...selectedSeriesByCard]);
    }
    try {
      localStorage.setItem(seriesStorageKey, encoded);
    } catch {
      // Local storage may be unavailable; retain the current in-memory selection.
    }
  }
  function sliceSeriesRange(series, start, end) {
    return series
      .map((item) => ({
        ...item,
        values: new Map([...item.values].filter(([date]) => date >= start && date <= end)),
      }))
      .filter((item) => item.values.size);
  }
  function averagesInRange(series, window, start, end) {
    const values = movingAverage(series, window);
    return new Map([...values].filter(([date]) => date >= start && date <= end));
  }
  function drawRange(root, series, card, start, end, auto, view = {}) {
    if (card.style === 'rose') {
      draw(root, series, card, start, end, auto);
      return;
    }
    const controls = el('details');
    controls.open = Boolean(view.expanded);
    controls.addEventListener('toggle', () => {
      view.expanded = controls.open;
    });
    controls.append(el('summary', '期間拡大'));
    if (card.period === 'day')
      controls.append(el('p', 'PC：Shift＋ドラッグでも日付範囲を拡大できます。', 'muted'));
    const chartGeneration = generation;
    const from = el('input');
    const to = el('input');
    for (const [input, label, date] of [
      [from, '拡大開始日', view.start || start],
      [to, '拡大終了日', view.end || end],
    ]) {
      input.type = 'date';
      input.min = start;
      input.max = end;
      input.value = date;
      input.setAttribute('aria-label', label);
      controls.append(input);
    }
    const apply = el('button', '期間を拡大');
    const reset = el('button', '全期間に戻す');
    const note = el('p', '', 'muted');
    const plot = el('div');
    let averageWindow = view.averageWindow || 0;
    apply.type = reset.type = 'button';
    function paint() {
      const a = from.value;
      const b = to.value;
      if (!validDate(a) || !validDate(b) || a < start || b > end || a > b) {
        note.textContent = '取得済み期間内の開始日・終了日を指定してください。';
        return;
      }
      view.start = a;
      view.end = b;
      view.averageWindow = averageWindow;
      view.expanded = controls.open;
      note.textContent = a + ' ～ ' + b + '（取得済みデータ・追加通信なし）';
      plot.replaceChildren();
      const zoom = (first, last) => {
        from.value = first;
        to.value = last;
        controls.open = true;
        paint();
      };
      const visible = sliceSeriesRange(series, a, b);
      const averages = new Map();
      if (averageWindow) {
        for (const item of series) {
          if (isDailyScalar(item, card)) {
            averages.set(item.key, averagesInRange(item.values, averageWindow, a, b));
          }
        }
      }
      draw(plot, visible, card, a, b, auto, zoom, {
        averageWindow,
        averages,
        zoomAxis: view.zoomAxis,
      });
      if (
        !card.forecastHistory &&
        visible.length &&
        typeof paperMountChartResearch === 'function'
      ) {
        const selection = {
          series: visible,
          start: a,
          end: b,
          period: card.period,
          style: card.style,
        };
        appendResearchControls(
          plot,
          byId,
          selection,
          visible.every((item) => isDailyScalar(item, card)),
          () => chartGeneration === generation && plot.isConnected,
        );
      }
    }
    apply.onclick = paint;
    reset.onclick = () => {
      from.value = start;
      to.value = end;
      paint();
    };
    const fit = el('button', 'データのある期間に合わせる');
    fit.type = 'button';
    fit.onclick = () => {
      const dates = series
        .flatMap((item) => [...item.values.keys()])
        .filter((d) => d >= start && d <= end)
        .sort();
      if (!dates.length) return;
      from.value = dates[0];
      to.value = dates.at(-1);
      paint();
    };
    controls.append(apply, fit, reset, note);
    root.append(controls);
    if (series.some((item) => isDailyScalar(item, card))) {
      addSelect(
        root,
        '移動平均',
        [
          ['0', 'なし'],
          ['7', '7日'],
          ['30', '30日'],
          ['90', '90日'],
        ],
        String(averageWindow),
        (value) => {
          averageWindow = Number(value);
          paint();
        },
      );
    }
    const axisBox = el('details');
    const minimum = el('input'),
      maximum = el('input'),
      hint = el('small');
    axisBox.append(el('summary', '縦軸を拡大'));
    for (const [input, label] of [
      [minimum, '下限'],
      [maximum, '上限'],
    ]) {
      input.type = 'number';
      input.step = 'any';
      input.placeholder = label;
      input.setAttribute('aria-label', label);
      axisBox.append(input);
    }
    const applyAxis = el('button', 'この範囲で表示'),
      clearAxis = el('button', '拡大を解除');
    applyAxis.type = clearAxis.type = 'button';
    applyAxis.onclick = () => {
      const lo = minimum.valueAsNumber,
        hi = maximum.valueAsNumber;
      const span = hi - lo;
      const clock = card.style === 'clock';
      const ticks = Number.isFinite(span) && span > 0 ? chartAxisTicks({ lo, hi }, clock) : [];
      if (
        ticks.length !== 5 ||
        (clock && (lo < 0 || hi > 24)) ||
        new Set(ticks.map((tick) => tick.label)).size !== ticks.length
      ) {
        hint.textContent = clock
          ? '0～24時の範囲で、区別できる目盛を指定してください。'
          : '下限より大きい上限と、区別できる目盛の範囲を指定してください。';
        return;
      }
      view.zoomAxis = [lo, hi];
      hint.textContent = '';
      paint();
    };
    clearAxis.onclick = () => {
      delete view.zoomAxis;
      minimum.value = maximum.value = '';
      hint.textContent = '';
      paint();
    };
    if (view.zoomAxis) [minimum.value, maximum.value] = view.zoomAxis;
    axisBox.append(applyAxis, clearAxis, hint);
    root.append(axisBox, plot);
    paint();
  }
  function drawSelectable(root, series, card, start, end, auto) {
    if (series.length <= 1) {
      drawRange(root, series, card, start, end, auto);
      return;
    }
    const key = JSON.stringify([
      card.id,
      series[0].unit,
      [...new Set(series.map((item) => item.location))].sort(),
      JSON.parse(series[0].key)[3],
      ...(card.latestForecast ? ['latest-forecast'] : []),
      ...(card.forecastHistory ? ['daily-forecast-history'] : []),
      // Keep the four-index comparison independent of legacy single-series choices.
      ...(card.category === 'CLM' && card.metrics.length > 1 ? ['climate-comparison'] : []),
    ]);
    const candidates = series.map((item, index) => ({
      ...item,
      plotColor: seriesColor(index),
      markerIndex: index,
    }));
    const firstByMetric = new Map();
    if (card.latestForecast || card.forecastHistory) {
      for (const item of candidates) {
        if (!firstByMetric.has(item.id)) firstByMetric.set(item.id, item);
      }
    }
    const primary = [...firstByMetric.values()];
    const defaultSeries = [...new Set([...primary, ...candidates])].slice(0, 12);
    const saved = selectedSeriesByCard.get(key);
    const savedKeys = saved && new Set(saved);
    let chosen = new Set(
      (savedKeys
        ? candidates.filter(
            (item) =>
              savedKeys.has(item.key) ||
              [...(item.selectionAliases || [])].some((alias) => savedKeys.has(alias)),
          )
        : defaultSeries
      ).map((item) => item.key),
    );
    if (savedKeys?.size && !chosen.size) chosen = new Set(defaultSeries.map((item) => item.key));
    const controls = el('details');
    controls.open = true;
    const heading = el('summary');
    const options = el('div');
    options.style.cssText =
      'display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 0;max-height:220px;overflow:auto';
    const plot = el('div');
    const checks = [];
    const view = {};
    function redraw(save = false) {
      if (save) persistSeriesPreferences(key, chosen);
      const visible = candidates.filter((item) => chosen.has(item.key));
      heading.textContent =
        '表示系列 ' + visible.length + ' / ' + candidates.length + '（選択・切替）';
      for (const [check, item] of checks) check.checked = chosen.has(item.key);
      plot.replaceChildren();
      if (visible.length) drawRange(plot, visible, card, start, end, auto, view);
      else plot.append(el('p', '表示する系列を選択してください。', 'muted'));
    }
    if (card.style === 'rose') {
      const current = candidates.find((item) => chosen.has(item.key)) || candidates[0];
      chosen = new Set([current.key]);
      addSelect(
        options,
        '方位分布の表示系列',
        candidates.map((item) => [item.key, labelSeries(item)]),
        current.key,
        (value) => {
          chosen = new Set([value]);
          redraw(true);
        },
      );
    } else {
      const actions = el('div');
      actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
      for (const [title, values] of [
        ['全選択', candidates],
        ['先頭12系列', candidates.slice(0, 12)],
        ['全解除', []],
      ]) {
        const button = el('button', title);
        button.type = 'button';
        button.onclick = () => {
          chosen = new Set(values.map((item) => item.key));
          redraw(true);
        };
        actions.append(button);
      }
      controls.append(heading, actions);
      const duplicateIds = duplicateSeriesIds(candidates);
      for (const item of candidates) {
        const label = el('label');
        label.style.cssText =
          'display:inline-flex;align-items:center;gap:5px;font-size:12px;overflow-wrap:anywhere';
        const check = el('input');
        check.type = 'checkbox';
        const dot = el('span', markerSymbols[item.markerIndex % markerSymbols.length]);
        dot.style.color = item.plotColor;
        const duplicate = duplicateIds.has(item.id);
        const name = duplicate ? labelSeries(item) : byId.get(item.id)?.name || item.id;
        label.append(check, dot, document.createTextNode(name));
        label.title = labelSeries(item);
        check.onchange = () => {
          if (check.checked) chosen.add(item.key);
          else chosen.delete(item.key);
          redraw(true);
        };
        checks.push([check, item]);
        options.append(label);
      }
    }
    if (card.style === 'rose') controls.append(heading);
    controls.append(options);
    root.append(controls, plot);
    redraw();
  }
  // Only already-loaded, compatible series may support a chart hypothesis.
  const insightEvidence = new WeakMap();
  const insightRelated = {
    WX: 'UP.02 UP.16 UP.15 WX.13 WX.18 WX.15 WX.29 WX.25 WX.19 WX.08 WX.03',
    UP: 'WX.13 WX.18 WX.19 WX.29 UP.02 UP.16 UP.15 UP.13 UP.21 UP.30 UP.25',
    AIR: 'WX.15 WX.18 WX.19 WX.25 WX.08 AIR.01 AIR.02 AIR.04 AIR.09 AIR.12',
    PWR: 'PWR.01 PWR.05 PWR.07 PWR.08 PWR.09 PWR.11 PWR.17 PWR.19',
    RIV: 'RIV.01 RIV.02 RIV.03 RIV.04 RIV.05 RIV.08 RIV.10',
    SEA: 'SEA.10 SEA.11 SEA.12 SEA.13 SEA.15 SEA.18 SEA.19 SEA.47 WX.13 WX.15',
  };
  function insightRelatedIds(primary, card) {
    if (!primary.length || card.period !== 'day') return [];
    const category = card.category || primary[0].id.split('.')[0];
    return (insightRelated[category] || '').split(' ').filter(Boolean);
  }
  function selectInsightRelated(primary, candidates, card, start, end) {
    if (!primary.length || card.period !== 'day') return [];
    const ids = new Set(primary.map((item) => item.id));
    const order = insightRelatedIds(primary, card);
    const dates = [...primary[0].values.keys()]
      .filter(
        (date) =>
          date >= start &&
          date <= end &&
          primary.every((item) => Number.isFinite(item.values.get(date))),
      )
      .sort();
    const minimumDays = card.style === 'snapshot' ? 1 : 2;
    if (dates.length < minimumDays) return [];
    const latest = dates.at(-1);
    const compatible = (a, b) => {
      try {
        const x = JSON.parse(a.key);
        const y = JSON.parse(b.key);
        if (
          !x[2] ||
          x[2] !== y[2] ||
          x[3] !== y[3] ||
          x[7] !== y[7] ||
          x[8] !== y[8] ||
          x[12] !== y[12] ||
          x[17] !== y[17] ||
          x[18] !== y[18] ||
          x[29] !== y[29] ||
          JSON.stringify(x[30]) !== JSON.stringify(y[30])
        )
          return false;
        // An unknown time basis is not evidence of temporal equivalence.
        if (!(x[17] && x[18]) && !x[30]) return false;
        if (x[3] === 'FCST') {
          const snapshot = JSON.parse(x[31] || '[]');
          if ((!snapshot[0] && !snapshot[1]) || x[31] !== y[31]) return false;
        }
        return true;
      } catch {
        return false;
      }
    };
    const output = [];
    let points = primary.reduce((n, item) => n + item.values.size, 0);
    for (const id of order) {
      if (ids.has(id) || output.length >= 6 || primary.length + output.length >= 12) continue;
      const choices = candidates.filter(
        (item) =>
          item.id === id &&
          !item.rawValues &&
          primary.every((base) => compatible(base, item)) &&
          Number.isFinite(item.values.get(latest)),
      );
      // Ambiguous alternative providers are not selected silently.
      const unique = new Map(choices.map((item) => [item.key, item]));
      if (unique.size !== 1) continue;
      const item = unique.values().next().value;
      const values = new Map(
        dates
          .filter((date) => Number.isFinite(item.values.get(date)))
          .map((date) => [date, item.values.get(date)]),
      );
      if (values.size < minimumDays || points + values.size > 300) continue;
      output.push({ ...item, values });
      ids.add(id);
      points += values.size;
    }
    return output;
  }
  async function fetchInsightRelated(primary, loaded, card, start, end, token) {
    if (!primary.length || card.period !== 'day') return [];
    if (['index', 'convert', 'clock', 'event'].includes(card.style)) return [];
    if (Date.parse(end) - Date.parse(start) > 30 * UTC_DAY_MS) return [];
    const location = primary[0].location;
    const kind = JSON.parse(primary[0].key)[3];
    if (!location || !['OBS', 'ANALYSIS', 'DERIVED', 'CALC', 'FCST'].includes(kind)) return [];
    if (primary.some((item) => item.location !== location || JSON.parse(item.key)[3] !== kind))
      return [];
    const known = new Set([...primary, ...loaded].map((item) => item.id));
    const metrics = insightRelatedIds(primary, card)
      .filter((id) => !known.has(id) && byId.get(id)?.supported)
      .slice(0, 6)
      .map((id) => byId.get(id));
    const c = cfg();
    if (!metrics.length || !c || token !== generation) return [];
    const relatedCard = { metrics };
    const rows = await records(relatedCard, kind, start, end, c, location, token, false);
    if (token !== generation) return [];
    return collectSeries(rows, relatedCard, kind);
  }
  // Cloud scientific AI: use the same release gate, session and request path at every scope.
  const cloudInsightReleaseApproved = false;
  let insightBusy = false;
  let insightController = null;
  const insightCache = new Map();
  function insightSession(root) {
    try {
      const session = JSON.parse(localStorage.getItem('techStudyPortal.v2.session'));
      if (
        typeof session?.access === 'string' &&
        session.access.trim() &&
        typeof session.user?.id === 'string' &&
        session.user.id.trim() &&
        typeof session.project === 'string' &&
        session.project.replace(/\/$/, '') === root &&
        Number.isFinite(session.expires) &&
        session.expires > Date.now()
      )
        return session;
    } catch {
      // Unavailable or malformed storage is equivalent to being signed out.
    }
    return null;
  }
  function installInsightStyle() {
    if ($('world500InsightStyle')) return;
    const style = el('style');
    style.id = 'world500InsightStyle';
    style.textContent = `
    .world500-ai-button { display:inline-flex; align-items:center; justify-content:center; gap:7px; min-height:40px; padding:8px 13px; border:1px solid #a86b13; border-radius:9px; background:#f4c46b; color:#362400; font-size:13px; font-weight:650; cursor:pointer; }
    .world500-ai-button:disabled { opacity:.6; cursor:wait; }
    .world500-ai-button-icon { font-size:16px; line-height:1; }
    button.world500-cross-ai-button { min-width:40px; min-height:36px; padding:5px 9px; background:transparent; color:var(--mut); border:1px solid var(--line); font-size:12px; }
    .world500-cross-ai-button .world500-ai-button-icon { font-size:13px; }
    .world500-scientific-insight select { min-width:0; max-width:100%; }
    .world500-scientific-insight { overflow-wrap:anywhere; }
    .world500-scientific-insight strong { font-weight:700; }
    .world500-ai-button:hover:not(:disabled) { background:#ffda92; color:#362400; }
    button.world500-cross-ai-button:hover:not(:disabled) { background:transparent; color:var(--accent); border-color:var(--accent); }
    .world500-ai-button:focus-visible, button.world500-cross-ai-button:focus-visible { outline:2px solid #b77716; outline-offset:3px; }
    `;
    document.head.append(style);
  }
  function createAiButton(label, iconOnly = false) {
    const button = el('button', '', 'world500-ai-button');
    const icon = el('span', '✦', 'world500-ai-button-icon');
    icon.setAttribute('aria-hidden', 'true');
    button.type = 'button';
    button.append(icon);
    if (iconOnly) {
      button.classList.add('world500-cross-ai-button');
      button.setAttribute('aria-label', label);
      button.title = label;
      button.append(document.createTextNode('AI考察'));
    } else button.append(document.createTextNode(label));
    return button;
  }
  function appendScientificInsight(root, series, card, start, end, options = {}) {
    installInsightStyle();
    const box = el('div', '', 'world500-scientific-insight');
    const { label = 'AI考察', prepare, selector, scope } = options;
    const button = createAiButton(label);
    const result = el('div');
    button.type = 'button';
    result.setAttribute('aria-live', 'polite');
    if (scope) box.dataset.insightScope = scope;
    box.append(button);
    if (selector) box.append(selector);
    box.append(result);
    root.append(box);
    if (card.period === 'day' && !['index', 'convert', 'clock'].includes(card.style))
      insightEvidence.set(box, series);
    async function run() {
      if (!cloudInsightReleaseApproved) {
        result.textContent = 'AI考察は準備中です。無料枠・本番安全性の確認後に有効化します。';
        return;
      }
      if (insightBusy) {
        result.textContent = '別のAI考察を実行中です。完了後に押してください。';
        return;
      }
      const connection = cfg();
      const loginMessage = 'クラウド同期にログインしてからAI考察を押してください。';
      const session = connection && insightSession(connection.root);
      if (!session) {
        result.textContent = loginMessage;
        return;
      }
      // Both the related-series lookup and the Edge request can outlive a login.
      function stillCurrent() {
        if (!box.isConnected || requestGeneration !== generation) return false;
        const current = cfg()?.root === connection.root && insightSession(connection.root);
        if (current?.user?.id === session.user.id && current.access === session.access) return true;
        result.textContent = loginMessage;
        return false;
      }
      const prepared = prepare?.();
      const primary = prepared?.series || series;
      const firstDate = prepared?.date || start;
      const lastDate = prepared?.date || end;
      if (!primary.length) {
        result.textContent = '有効な保存済み数値系列がありません。';
        return;
      }
      if (primary.some((item) => item.valueType === 'text')) {
        result.textContent = '現在のAI試験は数値データのみ対応しています。';
        return;
      }
      if (primary.length > 12 || primary.reduce((n, item) => n + item.values.size, 0) > 300) {
        result.textContent = '分析対象が多いため、期間または表示系列を絞ってください。';
        return;
      }
      const candidates = [];
      const dashboard = box.closest('#world500Chart');
      for (const node of dashboard?.querySelectorAll('.world500-scientific-insight') || []) {
        if (node !== box) candidates.push(...(insightEvidence.get(node) || []));
      }
      const requestGeneration = generation;
      insightBusy = true;
      button.disabled = true;
      result.textContent = '関連データを照合しています…';
      let lookupFailed = false;
      try {
        if (!scope || scope === 'metric') {
          const fetched = await fetchInsightRelated(
            primary,
            candidates,
            card,
            firstDate,
            lastDate,
            requestGeneration,
          );
          candidates.push(...fetched);
        }
      } catch {
        lookupFailed = true;
      } finally {
        insightBusy = false;
        button.disabled = false;
      }
      if (!stillCurrent()) return;
      const related = ['index', 'convert', 'clock', 'event'].includes(card.style)
        ? []
        : selectInsightRelated(primary, candidates, card, firstDate, lastDate);
      const payload = {
        title: card.title,
        style: card.style,
        period: card.period,
        start: firstDate,
        end: lastDate,
        series: [...primary, ...related].map((item, index) => ({
          role: index < primary.length ? 'primary' : 'related',
          ...(item.valueType === 'text' ? { valueType: 'text' } : {}),
          name: byId.get(item.id)?.name || item.id,
          unit: item.unit || '',
          source: sources?.[item.source]?.[0] || item.source || '',
          kind: JSON.parse(item.key)[3] || '',
          location: item.locationName || item.location || '',
          model: item.model || '',
          snapshot: item.snapshot || '',
          context: item.context || '',
          points: [...item.values].sort((a, b) => a[0].localeCompare(b[0])),
        })),
      };
      const key = JSON.stringify(payload);
      const cacheKey = JSON.stringify([connection.root, session.user.id, key]);
      if (new TextEncoder().encode(key).length > 32768) {
        result.textContent = '分析データ量が多いため、期間または系列を絞ってください。';
        return;
      }
      function show(data) {
        result.replaceChildren();
        const labels = {
          conclusion: '結論',
          fact: '事実',
          hypothesis: '仮説',
          impact: '影響',
          verification: '追加確認',
          uncertainty: '不確実性',
        };
        const styles = {
          important: 'important',
          hypothesis: 'hypothesis',
          key_number: 'key-number',
          verification: 'followup',
          cross_domain: 'cross-domain',
          underline: 'underline',
        };
        for (const section of data.sections) {
          const p = el('p');
          p.append(el('strong', labels[section.kind] + '：'));
          const spans = section.emphasis
            .map((item) => ({ ...item, at: section.text.indexOf(item.phrase) }))
            .sort((a, b) => a.at - b.at);
          let cursor = 0;
          for (const span of spans) {
            if (span.at < cursor || !styles[span.kind]) continue;
            p.append(
              document.createTextNode(section.text.slice(cursor, span.at)),
              el('strong', span.phrase, 'world500-comment-' + styles[span.kind]),
            );
            cursor = span.at + span.phrase.length;
          }
          p.append(document.createTextNode(section.text.slice(cursor)));
          if (section.evidenceIds.length)
            p.append(el('small', ' [' + section.evidenceIds.join(', ') + ']', 'muted'));
          result.append(p);
        }
        const providerLabel = '使用AI：' + data.provider + ' ｜ モデル：' + data.model;
        const generated = new Intl.DateTimeFormat('ja-JP', {
          timeZone: 'Asia/Tokyo',
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(data.receivedAt);
        result.append(
          el('small', providerLabel + ' ｜ ' + data.promptVersion, 'muted'),
          el('p', '生成日時（応答受信時刻） ' + generated + ' JST', 'muted'),
        );
        const evidenceScope =
          scope === 'world' || scope === 'category'
            ? '選択日の保存値から抽出した ' +
              primary.length +
              ' 系列（最大12系列）。観測条件、地点、単位の違いは各系列の出典で確認してください。'
            : related.length
              ? '照合系列：' + related.map((item) => byId.get(item.id)?.name || item.id).join('、')
              : '照合系列なし（選択したデータからの仮説）';
        const evidence = el('details');
        evidence.append(el('summary', '考察の根拠・範囲'), el('p', evidenceScope, 'muted'));
        evidence.append(el('p', payload.start + ' 〜 ' + payload.end + ' JST', 'muted'));
        const seriesList = el('ol');
        for (const [index, item] of [...primary, ...related].entries()) {
          const input = payload.series[index];
          const line = el(
            'li',
            [
              `S${index + 1}`,
              input.name,
              types[input.kind] || input.kind,
              input.location,
              `${input.points.length}点`,
              input.unit,
            ]
              .filter(Boolean)
              .join(' ｜ '),
          );
          const original = sources?.[item.source]?.[1];
          if (original?.startsWith('https://')) {
            const anchor = el('a', input.source);
            anchor.href = original;
            anchor.target = '_blank';
            anchor.rel = 'noopener noreferrer';
            line.append(' ｜ 出典 ', anchor);
          } else if (input.source) {
            line.append(' ｜ 出典 ' + input.source);
          }
          seriesList.append(line);
        }
        evidence.append(seriesList);
        evidence.append(
          el('small', 'AIによる推論。観測事実・公式予報とは区別してください。', 'muted'),
        );
        if (lookupFailed)
          evidence.append(
            el('small', '関連データの追加取得に失敗。確認済みの系列のみ使用。', 'muted'),
          );
        result.append(evidence);
      }
      if (insightCache.has(cacheKey)) {
        show(insightCache.get(cacheKey));
        return;
      }
      insightBusy = true;
      button.disabled = true;
      result.textContent = 'AIが現象を考察しています…';
      const controller = new AbortController();
      insightController = controller;
      const timeout = setTimeout(() => controller.abort(), 125000);
      try {
        const response = await fetch(connection.root + '/functions/v1/nexus-ai-insight', {
          method: 'POST',
          headers: {
            apikey: connection.key,
            Authorization: 'Bearer ' + session.access,
            'Content-Type': 'application/json',
          },
          body: key,
          signal: controller.signal,
          redirect: 'error',
        });
        if (!stillCurrent()) return;
        if (response.status === 401 || response.status === 403) {
          result.textContent = response.status === 401 ? loginMessage : 'AI考察は本人限定です。';
          return;
        }
        if (response.status === 429) {
          result.textContent = 'AI無料枠または利用上限に達しました。';
          return;
        }
        if (!response.ok) throw new Error('AI接続エラー: ' + response.status);
        const data = await response.json();
        const allowedKinds = [
          'conclusion',
          'fact',
          'hypothesis',
          'impact',
          'verification',
          'uncertainty',
        ];
        if (
          !Array.isArray(data.sections) ||
          !data.sections.length ||
          data.sections.length > 5 ||
          typeof data.provider !== 'string' ||
          typeof data.model !== 'string' ||
          typeof data.promptVersion !== 'string' ||
          data.sections.some(
            (s) =>
              !allowedKinds.includes(s.kind) ||
              typeof s.text !== 'string' ||
              !Array.isArray(s.evidenceIds) ||
              !Array.isArray(s.emphasis) ||
              s.emphasis.some(
                (e) => typeof e.phrase !== 'string' || !e.phrase || !s.text.includes(e.phrase),
              ),
          )
        ) {
          throw new Error('AI出力形式エラー');
        }
        if (!stillCurrent()) return;
        data.receivedAt = Date.now();
        insightCache.set(cacheKey, data);
        if (insightCache.size > 20) insightCache.delete(insightCache.keys().next().value);
        show(data);
      } catch (error) {
        if (!controller.signal.aborted && stillCurrent())
          result.textContent =
            'クラウドAIを取得できません。ログイン・無料枠・サーバー設定を確認してください。';
      } finally {
        clearTimeout(timeout);
        if (insightController === controller) insightController = null;
        insightBusy = false;
        button.disabled = false;
      }
    }
    button.onclick = run;
  }
  const insightKinds = ['OBS', 'ANALYSIS', 'DERIVED', 'CALC', 'FCST'];
  function insightSeriesForRow(row, metric, period) {
    return collectSeries([row], { metrics: [metric], period }, row.data_type);
  }
  function appendCardInsight(root, rows, date, { openAssistant, preferredKind } = {}) {
    const metric = byId.get(rows[0]?.metric_id);
    if (!metric) return false;
    if (openAssistant) {
      installInsightStyle();
      const button = createAiButton(metric.name + 'のAI横断考察を選択', true);
      button.onclick = () => openAssistant(metric.id);
      root.append(button);
      return true;
    }
    const period = metric.period_type || 'day';
    const eligible = rows.filter(
      (row) =>
        (period === 'day' ? row.local_date === date : row.local_date <= date) &&
        insightKinds.includes(row.data_type) &&
        numeric(row) &&
        (!partialRecord(row) || isCompletePublishedWindow(row)),
    );
    if (!eligible.length) return false;
    const card = { title: metric.name, category: metric.category, period, style: 'snapshot' };
    const selector = eligible.length > 1 ? el('select') : null;
    if (selector) {
      selector.setAttribute('aria-label', metric.id + ' AI考察の系列');
      eligible.forEach((row, index) => {
        selector.append(
          new Option(
            [
              types[row.data_type],
              sources[row.source_id]?.[0],
              displayLocation(row.location_id, row.payload.location?.name),
              row.payload.extra?.model,
              row.payload.canonical_unit,
              row.local_date,
            ]
              .filter(Boolean)
              .join(' ｜ '),
            index,
          ),
        );
      });
      const preferredIndex = eligible.findIndex((row) => metricDataKind(row) === preferredKind);
      if (preferredIndex >= 0) selector.selectedIndex = preferredIndex;
    }
    appendScientificInsight(root, [], card, date, date, {
      label: metric.name + 'のAI横断考察',
      scope: 'metric',
      selector,
      prepare: () => {
        const row = eligible[Number(selector?.value || 0)];
        return { series: insightSeriesForRow(row, metric, period), date: row.local_date };
      },
    });
    return true;
  }
  function appendScopeInsight(root, readRows, date, category) {
    const scopeName = category ? groups[category] : '世界全体';
    const label = scopeName + 'のAI横断考察';
    const card = { title: label, category, period: 'day', style: 'snapshot' };
    appendScientificInsight(root, [], card, date, date, {
      label,
      scope: category ? 'category' : 'world',
      prepare: () => {
        // Pick up to 12 distinct metrics, preferring observations and spreading coverage across fields.
        const byMetric = new Map();
        for (const row of readRows()) {
          if (row.local_date !== date || row.payload.extra?.period_type || !numeric(row)) continue;
          const rank = insightKinds.indexOf(row.data_type);
          if (rank < 0) continue;
          const metric = byId.get(row.metric_id);
          if (!metric || (category && metric.category !== category)) continue;
          const previous = byMetric.get(metric.id);
          const stamp = row.payload.fetched_at || '';
          if (
            previous &&
            (rank > previous.rank || (rank === previous.rank && stamp <= previous.stamp))
          )
            continue;
          const [series] = insightSeriesForRow(row, metric, 'day');
          if (series) byMetric.set(metric.id, { series, rank, stamp, metric });
        }
        const queues = new Map();
        const ordered = [...byMetric.values()].sort(
          (a, b) => a.rank - b.rank || a.metric.id.localeCompare(b.metric.id),
        );
        for (const item of ordered) {
          if (!queues.has(item.metric.category)) queues.set(item.metric.category, []);
          queues.get(item.metric.category).push(item.series);
        }
        const series = [];
        for (
          let offset = 0;
          offset < ordered.length && series.length < Math.min(12, ordered.length);
          offset++
        ) {
          for (const queue of queues.values()) {
            if (queue[offset]) series.push(queue[offset]);
            if (series.length === 12) break;
          }
        }
        return { series };
      },
    });
  }
  function buildObservationAssistant(root, date, readScope, readMetric, selection) {
    const panel = el('details');
    const heading = el('summary', 'AI観測アシスタント');
    const hint = el(
      'p',
      date + ' JSTの選択に基づく保存値を使います。対象を確認してから考察を実行してください。',
      'muted',
    );
    const level = el('select');
    level.setAttribute('aria-label', 'AI考察の範囲');
    level.append(
      new Option('世界全体', 'world'),
      new Option('分野', 'category'),
      new Option('個別項目', 'metric'),
    );
    const category = el('select');
    category.setAttribute('aria-label', 'AI考察の分野');
    category.append(...Object.entries(groups).map(([code, name]) => new Option(name, code)));
    const target = el('div');
    const controls = el('div', '', 'world517-controls');
    controls.append(level, category);
    panel.append(heading, hint, controls, target);
    panel.open = root.firstElementChild?.open || false;
    root.replaceChildren(panel);
    function draw() {
      level.value = selection.level;
      category.value = selection.category;
      category.hidden = level.value !== 'category';
      target.replaceChildren();
      if (level.value === 'metric') {
        const metric = byId.get(selection.metric);
        if (!metric) {
          target.append(el('p', '観測一覧の「AI考察」から項目を選択してください。'));
        } else if (
          !appendCardInsight(target, readMetric(metric), date, { preferredKind: selection.kind })
        ) {
          target.append(el('p', metric.name + '：考察に使える保存済み数値系列がありません。'));
        }
      } else {
        const code = level.value === 'category' ? category.value : undefined;
        appendScopeInsight(target, () => readScope(code), date, code);
      }
    }
    level.onchange = () => {
      selection.level = level.value;
      draw();
    };
    category.onchange = () => {
      selection.category = category.value;
      draw();
    };
    draw();
    return {
      selectCategory(code) {
        selection.category = code;
        selection.level = 'category';
        draw();
      },
      selectMetric(id, reveal = false, kind) {
        selection.metric = id;
        selection.kind = kind;
        selection.category = byId.get(id).category;
        selection.level = 'metric';
        draw();
        if (reveal) {
          panel.open = true;
          heading.focus();
          panel.scrollIntoView({ block: 'nearest' });
        }
      },
    };
  }
  const markerSymbols = ['●', '▲', '■', '◆', '▼', '✚'];
  const markerOutlines = [
    [],
    [
      [0, -4.5],
      [4, 3.5],
      [-4, 3.5],
    ],
    [
      [-3.5, -3.5],
      [3.5, -3.5],
      [3.5, 3.5],
      [-3.5, 3.5],
    ],
    [
      [0, -4.5],
      [4, 0],
      [0, 4.5],
      [-4, 0],
    ],
    [
      [-4, -3.5],
      [4, -3.5],
      [0, 4.5],
    ],
    [
      [-1.5, -4],
      [1.5, -4],
      [1.5, -1.5],
      [4, -1.5],
      [4, 1.5],
      [1.5, 1.5],
      [1.5, 4],
      [-1.5, 4],
      [-1.5, 1.5],
      [-4, 1.5],
      [-4, -1.5],
      [-1.5, -1.5],
    ],
  ];
  function pointMarker(parent, index, x, y, color) {
    const attrs = { fill: color, stroke: 'white', 'stroke-width': 0.8, 'data-point-marker': index };
    const shape = index % markerSymbols.length;
    if (!shape) return svgNode(parent, 'circle', { ...attrs, cx: x, cy: y, r: 3.4 });
    return svgNode(parent, 'polygon', {
      ...attrs,
      points: markerOutlines[shape].map(([dx, dy]) => [x + dx, y + dy].join(',')).join(' '),
    });
  }
  function draw(root, series, card, start, end, auto, onZoom, options = {}) {
    const { averageWindow = 0, averages = new Map() } = options;
    if (!series.length) {
      root.append(el('p', '有効データなし（欠測を0にしません）。', 'muted'));
      appendObservationComment(root, observationComment(series, card, start, end, true));
      return;
    }
    const stackEligible =
      card.style === 'stack' && series.length === card.metrics.length && canStack(series);
    const totals = stackEligible ? stackTotals(series) : null;
    const sums = totals?.size >= 2 ? totals : null;
    const style =
      card.style === 'index' || card.style === 'clock' || card.style === 'convert'
        ? 'line'
        : card.style === 'stack' && !sums
          ? 'line'
          : card.style;
    if (card.style === 'stack' && style !== 'stack')
      root.append(
        el(
          'small',
          totals?.size === 1
            ? '共通の有効日が1日のため、各電源の実値を点で表示します。'
            : stackEligible
              ? '積み上げの合計が数値の表現範囲外のため、各系列を折れ線で表示します。'
              : '電源別の全項目・連続した共通日・共通提供元・集計条件・非負値が揃わないため、積み上げせず折れ線で表示します。',
          'muted',
        ),
      );
    const svg = analysisSvg(300, card.title);
    svg.classList.add('world500-main-plot');
    const put = (tag, attrs, text) => svgNode(svg, tag, attrs, text);
    if (style === 'rose') {
      const count = Array(16).fill(0);
      let total = 0;
      for (const v of series[0].values.values())
        if (v >= 0 && v <= 360) {
          count[Math.round(v / 22.5) % 16]++;
          total++;
        }
      if (!total) {
        root.append(el('p', '有効データなし（方位記録なし）', 'muted'));
        appendObservationComment(root, '有効な方位値がないため判断保留。');
        return;
      }
      for (const r of [20, 40, 60, 80])
        put('circle', { cx: 370, cy: 125, r, stroke: 'currentColor', opacity: 0.18, fill: 'none' });
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          r = (count[i] / total) * 80;
        put('line', {
          x1: 370,
          y1: 125,
          x2: 370 + r * Math.sin(a),
          y2: 125 - r * Math.cos(a),
          stroke: colors[0],
          'stroke-width': 9,
        });
      }
      for (const [t, x, y] of [
        ['N', 370, 25],
        ['E', 470, 130],
        ['S', 370, 232],
        ['W', 270, 130],
      ])
        put('text', { x, y, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 12 }, t);
      root.append(
        el(
          'p',
          '日別卓越風向の頻度（時別風配図ではない）｜ ' +
            labelSeries(series[0]) +
            ' ｜ ' +
            total +
            '日',
          'muted',
        ),
        svg,
      );
      const names =
        '北 北北東 北東 東北東 東 東南東 南東 南南東 南 南南西 南西 西南西 西 西北西 北西 北北西'.split(
          ' ',
        );
      const ranked = count
        .map((days, index) => ({ days, name: names[index] }))
        .filter((row) => row.days)
        .sort((a, b) => b.days - a.days);
      root.append(el('p', '中心から外に伸びるほど、その方位の日が多い（外周100%、1目盛25%）。'));
      const list = el('ul');
      for (const row of ranked)
        list.append(
          el(
            'li',
            row.name +
              '　' +
              row.days +
              '日 / ' +
              total +
              '日（' +
              Math.round((100 * row.days) / total) +
              '%）',
          ),
        );
      root.append(list);
      appendObservationComment(
        root,
        observationComment(series.slice(0, 1), card, start, end, true),
      );
      appendScientificInsight(root, series.slice(0, 1), card, start, end);
      return;
    }
    const axisKey = JSON.stringify([card.id, series[0].unit]);
    const domainSeries = sums ? [{ values: sums }, ...series] : [...series];
    if (averageWindow && style !== 'stack') {
      for (const item of series) {
        const values = averages.get(item.key);
        if (values?.size) domainSeries.push({ ...item, values });
      }
    }
    let axis = auto ? null : customAxes.get(axisKey) || card.axis || axisMemory.get(axisKey);
    if (!auto && !axis) {
      const a = bounds(domainSeries, null, style);
      axis = [a.lo, a.hi];
      axisMemory.set(axisKey, axis);
    }
    if (options.zoomAxis) axis = options.zoomAxis;
    const b =
      card.style === 'clock' ? clockBounds(domainSeries, axis) : bounds(domainSeries, axis, style);
    const formatAxis = (value) =>
      card.style === 'clock'
        ? clockTickLabel(value)
        : axisTickLabel(value, b.step || axisStep(b, 4));
    if (b.overflow) {
      const warn = el(
        'p',
        options.zoomAxis
          ? '縦軸拡大の範囲外に値があります。「拡大を解除」で元の範囲に戻ります。'
          : '固定軸の範囲外に値があります。矢印で示します。「自動軸」で全値を確認できます。',
        'muted',
      );
      root.append(warn);
    }
    if (options.zoomAxis)
      root.append(el('small', '縦軸拡大 ' + formatAxis(b.lo) + ' ～ ' + formatAxis(b.hi)));
    else if (auto)
      root.append(
        el(
          'small',
          '自動軸 ' + formatAxis(b.lo) + ' ～ ' + formatAxis(b.hi) + '（表示系列に合わせて調整）',
          'muted',
        ),
      );
    else
      root.append(
        el(
          'small',
          '固定軸 ' +
            formatAxis(b.lo) +
            ' ～ ' +
            formatAxis(b.hi) +
            (customAxes.has(axisKey)
              ? '（手動設定）'
              : card.axis
                ? '（項目標準）'
                : '（初回取得時の範囲・画面内で保持）'),
          'muted',
        ),
      );
    if (!auto) {
      const resetAuto = el('button', '自動軸に戻す');
      resetAuto.type = 'button';
      resetAuto.onclick = () => {
        axisMode = 'auto';
        render();
      };
      root.append(resetAuto);
    }
    const ticks = chartAxisTicks(b, card.style === 'clock');
    const x0 = chartAxisLeft(ticks),
      x1 = 715,
      y0 = 54, // Reserve room for taller fallback-font glyphs in narrow SVGs.
      y1 = 250,
      startTime = Date.parse(start),
      days = Math.max(1, Math.round((Date.parse(end) - startTime) / UTC_DAY_MS));
    const barW = chartBarWidth(x1 - x0, days, series.length);
    // Keep complete grouped bars inside the plot, including the first and last dates.
    const barInset = style === 'bar' ? (barW * series.length) / 2 : 0;
    const dateLeft = x0 + barInset,
      dateRight = x1 - barInset,
      x = (d) =>
        dateLeft +
        (dateRight - dateLeft) *
          Math.max(0, Math.min(1, (Date.parse(d) - startTime) / UTC_DAY_MS / days)),
      y = (v) => y1 - (y1 - y0) * rangeFraction(Math.max(b.lo, Math.min(b.hi, v)), b.lo, b.hi);
    const sorted = series.map((item) =>
      [...item.values]
        .filter(([, value]) => Number.isFinite(value))
        .sort(([a], [b]) => a.localeCompare(b)),
    );
    const projected =
      style === 'line'
        ? series.map((item, i) => chartSegments(sorted[i], item, card, x, y, b))
        : [];
    // Shade each observed contiguous segment to the visible zero baseline.
    if (style === 'line') {
      const baseline = y(Math.max(b.lo, Math.min(b.hi, 0)));
      projected.forEach((points, index) => {
        const color = series[index].plotColor || seriesColor(index);
        let d = '';
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1];
          const p = points[i];
          if (!p.connected || !a.inBounds || !p.inBounds || p.x <= a.x) continue;
          d += `M${a.x} ${baseline}L${a.x} ${a.y}L${p.x} ${p.y}L${p.x} ${baseline}Z`;
        }
        if (d)
          put('path', {
            d,
            fill: color,
            'fill-opacity': Math.min(0.16, 0.35 / series.length),
            'pointer-events': 'none',
            'aria-hidden': 'true',
            class: 'nexus-chart-area',
          });
      });
    }
    const bands =
      !card.forecastHistory && style === 'line' && card.period === 'day' ? rangeBands(series) : [];
    if (
      !card.forecastHistory &&
      globalThis.nexusChartLayers &&
      style === 'line' &&
      card.style !== 'stack'
    ) {
      const comparableDatum = sameWaterBasis(series);
      const hasGap = globalThis.nexusChartLayers(
        put,
        series.map((item, i) => ({
          color: item.plotColor || seriesColor(i),
          points: projected[i],
          canBridge: circularPeriod(item.unit) ? null : missingBridge(item, card),
        })),
        {
          fill:
            series.length > 1 &&
            comparableDatum &&
            canShadeSeries(series, card) &&
            !bands.some((band) => band.runs.some((run) => run.length > 1)),
        },
      );
      if (svg.querySelector('.nexus-chart-between'))
        root.append(el('small', '淡い着色：同じ区間に実値がある系列間の範囲', 'muted'));
      if (hasGap) root.append(el('small', '灰色の破線：欠測区間（値の補間はしません）', 'muted'));
      if (series.length > 1 && !comparableDatum)
        root.append(
          el('small', '水位の基準面や観測条件を揃えられないため、系列間の着色なし', 'muted'),
        );
    }
    if (style === 'line' && series.some(ecbSeries))
      root.append(el('small', 'ECB公表日を接続。非公表日の値は表示しません。', 'muted'));
    if (series.some((item) => isCompletePublishedWindow(item.dateMap?.values().next().value)))
      root.append(el('small', '原子力規制委員会公表の09:00～10:00 JST平均', 'muted'));
    const drawGridLine = (value, zero) =>
      put('line', {
        x1: x0,
        x2: x1,
        y1: y(value),
        y2: y(value),
        stroke: 'currentColor',
        opacity: zero ? 0.48 : 0.14,
        'stroke-width': zero ? 1.4 : 1,
        ...(zero ? { 'data-zero-baseline': 'true' } : {}),
      });
    if (card.style !== 'clock' && b.lo <= 0 && b.hi >= 0 && !ticks.some((tick) => tick.zero))
      drawGridLine(0, true);
    for (const { value: v, label, zero } of ticks) {
      drawGridLine(v, zero);
      put(
        'text',
        {
          x: x0 - 10,
          y: y(v) + 4,
          'text-anchor': 'end',
          fill: 'currentColor',
          class: 'world500-axis-label',
          'font-size': 14,
        },
        label,
      );
    }
    const dateTicks = chartDateLabels(start, end);
    for (const [index, { date, label, secondary }] of dateTicks.entries()) {
      const anchor = index === 0 ? 'start' : index === dateTicks.length - 1 ? 'end' : 'middle';
      put(
        'text',
        {
          x: x(date),
          y: 272,
          'text-anchor': anchor,
          fill: 'currentColor',
          class: 'world500-axis-label world500-axis-date',
          'data-axis-date': date,
          'aria-label': date,
          'font-size': 14,
        },
        label,
      );
      if (secondary) {
        put(
          'text',
          {
            x: x(date),
            y: 289,
            'text-anchor': anchor,
            fill: 'currentColor',
            class: 'world500-axis-year',
          },
          secondary,
        );
      }
    }
    put(
      'text',
      { x: 12, y: 28, fill: 'currentColor', 'font-size': 14, class: 'world500-axis-unit' },
      series[0].unit || '単位なし',
    );
    if (bands.length) {
      for (const band of bands) {
        for (const run of band.runs) {
          if (run.length < 2) continue;
          const points = run
            .map((point) => [x(point.date), y(point.upper)])
            .concat(
              run
                .slice()
                .reverse()
                .map((point) => [x(point.date), y(point.lower)]),
            );
          const area = put('polygon', {
            points: points.map((point) => point.join(',')).join(' '),
            fill: '#7599b8',
            opacity: 0.18,
            'data-range-band': band.title,
            'pointer-events': 'none',
          });
          svgNode(area, 'title', {}, band.title + '：同一条件の最高・最低保存値の範囲');
        }
      }
      if (bands.some((band) => band.runs.some((run) => run.length >= 2)))
        root.append(el('small', '淡い帯：同一条件の最高～最低値（欠測日は接続しません）', 'muted'));
    }
    const markers = put('g', { 'data-chart-markers': 'true' });
    let lower = new Map();
    series.forEach((s, i) => {
      const c = s.plotColor || seriesColor(i),
        points = sorted[i];
      let path = '',
        stackUpper = [],
        stackLower = [];
      for (const [index, [d, v]] of points.entries()) {
        const point = projected[i]?.[index];
        const xx = point?.x ?? x(d),
          base = style === 'stack' ? lower.get(d) || 0 : 0,
          top = style === 'stack' ? base + v : v,
          yy = point?.y ?? y(top);
        let p;
        if (style === 'stack') {
          stackUpper.push([xx, yy]);
          stackLower.push([xx, y(base)]);
          lower.set(d, top);
        } else if (style === 'bar') {
          p = put('rect', {
            x: xx + (i - (series.length - 1) / 2) * barW - barW / 2,
            y: Math.min(y(0), yy),
            width: barW,
            height: Math.max(v === 0 ? 0 : 1, Math.abs(y(0) - yy)),
            fill: c,
            opacity: 0.78,
          });
          p = pointMarker(
            markers,
            s.markerIndex ?? i,
            xx + (i - (series.length - 1) / 2) * barW,
            yy,
            c,
          );
        } else {
          path += (point?.connected ? 'L' : 'M') + xx + ' ' + yy + ' ';
          if (points.length <= 120 || !point?.connected)
            p = pointMarker(markers, s.markerIndex ?? i, xx, yy, c);
        }
        if (top < b.lo || top > b.hi)
          p = put(
            'text',
            { x: xx, y: top > b.hi ? y0 + 10 : y1 - 2, fill: c, 'font-size': 12 },
            top > b.hi ? '↑' : '↓',
          );
        if (p) {
          const t = document.createElementNS(svg.namespaceURI, 'title');
          t.textContent =
            d +
            ' ' +
            labelSeries(s) +
            ' ' +
            fmtNumber(v) +
            ' ' +
            s.unit +
            (s.rawValues?.has(d) ? ' ｜ 原値 ' + s.rawValues.get(d) + ' ' + s.rawUnit : '') +
            (card.forecastHistory
              ? ' ｜ 保存予報・' + formatSnapshotLabel(snapshot(s.dateMap.get(d)))
              : '');
          p.append(t);
        }
      }
      if (style === 'stack' && stackUpper.length > 1) {
        const points = stackUpper.concat(stackLower.reverse());
        put('polygon', { points: points.map((p) => p.join(',')).join(' '), fill: c, opacity: 0.7 });
      } else if (style === 'line' && path)
        put('path', {
          d: path,
          fill: 'none',
          stroke: c,
          'stroke-width': 1.7,
          ...(card.forecastHistory ? { 'stroke-dasharray': '6 3' } : {}),
          'stroke-linejoin': 'round',
        });
    });
    if (averageWindow && style !== 'stack') {
      let count = 0;
      series.forEach((item, index) => {
        if (!isDailyScalar(item, card)) return;
        const averaged = averages.get(item.key) || new Map();
        let path = '';
        let previous = null;
        for (const [date, value] of averaged) {
          const consecutive = previous && utcDayNumber(date) - utcDayNumber(previous) === 1;
          path += (consecutive ? 'L' : 'M') + x(date) + ' ' + y(value) + ' ';
          previous = date;
          count++;
        }
        if (path) {
          const color = item.plotColor || seriesColor(index);
          put('path', {
            d: path,
            fill: 'none',
            stroke: color,
            'stroke-width': 2.4,
            'stroke-dasharray': '6 3',
            'data-moving-average': averageWindow,
          });
          for (const [date, value] of averaged) {
            const day = utcDayNumber(date);
            const before = new Date((day - 1) * UTC_DAY_MS).toISOString().slice(0, 10);
            const after = new Date((day + 1) * UTC_DAY_MS).toISOString().slice(0, 10);
            if (!averaged.has(before) && !averaged.has(after)) {
              put('circle', { cx: x(date), cy: y(value), r: 4, fill: color });
            }
          }
        }
      });
      const message = count
        ? averageWindow + '日移動平均（破線・取得済みの連続有効日から算出）'
        : '移動平均：連続する有効日数が不足しています。';
      root.append(el('small', message, 'muted'));
    }
    svg.append(markers);
    root.append(svg);
    analysisPlots.set(
      svg,
      series.filter((item) => isDailyScalar(item, card)),
    );
    if (!card.forecastHistory) appendPressureProfile(root, svg, series);
    attachChartCursor(
      root,
      svg,
      series,
      card,
      start,
      end,
      dateLeft,
      dateRight,
      y0,
      y1,
      x,
      onZoom,
      x0,
      x1,
    );
    if (style === 'bar' && chartBarNeedsDetail(barW))
      root.append(
        el(
          'small',
          '棒が細くなる表示条件です。期間拡大または系列の絞り込みで確認してください。',
          'muted world500-bar-density-note',
        ),
      );
    if (!card.forecastHistory) {
      appendObservationComment(root, observationComment(series, card, start, end, true));
      appendScientificInsight(root, series, card, start, end);
    }
    const legend = el('div', '', 'world500-chart-legend');
    const duplicateIds = duplicateSeriesIds(series);
    series.forEach((s, i) => {
      const item = el('span');
      const sw = el('span', markerSymbols[(s.markerIndex ?? i) % markerSymbols.length] + ' ');
      sw.style.color = s.plotColor || seriesColor(i);
      item.title = labelSeries(s);
      const name = byId.get(s.id)?.name || s.id;
      const duplicate = duplicateIds.has(s.id);
      item.append(sw, document.createTextNode(duplicate ? labelSeries(s) : name));
      legend.append(item);
    });
    root.append(legend);
    const details = el('details', '', 'world500-chart-statistics');
    details.append(
      el('summary', card.forecastHistory ? '保存予報の件数・CSV' : '基礎統計・系列条件・相関'),
    );
    for (const s of series) {
      if (card.forecastHistory) {
        const dates = [...s.values.keys()].sort();
        details.append(
          el(
            'p',
            labelSeries(s) + ' ｜ ' + dates.length + '日 ｜ ' + dates[0] + ' ～ ' + dates.at(-1),
          ),
        );
        continue;
      }
      const a = summary(s.values.values());
      if (!a) continue;
      details.append(
        el(
          'p',
          labelSeries(s) +
            ' ｜ 有効件数 n=' +
            a.n +
            ' ｜ 最小 ' +
            fmtNumber(a.min) +
            ' ｜ 最大 ' +
            fmtNumber(a.max) +
            ' ｜ 平均 ' +
            fmtNumber(a.mean) +
            ' ｜ 中央値 ' +
            fmtNumber(a.median) +
            ' ｜ 標準偏差 ' +
            fmtNumber(a.sd) +
            ' ｜ 単位：' +
            (s.unit || 'なし'),
        ),
      );
    }
    if (!card.forecastHistory && series.length >= 2) {
      const first = series[0];
      for (const s of series.slice(1)) {
        const c = correlation(first.values, s.values);
        if (c)
          details.append(
            el(
              'small',
              labelSeries(first) +
                ' × ' +
                labelSeries(s) +
                '：r=' +
                c.r.toFixed(3) +
                '（共通日 n=' +
                c.n +
                '、因果関係を示さない）',
            ),
          );
      }
    }
    const csv = el('button', '表示系列CSV');
    csv.type = 'button';
    csv.onclick = () => {
      const cell = (v) => {
          let s = String(v ?? '');
          if (typeof v !== 'number' && /^[=+@\-\t\r]/.test(s)) s = "'" + s;
          return '"' + s.replace(/"/g, '""') + '"';
        },
        rows = [
          [
            'date',
            'metric_id',
            'source_id',
            'location_id',
            'data_type',
            'unit',
            'value',
            'original_unit',
            'original_value',
            'series_identity',
          ],
        ];
      for (const s of series)
        for (const [d, v] of s.values)
          rows.push([
            d,
            s.id,
            s.source,
            s.location,
            JSON.parse(s.key)[3],
            s.unit,
            v,
            s.rawUnit || s.unit,
            s.rawValues?.get(d) ?? v,
            card.forecastHistory ? identity(s.dateMap.get(d)) : s.key,
          ]);
      const a = el('a');
      a.download = 'NEXUS_statistics_' + card.id + '_' + start + '_' + end + '.csv';
      a.href = URL.createObjectURL(
        new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], {
          type: 'text/csv;charset=utf-8',
        }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    if (!card.forecastHistory) {
      appendDailyAnalysis(details, series, card);
      appendMadAnalysis(details, series, card);
      appendDistribution(details, series, card);
      appendHeatmap(details, series, card, start, end);
      appendCorrelationMatrix(details, series, card);
    }
    details.append(csv);
    root.append(details);
  }
  function appendEventDetails(parent, rows) {
    const details = el('details', '', 'world500-event-details');
    details.append(el('summary', '出典・計算条件・地点（' + rows.length + '件）'));
    const records = el('ul');
    for (const row of rows) {
      const payload = row.payload;
      const extra = payload.extra || {};
      const record = el('li');
      const source = el('p', '出典：' + (sources[row.source_id]?.[0] || row.source_id));
      if (
        typeof payload.source_url === 'string' &&
        /^https:\/\/[^/\s]+/i.test(payload.source_url)
      ) {
        const link = el('a', '原典');
        link.href = payload.source_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        source.append(' ', link);
      }
      record.append(
        source,
        el('p', '地点：' + displayLocation(row.location_id, payload.location?.name)),
      );
      const conditions = [extra.formula, extra.definition];
      if (Number.isFinite(extra.solar_longitude_deg))
        conditions.push('太陽黄経 ' + extra.solar_longitude_deg + '°');
      if (Number.isFinite(extra.sun_altitude_deg))
        conditions.push('太陽高度 ' + extra.sun_altitude_deg + '°');
      if (Number.isFinite(extra.threshold_deg))
        conditions.push('惑星高度 ' + extra.threshold_deg + '°以上');
      if (extra.weather_evaluated === false) conditions.push('気象未評価');
      if (extra.light_pollution_evaluated === false) conditions.push('光害未評価');
      const specified = [...new Set(conditions.filter(Boolean))];
      if (specified.length) record.append(el('p', '計算条件：' + specified.join(' ／ ')));
      if (payload.quality_flag) record.append(el('p', '品質・注意事項：' + payload.quality_flag));
      records.append(record);
    }
    details.append(records);
    parent.append(details);
  }
  function appendHourlyPlot(parent, row) {
    const payload = row.payload;
    const values = payload.extra?.hourly_values;
    if (!Array.isArray(values) || values.length !== 24 || !payload.canonical_unit) return;
    const hours = new Map(values.entries());
    if (![...hours.values()].some(Number.isFinite)) return;
    const axis = bounds([{ values: hours }], null, 'line');
    const ticks = chartAxisTicks(axis);
    const left = chartAxisLeft(ticks);
    const x = (hour) => left + ((715 - left) * hour) / 23;
    const y = (value) => 186 - 146 * rangeFraction(value, axis.lo, axis.hi);
    const svg = analysisSvg(
      232,
      '時別保存値 ' +
        row.local_date +
        ' JST ｜ ' +
        labelSeries({
          id: row.metric_id,
          source: row.source_id,
          location: row.location_id,
          locationName: payload.location?.name,
        }),
    );
    const put = (tag, attrs, text) => svgNode(svg, tag, attrs, text);
    for (const { value, label, zero } of ticks) {
      put('line', {
        x1: left,
        x2: 715,
        y1: y(value),
        y2: y(value),
        stroke: 'currentColor',
        opacity: zero ? 0.48 : 0.14,
      });
      put(
        'text',
        {
          x: left - 10,
          y: y(value) + 4,
          'text-anchor': 'end',
          fill: 'currentColor',
          class: 'world500-axis-label',
        },
        label,
      );
    }
    const hourLabel = (hour) => String(hour).padStart(2, '0') + ':00';
    for (const hour of [0, 6, 12, 18, 23]) {
      put(
        'text',
        {
          x: x(hour),
          y: 212,
          fill: 'currentColor',
          class: 'world500-axis-label',
          'text-anchor': hour === 0 ? 'start' : hour === 23 ? 'end' : 'middle',
        },
        hourLabel(hour),
      );
    }
    put(
      'text',
      { x: 12, y: 25, fill: 'currentColor', class: 'world500-axis-unit' },
      payload.canonical_unit + ' ｜ JST',
    );
    let path = '';
    let previous = -2;
    const markers = [];
    for (const [hour, value] of hours) {
      if (!Number.isFinite(value)) continue;
      const xx = x(hour),
        yy = y(value);
      path += (hour === previous + 1 ? 'L' : 'M') + xx + ' ' + yy + ' ';
      markers.push([hour, value, xx, yy]);
      previous = hour;
    }
    const baseline = y(Math.max(axis.lo, Math.min(axis.hi, 0)));
    let area = '';
    for (let i = 1; i < markers.length; i++) {
      const [a, , ax, ay] = markers[i - 1];
      const [b, , bx, by] = markers[i];
      if (b !== a + 1) continue;
      area += `M${ax} ${baseline}L${ax} ${ay}L${bx} ${by}L${bx} ${baseline}Z`;
    }
    if (area)
      put('path', {
        d: area,
        fill: seriesColor(0),
        'fill-opacity': 0.16,
        'pointer-events': 'none',
        'aria-hidden': 'true',
        class: 'nexus-chart-area',
      });
    put('path', { d: path, fill: 'none', stroke: seriesColor(0), 'stroke-width': 1.7 });
    for (const [hour, value, xx, yy] of markers) {
      const mark = pointMarker(svg, 0, xx, yy, seriesColor(0));
      svgNode(
        mark,
        'title',
        {},
        hourLabel(hour) + ' JST ｜ ' + fmtNumber(value) + ' ' + payload.canonical_unit,
      );
    }
    svg.classList.add('world500-main-plot');
    parent.append(svg);
    return true;
  }
  function renderEventDay(parent, rows) {
    const metrics = new Map();
    for (const row of rows) {
      if (!metrics.has(row.metric_id)) metrics.set(row.metric_id, new Map());
      const values = metrics.get(row.metric_id);
      const value = formatEventValue(row.payload);
      if (!values.has(value)) values.set(value, []);
      values.get(value).push(row);
    }
    const grid = el('div', '', 'world500-event-grid');
    for (const [metric, values] of metrics) {
      const section = el('section', '', 'world500-event-group');
      section.append(el('h5', byId.get(metric)?.name || metric));
      for (const [value, records] of values) {
        // Keep legacy text intact unless it matches the saved astronomy separators.
        const parts =
          metric === 'AST.29'
            ? value.split(' / ')
            : metric === 'AST.30'
              ? value.split(' ｜ ')
              : [value];
        if (
          metric === 'AST.29' &&
          records.some((row) => row.payload.extra?.not_actual_visibility === true)
        ) {
          const label =
            records[0].data_type === 'FCST' ? '薄明時の気象予報' : '高度条件に基づく候補';
          section.append(el('small', label, 'muted'));
        }
        const hourly = metric === 'SEA.07' && records.map((row) => appendHourlyPlot(section, row));
        if (!hourly || !hourly.some(Boolean))
          for (const part of parts) section.append(el('p', part, 'world500-event-value'));
        appendEventDetails(section, records);
      }
      grid.append(section);
    }
    parent.replaceChildren(grid);
  }
  function appendEventLedger(chart, rows) {
    // collectEvents supplies rows in descending local-date order, including filtered forecasts.
    const dates = new Map();
    for (const row of rows) {
      if (!dates.has(row.local_date)) dates.set(row.local_date, []);
      dates.get(row.local_date).push(row);
    }
    const [latest, ...past] = dates.keys();
    const ledger = el('section', '', 'world500-event-ledger');
    const heading = el('h4', '最新の記録 ');
    const date = el('time', latest);
    date.dateTime = latest;
    heading.append(date);
    const current = el('div', '', 'world500-event-latest');
    renderEventDay(current, dates.get(latest));
    ledger.append(heading, current);
    if (past.length) {
      const history = el('details', '', 'world500-event-history');
      const selected = el('div', '', 'world500-event-selected');
      history.append(el('summary', '過去の記録（' + past.length + '日）'));
      const select = addSelect(
        history,
        '記録日',
        past.map((day) => [day, day]),
        past[0],
        (day) => renderEventDay(selected, dates.get(day)),
      );
      history.append(selected);
      history.addEventListener('toggle', () => {
        if (history.open && !selected.hasChildNodes())
          renderEventDay(selected, dates.get(select.value));
      });
      ledger.append(history);
    }
    chart.append(ledger);
  }
  function addSelect(parent, label, items, value, onchange) {
    const wrap = el('label', '', 'world500-select-field'),
      s = el('select');
    wrap.append(el('span', label, 'world500-select-label'));
    for (const [v, t] of items) s.append(new Option(t, v));
    s.setAttribute('aria-label', label);
    s.value = value;
    s.onchange = () => onchange(s.value);
    wrap.append(s);
    parent.append(wrap);
    return s;
  }
  const favoriteStorageKey = 'nexus.world.analysis.favorites.v1';
  function parseFavorites(raw) {
    try {
      const ids = JSON.parse(raw || '[]');
      if (!Array.isArray(ids)) return new Set();
      const valid = ids.filter((id) => typeof id === 'string' && byId.has(id));
      return new Set(valid.slice(0, 1000));
    } catch {
      return new Set();
    }
  }
  function readFavorites() {
    try {
      return parseFavorites(localStorage.getItem(favoriteStorageKey));
    } catch {
      return new Set();
    }
  }
  const favorites = readFavorites();
  function saveFavorites() {
    try {
      localStorage.setItem(favoriteStorageKey, JSON.stringify([...favorites]));
    } catch {
      // The current session remains usable when storage is unavailable.
    }
  }
  const chartSelectionKey = 'nexus.world.analysis.chartSelection.v1';
  function chartSelectionId(card, view) {
    return view + ':' + card.metrics.map((metric) => metric.id).join(',');
  }
  function parseChartSelection(raw) {
    try {
      const entries = JSON.parse(raw || '[]');
      if (!Array.isArray(entries)) return new Map();
      return new Map(
        entries
          .filter(
            (entry) =>
              Array.isArray(entry) &&
              typeof entry[0] === 'string' &&
              entry[0].length <= 4000 &&
              typeof entry[1] === 'boolean',
          )
          .slice(0, 2000),
      );
    } catch {
      return new Map();
    }
  }
  function readChartSelection() {
    try {
      return parseChartSelection(localStorage.getItem(chartSelectionKey));
    } catch {
      return new Map();
    }
  }
  const chartSelection = readChartSelection();
  function saveChartSelection() {
    try {
      localStorage.setItem(chartSelectionKey, JSON.stringify([...chartSelection]));
    } catch {
      // Keep the current session usable when storage is unavailable.
    }
  }
  function defaultChartSelection(card, view, direct, favoriteOnly) {
    return direct || favoriteOnly || view === 'detail' || card.metrics.length > 1;
  }
  let mode = 'all',
    axisMode = 'auto',
    graphMode = 'integrated',
    cursorScope = 'theme',
    favoritesOnly = false;
  let chartDetails = null;
  let detailsPanel = null;
  function cancel() {
    generation++;
    chartDetails?.close();
    insightController?.abort();
    generationController?.abort();
    generationController = null;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    for (const job of queue) job.reject(Error('cancelled'));
    queue = [];
    pump();
  }
  function leave() {
    cancel();
    const root = $('world500Chart');
    root.replaceChildren();
    delete root.dataset.cursorDate;
  }
  function refresh() {
    sharedHistory?.clear();
    onRefresh();
    cache.clear();
    render();
  }
  function render() {
    cancel();
    const token = generation,
      root = $('world500Chart'),
      status = $('world500ChartStatus'),
      end = $('world500Date').value,
      kind = $('world500Series').value,
      period = Number($('world500Period').value),
      selected = $('world500Metric').value,
      c = cfg();
    root.replaceChildren();
    delete root.dataset.cursorDate;
    installObservationCommentStyle();
    if (!validDate(end) || !Number.isInteger(period) || period < 1 || period > 3650) return;
    if (!c) {
      status.textContent = '既存Supabaseの接続設定が必要です';
      return;
    }
    const start = shift(end, 1 - period),
      all = makeCards(selected === '__all__' ? catalog : catalog.filter((m) => m.id === selected)),
      filtered = all.filter((x) => mode === 'all' || x.category === mode),
      allCards = graphMode === 'integrated' ? makeIntegratedCards(filtered) : filtered,
      cards = favoritesOnly ? allCards.filter((card) => favorites.has(card.id)) : allCards;
    status.textContent =
      start +
      ' ～ ' +
      end +
      ' JST ｜ ' +
      cards.length +
      'グラフ枠・順次描画｜ 月次・年次は選択期間の対象期間終了日';
    const controls = el('div');
    controls.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin:12px 0';
    addSelect(controls, '分野', [['all', '全分野'], ...Object.entries(groups)], mode, (v) => {
      mode = v;
      render();
    });
    addSelect(
      controls,
      '縦軸',
      [
        ['auto', '自動調整（表示系列に合わせる）'],
        ['fixed', '固定（標準・初回・手動範囲）'],
      ],
      axisMode,
      (v) => {
        axisMode = v;
        render();
      },
    );
    addSelect(
      controls,
      'グラフ構成',
      [
        ['integrated', '統合比較'],
        ['detail', '従来の個別表示'],
      ],
      graphMode,
      (value) => {
        graphMode = value;
        render();
      },
    );
    addSelect(
      controls,
      'カーソル同期',
      [
        ['theme', '同じテーマ'],
        ['all', '全グラフ'],
        ['off', '同期なし'],
      ],
      cursorScope,
      (value) => {
        cursorScope = value;
        delete root.dataset.cursorDate;
        for (const family of root.querySelectorAll('.world500-theme')) {
          delete family.dataset.cursorDate;
        }
      },
    );
    addSelect(
      controls,
      '表示対象',
      [
        ['all', 'すべて'],
        ['favorites', 'お気に入りのみ'],
      ],
      favoritesOnly ? 'favorites' : 'all',
      (value) => {
        favoritesOnly = value === 'favorites';
        render();
      },
    );
    root.append(
      controls,
      el('small', '解析表示 rev. distribution-9', 'muted'),
      el(
        'p',
        '統合比較：比較可能な系列を1グラフに重ね、チェックで表示を切り替えます。13系列以上は初期表示12系列・全選択可能。異なる軸はテーマ内で日付を同期します。実測・解析・計算・派生・予報は混合しません。',
        'muted',
      ),
    );
    const activate = new Map(),
      ready = new Set(),
      panels = makePanels(cards),
      audit = auditClassification();
    status.textContent +=
      ' ｜ ' +
      panels.length +
      'テーマ ｜ カタログ ' +
      audit.total +
      '項目 / 対応 ' +
      audit.supported +
      ' / 未対応 ' +
      audit.pending +
      ' / 分類外 ' +
      audit.unclassified.length;
    appendCrossAnalysis(root);
    const workspace = el('div', '', 'world500-analysis-workspace');
    const picker = el('section', '', 'world500-chart-picker');
    picker.setAttribute('aria-label', 'グラフ一覧');
    const layout = el('div');
    workspace.append(picker, layout);
    root.append(workspace);
    const selectedCount = el('p', '', 'muted');
    const search = el('input', '', 'world500-picker-search');
    search.type = 'search';
    search.placeholder = 'グラフ・項目名を検索';
    search.setAttribute('aria-label', 'グラフ検索');
    const tools = el('div', '', 'world500-picker-tools');
    const list = el('div', '', 'world500-picker-list');
    const toggles = el('div', '', 'world500-picker-toggles');
    picker.append(el('h3', 'グラフ一覧'), selectedCount, search, tools, toggles, list);
    const slots = [];
    const mountedByFamily = new Map();
    let mountedCount = 0;
    const pickerGroups = new Map();
    const categoryGroups = new Map();
    let typeFilter = 'all';
    const toggleButtons = new Map();
    function toggleTargets(choice) {
      return slots.filter((slot) => {
        const single = slot.card.metrics.length === 1;
        return matches(slot) && (choice === 'all' || (choice === 'single' ? single : !single));
      });
    }
    function syncToggleButtons() {
      for (const [choice, button] of toggleButtons) {
        const targets = toggleTargets(choice);
        button.disabled = targets.length === 0;
        button.setAttribute(
          'aria-pressed',
          String(targets.length > 0 && targets.every((slot) => slot.checkbox.checked)),
        );
      }
    }
    function updateStatus() {
      syncToggleButtons();
      selectedCount.textContent = '表示 ' + mountedCount + ' / ' + slots.length + ' グラフ';
      for (const group of categoryGroups.values()) {
        group.heading.hidden = group.families.every((family) => family.hidden);
      }
    }
    function matches(slot) {
      const query = search.value.trim().toLowerCase();
      const n = slot.card.metrics.length;
      return (
        (typeFilter === 'all' || (typeFilter === 'multi' ? n > 1 : n === 1)) &&
        slot.searchText.includes(query)
      );
    }
    function updatePicker() {
      for (const slot of slots) slot.row.hidden = !matches(slot);
      syncToggleButtons();
      for (const group of pickerGroups.values()) {
        group.detail.hidden = group.slots.every((slot) => slot.row.hidden);
        if (search.value.trim()) group.detail.open = !group.detail.hidden;
      }
    }
    search.oninput = updatePicker;
    addSelect(
      picker,
      '一覧の種類',
      [
        ['all', 'すべて'],
        ['multi', '複合グラフ'],
        ['single', '単一グラフ'],
      ],
      typeFilter,
      (value) => {
        typeFilter = value;
        updatePicker();
      },
    );
    function setSlot(slot, show, remember = true) {
      if (remember) chartSelection.set(slot.key, show);
      slot.checkbox.checked = show;
      let delta = 0;
      if (show && !slot.panel) {
        slot.panel = slot.mount();
        delta = 1;
      } else if (!show && slot.panel) {
        observer?.unobserve(slot.panel);
        activate.delete(slot.panel);
        ready.delete(slot.panel);
        if (detailsPanel === slot.panel) chartDetails.close();
        slot.panel.remove();
        slot.panel = null;
        delta = -1;
      }
      if (delta) {
        mountedCount += delta;
        const count = (mountedByFamily.get(slot.family) || 0) + delta;
        if (count) mountedByFamily.set(slot.family, count);
        else mountedByFamily.delete(slot.family);
        slot.family.hidden = count === 0;
      }
    }
    for (const [label, choice] of [
      ['表示候補をすべて選択', 'all'],
      ['複合のみ表示', 'multi'],
      ['表示候補を全解除', 'none'],
    ]) {
      const button = el('button', label);
      button.type = 'button';
      button.onclick = () => {
        for (const slot of slots) {
          if (choice === 'multi' || matches(slot)) {
            setSlot(slot, choice === 'all' || (choice === 'multi' && slot.card.metrics.length > 1));
          }
        }
        saveChartSelection();
        updateStatus();
      };
      tools.append(button);
    }
    for (const [label, choice] of [
      ['単一グラフのみチェック', 'single'],
      ['複合グラフのみチェック', 'multi'],
      ['すべての項目をチェック', 'all'],
    ]) {
      const button = el('button', label);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.title = '現在の表示候補だけを一括選択・解除';
      toggleButtons.set(choice, button);
      button.onclick = () => {
        const targets = toggleTargets(choice);
        const show = !targets.every((slot) => slot.checkbox.checked);
        for (const slot of targets) setSlot(slot, show);
        saveChartSelection();
        updateStatus();
      };
      toggles.append(button);
    }
    const drawing = new Set();
    function inViewport(panel) {
      const rect = panel.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    }
    async function drawReadyPanels() {
      if (!ready.size || token !== generation || drawing.size >= 2) return;
      const candidates = [...ready].sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
      const visible = ready.has(detailsPanel) ? detailsPanel : candidates.find(inViewport);
      // Keep sequential drawing unless a previous request has scrolled out of view.
      if (drawing.size && (!visible || [...drawing].some(inViewport))) return;
      const panel = visible || candidates[0];
      ready.delete(panel);
      const open = activate.get(panel);
      activate.delete(panel);
      observer?.unobserve(panel);
      drawing.add(panel);
      try {
        await open();
      } finally {
        drawing.delete(panel);
        if (ready.size && token === generation) requestAnimationFrame(() => void drawReadyPanels());
      }
    }
    function queuePanel(panel) {
      if (activate.has(panel)) ready.add(panel);
    }
    if (typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(
        (entries) => {
          if (token !== generation) return;
          for (const entry of entries) {
            if (entry.isIntersecting || entry.target === detailsPanel) queuePanel(entry.target);
            else ready.delete(entry.target);
          }
          void drawReadyPanels();
        },
        { rootMargin: '250px 0px' },
      );
    }
    function registerPanel(panel, open) {
      activate.set(panel, open);
      if (observer) observer.observe(panel);
    }
    if (favoritesOnly && !cards.length)
      layout.append(el('p', 'この条件に一致するお気に入りグラフはありません。', 'muted'));
    let lastCategory = '';
    for (const theme of panels) {
      if (theme.category !== lastCategory) {
        const heading = el('h3', groups[theme.category] || theme.category);
        layout.append(heading);
        categoryGroups.set(theme.category, { heading, families: [] });
        lastCategory = theme.category;
      }
      const family = el('section', '', 'world500-theme');
      family.dataset.theme = theme.key;
      family.style.cssText =
        'border:1px solid rgba(127,127,127,.24);border-radius:14px;padding:14px;margin:18px 0;min-width:0';
      family.append(el('h3', theme.title + '（' + theme.metrics.length + '項目）'));
      const familyGrid = el('div', '', 'world500-theme-grid');
      family.append(familyGrid);
      layout.append(family);
      family.hidden = true;
      categoryGroups.get(theme.category).families.push(family);
      let pickerGroup = pickerGroups.get(theme.category);
      if (!pickerGroup) {
        const detail = el('details');
        detail.open = mode !== 'all' || theme.category === 'WX' || pickerGroups.size === 0;
        detail.append(el('summary', groups[theme.category] || theme.category));
        list.append(detail);
        pickerGroup = { detail, slots: [] };
        pickerGroups.set(theme.category, pickerGroup);
      }
      function mountCard(card, slot) {
        const panel = el('section', '', 'world500-item world500-chart-card');
        panel.dataset.chartId = card.id;
        const title = card.title + ' ｜ ' + (card.unit || '単位なし');
        const periodLabel =
          card.period === 'day' ? '日別' : card.period === 'month' ? '月次' : '年次';
        const heading = el('h4', title + ' ｜ ' + periodLabel);
        panel.append(heading);
        function labelKind(label = '') {
          heading.textContent = title + (label ? ' ｜ ' + label : '') + ' ｜ ' + periodLabel;
        }
        const actions = el('div', '', 'world500-chart-actions');
        const favorite = el('button');
        const full = el('button', '全画面表示');
        favorite.type = full.type = 'button';
        function updateFavorite() {
          const active = favorites.has(card.id);
          favorite.textContent = active ? 'お気に入り解除' : 'お気に入り登録';
          favorite.setAttribute('aria-pressed', String(active));
        }
        favorite.onclick = () => {
          if (favorites.has(card.id)) favorites.delete(card.id);
          else favorites.add(card.id);
          saveFavorites();
          updateFavorite();
          if (favoritesOnly) render();
        };
        updateFavorite();
        full.onclick = () => {
          const fullscreen = document.fullscreenElement === panel;
          chartDetails.close();
          const change = fullscreen ? document.exitFullscreen() : panel.requestFullscreen();
          change.catch(() => detailsButton.focus());
        };
        panel.addEventListener('fullscreenchange', () => {
          const active = document.fullscreenElement === panel;
          full.textContent = active ? '全画面を閉じる' : '全画面表示';
        });
        actions.append(favorite);
        if (typeof panel.requestFullscreen === 'function') actions.append(full);
        const metricDetails = el('details');
        metricDetails.append(
          el('summary', '対象項目（' + card.metrics.length + '）'),
          el('small', card.metrics.map((m) => m.name).join(' / '), 'muted'),
        );
        for (const metric of card.metrics) {
          const notice = storageNotice(metric);
          if (notice) metricDetails.append(el('p', metric.id + ' ' + notice));
        }
        const holder = el('div', '', 'world500-card-controls'),
          msg = el('p', '表示位置に近づくと読み込みます。', 'muted world500-card-status'),
          chart = el('div');
        const content = el('div', '', 'world500-chart-detail-content');
        content.hidden = true;
        content.append(actions, metricDetails, holder);
        const preview = el('div', '', 'world500-chart-preview');
        const detailsButton = el('button', '', 'world500-chart-details-button');
        detailsButton.type = 'button';
        detailsButton.setAttribute('aria-label', card.title + 'の詳細・設定を開く');
        detailsButton.setAttribute('aria-haspopup', 'dialog');
        chart.inert = true;
        preview.append(detailsButton, msg, chart);
        panel.append(preview, content);
        function openChartDetails() {
          chartDetails ||= window.NexusChartBottomSheet.create();
          chartDetails.close();
          detailsPanel = panel;
          preview.style.height = preview.offsetHeight + 'px';
          chart.inert = false;
          content.append(msg, chart);
          content.hidden = false;
          chartDetails.open({
            title: card.title + ' の詳細・設定',
            content,
            host: panel,
            trigger: detailsButton,
            onClose() {
              content.hidden = true;
              chart.inert = true;
              preview.append(msg, chart);
              preview.style.height = '';
              panel.append(content);
              detailsPanel = null;
            },
          });
          queuePanel(panel);
          void drawReadyPanels();
        }
        // Keep normal scrolling and dragging distinct from a deliberate tap/click.
        let press = null;
        let moved = false;
        detailsButton.addEventListener('pointerdown', (event) => {
          if (!event.isPrimary || event.button !== 0) return;
          press = { id: event.pointerId, x: event.clientX, y: event.clientY };
          moved = false;
        });
        function trackMovement(event) {
          if (
            press?.id === event.pointerId &&
            Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8
          )
            moved = true;
        }
        detailsButton.addEventListener('pointermove', trackMovement);
        detailsButton.addEventListener('pointerup', (event) => {
          trackMovement(event);
          if (press?.id === event.pointerId) press = null;
        });
        function cancelPress(event) {
          if (press?.id !== event.pointerId) return;
          moved = true;
          press = null;
        }
        detailsButton.addEventListener('pointercancel', cancelPress);
        detailsButton.addEventListener('pointerleave', cancelPress);
        detailsButton.onclick = (event) => {
          // Keyboard and assistive-technology activation has detail 0.
          if (event.detail === 0 || !moved) openChartDetails();
        };
        panel.addEventListener('fullscreenchange', () => {
          if (detailsPanel === panel) chartDetails.close();
        });
        const next = slots
          .slice(slots.indexOf(slot) + 1)
          .find((other) => other.family === family && other.panel?.parentNode === familyGrid);
        if (next) familyGrid.insertBefore(panel, next.panel);
        else familyGrid.append(panel);
        let started = false,
          serial = 0,
          location = '',
          allSeries = [],
          eventRows = [],
          snapshotChoice = '',
          sampledLocations = [],
          preferredLocations = null;
        const locationNames = new Map();
        let locationSelect = null;
        let cardKind = kind;
        let discoveryRows = [];
        const active = () => token === generation && panel.isConnected;
        function paint() {
          chart.replaceChildren();
          labelKind(types?.[cardKind] || cardKind);
          if (card.style === 'event') {
            let rows = eventRows;
            if (cardKind === 'FCST' && rows.length) {
              const shots = [...new Set(rows.map(snapshot))].sort().reverse();
              if (!shots.includes(snapshotChoice)) snapshotChoice = shots[0];
              addSelect(
                chart,
                '予報スナップショット',
                shots.map((s) => [s, formatSnapshotLabel(s)]),
                snapshotChoice,
                (v) => {
                  snapshotChoice = v;
                  paint();
                },
              );
              rows = rows.filter((r) => snapshot(r) === snapshotChoice);
            }
            if (!rows.length) {
              chart.append(el('p', '有効データなし（時刻・分類・イベント記録なし）', 'muted'));
              appendObservationComment(chart, eventComment(rows), 'イベント記録の集計');
              return;
            }
            appendEventLedger(chart, rows);
            const clocks = clockSeries(rows);
            if (clocks.length) {
              const clockNote = '時刻グラフ（JST、日付をまたぐイベントは上の記録）';
              chart.append(el('p', clockNote, 'muted'));
              drawSelectable(
                chart,
                clocks,
                { ...card, style: 'clock', axis: [0, 24] },
                start,
                end,
                axisMode === 'auto',
              );
            }
            appendObservationComment(chart, eventComment(rows), 'イベント記録の集計');
            return;
          }
          let list = allSeries;
          const latestMode = '__latest_each_series__';
          const historyMode = '__daily_saved_forecasts__';
          let forecastHistory = false;
          if (cardKind === 'FCST' && list.length) {
            const shots = [...new Set(list.map((s) => s.snapshot))].sort().reverse();
            const history =
              card.period === 'day' && ['line', 'bar'].includes(card.style)
                ? dailyForecastHistory(list)
                : [];
            const options = [[latestMode, '各系列の最新取得（系列ごと1予報回）']];
            if (history.length)
              options.unshift([historyMode, '日別の保存予報履歴（標準・実測ではない）']);
            options.push(...shots.map((s) => [s, formatSnapshotLabel(s)]));
            if (!options.some(([value]) => value === snapshotChoice))
              snapshotChoice = history.length ? historyMode : latestMode;
            addSelect(chart, '予報スナップショット', options, snapshotChoice, (v) => {
              snapshotChoice = v;
              paint();
            });
            const latest = snapshotChoice === latestMode;
            forecastHistory = snapshotChoice === historyMode;
            if (forecastHistory) {
              labelKind('保存予報履歴（実測ではない）');
              list = history;
              chart.append(
                el(
                  'small',
                  card.category === 'WX' && card.style === 'line'
                    ? '破線と面は各対象日の最新保存予報の推移です。異なる予報回を含み、実測値ではありません。予報時刻が不明な行を除き、欠測日はつなぎません。日別の時刻はグラフ直下とCSVで確認できます。'
                    : '各対象日・同じ系列の最新保存予報を表示。予報時刻を確認できない行は除外し、異なる予報回は接続しません。実測ではなく、欠測は補いません。日別の時刻はグラフ直下とCSVで確認できます。',
                  'muted',
                ),
              );
            } else if (latest) {
              list = latestForecastSeries(list);
            } else {
              list = list.filter((s) => s.snapshot === snapshotChoice);
            }
            const metricCount = new Set(list.map((s) => s.id)).size;
            const countLabel = '抽出後：' + metricCount + '項目・' + list.length + '系列（選択前）';
            chart.append(el('p', countLabel, 'muted'));
            if (latest) {
              chart.append(
                el(
                  'small',
                  '取得時刻・モデル初期時刻が異なる場合があります。同一予報回ではありません。系列ごとの時刻はグラフ直下で確認できます。',
                  'muted',
                ),
              );
            }
          }
          if (!list.length) {
            const notice = card.metrics.length === 1 && storageNotice(card.metrics[0]);
            chart.append(
              el('p', notice || '有効データなし（未取得・欠測・対象外など）。', 'muted'),
            );
            appendObservationComment(chart, observationComment([], card, start, end));
            return;
          }
          if (
            cardKind === 'ANALYSIS' &&
            list.some((s) => ['om_archive', 'om_hourly_archive'].includes(s.source))
          ) {
            labelKind('再解析（原典遅延）');
            chart.append(
              el(
                'small',
                '再解析の収集対象は最新5日を除きます。保存済みの予報は保存種別を予報に切り替えて確認できます（再解析・実測とは別系列）。',
                'muted',
              ),
            );
          }
          if (card.style === 'index') {
            const normalized = indexSeries(list);
            if (normalized) {
              chart.append(
                el(
                  'p',
                  '共通基準日 ' +
                    normalized.base +
                    ' = 100 ｜ 正の実値のみ、原値はツールチップとCSVで確認',
                  'muted',
                ),
              );
              list = normalized.series;
            } else
              chart.append(
                el('p', '共通の正の基準値がないため指数化せず、元の単位別に表示します。', 'muted'),
              );
          }
          if (card.style === 'convert') {
            chart.append(
              el(
                'p',
                '濃度増加量をppb/年へ換算（1 ppm = 1000 ppb、1 ppt = 0.001 ppb）。放射強制力や温暖化寄与の比較ではありません。',
                'muted',
              ),
            );
            list = convertGasGrowth(list);
          }
          const unitGroups = new Map();
          for (const s of list) {
            if (!unitGroups.has(s.unit)) unitGroups.set(s.unit, []);
            unitGroups.get(s.unit).push(s);
          }
          for (const [unit, ss] of unitGroups) {
            const sub = el('div');
            chart.append(sub);
            let axisSettings = null;
            if (card.style !== 'rose' && axisMode === 'fixed') {
              const key = JSON.stringify([card.id, unit]),
                range =
                  customAxes.get(key) ||
                  (unit === card.unit ? card.axis : null) ||
                  axisMemory.get(key);
              const axisBox = el('div');
              axisBox.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center';
              const min = el('input'),
                max = el('input');
              for (const [input, label, value] of [
                [min, '縦軸最小値', range?.[0]],
                [max, '縦軸最大値', range?.[1]],
              ]) {
                input.type = 'number';
                input.step = 'any';
                input.setAttribute('aria-label', label);
                input.placeholder = label;
                input.style.maxWidth = '120px';
                if (Number.isFinite(value)) input.value = String(value);
              }
              const apply = el('button', '固定範囲を設定'),
                reset = el('button', '標準範囲に戻す'),
                hint = el('small');
              apply.type = reset.type = 'button';
              apply.onclick = () => {
                const a = Number(min.value),
                  b = Number(max.value);
                if (
                  !min.value ||
                  !max.value ||
                  !Number.isFinite(a) ||
                  !Number.isFinite(b) ||
                  a >= b
                ) {
                  hint.textContent = '最小値 < 最大値の数値を指定してください';
                  return;
                }
                customAxes.set(key, [a, b]);
                paint();
              };
              reset.onclick = () => {
                customAxes.delete(key);
                axisMemory.delete(key);
                paint();
              };
              axisBox.append(min, max, apply, reset, hint);
              axisSettings = el('details');
              axisSettings.append(el('summary', '縦軸設定'), axisBox);
            }
            drawSelectable(
              sub,
              ss,
              {
                ...card,
                axis: unit === card.unit ? card.axis : null,
                latestForecast: cardKind === 'FCST' && snapshotChoice === latestMode,
                forecastHistory,
                style:
                  forecastHistory && card.category !== 'WX' && card.style === 'line'
                    ? 'points'
                    : card.style,
              },
              start,
              end,
              axisMode === 'auto',
            );
            if (axisSettings) sub.append(axisSettings);
          }
        }
        async function load(loc, force = false) {
          if (!loc || !active()) return;
          const n = ++serial;
          location = loc;
          labelKind();
          if (loc === '__none__') {
            chart.replaceChildren();
            msg.textContent = '観測ログで選択した地点なし。地点を個別に選択できます。';
            return;
          }
          const preferred = loc === '__preferred__';
          const target = preferred ? preferredLocations : loc;
          msg.textContent = '取得中…';
          chart.replaceChildren();
          try {
            const rows = await records(
              card,
              cardKind,
              start,
              end,
              c,
              loc === '__sampled__' ? sampledLocations : target,
              token,
              force,
            );
            if (!active() || n !== serial) return;
            for (const record of rows) {
              if (record.payload?.location?.name) {
                locationNames.set(record.location_id, record.payload.location.name);
              }
            }
            if (locationSelect) {
              for (const option of locationSelect.options) {
                if (!['__sampled__', '__preferred__', '__none__'].includes(option.value)) {
                  option.textContent = displayLocation(
                    option.value,
                    locationNames.get(option.value),
                  );
                  option.title = option.value;
                }
              }
            }
            const shared = preferred && card.category === 'AST';
            const shown = shared ? preferSharedAstroRows(rows) : rows;
            allSeries = card.style === 'event' ? [] : collectSeries(shown, card, cardKind);
            eventRows = card.style === 'event' ? collectEvents(shown, card, cardKind) : [];
            const label = preferred
              ? '観測ログの選択地点（' + preferredLocations.length + '系列地点）'
              : loc === '__sampled__'
                ? '候補地点比較（' + sampledLocations.length + '地点）'
                : displayLocation(loc, locationNames.get(loc));
            msg.textContent =
              (card.style === 'event' ? '' : label + ' ｜ ') +
              (types?.[cardKind] || cardKind) +
              ' ｜ 保存行数：' +
              rows.length +
              ' 件 ｜ ' +
              (card.style === 'event'
                ? '有効イベント：' + eventRows.length + ' 件'
                : '有効系列：' + allSeries.length + ' 系列') +
              '（不完全集計は除外）';
            msg.title = preferred
              ? preferredLocations.join(' / ')
              : loc === '__sampled__'
                ? sampledLocations.join(' / ')
                : loc;
            paint();
          } catch (e) {
            if (active() && n === serial) {
              msg.textContent = '取得失敗：' + e.message;
              appendObservationComment(chart, 'データ取得に失敗したため判断保留。');
            }
          }
        }
        async function showLocations(nextKind) {
          cardKind = nextKind;
          labelKind();
          serial++;
          location = '';
          locationSelect = null;
          sampledLocations = [];
          preferredLocations = null;
          allSeries = [];
          eventRows = [];
          snapshotChoice = '';
          holder.replaceChildren();
          chart.replaceChildren();
          const kinds = availableKinds(discoveryRows);
          if (kind === 'AUTO') {
            const options = kinds.length
              ? kinds.map((entry) => [
                  entry.kind,
                  (types?.[entry.kind] || entry.kind) + '（候補 ' + entry.count + ' 項目）',
                ])
              : ['OBS', 'ANALYSIS', 'DERIVED', 'CALC', 'FCST'].map((value) => [
                  value,
                  types?.[value] || value,
                ]);
            addSelect(holder, '保存種別', options, cardKind, (value) => showLocations(value));
          }
          const counts = new Map();
          for (const record of discoveryRows) {
            if (record.data_type !== cardKind) continue;
            if (!counts.has(record.location_id)) counts.set(record.location_id, new Set());
            counts.get(record.location_id).add(record.metric_id);
          }
          const locs = [...counts]
            .sort(
              (a, b) =>
                Number(b[0].startsWith('tsukamoto')) - Number(a[0].startsWith('tsukamoto')) ||
                b[1].size - a[1].size ||
                a[0].localeCompare(b[0]),
            )
            .map((entry) => entry[0]);
          preferredLocations = preferredAstroLocations(
            card,
            cardKind,
            locs,
            getAstronomySelection(),
          );
          if (locs.length || preferredLocations !== null) {
            sampledLocations = locs.slice(0, 12);
            const compare =
              card.integrated ||
              card.style === 'index' ||
              (['CLM', 'EQ', 'RIV', 'SEA', 'GLB'].includes(card.category) &&
                card.metrics.length > 1);
            const options = locs.map((loc) => [loc, displayLocation(loc, locationNames.get(loc))]);
            if (compare && sampledLocations.length > 1)
              options.unshift(['__sampled__', '候補地点を比較（最大12地点）']);
            if (preferredLocations !== null) {
              const preferredOption = preferredLocations.length
                ? ['__preferred__', '観測ログの選択地点（' + preferredLocations.length + '）']
                : ['__none__', '観測ログの選択地点なし'];
              options.unshift(preferredOption);
            }
            locationSelect = addSelect(holder, '地点', options, options[0][0], (value) =>
              load(value),
            );
            locationSelect.title =
              '保存地点候補（最大200行から抽出）。内部IDは詳細で確認できます。';
            for (const option of locationSelect.options) option.title = option.value;
            location = locationSelect.value;
          }
          const manual = el('input');
          manual.placeholder = '正確な地点ID（任意）';
          manual.setAttribute('aria-label', '正確な地点ID');
          manual.maxLength = 160;
          const go = el('button', '地点IDで取得');
          go.type = 'button';
          go.onclick = () => load(manual.value.trim());
          const refresh = el('button', '再取得');
          refresh.type = 'button';
          refresh.onclick = () => (location ? load(location, true) : retryDiscovery());
          const advanced = el('details', '', 'world500-card-advanced');
          const advancedControls = el('div', '', 'world500-advanced-controls');
          advancedControls.append(manual, go, refresh);
          advanced.append(el('summary', '地点ID・再取得'), advancedControls);
          holder.append(advanced);
          if (location) await load(location);
          else {
            msg.textContent = '選択期間・種別の保存地点候補なし（最大200行の検索）。';
            appendObservationComment(
              chart,
              '保存地点が確認できないため、観測内容を評価できません。',
            );
          }
        }
        function retryDiscovery() {
          started = false;
          open(true);
        }
        async function open(force = false) {
          if (started || !active()) return;
          started = true;
          msg.textContent = '地点候補を検索中…';
          try {
            discoveryRows = await discover(card, kind, start, end, c, token, force);
            if (!active()) return;
            const nextKind =
              kind === 'AUTO' ? availableKinds(discoveryRows)[0]?.kind || 'ANALYSIS' : kind;
            await showLocations(nextKind);
          } catch (error) {
            if (active()) {
              msg.textContent = '地点検索失敗：' + error.message;
              const retry = el('button', '地点を再検索');
              retry.type = 'button';
              retry.onclick = retryDiscovery;
              holder.replaceChildren(retry);
              appendObservationComment(chart, '地点を確認できないため判断保留。');
            }
          }
        }
        registerPanel(panel, open);
        return panel;
      }
      for (const card of theme.cards) {
        const key = chartSelectionId(card, graphMode);
        const row = el('label', '', 'world500-picker-row');
        const checkbox = el('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.chartChoice = card.id;
        const count = el('span', String(card.metrics.length));
        count.title = '構成パラメータ数';
        row.append(checkbox, el('span', card.title), count);
        pickerGroup.detail.append(row);
        const slot = {
          card,
          key,
          row,
          checkbox,
          family,
          searchText: [card.title, ...card.metrics.map((metric) => metric.id + ' ' + metric.name)]
            .join(' ')
            .toLowerCase(),
          panel: null,
          mount: () => mountCard(card, slot),
        };
        slots.push(slot);
        pickerGroup.slots.push(slot);
        checkbox.onchange = () => {
          setSlot(slot, checkbox.checked);
          saveChartSelection();
          updateStatus();
        };
      }
    }
    for (const slot of slots) {
      const direct = selected !== '__all__';
      const initial =
        direct ||
        favoritesOnly ||
        (chartSelection.get(slot.key) ??
          defaultChartSelection(slot.card, graphMode, direct, favoritesOnly));
      setSlot(slot, initial, false);
    }
    updateStatus();
    updatePicker();
    const pendingItems = catalog.filter(
      (m) => !m.supported && (mode === 'all' || m.category === mode),
    );
    if (!favoritesOnly && selected === '__all__' && pendingItems.length) {
      const pendingBox = el('section', '', 'world500-item');
      pendingBox.append(
        el('h3', '取得機能未対応 ' + pendingItems.length + '項目（値なし・グラフ未描画）'),
      );
      const pendingGroups = new Map();
      for (const item of pendingItems) {
        const t = themeFor(item);
        if (!pendingGroups.has(t.key)) pendingGroups.set(t.key, { title: t.title, items: [] });
        pendingGroups.get(t.key).items.push(item);
      }
      for (const group of pendingGroups.values()) {
        const detail = el('details');
        detail.append(el('summary', group.title + '（' + group.items.length + '）'));
        for (const item of group.items)
          detail.append(
            el('p', item.id + ' ' + item.name + ' ｜ ' + (item.blocker || '取得未対応')),
          );
        pendingBox.append(detail);
      }
      root.append(pendingBox);
    }
    if (!observer && activate.size) {
      queuePanel(activate.keys().next().value);
      void drawReadyPanels();
    }
  }
  return {
    makeCards,
    makeIntegratedCards,
    storageNotice,
    rangeBands,
    pressureProfiles,
    PROFILE_TYPES,
    availableKinds,
    makePanels,
    themeFor,
    auditClassification,
    collectEvents,
    collectSeries,
    calendarStep,
    missingBridge,
    sameWaterBasis,
    indexSeries,
    convertGasGrowth,
    clockSeries,
    observationComment,
    eventComment,
    commentKeywordParts,
    displayLocation,
    formatSnapshotLabel,
    latestForecastSeries,
    dailyForecastHistory,
    formatSeriesValue,
    formatEventValue,
    preferredAstroLocations,
    chartDateAtFraction,
    chartBarWidth,
    chartBarNeedsDetail,
    chartAxisTicks,
    chartAxisLeft,
    chartDateLabels,
    seriesColor,
    parseSeriesPreferences,
    parseFavorites,
    parseChartSelection,
    defaultChartSelection,
    chartSelectionId,
    sliceSeriesRange,
    selectInsightRelated,
    appendCardInsight,
    buildObservationAssistant,
    identity,
    summary,
    correlation,
    correlationMatrix,
    crossDomainObservation,
    movingAverage,
    averagesInRange,
    dailyTrend,
    lagCorrelation,
    pairedDays,
    pairRegression,
    madCandidates,
    averageRanks,
    rankCorrelation,
    lagProfile,
    distributionSummary,
    heatmapRows,
    bounds,
    clockBounds,
    clockTickLabel,
    canStack,
    render,
    cancel,
    leave,
    refresh,
  };
}
