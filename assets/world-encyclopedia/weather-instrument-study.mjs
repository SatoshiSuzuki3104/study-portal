// General instrument education; never substitute it for selected-series provenance.
const surface = 'https://www.data.jma.go.jp/kousou/obs_second_div/surface/index.html';
const upper = 'https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html';
const groups = {
  temperature: {
    title: '白金抵抗温度計と強制通風筒',
    structure: '白金測温抵抗体・保護管・測定回路・通風筒。日射を遮りながら外気を流す。',
    principle:
      '電気抵抗の温度依存性を利用する。Pt100の代表的な一次近似は R≈100(1+0.00385T) Ω（Tは℃）。広温度範囲では非線形の校正式を使う。',
    example:
      '仮に20℃なら一次近似で107.7 Ω。4線式測定では電流線と電圧検出線を分離し、配線抵抗の影響を抑える。',
    maintenance: '通風ファン停止、放射遮蔽の劣化、断線・絶縁不良、自己発熱、校正ずれを点検。',
    signal: ['気温 T', '白金抵抗 R', '電圧・抵抗測定', '校正式 → ℃'],
    source: surface,
  },
  humidity: {
    title: '静電容量式湿度計',
    structure: '吸湿性高分子膜を誘電体とする電極対、保護フィルター、静電容量測定回路、温度補償部。',
    principle:
      '吸湿によって誘電率が変化し、静電容量 C≈εA/d が変化する。相対湿度は RH＝100e/eₛ(T) であり、容量の比そのものではない。',
    example:
      '仮に飽和水蒸気圧23.4 hPa、水蒸気圧11.7 hPaならRH＝50%。結露・温度・吸脱湿履歴が誤差要因。',
    maintenance: 'フィルター詰まり、結露、汚染、応答時間、温度補償・校正結果を点検。',
    signal: ['水蒸気', '高分子膜', '静電容量 C', '温度補償 → RH'],
    source: surface,
  },
  pressure: {
    title: '静電容量式気圧計',
    structure: 'シリコン薄膜・真空基準室・電極・変換回路。気圧で薄膜が変形する代表的な方式。',
    principle:
      '圧力差による膜変位が電極間隔を変え、静電容量が変化する。校正により絶対圧を求める。1 hPa＝100 Pa。',
    example:
      '仮に100000 Paなら1000 hPa。現地気圧と海面更正気圧は別物で、後者には高度・気温等を用いる補正が必要。',
    maintenance: '圧力導入口の閉塞、水分侵入、温度補償、基準器との比較、通信出力を点検。',
    signal: ['気圧 p', '膜の変位', '静電容量 C', '校正式 → hPa'],
    source: surface,
  },
  wind: {
    title: '風車型風向風速計',
    structure: 'プロペラ・回転検出器・尾翼・方位検出部・回転軸と支柱。',
    principle:
      '回転周波数と風速の校正関係を利用し、尾翼で風上方向を向く胴体の方位を測る。静止摩擦による始動風速がある。',
    example:
      '仮に校正式 v＝0.25f（m/s、fはHz）で20 Hzなら5 m/s。係数は学習用で実機校正値ではない。風向は吹いてくる方向。',
    maintenance: '軸受摩耗、羽根破損、方位ずれ、着氷、周囲障害物、取付高さ、配線を確認。',
    signal: ['風', '回転・尾翼', 'パルス・方位', '校正式 → m/s・°'],
    source: surface,
  },
  rain: {
    title: '転倒ます型雨量計',
    structure: '受水口・濾水部・左右のます・支点・転倒検出部・排水部。',
    principle:
      '一定量の雨水でますが転倒する。受水面積A、1回の体積Vなら相当雨量はV/A。気象庁の代表例では1転倒0.5 mm。',
    example:
      '仮に20回転倒、0.5 mm/回なら10 mm。強雨時の転倒損失、風による捕捉率、積雪の融解条件に注意。',
    maintenance:
      '受水口と濾水部の詰まり、水平度、排水、ますの摩擦、パルス欠落、融雪ヒーターを確認。',
    signal: ['降水', '受水・転倒ます', 'パルス数 N', 'N×係数 → mm'],
    source: surface,
  },
  sonde: {
    title: 'GPSラジオゾンデ',
    structure: '気球・温度/湿度センサー・GPS受信機・無線送信機・電池・地上受信設備。',
    principle:
      '気球の上昇中に大気を測定し無線送信する。GPS位置の時間変化で風を推定する。気象庁の現用例はGPS高度を利用して気圧を算出する。気圧計を備える方式もある。',
    example:
      '仮に20秒で東へ200 m移動したなら平均東向き速度10 m/s。風は西から吹く。指定気圧面の値には鉛直補間等が必要な場合がある。',
    maintenance: '放球前の測器確認、電池、地上受信、GPS解、日射補正、鉛直欠測と品質フラグを確認。',
    signal: ['上空の大気', 'センサー・GPS', '無線受信', '鉛直プロファイル'],
    source: upper,
  },
};
const items = {
  'WX.01': ['temperature', '対象期間の有効な気温の最大値。観測極値と正時モデル最大は別。'],
  'WX.02': ['temperature', '対象期間の有効な気温の最小値。観測極値と正時モデル最小は別。'],
  'WX.03': ['temperature', '定義された時刻の気温の平均。欠測や標本間隔を確認。'],
  'WX.04': ['temperature', '指定時刻の気温。実測とモデル格子値を区別。'],
  'WX.05': ['temperature', '同じ格子・日付条件の日最高と平年値との差。平年期間を確認。'],
  'WX.06': ['temperature', '同じ格子・日付条件の日最低と平年値との差。平年期間を確認。'],
  'WX.07': ['temperature', '日最高−日最低。同一系列、同じ日界を使う。'],
  'WX.08': ['humidity', '水蒸気圧と同温度の飽和水蒸気圧の比を百分率で表す。'],
  'WX.09': ['humidity', '水蒸気の単位体積質量。理想気体近似ではρᵥ＝e/(RᵥT)、単位換算が必要。'],
  'WX.10': ['humidity', '水蒸気圧と飽和水蒸気圧が一致する温度。近似式の適用範囲を確認。'],
  'WX.11': ['humidity', '水蒸気の分圧。相対湿度と飽和水蒸気圧からe＝RH×eₛ/100。'],
  'WX.12': ['pressure', '観測地点の高度における気圧。海面への補正は含めない。'],
  'WX.13': ['pressure', '高度と大気の温度等を使い平均海面へ換算した気圧。'],
  'WX.14': ['pressure', '対象系列の同一定義の前日値との差。時刻と欠測を確認。'],
  'WX.15': ['wind', '指定された時間範囲の平均風速。平均時間を確認。'],
  'WX.16': ['wind', '定義された平均風速の期間内最大。瞬間風速とは別。'],
  'WX.17': ['wind', '短時間風速の極値。平均時間、サンプリングを確認。'],
  'WX.18': ['wind', '対象期間の代表方向。最頻方向と円平均は異なるので定義を確認。'],
  'WX.19': ['rain', '対象期間の降水深の合計。雨雪の水換算量。'],
  'WX.20': ['rain', '定義された1時間窓の降水量最大。固定時刻窓と移動窓を区別。'],
  'UP.01': ['sonde', '925 hPa面の気温。地表下となる地点では取扱いを確認。'],
  'UP.02': ['sonde', '850 hPa面の気温。ゾンデの観測とモデル格子値を区別。'],
  'UP.03': ['sonde', '700 hPa面の気温。測定高度と指定気圧面は別。'],
  'UP.04': ['sonde', '500 hPa面の気温。観測時刻と予報有効時刻を区別。'],
  'UP.05': ['sonde', '300 hPa面の気温。低温時の測器応答・放射補正に注意。'],
};
const imageBase = 'https://www.data.jma.go.jp/kousou/obs_second_div/surface/img/';
const terms = 'https://www.jma.go.jp/jma/kishou/info/coment.html';
const shield = ['通風筒の外観（温湿度測定用）', imageBase + 'tsuufuu.png'];
const media = {
  temperature: [shield],
  humidity: [shield],
  pressure: [
    ['電気式気圧計の外観', imageBase + 'kiatsu1.jpg'],
    ['電気式気圧計の内部（圧力ポート・基板・センサー）', imageBase + 'kiatsu2.jpg'],
  ],
  wind: [['風車型風向風速計', imageBase + 'kaze.jpg']],
  rain: [['転倒ます型雨量計の構造', imageBase + 'uryoukei.jpg']],
  sonde: [
    ['GPSラジオゾンデの外観', 'https://www.jma.go.jp/jma/kishou/know/upper/sonde_2024.png'],
  ],
};
const sketches = {
  temperature: [
    '通風筒・測温抵抗体（概念断面）',
    '<rect x="90" y="35" width="180" height="145" rx="12"/><rect x="110" y="55" width="140" height="105" rx="8"/><path d="M180 70v12l-15 10 30 10-30 10 30 10-15 10v20"/><path d="M25 100h65m-12-8 12 8-12 8M270 100h65m-12-8 12 8-12 8"/><text x="180" y="205">白金線・通風による外気測定</text>',
  ],
  humidity: [
    '静電容量式湿度センサー（概念断面）',
    '<rect x="75" y="65" width="210" height="18" fill="#60a5fa"/><rect x="75" y="85" width="210" height="45" fill="#bfdbfe"/><rect x="75" y="132" width="210" height="18" fill="#60a5fa"/><path d="M130 25v35m50-35v35m50-35v35"/><text x="180" y="20">吸湿</text><text x="180" y="112">高分子膜 ε</text><text x="180" y="185">電極間容量 C の変化</text>',
  ],
  pressure: [
    '静電容量式気圧センサー（概念断面）',
    '<path d="M75 75Q180 108 285 75L285 150H75Z" fill="#dbeafe"/><path d="M75 75Q180 108 285 75M95 140H265"/><path d="M120 25v45m60-45v60m60-60v45"/><text x="180" y="20">大気圧 p</text><text x="180" y="124">真空基準室</text><text x="180" y="180">膜変位 → 電極間隔 → C</text>',
  ],
  wind: [
    '風車と尾翼・回転検出（概念図）',
    '<path d="M28 85h55m-12-8 12 8-12 8M90 55v60M60 85h60"/><rect x="125" y="72" width="130" height="26" rx="12"/><path d="M240 72l35-45h35v115h-35l-35-44M180 98v65"/><text x="80" y="145">風車</text><text x="290" y="165">尾翼</text><text x="180" y="200">回転数・胴体方位を検出</text>',
  ],
  rain: [
    '転倒ます・支点（概念断面）',
    '<path d="M70 30H290L200 80H160Z"/><path d="M180 80v35m-7-9 7 9 7-9"/><path d="M95 120L180 150L265 120V95L180 125L95 95Z" fill="#bfdbfe"/><path d="M180 150l-20 30h40Z"/><text x="180" y="205">一定量で転倒 → パルス</text>',
  ],
  sonde: [
    '気球・ゾンデの構成（概念図）',
    '<ellipse cx="180" cy="42" rx="39" ry="32" fill="#bfdbfe"/><path d="M180 74v36"/><rect x="140" y="110" width="80" height="64" rx="6"/><path d="M157 110V88M205 110V88M230 125q40 12 0 26M242 110q65 27 0 56"/><text x="180" y="143">GPS・無線</text><text x="180" y="205">温湿度センサー → 地上局</text>',
  ],
};
function appendWeatherMedia(root, d, { E, safeLink }) {
  const [title, drawing] = sketches[d.key];
  const fig = E('figure');
  const img = E('img');
  img.alt = title;
  img.style.width = '100%';
  img.style.maxWidth = '540px';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220"><rect width="360" height="220" rx="10" fill="#f1f5f9"/><g fill="none" stroke="#334155" stroke-width="2.5">${drawing}</g><style>text{fill:#173b53;stroke:none;font:13px sans-serif;text-anchor:middle}</style></svg>`;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  fig.append(img, E('figcaption', 'NEXUS自作模式図：' + title + '。縮尺・実機型式は示さない。'));
  root.append(fig);
  for (const [label, url] of media[d.key]) {
    const panel = E('figure');
    const load = E('button', '画像を読み込む：' + label);
    load.type = 'button';
    panel.append(
      load,
      E('figcaption', label + '（気象庁ホームページより。観測対象地点の採用機器とは限らない。）'),
      safeLink(d.source, '出典：気象庁ホームページ'),
      safeLink(terms, '利用規約（公共データ利用規約1.0）'),
    );
    load.addEventListener('click', () => {
      if (load.disabled) return;
      load.disabled = true;
      const photo = E('img');
      photo.alt = label;
      photo.referrerPolicy = 'no-referrer';
      photo.style.width = '100%';
      photo.style.maxWidth = '540px';
      photo.addEventListener('error', () => {
        photo.remove();
        load.disabled = false;
        load.textContent = '画像取得失敗：再試行（原典リンクも利用可能）';
      });
      panel.append(photo);
      photo.src = url;
    });
    root.append(panel);
  }
}
export function weatherInstrumentStudy(id) {
  if (!Object.hasOwn(items, id)) return null;
  const [key, definition] = items[id];
  return {
    ...groups[key],
    key,
    definition,
    note:
      '一般原理の学習例。保存系列が未取得でも表示できる。採用機種、地点、当日値の証明ではない。予報・解析値はモデル計算であり現地実測とは異なる。',
  };
}
export function weatherInstrumentStudyIds() {
  return Object.keys(items);
}
export function renderWeatherInstrumentStudy(id, { E, section, safeLink }) {
  const d = weatherInstrumentStudy(id);
  if (!d) return null;
  const root = E('section');
  root.append(E('h3', d.title + '（保存データ不要）'), E('p', d.note, 'world526-key'));
  const flow = E('ol');
  for (const step of d.signal) flow.append(E('li', step));
  appendWeatherMedia(root, d, { E, safeLink });
  root.append(E('h4', '信号変換の概念図'), flow);
  section(root, '機器の構成', d.structure, true);
  section(root, '測定原理', d.principle, true);
  section(root, 'この指標の定義・算出', d.definition, true);
  section(root, '仮想数値例', d.example, true);
  section(root, '自治体電気職の点検', d.maintenance, true);
  root.append(safeLink(d.source, '気象庁：実物写真・機器構造・観測原理の原典'));
  return root;
}
