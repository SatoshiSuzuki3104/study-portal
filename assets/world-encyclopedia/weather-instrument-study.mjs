// General instrument education; never substitute it for selected-series provenance.
const surface = 'https://www.data.jma.go.jp/kousou/obs_second_div/surface/index.html';
const upper = 'https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html';
const groups = {
  temperature: {
    title: '白金抵抗温度計と強制通風筒',
    structure: '白金測温抵抗体・保護管・測定回路・通風筒。日射を遮りながら外気を流す。',
    principle: '電気抵抗の温度依存性を利用する。Pt100の代表的な一次近似は R≈100(1+0.00385T) Ω（Tは℃）。広温度範囲では非線形の校正式を使う。',
    example: '仮に20℃なら一次近似で107.7 Ω。4線式測定では電流線と電圧検出線を分離し、配線抵抗の影響を抑える。',
    maintenance: '通風ファン停止、放射遮蔽の劣化、断線・絶縁不良、自己発熱、校正ずれを点検。',
    signal: ['気温 T', '白金抵抗 R', '電圧・抵抗測定', '校正式 → ℃'],
    source: surface,
  },
  humidity: {
    title: '静電容量式湿度計',
    structure: '吸湿性高分子膜を誘電体とする電極対、保護フィルター、静電容量測定回路、温度補償部。',
    principle: '吸湿によって誘電率が変化し、静電容量 C≈εA/d が変化する。相対湿度は RH＝100e/eₛ(T) であり、容量の比そのものではない。',
    example: '仮に飽和水蒸気圧23.4 hPa、水蒸気圧11.7 hPaならRH＝50%。結露・温度・吸脱湿履歴が誤差要因。',
    maintenance: 'フィルター詰まり、結露、汚染、応答時間、温度補償・校正結果を点検。',
    signal: ['水蒸気', '高分子膜', '静電容量 C', '温度補償 → RH'],
    source: surface,
  },
  pressure: {
    title: '静電容量式気圧計',
    structure: 'シリコン薄膜・真空基準室・電極・変換回路。気圧で薄膜が変形する代表的な方式。',
    principle: '圧力差による膜変位が電極間隔を変え、静電容量が変化する。校正により絶対圧を求める。1 hPa＝100 Pa。',
    example: '仮に100000 Paなら1000 hPa。現地気圧と海面更正気圧は別物で、後者には高度・気温等を用いる補正が必要。',
    maintenance: '圧力導入口の閉塞、水分侵入、温度補償、基準器との比較、通信出力を点検。',
    signal: ['気圧 p', '膜の変位', '静電容量 C', '校正式 → hPa'],
    source: surface,
  },
  wind: {
    title: '風車型風向風速計',
    structure: 'プロペラ・回転検出器・尾翼・方位検出部・回転軸と支柱。',
    principle: '回転周波数と風速の校正関係を利用し、尾翼で風上方向を向く胴体の方位を測る。静止摩擦による始動風速がある。',
    example: '仮に校正式 v＝0.25f（m/s、fはHz）で20 Hzなら5 m/s。係数は学習用で実機校正値ではない。風向は吹いてくる方向。',
    maintenance: '軸受摩耗、羽根破損、方位ずれ、着氷、周囲障害物、取付高さ、配線を確認。',
    signal: ['風', '回転・尾翼', 'パルス・方位', '校正式 → m/s・°'],
    source: surface,
  },
  rain: {
    title: '転倒ます型雨量計',
    structure: '受水口・濾水部・左右のます・支点・転倒検出部・排水部。',
    principle: '一定量の雨水でますが転倒する。受水面積A、1回の体積Vなら相当雨量はV/A。気象庁の代表例では1転倒0.5 mm。',
    example: '仮に20回転倒、0.5 mm/回なら10 mm。強雨時の転倒損失、風による捕捉率、積雪の融解条件に注意。',
    maintenance: '受水口と濾水部の詰まり、水平度、排水、ますの摩擦、パルス欠落、融雪ヒーターを確認。',
    signal: ['降水', '受水・転倒ます', 'パルス数 N', 'N×係数 → mm'],
    source: surface,
  },
  sonde: {
    title: 'GPSラジオゾンデ',
    structure: '気球・温度/湿度センサー・GPS受信機・無線送信機・電池・地上受信設備。',
    principle: '気球の上昇中に大気を測定し無線送信する。GPS位置の時間変化で風を推定する。気圧は直接測定する方式と高度等から求める方式がある。',
    example: '仮に20秒で東へ200 m移動したなら平均東向き速度10 m/s。風は西から吹く。指定気圧面の値には鉛直補間等が必要な場合がある。',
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
export function weatherInstrumentStudy(id) {
  if (!Object.hasOwn(items, id)) return null;
  const [key, definition] = items[id];
  return {
    ...groups[key],
    key,
    definition,
    note: '一般原理の学習例。保存系列が未取得でも表示できる。採用機種、地点、当日値の証明ではない。予報・解析値はモデル計算であり現地実測とは異なる。',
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
  root.append(E('h4', '信号変換の概念図'), flow);
  section(root, '機器の構成', d.structure, true);
  section(root, '測定原理', d.principle, true);
  section(root, 'この指標の定義・算出', d.definition, true);
  section(root, '仮想数値例', d.example, true);
  section(root, '自治体電気職の点検', d.maintenance, true);
  root.append(safeLink(d.source, '気象庁：実物写真・機器構造・観測原理の原典'));
  return root;
}
