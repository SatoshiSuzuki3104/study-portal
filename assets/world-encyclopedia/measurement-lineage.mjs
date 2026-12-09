// Source-specific explanation: never infer a sensor model from a metric name.
export function measurementLineage(c) {
  const r = c.r;
  const p = r?.payload || {};
  const e = p.extra || {};
  const source = r?.source_id;
  const kind = r?.data_type;
  const id = c.id;
  const jmaSurface = 'https://www.data.jma.go.jp/kousou/obs_second_div/surface/index.html';
  const jmaForecast = 'https://www.jma.go.jp/jma/kishou/know/whitep/1-3-1.html';
  const jmaUpper = 'https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html';
  const river = 'https://city.river.go.jp/kawabou/reference/index02.html';
  const om = 'https://open-meteo.com/en/docs';
  const sea = 'https://www.data.jma.go.jp/kaiyou/data/db/kaikyo/series/engan/eg_info.html';
  const result = (status, equipment, process, limits, links) => ({
    status,
    equipment,
    process,
    limits,
    links,
  });
  if (!r)
    return result(
      '保存系列未選択・未取得',
      '実際の使用機器は未確認。',
      '保存系列が選択されるまで、取得経路や計算方法を確定しない。',
      '下の既存教材は一般原理として参照できるが、この日の実測を証明しない。',
      [],
    );
  if (
    source === 'mlit_hirakata_gauge_probe' &&
    ((id === 'RIV.01' && kind === 'OBS') || (id === 'RIV.02' && kind === 'DERIVED'))
  ) {
    const derived = id === 'RIV.02' && kind === 'DERIVED';
    return result(
      derived ? '実測由来派生' : '河川実測系列',
      '水位計。一般にフロート式・圧力式・超音波式などがあり、枚方観測所の採用型式は未確認。圧力式は水圧と密度から水深を求める。超音波式は往復伝搬時間から水面までの距離を求める。',
      derived
        ? '観測所の正時水位 → 国土交通省の公表表 → 同一観測所の当日0時と前日0時（JST）を抽出 → ΔH＝H当日−H前日。保存済みの両値と原資料を照合する必要がある。'
        : 'センサー → 観測所の基準面に対する水位 → 公表表 → NEXUSの日内最新正時値。河床からの水深とは異なる。',
      '基準面・観測時刻・機器校正・欠測・速報訂正に注意。日内最新値の差を0時の差として代用しない。',
      [['国土交通省：水位計と基準面', river]],
    );
  }
  if (source === 'jma_kii_sst' && id === 'SEA.16' && kind === 'DERIVED')
    return result(
      '解析由来派生',
      '人工衛星の海面水温観測、ブイ・船舶の水温観測。',
      '品質管理した観測を用いた日別格子解析 → 格子面積で加重平均 → 紀伊水道の海域平均水温 → 同日の1991–2020年平年値を減算。',
      '海域平均の解析値であって、その地点の水温計による直接測定ではない。雲や観測密度による不確かさも残る。',
      [['気象庁：沿岸海面水温の算出', sea]],
    );
  if (source === 'jma_osaka_temp_live' && kind === 'OBS')
    return result(
      '実測・観測',
      '気温観測の代表例：通風筒内の電気式白金抵抗温度計。電気抵抗の温度依存性を利用する。個別観測所の設置型式は未確認。',
      '気温 → 電気抵抗 → 温度換算 → 品質管理済みの公表観測値 → 対象時刻・日界に従う集計。',
      '測定高さ、設置環境、日射、欠測、速報値の訂正を区別する。',
      [['気象庁：地上観測装置', jmaSurface]],
    );
  if (
    typeof source === 'string' &&
    source.startsWith('om_') &&
    kind === 'FCST' &&
    (id.startsWith('WX.') || id.startsWith('UP.'))
  ) {
    const aggregation =
      id === 'WX.07'
        ? ' 日較差＝日最高−日最低（いずれもモデル値）。'
        : id === 'UP.07'
          ? ' 温位は θ＝T(1000/p)^(Rd/cp)（TはK、pはhPa）で算出。'
          : id === 'UP.06'
            ? ' 相当温位はモデルの気温・湿度・気圧から算出する。'
            : '';
    return result(
      '数値予報・モデル由来',
      '一般的な数値予報の入力：地上温湿度計・気圧計、ラジオゾンデ、気象衛星の放射計など。個々の予報ランに採用された機器一覧は未確認。',
      '観測収集 → 品質管理 → データ同化による初期状態 → 大気の運動・熱・水分の数値計算 → 格子値の地点抽出・時間集計。Open-Meteoは複数機関のモデル出力を提供する。' +
        aggregation,
      '保存されたモデル名・初期時刻・有効時刻が重要。指定地点の未来を測定した値ではない。モデル名：' +
        (typeof e.model === 'string' && e.model ? e.model : '保存情報から未確認') +
        '。',
      [
        ['気象庁：数値予報の原理', jmaForecast],
        ['Open-Meteo：提供モデル', om],
      ],
    );
  }
  if (
    typeof source === 'string' &&
    source.startsWith('om_') &&
    kind === 'ANALYSIS' &&
    id.startsWith('WX.')
  )
    return result(
      '解析・再解析',
      '地上観測、ラジオゾンデ、衛星などの過去観測が一般的な入力。個別製品の採用観測は未確認。',
      '過去の観測と数値モデルを組み合わせた格子データを取得し、対象地点・期間に対応する値を抽出・集計する。',
      '過去の日付でも現地直接観測ではない。採用モデル・格子解像度・集計定義を確認する。',
      [
        ['気象庁：客観解析', 'https://www.jma.go.jp/jma/kishou/know/whitep/1-3-3.html'],
        ['Open-Meteo：気象データ', om],
      ],
    );
  if (source === 'noaa_igra_derived' && kind === 'DERIVED' && ['UP.28', 'UP.29'].includes(id))
    return result(
      '高層観測由来派生',
      '一般的な高層観測：気球搭載ラジオゾンデの温度・湿度センサー、気圧・高度情報。実際のゾンデ機種は未確認。',
      '上昇中の大気プロファイル → 気塊を持ち上げた場合の浮力を評価 → ' +
        (id === 'UP.28' ? '自由対流高度（LFC）' : '平衡高度（EL/LNB）') +
        '。NEXUSはIGRAの個別ゾンデ由来の指標を取得する。',
      '存在しない高度を0mに置き換えない。気塊の初期条件、欠測層、地上高と海抜高度を区別する。',
      [['気象庁：ラジオゾンデの一般原理', jmaUpper]],
    );
  if (source === 'osaka_air_all_obs' && kind === 'OBS') {
    const instruments = {
      'AIR.01':
        'PM2.5分粒装置と捕集フィルター。質量測定の例は重量法・等価性が確認された自動測定機。',
      'AIR.03':
        'SPM分粒装置と捕集部。代表例のβ線吸収法では、粒子の堆積によるβ線減衰を質量濃度に換算する。',
      'AIR.07':
        'SO₂自動測定機。紫外線蛍光法では励起されたSO₂からの蛍光強度を測り、標準ガスで濃度へ換算する。',
      'AIR.08':
        'CO自動測定機。非分散型赤外分析ではCO固有の波長帯の赤外吸収を検出して濃度に換算する。',
      'AIR.10':
        '光化学オキシダント測定機。紫外線吸収法などでは吸収の変化からオゾン等の対象濃度を求める。',
    };
    const equipment = instruments[id];
    if (equipment)
      return result(
        '公的測定局・実測系列',
        equipment + ' 当該局の個別機種・採用方式は未確認。',
        '吸引・採取 → 測定機の物理信号 → 校正と濃度換算 → 公表された局別・時刻別データ → NEXUSで対象局と時刻を選択。',
        '測定局の設置条件、校正、欠測、速報訂正、平均時間を確認。環境基準は指定の測定方法・期間を満たす場合にのみ評価できる。',
        [
          ['環境省：環境基準と測定方法', 'https://www.env.go.jp/kijun/taiki.html'],
          ['環境大気常時監視マニュアル', 'https://www.env.go.jp/air/osen/manual_6th/'],
        ],
      );
  }
  if (
    ['om_air', 'om_extra_air', 'om_air514', 'om_air520'].includes(source) &&
    kind === 'FCST' &&
    id.startsWith('AIR.')
  ) {
    const n = Number(id.split('.')[1]);
    const aggregation =
      n === 23
        ? '日平均PM2.5÷日平均PM10×100。分母0・入力不足は計算不可。'
        : n === 29
          ? '連続8時刻の平均値を求め、その日内最大を選ぶ。'
          : n === 28
            ? 'UV指数が6以上の正時数を数える。連続時間の直接計測ではない。'
            : n === 14
              ? '時別US AQIモデル値の日最大。公式日次AQIではない。'
              : [16, 17, 18, 19, 20, 21, 22, 26, 27].includes(n)
                ? '対象日の24時刻モデル値の最大を抽出する。'
                : '項目定義に従う日平均等の集計。個別の集計条件は原典・保存メタデータで確認。';
    return result(
      '大気組成モデル予報',
      '一般的な大気監視には地上濃度測定機や衛星観測を用いる。予報地点で対象濃度を直接測った機器ではない。',
      '観測・排出量・気象場 → CAMSの輸送・化学反応等のモデル → Open-Meteoの格子・時別予報 → NEXUS集計。' +
        aggregation,
      'モデル格子の値は測定局の値と一致するとは限らない。入力観測、採用モデル、予報初期時刻、欠測を個別確認する。法定環境基準の判定には代用しない。',
      [
        ['Open-Meteo：CAMS大気質予報', 'https://open-meteo.com/en/docs/air-quality-api'],
        ['環境省：測定方法', 'https://www.env.go.jp/kijun/taiki.html'],
      ],
    );
  }
  if (
    source === 'jma_quake509' &&
    kind === 'DERIVED' &&
    ['EQ.03', 'EQ.04', 'EQ.06', 'EQ.07'].includes(id)
  ) {
    const operation = {
      'EQ.03': '国内震度1以上の掲載地震IDを重複なく数える。',
      'EQ.04': '近畿2府4県で震度1以上となった掲載地震IDを重複なく数える。',
      'EQ.06': '国内有感地震の公表マグニチュードの最大を抽出する。',
      'EQ.07': '国内有感地震の最大震度を抽出する。',
    }[id];
    return result(
      '観測・地震情報由来派生',
      '地震計、計測震度計。観測点の地面の動きを電気信号として記録し、震度は計測された加速度波形から算定する。',
      '地震波・揺れの記録 → 気象庁の震源・規模・震度情報 → 公開電文VXSE53 → ' + operation,
      '震度とマグニチュードは異なる。公開電文の掲載範囲・更新・重複を確認し、未取得を地震0件と解釈しない。',
      [
        ['気象庁：震度について', 'https://www.jma.go.jp/jma/kishou/know/shindo/index.html'],
        ['気象庁：地震活動状況', 'https://www.data.jma.go.jp/eqev/data/'],
      ],
    );
  }
  if (
    ['usgs', 'usgs_japan_box', 'usgs_world520', 'usgs_japan520', 'usgs_regions521'].includes(
      source,
    ) &&
    kind === 'OBS' &&
    id.startsWith('EQ.')
  ) {
    return result(
      '観測カタログ由来集計',
      '各地の地震観測網の地震計。地震波の到達時刻、波形、振幅などを用いて震源と規模を推定する。採用局・計器はイベントごとに異なる。',
      '観測網の地震波 → 震源位置・深さ・規模の推定 → USGS ComCat → 項目ごとの対象期間・緯度経度・規模・深さ等で抽出し、件数・極値・中央値などを集計。',
      '地震カタログは後から改訂される。集計境界、閾値、マグニチュード型、観測網による検知能力を確認。',
      [
        ['USGS：地震カタログとパラメータ', 'https://earthquake.usgs.gov/data/comcat/index.php'],
        ['USGS：イベント検索', 'https://earthquake.usgs.gov/fdsnws/event/1/'],
      ],
    );
  }
  if (
    ['noaa_plasma', 'solar_plasma521', 'noaa_mag', 'solar_mag521'].includes(source) &&
    kind === 'OBS' &&
    id.startsWith('SW.')
  ) {
    const plasma = source.includes('plasma');
    const pressure = ['SW.11', 'SW.26'].includes(id);
    return result(
      pressure ? '衛星観測由来派生' : '衛星その場観測・集計',
      plasma
        ? '太陽風プラズマ分析器。粒子のエネルギー・電荷などに応じた応答から速度分布、密度、温度を推定する。'
        : '衛星搭載磁力計。磁場の各成分を測定し、所定の座標系へ変換する。',
      '地球上流（主にL1付近）の衛星観測 → NOAA/SWPCの実時間データ → 有効サンプルの時刻抽出・項目別集計。' +
        (pressure ? ' 陽子のみの近似では P＝mₚnv²（nをm⁻³、vをm/sに換算）。' : ''),
      '主衛星は切替可能であり、具体的な機器型式は保存情報から未確認。観測点と地球到達時刻は異なり、欠測と平均区間を区別する。',
      [['NOAA：Solar Wind', 'https://www.spaceweather.gov/products/solar-wind']],
    );
  }
  if (
    ['goes_xray', 'goes_proton'].includes(source) &&
    ['OBS', 'DERIVED'].includes(kind) &&
    id.startsWith('SW.')
  ) {
    const proton = source === 'goes_proton';
    const scale = ['SW.16', 'SW.17'].includes(id);
    return result(
      scale ? '衛星観測由来の等級換算' : '衛星観測・日内集計',
      proton
        ? 'GOES衛星の高エネルギー粒子検出器。エネルギー範囲ごとの粒子フラックスを測る。'
        : 'GOES衛星の太陽X線検出器。0.1–0.8 nm帯などの放射エネルギーフラックスを測る。',
      '衛星観測 → NOAAの' +
        (proton ? '10 MeV以上の積分陽子フラックス' : 'X線フラックス') +
        ' → 日内有効値の最大。' +
        (scale
          ? proton
            ? ' 10・100・1000・10000・100000 pfuの閾値でS1–S5相当を判定。'
            : ' NOAA R等級のフラックス閾値で相当レベルを判定。'
          : ''),
      '衛星切替、校正、欠測に注意。最大観測値による相当等級はNOAA公式の警報発表そのものではない。',
      [
        [
          proton ? 'NOAA：GOES Proton Flux' : 'NOAA：GOES X-ray Flux',
          proton
            ? 'https://www.spaceweather.gov/products/goes-proton-flux'
            : 'https://www.spaceweather.gov/products/goes-x-ray-flux',
        ],
        ['NOAA：S/R/G等級', 'https://www.spaceweather.gov/noaa-scales-explanation'],
      ],
    );
  }
  const status =
    {
      OBS: '実測系列',
      FCST: '予報系列',
      ANALYSIS: '解析系列',
      DERIVED: '派生系列',
      CALC: '計算系列',
    }[kind] || '系列種別未確認';
  const process =
    kind === 'OBS'
      ? '観測機器による測定・公表値の取得。個別測定法の確認が必要。'
      : kind === 'FCST'
        ? 'モデル予測・配信値の取得。モデルと入力観測を個別確認する。'
        : kind === 'DERIVED'
          ? '入力値・計算式・集計条件の個別確認が必要。'
          : '提供元の技術資料で生成方法の確認が必要。';
  return result(
    status + '・個別調査未完了',
    '採用機器・型式は未確認。既存解説の機器例とは区別する。',
    process,
    '保存値の存在は計算根拠の独立検証を意味しない。',
    [],
  );
}

// General study content is independent of the availability of an observation row.
export function generalMeasurementStudy(id) {
  if (!['RIV.01', 'RIV.02'].includes(id)) return null;
  return {
    title: '水位観測の一般原理（保存データ不要）',
    note: '以下は代表的な方式の学習教材。枚方観測所の採用型式・当日の観測値を証明するものではない。',
    topics: [
      [
        'フロート式：機械変位の検出',
        '河川と導水管でつながる観測井に浮子を置き、滑車と回転検出部で上下変位を測る。導水管の閉塞や浮子の固着に注意する。',
      ],
      [
        '水圧式：圧力を水深へ換算',
        '受圧膜と感圧素子で圧力を信号へ変換する。静水圧の近似では h＝(p−pₐ)/(ρg)。淡水をρ＝1000 kg/m³、g＝9.81 m/s²とすると、ゲージ圧9.81 kPaは水深1 mに相当する。水温・大気圧補正・設置標高に注意する。',
      ],
      [
        '超音波式・電波式：非接触距離測定',
        '送受波器から水面への往復時間Δtを計測するパルス方式では d＝vΔt/2。超音波の伝搬速度は気温に依存し、電波の速度は空気中で概ね光速に等しい。反射物や波立ち、設置角度に注意する。',
      ],
      [
        '基準面と水位',
        '基準面の標高をZ₀、水面標高をZとすれば H＝Z−Z₀。水圧式ではセンサー標高＋水深、非接触式では送受波器標高−距離からZを算出する。河床からの水深と観測所水位は異なる。',
      ],
      [
        '観測から公開まで',
        'センサー → 信号変換・校正 → データロガー → テレメータ（無線・有線） → 管理局 → 公開情報。NEXUSの取得・保存・表示は公表された系列に依存する。',
      ],
      [
        '自治体電気職の点検',
        '電源・蓄電池、接地、雷保護、端子の腐食、通信障害、基準水位標との比較、時刻と欠測を確認する。実際の仕様書・機器台帳と照合して点検計画を作る。',
      ],
      [
        id === 'RIV.02' ? '派生値の計算' : '数値例（仮想）',
        id === 'RIV.02'
          ? '同一観測所・基準面の当日0時と前日0時（JST）の水位差 ΔH＝H当日−H前日。仮に2.40 mと2.10 mなら＋0.30 m。片方が欠測なら差は未算出とする。'
          : '零点高が仮に1.20 m、水面標高が3.40 mなら水位H＝2.20 m。これは測定原理を示す仮想値であり、枚方の実測値ではない。',
      ],
    ],
    links: [
      [
        '国土交通省：水位計の種類・測定原理・公式図解',
        'https://city.river.go.jp/kawabou/reference/index02.html',
      ],
      [
        '江戸川河川事務所：水位観測とテレメータ',
        'https://www.ktr.mlit.go.jp/edogawa/edogawa00104.html',
      ],
    ],
  };
}

function renderRiverStudy(box, study, { E, section, safeLink }) {
  const group = E('section');
  group.append(E('h3', study.title), E('p', study.note, 'world526-key'));
  const figure = E('figure');
  const img = E('img');
  img.alt =
    '水圧式と非接触式の模式図。水中の受圧部から水面までの水深h、上部送受波器から水面までの距離d、共通基準面を示す。';
  img.style.width = '100%';
  img.style.maxWidth = '640px';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 310">
<rect width="600" height="310" rx="12" fill="#f1f5f9"/>
<g font-family="sans-serif" font-size="17" fill="#173b53">
<text x="25" y="30">水圧式（接触）</text><text x="320" y="30">距離式（非接触）</text>
<path d="M18 145H582V255H18Z" fill="#bfe5f3"/><path d="M18 145H582" stroke="#08769d" stroke-width="3"/>
<text x="22" y="135">水面 Z</text><rect x="65" y="218" width="58" height="24" rx="4" fill="#28546c"/>
<path d="M94 218V68H160" fill="none" stroke="#28546c" stroke-width="3"/><text x="166" y="73">信号</text>
<path d="M145 145V230M137 145H153M137 230H153" fill="none" stroke="#c2410c" stroke-width="3"/><text x="155" y="195">h</text>
<text x="24" y="211">受圧部</text><rect x="411" y="52" width="64" height="22" rx="4" fill="#28546c"/>
<path d="M430 78V139L441 126M430 139L419 126M458 139V78L447 91M458 78L469 91" fill="none" stroke="#08769d" stroke-width="3"/>
<path d="M500 74V145M492 74H508M492 145H508" fill="none" stroke="#c2410c" stroke-width="3"/><text x="513" y="115">d</text>
<path d="M18 270H582" stroke="#475569" stroke-width="2" stroke-dasharray="8 5"/>
<text x="22" y="295">基準面 Z₀　　H＝Z−Z₀</text></g></svg>`;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  figure.append(img, E('figcaption', '自作模式図：寸法・機種・配置は実設備を示さない。'));
  group.append(figure);
  for (const [title, body] of study.topics) section(group, title, body, true);
  for (const [label, url] of study.links) group.append(safeLink(url, label));
  const media = [
    {
      label: '観測局内の実物写真（米国ユタ州 Ogden River 支流、枚方ではない）',
      caption:
        'データロガー・圧力変換器・GOES衛星通信装置の設備例。出典：USGS（Public Domain、2021年公開）。',
      page: 'https://www.usgs.gov/media/images/modern-equipment-currently-use-streamgage-ogden-river',
      url: 'https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/medium/public/thumbnails/image/equipment.08182014%20%281%29.jpg?itok=tMuDmYM0',
    },
    {
      label: '河川観測所の設備構成図（米国の気泡式の例）',
      caption:
        '局舎、気泡式計測系、取水管、衛星アンテナの関係。作図：Althea Archer / USGS（Public Domain、2026年公開）。',
      page: 'https://www.usgs.gov/media/images/diagram-a-typical-streamgage-installation-equipment',
      url: 'https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/medium/public/thumbnails/image/streamgage.jpg?itok=L0IamVZU',
    },
  ];
  for (const item of media) {
    const panel = E('figure');
    const load = E('button', '画像を読み込む：' + item.label);
    load.type = 'button';
    panel.append(load, E('figcaption', item.caption), safeLink(item.page, '画像の原典・利用条件'));
    load.addEventListener('click', () => {
      if (load.disabled) return;
      load.disabled = true;
      const photo = E('img');
      photo.alt = item.label;
      photo.referrerPolicy = 'no-referrer';
      photo.style.width = '100%';
      photo.style.maxWidth = '440px';
      photo.addEventListener('error', () => {
        photo.remove();
        load.disabled = false;
        load.textContent = '画像取得失敗：再試行（または原典リンクを開く）';
      });
      panel.append(photo);
      photo.src = item.url;
    });
    group.append(panel);
  }
  box.append(group);
}

export function renderMeasurementLineage(c, { E, section, safeLink }) {
  const d = measurementLineage(c);
  const box = E('section', null, 'world526-article world-measurement-lineage');
  box.append(E('h3', '観測機器・データ生成経路'), E('p', d.status, 'world526-key'));
  if (c.r) box.append(E('small', '選択系列：' + c.b.source(c.r) + ' ｜ ' + c.r.local_date));
  section(box, '使用機器・測定原理', d.equipment, true);
  section(box, '観測から表示値まで', d.process, true);
  section(box, '測定・計算上の限界', d.limits, true);
  if (c.id === 'RIV.02' && c.r?.source_id === 'mlit_hirakata_gauge_probe') {
    const e = c.r.payload?.extra || {};
    const valid = Number.isFinite(e.current_m) && Number.isFinite(e.previous_m);
    section(
      box,
      '保存された計算入力',
      valid
        ? '当日0時：' + e.current_m + ' m／前日0時：' + e.previous_m + ' m（独立照合未確認）'
        : '必要な2観測値は保存メタデータから確認できない。',
    );
  }
  for (const [label, url] of d.links) box.append(safeLink(url, label), E('small', '技術資料'));
  if (c.r?.payload?.source_url) box.append(safeLink(c.r.payload.source_url, '選択系列の原典'));
  const study = generalMeasurementStudy(c.id);
  if (study) renderRiverStudy(box, study, { E, section, safeLink });
  return box;
}
