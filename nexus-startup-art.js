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
  // New launches draw from 100 contemporary applied notes, five per theme.
  const appliedFacts = JSON.parse(`[
[["WX.01","最高気温","気象庁の地上観測では日最高気温を集計します。平年との比較は猛暑や冷夏の評価に役立ち、学校の屋外活動や施設の冷房計画にも応用できます。熱中症の判断には暑さ指数も必要です。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.19","降水量","気象庁が集計する降水量は、多雨・少雨の評価に使われます。自治体では雨水排水設備の運用や水資源管理を検討する際、河川水位などと組み合わせると役立ちます。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.20","最大1時間降水量","気象庁は日最大1時間降水量を短時間の強雨を捉える防災指標として提供します。道路冠水や排水ポンプ運転の検討では総雨量とともに雨の集中度を確認します。","気象庁・気象データの解説","https://www.data.jma.go.jp/stats/data/mdrr/faq/index_k.html","https://open-meteo.com/en/docs"],["WX.17","最大瞬間風速","気象庁の地上気象観測の風データは強風状況の把握に使えます。最大瞬間風速を確認することで、工事現場の仮設物やクレーン作業の安全管理に活用できます。作業中止基準は別途確認します。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.24","日照時間","気象庁は日照時間を気候評価の資料として集計しています。農業の生育評価や建物の日照環境を検討する手がかりになり、日射量と併用すると太陽エネルギーの条件も分析できます。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"]],
[["UP.02","850hPa気温","気象庁は毎日9時・21時にラジオゾンデ観測を行い、数値予報に利用します。850hPaの気温は下層への寒気の流入や降雪の可能性を検討する材料の一つです。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.04","500hPa気温","気象庁の上空観測は天気予報を支えます。500hPa気温と地上付近の暖湿な空気を比較すると、大気の不安定さを評価し、雷雨の予測を考える手がかりになります。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.08","850hPa湿度","毎日2回のラジオゾンデ観測で湿度も測定します。850hPaの湿度と風を組み合わせれば、水蒸気の流入や前線付近の降水発生の条件を調べられます。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.19","300hPa風速","気象庁の高層風観測は航空機の運航管理にも使われます。300hPa付近の強風分布はジェット気流を捉える材料で、飛行経路や燃料消費を検討する上で重要です。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["CLM.01","北極振動 AO 日指数","NOAA気候予測センターは日別の北極振動指数と予測を公表しています。極域と中緯度の大気循環を把握し、寒気の南下を考える材料にできますが、日本の気温を指数だけで決定できません。","NOAA気候予測センター・北極振動","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao.shtml","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao_body.html"]],
[["AST.01","日の出時刻","国立天文台の暦計算室では地点・日付別の日の出時刻を算出できます。屋外作業開始や照明の点灯消灯時刻を計画する際の参考となります。実際の明るさは天候にも左右されます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.03","太陽南中時刻","国立天文台は太陽の南中時刻を計算できるサービスを提供しています。太陽高度の変化と合わせ、日影や太陽光パネルに影がかかる時間帯を検討する例があります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.09","市民薄明開始","市民薄明は太陽中心の伏角6度を境に定義されます。国立天文台の暦計算は屋外活動や照明計画の参考になります。照明の法定基準や実際の照度とは別の指標です。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.15","月齢","国立天文台は月齢を日付ごとに計算します。天体写真の観測日を決める際、月明かりの影響を避ける候補日を選ぶのに役立ちます。月の出入りと合わせて判断します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.27","二十四節気","国立天文台が発行する暦象年表には二十四節気が掲載されます。季節行事の暦や農作業の時期を考える参考ですが、実際の播種時期は地温・天候などを確認して決めます。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"]],
[["SW.01","太陽黒点数","NOAA宇宙天気予報センターは黒点数を含む太陽活動の指標を継続公表します。黒点の変化は活動状況を把握する手がかりとなり、フレア等の監視計画に利用できます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"],["SW.02","F10.7太陽電波フラックス","NOAAの太陽電波フラックス資料は太陽活動の変化を追うためのデータです。高層大気の状態を評価するモデルの入力にも関連し、衛星運用の環境評価に役立ちます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"],["SW.04","最大フレア等級","NOAAは太陽フレアに伴う電波障害をR尺度で通知します。フレア等級の監視は、航空・船舶などで用いる短波通信の障害リスクを調べる材料です。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/products/goes-x-ray-flux"],["SW.06","太陽風速度","NOAAは地球上流の太陽風データなどを公開しています。速度と磁場の向き等を組み合わせて地磁気擾乱の可能性を判断し、衛星・電力分野への警戒につなげます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.20","電離圏TEC","電離圏の電子量TECは衛星測位信号の遅延に関係します。宇宙天気による測位精度の悪化を調べる際に有用です。NEXUSのTECは同化解析系列で、現地の直接実測とは区別します。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/glotec"]],
[["AIR.01","PM2.5","環境省のPM2.5環境基準は年平均15μg/m³以下かつ日平均35μg/m³以下です。自治体の常時監視は汚染状況を把握し、住民への情報提供に活用されます。モデル値を測定局の基準適合判定に代用しません。","環境省・PM2.5情報","https://www.env.go.jp/air/osen/pm/info.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.04","NO₂","大気汚染の常時監視では窒素酸化物などの濃度を把握します。NO₂の変動を交通量や気象条件と比較することで、道路沿道の汚染対策を検討する材料になります。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.07","SO₂","自治体が行う大気常時監視の目的には、環境基準に照らした評価があります。SO₂は燃焼排出等の影響を調べる項目で、設備や燃料の対策効果を評価する例があります。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.09","O₃","オゾン濃度は光化学反応の進行を考える材料です。日射・気温・風と比較して高濃度になりやすい条件を調べられます。日本の光化学オキシダントの基準とO₃単独のモデル値は区別します。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["GHG.01","全球二酸化炭素（CO₂） 月平均濃度","NOAA地球監視研究所は全球の月平均CO₂濃度を公開します。排出削減策と大気中濃度の推移を考える基礎になりますが、濃度は排出量そのものではなく、吸収源などにも影響されます。","NOAA地球監視研究所・全球CO₂","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"]],
[["SEA.08","実測潮位（時別）","気象庁は潮位を観測し、基準面からの海面高さを公開します。高潮時の浸水リスクや港湾利用の検討では、推算潮位と実測潮位を基準面をそろえて比較します。","気象庁・潮汐と海面水位","https://www.data.jma.go.jp/kaiyou/db/tide/knowledge/tide/yougo.html","https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"],["SEA.09","潮位偏差","推算潮位との差である潮位偏差は、気象などによる海面の変動を調べる手がかりです。高潮対策では台風や低気圧時の偏差と標高基準の潮位を確認します。","気象庁・潮汐と海面水位","https://www.data.jma.go.jp/kaiyou/db/tide/knowledge/tide/yougo.html","https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"],["SEA.10","有義波高","気象庁は波浪観測情報を1時間ごとに更新しています。有義波高は海上作業や船舶運航の安全性を考える材料で、周期・波向・予報も併せて利用します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.13","うねり波高","遠くの低気圧などで発生したうねりは、現地の風が弱くても到達します。気象庁の波浪情報を海岸工事・船舶の運航可否の検討に用いる際は、風浪だけでなくうねりを確認します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.32","Niño 3 海面水温 月平年差","気象庁は毎月10日頃、エルニーニョ監視速報を公表しています。NINO.3海域の海面水温偏差を監視して季節的な天候の見通しを考えます。日本の天候は他の要因にも左右されます。","気象庁・エルニーニョ監視","https://www.data.jma.go.jp/cpd/elnino/","https://www.cpc.ncep.noaa.gov/data/indices/index.shtml"]],
[["RIV.01","淀川水位（枚方）","国土交通省の川の防災情報では河川水位などを公表します。枚方の淀川水位は流域の洪水状況を知る材料で、自治体の避難情報や水防活動は指定水位・予測等も踏まえて判断します。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"],["RIV.03","淀川流量（高浜）","河川の流量は水資源管理と洪水分析の基本資料です。淀川の高浜流量を降水量・ダム放流と比較すれば、下流の取水や洪水時の流況を検討する手がかりになります。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"],["RIV.10","日吉ダム放流量","国土交通省の川の防災情報ではダム放流も確認できます。日吉ダムの放流量は下流の水位変化を考える材料です。ダム操作は規則・流入予測・貯水状況に基づいて行われます。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.12","桂川濁度（渡月橋）","国土交通省は一級河川の水質状況を調査・公表しています。桂川の濁度は土砂や浮遊物の影響を把握する手がかりで、浄水場では原水水質に応じた処理条件の検討に役立ちます。","国土交通省・河川水質の現況","https://www.mlit.go.jp/river/toukei_chousa/kankyo/kankyou/suisitu/index.html","https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"],["WAT.02","日本 安全に管理された飲料水サービス利用人口割合（年次）","国連SDG6は2030年までの安全で手頃な飲料水への普遍的アクセスを目指します。世界銀行の年次系列で安全に管理された飲料水の利用率を比較し、水供給の課題を把握できます。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.H2O.SMDW.ZS"]],
[["EQ.03","国内有感地震数","気象庁は地域の地震活動を月ごとに取りまとめます。有感地震数は活動状況を知る手がかりですが、件数の増加だけで大地震の時期を予知することはできません。","気象庁・地震の活動状況","https://www.data.jma.go.jp/eqev/data/","https://xml.kishou.go.jp/xmlpull.html"],["EQ.07","国内最大震度","気象庁の地震情報では震度を発表します。最大震度は地震後の被害把握や設備点検の優先順位を考える材料です。マグニチュードとは異なり、地点の揺れの強さを表します。","気象庁・地震情報","https://www.jma.go.jp/jma/kishou/know/jishin/joho/seisinfo.html","https://xml.kishou.go.jp/xmlpull.html"],["EQ.10","長周期地震動最大階級","気象庁は高層建物の防災対応を支援するため長周期地震動階級を発表します。地震後の高層階の被害確認やエレベーター等の安全確認を検討する参考になります。","気象庁・地震津波防災","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/eew/data/ltpgm_explain/data/past/past_list.html"],["EQ.11","津波情報","気象庁の津波情報は沿岸地域の防災行動を支援します。到達予想や観測された津波の高さを公表し、自治体や住民の避難判断に活用されます。現地では公式の警報・避難指示を優先します。","気象庁・地震津波防災","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml"],["EQ.14","代表火山噴火警戒レベル","気象庁の火山情報に含まれる噴火警戒レベルは、対象火山ごとの警戒範囲や防災対応を伝える指標です。登山や火山周辺の施設管理では最新の規制と併せて確認します。","気象庁・知識解説","https://www.jma.go.jp/jma/menu/menuknowledge.html","https://www.data.jma.go.jp/vois/data/report/activity_info/506.html"]],
[["PWR.01","関西電力需要","関西電力送配電はエリア需要と電源別供給実績を公表しています。需要の時間変化は発電と消費のバランスを理解し、事業所のピーク電力対策を考える材料になります。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"],["PWR.07","予備率","関西電力送配電のでんき予報は電力需給の見通しを伝えます。予備率は供給余力を考える指標で、設備故障や需要増加に備える余裕の確保が重要です。","関西電力送配電・でんき予報","https://www.kansai-td.co.jp/denkiyoho/","https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"],["PWR.08","太陽光発電出力","関西エリアの太陽光発電出力は需給実績で確認できます。日中の変動を需要や蓄電池・揚水と比較し、再エネを活用しながら需給を調整する仕組みを理解できます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["SOL.02","南向き30°傾斜面日射 日積算","傾斜面日射のモデル値は太陽光パネルの設置条件を比較する際に使えます。南向き30度の推計日射を発電量試算に利用できますが、現地の影や汚れ、温度損失も考慮します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["WND.02","地上120m風速 日平均","高度別風速のモデル情報は風力発電の候補地を絞る際の参考です。120m風速を地表風速と区別し、実際の風車選定では現地観測・乱流・極端風などの評価も必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"]],
[["FIN.07","ドル円","日本銀行は毎営業日の取引終了後に外国為替市況を公表しています。ドル円の変化は海外から機器・燃料を調達する企業の円換算費用を見積もる際の材料になります。","日本銀行・外国為替市況","https://www.boj.or.jp/statistics/market/forex/fxdaily/","https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"],["FIN.28","日本 消費者物価上昇率（年次）","総務省統計局は店舗等の価格を毎月調べ、消費者物価指数を作成します。年次の物価上昇率は物価の推移を知る資料で、金融政策や年金等の見直しの背景を考えるのに役立ちます。","総務省統計局・小売物価統計調査","https://www.stat.go.jp/data/kouri/doukou/","https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG"],["FIN.27","日本 実質GDP成長率（年次）","世界銀行WDIの年次実質GDP成長率は国際的な経済成長の比較に用いる系列です。物価の変化を除いた生産活動の動きを把握し、投資や公共事業計画の経済前提を検討できます。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG"],["TRD.01","日本 商品輸出総額（年次）","財務省は日本の輸出入の貿易統計を公表しています。年次の商品輸出総額は海外需要への依存や輸出産業の動向を比較する材料です。世界銀行系列と国内原表の通貨・定義を区別します。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TX.VAL.MRCH.CD.WT"],["TRD.08","日本 商品輸入に占める燃料割合（年次）","財務省貿易統計は輸入品目の内訳も調べられます。燃料輸入の割合を比較することで、エネルギー価格や為替変動が輸入費用に与える影響を検討できます。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TM.VAL.FUEL.ZS.UN"]],
[["BIO.01","桜開花","気象庁は統一基準で桜の開花日を観測します。各地の開花時期を比較して季節進行や気候の違いを把握し、地域の行事・観光計画の参考にもできます。","気象庁・生物季節観測","https://www.data.jma.go.jp/sakura/data/index.html","https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html"],["AGR.04","日本 穀物単収（年次）","農林水産省の作況調査では作物の単位面積当たり収穫量も調べます。単収の比較は天候や栽培条件による生産性の変動を評価する材料で、農業施策の検討に役立ちます。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://data.worldbank.org/indicator/AG.YLD.CREL.KG?locations=JP"],["AGR.10","日本 穀物生産量（年次）","農林水産省は収穫期の作物統計を公表します。穀物生産量は国内供給能力を評価する材料です。世界銀行の年次系列は対象穀物の範囲を確認して国際比較に用います。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://data.worldbank.org/indicator/AG.PRD.CREL.MT"],["SOIL.05","土壌水分 0–1cm 日平均","土壌水分のモデル値は畑の乾燥状況を考える手がかりです。浅い層の水分を降水・蒸発散と併せて見れば、灌水の必要性の検討に役立ちます。実際の灌水は現地測定も行います。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["SOIL.12","土壌水分 0–27cm 層平均","作物の根が利用する水を考える際は地表だけでなく土壌層の水分も重要です。0〜27cm層平均モデル値は乾燥の進行を比較する参考で、土質や作物による差を考慮します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"]],
[["IND.01","日本 製造業付加価値の対GDP比（年次）","世界銀行WDIは製造業の付加価値がGDPに占める割合を年次で提供します。産業構造や製造業の経済的な重要性を比較し、産業振興策の論点を整理するのに使えます。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NV.IND.MANF.ZS"],["IND.08","日本 港湾コンテナ取扱量（年次）","国土交通省の港湾調査ではコンテナ個数などを集計します。港湾計画の将来貨物量推計や物流施策に用いられ、岸壁・ヤードなどの能力を考える基礎資料になります。","国土交通省・港湾調査","https://www.mlit.go.jp/k-toukei/kouwan.html","https://data.worldbank.org/indicator/IS.SHP.GOOD.TU"],["IND.10","日本 鉄道旅客輸送人キロ（年次）","国土交通省の鉄道輸送統計では旅客人キロを月ごとに公表します。輸送した人数だけでなく移動距離を含めた需要を分析し、交通網の整備や輸送力検討の参考にできます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.PASG.KM"],["URB.01","日本 陸地面積当たり人口密度（年次）","総務省の国勢調査は5年ごとに地域の人口を把握し、人口密度を調べられます。公共施設や交通・防災の需要を検討する資料です。NEXUSの世界銀行年次値は国勢調査そのものではありません。","総務省統計局・人口密度","https://www.stat.go.jp/library/faq/faq02/faq02a14.html","https://data.worldbank.org/indicator/EN.POP.DNST"],["URB.04","日本 標高5m未満の陸地面積割合（年次）","SDG11は都市の安全性と持続可能性の向上を目指します。標高5m未満の陸地割合は低地の分布を考える参考です。実際の高潮・洪水リスクには堤防や浸水想定、人口分布も必要です。","国連・2030年に向けた17のSDGs","https://sdgs.un.org/goals","https://data.worldbank.org/indicator/AG.LND.EL5M.ZS"]],
[["GLB.06","世界主要地点の日最高気温","世界主要地点の最高気温を同一モデル・時刻基準で比較すると、暑熱条件の地域差を検討できます。建築の冷房負荷の比較には日射・湿度等も必要で、モデル値と現地観測を区別します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/"],["GHG.02","全球メタン（CH₄） 月平均濃度","NOAA地球監視研究所は全球メタン濃度の推移を公開しています。農業、廃棄物、エネルギー分野の排出対策を考える背景資料です。濃度だけから個別の排出源は特定できません。","NOAA地球監視研究所・メタン","https://gml.noaa.gov/ccgg/trends_ch4/","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["ENV.01","日本 人口加重PM2.5年平均曝露濃度（年次）","国連SDG11の大気環境の指標には都市の微小粒子状物質の年平均濃度があります。人口加重PM2.5曝露濃度は人が受ける汚染の程度の比較に役立ち、測定局単独の値とは異なります。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3"],["RES.07","日本 天然資源枯渇費用の対GNI比（年次）","世界銀行の天然資源枯渇費用のGNI比は、資源の減少を経済評価に取り入れる年次指標です。所得の伸びだけでなく資源基盤を考慮し、持続可能な利用を検討する材料になります。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.ADJ.DRES.GN.ZS"],["ENV.03","日本 領海に占める海洋保護地域割合（年次）","SDG14は海洋資源の保全と持続可能な利用を目指します。海洋保護地域の割合は保全の面的な広がりを比較する材料ですが、保護の実効性や生態系の状態も別途評価します。","国連・2030年に向けた17のSDGs","https://sdgs.un.org/goals","https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS"]],
[["SOC.18","日本 合計特殊出生率（年次）","厚生労働省は出生等の届出を基に人口動態統計を毎年公表します。合計特殊出生率は少子化の状況を把握し、子育て支援や将来の教育・保育施設需要を検討する材料になります。","厚生労働省・人口動態統計年報","https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/suii05/index.html","https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=JP"],["SOC.17","日本 65歳以上人口割合（年次）","総務省は国勢調査を基準に人口推計を公表します。65歳以上人口の割合は高齢化の状況を示し、医療・介護・バリアフリー等の地域サービス需要を考える参考になります。","総務省統計局・国勢調査と人口推計","https://www.stat.go.jp/data/guide/1.html","https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS?locations=JP"],["LAB.01","日本 労働力率（15歳以上・ILO推計）（年次）","総務省の労働力調査は毎月実施され、雇用政策や景気分析に用いられます。NEXUSのILO推計年次労働力率は国際比較用の別系列で、就業と求職の参加状況を比較できます。","総務省統計局・労働力調査","https://www.stat.go.jp/data/roudou/kantan/gaiyo.html","https://data.worldbank.org/indicator/SL.TLF.CACT.ZS"],["EDU.06","日本 初等教育教員1人当たり児童数（年次）","文部科学省の学校基本調査は学校や児童・教員の実態を把握する資料です。児童数と教員数の比は教育資源の配置を考える指標の一つで、実際の学級規模と同じではありません。","文部科学省・学校基本調査","https://www.mext.go.jp/b_menu/toukei/chousa01/kihon/kekka/1268046.htm","https://data.worldbank.org/indicator/SE.PRM.ENRL.TC.ZS"],["SOC.23","日本 人口千人当たり医師数（年次）","国連SDG3は健康と福祉の確保を目指します。人口千人当たり医師数は医療人材の供給水準を比較する材料です。地域医療計画では全国平均だけでなく地域偏在や診療科も確認します。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SH.MED.PHYS.ZS"]],
[["SCI.01","日本 人口百万人当たり研究者数（R&D）（年次）","総務省の科学技術研究調査は毎年の研究者・研究費等を把握し、科学技術振興の基礎資料を提供します。人口当たり研究者数は研究人材の厚みを国際比較する参考となります。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/SP.POP.SCIE.RD.P6"],["SCI.03","日本 居住者特許出願件数（年次）","世界銀行WDIは居住者の特許出願件数を年次系列で提供します。研究成果の権利化の動きを比較する材料ですが、出願件数だけで技術の質や事業化の成功を評価することはできません。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.PAT.RESD"],["SCI.07","日本 科学技術雑誌論文数（年次）","科学技術雑誌論文数の年次系列は研究成果の公表規模を比較する材料です。研究機関の活動を評価する場合は分野差、共著、引用、社会実装なども確認します。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.JRN.ARTC.SC"],["ICT.01","日本 人口百人当たり携帯電話契約数（年次）","国連SDG9は強靱なインフラと技術革新の推進を目指します。携帯電話契約数の人口比は通信サービス普及を比較する材料です。複数回線を持つ人がいるため利用者率とは異なります。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/IT.CEL.SETS.P2"],["ICT.03","日本 人口百人当たり固定ブロードバンド契約数（年次）","固定ブロードバンド契約数の人口比は通信基盤の普及を比較する材料です。教育や行政サービスのデジタル化を検討する際、契約数に加え速度・料金・利用可能地域も重要です。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/IT.NET.BBND.P2"]],
[["SW.12","Kp指数","NOAAはKp指数を磁気嵐のG尺度に対応させて警戒情報を提供します。オーロラの観測条件のほか、電力系統や衛星への影響を考える参考になります。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/planetary-k-index"],["SW.15","磁気嵐G等級","NOAAのG尺度は地磁気嵐の強さと想定されるシステム影響を伝えます。電力系統の電圧制御や衛星測位の障害を警戒する際の情報で、個別設備の障害を断定するものではありません。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/planetary-k-index"],["SW.16","放射線嵐S等級","NOAAのS尺度は太陽放射線嵐を伝えます。衛星の電子機器や高緯度の航空運航への影響を検討する材料で、オーロラの発生判定そのものではありません。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.17","電波障害R等級","NOAAのR尺度はフレアに伴う短波通信障害の可能性を伝えます。航空・海上通信の運用者が代替通信を検討する際に役立つ情報です。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.10","磁場Bz","太陽風の南北磁場成分Bzは地球磁場との相互作用を考える材料です。速度などと組み合わせて磁気嵐やオーロラの可能性を検討し、Bz単独で観測可否は決めません。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"]],
[["AST.02","日の入り時刻","国立天文台では地点・日付別の日の入り時刻を算出できます。屋外天文観測や照明運用の時刻を検討する際、日没だけでなく薄明も考慮します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.04","太陽南中高度","国立天文台の暦計算は太陽高度の計算にも対応します。太陽南中高度は建物の日影や日射の季節変化を理解する材料で、実際の設計では地形と障害物も評価します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.05","日の出方位","国立天文台の暦計算で日の出方位を調べられます。日出の観測場所や建物の開口部の向きを考える参考です。日食の可視範囲や食の時刻は専用の予報を確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.25","次の朔時刻","暦象年表では朔弦望が公表されます。新月に当たる朔は日食が起こるための条件の一つですが、月の軌道の傾きがあるため毎回日食になるわけではありません。観測には日食専用予報を使います。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.26","次の望時刻","国立天文台は望、つまり満月の時刻も暦資料として公表しています。満月は月食観測や月明かりを考慮した星空観測の計画に役立ちます。日食の発生日とは区別します。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"]],
[["AST.13","天文薄明開始","天文薄明の境界は太陽中心の伏角18度です。国立天文台の計算を用いて流星や暗い天体を撮影する時間帯を計画する際、夜明け前に空が明るくなる目安を確認できます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.14","天文薄明終了","夕方の天文薄明終了は暗い星を観測する時間帯の目安です。流星観測の開始時刻を決める際、月明かりや雲量、光害も併せて確認します。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.16","月照明率","国立天文台の暦計算は月の位相に関する情報を提供します。月の照明割合は夜空の明るさを考える材料で、暗い流星を観測する日を選ぶ際に月の高度も確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.17","月の出時刻","国立天文台の月の出時刻の計算は、夜間の観測計画に利用できます。流星観測では月が昇る前の暗い時間帯を選ぶなど、月明かりの影響を抑える参考になります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.30","流星群活動予定","天文観測の計画では暦情報と流星群の活動予想を照合します。流星群の極大予想は観測時間を選ぶ材料ですが、実際の流星数は空の状態や放射点高度で変わります。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://www.nao.ac.jp/astro/basic/major-meteor-shower.html"]],
[["AST.29","惑星可視情報","国立天文台の暦計算では惑星の出入りや高度・方位を調べられます。観測機材の向きや夜間観測の予定を考えるための関連指標で、超新星の発生を示す指標ではありません。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://eco.mtk.nao.ac.jp/koyomi/"],["AST.18","月の入り時刻","月の入り時刻は月明かりを避けたい天体撮影の計画に役立ちます。国立天文台の地点別計算を使い、暗い時間帯を選ぶ参考にできます。超新星の検出そのものとは別です。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.19","月南中時刻","月の南中時刻は月が南中する時間帯を把握する情報です。天体撮影では観測対象と月の位置関係を考え、背景光の影響を減らす計画に活用できます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.20","月南中高度","月の南中高度を調べると月が夜空のどの高さに達するかを知る参考になります。暗い天体の観測計画では月の位相・方位も確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.23","地球月距離","暦象年表には太陽・月・惑星の位置などの情報があります。地球と月の距離は月の見かけの大きさを評価する関連指標で、望遠鏡観測の計画に活用できます。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"]],
[["WAT.01","日本 基礎的飲料水サービス利用人口割合（年次）","国連SDG6は全ての人の安全な飲料水へのアクセスを目指します。基礎的飲料水サービス利用率は供給の普及を比較する材料で、安全に管理されたサービスの指標とは区別します。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.H2O.BASW.ZS"],["WAT.04","日本 安全に管理された衛生設備サービス利用人口割合（年次）","SDG6では衛生設備と排せつ物の安全な管理も重視します。安全に管理された衛生設備の利用率を比較することで、下水処理や衛生サービスの課題を検討できます。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.STA.SMSS.ZS"],["PWR.34","日本 再エネ発電電力量割合（水力を含む・全国）（年次）","第7次エネルギー基本計画では2040年度のエネルギー需給を展望しています。再エネ発電電力量割合は電源構成の変化を考える資料で、導入目標と実績の定義をそろえて比較します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/category/others/basic_plan/","https://data.worldbank.org/indicator/EG.ELC.RNEW.ZS"],["GHG.03","全球一酸化二窒素（N₂O） 月平均濃度","NOAA地球監視研究所は一酸化二窒素の全球濃度の推移を公開します。農業の窒素肥料利用などと温室効果ガス対策の関係を考える材料です。濃度と排出量を混同しません。","NOAA地球監視研究所・一酸化二窒素","https://gml.noaa.gov/ccgg/trends_n2o/","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["RES.10","日本 調整純貯蓄の対GNI比（粒子状物質被害含む）（年次）","世界銀行の調整純貯蓄は資源枯渇や環境損害などを考慮する経済指標です。GDP以外の尺度から将来世代に残す資産を検討する材料になります。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.ADJ.SVNG.GN.ZS"]]
]`);
  const selected = {
    theme: index,
    fact: 2 + Math.min(4, Math.floor(random() * 5)),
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
  if (!host.hidden) target.insertBefore(makeArt(selected), target.firstChild);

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
