// Public views of the objects or events represented by a count.
const countReferencePages = {
  xray: [
    'NOAAのX線フレアをグラフで見る',
    'https://www.spaceweather.gov/products/goes-x-ray-flux',
    '直近の観測グラフです。過去の保存日や日別集計と表示範囲が異なります。',
  ],
  regions: [
    'NOAAの活動領域を太陽面図で見る',
    'https://www.spaceweather.gov/products/solar-synoptic-map',
    '最新の太陽面図です。保存日の新活動領域数とは表示範囲が異なります。',
  ],
  optical: [
    'NOAAのフレア報告一覧を見る',
    'https://www.spaceweather.gov/products/solar-and-geophysical-event-reports',
    '直近の報告一覧です。光学フレアは光学観測の報告（FLA）を参照してください。',
  ],
  jma: [
    '気象庁の震度データベースで地震を探す',
    'https://www.data.jma.go.jp/eqdb/data/shindo/',
    '保存値は公開電文の掲載範囲です。検索結果の件数とは異なる場合があります。',
  ],
  volcano: [
    '気象庁の火山別・日別地震回数表を見る',
    'https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506',
  ],
  birds: ['eBirdの日本の野鳥・観察記録を見る', 'https://ebird.org/region/JP'],
  heatstroke: [
    '消防庁の熱中症搬送状況を見る',
    'https://www.fdma.go.jp/disaster/heatstroke/post3.html',
  ],
  traffic: [
    '警察庁の交通事故統計を見る',
    'https://www.npa.go.jp/publications/statistics/koutsuu/index_jiko.html',
  ],
  fires: ['消防庁の火災統計を見る', 'https://www.fdma.go.jp/pressrelease/statistics/'],
  osaka: ['大阪市の報道発表一覧を見る', 'https://www.city.osaka.lg.jp/hodoshiryo/0-Curr.html'],
  suita: ['吹田市の新着更新一覧を見る', 'https://www.city.suita.osaka.jp/newslist.html'],
  patent: [
    'J-PlatPatで個別の特許を探す',
    'https://www.j-platpat.inpit.go.jp/',
    '公開公報の検索です。年次統計とは対象範囲が異なります。',
  ],
  design: [
    'J-PlatPatで個別の意匠を探す',
    'https://www.j-platpat.inpit.go.jp/',
    '公開公報の検索です。年次統計とは対象範囲が異なります。',
  ],
  papers: [
    'CiNii Researchで個別の論文を探す',
    'https://cir.nii.ac.jp/',
    '関連する論文の検索です。年次統計とは収録範囲が異なります。',
  ],
  redlist: [
    '環境省のレッドリストで種名を調べる',
    'https://www.env.go.jp/nature/kisho/hozen/redlist/index.html',
    '環境省と年次統計の基準・評価年は異なる場合があります。',
  ],
};

function countReference(metric, row, selectedDate) {
  const reference = metric.count_reference;
  if (!reference) return null;
  const day = row?.local_date || selectedDate;
  const dayNumber = utcDayNumber(day);
  if (reference.kind === 'sunspot') {
    const url = new URL('https://helioviewer.org/');
    url.searchParams.set('imageLayers', '[SDO,HMI,continuum,1,100]');
    if (Number.isFinite(dayNumber)) url.searchParams.set('date', day + 'T12:00:00.000Z');
    return [
      Number.isFinite(dayNumber) ? day + ' UTCの黒点を太陽画像で見る' : '黒点を太陽画像で見る',
      url.href,
      '黒点数は「黒点群数×10＋個々の黒点の数」で求める指数です。画像は黒点の位置・形の参考です。',
    ];
  }
  if (reference.kind !== 'usgs') return countReferencePages[reference.kind] || null;
  if (!Number.isFinite(dayNumber))
    return ['USGS地震カタログで検索する', 'https://earthquake.usgs.gov/earthquakes/search/'];
  const start = dayNumber * UTC_DAY_MS - 9 * 60 * 60 * 1000;
  const last = start + UTC_DAY_MS - 1;
  const coveredThrough = Date.parse(row?.payload.coverage?.through);
  const end = coveredThrough >= start ? Math.min(last, coveredThrough) : last;
  const params = {
    starttime: new Date(start).toISOString(),
    endtime: new Date(end).toISOString(),
    eventtype: 'earthquake',
    minmagnitude: reference.magnitude,
  };
  if (reference.min_depth != null) params.mindepth = reference.min_depth;
  if (reference.max_depth != null) params.maxdepth = reference.max_depth;
  if (reference.bounds) {
    const [minlatitude, maxlatitude, minlongitude, maxlongitude] = reference.bounds;
    Object.assign(params, { minlatitude, maxlatitude, minlongitude, maxlongitude });
  }
  const [south, north, west, east] = reference.bounds || [-80, 80, -180, 180];
  const settings = {
    viewModes: ['list', 'map'],
    mapposition: [
      [south, west],
      [north, east],
    ],
    search: { name: 'Search Results', params },
  };
  const url =
    'https://earthquake.usgs.gov/earthquakes/map/#' + encodeURIComponent(JSON.stringify(settings));
  return [
    day + ' JSTの地震を地図・一覧で見る',
    url,
    'USGSの公開カタログを再検索します。後日の訂正や検索範囲の境界で保存件数と異なる場合があります。',
  ];
}

function countReferenceAction(metric, row, selectedDate) {
  const reference = countReference(metric, row, selectedDate);
  if (!reference) return null;
  const [label, url, note] = reference;
  const line = el('small');
  line.append(dataLink(url, label + ' ↗'));
  if (note) line.append(el('br'), note);
  return line;
}

function savedCountItems(row) {
  const extra = row.payload.extra || {};
  if (row.source_id === 'jma_quake509' && ['EQ.03', 'EQ.04'].includes(row.metric_id)) {
    if (!Array.isArray(extra.event_details)) return [];
    return extra.event_details
      .filter((event) => event?.origin_time && (row.metric_id === 'EQ.03' || event.near_kinki))
      .map((event) => ({
        label: [
          fmt(event.origin_time),
          event.magnitude == null ? '' : 'M' + event.magnitude,
          event.maximum_intensity == null ? '' : '最大震度 ' + event.maximum_intensity,
          Array.isArray(event.prefectures) ? event.prefectures.join('・') : '',
        ]
          .filter(Boolean)
          .join(' ｜ '),
      }));
  }
  if (!['osaka_press511', 'suita_news511'].includes(row.source_id)) return [];
  if (Array.isArray(extra.item_details))
    return extra.item_details
      .filter((item) => item?.url)
      .map((item) => ({ label: item.title || '発表記事', url: item.url }));
  return Array.isArray(extra.item_links)
    ? extra.item_links.filter((url) => typeof url === 'string').map((url) => ({ label: url, url }))
    : [];
}
