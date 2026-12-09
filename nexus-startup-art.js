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
  const selected = { theme: index, fact: Math.min(1, Math.floor(random() * 2)), time: Date.now() };
  const probabilities = ['3%', '1.5%', '0.8%', '0.5%', '0.2%'];
  const storageKey = 'nexus.startup.gallery.v1';
  const validTheme = (value) => Number.isInteger(value) && value >= 0 && value < rows.length;
  const validEntry = (entry) =>
    entry &&
    validTheme(entry.theme) &&
    (entry.fact === 0 || entry.fact === 1) &&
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
    const art = doc.createElement('div');
    art.className = 'nx-launch-art';
    art.dataset.theme = String(index + 1);
    art.dataset.categories = codes;
    art.style.setProperty('--nx-color', '#' + color);
    art.innerHTML = `<div class="nx-art-top"><span>NEXUS / OBSERVATORY</span><span class="${isRare ? 'nx-rare' : ''}">${isRare ? 'SPECIAL ' + probabilities[index - 15] : String(index + 1).padStart(2, '0') + ' / 15'}</span></div><svg viewBox="0 0 320 172" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">${seq(8, (i) => line(20 + i * 40, 10, 20 + i * 40, 162, 'opacity=".07"'))}${seq(4, (i) => line(12, 25 + i * 40, 308, 25 + i * 40, 'opacity=".07"'))}${draw()}</svg><div class="nx-art-title">${title}</div><div class="nx-art-en" lang="en">${english}</div><div class="nx-art-fact"><span class="nx-art-fact-label">SCIENCE NOTE / 科学の豆知識</span>${facts[index][entry.fact]}</div><div class="nx-art-note">科学観測のイメージ演出・実測値ではありません</div>`;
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
              panel.replaceChildren(makeArt({ theme, fact: 0 }));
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
