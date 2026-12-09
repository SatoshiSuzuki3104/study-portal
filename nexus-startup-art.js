/* NEXUS startup art: optional science gallery; bounded device-local history, no external API. */
(function startupArt(doc, random = Math.random) {
  const host = doc.getElementById('storageStartup');
  if (!host || host.querySelector('.nx-launch-art')) return;
  const target = host.querySelector('.nexus-startup-content');
  if (!target) return;
  const c = (x, y, r, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
  const p = (d, extra = '') => `<path d="${d}" ${extra}/>`;
  const line = (x, y, X, Y, extra = '') => `<path d="M${x} ${y}L${X} ${Y}" ${extra}/>`;
  const e = (x, y, rx, ry, extra = '') =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${extra}/>`;
  const rect = (x, y, w, h, extra = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" ${extra}/>`;
  const g = (cls, body, extra = '') => `<g class="${cls}" ${extra}>${body}</g>`;
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const fill = 'fill="currentColor" stroke="none"';
  const glow = 'stroke="var(--nx-gold)"';
  const earth = () =>
    c(160, 86, 43, 'fill="#153f50"') +
    e(160, 86, 18, 43) +
    e(160, 86, 34, 43) +
    e(160, 86, 43, 18) +
    line(117, 86, 203, 86) +
    p(
      'M135 53l13 6 9 11-8 9-10 2-1 13-14-10-2-15z M169 54l19 10 5 15-12 8-8-5-5 14-8-14 2-17z M152 99l13 4 4 9-9 15-7-13z M185 109l10-4 4 8-12 5z',
      fill,
    );
  const wave = (y, a, phase = 0) =>
    p(
      Array.from(
        { length: 61 },
        (_, i) => `${i ? 'L' : 'M'}${40 + i * 4} ${(y + a * Math.sin(i / 5 + phase)).toFixed(1)}`,
      ).join(' '),
    );
  const orbit = (r, body) =>
    g('nx-turn', c(160, 86, r, 'stroke-dasharray="3 7" opacity=".55"') + body);
  const stars = () =>
    seq(24, (i) =>
      c(
        22 + ((i * 71) % 276),
        14 + ((i * 37) % 145),
        i % 5 === 0 ? 1.7 : 0.8,
        'fill="currentColor" stroke="none" opacity=".5"',
      ),
    );
  const rows = [
    [
      'WX',
      '地上気象',
      'CLOUD & PRECIPITATION',
      '79cce5',
      () =>
        g(
          'nx-drift',
          p(
            'M72 77Q52 77 53 62Q56 46 75 49Q83 26 108 43Q123 32 139 51Q160 49 164 66Q162 77 143 77Z',
            'fill="#284e60"',
          ) +
            p(
              'M167 66Q150 66 153 53Q159 42 173 45Q187 26 204 44Q226 40 230 57Q230 66 217 66Z',
              'fill="#34576b"',
            ),
        ) +
        g(
          'nx-fall',
          seq(10, (i) => line(67 + i * 16, 91 + (i % 3) * 9, 60 + i * 16, 108 + (i % 3) * 9)),
        ) +
        c(240, 39, 15, glow),
    ],
    [
      'UP CLM',
      '高層気象・大気循環',
      'JET STREAM',
      '91c7ff',
      () =>
        seq(5, (i) =>
          g(
            'nx-flow',
            p(
              `M15 ${37 + i * 20}Q75 ${4 + i * 20} 130 ${45 + i * 16}T305 ${32 + i * 20}`,
              'stroke-dasharray="15 5"',
            ),
            `opacity="${0.4 + i * 0.1}"`,
          ),
        ) + p('M212 72l14-3-8-10', glow),
    ],
    [
      'AST',
      '天文・暦',
      'PLANETARY ORBITS',
      'a6baff',
      () =>
        stars() +
        c(160, 86, 13, 'fill="#e8bb67" stroke="#ffe5a5"') +
        seq(4, (i) => orbit(27 + i * 15, c(160, 59 - i * 15, 3 + i * 0.65, fill))),
    ],
    [
      'SW',
      '宇宙天気',
      'SOLAR WIND',
      'ffc17a',
      () =>
        g(
          'nx-breathe',
          c(73, 86, 30, 'fill="#713e26"') +
            seq(12, (i) =>
              line(
                73 + 36 * Math.cos((i * Math.PI) / 6),
                86 + 36 * Math.sin((i * Math.PI) / 6),
                73 + 47 * Math.cos((i * Math.PI) / 6),
                86 + 47 * Math.sin((i * Math.PI) / 6),
                glow,
              ),
            ),
        ) +
        g(
          'nx-flow',
          seq(5, (i) =>
            p(
              `M110 ${48 + i * 18}Q160 ${40 + i * 18} 200 ${55 + i * 15}`,
              'stroke-dasharray="5 8"',
            ),
          ),
        ) +
        c(238, 86, 23, 'fill="#17495d"') +
        seq(3, (i) => e(238, 86, 35 + i * 10, 29 + i * 10, 'opacity=".65"')),
    ],
    [
      'AIR GHG',
      '大気環境・温室効果ガス',
      'ATMOSPHERIC PARTICLES',
      'a8d8ad',
      () =>
        g(
          'nx-drift',
          seq(26, (i) =>
            c(
              33 + ((i * 53) % 251),
              25 + ((i * 31) % 115),
              2 + (i % 4),
              i % 3 === 0 ? glow : 'opacity=".6"',
            ),
          ),
        ) +
        g(
          'nx-breathe',
          line(145, 85, 160, 67) +
            line(160, 67, 175, 85) +
            c(145, 85, 8, 'fill="#53757c"') +
            c(160, 67, 10, 'fill="#7e6258"') +
            c(175, 85, 8, 'fill="#53757c"'),
        ),
    ],
    [
      'SEA',
      '海洋',
      'OCEAN CURRENTS',
      '6cdbe5',
      () =>
        g(
          'nx-drift',
          seq(5, (i) => wave(53 + i * 17, 8 + i * 1.2, i * 0.8)),
        ) +
        g('nx-flow', p('M55 116Q100 73 155 98T270 59', 'stroke-dasharray="9 6" ' + glow)) +
        p('M260 53l12 4-4 12', glow),
    ],
    [
      'RIV WAT',
      '河川・水資源',
      'WATER CYCLE',
      '78d4ef',
      () =>
        p('M22 117L75 35l36 59 28-37 42 60', 'fill="#244b51"') +
        p('M86 68Q126 98 158 101T223 130H295', 'stroke-width="9" opacity=".22"') +
        g(
          'nx-flow',
          p('M86 68Q126 98 158 101T223 130H295', 'stroke-width="4" stroke-dasharray="8 7"'),
        ) +
        rect(222, 93, 39, 25) +
        seq(3, (i) => e(230 + i * 11, 96, 5, 3)),
    ],
    [
      'EQ',
      '地震・地球科学',
      'SEISMIC WAVES',
      'efba92',
      () =>
        c(100, 86, 50, 'fill="#473d42"') +
        c(100, 86, 36, 'fill="#805346"') +
        c(100, 86, 21, 'fill="#d59152"') +
        g('nx-breathe', c(100, 86, 58, 'stroke-dasharray="3 6"')) +
        g(
          'nx-flow',
          p(
            'M159 91h17l7-5 6 11 8-26 8 39 8-45 10 25 7-6 9 7h55',
            glow + ' stroke-dasharray="160 8"',
          ),
        ),
    ],
    [
      'PWR SOL WND',
      '電力・日射・風況',
      'ENERGY SYSTEMS',
      'e7d58a',
      () =>
        g(
          'nx-drift',
          wave(119, 14, 0) +
            g('', wave(119, 14, 2.094), 'stroke="#79b9ef"') +
            g('', wave(119, 14, 4.189), 'stroke="#9ee0b1"'),
        ) +
        line(81, 93, 81, 47) +
        g(
          'nx-turn-local',
          seq(3, (i) =>
            p(`M81 47l${24 * Math.cos(i * 2.094)} ${24 * Math.sin(i * 2.094)}`, 'stroke-width="3"'),
          ),
          'style="--nx-origin:81px 47px"',
        ) +
        p('M186 76l14-31h65l-14 31z M194 60h63 M214 45l-14 31 M236 45l-14 31', glow),
    ],
    [
      'FIN TRD',
      '経済・金融・貿易',
      'GLOBAL MARKETS',
      'a0e4b0',
      () =>
        seq(11, (i) =>
          rect(
            38 + i * 22,
            132 - (((i * 37) % 77) + 10),
            12,
            ((i * 37) % 77) + 10,
            'fill="#32645d" stroke="none"',
          ),
        ) +
        g(
          'nx-flow',
          p(
            'M38 108L62 97 84 110 106 80 128 93 150 64 172 80 194 58 216 65 238 39 262 31',
            glow + ' stroke-width="2.5" stroke-dasharray="200 8"',
          ),
        ),
    ],
    [
      'BIO AGR SOIL',
      '季節・生物・農林業・土壌',
      'BIOSPHERE',
      'b6d68e',
      () =>
        rect(28, 109, 264, 41, 'fill="#453c37" stroke="none"') +
        line(28, 119, 292, 119, 'stroke="#a2805b"') +
        g(
          'nx-sway',
          line(160, 120, 160, 38, 'stroke-width="3"') +
            p(
              'M160 68Q123 32 111 52Q117 80 160 78 M160 90Q199 55 213 68Q207 94 160 98 M160 49Q178 20 190 31Q192 52 160 58',
              fill,
            ),
          'style="--nx-origin:160px 120px"',
        ) +
        p('M160 120l-20 24m20-24 22 25m-22-25v29'),
    ],
    [
      'IND URB',
      '産業・交通・都市',
      'INFRASTRUCTURE',
      '9cc5da',
      () =>
        seq(7, (i) =>
          rect(24 + i * 39, 99 - ((i * 19) % 53), 29, 39 + ((i * 19) % 53), 'fill="#254456"'),
        ) +
        seq(7, (i) =>
          seq(3, (j) => rect(30 + i * 39, 109 - j * 10, 5, 4, 'fill="#8cc9c9" stroke="none"')),
        ) +
        line(15, 145, 305, 145) +
        g(
          'nx-drift',
          rect(70, 129, 64, 12, 'fill="#478e91"') + c(84, 145, 4, fill) + c(119, 145, 4, fill),
        ),
    ],
    [
      'GLB ENV RES',
      '全球観測・環境保全・天然資源',
      'EARTH OBSERVATION',
      '7cdec9',
      () =>
        earth() +
        orbit(67, c(160, 19, 5, fill) + rect(145, 15, 30, 8, 'fill="#426b75"')) +
        g('nx-turn', e(160, 86, 103, 34, 'transform="rotate(-27 160 86)"') + c(251, 39, 3, fill)),
    ],
    [
      'SOC LAB EDU',
      '社会・公衆衛生・労働・教育',
      'HUMAN SYSTEMS',
      'c2b6ed',
      () =>
        seq(12, (i) => {
          const x = 56 + (i % 6) * 42,
            y = 54 + Math.floor(i / 6) * 51;
          return g(
            i % 3 === 0 ? 'nx-breathe' : '',
            c(x, y, 6, fill) + p(`M${x - 11} ${y + 23}v-5q0-11 11-11t11 11v5Z`, fill),
            `style="--nx-origin:${x}px ${y}px"`,
          );
        }) + line(35, 143, 285, 143, glow),
    ],
    [
      'SCI ICT',
      '科学技術・知的財産・通信',
      'SCIENCE NETWORK',
      '92d1ef',
      () =>
        g(
          'nx-turn',
          seq(6, (i) => e(160, 86, 65, 21, `transform="rotate(${i * 30} 160 86)" opacity=".65"`)) +
            c(225, 86, 4, fill) +
            c(95, 86, 4, fill),
        ) +
        c(160, 86, 11, 'fill="#508f8c"') +
        seq(4, (i) =>
          p(`M${22 + i * 8} 25h22v17h22M${298 - i * 8} 147h-22v-17h-22`, 'opacity=".4"'),
        ),
    ],
    [
      'RARE',
      'オーロラ',
      'AURORA OBSERVATORY',
      '9bf5c0',
      () =>
        stars() +
        g(
          'nx-sway',
          seq(8, (i) =>
            p(
              `M13 ${55 + i * 7}Q75 ${-18 + i * 9} 140 ${54 + i * 7}T310 ${26 + i * 8}`,
              `stroke-width="5" opacity="${0.12 + i * 0.065}"`,
            ),
          ),
        ) +
        p('M10 152L72 112l32 23 42-41 42 40 38-17 84 35Z', 'fill="#17343c" stroke="none"'),
    ],
    [
      'RARE',
      '皆既日食',
      'TOTAL SOLAR ECLIPSE',
      'ffd7a0',
      () =>
        stars() +
        g(
          'nx-breathe',
          seq(5, (i) => c(160, 86, 44 + i * 6, `stroke-width="3" opacity="${0.5 - i * 0.085}"`)),
        ) +
        c(160, 86, 40, 'fill="#f1c372"') +
        g('nx-drift-small', c(160, 86, 38, 'fill="#101d2a" stroke="none"')),
    ],
    [
      'RARE',
      '流星群',
      'METEOR SHOWER',
      'c4e1ff',
      () =>
        stars() +
        g(
          'nx-meteor',
          seq(8, (i) =>
            line(
              32 + i * 37,
              18 + ((i * 19) % 95),
              8 + i * 37,
              45 + ((i * 19) % 95),
              `stroke-width="${1 + (i % 3)}" opacity=".8"`,
            ),
          ),
        ) +
        p('M12 153Q160 91 308 153', 'fill="#17394b"'),
    ],
    [
      'RARE',
      '超新星',
      'SUPERNOVA',
      'ff9ebf',
      () =>
        stars() +
        g(
          'nx-breathe',
          seq(6, (i) =>
            c(160, 86, 14 + i * 11, `opacity="${0.8 - i * 0.12}" stroke-dasharray="3 5"`),
          ) +
            seq(16, (i) =>
              line(
                160 + 20 * Math.cos((i * Math.PI) / 8),
                86 + 20 * Math.sin((i * Math.PI) / 8),
                160 + 62 * Math.cos((i * Math.PI) / 8),
                86 + 62 * Math.sin((i * Math.PI) / 8),
                glow,
              ),
            ),
        ) +
        c(160, 86, 9, 'fill="#fff0d7"'),
    ],
    [
      'RARE',
      'NEXUS全観測網',
      'NEXUS GRAND CONVERGENCE',
      'e9d598',
      () =>
        stars() +
        earth() +
        g(
          'nx-turn',
          seq(12, (i) => {
            const x = 160 + 69 * Math.cos((i * Math.PI) / 6),
              y = 86 + 69 * Math.sin((i * Math.PI) / 6);
            return (
              line(160, 86, x, y, 'opacity=".4"') +
              c(x, y, 3, fill) +
              line(
                x,
                y,
                160 + 69 * Math.cos(((i + 1) * Math.PI) / 6),
                86 + 69 * Math.sin(((i + 1) * Math.PI) / 6),
                glow,
              )
            );
          }),
        ) +
        g('nx-breathe', c(160, 86, 77, 'stroke-dasharray="1 5"')),
    ],
  ];
  // Rare outcomes occupy exactly 6% of the unit interval. All 15 normal themes share 94%.
  const roll = random();
  const rareCutoffs = [0.03, 0.045, 0.053, 0.058, 0.06];
  const rareIndex = rareCutoffs.findIndex((limit) => roll < limit);
  const index =
    rareIndex < 0 ? Math.min(14, Math.floor(((roll - 0.06) / 0.94) * 15)) : 15 + rareIndex;
  const facts = [
    [
      '相対湿度は、その気温での飽和水蒸気圧に対する水蒸気圧の割合です。',
      '雨滴は雲粒が成長することで生じます。',
    ],
    [
      'ジェット気流は対流圏上部などを流れる強い帯状の風です。',
      '気圧傾度力とコリオリ力がつり合う風を地衡風と呼びます。',
    ],
    [
      '月相は月・地球・太陽の位置関係によって変化します。',
      '地球の自転軸は公転面の法線に対して約23.4度傾いています。',
    ],
    [
      '太陽フレアは太陽大気で起こる急激なエネルギー解放現象です。',
      '太陽風は太陽から流れ出すプラズマです。',
    ],
    [
      '二酸化炭素は地表から放射される赤外線の一部を吸収します。',
      'PM2.5は粒径2.5マイクロメートルを基準に捕集される微小粒子状物質です。',
    ],
    ['潮汐には主に月と太陽の重力が関わります。', '海水の密度は水温・塩分・圧力に依存します。'],
    [
      '河川の流量は単位時間に断面を通過する水の体積です。',
      '浄水処理では原水の性質に応じて凝集・沈殿・ろ過などを組み合わせます。',
    ],
    ['P波はS波より一般に速く伝わります。', '地球の外核は液体で、S波は液体中を伝わりません。'],
    [
      '平衡三相交流では各相の位相が120度ずれています。',
      '風が持つ運動エネルギーの通過率は、密度と面積が一定なら風速の3乗に比例します。',
    ],
    [
      '物価指数は選定した財やサービスの価格の変化を表します。',
      '実質GDPは価格変動の影響を除いて生産活動の変化を把握する指標です。',
    ],
    [
      '光合成は光エネルギーを利用して有機物を合成する過程です。',
      '土壌の空隙には水や空気が存在し、植物の生育に関わります。',
    ],
    [
      '電動機は電気エネルギーを機械エネルギーに変換します。',
      '都市のヒートアイランド現象には土地被覆や人工排熱などが関わります。',
    ],
    [
      '極軌道衛星は高緯度を含む広い範囲を繰り返し観測できます。',
      '地球観測には反射した太陽光や地表からの熱放射などが利用されます。',
    ],
    [
      '人口密度は人口を面積で割った指標です。',
      '年齢構成の異なる集団を比較するときには年齢調整率が用いられます。',
    ],
    ['電磁波は真空中を光速で伝わります。', '光ファイバーは屈折率の差を利用して光を導波します。'],
    [
      'オーロラの緑色の光は主に酸素原子の発光によるものです。',
      'オーロラは磁気圏から大気に入射する粒子と大気成分の相互作用で発光します。',
    ],
    [
      '皆既日食では月が太陽の光球を覆い、コロナが見えることがあります。',
      '太陽が完全に隠れる皆既の時間以外は、適切な日食観察用の遮光器具が必要です。',
    ],
    [
      '流星は宇宙から飛来した物質が大気中で発光する現象です。',
      '流星群は地球が彗星などに由来するダストの流れを通過するときに見られます。',
    ],
    [
      '超新星は恒星の進化に伴う大規模な爆発現象です。',
      '大質量星の中心核が重力崩壊して超新星を起こす場合があります。',
    ],
    [
      '気象・地震・海洋などの観測値を比較するには時刻・地点・単位の整合が重要です。',
      '欠測値はゼロとは異なり、有効な観測値が得られていないことを示します。',
    ],
  ];
  // Indices 0–1 are retained solely for exact replay of existing history.
  // New launches draw from 200 contemporary applied notes, ten per theme.
  const appliedFacts = JSON.parse(`[
[["WX.01","最高気温","気象庁の地上観測では日最高気温を集計します。平年との比較は猛暑や冷夏の評価に役立ち、学校の屋外活動や施設の冷房計画にも応用できます。熱中症の判断には暑さ指数も必要です。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.19","降水量","気象庁が集計する降水量は、多雨・少雨の評価に使われます。自治体では雨水排水設備の運用や水資源管理を検討する際、河川水位などと組み合わせると役立ちます。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.20","最大1時間降水量","気象庁は日最大1時間降水量を短時間の強雨を捉える防災指標として提供します。道路冠水や排水ポンプ運転の検討では総雨量とともに雨の集中度を確認します。","気象庁・気象データの解説","https://www.data.jma.go.jp/stats/data/mdrr/faq/index_k.html","https://open-meteo.com/en/docs"],["WX.17","最大瞬間風速","気象庁の地上気象観測の風データは強風状況の把握に使えます。最大瞬間風速を確認することで、工事現場の仮設物やクレーン作業の安全管理に活用できます。作業中止基準は別途確認します。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.24","日照時間","気象庁は日照時間を気候評価の資料として集計しています。農業の生育評価や建物の日照環境を検討する手がかりになり、日射量と併用すると太陽エネルギーの条件も分析できます。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.10","露点温度","空調設備で結露を防ぐには、冷却配管や吹出口の表面温度を露点と比較します。NEXUSの露点温度と室内測定値を使い分ければ、建物の断熱・除湿設計を考える入口になります。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.23","積雪深","気象庁の積雪深観測は雪害対策の基礎です。道路除雪や屋根の積雪管理では深さだけでなく雪の密度、降雪予測、構造の許容荷重も必要です。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"],["WX.33","視程","空港では視程などの気象情報を運航判断に利用します。霧で視界が狭まると計器進入が重要になります。NEXUSの代表地点値は空港固有の滑走路視距離の代わりにはなりません。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"],["WX.45","冷房度日 基準24℃","冷房度日は冷房需要の気温要因を年度間で比較する方法です。公共施設の電力使用量が増えたとき、猛暑の影響と設備効率の変化を分けて考える分析に応用できます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["WX.25","全天日射量","全天日射量は太陽光発電だけでなく建物の冷房負荷にも関係します。気象データと外壁・窓の方位を組み合わせることで、日よけや高断熱化の設計効果を考えられます。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"]],
[["UP.02","850hPa気温","気象庁は毎日9時・21時にラジオゾンデ観測を行い、数値予報に利用します。850hPaの気温は下層への寒気の流入や降雪の可能性を検討する材料の一つです。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.04","500hPa気温","気象庁の上空観測は天気予報を支えます。500hPa気温と地上付近の暖湿な空気を比較すると、大気の不安定さを評価し、雷雨の予測を考える手がかりになります。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.08","850hPa湿度","毎日2回のラジオゾンデ観測で湿度も測定します。850hPaの湿度と風を組み合わせれば、水蒸気の流入や前線付近の降水発生の条件を調べられます。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.19","300hPa風速","気象庁の高層風観測は航空機の運航管理にも使われます。300hPa付近の強風分布はジェット気流を捉える材料で、飛行経路や燃料消費を検討する上で重要です。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["CLM.01","北極振動 AO 日指数","NOAA気候予測センターは日別の北極振動指数と予測を公表しています。極域と中緯度の大気循環を把握し、寒気の南下を考える材料にできますが、日本の気温を指数だけで決定できません。","NOAA気候予測センター・北極振動","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao.shtml","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao_body.html"],["UP.06","850hPa相当温位","850hPa相当温位は暖かく湿った空気の流入を捉える材料です。梅雨前線の大雨を考察するとき、風向や水蒸気量と重ねて雨を生む空気の供給経路を調べます。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://open-meteo.com/en/docs"],["UP.13","500hPa高度","気象庁は500hPa等圧面天気図を作成します。高度の谷と尾根から上空の大気の流れを読み、地上の低気圧や前線の発達を考える手がかりにします。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.25","CAPE","CAPEは空気塊の浮力による対流のエネルギーを見積もる指標です。雷雨の発達可能性を考える際、風の鉛直変化や持ち上げのきっかけと併せて評価します。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.30","可降水量","可降水量は大気柱に含まれる水蒸気の総量に相当します。集中豪雨を考える際、湿った空気の流入と上昇を比較します。水蒸気が多いだけで豪雨になるとは限りません。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://open-meteo.com/en/docs"],["UP.24","0℃高度","上空の0℃高度は雲の氷相や降水の種類を考える材料です。航空機の着氷リスクの評価にも関連しますが、実際の運航は専用の気象情報を使います。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://www.jma.go.jp/jma/menu/arcdata.html"]],
[["AST.01","日の出時刻","国立天文台の暦計算室では地点・日付別の日の出時刻を算出できます。屋外作業開始や照明の点灯消灯時刻を計画する際の参考となります。実際の明るさは天候にも左右されます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.03","太陽南中時刻","国立天文台は太陽の南中時刻を計算できるサービスを提供しています。太陽高度の変化と合わせ、日影や太陽光パネルに影がかかる時間帯を検討する例があります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.09","市民薄明開始","市民薄明は太陽中心の伏角6度を境に定義されます。国立天文台の暦計算は屋外活動や照明計画の参考になります。照明の法定基準や実際の照度とは別の指標です。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.15","月齢","国立天文台は月齢を日付ごとに計算します。天体写真の観測日を決める際、月明かりの影響を避ける候補日を選ぶのに役立ちます。月の出入りと合わせて判断します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.27","二十四節気","国立天文台が発行する暦象年表には二十四節気が掲載されます。季節行事の暦や農作業の時期を考える参考ですが、実際の播種時期は地温・天候などを確認して決めます。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.06","日の入り方位","国立天文台の方位計算は日没の方向を調べることができます。高層ビルの間から夕日を撮影する位置や、西日を受ける建物の遮蔽計画を考える参考になります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.07","可照時間","可照時間は晴天で地平線まで見通せる場合の昼の長さです。高緯度と低緯度の太陽光利用の季節差を考えるとき、実際の日照時間や日射量と区別して使います。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.08","可照時間前日差","昼の長さが前日より何分変わったかを追うと、春秋と夏冬で季節の進み方が異なることが分かります。照明の年間タイマー設定を考えるための応用例です。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.10","市民薄明終了","市民薄明終了は太陽中心が地平線下6度に達する境界です。屋外照明の点灯計画の参考になりますが、道路照明の必要照度は現地条件と設計基準から決めます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.11","航海薄明開始","航海薄明は太陽の伏角12度を境とする区分です。海面の水平線と星を同時に観察できる時間帯を計画する際に関係します。現代の航海では電子航法や気象情報も用います。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"]],
[["SW.01","太陽黒点数","NOAA宇宙天気予報センターは黒点数を含む太陽活動の指標を継続公表します。黒点の変化は活動状況を把握する手がかりとなり、フレア等の監視計画に利用できます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"],["SW.02","F10.7太陽電波フラックス","NOAAの太陽電波フラックス資料は太陽活動の変化を追うためのデータです。高層大気の状態を評価するモデルの入力にも関連し、衛星運用の環境評価に役立ちます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"],["SW.04","最大フレア等級","NOAAは太陽フレアに伴う電波障害をR尺度で通知します。フレア等級の監視は、航空・船舶などで用いる短波通信の障害リスクを調べる材料です。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/products/goes-x-ray-flux"],["SW.06","太陽風速度","NOAAは地球上流の太陽風データなどを公開しています。速度と磁場の向き等を組み合わせて地磁気擾乱の可能性を判断し、衛星・電力分野への警戒につなげます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.20","電離圏TEC","電離圏の電子量TECは衛星測位信号の遅延に関係します。宇宙天気による測位精度の悪化を調べる際に有用です。NEXUSのTECは同化解析系列で、現地の直接実測とは区別します。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/glotec"],["SW.03","太陽X線フラックス","太陽X線の強度はNOAAの短波通信障害尺度と関係します。航空機の長距離通信のリスクを考えるとき、太陽の活動と地球の昼側に着目する理由が分かります。","NOAA・宇宙天気警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.18","陽子フラックス","高エネルギー陽子の増加は宇宙放射線環境の変化を示します。衛星の運用や高緯度航空便への影響を評価する材料になり、NOAAの放射線嵐情報と併せて確認できます。","NOAA・宇宙天気警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.19","電子フラックス","NOAAは静止軌道のGOES衛星で電子フラックスを測定します。高エネルギー電子による衛星内部の帯電リスクを監視する材料で、宇宙機の故障対策を学べます。","NOAA・GOES電子フラックス","https://www.spaceweather.gov/products/goes-electron-flux","https://www.swpc.noaa.gov/products/goes-electron-flux"],["SW.34","新活動領域数","太陽表面の活動領域を継続的に追跡することで、フレアが起こりうる領域を監視できます。NOAAの活動領域資料は、宇宙天気予報の判断材料の一つです。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-and-geophysical-activity-summary"],["SW.05","M級以上フレア数","M級以上のフレア発生数を日別に追うと太陽活動の変化を比較できます。ただし通信への影響は発生数だけでなく強度、位置、地球側の条件にも左右されます。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"]],
[["AIR.01","PM2.5","環境省のPM2.5環境基準は年平均15μg/m³以下かつ日平均35μg/m³以下です。自治体の常時監視は汚染状況を把握し、住民への情報提供に活用されます。モデル値を測定局の基準適合判定に代用しません。","環境省・PM2.5情報","https://www.env.go.jp/air/osen/pm/info.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.04","NO₂","大気汚染の常時監視では窒素酸化物などの濃度を把握します。NO₂の変動を交通量や気象条件と比較することで、道路沿道の汚染対策を検討する材料になります。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.07","SO₂","自治体が行う大気常時監視の目的には、環境基準に照らした評価があります。SO₂は燃焼排出等の影響を調べる項目で、設備や燃料の対策効果を評価する例があります。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.09","O₃","オゾン濃度は光化学反応の進行を考える材料です。日射・気温・風と比較して高濃度になりやすい条件を調べられます。日本の光化学オキシダントの基準とO₃単独のモデル値は区別します。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["GHG.01","全球二酸化炭素（CO₂） 月平均濃度","NOAA地球監視研究所は全球の月平均CO₂濃度を公開します。排出削減策と大気中濃度の推移を考える基礎になりますが、濃度は排出量そのものではなく、吸収源などにも影響されます。","NOAA地球監視研究所・全球CO₂","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["AIR.12","黄砂濃度","気象庁は衛星や地上の測器で黄砂などの粒子を観測します。大陸から飛来する粒子の広がりを把握し、屋外作業や大気環境情報の判断材料にできます。","気象庁・黄砂観測","https://www.jma.go.jp/jma/kishou/know/env/kosahp/4-4kosa.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.13","エアロゾル光学的厚さ","気象衛星センターはひまわり等の可視データから海域のエーロゾル光学的厚さを算出します。大気全体の粒子による光の弱まりを捉える指標で、地上のPM2.5濃度とは違います。","気象庁・衛星エーロゾル光学的厚さ","https://www.data.jma.go.jp/mscweb/ja/prod/product_aero.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.23","PM2.5／PM10 日平均濃度比","PM2.5とPM10の比を比較すると、細かい粒子が相対的に多い日を見つけられます。黄砂や燃焼由来粒子を調べる入り口ですが、比だけで発生源を断定できません。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/air-quality-api"],["AIR.28","UV指数6以上の時刻数","UV指数6以上の時間数は強い紫外線にさらされる可能性のある時間帯を把握する応用指標です。屋外作業の時間配分や日よけの検討では実際の予報も確認します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/air-quality-api"],["GHG.04","全球六フッ化硫黄（SF₆） 月平均濃度","六フッ化硫黄は電力設備の絶縁などに用いられ、温室効果も大きいガスです。全球濃度を追うことは漏えい抑制や代替絶縁技術の背景を理解する手がかりになります。","指標台帳・原典候補","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"]],
[["SEA.08","実測潮位（時別）","気象庁は潮位を観測し、基準面からの海面高さを公開します。高潮時の浸水リスクや港湾利用の検討では、推算潮位と実測潮位を基準面をそろえて比較します。","気象庁・潮汐と海面水位","https://www.data.jma.go.jp/kaiyou/db/tide/knowledge/tide/yougo.html","https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"],["SEA.09","潮位偏差","推算潮位との差である潮位偏差は、気象などによる海面の変動を調べる手がかりです。高潮対策では台風や低気圧時の偏差と標高基準の潮位を確認します。","気象庁・潮汐と海面水位","https://www.data.jma.go.jp/kaiyou/db/tide/knowledge/tide/yougo.html","https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"],["SEA.10","有義波高","気象庁は波浪観測情報を1時間ごとに更新しています。有義波高は海上作業や船舶運航の安全性を考える材料で、周期・波向・予報も併せて利用します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.13","うねり波高","遠くの低気圧などで発生したうねりは、現地の風が弱くても到達します。気象庁の波浪情報を海岸工事・船舶の運航可否の検討に用いる際は、風浪だけでなくうねりを確認します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.32","Niño 3 海面水温 月平年差","気象庁は毎月10日頃、エルニーニョ監視速報を公表しています。NINO.3海域の海面水温偏差を監視して季節的な天候の見通しを考えます。日本の天候は他の要因にも左右されます。","気象庁・エルニーニョ監視","https://www.data.jma.go.jp/cpd/elnino/","https://www.cpc.ncep.noaa.gov/data/indices/index.shtml"],["SEA.15","海面水温","海面水温は大気と海の熱交換や台風の発達を考える基礎資料です。台風進路上の水温を調べる際は、海の深い層の熱や上空の風も重要になります。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.18","海流速度","海流速度は漂流物の移動を考えるときの重要な情報です。捜索や海洋汚染の拡散予測では風、波、時刻による流れの変化を含む専用モデルを使います。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.20","海水中溶存酸素","海水中の溶存酸素は魚介類の生息環境を考える指標です。夏の大阪湾などの貧酸素化を検討するとき、底層の水温・塩分・水質も併せて評価します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://www.pref.osaka.lg.jp/o120070/kankyohozen/osaka-wan/sokuho_sea_r8.html"],["SEA.11","平均波周期","同じ波高でも周期が違うと船の揺れや構造物への作用が変わります。波周期は海上施工の稼働率や港湾構造物の検討に関係する基本量です。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.47","大阪湾モデル 気圧による海面高度変化 日平均","気圧が下がると海面が上昇する効果があります。大阪湾モデルの気圧による海面高度変化は高潮の原因を分けて考える材料で、風による吹き寄せも別に評価します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"]],
[["RIV.01","淀川水位（枚方）","国土交通省の川の防災情報では河川水位などを公表します。枚方の淀川水位は流域の洪水状況を知る材料で、自治体の避難情報や水防活動は指定水位・予測等も踏まえて判断します。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"],["RIV.03","淀川流量（高浜）","河川の流量は水資源管理と洪水分析の基本資料です。淀川の高浜流量を降水量・ダム放流と比較すれば、下流の取水や洪水時の流況を検討する手がかりになります。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"],["RIV.10","日吉ダム放流量","国土交通省の川の防災情報ではダム放流も確認できます。日吉ダムの放流量は下流の水位変化を考える材料です。ダム操作は規則・流入予測・貯水状況に基づいて行われます。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.12","桂川濁度（渡月橋）","国土交通省は一級河川の水質状況を調査・公表しています。桂川の濁度は土砂や浮遊物の影響を把握する手がかりで、浄水場では原水水質に応じた処理条件の検討に役立ちます。","国土交通省・河川水質の現況","https://www.mlit.go.jp/river/toukei_chousa/kankyo/kankyou/suisitu/index.html","https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"],["WAT.02","日本 安全に管理された飲料水サービス利用人口割合（年次）","国連SDG6は2030年までの安全で手頃な飲料水への普遍的アクセスを目指します。世界銀行の年次系列で安全に管理された飲料水の利用率を比較し、水供給の課題を把握できます。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.H2O.SMDW.ZS"],["RIV.06","琵琶湖水位（6時）","琵琶湖の水位は淀川水系の水資源を理解する重要な資料です。渇水や洪水時には流入・流出、瀬田川洗堰の操作などを含めた水系全体の管理が必要です。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.09","日吉ダム貯水率","水資源機構は管理ダムの利水容量に対する貯水率を公表します。渇水時の水供給調整を理解する手がかりで、日吉ダムを見る際は貯水率の分母も確認します。","水資源機構・水源情報","https://www.water.go.jp/honsya/honsya/suigen/junpo/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.15","淀川水位基準区分（枚方）","国土交通省は河川の水位に応じた防災情報を提供しています。枚方の水位を基準区分と合わせて見ることで洪水の警戒段階を学べます。避難は公式情報に従います。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"],["RIV.18","淀川下流流量予報（四分位範囲）","流量予報の四分位範囲は予測のばらつきを示す資料です。洪水対策の検討では中央値だけでなく上振れも考慮します。これは観測流量や公式の避難判断基準とは別です。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://open-meteo.com/en/docs/flood-api"],["WAT.08","日本 水ストレス（利用可能淡水資源に対する取水）（年次）","SDG6の水ストレス指標は利用可能な淡水資源に対する取水の負荷を測ります。取水設備の拡張と節水・再利用の必要性を国際比較する材料になります。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/ER.H2O.FWST.ZS"]],
[["EQ.03","国内有感地震数","気象庁は地域の地震活動を月ごとに取りまとめます。有感地震数は活動状況を知る手がかりですが、件数の増加だけで大地震の時期を予知することはできません。","気象庁・地震の活動状況","https://www.data.jma.go.jp/eqev/data/","https://xml.kishou.go.jp/xmlpull.html"],["EQ.07","国内最大震度","気象庁の地震情報では震度を発表します。最大震度は地震後の被害把握や設備点検の優先順位を考える材料です。マグニチュードとは異なり、地点の揺れの強さを表します。","気象庁・地震情報","https://www.jma.go.jp/jma/kishou/know/jishin/joho/seisinfo.html","https://xml.kishou.go.jp/xmlpull.html"],["EQ.10","長周期地震動最大階級","気象庁は高層建物の防災対応を支援するため長周期地震動階級を発表します。地震後の高層階の被害確認やエレベーター等の安全確認を検討する参考になります。","気象庁・地震津波防災","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/eew/data/ltpgm_explain/data/past/past_list.html"],["EQ.11","津波情報","気象庁の津波情報は沿岸地域の防災行動を支援します。到達予想や観測された津波の高さを公表し、自治体や住民の避難判断に活用されます。現地では公式の警報・避難指示を優先します。","気象庁・地震津波防災","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml"],["EQ.14","代表火山噴火警戒レベル","気象庁の火山情報に含まれる噴火警戒レベルは、対象火山ごとの警戒範囲や防災対応を伝える指標です。登山や火山周辺の施設管理では最新の規制と併せて確認します。","気象庁・知識解説","https://www.jma.go.jp/jma/menu/menuknowledge.html","https://www.data.jma.go.jp/vois/data/report/activity_info/506.html"],["EQ.01","世界M4.5以上地震数","USGSは世界の地震イベントを検索できるカタログを提供しています。同じ規模・期間・地域条件で件数を集計すれば、地震活動の違いを比較できます。検出能力の差にも注意します。","USGS・地震カタログ","https://earthquake.usgs.gov/fdsnws/event/1/","https://earthquake.usgs.gov/fdsnws/event/1/"],["EQ.08","最大規模地震の深さ","地震の深さはプレートの沈み込みや地表の揺れの理解に重要です。震源の深さと地図上の位置を重ねて、地下のプレート形状を考える研究につなげられます。","USGS・地震カタログ","https://earthquake.usgs.gov/fdsnws/event/1/","https://earthquake.usgs.gov/fdsnws/event/1/"],["EQ.13","代表火山火山性地震数","気象庁は火山活動を地震計などで監視しています。火山性地震数の変化は地下の活動を考える材料ですが、噴火警戒の判断には地殻変動や火山ガス等も必要です。","気象庁・地震津波火山情報","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506"],["EQ.19","全球 M4.5以上 浅発地震数（70km未満）","世界の浅い地震だけを抽出すると、地表近くの活動帯の分布を学べます。構造物の被害評価では深さ以外に規模、距離、地盤、建物の特性も重要です。","USGS・地震カタログ","https://earthquake.usgs.gov/fdsnws/event/1/","https://earthquake.usgs.gov/fdsnws/event/1/"],["EQ.15","地球自転LOD","地球の自転速度はわずかに変動し、一日の長さLODにも現れます。精密な天体観測や衛星測位の座標・時刻の整合に関係する地球回転パラメータです。","指標台帳・原典候補","https://maia.usno.navy.mil/products/bulletin-a","https://maia.usno.navy.mil/products/bulletin-a"]],
[["PWR.01","関西電力需要","関西電力送配電はエリア需要と電源別供給実績を公表しています。需要の時間変化は発電と消費のバランスを理解し、事業所のピーク電力対策を考える材料になります。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"],["PWR.07","予備率","関西電力送配電のでんき予報は電力需給の見通しを伝えます。予備率は供給余力を考える指標で、設備故障や需要増加に備える余裕の確保が重要です。","関西電力送配電・でんき予報","https://www.kansai-td.co.jp/denkiyoho/","https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"],["PWR.08","太陽光発電出力","関西エリアの太陽光発電出力は需給実績で確認できます。日中の変動を需要や蓄電池・揚水と比較し、再エネを活用しながら需給を調整する仕組みを理解できます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["SOL.02","南向き30°傾斜面日射 日積算","傾斜面日射のモデル値は太陽光パネルの設置条件を比較する際に使えます。南向き30度の推計日射を発電量試算に利用できますが、現地の影や汚れ、温度損失も考慮します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["WND.02","地上120m風速 日平均","高度別風速のモデル情報は風力発電の候補地を絞る際の参考です。120m風速を地表風速と区別し、実際の風車選定では現地観測・乱流・極端風などの評価も必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["PWR.14","揚水発電出力","揚水発電は水を高い場所へ蓄え、需要が大きい時間に発電する仕組みです。関西の発電実績を太陽光や需要と重ねると、電力を時間的に移す役割を考えられます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["PWR.16","蓄電池充放電","蓄電池は充電と放電を切り替えて需給調整に利用できます。出力の時系列を見ると余剰電力の活用を考えられます。瞬時の出力と蓄電容量は別の量です。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["PWR.17","連系線潮流","地域間連系線は電力エリア間の電力融通に関係します。関西の潮流を他地域の需要や再エネ出力と比較すると、広域で需給を調整する仕組みが見えてきます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["WND.03","地上180m風速 日平均","大型洋上風車ではハブ高さ付近の風況が重要です。180mのモデル風速は候補地比較の参考となり、実機設計ではライダー観測や極端風、波浪等も確認します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/about/special/johoteikyo/energykihonkeikaku2025_02.html","https://open-meteo.com/en/docs/dwd-api"],["PWR.18","再エネ比率","第7次エネルギー基本計画は2040年度の電源構成を展望し、再エネの最大限導入を掲げます。日々の関西再エネ比率は運用の変動を学ぶ資料で、全国の年次目標とは区別します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/about/special/johoteikyo/energykihonkeikaku2025_02.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"]],
[["FIN.07","ドル円","日本銀行は毎営業日の取引終了後に外国為替市況を公表しています。ドル円の変化は海外から機器・燃料を調達する企業の円換算費用を見積もる際の材料になります。","日本銀行・外国為替市況","https://www.boj.or.jp/statistics/market/forex/fxdaily/","https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"],["FIN.28","日本 消費者物価上昇率（年次）","総務省統計局は店舗等の価格を毎月調べ、消費者物価指数を作成します。年次の物価上昇率は物価の推移を知る資料で、金融政策や年金等の見直しの背景を考えるのに役立ちます。","総務省統計局・小売物価統計調査","https://www.stat.go.jp/data/kouri/doukou/","https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG"],["FIN.27","日本 実質GDP成長率（年次）","世界銀行WDIの年次実質GDP成長率は国際的な経済成長の比較に用いる系列です。物価の変化を除いた生産活動の動きを把握し、投資や公共事業計画の経済前提を検討できます。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG"],["TRD.01","日本 商品輸出総額（年次）","財務省は日本の輸出入の貿易統計を公表しています。年次の商品輸出総額は海外需要への依存や輸出産業の動向を比較する材料です。世界銀行系列と国内原表の通貨・定義を区別します。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TX.VAL.MRCH.CD.WT"],["TRD.08","日本 商品輸入に占める燃料割合（年次）","財務省貿易統計は輸入品目の内訳も調べられます。燃料輸入の割合を比較することで、エネルギー価格や為替変動が輸入費用に与える影響を検討できます。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TM.VAL.FUEL.ZS.UN"],["FIN.14","WTI原油","原油価格の変化は輸入燃料や石油化学原料の費用を考える材料です。WTIは米国の代表的な原油指標で、日本の実際の調達価格や為替を直接表すわけではありません。","指標台帳・原典候補","https://fred.stlouisfed.org/series/DCOILWTICO","https://fred.stlouisfed.org/series/DCOILWTICO"],["FIN.68","米国債10年−2年利回り差","米国の10年債と2年債の利回り差は金融市場が織り込む将来の金利環境を考える材料です。景気の見通しに用いる例がありますが、差だけで景気後退を確定できません。","指標台帳・原典候補","https://home.treasury.gov/treasury-daily-interest-rate-xml-feed","https://home.treasury.gov/treasury-daily-interest-rate-xml-feed"],["FIN.36","日本 研究開発支出の対GDP比（年次）","研究開発支出のGDP比は国の研究投資の規模を経済全体と比較する指標です。研究者数や特許、事業化を重ねることで、技術開発への資源配分を考えられます。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/GB.XPD.RSDV.GD.ZS"],["TRD.04","日本 商品交易条件指数（2015年=100）（年次）","輸出価格と輸入価格の比である交易条件は、同じ輸出でどれだけ輸入できるかを考える材料です。燃料高や為替による所得への影響を分析する際は価格指数の定義も確認します。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TT.PRI.MRCH.XD.WD"],["FIN.35","日本 対内直接投資純流入の対GDP比（年次）","対内直接投資のGDP比は海外企業による事業拠点や資本投資の動きを比較する資料です。半導体工場や研究拠点の誘致を考える際、投資額と雇用効果は別々に評価します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS"]],
[["BIO.01","桜開花","気象庁は統一基準で桜の開花日を観測します。各地の開花時期を比較して季節進行や気候の違いを把握し、地域の行事・観光計画の参考にもできます。","気象庁・生物季節観測","https://www.data.jma.go.jp/sakura/data/index.html","https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html"],["AGR.04","日本 穀物単収（年次）","農林水産省の作況調査では作物の単位面積当たり収穫量も調べます。単収の比較は天候や栽培条件による生産性の変動を評価する材料で、農業施策の検討に役立ちます。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://data.worldbank.org/indicator/AG.YLD.CREL.KG?locations=JP"],["AGR.10","日本 穀物生産量（年次）","農林水産省は収穫期の作物統計を公表します。穀物生産量は国内供給能力を評価する材料です。世界銀行の年次系列は対象穀物の範囲を確認して国際比較に用います。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://data.worldbank.org/indicator/AG.PRD.CREL.MT"],["SOIL.05","土壌水分 0–1cm 日平均","土壌水分のモデル値は畑の乾燥状況を考える手がかりです。浅い層の水分を降水・蒸発散と併せて見れば、灌水の必要性の検討に役立ちます。実際の灌水は現地測定も行います。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["SOIL.12","土壌水分 0–27cm 層平均","作物の根が利用する水を考える際は地表だけでなく土壌層の水分も重要です。0〜27cm層平均モデル値は乾燥の進行を比較する参考で、土質や作物による差を考慮します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["BIO.08","積算気温","積算気温は作物の生育が進む温度条件を比較する手がかりです。収穫時期の推定などに応用されますが、作物別の基準温度や品種、日照、水分も考慮します。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://open-meteo.com/en/docs/historical-weather-api"],["BIO.09","有効積算温度","有効積算温度は基準温度を超えた温度を積み上げる考え方です。害虫の発育時期や作物の生育予測に応用され、対象生物に合った基準を設定します。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://open-meteo.com/en/docs/historical-weather-api"],["SOIL.10","地表面最低温度","地表面の最低温度は放射冷却による霜の可能性を考える材料です。果樹園の霜対策ではモデルだけでなく作物の高さの実測温度や風も確認します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["AGR.12","日本 養殖生産量（年次）","養殖生産量は天然漁獲と区別して水産物の供給を評価する指標です。養殖の拡大と環境負荷を考える際、水温・酸素・飼料などの条件を併せて調べます。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/ER.FSH.AQUA.MT"],["AGR.06","日本 耕地面積当たり肥料消費（年次）","耕地面積当たり肥料消費は農業投入量の比較に役立ちます。収量を維持しつつ水質や温室効果ガスへの影響を抑えるには、土壌診断や施肥効率も重要です。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/AG.CON.FERT.ZS?locations=JP"]],
[["IND.01","日本 製造業付加価値の対GDP比（年次）","世界銀行WDIは製造業の付加価値がGDPに占める割合を年次で提供します。産業構造や製造業の経済的な重要性を比較し、産業振興策の論点を整理するのに使えます。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NV.IND.MANF.ZS"],["IND.08","日本 港湾コンテナ取扱量（年次）","国土交通省の港湾調査ではコンテナ個数などを集計します。港湾計画の将来貨物量推計や物流施策に用いられ、岸壁・ヤードなどの能力を考える基礎資料になります。","国土交通省・港湾調査","https://www.mlit.go.jp/k-toukei/kouwan.html","https://data.worldbank.org/indicator/IS.SHP.GOOD.TU"],["IND.10","日本 鉄道旅客輸送人キロ（年次）","国土交通省の鉄道輸送統計では旅客人キロを月ごとに公表します。輸送した人数だけでなく移動距離を含めた需要を分析し、交通網の整備や輸送力検討の参考にできます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.PASG.KM"],["URB.01","日本 陸地面積当たり人口密度（年次）","総務省の国勢調査は5年ごとに地域の人口を把握し、人口密度を調べられます。公共施設や交通・防災の需要を検討する資料です。NEXUSの世界銀行年次値は国勢調査そのものではありません。","総務省統計局・人口密度","https://www.stat.go.jp/library/faq/faq02/faq02a14.html","https://data.worldbank.org/indicator/EN.POP.DNST"],["URB.04","日本 標高5m未満の陸地面積割合（年次）","SDG11は都市の安全性と持続可能性の向上を目指します。標高5m未満の陸地割合は低地の分布を考える参考です。実際の高潮・洪水リスクには堤防や浸水想定、人口分布も必要です。","国連・2030年に向けた17のSDGs","https://sdgs.un.org/goals","https://data.worldbank.org/indicator/AG.LND.EL5M.ZS"],["IND.07","日本 登録航空会社の航空貨物輸送量（年次）","航空貨物輸送量は高付加価値製品や緊急物資の物流を考える資料です。空港の貨物施設の容量を検討するときは便数、季節変動、貨物の性質も確認します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IS.AIR.GOOD.MT.K1"],["IND.11","日本 鉄道貨物輸送トンキロ（年次）","国土交通省の鉄道輸送統計は貨物輸送量を扱います。トンキロで道路輸送と比較すれば、鉄道へのモーダルシフトや物流効率の検討につなげられます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.GOOD.MT.K6"],["IND.09","日本 鉄道路線総延長（年次）","鉄道路線総延長は交通基盤の規模を捉える資料です。人口や駅へのアクセスと併せて見ると、地域交通の整備や維持管理の課題を考えられます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.TOTL.KM"],["IND.05","日本 製造品輸出に占めるハイテク製品割合（年次）","ハイテク製品の輸出割合は産業の技術集約度を考える入口です。電子機器の輸出額だけで国内の研究力を判断せず、部品の供給網や付加価値も確認します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS"],["URB.02","日本 都市人口増加率（年次）","都市人口の増加率を追うと上下水道、学校、交通などの需要変化を考えられます。施設の更新計画では全国値だけでなく自治体の地区別人口推計を使います。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/SP.URB.GROW"]],
[["GLB.06","世界主要地点の日最高気温","世界主要地点の最高気温を同一モデル・時刻基準で比較すると、暑熱条件の地域差を検討できます。建築の冷房負荷の比較には日射・湿度等も必要で、モデル値と現地観測を区別します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/"],["GHG.02","全球メタン（CH₄） 月平均濃度","NOAA地球監視研究所は全球メタン濃度の推移を公開しています。農業、廃棄物、エネルギー分野の排出対策を考える背景資料です。濃度だけから個別の排出源は特定できません。","NOAA地球監視研究所・メタン","https://gml.noaa.gov/ccgg/trends_ch4/","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["ENV.01","日本 人口加重PM2.5年平均曝露濃度（年次）","国連SDG11の大気環境の指標には都市の微小粒子状物質の年平均濃度があります。人口加重PM2.5曝露濃度は人が受ける汚染の程度の比較に役立ち、測定局単独の値とは異なります。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3"],["RES.07","日本 天然資源枯渇費用の対GNI比（年次）","世界銀行の天然資源枯渇費用のGNI比は、資源の減少を経済評価に取り入れる年次指標です。所得の伸びだけでなく資源基盤を考慮し、持続可能な利用を検討する材料になります。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.ADJ.DRES.GN.ZS"],["ENV.03","日本 領海に占める海洋保護地域割合（年次）","SDG14は海洋資源の保全と持続可能な利用を目指します。海洋保護地域の割合は保全の面的な広がりを比較する材料ですが、保護の実効性や生態系の状態も別途評価します。","国連・2030年に向けた17のSDGs","https://sdgs.un.org/goals","https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS"],["GLB.07","世界主要地点の日最低気温","世界の最低気温を共通条件で比較すると、寒冷地の建物断熱や凍結対策を考えるきっかけになります。実際の設計には地域の長期観測と設計用気象条件が必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/"],["GHG.05","全球二酸化炭素（CO₂） 年増加量","全球CO₂の年増加量は濃度が一年にどれほど変わったかを示します。排出削減の進み方を考える際、海洋や森林の吸収変動も影響するため濃度増加と排出量を区別します。","NOAA・全球CO₂濃度","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["ENV.02","日本 陸域保護地域割合（年次）","陸域保護地域の面積割合は自然保全の範囲を考える指標です。生態系の保全には保護地域の広さに加え、つながりや管理状態、実際の生物の変化も重要です。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/ER.LND.PTLD.ZS"],["RES.05","日本 鉱物レントの対GDP比（年次）","鉱物レントのGDP比は鉱物資源から得る経済的な超過収益の規模を考える資料です。電池や電力設備の資源供給を検討する際、埋蔵量や採掘量とは区別します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.GDP.MINR.RT.ZS"],["ENV.04","日本 人口1人当たりCO₂排出量（土地利用・林業除外）（年次）","人口当たりCO₂排出量は国の排出構造を比較する材料です。脱炭素施策を評価するには総排出量、電源構成、産業構造も重要で、土地利用を含む系列とは定義をそろえます。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5"]],
[["SOC.18","日本 合計特殊出生率（年次）","厚生労働省は出生等の届出を基に人口動態統計を毎年公表します。合計特殊出生率は少子化の状況を把握し、子育て支援や将来の教育・保育施設需要を検討する材料になります。","厚生労働省・人口動態統計年報","https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/suii05/index.html","https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=JP"],["SOC.17","日本 65歳以上人口割合（年次）","総務省は国勢調査を基準に人口推計を公表します。65歳以上人口の割合は高齢化の状況を示し、医療・介護・バリアフリー等の地域サービス需要を考える参考になります。","総務省統計局・国勢調査と人口推計","https://www.stat.go.jp/data/guide/1.html","https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS?locations=JP"],["LAB.01","日本 労働力率（15歳以上・ILO推計）（年次）","総務省の労働力調査は毎月実施され、雇用政策や景気分析に用いられます。NEXUSのILO推計年次労働力率は国際比較用の別系列で、就業と求職の参加状況を比較できます。","総務省統計局・労働力調査","https://www.stat.go.jp/data/roudou/kantan/gaiyo.html","https://data.worldbank.org/indicator/SL.TLF.CACT.ZS"],["EDU.06","日本 初等教育教員1人当たり児童数（年次）","文部科学省の学校基本調査は学校や児童・教員の実態を把握する資料です。児童数と教員数の比は教育資源の配置を考える指標の一つで、実際の学級規模と同じではありません。","文部科学省・学校基本調査","https://www.mext.go.jp/b_menu/toukei/chousa01/kihon/kekka/1268046.htm","https://data.worldbank.org/indicator/SE.PRM.ENRL.TC.ZS"],["SOC.23","日本 人口千人当たり医師数（年次）","国連SDG3は健康と福祉の確保を目指します。人口千人当たり医師数は医療人材の供給水準を比較する材料です。地域医療計画では全国平均だけでなく地域偏在や診療科も確認します。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SH.MED.PHYS.ZS"],["SOC.24","日本 人口千人当たり病床数（年次）","人口当たり病床数は医療提供能力の国際比較に使える資料です。災害や感染症への備えを検討するには、病床の種類、稼働率、人員配置まで調べる必要があります。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/SH.MED.BEDS.ZS"],["SOC.37","日本 麻疹予防接種率（12～23か月児）（年次）","麻疹予防接種率は感染症を防ぐための集団の接種状況を比較する資料です。接種率の地域差を把握することは、接種機会の確保を考える手がかりになります。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SH.IMM.MEAS"],["LAB.04","日本 若年失業率（15～24歳・ILO推計）（年次）","若年失業率は若い労働力人口のうち職を探している人の状況を捉えます。職業訓練や雇用支援を考える資料で、就学中の全若者を分母とする指標ではありません。","総務省統計局・労働力調査","https://www.stat.go.jp/data/roudou/kantan/gaiyo.html","https://data.worldbank.org/indicator/SL.UEM.1524.ZS"],["EDU.03","日本 高等教育総就学率（年次）","高等教育総就学率は大学などへの参加規模を比較する材料です。技術者の育成を考える際は専攻別人数や修了率も必要で、総就学率は100%を超える場合があります。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SE.TER.ENRR"],["SOC.31","日本 老年従属人口指数（15～64歳人口比）（年次）","老年従属人口指数は15〜64歳人口に対する高齢人口の比です。医療・介護・公共交通などの将来需要を考える際の人口構造の指標で、実際の就業者比ではありません。","総務省統計局・人口統計","https://www.stat.go.jp/data/guide/1.html","https://data.worldbank.org/indicator/SP.POP.DPND.OL"]],
[["SCI.01","日本 人口百万人当たり研究者数（R&D）（年次）","総務省の科学技術研究調査は毎年の研究者・研究費等を把握し、科学技術振興の基礎資料を提供します。人口当たり研究者数は研究人材の厚みを国際比較する参考となります。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/SP.POP.SCIE.RD.P6"],["SCI.03","日本 居住者特許出願件数（年次）","世界銀行WDIは居住者の特許出願件数を年次系列で提供します。研究成果の権利化の動きを比較する材料ですが、出願件数だけで技術の質や事業化の成功を評価することはできません。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.PAT.RESD"],["SCI.07","日本 科学技術雑誌論文数（年次）","科学技術雑誌論文数の年次系列は研究成果の公表規模を比較する材料です。研究機関の活動を評価する場合は分野差、共著、引用、社会実装なども確認します。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.JRN.ARTC.SC"],["ICT.01","日本 人口百人当たり携帯電話契約数（年次）","国連SDG9は強靱なインフラと技術革新の推進を目指します。携帯電話契約数の人口比は通信サービス普及を比較する材料です。複数回線を持つ人がいるため利用者率とは異なります。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/IT.CEL.SETS.P2"],["ICT.03","日本 人口百人当たり固定ブロードバンド契約数（年次）","固定ブロードバンド契約数の人口比は通信基盤の普及を比較する材料です。教育や行政サービスのデジタル化を検討する際、契約数に加え速度・料金・利用可能地域も重要です。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/IT.NET.BBND.P2"],["SCI.02","日本 人口百万人当たり研究開発技術者数（年次）","研究開発技術者は実験、測定、装置運用などを支える人材です。人口当たり人数を比較すると研究設備を動かす技術基盤を考えられ、研究者数と区別する意義が見えてきます。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/SP.POP.TECH.RD.P6"],["SCI.04","日本 非居住者特許出願件数（年次）","非居住者特許出願件数は海外から国内市場への権利取得活動を比較する資料です。技術競争や市場参入を調べる際、出願件数と登録・実用化は区別します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.PAT.NRES"],["SCI.05","日本 居住者意匠出願意匠数（年次）","意匠出願数は製品の外観デザインを権利化する活動の規模を考える材料です。工業製品の競争力を調べる際、機能に関する特許とは別の側面を把握できます。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.IDS.RSCT"],["ICT.04","日本 人口百万人当たり安全なインターネットサーバー数（年次）","安全なインターネットサーバー数は暗号化通信の基盤を比較する指標です。行政サービスのオンライン化を考える際、数が多いだけでセキュリティ全体が安全とは言えません。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IT.NET.SECR.P6"],["SCI.06","日本 非居住者意匠出願意匠数（年次）","非居住者の意匠出願は海外企業によるデザイン保護の活動を比較する材料です。国際展開の状況を考える際は出願制度や複数意匠の数え方も確認します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.IDS.NRCT"]],
[["SW.12","Kp指数","NOAAはKp指数を磁気嵐のG尺度に対応させて警戒情報を提供します。オーロラの観測条件のほか、電力系統や衛星への影響を考える参考になります。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/planetary-k-index"],["SW.15","磁気嵐G等級","NOAAのG尺度は地磁気嵐の強さと想定されるシステム影響を伝えます。電力系統の電圧制御や衛星測位の障害を警戒する際の情報で、個別設備の障害を断定するものではありません。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/planetary-k-index"],["SW.16","放射線嵐S等級","NOAAのS尺度は太陽放射線嵐を伝えます。衛星の電子機器や高緯度の航空運航への影響を検討する材料で、オーロラの発生判定そのものではありません。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.17","電波障害R等級","NOAAのR尺度はフレアに伴う短波通信障害の可能性を伝えます。航空・海上通信の運用者が代替通信を検討する際に役立つ情報です。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.10","磁場Bz","太陽風の南北磁場成分Bzは地球磁場との相互作用を考える材料です。速度などと組み合わせて磁気嵐やオーロラの可能性を検討し、Bz単独で観測可否は決めません。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.07","太陽風密度","太陽風の粒子密度が変化すると地球磁気圏に加わる圧力も変わります。速度や磁場と併せて追うと、宇宙から届くプラズマが地球環境に作用する仕組みを考えられます。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.09","惑星間磁場強度","惑星間磁場の強さは地球磁気圏への作用を考える入力の一つです。磁場の南北成分や太陽風と組み合わせ、オーロラや磁気嵐の可能性を分析します。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.11","太陽風動圧","太陽風動圧の増大は地球磁気圏の昼側を圧縮する要因です。衛星の軌道環境を考える際に役立ち、速度・密度と対応づけて変化を追えます。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.14","Dst指数","Dst指数は地磁気の変動から磁気嵐の状況を評価する指標です。Kpと比較すると異なる視点で宇宙天気を捉えられ、オーロラ観測可能性の判断にも関連します。","指標台帳・原典候補","https://wdc.kugi.kyoto-u.ac.jp/dstae/index-j.html","https://wdc.kugi.kyoto-u.ac.jp/dstae/index-j.html"],["SW.32","南向き磁場Bz 早朝時間割合","南向きBzの時間割合は地球磁場と太陽風磁場の結合が起こりやすい条件が続いた時間を考えるNEXUSの集計です。公式の警報尺度ではなく、速度等と併用します。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"]],
[["AST.02","日の入り時刻","国立天文台では地点・日付別の日の入り時刻を算出できます。屋外天文観測や照明運用の時刻を検討する際、日没だけでなく薄明も考慮します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.04","太陽南中高度","国立天文台の暦計算は太陽高度の計算にも対応します。太陽南中高度は建物の日影や日射の季節変化を理解する材料で、実際の設計では地形と障害物も評価します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.05","日の出方位","国立天文台の暦計算で日の出方位を調べられます。日出の観測場所や建物の開口部の向きを考える参考です。日食の可視範囲や食の時刻は専用の予報を確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.25","次の朔時刻","暦象年表では朔弦望が公表されます。新月に当たる朔は日食が起こるための条件の一つですが、月の軌道の傾きがあるため毎回日食になるわけではありません。観測には日食専用予報を使います。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.26","次の望時刻","国立天文台は望、つまり満月の時刻も暦資料として公表しています。満月は月食観測や月明かりを考慮した星空観測の計画に役立ちます。日食の発生日とは区別します。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.24","地球太陽距離","地球と太陽の距離は一年の間に変化します。宇宙機の熱設計や日射条件を考える際、距離による太陽放射の変化を理解する材料になります。日食の直接的な発生指標ではありません。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["SOL.01","直達法線日射 日積算","直達法線日射は太陽光を正面から受ける面への直達成分です。集光型太陽熱発電の評価に関係し、雲やエーロゾルの影響を考える材料になります。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["SOL.03","大気上端水平面日射 日積算","大気上端の日射は大気による減衰前の太陽エネルギーの基準です。地表日射と比べると雲や大気の影響を考えられますが、日食予報を示す値ではありません。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["SOL.04","散乱日射割合","散乱日射の割合が大きいと直射が弱くても空全体から光が届きます。建物の昼光利用や太陽光発電の設計では直達成分と散乱成分を分けて考えます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["SW.33","黒点総面積","太陽黒点の総面積を追うと、太陽表面の活動領域の広がりを比較できます。太陽観測と宇宙天気を結びつける資料ですが、日食の観察時刻は別に計算します。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-and-geophysical-activity-summary"]],
[["AST.13","天文薄明開始","天文薄明の境界は太陽中心の伏角18度です。国立天文台の計算を用いて流星や暗い天体を撮影する時間帯を計画する際、夜明け前に空が明るくなる目安を確認できます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.14","天文薄明終了","夕方の天文薄明終了は暗い星を観測する時間帯の目安です。流星観測の開始時刻を決める際、月明かりや雲量、光害も併せて確認します。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.16","月照明率","国立天文台の暦計算は月の位相に関する情報を提供します。月の照明割合は夜空の明るさを考える材料で、暗い流星を観測する日を選ぶ際に月の高度も確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.17","月の出時刻","国立天文台の月の出時刻の計算は、夜間の観測計画に利用できます。流星観測では月が昇る前の暗い時間帯を選ぶなど、月明かりの影響を抑える参考になります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.30","流星群活動予定","天文観測の計画では暦情報と流星群の活動予想を照合します。流星群の極大予想は観測時間を選ぶ材料ですが、実際の流星数は空の状態や放射点高度で変わります。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://www.nao.ac.jp/astro/basic/major-meteor-shower.html"],["AST.12","航海薄明終了","航海薄明終了後は太陽が地平線下12度より深くなります。星空撮影を計画するとき、さらに暗い天文薄明終了と月の位置を確認すると観測条件を整理できます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.21","月出方位","月出方位は観測場所から月が昇る方向を見積もる値です。流星撮影では月明かりの入る方向を避けた構図を検討できます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.22","月入方位","月入方位を調べると月が沈む方向を予想できます。山や建物の遮蔽を考慮した星空撮影の準備に応用でき、現地の地形は別に確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["WX.29","全雲量","全雲量の予測は観測地の空の覆われ方を見積もる参考です。流星群の観測候補地を絞るとき、雲の高さや時間変化も合わせて見ると役立ちます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.60","全雲量10%以下の時刻数","全雲量10%以下の時刻数は晴れ間がどれだけ長く続くかを比較する独自集計です。天体撮影地の候補比較には使えますが、実際の撮影には夜間の雲量を確認します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"]],
[["AST.29","惑星可視情報","国立天文台の暦計算では惑星の出入りや高度・方位を調べられます。観測機材の向きや夜間観測の予定を考えるための関連指標で、超新星の発生を示す指標ではありません。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://eco.mtk.nao.ac.jp/koyomi/"],["AST.18","月の入り時刻","月の入り時刻は月明かりを避けたい天体撮影の計画に役立ちます。国立天文台の地点別計算を使い、暗い時間帯を選ぶ参考にできます。超新星の検出そのものとは別です。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.19","月南中時刻","月の南中時刻は月が南中する時間帯を把握する情報です。天体撮影では観測対象と月の位置関係を考え、背景光の影響を減らす計画に活用できます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.20","月南中高度","月の南中高度を調べると月が夜空のどの高さに達するかを知る参考になります。暗い天体の観測計画では月の位相・方位も確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.23","地球月距離","暦象年表には太陽・月・惑星の位置などの情報があります。地球と月の距離は月の見かけの大きさを評価する関連指標で、望遠鏡観測の計画に活用できます。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["WX.30","低層雲量","低層雲は地上からの天体観測を遮ることがあります。観測所の標高と低層雲の予測を重ねると観測条件を考えられますが、雲頂高度も必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.31","中層雲量","中層雲の分布は天体望遠鏡の観測計画に関わります。晴れ間を選ぶための気象データで、超新星を検出するデータ自体ではありません。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.32","上層雲量","薄い上層雲は肉眼で星が見えても測光精度を下げる場合があります。上層雲量は天体の明るさを精密に比較する観測の準備に役立ちます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.08","相対湿度","天体望遠鏡では湿度の上昇に伴う光学面の結露が問題になります。現地湿度と機材表面温度、露点を監視することで、観測継続の条件を考えられます。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"],["WX.61","弱風時刻数（0.5m/s未満）","弱風時刻数は穏やかな地上条件の持続を捉える独自指標です。望遠鏡架台の風による振動を考える入口ですが、上空の気流による像の揺らぎとは別です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"]],
[["WAT.01","日本 基礎的飲料水サービス利用人口割合（年次）","国連SDG6は全ての人の安全な飲料水へのアクセスを目指します。基礎的飲料水サービス利用率は供給の普及を比較する材料で、安全に管理されたサービスの指標とは区別します。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.H2O.BASW.ZS"],["WAT.04","日本 安全に管理された衛生設備サービス利用人口割合（年次）","SDG6では衛生設備と排せつ物の安全な管理も重視します。安全に管理された衛生設備の利用率を比較することで、下水処理や衛生サービスの課題を検討できます。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.STA.SMSS.ZS"],["PWR.34","日本 再エネ発電電力量割合（水力を含む・全国）（年次）","第7次エネルギー基本計画では2040年度のエネルギー需給を展望しています。再エネ発電電力量割合は電源構成の変化を考える資料で、導入目標と実績の定義をそろえて比較します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/category/others/basic_plan/","https://data.worldbank.org/indicator/EG.ELC.RNEW.ZS"],["GHG.03","全球一酸化二窒素（N₂O） 月平均濃度","NOAA地球監視研究所は一酸化二窒素の全球濃度の推移を公開します。農業の窒素肥料利用などと温室効果ガス対策の関係を考える材料です。濃度と排出量を混同しません。","NOAA地球監視研究所・一酸化二窒素","https://gml.noaa.gov/ccgg/trends_n2o/","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["RES.10","日本 調整純貯蓄の対GNI比（粒子状物質被害含む）（年次）","世界銀行の調整純貯蓄は資源枯渇や環境損害などを考慮する経済指標です。GDP以外の尺度から将来世代に残す資産を検討する材料になります。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.ADJ.SVNG.GN.ZS"],["WAT.09","日本 淡水取水量当たり実質GDP（2015年米ドル）（年次）","淡水取水量当たりGDPは水を利用して生み出す経済活動を比較する資料です。SDG6の水利用効率を考える際には産業構成や価格基準の違いも重要です。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD"],["PWR.28","日本 送配電損失率（発電電力量比）（年次）","送配電損失率は発電した電力が需要家に届くまでの損失を考える資料です。送電電圧や設備の効率向上を理解する入口で、個別変圧器の効率とは区別します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS"],["GHG.06","全球メタン（CH₄） 年増加量","全球メタン年増加量は大気中メタン濃度の変化を追う指標です。廃棄物処理、農業、燃料供給の対策を考える背景資料で、個々の排出量を直接示しません。","指標台帳・原典候補","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["PWR.30","日本 一次エネルギー原単位（2021年PPP GDP）（年次）","一次エネルギー原単位は経済活動に対してどれだけエネルギーを使うかを比較する指標です。省エネの進展を考える際、産業構造や購買力平価の基準も確認します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/about/special/johoteikyo/energykihonkeikaku2025_02.html","https://data.worldbank.org/indicator/EG.EGY.PRIM.PP.KD"],["CLM.03","北大西洋振動 NAO 日指数","北大西洋振動指数は北大西洋周辺の大気循環を特徴づけます。地域別の気温や降水との関係を分析することで、遠隔地の気候のつながりを学べます。","指標台帳・原典候補","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_body.html","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_body.html"]]
]`);
  const factCount = appliedFacts[index].length;
  const selected = {
    theme: index,
    fact: 2 + Math.min(factCount - 1, Math.floor(random() * factCount)),
    time: Date.now(),
  };
  const probabilities = ['3%', '1.5%', '0.8%', '0.5%', '0.2%'];
  const storageKey = 'nexus.startup.gallery.v1';
  const validTheme = (value) => Number.isInteger(value) && value >= 0 && value < rows.length;
  const validEntry = (entry) =>
    entry &&
    validTheme(entry.theme) &&
    Number.isInteger(entry.fact) &&
    entry.fact >= 0 &&
    entry.fact < 2 + appliedFacts[entry.theme].length &&
    Number.isFinite(entry.time) &&
    entry.time >= 0 &&
    entry.time <= 8640000000000000;
  let history = [];
  let discovered = [];
  try {
    const previous = JSON.parse(doc.defaultView.localStorage.getItem(storageKey) || '{}');
    if (Array.isArray(previous.history)) history = previous.history.filter(validEntry).slice(0, 30);
    if (Array.isArray(previous.discovered))
      discovered = [...new Set(previous.discovered.filter(validTheme))];
  } catch (_) {
    // The gallery remains usable when local storage is unavailable.
  }
  history = [selected, ...history].slice(0, 30);
  discovered = [...new Set([...discovered, ...history.map((entry) => entry.theme)])];
  let persistent = true;
  try {
    doc.defaultView.localStorage.setItem(storageKey, JSON.stringify({ history, discovered }));
  } catch (_) {
    persistent = false;
  }
  const style = doc.createElement('style');
  style.textContent = `
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art{--nx-gold:#f1d69c;position:relative;box-sizing:border-box;width:min(100%,340px);margin:0 auto 15px;padding:10px 12px 13px;border-radius:15px;background:radial-gradient(ellipse at 50% 42%,#24414e,#11232e 68%,#0c1a24);color:var(--nx-color);overflow:hidden;box-shadow:0 5px 20px #0c1a2420;font-family:system-ui,sans-serif;text-align:center}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art svg{display:block;width:100%;height:auto;max-height:165px;overflow:hidden}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-top{font-size:10px;letter-spacing:.11em;display:flex;justify-content:space-between;gap:5px;color:#c3d6dc}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-title{font-size:15px;font-weight:650;color:#eef5f5}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-en{font-size:10px;letter-spacing:.1em;color:#b1cbd2}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-note{font-size:10px;color:#b1cbd2;margin-top:4px}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-rare{color:var(--nx-gold);font-weight:700}
:is(#storageStartup,#nx-launch-gallery) .nx-turn{transform-origin:160px 86px;animation:nx-art-turn 13s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-turn-local{transform-origin:var(--nx-origin);animation:nx-art-turn 4s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-breathe{transform-origin:var(--nx-origin,160px 86px);animation:nx-art-breathe 3.6s ease-in-out infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-drift{animation:nx-art-drift 4s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-drift-small{animation:nx-art-small 6s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-fall{animation:nx-art-fall 1.5s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-flow{animation:nx-art-flow 3s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-sway{transform-origin:var(--nx-origin,160px 86px);animation:nx-art-sway 4s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-meteor{animation:nx-art-meteor 2.8s ease-in-out infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact{font-size:12px;line-height:1.65;margin:8px 0 0;color:#e2eeed;overflow-wrap:anywhere}
#nx-launch-gallery-button{white-space:nowrap;flex:none}
#nx-launch-gallery{box-sizing:border-box;width:min(540px,calc(100% - 24px));max-height:calc(100% - 24px);padding:16px;border:1px solid #60747d;border-radius:14px;background:#152831;color:#e8f1f3;overflow:auto;overscroll-behavior:contain;color-scheme:dark;z-index:2147483646;text-align:left}
#nx-launch-gallery::backdrop{background:#07121ac0}
#nx-launch-gallery .nx-gallery-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}
#nx-launch-gallery h2{font-size:17px;margin:0}
#nx-launch-gallery h3{font-size:14px;margin:16px 0 8px}
#nx-launch-gallery .nx-gallery-description{font-size:12px;line-height:1.6;color:#c3d6dc;overflow-wrap:anywhere}
#nx-launch-gallery button{border:1px solid #59747c;border-radius:7px;padding:7px 9px;background:#253e48;color:#e8f1f3;white-space:normal;overflow-wrap:anywhere;font-size:12px}
#nx-launch-gallery button:disabled{opacity:.5}
#nx-launch-gallery .nx-gallery-collection{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:5px}
#nx-launch-gallery .nx-gallery-history{display:grid;gap:5px}
#nx-launch-gallery .nx-gallery-history button{text-align:left}
#nx-launch-gallery .nx-gallery-actions{display:flex;justify-content:center}
@keyframes nx-art-turn{to{transform:rotate(360deg)}}
@keyframes nx-art-breathe{0%,100%{opacity:.65;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}
@keyframes nx-art-drift{from{transform:translateX(-9px)}to{transform:translateX(9px)}}
@keyframes nx-art-small{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes nx-art-fall{from{transform:translateY(-7px);opacity:.85}to{transform:translateY(12px);opacity:.3}}
@keyframes nx-art-flow{to{stroke-dashoffset:-48}}
@keyframes nx-art-sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes nx-art-meteor{0%,100%{transform:translate(12px,-12px);opacity:.15}45%{opacity:1}85%{transform:translate(-15px,15px);opacity:.1}}
@media(prefers-reduced-motion:reduce){:is(#storageStartup,#nx-launch-gallery) .nx-launch-art *{animation:none!important}}
@media(max-height:480px){#nx-launch-gallery .nx-launch-art svg{max-height:92px}#nx-launch-gallery .nx-launch-art{margin-bottom:6px;padding:5px 10px}}
#storageStartup .nx-launch-art{width:100%;max-width:none;flex:0 0 auto;margin:0 auto clamp(10px,2vh,24px);padding:clamp(10px,2.5vmin,30px) 0;border-radius:0;background:none;box-shadow:none;overflow:visible}
#storageStartup .nx-launch-art .nx-art-top{font-size:clamp(12px,2vmin,20px);letter-spacing:.14em;width:100%;box-sizing:border-box;text-align:left}
#storageStartup .nx-launch-art svg{width:100%;height:clamp(150px,44vh,680px);height:clamp(150px,44dvh,680px);max-height:none;margin:0 auto}
#storageStartup .nx-launch-art .nx-art-title{font-size:clamp(20px,4vmin,40px);line-height:1.25;overflow-wrap:anywhere;color:#fff}
#storageStartup .nx-launch-art .nx-art-en{font-size:clamp(11px,1.8vmin,18px);margin:5px 0 0;letter-spacing:.13em}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-fact{box-sizing:border-box;border:1px solid #8ccebd70;border-radius:12px;background:#0b252c9c;text-align:left;color:#fff;padding:12px;line-height:1.6}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-fact-label{display:block;color:#c5f4de;font-size:.85em;font-weight:700;letter-spacing:.12em;margin-bottom:5px}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-metric{display:block;font-weight:700;margin-bottom:6px;color:#fff}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-source,:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-status{display:block;margin-top:7px;font-size:clamp(10px,1.5vmin,13px);color:#bed8d9;overflow-wrap:anywhere}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-source a{color:#a2eadb;text-decoration:underline}
#storageStartup .nx-launch-art .nx-art-fact{width:min(100%,1000px);margin:clamp(10px,2vh,22px) auto 0;font-size:clamp(16px,2.6vmin,24px);padding:clamp(12px,2.5vmin,24px)}
#storageStartup .nx-launch-art .nx-art-note{font-size:clamp(10px,1.5vmin,14px);margin-top:8px}
@media(max-width:600px){#storageStartup .nx-launch-art svg{height:auto;max-height:42dvh}#storageStartup .nx-launch-art .nx-art-top{letter-spacing:.05em}#storageStartup .nx-launch-art .nx-art-fact{font-size:16px}}
@media(max-height:650px) and (min-width:601px){#storageStartup .nx-launch-art{padding:5px 0;margin-bottom:8px}#storageStartup .nx-launch-art svg{height:30vh;height:30dvh;max-height:none}#storageStartup .nx-launch-art .nx-art-fact{margin-top:8px;padding:8px 12px;font-size:16px}#storageStartup .nx-launch-art .nx-art-title{font-size:22px}}
@media(max-height:430px){#storageStartup .nx-launch-art svg{height:110px;max-height:110px}#storageStartup .nx-launch-art .nx-art-title{font-size:18px}#storageStartup .nx-launch-art .nx-art-fact{font-size:14px;padding:8px}}
`;
  function makeArt(entry) {
    const index = entry.theme;
    const [codes, title, english, color, draw] = rows[index];
    const isRare = index >= 15;
    const note = entry.fact >= 2 ? appliedFacts[index][entry.fact - 2] : null;
    const escape = (value) =>
      String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
    const factMarkup = note
      ? `<span class="nx-art-fact-metric">現行関連指標：${escape(note[0])} ${escape(note[1])}</span><span>${escape(note[2])}</span><span class="nx-art-fact-source">参考：<a href="${escape(note[4])}" target="_blank" rel="noopener noreferrer">${escape(note[3])}</a> ／ <a href="${escape(note[5])}" target="_blank" rel="noopener noreferrer">台帳の取得元候補</a></span><span class="nx-art-fact-status">現行台帳の取得対応指標（本番取得・保存の確認とは別）</span>`
      : `<span class="nx-art-fact-status">旧履歴の豆知識</span>${escape(facts[index][entry.fact])}`;
    const art = doc.createElement('div');
    art.className = 'nx-launch-art';
    art.dataset.theme = String(index + 1);
    art.dataset.categories = codes;
    art.style.setProperty('--nx-color', '#' + color);
    art.innerHTML = `<div class="nx-art-top"><span>NEXUS / OBSERVATORY</span><span class="${isRare ? 'nx-rare' : ''}">${isRare ? 'SPECIAL ' + probabilities[index - 15] : String(index + 1).padStart(2, '0') + ' / 15'}</span></div><svg viewBox="0 0 320 172" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">${seq(8, (i) => line(20 + i * 40, 10, 20 + i * 40, 162, 'opacity=".07"'))}${seq(4, (i) => line(12, 25 + i * 40, 308, 25 + i * 40, 'opacity=".07"'))}${draw()}</svg><div class="nx-art-title">${title}</div><div class="nx-art-en" lang="en">${english}</div><div class="nx-art-fact"><span class="nx-art-fact-label">SCIENCE NOTE / 科学の豆知識</span>${factMarkup}</div><div class="nx-art-note">科学観測のイメージ演出・実測値ではありません</div>`;
    return art;
  }

  doc.head.appendChild(style);
  if (!host.hidden) {
    const art = makeArt(selected);
    const visual = doc.createElement('div');
    const note = doc.createElement('div');
    visual.className = 'nx-startup-visual';
    note.className = 'nx-startup-note';
    for (const child of Array.from(art.children)) {
      const group =
        child.classList.contains('nx-art-fact') || child.classList.contains('nx-art-note')
          ? note
          : visual;
      group.appendChild(child);
    }
    art.appendChild(visual);
    art.appendChild(note);
    target.insertBefore(art, target.firstChild);
  }

  function installGallery() {
    const controls = doc.querySelector('.nexus-command-controls');
    if (!controls || doc.getElementById('nx-launch-gallery-button')) return;
    const button = doc.createElement('button');
    button.id = 'nx-launch-gallery-button';
    button.type = 'button';
    button.className = 'small nx-gallery-button';
    button.textContent = '◇ 起動演出';
    button.title = '直前の起動演出・科学の豆知識・発見履歴';
    button.setAttribute('aria-haspopup', 'dialog');
    controls.appendChild(button);

    let dialog;
    let panel;
    let detail;
    let historyList;
    let collection;
    function showEntry(entry) {
      panel.replaceChildren(makeArt(entry));
      detail.textContent = new Date(entry.time).toLocaleString('ja-JP') + ' に抽選';
    }
    function buildGallery() {
      dialog = doc.createElement('dialog');
      dialog.id = 'nx-launch-gallery';
      dialog.setAttribute('aria-labelledby', 'nx-gallery-title');
      dialog.innerHTML =
        '<div class="nx-gallery-heading"><h2 id="nx-gallery-title">起動演出ライブラリ</h2><button type="button" data-close>閉じる</button></div><p class="nx-gallery-description">起動時に選ばれた演出を何度でも再生できます。再生しても発見数は増えません。</p><div data-panel></div><p data-detail class="nx-gallery-description"></p><div class="nx-gallery-actions"><button type="button" data-latest>直前の演出を再生</button></div><h3 data-count></h3><div data-collection class="nx-gallery-collection"></div><h3>直近30回の抽選履歴</h3><div data-history class="nx-gallery-history"></div><p data-storage class="nx-gallery-description"></p>';
      doc.body.appendChild(dialog);
      panel = dialog.querySelector('[data-panel]');
      detail = dialog.querySelector('[data-detail]');
      historyList = dialog.querySelector('[data-history]');
      collection = dialog.querySelector('[data-collection]');
      dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
      dialog.querySelector('[data-latest]').addEventListener('click', () => showEntry(selected));
      dialog.addEventListener('close', () => {
        panel.replaceChildren();
        button.focus();
      });
      dialog.querySelector('[data-count]').textContent =
        '発見コレクション ' + discovered.length + ' / ' + rows.length;
      dialog.querySelector('[data-storage]').textContent = persistent
        ? '履歴はこのブラウザ内に保存されます。端末間同期は行いません。'
        : '端末保存が利用できないため、この画面を閉じると履歴を失う場合があります。';
      rows.forEach((row, theme) => {
        const item = doc.createElement('button');
        item.type = 'button';
        const found = discovered.includes(theme);
        item.disabled = !found;
        item.textContent = found ? row[1] : '未発見 ' + String(theme + 1).padStart(2, '0');
        if (found)
          item.addEventListener('click', () => {
            const entry = history.find((value) => value.theme === theme);
            if (entry) showEntry(entry);
            else {
              panel.replaceChildren(makeArt({ theme, fact: 2 }));
              detail.textContent = '発見済み・日時は履歴範囲外';
            }
          });
        collection.appendChild(item);
      });
      history.forEach((entry) => {
        const item = doc.createElement('button');
        item.type = 'button';
        item.textContent =
          new Date(entry.time).toLocaleString('ja-JP') + '　' + rows[entry.theme][1];
        item.addEventListener('click', () => showEntry(entry));
        historyList.appendChild(item);
      });
    }
    button.addEventListener('click', () => {
      if (!dialog) buildGallery();
      showEntry(selected);
      if (!dialog.open) dialog.showModal();
    });
  }
  if (doc.readyState === 'loading')
    doc.addEventListener('DOMContentLoaded', installGallery, { once: true });
  else installGallery();
})(document);
