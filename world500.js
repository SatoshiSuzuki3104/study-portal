/* GENERATED: edit frontend/world sources; run python scripts/build_world.py --write. */
/* World data are PUBLIC. No personal state is sent to world endpoints. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id),
    el = (tag, t = '', cl = '') => {
      let n = document.createElement(tag);
      n.textContent = t;
      if (cl) n.className = cl;
      return n;
    };
  for (const m of [
    {
      id: 'AIR.30',
      name: 'メタン（地上実測）',
      category: 'AIR',
      unit: 'ppmC',
      supported: true,
      stage: 'adapter_unverified',
      candidate_source: 'osaka_air_all_obs',
      candidate_url: 'https://taiki.kankyo.pref.osaka.jp/status/',
      blocker: '大阪府公式○・日報の取得コード。実通信・保存はprobe/collectで確認。',
    },
    {
      id: 'AIR.31',
      name: '全炭化水素（地上実測）',
      category: 'AIR',
      unit: 'ppmC',
      supported: true,
      stage: 'adapter_unverified',
      candidate_source: 'osaka_air_all_obs',
      candidate_url: 'https://taiki.kankyo.pref.osaka.jp/status/',
      blocker: '大阪府公式○・日報の取得コード。実通信・保存はprobe/collectで確認。',
    },
    {
      id: 'AIR.32',
      name: '交通量（大気測定局）',
      category: 'AIR',
      unit: '台',
      supported: true,
      stage: 'adapter_unverified',
      candidate_source: 'osaka_air_all_obs',
      candidate_url: 'https://taiki.kankyo.pref.osaka.jp/status/',
      blocker: '大阪府公式○・日報の取得コード。実通信・保存はprobe/collectで確認。',
    },
  ]) {
    const old = WORLD500_CATALOG.find((x) => x.id === m.id);
    if (!old) WORLD500_CATALOG.push(m);
    else if (old.name !== m.name) throw Error('大阪府観測の新規IDが既存項目と衝突: ' + m.id);
  }
  for (const m of WORLD500_CATALOG) {
    if (
      [
        'AIR.07',
        'AIR.05',
        'AIR.04',
        'AIR.06',
        'AIR.08',
        'AIR.30',
        'AIR.11',
        'AIR.31',
        'AIR.10',
        'AIR.03',
        'WX.15',
        'WX.18',
        'WX.04',
        'WX.03',
        'WX.08',
        'WX.19',
        'WX.25',
        'AIR.32',
        'AIR.01',
      ].includes(m.id)
    ) {
      if (!m.supported) {
        m.candidate_source = 'osaka_air_all_obs';
        m.candidate_url = 'https://taiki.kankyo.pref.osaka.jp/status/';
      }
      m.supported = true;
      m.stage = 'adapter_unverified';
      m.blocker =
        '大阪府公式○実測系列を追加。実通信・保存はprobe/collectで確認。既存の別系列は維持。';
    }
  }
  const radiationMetric = WORLD500_CATALOG.find((m) => m.id === 'AIR.15');
  if (radiationMetric) {
    Object.assign(radiationMetric, {
      unit: 'μSv/h',
      supported: true,
      stage: 'adapter_unverified',
      candidate_source: 'nra_air_dose_obs',
      candidate_url: 'https://radioactivity.nra.go.jp/ja',
      blocker: '原子力規制委員会公表の9〜10時測定値（日平均ではない）。実通信・保存を検証。',
    });
  }
  const riverRoutes = [
    ['RIV.01', 'm', 'mlit_hirakata_gauge_probe'],
    ['RIV.02', 'm', 'mlit_hirakata_gauge_probe'],
    ['RIV.03', 'm³/s', 'mlit_yodo_sample_probe'],
    ['RIV.04', 'mm', 'jwa_hiyoshi_rain_probe'],
    ['RIV.05', 'mm', 'jma_keihoku_rain_probe'],
    ['RIV.06', 'm', 'jwa_river_probe'],
    ['RIV.07', 'm', 'jwa_river_probe'],
    ['RIV.08', 'm³', 'jwa_river_probe'],
    ['RIV.09', '%', 'jwa_river_probe'],
    ['RIV.10', 'm³/s', 'jwa_river_probe'],
    ['RIV.11', '℃', 'mlit_yodo_sample_probe'],
    ['RIV.12', '度', 'mlit_katsura_quality_probe'],
    ['RIV.13', 'pH', 'mlit_yodo_sample_probe'],
    ['RIV.14', 'mS/m', 'mlit_katsura_quality_probe'],
    ['RIV.15', '区分', 'mlit_hirakata_gauge_probe'],
  ];
  for (const [id, unit, source] of riverRoutes) {
    const metric = WORLD500_CATALOG.find((m) => m.id === id);
    if (!metric) continue;
    Object.assign(metric, {
      unit,
      supported: true,
      stage: 'adapter_unverified',
      candidate_source: source,
      blocker: '公式取得・保存経路追加。公表日・観測時刻を保持し、未取得は補造しない。',
    });
  }
  const metricMap = new Map(WORLD500_CATALOG.map((x) => [x.id, x]));
  const catalogByCategory = new Map(Object.keys(WORLD500_GROUPS).map((code) => [code, []]));
  for (const metric of WORLD500_CATALOG) catalogByCategory.get(metric.category)?.push(metric);
  const pendingAuditDetails = new WeakMap();
  const types = {
    OBS: '観測速報・カタログ速報',
    FCST: 'モデル予報',
    CALC: '推算・計算',
    ANALYSIS: '再解析（実測ではない）',
    DERIVED: '派生集計',
  };
  const sources = {
    jepx_spot_daily: [
      '日本卸電力取引所（JEPX）',
      'https://www.jepx.jp/electricpower/market-data/spot/',
    ],
    egov_law_updates: ['デジタル庁 e-Gov法令検索', 'https://laws.e-gov.go.jp/'],
    noaa_igra_derived: [
      'NOAA IGRA 観測由来・安定度指標',
      'https://www.ncei.noaa.gov/products/weather-balloon/integrated-global-radiosonde-archive',
    ],
    om_ecmwf_vertical: [
      'Open-Meteo / ECMWF IFS 鉛直流予報',
      'https://open-meteo.com/en/docs/ecmwf-api',
    ],
    jma_upper_air: ['気象庁 高層気象観測', 'https://www.data.jma.go.jp/stats/etrn/upper/'],
    jma_osaka_daily: [
      '気象庁 大阪観測所・日別観測値',
      'https://www.data.jma.go.jp/stats/etrn/index.php',
    ],
    jma_osaka_temp_live: [
      '気象庁 大阪観測所・気温実測速報',
      'https://www.data.jma.go.jp/stats/data/mdrr/docs/csv_dl_readme_new.html',
    ],
    om_forecast: ['Open-Meteo 予報', 'https://open-meteo.com/en/docs'],
    om_archive: ['Open-Meteo 再解析', 'https://open-meteo.com/en/docs/historical-weather-api'],
    noaa_glotec: ['NOAA SWPC GloTEC（同化解析）', 'https://www.spaceweather.gov/products/glotec'],
    noaa_swpc: ['NOAA SWPC 推定Kp', 'https://www.spaceweather.gov/products/planetary-k-index'],
    usgs: ['USGS 地震カタログ', 'https://earthquake.usgs.gov/fdsnws/event/1/'],
  };
  Object.assign(sources, {
    mlit_hirakata_gauge_probe: [
      '国交省・淀川 枚方観測所',
      'https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html',
    ],
    jwa_river_probe: [
      '水資源機構・琵琶湖／日吉ダム日報',
      'https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf',
    ],
    jma_keihoku_rain_probe: ['気象庁・京北日降水量', 'https://www.data.jma.go.jp/stats/etrn/'],
    jwa_hiyoshi_rain_probe: [
      '水資源機構・日吉ダム流域雨量',
      'https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html',
    ],
    mlit_yodo_sample_probe: [
      '国交省・淀川月次採水／H-Q流量',
      'https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html',
    ],
    mlit_katsura_quality_probe: [
      '国交省・桂川月次採水',
      'https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html',
    ],
  });
  for (const [id, , source] of riverRoutes) {
    const metric = metricMap.get(id);
    if (metric) metric.candidate_url = sources[source][1];
  }
  Object.assign(sources, {
    om_hourly: ['Open-Meteo 時別予報', 'https://open-meteo.com/en/docs'],
    om_hourly_archive: [
      'Open-Meteo 時別再解析',
      'https://open-meteo.com/en/docs/historical-weather-api',
    ],
    om_air: ['Open-Meteo 大気モデル', 'https://open-meteo.com/en/docs/air-quality-api'],
    om_marine: ['Open-Meteo 海洋モデル', 'https://open-meteo.com/en/docs/marine-weather-api'],
    om_cities: ['Open-Meteo 主要都市予報', 'https://open-meteo.com/en/docs'],
    om_cities_archive: [
      'Open-Meteo 主要都市再解析',
      'https://open-meteo.com/en/docs/historical-weather-api',
    ],
  });
  sources.nra_air_dose_obs = [
    '原子力規制委員会・空間線量率（9〜10時平均）',
    'https://radioactivity.nra.go.jp/ja',
  ];
  sources.osaka_air_all_obs = [
    '大阪府・全18項目測定局速報',
    'https://taiki.kankyo.pref.osaka.jp/status/',
  ];
  sources.osaka_so2_obs = [
    '大阪府・SO₂測定局速報',
    'https://taiki.kankyo.pref.osaka.jp/download/secchi/',
  ];
  sources.om_air07_region = [
    'Open-Meteo / CAMS SO₂地域予報',
    'https://open-meteo.com/en/docs/air-quality-api',
  ];
  sources.jma_tide = [
    '気象庁 大阪・天文潮位',
    'https://www.data.jma.go.jp/kaiyou/db/tide/suisan/suisan.php?stn=OS',
  ];
  sources.astro_calc = [
    '天文計算 Astronomy Engine',
    'https://pypi.org/project/astronomy-engine/2.1.19/',
  ];
  Object.assign(sources, {
    om_extra_surface: ['地上気象・派生量（Open-Meteo）', 'https://open-meteo.com/en/docs'],
    om_extra_upper: ['地上気象・派生量（Open-Meteo）', 'https://open-meteo.com/en/docs'],
    om_extra_conv: ['地上気象・派生量（Open-Meteo）', 'https://open-meteo.com/en/docs'],
    om_extra_air: [
      '大気環境 US AQI（Open-Meteo）',
      'https://open-meteo.com/en/docs/air-quality-api',
    ],
    om_extra_marine: [
      '海流・波向（Open-Meteo）',
      'https://open-meteo.com/en/docs/marine-weather-api',
    ],
    noaa_solar_daily: [
      'NOAA 日次太陽活動',
      'https://www.spaceweather.gov/products/solar-cycle-progression',
    ],
    noaa_kp_series: [
      'NOAA Kp時系列・G推定',
      'https://www.spaceweather.gov/products/planetary-k-index',
    ],
    noaa_plasma: ['NOAA 太陽風プラズマ', 'https://www.spaceweather.gov/products/solar-wind'],
    noaa_mag: ['NOAA 太陽風プラズマ', 'https://www.spaceweather.gov/products/solar-wind'],
    ecb_fx: [
      'ECB 為替参考レート',
      'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',
    ],
    usgs_japan_box: ['USGS 日本周辺矩形地震数', 'https://earthquake.usgs.gov/fdsnws/event/1/'],
  });
  Object.assign(sources, {
    fred_us10y: ['米連邦準備制度理事会 / FRED', 'https://fred.stlouisfed.org/series/DGS10'],
    fred_wti: ['EIA / FRED', 'https://fred.stlouisfed.org/series/DCOILWTICO'],
    fred_brent: ['EIA / FRED', 'https://fred.stlouisfed.org/series/DCOILBRENTEU'],
    fred_gas: ['EIA / FRED', 'https://fred.stlouisfed.org/series/DHHNGSP'],
    mof_jgb10: [
      '財務省 国債金利情報',
      'https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm',
    ],
    goes_xray: ['NOAA SWPC GOES primary', 'https://www.swpc.noaa.gov/noaa-scales-explanation'],
    goes_proton: ['NOAA SWPC GOES primary', 'https://www.swpc.noaa.gov/noaa-scales-explanation'],
    goes_electron: [
      'NOAA SWPC GOES primary',
      'https://www.swpc.noaa.gov/products/goes-electron-flux',
    ],
    goes_flare: ['NOAA SWPC GOES primary', 'https://www.swpc.noaa.gov/products/goes-x-ray-flux'],
  });
  Object.assign(sources, {
    kansai_demand: [
      '関西電力送配電 でんき予報',
      'https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html',
    ],
    kansai_mix: [
      '関西電力送配電 関西エリア需給実績',
      'https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html',
    ],
    kyoto_dst: [
      '京都大学地磁気世界資料解析センター WDC Kyoto / Dst観測網',
      'https://wdc.kugi.kyoto-u.ac.jp/dstae/index-j.html',
    ],
  });
  Object.assign(sources, {
    jma_quake509: ['気象庁 防災情報XML VXSE53', 'https://xml.kishou.go.jp/xmlpull.html'],
    jma_longperiod509: [
      '気象庁 長周期地震動精査履歴',
      'https://www.data.jma.go.jp/eew/data/ltpgm_explain/data/past/past_list.html',
    ],
    jma_disaster509: ['気象庁 防災情報XML', 'https://xml.kishou.go.jp/xmlpull.html'],
    jma_volcano_level509: [
      '気象庁 桜島火山活動の状況',
      'https://www.data.jma.go.jp/vois/data/report/activity_info/506.html',
    ],
    jma_volcano509: [
      '気象庁 桜島日別地震回数表',
      'https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506',
    ],
    jma_season509: [
      '大阪管区気象台 生物季節観測',
      'https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html',
    ],
    astro_calendar509: ['Astronomy Engine 2.1.19（計算）', 'https://eco.mtk.nao.ac.jp/koyomi/'],
  });
  Object.assign(sources, {
    era5_climate510: [
      'Open-Meteo / Copernicus ERA5 (CC BY 4.0)',
      'https://open-meteo.com/en/docs/historical-weather-api',
    ],
    iers_lod510: [
      'IERS Rapid Service / USNO Bulletin A',
      'https://maia.usno.navy.mil/products/bulletin-a',
    ],
    gmo_btc510: ['GMOコイン BTC/JPY 現物', 'https://api.coin.z.com/docs/'],
    gmo_eth510: ['GMOコイン ETH/JPY 現物', 'https://api.coin.z.com/docs/'],
    kansai_renew510: [
      '関西電力送配電 エリア需給実績',
      'https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html',
    ],
    tide_phase510: [
      'Astronomy Engine・MIRC方式の潮名区分（計算）',
      'https://www.mirc.jha.or.jp/online/w/w-tide/knowledge/SN-det.html',
    ],
  });
  Object.assign(sources, {
    meteor_calendar511: [
      '国立天文台 主な流星群（一般的な活動期間）',
      'https://www.nao.ac.jp/astro/basic/major-meteor-shower.html',
    ],
    osaka_press511: [
      '大阪市 報道発表RSS（CC BY）',
      'https://www.city.osaka.lg.jp/main/site_policy/0000000148.html',
    ],
    suita_news511: [
      '吹田市 公式新着RSS（件数のみ）',
      'https://www.city.suita.osaka.jp/about/rss.html',
    ],
  });
  Object.assign(sources, {
    om_soil512: ['Open-Meteo / DWD ICON Global 土壌・地表環境', 'https://open-meteo.com/en/docs'],
    om_surface512: [
      'Open-Meteo / DWD ICON Global 地上気象・水収支',
      'https://open-meteo.com/en/docs',
    ],
    om_shear512: [
      'Open-Meteo / DWD ICON Global 高層気象・鉛直シア',
      'https://open-meteo.com/en/docs',
    ],
    om_vorticity512: [
      'Open-Meteo / DWD ICON Global 500hPa相対渦度',
      'https://open-meteo.com/en/docs',
    ],
  });
  Object.assign(sources, {
    om_solar513: ['Open-Meteo / 太陽放射・傾斜面日射', 'https://open-meteo.com/en/docs/dwd-api'],
    om_thermo513: ['Open-Meteo / 大気熱力学', 'https://open-meteo.com/en/docs/dwd-api'],
    om_wave513: ['Open-Meteo / 海象・波浪', 'https://open-meteo.com/en/docs/marine-weather-api'],
    om_balance513: ['Open-Meteo / 地表環境・水収支', 'https://open-meteo.com/en/docs/dwd-api'],
  });
  Object.assign(sources, {
    om_air514: ['Open-Meteo / 大気化学・日最大', 'https://open-meteo.com/en/docs/air-quality-api'],
    om_wind514: ['Open-Meteo / 高度別風況・理論風力密度', 'https://open-meteo.com/en/docs/dwd-api'],
    om_stability514: ['Open-Meteo / 高層気象・安定度', 'https://open-meteo.com/en/docs/dwd-api'],
    om_water514: ['Open-Meteo / 降水・水循環', 'https://open-meteo.com/en/docs/dwd-api'],
    om_soil514: ['Open-Meteo / 土壌日変化', 'https://open-meteo.com/en/docs/dwd-api'],
  });
  Object.assign(sources, {
    gml_co2_monthly515: ['NOAA GML CO2', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_co2_growth515: ['NOAA GML CO2', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_ch4_monthly515: ['NOAA GML CH4', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_ch4_growth515: ['NOAA GML CH4', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_n2o_monthly515: ['NOAA GML N2O', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_n2o_growth515: ['NOAA GML N2O', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_sf6_monthly515: ['NOAA GML SF6', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    gml_sf6_growth515: ['NOAA GML SF6', 'https://gml.noaa.gov/ccgg/trends/gl_data.html'],
    cpc_nino515: [
      'NOAA CPC / OISST v2.1',
      'https://www.cpc.ncep.noaa.gov/data/indices/index.shtml',
    ],
    wb_soc515: [
      'World Bank / World Development Indicators (Japan)',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_resource515: [
      'World Bank / World Development Indicators (Japan)',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
  });
  Object.assign(sources, {
    wb_water516: [
      'World Bank WDI（日本） / 水道・衛生',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_energy516: [
      'World Bank WDI（日本） / エネルギー',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_economy516: [
      'World Bank WDI（日本） / 経済',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_industry516: [
      'World Bank WDI（日本） / 産業・物流',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_environment516: [
      'World Bank WDI（日本） / 環境保全・排出',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_health516: [
      'World Bank WDI（日本） / 医療・通信',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
  });
  Object.assign(sources, {
    wb_agriculture518: [
      'World Bank WDI（日本） / 農林水産',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_digital518: [
      'World Bank WDI（日本） / 通信',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_economy518: [
      'World Bank WDI（日本） / 経済',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_education518: [
      'World Bank WDI（日本） / 教育',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_energy518: [
      'World Bank WDI（日本） / エネルギー',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_health518: [
      'World Bank WDI（日本） / 公衆衛生',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_labor518: [
      'World Bank WDI（日本） / 労働・雇用',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_population518: [
      'World Bank WDI（日本） / 人口動態',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_science518: [
      'World Bank WDI（日本） / 科学技術・知的財産',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
  });
  Object.assign(sources, {
    wb_biodiversity519: [
      'World Bank WDI（日本） / 自然環境',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_economy519: [
      'World Bank WDI（日本） / 経済・金融',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_education519: [
      'World Bank WDI（日本） / 教育',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_health519: [
      'World Bank WDI（日本） / 医療',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_labor519: [
      'World Bank WDI（日本） / 労働',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_resources519: [
      'World Bank WDI（日本） / 資源レント',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_trade519: [
      'World Bank WDI（日本） / 貿易',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_transport519: [
      'World Bank WDI（日本） / 交通',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_urban519: [
      'World Bank WDI（日本） / 都市',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_water519: [
      'World Bank WDI（日本） / 水資源',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
    wb_wealth519: [
      'World Bank WDI（日本） / 環境経済',
      'https://datahelpdesk.worldbank.org/knowledgebase/articles/889392',
    ],
  });
  Object.assign(sources, {
    om_surface520: ['Open-Meteo / DWD ICON Global', 'https://open-meteo.com/en/docs/dwd-api'],
    om_upper520: ['Open-Meteo / DWD ICON Global', 'https://open-meteo.com/en/docs/dwd-api'],
    om_air520: ['Open-Meteo / CAMS Global', 'https://open-meteo.com/en/docs/air-quality-api'],
    om_windsoil520: ['Open-Meteo / DWD ICON Global', 'https://open-meteo.com/en/docs/dwd-api'],
    glofas520: ['Open-Meteo / Copernicus GloFAS', 'https://open-meteo.com/en/docs/flood-api'],
    usgs_world520: ['USGS Earthquake Catalog', 'https://earthquake.usgs.gov/fdsnws/event/1/'],
    usgs_japan520: ['USGS Earthquake Catalog', 'https://earthquake.usgs.gov/fdsnws/event/1/'],
    treasury_nom520: [
      'U.S. Department of the Treasury',
      'https://home.treasury.gov/treasury-daily-interest-rate-xml-feed',
    ],
    treasury_real520: [
      'U.S. Department of the Treasury',
      'https://home.treasury.gov/treasury-daily-interest-rate-xml-feed',
    ],
  });
  Object.assign(sources, {
    ecb_cross521: [
      'ECB reference rates; JPY cross calculated by Study Portal (not trade prices)',
      'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',
    ],
    marine_osaka521: [
      'Open-Meteo / MeteoFrance MFWAM, SMOC (EU Copernicus Marine Service), ECMWF WAM, NOAA GFS, DWD GWAM; non-commercial model forecast',
      'https://open-meteo.com/en/docs/marine-weather-api',
    ],
    marine_kii521: [
      'Open-Meteo / MeteoFrance MFWAM, SMOC (EU Copernicus Marine Service), ECMWF WAM, NOAA GFS, DWD GWAM; non-commercial model forecast',
      'https://open-meteo.com/en/docs/marine-weather-api',
    ],
    solar_plasma521: [
      'NOAA SWPC RTSW primary spacecraft',
      'https://www.spaceweather.gov/products/solar-wind',
    ],
    solar_mag521: [
      'NOAA SWPC RTSW primary spacecraft',
      'https://www.spaceweather.gov/products/solar-wind',
    ],
    solar_daily521: [
      'NOAA SWPC Daily Solar Data',
      'https://www.spaceweather.gov/products/solar-and-geophysical-activity-summary',
    ],
    usgs_regions521: ['USGS Earthquake Catalog', 'https://earthquake.usgs.gov/fdsnws/event/1/'],
    treasury_spread521: [
      'U.S. Treasury; nominal minus real par yield calculated by Study Portal',
      'https://home.treasury.gov/treasury-daily-interest-rate-xml-feed',
    ],
    cpc_ao521: [
      'NOAA NWS Climate Prediction Center',
      'https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao_body.html',
    ],
    cpc_aao521: [
      'NOAA NWS Climate Prediction Center',
      'https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/aao/aao_body.html',
    ],
    cpc_nao521: [
      'NOAA NWS Climate Prediction Center',
      'https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_body.html',
    ],
    cpc_pna521: [
      'NOAA NWS Climate Prediction Center',
      'https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/pna_body.html',
    ],
  });
  const periodicIds = new Set(WORLD500_CATALOG.filter((m) => m.period_type).map((m) => m.id));
  const periodicSources = new Set(
    WORLD500_CATALOG.filter((m) => m.period_type).map((m) => m.candidate_source),
  );
  /* A date-only key, independent of observation timezone and source timestamps. */
const UTC_DAY_MS = 86400000;

function utcDayNumber(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const time = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return NaN;
  return time / UTC_DAY_MS;
}
  /* Pure observation comparison and formatting. No DOM, storage or network. */
function createObservationStatistics(metricMap, periodicIds) {
  const today = () =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  const shift = (s, d) => {
    let t = new Date(s + 'T00:00:00Z');
    t.setUTCDate(t.getUTCDate() + d);
    return t.toISOString().slice(0, 10);
  };
  const fmt = (t) =>
    t
      ? new Date(t).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', hour12: false })
      : '原典未提供';
  const validDate = (date) => Number.isFinite(utcDayNumber(date));
  function referenceDateLabel(date, selectedDate, periodLabel = '') {
    if (!periodLabel && selectedDate === today() && date === shift(selectedDate, -1))
      return date + '（昨日のデータ）';
    const suffix = periodLabel || date !== selectedDate ? '（選択日とは別）' : '';
    return (periodLabel || date) + suffix;
  }
  function displayValue(r) {
    let p = r.payload,
      v = p.value_numeric ?? p.value_text;
    if (p.status === 'NOT_APPLICABLE') return '該当なし';
    if (typeof v === 'number') {
      if (p.metric_id === 'AST.07' || p.metric_id === 'WX.24') {
        let mins = Math.round(v / 60);
        return Math.floor(mins / 60) + '時間 ' + (mins % 60) + '分';
      }
      v =
        (p.metric_id === 'SW.03' || p.metric_id === 'UP.22' || Math.abs(v) < 0.001) && v !== 0
          ? v.toExponential(3)
          : Number(
              v.toFixed(p.canonical_unit?.startsWith('円/') && Math.abs(v) < 1 ? 6 : 3),
            ).toLocaleString('ja-JP', { maximumFractionDigits: 6 });
    }
    return `${v} ${p.canonical_unit || ''}`.trim();
  }
  function weatherSeriesRank(r) {
    if (r.data_type === 'OBS') return 0;
    if (r.data_type === 'FCST') return 2;
    return 1;
  }
  function observationFirst(rs) {
    return [...rs].sort((a, b) => weatherSeriesRank(a) - weatherSeriesRank(b));
  }
  function soundingSlot(r) {
    const stamp = r.payload.extra?.nominal_time;
    if (!r.metric_id.startsWith('UP.') || !stamp || !Number.isFinite(Date.parse(stamp))) return '';
    return new Date(stamp).toISOString().slice(11, 16);
  }
  function latestSeries(rs) {
    let map = new Map();
    for (let r of rs) {
      let k = [r.source_id, r.data_type, r.location_id, soundingSlot(r)].join('|'),
        old = map.get(k);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at)) map.set(k, r);
    }
    const list = [...map.values()].sort(
      (a, b) =>
        (a.payload.location?.name || a.location_id).localeCompare(
          b.payload.location?.name || b.location_id,
          'ja',
        ) ||
        a.data_type.localeCompare(b.data_type) ||
        a.source_id.localeCompare(b.source_id),
    );
    return list.every((r) => r.metric_id.startsWith('WX.')) ? observationFirst(list) : list;
  }
  const comparisonOffsets = [1, 7, 30];
  const numeric = (r) =>
    r &&
    r.payload.status !== 'NOT_APPLICABLE' &&
    typeof r.payload.value_numeric === 'number' &&
    Number.isFinite(r.payload.value_numeric);
  function comparisonKey(r) {
    let p = r.payload,
      e = p.extra || {};
    return JSON.stringify([
      r.metric_id,
      r.source_id,
      r.location_id,
      r.data_type,
      p.canonical_unit || '',
      e.model || '',
      e.source_variable || '',
      e.formula || '',
      e.date_basis || '',
      e.aggregation_timezone || '',
      soundingSlot(r),
    ]);
  }
  function latestByKey(rs) {
    let m = new Map();
    for (let r of rs) {
      let k = comparisonKey(r),
        old = m.get(k);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at)) m.set(k, r);
    }
    return m;
  }
  function latestPastValue(rows, id, selectedDate, acceptText) {
    if (!validDate(selectedDate || '')) return [];
    const candidates = rows.filter(
      (r) =>
        r?.payload &&
        r.metric_id === id &&
        validDate(r.local_date) &&
        r.local_date < selectedDate &&
        r.payload.status !== 'NOT_APPLICABLE' &&
        !partialRecord(r) &&
        !/欠測|INVALID|MISSING|REJECTED/i.test(String(r.payload.quality_flag || '')) &&
        (numeric(r) ||
          (acceptText &&
            typeof r.payload.value_text === 'string' &&
            r.payload.value_text.trim() !== '' &&
            !/^(欠測|該当なし|未取得|MISSING|INVALID|NOT_APPLICABLE)$/i.test(
              r.payload.value_text.trim(),
            ))),
    );
    const date = candidates.reduce((day, r) => (r.local_date > day ? r.local_date : day), '');
    const result = [...latestByKey(candidates.filter((r) => r.local_date === date)).values()];
    return observationFirst(result);
  }
  function latestPastNumeric(rows, id, selectedDate) {
    return latestPastValue(rows, id, selectedDate, false);
  }
  function latestPastReference(rows, id, selectedDate) {
    return latestPastValue(rows, id, selectedDate, true);
  }
  function priorPeriod(r, months) {
    let start = r.payload.extra?.period_start;
    if (!validDate(start || '')) return null;
    let d = new Date(start + 'T00:00:00Z');
    if (d.getUTCDate() !== 1) return null;
    d.setUTCMonth(d.getUTCMonth() - months + (r.payload.extra.period_type === 'year' ? 12 : 1));
    d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
  }
  function compareDates(r) {
    if (periodicIds.has(r.metric_id)) {
      let p = r.payload.extra?.period_type;
      return p === 'month'
        ? [
            ['前月', priorPeriod(r, 1)],
            ['前年同月', priorPeriod(r, 12)],
          ]
        : p === 'year'
          ? [['前年', priorPeriod(r, 12)]]
          : [];
    }
    return comparisonOffsets.map((n) => [n === 1 ? '前日' : n + '日前', shift(r.local_date, -n)]);
  }
  function validWeatherProvenance(r) {
    if (!r?.metric_id?.startsWith('WX.')) return true;
    if (/^(om_|era5_)/.test(r.source_id) && r.data_type === 'OBS') return false;
    if (r.source_id !== 'jma_osaka_temp_live') return true;
    const p = r.payload;
    return (
      ['WX.01', 'WX.02'].includes(r.metric_id) &&
      r.data_type === 'OBS' &&
      r.location_id === 'jma-osaka-47772' &&
      p?.canonical_unit === '℃' &&
      typeof p.value_numeric === 'number' &&
      Number.isFinite(p.value_numeric) &&
      p.value_numeric >= -90 &&
      p.value_numeric <= 65 &&
      p.extra?.station_number === '47772' &&
      [4, 5, 8].includes(p.extra?.jma_quality) &&
      typeof p.extra?.day_complete === 'boolean' &&
      typeof p.source_url === 'string' &&
      p.source_url.startsWith('https://www.data.jma.go.jp/stats/')
    );
  }
  function partialRecord(r) {
    let c = r?.payload.coverage;
    return (
      r?.payload.extra?.day_complete === false ||
      (r?.source_id === 'jma_osaka_temp_live' && r?.payload.extra?.jma_quality !== 8) ||
      r?.payload.extra?.not_complete_daily_total === true ||
      c?.complete_time_window === false ||
      (Number.isFinite(c?.valid_hours) &&
        Number.isFinite(c?.expected) &&
        c.valid_hours < c.expected) ||
      (Number.isFinite(c?.expected_samples) &&
        Number.isFinite(c?.valid_samples) &&
        c.valid_samples < c.expected_samples)
    );
  }
  function deltaText(n) {
    if (n === 0) return '0';
    let a = Math.abs(n),
      s =
        a >= 0.001
          ? Number(a.toFixed(4)).toLocaleString('ja-JP', { maximumFractionDigits: 4 })
          : a.toExponential(3);
    return (n > 0 ? '+' : '−') + s;
  }
  function changeResult(r, b) {
    if (!numeric(r) || !numeric(b))
      return { text: '-', note: '数値比較不可（欠測・文字・該当なし）' };
    if (comparisonKey(r) !== comparisonKey(b)) return { text: '-', note: '系列不一致' };
    if (partialRecord(r) || partialRecord(b))
      return { text: '-', note: '暫定・不完全な集計は比較しません' };
    let p = r.payload,
      u = p.canonical_unit || '',
      name = metricMap.get(r.metric_id)?.name || '',
      v = p.value_numeric,
      base = b.payload.value_numeric,
      d = v - base;
    if (
      ['JST', 'WMO', 'class', 'G', 'S', 'R', '震度', '節気', '地名'].includes(u) ||
      (!u && /コード|等級|区分/.test(name))
    )
      return { text: '-', note: '分類・時刻は増減判定対象外' };
    if (u === '°' && /風向|波向|方位|黄経|方向/.test(name)) {
      d = ((((d + 180) % 360) + 360) % 360) - 180;
      return { text: deltaText(d) + '°', note: '最短角度差（増減・急変色なし）' };
    }
    let percent =
      base > 0 &&
      v >= 0 &&
      !['℃', 'K', '%', 'pt', '°', 'hPa', 'Kp'].includes(u) &&
      !/平年差|偏差|収支|較差|渦度|増加量/.test(name)
        ? (d / base) * 100
        : null;
    const largePercent = percent !== null && Math.abs(percent) >= 1000;
    let relative = base !== 0 ? Math.abs(d / base) * 100 : null;
    let threshold = { '℃': 3, K: 3, '%': 10, hPa: 5, '°': 15, Kp: 2 }[u];
    if ((u === '%' && /利回り|金利/.test(name)) || u === 'pt') threshold = 0.25;
    let sharp =
      threshold !== undefined ? Math.abs(d) >= threshold : relative !== null && relative >= 10;
    let arrow = d > 0 ? '↑' : d < 0 ? '↓' : '→';
    let text =
      arrow +
      ' ' +
      deltaText(d) +
      (u === '%' ? ' pt' : u ? ' ' + u : '') +
      (percent !== null && !largePercent ? ' (' + deltaText(percent) + '%)' : '');
    return {
      text,
      relativeLabel: largePercent
        ? '増減率 ' +
          (percent > 0 ? '+' : '') +
          percent.toLocaleString('ja-JP', { maximumFractionDigits: 1 }) +
          '%（約' +
          (v / base).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) +
          '倍・基準が現在値に比べ小さい）'
        : '',
      sharp: sharp && d !== 0,
      direction: d > 0 ? 'up' : d < 0 ? 'down' : 'flat',
      severity:
        sharp && d !== 0 ? (threshold !== undefined ? Math.abs(d) / threshold : relative / 10) : 0,
      note:
        (r.metric_id === 'AIR.07' && r.data_type === 'FCST'
          ? '予報値同士の変動（実測ではない）。'
          : '') +
        (threshold !== undefined
          ? '急変目安：絶対差 ' + threshold + (u === '%' ? 'ポイント' : u)
          : '急変目安：基準値の絶対値に対して10%以上（基準0は判定外・参考ルール）'),
    };
  }
  function savedCoverage(metrics, selectedIds, recentIds, checkedIds) {
    let selected = 0,
      available = 0,
      unchecked = 0;
    for (const metric of metrics) {
      if (selectedIds.has(metric.id)) {
        selected++;
        available++;
      } else if (recentIds.has(metric.id)) {
        available++;
      } else if (metric.supported && !checkedIds.has(metric.id)) {
        unchecked++;
      }
    }
    return { selected, available, unchecked, total: metrics.length };
  }
  return {
    savedCoverage,
    today,
    shift,
    fmt,
    validDate,
    displayValue,
    referenceDateLabel,
    latestSeries,
    observationFirst,
    comparisonOffsets,
    numeric,
    comparisonKey,
    latestByKey,
    latestPastNumeric,
    latestPastReference,
    priorPeriod,
    compareDates,
    partialRecord,
    validWeatherProvenance,
    deltaText,
    changeResult,
  };
}
  const {
    savedCoverage,
    today,
    shift,
    fmt,
    validDate,
    displayValue,
    referenceDateLabel,
    latestSeries,
    observationFirst,
    comparisonOffsets,
    numeric,
    comparisonKey,
    latestByKey,
    latestPastNumeric,
    latestPastReference,
    priorPeriod,
    compareDates,
    partialRecord,
    validWeatherProvenance,
    deltaText,
    changeResult,
  } = createObservationStatistics(metricMap, periodicIds);
  sources.jma_tide_obs522 = [
    '気象庁 大阪潮汐観測資料速報値',
    'https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/genbo.php?stn=OS',
  ];
  sources.jma_kii_sst = [
    '気象庁 紀伊水道・海面水温解析から算出した平年差',
    'https://www.data.jma.go.jp/kaiyou/data/db/kaikyo/series/engan/engan511.html',
  ];
  sources.osaka_pref_sea_water = [
    '大阪府 大阪湾水質調査速報（採水日・層別）',
    'https://www.pref.osaka.lg.jp/o120070/kankyohozen/osaka-wan/sokuho_sea_r8.html',
  ];
  sources.pacioos_ww3_kii = [
    'PacIOOS WAVEWATCH III 紀伊水道モデル',
    'https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.html',
  ];
  const marineSamplingIds = new Set(['SEA.17', 'SEA.20']);
  let marineSamplingReference = [],
    marineSamplingChecked = new Set(),
    marineSamplingFailed = new Set();
  const upperStations = {
    47401: ['北海道', '稚内'],
    47412: ['北海道', '札幌'],
    47418: ['北海道', '釧路'],
    47582: ['東北', '秋田'],
    47600: ['中部', '輪島'],
    47646: ['関東', '館野（つくば）'],
    47678: ['関東', '八丈島'],
    47741: ['中国', '松江'],
    47778: ['近畿', '潮岬'],
    47807: ['九州・沖縄', '福岡'],
    47827: ['九州・沖縄', '鹿児島'],
    47909: ['九州・沖縄', '名瀬／本茶峠'],
    47918: ['九州・沖縄', '石垣島'],
    47945: ['九州・沖縄', '南大東島'],
    47971: ['関東', '父島'],
    47991: ['関東', '南鳥島'],
  };
  let upperStation = '47778';
  let upperStationOpen = false;
  const upperStationCache = new Map();
  const upperGapSources = {
    'UP.21': ['om_ecmwf_vertical', 'FCST', 'm/s'],
    'UP.28': ['noaa_igra_derived', 'DERIVED', 'm'],
    'UP.29': ['noaa_igra_derived', 'DERIVED', 'm'],
  };
  let upperGapReference = [],
    upperGapChecked = new Set(),
    upperGapFailed = new Set();
  const marinePeakIds = new Set(['SEA.26', 'SEA.27']);
  let marineFutureReference = [],
    marineFutureChecked = new Set();
  const laggedMetrics = new Set([
    'SEA.17',
    'SEA.20',
    'SEA.08',
    'SEA.09',
    'SEA.16',
    'SW.01',
    'SW.02',
    'SW.05',
    'FIN.07',
    'FIN.08',
    'FIN.09',
    'FIN.10',
    'FIN.23',
    'FIN.11',
    'FIN.12',
    'FIN.14',
    'FIN.15',
    'FIN.16',
    'SW.14',
    'WX.05',
    'WX.06',
    'BIO.08',
    'BIO.09',
    'EQ.15',
    'FIN.20',
    'FIN.21',
  ]);
  for (const id of [
    'FIN.71',
    'FIN.72',
    'FIN.73',
    'FIN.74',
    'FIN.75',
    'FIN.76',
    'FIN.77',
    'FIN.78',
    'FIN.79',
    'FIN.80',
    'FIN.81',
    'FIN.82',
    'FIN.83',
    'FIN.84',
    'FIN.85',
    'FIN.86',
    'FIN.87',
    'FIN.88',
    'FIN.89',
    'FIN.90',
    'FIN.91',
    'FIN.92',
    'FIN.93',
    'FIN.94',
    'FIN.95',
    'FIN.96',
    'FIN.97',
    'FIN.98',
    'FIN.99',
    'FIN.100',
    'FIN.101',
    'SW.33',
    'SW.34',
    'SW.35',
    'SW.36',
    'SW.37',
    'SW.38',
    'SW.39',
    'SW.40',
    'SW.41',
    'EQ.26',
    'EQ.27',
    'EQ.28',
    'EQ.29',
    'EQ.30',
    'EQ.31',
    'EQ.32',
    'EQ.33',
    'EQ.34',
    'EQ.35',
    'EQ.36',
    'EQ.37',
    'EQ.38',
    'EQ.39',
    'EQ.40',
    'EQ.41',
    'EQ.42',
    'EQ.43',
    'EQ.44',
    'EQ.45',
    'EQ.46',
    'EQ.47',
    'EQ.48',
    'EQ.49',
    'CLM.01',
    'CLM.02',
    'CLM.03',
    'CLM.04',
  ])
    laggedMetrics.add(id);
  let recentChecked = new Set();
  let periodReference = [],
    periodStatus = '期間統計：未読込（必要時取得）',
    recentReference = [],
    referenceStatus = '',
    current = [],
    currentDate = '',
    runs = [],
    sourceLogState = 'loading',
    sourceHistory = new Map(),
    jobs = [],
    token = 0,
    tab = 'diary',
    lastFresh = null,
    fromCache = false;
  /* Public observations repository. Owns Supabase requests and local cache. */
function createObservationRepository() {
  let dbPromise;
  const publicRunCodes = new Set([
    'TIMEOUT',
    'NETWORK_ERROR',
    'INVALID_DATA',
    'COLLECTION_ERROR',
    'PARTIAL_COVERAGE',
  ]);
  function sanitizeRunErrors(rows) {
    if (!Array.isArray(rows)) return rows;
    let changed = false;
    const sanitized = rows.map((row) => {
      const error = row?.error;
      if (
        error == null ||
        publicRunCodes.has(error) ||
        (typeof error === 'string' && error.length === 8 && /^HTTP_[1-5][0-9]{2}$/.test(error))
      )
        return row;
      changed = true;
      return {
        ...row,
        error: row.status === 'partial' ? 'PARTIAL_COVERAGE' : 'COLLECTION_ERROR',
      };
    });
    return changed ? sanitized : rows;
  }
  function sanitizeCachedDay(item) {
    const runs = sanitizeRunErrors(item?.runs);
    return runs === item?.runs ? item : { ...item, runs };
  }
  function cfg() {
    try {
      let c = JSON.parse(localStorage.getItem('techStudyPortal.v2.config') || 'null');
      if (!c || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(c.url) || typeof c.key !== 'string')
        return null;
      if (!/^sb_publishable_[\w-]+$/.test(c.key)) {
        let part = c.key.split('.')[1];
        if (!part || JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))).role !== 'anon')
          return null;
      }
      return { root: c.url.replace(/\/$/, ''), key: c.key };
    } catch (_) {
      return null;
    }
  }
  // Limit public read concurrency; shared in-flight requests never retain credentials after completion.
  const MAX_ACTIVE = 4;
  let active = 0;
  const waiting = [];
  const pending = new Map();
  function drain() {
    while (active < MAX_ACTIVE && waiting.length) {
      const task = waiting.shift();
      active++;
      task
        .run()
        .then(task.resolve, task.reject)
        .finally(() => {
          active--;
          drain();
        });
    }
  }
  function scheduled(run) {
    return new Promise((resolve, reject) => {
      waiting.push({ run, resolve, reject });
      drain();
    });
  }
  async function readOnce(table, params, c, signal) {
    if (!c) throw Error('既存Supabaseの接続設定が必要です');
    let h = { apikey: c.key, Accept: 'application/json' };
    if (c.key.split('.').length === 3) h.Authorization = 'Bearer ' + c.key;
    if (signal?.aborted) throw signal.reason;
    const ctl = new AbortController();
    const abort = () => ctl.abort();
    const timer = setTimeout(abort, 12000);
    try {
      signal?.addEventListener('abort', abort, { once: true });
      let r = await fetch(c.root + '/rest/v1/' + table + '?' + new URLSearchParams(params), {
        headers: h,
        signal: ctl.signal,
        cache: 'no-store',
      });
      if (!r.ok) {
        const error = Error('世界観測DB未導入または接続失敗（HTTP ' + r.status + '）');
        error.status = r.status;
        error.retryAfter = r.headers?.get('Retry-After');
        throw error;
      }
      let j = await r.json();
      if (ctl.signal.aborted) throw ctl.signal.reason;
      if (!Array.isArray(j)) throw Error('応答形式不正');
      return table === 'world500_runs' ? sanitizeRunErrors(j) : j;
    } finally {
      signal?.removeEventListener('abort', abort);
      clearTimeout(timer);
    }
  }
  function retryDelay(error) {
    if (error.retryAfter === undefined || ![429, 502, 503, 504].includes(error.status)) return null;
    if (error.retryAfter == null || error.retryAfter === '') return 400;
    const raw = String(error.retryAfter).trim();
    const delay = /^\d+$/.test(raw) ? Number(raw) * 1000 : Date.parse(raw) - Date.now();
    // Respect longer provider backoffs by surfacing the error, not retrying early.
    if (!Number.isFinite(delay) || delay > 2000) return null;
    return Math.max(400, delay);
  }
  async function readWithRetry(table, params, c) {
    try {
      return await scheduled(() => readOnce(table, params, c));
    } catch (error) {
      const delay = retryDelay(error);
      if (delay === null) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return scheduled(() => readOnce(table, params, c));
    }
  }
  async function req(table, params, c, signal) {
    if (signal) return readOnce(table, params, c, signal);
    return sharedRead(table, params, c, readWithRetry);
  }
  // Pages keep their single-attempt policy, separate from retryable reads.
  async function sharedRead(table, params, c, read) {
    if (!c) throw Error('既存Supabaseの接続設定が必要です');
    const query = new URLSearchParams(params);
    query.sort();
    const key = JSON.stringify([read === readOnce, c.root, c.key, table, query.toString()]);
    let request = pending.get(key);
    if (!request) {
      request = read(table, query, c);
      pending.set(key, request);
      const clear = () => {
        if (pending.get(key) === request) pending.delete(key);
      };
      request.then(clear, clear);
    }
    return JSON.parse(JSON.stringify(await request));
  }
  async function allRows(table, params, c, max = 30000, { share = true } = {}) {
    if (!Number.isSafeInteger(max) || max < 1) throw Error('表示上限の設定不正');
    const page = (limit, offset) => {
      const query = { ...params, limit, offset };
      return share ? sharedRead(table, query, c, readOnce) : readOnce(table, query, c);
    };
    const out = [];
    while (out.length < max) {
      const limit = Math.min(500, max - out.length);
      const rows = await page(limit, out.length);
      if (rows.length > limit) throw Error('ページ応答件数不正');
      out.push(...rows);
      if (rows.length < limit) return out;
    }
    // Distinguish exactly max rows from truncation (including multiples of 500).
    const extra = await page(1, max);
    if (extra.length) throw Error('表示上限を超えました。期間を短くしてください。');
    return out;
  }
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const r = indexedDB.open('study-portal-world500-cache', 3);
        let blocked = false;
        r.onupgradeneeded = (event) => {
          const store = r.result.objectStoreNames.contains('days')
            ? r.transaction.objectStore('days')
            : r.result.createObjectStore('days', { keyPath: 'key' });
          if (!store.indexNames.contains('cachedAt')) store.createIndex('cachedAt', 'cachedAt');
          if (event.oldVersion > 0) {
            const pending = store.openCursor();
            pending.onsuccess = () => {
              const cursor = pending.result;
              if (!cursor) return;
              const item = cursor.value;
              const sanitized = sanitizeCachedDay(item);
              if (sanitized !== item) cursor.update(sanitized);
              cursor.continue();
            };
          }
        };
        r.onblocked = () => {
          blocked = true;
          reject(Error('Observation cache upgrade blocked'));
        };
        r.onsuccess = () => {
          const connection = r.result;
          if (blocked) {
            connection.close();
            return;
          }
          connection.onversionchange = () => {
            connection.close();
            dbPromise = undefined;
          };
          resolve(connection);
        };
        r.onerror = () => reject(r.error);
      }).catch((error) => {
        dbPromise = undefined;
        throw error;
      });
    }
    return dbPromise;
  }
  async function cacheGet(key) {
    try {
      let d = await db();
      return await new Promise((resolve, reject) => {
        let r = d.transaction('days').objectStore('days').get(key);
        r.onsuccess = () => resolve(sanitizeCachedDay(r.result));
        r.onerror = () => reject(r.error);
      });
    } catch (_) {
      return null;
    }
  }
  async function cachePut(item) {
    try {
      let d = await db();
      await new Promise((resolve, reject) => {
        let t = d.transaction('days', 'readwrite'),
          s = t.objectStore('days');
        s.put(sanitizeCachedDay(item));
        // Indexed keys only: never deserialize every cached observation to prune.
        const r = s.index('cachedAt').openKeyCursor(null, 'prev');
        let skipped = false;
        r.onsuccess = () => {
          const cursor = r.result;
          if (!cursor) return;
          if (!skipped) {
            skipped = true;
            cursor.advance(30);
            return;
          }
          s.delete(cursor.primaryKey);
          cursor.continue();
        };
        t.oncomplete = resolve;
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      });
    } catch (_) {
      /* public cache only; personal data unaffected */
    }
  }
  return { cfg, req, allRows, cacheGet, cachePut };
}

/* Share automatic observation loads without changing their observation timestamps. */
function createObservationLoadGate(now = Date.now) {
  const ttl = 5 * 60 * 1000;
  let active = null;
  function run(key, task, force = false) {
    if (active?.key === key) {
      if (active.pending) return active.promise;
      if (!force && active.success && now() - active.started < ttl) return active.promise;
    }
    const entry = { key, started: now(), pending: true, success: false, promise: null };
    active = entry;
    entry.promise = Promise.resolve()
      .then(() => (active === entry ? task() : false))
      .then((success) => {
        entry.success = success === true;
        return success;
      })
      .finally(() => {
        entry.pending = false;
      });
    return entry.promise;
  }
  return { run };
}

/* Short-lived, bounded historical snapshots. Never persist credentials or extend timestamps. */
function createHistoricalOverviewCache(now = Date.now) {
  const entries = new Map();
  const ttl = 120000;
  const retention = 30 * 60 * 1000;
  let scope = null;
  let epoch = 0;
  let rows = 0;
  function clear() {
    entries.clear();
    rows = 0;
    epoch++;
  }
  function useConnection(c) {
    const next = JSON.stringify([c?.root, c?.key]);
    if (next !== scope) {
      clear();
      scope = next;
    }
  }
  function remove(key) {
    const entry = entries.get(key);
    if (!entry) return;
    rows -= entry.value.rows.length;
    entries.delete(key);
  }
  async function read(date, c, preferred, task, historical) {
    useConnection(c);
    if (!c || !historical) return task();
    const key = JSON.stringify([date, [...preferred].sort(([a], [b]) => a.localeCompare(b))]);
    const started = now();
    for (const [k, entry] of entries) {
      if (started < entry.started || started - entry.started >= retention) remove(k);
    }
    const existing = entries.get(key);
    if (existing && started - existing.started < ttl) {
      entries.delete(key);
      entries.set(key, existing);
      return { ...existing.value, reused: true };
    }
    const generation = epoch;
    const value = await task(existing?.value);
    if (generation !== epoch || now() - started >= ttl || value.rows.length > 8000) return value;
    const current = entries.get(key);
    if (current && current.started > started) return value;
    remove(key);
    entries.set(key, { started, value });
    rows += value.rows.length;
    while (entries.size > 8 || rows > 8000) remove(entries.keys().next().value);
    return value;
  }
  return { read, clear, useConnection };
}

/* Compare complete revision manifests; never treat a failed scan as an empty result. */
async function fetchHistoricalDelta(previous, readIndex, readChanged, full) {
  function index(rows) {
    const result = new Map();
    for (const row of rows) {
      if (
        typeof row.record_id !== 'string' ||
        !row.record_id ||
        !Number.isInteger(row.revision) ||
        row.revision < 1 ||
        typeof row.fetched_at !== 'string' ||
        !row.fetched_at ||
        result.has(row.record_id)
      )
        throw Error('Invalid observation revision manifest');
      result.set(row.record_id, row);
    }
    return result;
  }
  function same(a, b) {
    return a && b && a.revision === b.revision && a.fetched_at === b.fetched_at;
  }
  try {
    const old = index(previous);
    const manifest = index(await readIndex());
    const changed = [...manifest.keys()].filter((id) => !same(old.get(id), manifest.get(id)));
    if (changed.length > manifest.size / 2) throw Error('Full refresh more appropriate');
    const updates = index(changed.length ? await readChanged(changed) : []);
    if (
      updates.size !== changed.length ||
      changed.some((id) => !same(updates.get(id), manifest.get(id)))
    )
      throw Error('Changed observations do not match manifest');
    const confirmed = index(await readIndex());
    if (
      confirmed.size !== manifest.size ||
      [...manifest].some(([id, row]) => !same(row, confirmed.get(id)))
    )
      throw Error('Observation manifest changed during refresh');
    return [...manifest.keys()].map((id) => updates.get(id) || old.get(id));
  } catch (_) {
    // A complete ordinary read is the existing recovery path; its errors propagate.
    return full();
  }
}

/* A generation owns one optional request. Reset never accepts an old completion. */
function createObservationDemand() {
  let active = null;
  function reset() {
    active = null;
  }
  function run(key, task) {
    if (active?.key === key) return active.promise;
    const entry = { key, promise: null };
    active = entry;
    entry.promise = Promise.resolve()
      .then(() => (active === entry ? task(() => active === entry) : false))
      .then((ok) => {
        if (active !== entry) return false;
        if (ok !== true) active = null;
        return ok === true;
      })
      .catch(() => {
        if (active === entry) active = null;
        return false;
      });
    return entry.promise;
  }
  return { run, reset };
}

/* Completed historical graph queries can satisfy a narrower encyclopedia history query. */
function createSharedObservationHistory(now = Date.now) {
  let scope = null;
  let epoch = 0;
  let entries = [];
  function clear() {
    epoch++;
    entries = [];
  }
  function use(c) {
    const key = JSON.stringify([c?.root, c?.key]);
    if (key !== scope) {
      clear();
      scope = key;
    }
    return epoch;
  }
  function prune() {
    const time = now();
    entries = entries.filter((e) => time >= e.at && time - e.at < 60000);
  }
  function remember(ticket, q, rows) {
    if (ticket !== epoch || !rows.length || rows.length >= 5000) return;
    const ids = new Set();
    for (const r of rows) {
      if (
        !r ||
        typeof r.record_id !== 'string' ||
        !r.record_id ||
        ids.has(r.record_id) ||
        !q.metrics.includes(r.metric_id) ||
        !q.locations.includes(r.location_id) ||
        (q.kind !== 'AUTO' && r.data_type !== q.kind) ||
        typeof r.source_id !== 'string' ||
        typeof r.local_date !== 'string' ||
        r.local_date < q.start ||
        r.local_date > q.end ||
        !r.payload
      )
        return;
      ids.add(r.record_id);
    }
    prune();
    entries.unshift({ q, rows, at: now() });
    while (entries.length > 4 || entries.reduce((n, e) => n + e.rows.length, 0) > 8000)
      entries.pop();
  }
  function find(c, q) {
    use(c);
    prune();
    const entry = entries.find(
      (e) =>
        e.q.start <= q.start &&
        e.q.end >= q.end &&
        e.q.metrics.includes(q.metric) &&
        e.q.locations.includes(q.location) &&
        (e.q.kind === 'AUTO' || e.q.kind === q.kind),
    );
    if (!entry) return null;
    return entry.rows.filter(
      (r) =>
        r.metric_id === q.metric &&
        r.location_id === q.location &&
        r.source_id === q.source &&
        r.data_type === q.kind &&
        r.local_date >= q.start &&
        r.local_date <= q.end,
    );
  }
  return { use, clear, remember, find };
}
  /* N10-UI01: reusable chart detail bottom sheet. Opt-in; no data or storage changes. */
(function (global) {
  'use strict';
  const STYLE_ID = 'nexus-chart-sheet-style';
  function installStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
.nexus-chart-sheet-backdrop{position:fixed;inset:0;z-index:10900;background:rgba(12,24,35,.45)}
.nexus-chart-sheet{position:fixed;bottom:0;left:0;right:0;z-index:10901;max-height:88dvh;overflow:auto;overscroll-behavior:contain;background:Canvas;color:CanvasText;border-radius:20px 20px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.2);padding:16px max(16px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.nexus-chart-sheet-header{display:flex;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:-16px;background:Canvas;padding:8px 0 12px;z-index:1;border-bottom:1px solid #ddd}
.nexus-chart-sheet-close{min-width:44px;min-height:44px;border:1px solid #bbc7d2;border-radius:10px;background:Canvas;color:CanvasText;font-size:22px;cursor:pointer}
.nexus-chart-sheet-body{padding-top:16px;min-width:0}
.nexus-chart-sheet-body .world500-chart-actions{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.nexus-chart-sheet-body .world500-chart-actions button{min-height:40px}
.nexus-chart-sheet-body details{margin:10px 0}
.nexus-chart-sheet-body summary{cursor:pointer}
.nexus-chart-sheet-body .world500-card-controls{display:grid;gap:8px;min-width:0}
.nexus-chart-sheet-body .world500-select-field{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;margin:8px 0}
.nexus-chart-sheet-body .world500-select-field select{width:100%;min-width:0}
.nexus-chart-sheet-body .world500-advanced-controls{display:flex;flex-wrap:wrap;gap:8px}
@media(min-width:800px){.nexus-chart-sheet{left:50%;right:auto;transform:translateX(-50%);width:min(720px,92vw)}}
@media(prefers-reduced-motion:no-preference){.nexus-chart-sheet{animation:nexus-sheet-in .2s ease-out}@keyframes nexus-sheet-in{from{translate:0 30px;opacity:.7}to{translate:0 0;opacity:1}}}
`;
    document.head.append(style);
  }
  function createChartBottomSheet() {
    let overlay = null;
    let sheet = null;
    let previousFocus = null;
    let onKeydown = null;
    let restoreContent = null;
    function close() {
      if (!sheet) return;
      document.removeEventListener('keydown', onKeydown);
      overlay.remove();
      sheet.remove();
      overlay = sheet = null;
      restoreContent?.();
      restoreContent = null;
      if (previousFocus?.isConnected) previousFocus.focus();
      previousFocus = null;
    }
    function open({ title = 'グラフの詳細', content, trigger, onClose, host } = {}) {
      close();
      installStyles();
      previousFocus = trigger || document.activeElement;
      restoreContent = onClose;
      overlay = document.createElement('div');
      overlay.className = 'nexus-chart-sheet-backdrop';
      overlay.addEventListener('click', close);
      sheet = document.createElement('section');
      sheet.className = 'nexus-chart-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      const headingId = 'nexus-chart-sheet-heading';
      sheet.setAttribute('aria-labelledby', headingId);
      const header = document.createElement('div');
      header.className = 'nexus-chart-sheet-header';
      const heading = document.createElement('strong');
      heading.id = headingId;
      heading.textContent = title;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nexus-chart-sheet-close';
      button.setAttribute('aria-label', '詳細を閉じる');
      button.textContent = '×';
      button.addEventListener('click', close);
      header.append(heading, button);
      const body = document.createElement('div');
      body.className = 'nexus-chart-sheet-body';
      if (content instanceof Node) body.append(content);
      else if (typeof content === 'string') body.textContent = content;
      sheet.append(header, body);
      (host || document.fullscreenElement || document.body).append(overlay, sheet);
      onKeydown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
        if (event.key !== 'Tab') return;
        const focusable = Array.from(
          sheet.querySelectorAll(
            'button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.disabled && el.getClientRects().length);
        if (!focusable.length) {
          event.preventDefault();
          button.focus();
          return;
        }
        const first = focusable[0],
          last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };
      document.addEventListener('keydown', onKeydown);
      button.focus();
      return { body, close };
    }
    return { open, close, isOpen: () => Boolean(sheet) };
  }
  global.NexusChartBottomSheet = { create: createChartBottomSheet };
})(window);
  /* Operate on aligned, finite samples; callers decide eligibility and minimum coverage. */
function centerScaledSamples(values) {
  const scale = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0) || 1;
  const origin = values[0];
  // Subtract the common offset before scaling: rounding near 1 can otherwise
  // erase the mean or distort the variance of representably distinct readings.
  const shifted = values.map((value) => {
    const delta = value - origin;
    return Number.isFinite(delta) ? delta / scale : value / scale - origin / scale;
  });
  const mean = shifted.reduce((sum, value) => sum + value, 0) / values.length;
  return shifted.map((value) => value - mean);
}

function sampleDot(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

function centeredPearson(a, b) {
  const denom = Math.sqrt(sampleDot(a, a)) * Math.sqrt(sampleDot(b, b));
  return denom > 0 ? Math.max(-1, Math.min(1, sampleDot(a, b) / denom)) : null;
}
/* Shared daily-analysis input contract. Source eligibility is verified by the caller. */
function prepareScienceDailyInput(series, start, end) {
  function day(date) {
    const number = utcDayNumber(date);
    if (!Number.isFinite(number)) throw new RangeError('invalid date');
    return number;
  }
  const first = day(start);
  const last = day(end);
  if (last < first || last - first >= 8192) throw new RangeError('invalid period');
  if (!Array.isArray(series) || series.length < 1 || series.length > 12) {
    throw new RangeError('invalid series count');
  }
  const ids = new Set();
  let seriesKind = null;
  const expectedDays = last - first + 1;
  const prepared = series.map((s) => {
    for (const key of ['id', 'unit', 'location', 'source', 'aggregation', 'kind']) {
      if (typeof s[key] !== 'string' || !s[key].trim()) throw new TypeError('missing ' + key);
    }
    if (seriesKind === null) seriesKind = s.kind;
    if (s.kind !== seriesKind) throw new TypeError('mixed series kinds');
    if (ids.has(s.id)) throw new TypeError('duplicate series id');
    ids.add(s.id);
    if (s.aggregation !== 'daily') throw new TypeError('daily aggregation required');
    const seen = new Set();
    const values = new Map();
    for (const record of s.records) {
      const t = day(record.date);
      if (t < first || t > last) continue;
      if (record.kind !== undefined && record.kind !== s.kind) {
        throw new TypeError('record kind differs from series kind');
      }
      if (seen.has(t)) throw new TypeError('duplicate date');
      seen.add(t);
      if (record.quality === 'valid' && Number.isFinite(record.value)) {
        values.set(t, record.value);
      }
    }
    return {
      id: s.id,
      unit: s.unit,
      location: s.location,
      source: s.source,
      aggregation: s.aggregation,
      kind: s.kind,
      values,
      suppliedDays: seen.size,
      validDays: values.size,
      coverage: values.size / expectedDays,
    };
  });
  const dates = [];
  const rows = [];
  for (let t = first; t <= last; t++) {
    if (!prepared.every((s) => s.values.has(t))) continue;
    dates.push(new Date(t * UTC_DAY_MS).toISOString().slice(0, 10));
    rows.push(prepared.map((s) => s.values.get(t)));
  }
  const metadata = prepared.map(({ values, ...info }) => info);
  const dailySeries = prepared.map((s) => {
    const entries = Array.from(s.values, ([t, value]) => {
      return [new Date(t * UTC_DAY_MS).toISOString().slice(0, 10), value];
    });
    return entries.sort((a, b) => a[0].localeCompare(b[0]));
  });
  return {
    schema: 'nexus.daily-analysis.v1',
    start,
    end,
    expectedDays,
    metadata,
    dailySeries,
    dates,
    rows,
    completeDays: rows.length,
    completeCoverage: rows.length / expectedDays,
    contiguous: rows.length === expectedDays,
  };
}
/* Explicit dependency injection; no implicit loading or statistical inference. */
function createScienceAnalysisEngine({ prepare, methods }) {
  if (typeof prepare !== 'function') throw new TypeError('input adapter required');
  const registry = new Map();
  for (const method of methods) {
    if (
      typeof method.id !== 'string' ||
      !method.id ||
      registry.has(method.id) ||
      typeof method.revision !== 'string' ||
      !method.revision ||
      typeof method.run !== 'function' ||
      !Number.isInteger(method.minSeries) ||
      !Number.isInteger(method.maxSeries) ||
      method.minSeries < 1 ||
      method.maxSeries > 12 ||
      method.minSeries > method.maxSeries ||
      !Number.isInteger(method.minDays) ||
      method.minDays < 1 ||
      !Number.isFinite(method.minCoverage) ||
      method.minCoverage < 0 ||
      method.minCoverage > 1
    ) {
      throw new TypeError('invalid method registration');
    }
    registry.set(method.id, Object.freeze({ ...method }));
  }
  async function run({ methodId, series, start, end, parameters = {} }) {
    const method = registry.get(methodId);
    const base = { schema: 'nexus.analysis-result.v1', methodId };
    if (!method) return { ...base, status: 'unavailable', result: null };
    const info = { ...base, revision: method.revision, start, end };
    if (!Array.isArray(series)) return { ...info, status: 'invalid_input', result: null };
    if (series.length < method.minSeries || series.length > method.maxSeries) {
      return { ...info, status: 'invalid_series_count', result: null };
    }
    let input;
    try {
      input = prepare(series, start, end);
    } catch (error) {
      if (error?.name !== 'TypeError' && error?.name !== 'RangeError') throw error;
      return { ...info, status: 'invalid_input', result: null };
    }
    if (
      !input ||
      !Number.isInteger(input.expectedDays) ||
      input.expectedDays < 1 ||
      !Number.isInteger(input.completeDays) ||
      input.completeDays < 0 ||
      input.completeDays > input.expectedDays ||
      input.completeCoverage !== input.completeDays / input.expectedDays ||
      input.contiguous !== (input.completeDays === input.expectedDays) ||
      !Array.isArray(input.metadata)
    ) {
      return { ...info, status: 'invalid_input_quality', result: null };
    }
    const quality = {
      expectedDays: input.expectedDays,
      completeDays: input.completeDays,
      completeCoverage: input.completeCoverage,
      contiguous: input.contiguous,
      metadata: input.metadata,
    };
    const response = { ...info, quality, parameters };
    if (
      input.completeDays < method.minDays ||
      input.completeCoverage < method.minCoverage ||
      (method.requiresContiguous && !input.contiguous)
    ) {
      return { ...response, status: 'insufficient_data', result: null };
    }
    const result = await method.run(input, parameters);
    if (!result || typeof result.status !== 'string') {
      throw new TypeError('method must return explicit status');
    }
    return {
      ...response,
      status: result.status,
      result,
      warnings: ['exploratory_only', 'causality_not_established'],
    };
  }
  return { run, availableMethods: () => [...registry.keys()] };
}
/* Explicit adapters for the independently developed research methods. */
function createScienceMethodRegistry(dependencies) {
  const methods = [];
  const add = (id, minSeries, maxSeries, minDays, requiresContiguous, run) => {
    methods.push({
      id,
      revision: '1',
      minSeries,
      maxSeries,
      minDays,
      minCoverage: 0.8,
      requiresContiguous,
      run,
    });
  };
  const single = (input) => new Map(input.dailySeries[0]);
  const parameterObject = (parameters) =>
    parameters !== null && typeof parameters === 'object' && !Array.isArray(parameters);
  const integerInRange = (value, min, max) =>
    Number.isInteger(value) && value >= min && value <= max;
  const invalidParameters = () => ({ status: 'invalid_parameters' });
  if (typeof dependencies.partial === 'function') {
    add('partial-correlation', 3, 3, 10, false, (input) => {
      const rows = input.rows.map(([x, y, z]) => ({ x, y, z }));
      const result = dependencies.partial(rows);
      return { ...result, status: result.reason || 'descriptive_only' };
    });
  }
  if (typeof dependencies.autocorrelation === 'function') {
    add('autocorrelation', 1, 1, 10, false, (input, parameters) => {
      if (!parameterObject(parameters)) return invalidParameters();
      const maxLag = parameters.maxLag === undefined ? 30 : parameters.maxLag;
      if (!integerInRange(maxLag, 1, 366)) return invalidParameters();
      const values = single(input);
      const { start, end } = input;
      const result = dependencies.autocorrelation(values, start, end, maxLag);
      const available = result.profile.filter((point) => Number.isFinite(point.r)).length;
      let status = 'partial_result';
      if (available === 0) status = 'insufficient_data';
      else if (available === result.profile.length) status = 'descriptive_only';
      return { ...result, status };
    });
  }
  if (typeof dependencies.spectrum === 'function') {
    add('fft', 1, 1, 16, true, (input) => dependencies.spectrum(single(input)));
  }
  if (typeof dependencies.seasonal === 'function') {
    add('seasonal-decomposition', 1, 1, 6, true, (input, parameters) => {
      if (!parameterObject(parameters) || !integerInRange(parameters.period, 2, 366)) {
        return invalidParameters();
      }
      return dependencies.seasonal(single(input), parameters.period);
    });
  }
  if (typeof dependencies.regression === 'function') {
    add('multiple-regression', 2, 12, 10, false, (input) => {
      const count = input.metadata.length - 1;
      const rows = input.rows.map(([y, ...x]) => ({ y, x }));
      return dependencies.regression(rows, count, Math.max(10, count + 2));
    });
  }
  if (typeof dependencies.pca === 'function') {
    add('pca', 2, 12, 10, false, (input) => dependencies.pca(input.rows, input.metadata.length));
  }
  if (typeof dependencies.meanShift === 'function') {
    add('mean-shift', 1, 1, 20, true, (input, parameters) => {
      if (!parameterObject(parameters)) return invalidParameters();
      const minSegment = parameters.minSegment === undefined ? 10 : parameters.minSegment;
      if (!Number.isSafeInteger(minSegment) || minSegment < 2) return invalidParameters();
      const values = input.rows.map(([value]) => value);
      return dependencies.meanShift(values, minSegment);
    });
  }
  return methods;
}
/* Exploratory partial correlation on explicitly aligned, quality-screened triples. */
function sciencePartialCorrelation(rows, minPairs = 10) {
  if (!Number.isInteger(minPairs) || minPairs < 4) throw new RangeError('minPairs');
  const valid = rows.filter((p) => [p.x, p.y, p.z].every(Number.isFinite));
  const n = valid.length;
  const info = { n, excluded: rows.length - n, r: null, partial: null };
  if (n < minPairs) return { ...info, reason: 'insufficient_pairs' };
  const [x, y, z] = ['x', 'y', 'z'].map((key) =>
    centerScaledSamples(valid.map((point) => point[key])),
  );
  const r = centeredPearson(x, y);
  if (r === null || !(sampleDot(z, z) > 0)) return { ...info, r, reason: 'constant_series' };
  const residual = (a) => {
    const slope = sampleDot(a, z) / sampleDot(z, z);
    return a.map((v, i) => v - slope * z[i]);
  };
  const rx = residual(x);
  const ry = residual(y);
  const tolerance = 1e-12;
  if (
    sampleDot(rx, rx) <= tolerance * sampleDot(x, x) ||
    sampleDot(ry, ry) <= tolerance * sampleDot(y, y)
  ) {
    return { ...info, r, reason: 'near_collinear_control' };
  }
  return { ...info, r, partial: centeredPearson(rx, ry), reason: null };
}
/* Pairwise lag Pearson profile for daily scalar observations, not a classical ACF estimator. */
function scienceAutocorrelationProfile(values, start, end, maxLag = 30, minPairs = 10) {
  const first = utcDayNumber(start);
  const last = utcDayNumber(end);
  if (!Number.isFinite(first) || !Number.isFinite(last) || last < first) {
    throw new RangeError('invalid period');
  }
  if (!Number.isInteger(maxLag) || maxLag < 1 || maxLag > 366) {
    throw new RangeError('invalid maxLag');
  }
  if (!Number.isInteger(minPairs) || minPairs < 3) throw new RangeError('invalid minPairs');
  const span = last - first + 1;
  const observed = new Map();
  for (const [date, value] of values) {
    const t = utcDayNumber(date);
    if (Number.isFinite(value) && t >= first && t <= last) observed.set(t, value);
  }
  const profile = [];
  for (let lag = 1; lag <= Math.min(maxLag, span - 1); lag++) {
    const pairs = [];
    for (const [t, x] of observed) {
      if (observed.has(t + lag)) pairs.push([x, observed.get(t + lag)]);
    }
    const n = pairs.length;
    const expected = span - lag;
    const info = { lag, n, expected, coverage: n / expected, r: null };
    if (n < minPairs || info.coverage < 0.8) {
      profile.push({ ...info, status: 'insufficient_data' });
      continue;
    }
    const [x, y] = [0, 1].map((index) => centerScaledSamples(pairs.map((pair) => pair[index])));
    const r = centeredPearson(x, y);
    profile.push({ ...info, r, status: r === null ? 'constant_series' : 'descriptive_only' });
  }
  return { start, end, validDays: observed.size, expectedDays: span, profile };
}
/* Exploratory daily spectrum and additive seasonal decomposition. No imputation. */
function createSciencePeriodicAnalysis() {
  function daily(values) {
    const rows = [...values]
      .map(([date, value]) => {
        const day = utcDayNumber(date);
        if (!Number.isFinite(day)) throw new RangeError('invalid date');
        return { date, day, value };
      })
      .sort((a, b) => a.day - b.day);
    if (rows.some((p, i) => !Number.isFinite(p.value) || (i && p.day !== rows[i - 1].day + 1))) {
      return null;
    }
    return rows;
  }

  function spectrum(values) {
    const rows = daily(values);
    if (!rows) return { status: 'missing_or_nonconsecutive' };
    const n = rows.length;
    if (n < 16 || n > 8192) return { status: 'unsupported_length', n };
    if ((n & (n - 1)) !== 0) return { status: 'power_of_two_required', n };
    const real = centerScaledSamples(rows.map((p) => p.value));
    const energy = real.reduce((s, v) => s + v * v, 0);
    if (!(energy > 0)) return { status: 'constant_series', n };
    const imag = new Array(n).fill(0);
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      while (j & bit) {
        j ^= bit;
        bit >>= 1;
      }
      j ^= bit;
      if (i < j) [real[i], real[j]] = [real[j], real[i]];
    }
    for (let size = 2; size <= n; size *= 2) {
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < size / 2; k++) {
          const angle = (-2 * Math.PI * k) / size;
          const a = start + k;
          const b = a + size / 2;
          const r = real[b] * Math.cos(angle) - imag[b] * Math.sin(angle);
          const q = real[b] * Math.sin(angle) + imag[b] * Math.cos(angle);
          real[b] = real[a] - r;
          imag[b] = imag[a] - q;
          real[a] += r;
          imag[a] += q;
        }
      }
    }
    const bins = Array.from({ length: n / 2 }, (_, i) => {
      const k = i + 1;
      const weight = k === n / 2 ? 1 : 2;
      return {
        frequency: k / n,
        periodDays: n / k,
        powerFraction: (weight * (real[k] ** 2 + imag[k] ** 2)) / (n * energy),
      };
    });
    return { status: 'descriptive_only', n, resolution: 1 / n, bins };
  }

  function seasonal(values, period) {
    if (!Number.isInteger(period) || period < 2 || period > 366) {
      throw new RangeError('invalid period');
    }
    const rows = daily(values);
    if (!rows) return { status: 'missing_or_nonconsecutive' };
    if (rows.length < 3 * period) return { status: 'insufficient_cycles' };
    const n = rows.length;
    const half = Math.floor(period / 2);
    const trend = new Array(n).fill(null);
    for (let i = half; i < n - half; i++) {
      let sum = 0;
      for (let j = -half; j <= half; j++) {
        const weight = period % 2 === 0 && Math.abs(j) === half ? 0.5 : 1;
        sum += (rows[i + j].value / period) * weight;
      }
      trend[i] = sum;
    }
    const sums = new Array(period).fill(0);
    const counts = new Array(period).fill(0);
    for (let i = 0; i < n; i++) {
      if (trend[i] === null) continue;
      sums[i % period] += rows[i].value - trend[i];
      counts[i % period]++;
    }
    const raw = sums.map((v, i) => v / counts[i]);
    const center = raw.reduce((s, v) => s + v / period, 0);
    const factors = raw.map((v) => v - center);
    const points = rows.map((p, i) => ({
      date: p.date,
      observed: p.value,
      trend: trend[i],
      seasonal: factors[i % period],
      residual: trend[i] === null ? null : p.value - trend[i] - factors[i % period],
    }));
    if (
      points.some(
        (p) =>
          !Number.isFinite(p.seasonal) ||
          (p.trend !== null && (!Number.isFinite(p.trend) || !Number.isFinite(p.residual))),
      )
    ) {
      return { status: 'numeric_overflow' };
    }
    return { status: 'descriptive_only', period, points };
  }
  return { spectrum, seasonal };
}
/* Exploratory OLS on aligned, quality-screened complete cases. No causal inference. */
function scienceMultipleRegression(rows, predictorCount, minPairs = 10) {
  if (!Number.isInteger(predictorCount) || predictorCount < 1 || predictorCount > 12) {
    throw new RangeError('invalid predictor count');
  }
  if (!Number.isInteger(minPairs) || minPairs < predictorCount + 2) {
    throw new RangeError('invalid minimum sample count');
  }
  const valid = rows.filter(
    (r) =>
      Array.isArray(r.x) &&
      r.x.length === predictorCount &&
      r.x.every(Number.isFinite) &&
      Number.isFinite(r.y),
  );
  const n = valid.length;
  const info = { n, excluded: rows.length - n, predictorCount };
  if (n < minPairs) return { ...info, status: 'insufficient_samples' };
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  function standardize(values) {
    const centered = centerScaledSamples(values);
    const sd = Math.sqrt(dot(centered, centered) / n);
    return sd > 0 ? centered.map((v) => v / sd) : null;
  }
  const y = standardize(valid.map((r) => r.y));
  const columns = Array.from({ length: predictorCount }, (_, i) =>
    standardize(valid.map((r) => r.x[i])),
  );
  if (!y || columns.some((c) => c === null)) return { ...info, status: 'constant_series' };
  const q = [];
  const r = Array.from({ length: predictorCount }, () => new Array(predictorCount).fill(0));
  for (let j = 0; j < predictorCount; j++) {
    let v = [...columns[j]];
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j; i++) {
        const projection = dot(q[i], v);
        r[i][j] += projection;
        v = v.map((a, k) => a - projection * q[i][k]);
      }
    }
    const norm = Math.sqrt(dot(v, v));
    if (!(norm > 1e-8 * Math.sqrt(n))) return { ...info, status: 'near_collinear_predictors' };
    r[j][j] = norm;
    q.push(v.map((a) => a / norm));
  }
  const beta = new Array(predictorCount).fill(0);
  for (let i = predictorCount - 1; i >= 0; i--) {
    let value = dot(q[i], y);
    for (let j = i + 1; j < predictorCount; j++) value -= r[i][j] * beta[j];
    beta[i] = value / r[i][i];
  }
  const residuals = y.map((v, i) => v - columns.reduce((sum, c, j) => sum + c[i] * beta[j], 0));
  const sse = dot(residuals, residuals);
  const r2 = Math.max(0, Math.min(1, 1 - sse / dot(y, y)));
  const adjustedR2 = 1 - (1 - r2) * ((n - 1) / (n - predictorCount - 1));
  const rmseStandardized = Math.sqrt(sse / n);
  if (![...beta, r2, adjustedR2, rmseStandardized].every(Number.isFinite)) {
    return { ...info, status: 'numeric_failure' };
  }
  return {
    ...info,
    status: 'descriptive_only',
    standardizedCoefficients: beta,
    r2,
    adjustedR2,
    rmseStandardized,
  };
}
/* Exploratory standardized PCA and single mean-shift candidate. */
function createScienceStructureAnalysis() {
  function finiteDense(values) {
    for (let i = 0; i < values.length; i++) {
      if (!Object.hasOwn(values, i) || !Number.isFinite(values[i])) return false;
    }
    return true;
  }

  function pca(rows, dimensions) {
    if (!Number.isInteger(dimensions) || dimensions < 2 || dimensions > 12) {
      throw new RangeError('invalid dimensions');
    }
    const valid = rows.filter(
      (row) => Array.isArray(row) && row.length === dimensions && finiteDense(row),
    );
    const n = valid.length;
    const info = { n, excluded: rows.length - n };
    if (n < Math.max(10, dimensions + 1)) return { ...info, status: 'insufficient_samples' };
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    const columns = Array.from({ length: dimensions }, (_, j) => {
      const centered = centerScaledSamples(valid.map((row) => row[j]));
      const norm = Math.sqrt(dot(centered, centered));
      return norm > 0 ? centered.map((v) => v / norm) : null;
    });
    if (columns.some((c) => c === null)) return { ...info, status: 'constant_series' };
    const a = columns.map((x) => columns.map((y) => dot(x, y)));
    const v = Array.from({ length: dimensions }, (_, i) =>
      Array.from({ length: dimensions }, (_, j) => Number(i === j)),
    );
    let converged = false;
    for (let step = 0; step < 100 * dimensions ** 2; step++) {
      let p = 0;
      let q = 1;
      for (let i = 0; i < dimensions; i++) {
        for (let j = i + 1; j < dimensions; j++) {
          if (Math.abs(a[i][j]) > Math.abs(a[p][q])) [p, q] = [i, j];
        }
      }
      if (Math.abs(a[p][q]) < 1e-12) {
        converged = true;
        break;
      }
      const angle = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const pp = a[p][p];
      const qq = a[q][q];
      const pq = a[p][q];
      for (let k = 0; k < dimensions; k++) {
        if (k !== p && k !== q) {
          const kp = a[k][p];
          const kq = a[k][q];
          a[k][p] = a[p][k] = c * kp - s * kq;
          a[k][q] = a[q][k] = s * kp + c * kq;
        }
        const vp = v[k][p];
        const vq = v[k][q];
        v[k][p] = c * vp - s * vq;
        v[k][q] = s * vp + c * vq;
      }
      a[p][p] = c * c * pp - 2 * c * s * pq + s * s * qq;
      a[q][q] = s * s * pp + 2 * c * s * pq + c * c * qq;
      a[p][q] = a[q][p] = 0;
    }
    if (!converged) return { ...info, status: 'nonconvergence' };
    const components = a.map((row, j) => ({
      eigenvalue: Math.max(0, row[j]),
      explainedFraction: Math.max(0, row[j]) / dimensions,
      weights: v.map((r) => r[j]),
    }));
    components.sort((x, y) => y.eigenvalue - x.eigenvalue);
    return { ...info, status: 'descriptive_only', components };
  }

  function meanShift(values, minSegment = 10) {
    if (!Number.isInteger(minSegment) || minSegment < 2) throw new RangeError('invalid segment');
    const n = values.length;
    if (n < 2 * minSegment) return { status: 'insufficient_samples', n };
    if (!finiteDense(values)) return { status: 'missing_values', n };
    const centered = centerScaledSamples(values);
    const total = centered.reduce((s, a) => s + a * a, 0);
    if (!(total > 0)) return { status: 'constant_series', n };
    let prefix = 0;
    let best = null;
    for (let i = 1; i < n; i++) {
      prefix += centered[i - 1];
      if (i < minSegment || n - i < minSegment) continue;
      const reduction = prefix ** 2 * (1 / i + 1 / (n - i));
      if (!best || reduction > best.reduction) best = { index: i, reduction };
    }
    return {
      status: 'candidate_only',
      n,
      index: best.index,
      explainedFraction: Math.min(1, best.reduction / total),
    };
  }
  return { pca, meanShift };
}
/* Canonical JSON and content digests for reproducible analysis records. */
function createScienceReproducibility(cryptoProvider) {
  function ownData(value, key) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
      throw new TypeError('enumerable data properties required');
    }
    return descriptor.value;
  }

  function canonical(value) {
    if (value === null || typeof value === 'boolean' || typeof value === 'string') {
      return JSON.stringify(value);
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (Object.is(value, -0)) throw new TypeError('negative zero is not supported');
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      if (Reflect.ownKeys(value).length !== value.length + 1) {
        throw new TypeError('array must contain only dense elements');
      }
      const entries = [];
      for (let i = 0; i < value.length; i++) {
        if (!Object.hasOwn(value, i)) throw new TypeError('sparse array');
        entries.push(canonical(ownData(value, i)));
      }
      return '[' + entries.join(',') + ']';
    }
    if (value && typeof value === 'object') {
      const proto = Object.getPrototypeOf(value);
      if (proto !== null && Object.getPrototypeOf(proto) !== null) {
        throw new TypeError('plain records required');
      }
      const keys = Reflect.ownKeys(value);
      if (keys.some((key) => typeof key !== 'string')) {
        throw new TypeError('symbol keys are not supported');
      }
      if (Object.prototype.toString.call(value) !== '[object Object]') {
        throw new TypeError('plain records required');
      }
      return (
        '{' +
        keys
          .sort()
          .map((key) => JSON.stringify(key) + ':' + canonical(ownData(value, key)))
          .join(',') +
        '}'
      );
    }
    throw new TypeError('unsupported JSON value');
  }

  async function digest(value) {
    const bytes = new TextEncoder().encode(canonical(value));
    const result = await cryptoProvider.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(result), (v) => v.toString(16).padStart(2, '0')).join('');
  }

  async function manifest({ method, revision, sourceRevision, parameters, input, result }) {
    for (const value of [method, revision, sourceRevision]) {
      if (typeof value !== 'string' || !value.trim()) throw new TypeError('missing identity');
    }
    const record = {
      schema: 'nexus.analysis.v1',
      method,
      revision,
      sourceRevision,
      parameters: JSON.parse(canonical(parameters)),
      input: JSON.parse(canonical(input)),
      result: JSON.parse(canonical(result)),
    };
    const inputHash = await digest(record.input);
    const resultHash = await digest(record.result);
    const body = { ...record, inputHash, resultHash };
    return { ...body, manifestHash: await digest(body) };
  }

  async function verify(record) {
    let snapshot;
    try {
      snapshot = JSON.parse(canonical(record));
    } catch (error) {
      if (error?.name !== 'TypeError' && error?.name !== 'RangeError') throw error;
      return false;
    }
    const required = [
      'schema',
      'method',
      'revision',
      'sourceRevision',
      'parameters',
      'input',
      'result',
      'inputHash',
      'resultHash',
      'manifestHash',
    ];
    if (
      !snapshot ||
      snapshot.schema !== 'nexus.analysis.v1' ||
      Object.keys(snapshot).length !== required.length ||
      !required.every((key) => Object.hasOwn(snapshot, key)) ||
      ![snapshot.method, snapshot.revision, snapshot.sourceRevision].every(
        (value) => typeof value === 'string' && value.trim(),
      ) ||
      ![snapshot.inputHash, snapshot.resultHash, snapshot.manifestHash].every(
        (value) => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value),
      )
    ) {
      return false;
    }
    const { manifestHash, ...body } = snapshot;
    return (
      (await digest(body.input)) === body.inputHash &&
      (await digest(body.result)) === body.resultHash &&
      (await digest(body)) === manifestHash
    );
  }

  return { canonical, digest, manifest, verify };
}
/* Compose the existing science modules; no network, DOM or persistence. */
function createScienceAnalysisSession({ cryptoProvider, sourceRevision }) {
  if (typeof sourceRevision !== 'string' || !sourceRevision.trim()) {
    throw new TypeError('source revision required');
  }
  const replay = createScienceReproducibility(cryptoProvider);
  const engine = createScienceAnalysisEngine({
    prepare: prepareScienceDailyInput,
    methods: createScienceMethodRegistry({
      partial: sciencePartialCorrelation,
      autocorrelation: scienceAutocorrelationProfile,
      ...createSciencePeriodicAnalysis(),
      regression: scienceMultipleRegression,
      ...createScienceStructureAnalysis(),
    }),
  });
  const snapshot = (value) => JSON.parse(replay.canonical(value));
  async function run({ methodId, series, start, end, parameters = {} }) {
    // The caller supplies only selected public observation records and their provenance.
    const request = snapshot({ methodId, series, start, end, parameters });
    const analysis = await engine.run(request);
    if (
      !analysis.result ||
      !['descriptive_only', 'partial_result', 'candidate_only'].includes(analysis.status)
    ) {
      return { analysis, createRecord: null, recordUnavailableReason: 'analysis_not_recordable' };
    }
    let result;
    try {
      result = snapshot(analysis);
    } catch (error) {
      if (error?.name !== 'TypeError' && error?.name !== 'RangeError') throw error;
      return { analysis, createRecord: null, recordUnavailableReason: 'noncanonical_result' };
    }
    // Hash only when explicitly requested. The record is not a storage operation.
    const createRecord = () =>
      replay.manifest({
        method: result.methodId,
        revision: result.revision,
        sourceRevision,
        parameters: request.parameters,
        input: { series: request.series, start: request.start, end: request.end },
        result,
      });
    return { analysis, createRecord, recordUnavailableReason: null };
  }
  return { run, availableMethods: engine.availableMethods, verifyRecord: replay.verify };
}
const SCIENCE_REVISION = 'fa108f789b949b2fc882407f5259dccb8a6093d767cfaa09bea93a88cc9ecaee';
  // The dashboard has already rejected blocked, partial and nonnumeric rows.
function appendResearchControls(root, catalog, selection, daily, active) {
  const { series, start, end, style } = selection;
  const raw = ['line', 'bar', 'point', 'stack', 'snapshot'].includes(style);
  const box = el('details');
  box.append(el('summary', '文献探究・研究分析'));
  root.append(box);
  const current = () => box.isConnected && active();
  box.addEventListener('toggle', () => {
    if (!box.open || box.childElementCount > 1 || !current()) return;
    const host = el('div');
    box.append(host);
    paperMountChartResearch(
      host,
      catalog,
      () => current() && (raw ? selection : { titleOnly: true }),
    ).catch(() => {
      host.textContent = '文献探究を読み込めません。';
    });
    if (!raw || !daily || series.some((item) => item.kind !== 'OBS')) return;

    const session = createScienceAnalysisSession({
      cryptoProvider: globalThis.crypto,
      sourceRevision: SCIENCE_REVISION,
    });
    const labels = {
      'partial-correlation': '偏相関（3系列・3番目を制御）',
      autocorrelation: '自己相関（1系列）',
      fft: '周波数解析 FFT（1系列）',
      'seasonal-decomposition': '季節分解（1系列）',
      'multiple-regression': '重回帰（2〜12系列・先頭が目的変数）',
      pca: '主成分分析（2〜12系列）',
      'mean-shift': '平均変化点（1系列）',
    };
    const method = el('select');
    method.setAttribute('aria-label', '分析手法');
    for (const id of session.availableMethods()) method.add(new Option(labels[id], id));
    if (series.length === 1) method.value = 'autocorrelation';
    else if (series.length !== 3) method.value = 'pca';
    const periodLabel = el('label', '周期（日）');
    const period = el('input');
    period.type = 'number';
    period.min = '2';
    period.max = '366';
    period.value = '7';
    periodLabel.append(period);
    const run = el('button', '選択系列を分析');
    const save = el('button', '再現性記録をJSONで保存');
    run.type = save.type = 'button';
    const output = el('pre');
    output.style.cssText =
      'white-space:pre-wrap;overflow-wrap:anywhere;max-height:20rem;overflow:auto';
    const status = el('p');
    status.setAttribute('role', 'status');
    let record;
    function reset() {
      record = null;
      save.hidden = true;
      periodLabel.hidden = method.value !== 'seasonal-decomposition';
      status.textContent = output.textContent = '';
    }
    method.onchange = period.oninput = reset;
    reset();
    run.onclick = async () => {
      if (!current()) return;
      reset();
      run.disabled = method.disabled = period.disabled = true;
      try {
        const result = await session.run({
          methodId: method.value,
          start,
          end,
          parameters: periodLabel.hidden ? {} : { period: period.valueAsNumber },
          series: series.map(({ key, id, unit, source, location, kind, values, dateMap }) => ({
            key,
            id,
            unit,
            source,
            location,
            kind,
            aggregation: 'daily',
            records: [...values].map(([date, value]) => {
              const row = dateMap.get(date);
              return {
                date,
                value,
                quality: 'valid',
                qualityFlag: row.payload.quality_flag ?? null,
                recordId: row.record_id ?? null,
                revision: row.revision ?? null,
                fetchedAt: row.payload.fetched_at ?? null,
              };
            }),
          })),
        });
        if (!current()) return;
        const { analysis } = result;
        const reasons = {
          invalid_series_count: '表示系列数を手法に合わせてください。',
          insufficient_data: '有効日数・連続性が不足しています。',
          invalid_input: '期間と系列IDの重複を確認してください。',
          invalid_parameters: '周期は2〜366日の整数です。',
        };
        status.textContent = reasons[analysis.status] || analysis.status;
        output.textContent = JSON.stringify(analysis, null, 2);
        record = result.createRecord;
        save.hidden = !record;
      } catch {
        status.textContent = 'この条件では分析できません。';
      } finally {
        run.disabled = method.disabled = period.disabled = false;
      }
    };
    save.onclick = async () => {
      if (!current() || !record) return;
      const requested = record;
      save.disabled = true;
      try {
        const manifest = await requested();
        if (current() && requested === record)
          download(
            'nexus-analysis-' + method.value + '.json',
            JSON.stringify(manifest, null, 2),
            'application/json',
          );
      } catch {
        status.textContent = '再現性記録を作成できません。';
      } finally {
        save.disabled = false;
      }
    };
    box.append(
      el(
        'p',
        start + ' ～ ' + end + '｜表示中の日別観測値を探索的に分析します。因果関係は示しません。',
      ),
      method,
      periodLabel,
      run,
      status,
      save,
      output,
    );
  });
}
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
  const { cfg, req, allRows, cacheGet, cachePut } = createObservationRepository();
  const observationLoadGate = createObservationLoadGate();
  const historicalOverviewCache = createHistoricalOverviewCache();
  const periodDemand = createObservationDemand();
  const sharedObservationHistory = createSharedObservationHistory();

  /* Osaka observations: lightweight daily index, representative rows, on-demand full metric.
   The database remains the source of truth; no data are deleted or replaced. */
  const osakaLazySource = 'osaka_air_all_obs';
  let osakaDailyCounts = new Map();
  const osakaDetailCache = new Map();
  function rowIn(ids) {
  return 'in.(' + ids.map((id) => JSON.stringify(String(id))).join(',') + ')';
}
function chooseOsakaRepresentatives(meta, preferred = new Map()) {
  const groups = new Map();
  for (const r of meta) {
    if (
      typeof r.record_id !== 'string' ||
      typeof r.metric_id !== 'string' ||
      typeof r.location_id !== 'string'
    )
      throw Error('大阪府系列索引の形式不正');
    if (!groups.has(r.metric_id)) groups.set(r.metric_id, []);
    groups.get(r.metric_id).push(r);
  }
  const picks = [],
    counts = new Map();
  for (const [id, rs] of groups) {
    counts.set(id, new Set(rs.map((r) => r.location_id)).size);
    const rank = (r) =>
      r.location_id === preferred.get(id)
        ? 0
        : r.location_id.endsWith(':出来島小学校')
          ? 1
          : r.location_id.startsWith('osaka-air-all:大阪市:')
            ? 2
            : 3;
    rs.sort(
      (a, b) =>
        rank(a) - rank(b) ||
        a.location_id.localeCompare(b.location_id) ||
        a.record_id.localeCompare(b.record_id),
    );
    picks.push(rs[0]);
  }
  return { picks, counts };
}
  function loadDayOverview(date, c, preferred = new Map()) {
    return historicalOverviewCache.read(
      date,
      c,
      preferred,
      (previous) => fetchDayOverview(date, c, preferred, previous),
      date < today(),
    );
  }
  async function fetchDayOverview(date, c, preferred, previous) {
    const params = { local_date: 'eq.' + date, order: 'record_id.asc' };
    const ordinaryParams = { ...params, source_id: 'neq.' + osakaLazySource };
    // Match the day index prefix after the date filter; record_id breaks ties between pages.
    const ordinaryPageParams = {
      ...ordinaryParams,
      order: 'metric_id.asc,data_type.asc,record_id.asc',
    };
    const full = () =>
      allRows('world500_records', { ...ordinaryPageParams, select: '*' }, c, 10000);
    const prior = previous?.rows.filter((r) => r.source_id !== osakaLazySource);
    const ordinaryTask =
      prior && prior.length >= 50
        ? fetchHistoricalDelta(
            prior,
            () =>
              allRows(
                'world500_records',
                { ...ordinaryPageParams, select: 'record_id,revision,fetched_at' },
                c,
                10000,
              ),
            async (ids) => {
              const changed = [];
              for (let i = 0; i < ids.length; i += 25) {
                changed.push(
                  ...(await allRows(
                    'world500_records',
                    { ...ordinaryParams, select: '*', record_id: rowIn(ids.slice(i, i + 25)) },
                    c,
                    500,
                  )),
                );
              }
              return changed;
            },
            full,
          )
        : full();
    const [ordinary, meta] = await Promise.all([
      ordinaryTask,
      allRows(
        'world500_records',
        {
          ...params,
          select: 'record_id,metric_id,location_id',
          source_id: 'eq.' + osakaLazySource,
        },
        c,
        10000,
      ),
    ]);
    const { picks, counts } = chooseOsakaRepresentatives(meta, preferred);
    const representative = picks.length
      ? await allRows(
          'world500_records',
          {
            ...params,
            select: '*',
            source_id: 'eq.' + osakaLazySource,
            record_id: rowIn(picks.map((x) => x.record_id)),
          },
          c,
          1000,
        )
      : [];
    if (
      representative.length !== picks.length ||
      representative.some((r) => !picks.some((x) => x.record_id === r.record_id))
    )
      throw Error('大阪府代表局の索引と取得結果が不一致。再読込してください');
    return {
      rows: [...ordinary, ...representative],
      counts,
      preferred: new Map(picks.map((r) => [r.metric_id, r.location_id])),
      metadataRows: meta.length,
      fetchedAt: new Date().toISOString(),
    };
  }
  async function loadOsakaMetric(id, day) {
    if (!osakaAirSupports(id) || !validDate(day)) throw Error('観測項目・対象日不正');
    const c = cfg();
    if (!c) throw Error('Supabase接続設定が必要です');
    const key = JSON.stringify([c.root, day, id]),
      cached = osakaDetailCache.get(key);
    if (cached && Date.now() - cached.at < 60000) return cached.promise;
    const promise = (async () => {
      const get = async (d) =>
        validate(
          await allRows(
            'world500_records',
            { select: '*', local_date: 'eq.' + d, metric_id: 'eq.' + id, order: 'record_id.asc' },
            c,
            10000,
          ),
          d,
        );
      const days = comparisonOffsets.map((n) => shift(day, -n));
      const [rows, results] = await Promise.all([get(day), Promise.allSettled(days.map(get))]);
      const prior = [],
        states = new Map();
      results.forEach((r, i) => {
        states.set(days[i], r.status === 'fulfilled' ? 'ok' : 'error');
        if (r.status === 'fulfilled') prior.push(...r.value);
      });
      const index = new Map();
      for (const r of prior) {
        const k = JSON.stringify([r.local_date, comparisonKey(r)]),
          old = index.get(k);
        if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at)) index.set(k, r);
      }
      return { rows, prior, index, states };
    })();
    const entry = { at: Date.now(), promise };
    osakaDetailCache.set(key, entry);
    if (osakaDetailCache.size > 20) osakaDetailCache.delete(osakaDetailCache.keys().next().value);
    try {
      const result = await promise;
      if ([...result.states.values()].includes('error') && osakaDetailCache.get(key) === entry)
        osakaDetailCache.delete(key);
      return result;
    } catch (err) {
      if (osakaDetailCache.get(key) === entry) osakaDetailCache.delete(key);
      throw err;
    }
  }
  async function fullExportRows(date) {
    if (!validDate(date) || date !== currentDate)
      throw Error('対象日の観測を先に読み込んでください');
    const serial = token,
      rows = validate(
        await allRows(
          'world500_records',
          { select: '*', local_date: 'eq.' + date, order: 'record_id.asc' },
          cfg(),
          10000,
        ),
        date,
      ).filter((r) => !periodicIds.has(r.metric_id));
    if (serial !== token || date !== currentDate)
      throw Error('対象日が変更されました。再実行してください');
    return rows;
  }

  function validate(rows, date, allowPeriodStatus = false) {
    return rows.filter(
      (x) =>
        x &&
        x.payload &&
        x.local_date === date &&
        (date <= today() || ['FCST', 'CALC'].includes(x.data_type)) &&
        metricMap.has(x.metric_id) &&
        Object.hasOwn(types, x.data_type) &&
        Object.hasOwn(sources, x.source_id) &&
        validWeatherProvenance(x) &&
        x.payload.metric_id === x.metric_id &&
        x.payload.local_date === date &&
        x.payload.data_type === x.data_type &&
        x.payload.source_id === x.source_id &&
        x.payload.location_id === x.location_id &&
        ((allowPeriodStatus && typeof x.payload.status === 'string' && x.payload.status !== '') ||
          typeof x.payload.value_text === 'string' ||
          (typeof x.payload.value_numeric === 'number' &&
            Number.isFinite(x.payload.value_numeric))),
    );
  }
  let dateSelected = false;
  function setDate(s, refresh = true, selected = true) {
    if (!validDate(s)) return;
    dateSelected = selected;
    $('world500Date').value = s;
    $('diary418Date').value = s;
    window.dispatchEvent(new Event('nexus-exp-world-date'));
    if (!refresh) return;
    if (tab === 'log') load();
    else if (tab === 'stats') chart();
    else renderDiaryWorld();
  }
  function tabToday() {
    return tab === 'diary' && typeof diaryDefaultDate === 'function' ? diaryDefaultDate() : today();
  }
  function setTab(next) {
    if (!['diary', 'log', 'stats'].includes(next)) return;
    tab = next;
    const notes = $('diary418VoiceNotes');
    if (!dateSelected && !notes?.value.trim() && !notes?.readOnly) {
      const date = tabToday();
      if ($('world500Date').value !== date) setDate(date, false, false);
    }
    for (let [n, content] of [
      ['diary', 'world500DiaryContent'],
      ['log', 'world500LogContent'],
      ['stats', 'world500StatsContent'],
    ])
      $(content).hidden = n !== next;
    let holder = $(
        { diary: 'world527DiaryDate', log: 'world527LogDate', stats: 'world527StatsDate' }[next],
      ),
      nav = $('world527DateNav');
    if (holder && nav) holder.append(nav);
    if (next !== 'stats') observationDashboard.leave();
    if (next === 'log') load();
    else if (next === 'stats') chart();
    else renderDiaryWorld();
  }
  window.world527Enter = setTab;
  function dataLink(href, label) {
    let a = el('a', label);
    try {
      let u = new URL(href);
      if (
        u.protocol === 'https:' &&
        [
          'taiki.kankyo.pref.osaka.jp',
          'gml.noaa.gov',
          'helioviewer.org',
          'ebird.org',
          'cir.nii.ac.jp',
          'www.j-platpat.inpit.go.jp',
          'www.env.go.jp',
          'ftp.cpc.ncep.noaa.gov',
          'home.treasury.gov',
          'www.cpc.ncep.noaa.gov',
          'api.worldbank.org',
          'data.worldbank.org',
          'datahelpdesk.worldbank.org',
          'xml.kishou.go.jp',
          'wdc.kugi.kyoto-u.ac.jp',
          'api.open-meteo.com',
          'archive-api.open-meteo.com',
          'air-quality-api.open-meteo.com',
          'marine-api.open-meteo.com',
          'open-meteo.com',
          'www.spaceweather.gov',
          'services.swpc.noaa.gov',
          'earthquake.usgs.gov',
          'www.ecb.europa.eu',
          'pypi.org',
          'www.data.jma.go.jp',
          'www.kansai-td.co.jp',
          'cds.climate.copernicus.eu',
          'datacenter.iers.org',
          'docs.coingecko.com',
          'earthquake.usgs.gov',
          'eco.mtk.nao.ac.jp',
          'fred.stlouisfed.org',
          'indexes.nikkei.co.jp',
          'laws.e-gov.go.jp',
          'open-meteo.com',
          'pypi.org',
          'services.swpc.noaa.gov',
          'www.city.osaka.lg.jp',
          'www.city.suita.osaka.jp',
          'www.data.jma.go.jp',
          'www.e-stat.go.jp',
          'www.ecb.europa.eu',
          'www.fdma.go.jp',
          'www.jepx.jp',
          'www.jma.go.jp',
          'www.jpx.co.jp',
          'www.jst.go.jp',
          'www.kansai-td.co.jp',
          'www.kkr.mlit.go.jp',
          'www.lbma.org.uk',
          'www.lme.com',
          'www.mhlw.go.jp',
          'www.mlit.go.jp',
          'www.mof.go.jp',
          'www.ncei.noaa.gov',
          'www.npa.go.jp',
          'www.spaceweather.gov',
          'www.westjr.co.jp',
          'www1.river.go.jp',
          'www.water.go.jp',
        ].includes(u.hostname)
      ) {
        a.href = u.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    } catch (_) {}
    return a;
  }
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
  /* 5.1.7: exact-day comparison and complete catalog audit (read-only). */
  let comparisonRows = [],
    comparisonState = new Map(),
    comparisonIndex = new Map(),
    auditOpen = true,
    auditGroups = new Set(['SEA']),
    auditExpandAll = false,
    auditQuery = '',
    auditFilter = 'all',
    upperAuditRegion = 'all',
    upperAuditKind = 'all',
    historyAudit = null,
    historyAuditStatus = '',
    historyAuditBusy = false;
  function upperAuditMatches(record, region, kind) {
    if (!record.metric_id.startsWith('UP.')) return true;
    const locationRegion =
      record.payload.location?.region ||
      (/^tsukamoto(?:-|$)/.test(record.location_id) ? '近畿' : '');
    return (
      (region === 'all' || locationRegion === region) &&
      (kind === 'all' || record.data_type === kind)
    );
  }
  function indexComparisons() {
    comparisonIndex = new Map();
    for (let r of [...comparisonRows, ...periodReference]) {
      let key = JSON.stringify([r.local_date, comparisonKey(r)]),
        old = comparisonIndex.get(key);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at))
        comparisonIndex.set(key, r);
    }
  }
  function compareCell(r, label, date, idx = comparisonIndex, states = comparisonState) {
    let x = el('div', '', 'world517-cell');
    x.append(
      el(
        'small',
        (r.metric_id === 'AIR.07' && r.data_type === 'FCST' ? '予報・' : '') +
          label +
          (date ? ' ' + date : ''),
      ),
    );
    if (!date) {
      x.append(el('span', '-'));
      return x;
    }
    let b = idx.get(JSON.stringify([date, comparisonKey(r)])),
      z = changeResult(r, b);
    let v = el(z.sharp ? 'strong' : 'span', z.text, z.sharp ? 'world517-' + z.direction : '');
    v.title = z.note || '';
    x.append(v);
    if (b) {
      x.append(el('small', '基準 ' + displayValue(b)));
      if (z.relativeLabel) x.append(el('small', z.relativeLabel));
      if (z.text === '-') x.append(el('small', z.note));
    } else
      x.append(
        el(
          'small',
          !periodicIds.has(r.metric_id) && states.get(date) === 'error'
            ? '読込失敗'
            : !periodicIds.has(r.metric_id) && states.get(date) !== 'ok'
              ? '未読込'
              : '同一系列の保存値なし',
        ),
      );
    return x;
  }
  function compareStrip(r, idx = comparisonIndex, states = comparisonState) {
    const strip = el('div', '', 'world517-strip');
    const compact = window.matchMedia('(max-width: 680px)').matches;
    for (const [label, date] of compareDates(r)) {
      if (compact) {
        const base = date ? idx.get(JSON.stringify([date, comparisonKey(r)])) : null;
        const change = date ? changeResult(r, base) : null;
        if (!change?.sharp || !['up', 'down'].includes(change.direction)) continue;
      }
      strip.append(compareCell(r, label, date, idx, states));
    }
    return strip;
  }
  function auditHistory() {
    let serial = token,
      date = currentDate,
      c = cfg();
    historyAuditBusy = true;
    historyAuditStatus = '過去30日を点検中…';
    render();
    (async () => {
      try {
        let start = shift(date, -30),
          rows = await allRows(
            'world500_records',
            {
              select: 'metric_id,local_date',
              local_date: 'gte.' + start,
              and: '(local_date.lte.' + date + ')',
              order: 'record_id.asc',
            },
            c,
            30000,
          );
        if (serial !== token) return;
        let result = new Map();
        for (let r of rows) {
          if (
            !metricMap.has(r.metric_id) ||
            periodicIds.has(r.metric_id) ||
            r.local_date < start ||
            r.local_date > date ||
            !validDate(r.local_date)
          )
            continue;
          if (!result.has(r.metric_id)) result.set(r.metric_id, new Set());
          result.get(r.metric_id).add(r.local_date);
        }
        historyAudit = result;
        historyAuditStatus = start + '～' + date + ' の保存行を点検（31日間・値の品質は未検証）';
      } catch (e) {
        if (serial !== token) return;
        historyAudit = null;
        historyAuditStatus = '点検失敗：' + e.message;
      } finally {
        if (serial === token) {
          historyAuditBusy = false;
          render();
        }
      }
    })();
  }
  function coverageCountLabel(available, total, pending) {
    if (!pending) return available + ' / ' + total + ' 選択日・期間統計の保存値あり';
    if (pending === total) return '期間統計未確認（' + total + '項目）';
    return (
      '確認済み保存値 ' +
      available +
      ' / ' +
      (total - pending) +
      ' ｜ 期間統計未確認 ' +
      pending +
      '項目（全' +
      total +
      '項目）'
    );
  }
  function matchesObservation(m, query) {
    return (
      !query ||
      (m.id + ' ' + m.name + ' ' + WORLD500_GROUPS[m.category]).toLowerCase().includes(query)
    );
  }
  let homeComparisonRows;
  let auditAssistant;
  let assistantContext = [];
  const assistantSelection = {
    level: 'world',
    category: Object.keys(WORLD500_GROUPS)[0],
    metric: '',
  };
  function auditPanel(root, grouped) {
    const previousPanel = root.querySelector(':scope > .world517-audit');
    const panel = previousPanel || el('details', '', 'world503-group world517-audit');
    const header = el('div');
    const previousHeader = panel.querySelector(':scope > [data-audit-header]');
    const active = document.activeElement;
    const focusedControl = previousHeader?.contains(active) ? active.type : null;
    const focusedMetric = active?.matches('article[data-metric-id][tabindex="-1"]')
      ? active.dataset.metricId
      : null;
    const selection =
      focusedControl === 'search' ? [active.selectionStart, active.selectionEnd] : null;
    header.dataset.auditHeader = '';
    if (!previousPanel) panel.open = auditOpen;
    panel.ontoggle = () => {
      auditOpen = panel.open;
    };
    let periodicCount = new Set(periodReference.map((r) => r.metric_id)).size,
      fullCount = WORLD500_CATALOG.length,
      supported = WORLD500_CATALOG.filter((m) => m.supported).length;
    header.append(
      el(
        'summary',
        '全' +
          fullCount +
          '項目 ｜ ' +
          coverageCountLabel(
            grouped.size + periodicCount,
            fullCount,
            periodStatus ? periodicIds.size - periodicCount : 0,
          ),
      ),
      el('p', '大阪府全局は詳細で取得。一覧の急変判定は代表局・既存系列のみ。'),
      el(
        'p',
        '日次 ' +
          grouped.size +
          ' / ' +
          (fullCount - periodicIds.size) +
          ' ｜ 期間統計 ' +
          (periodStatus ? '未確認' : periodicCount) +
          ' / ' +
          periodicIds.size +
          ' ｜ コード実装 ' +
          supported +
          ' / ' +
          fullCount +
          ' ｜ 未実装 ' +
          (fullCount - supported) +
          '（実装数と保存数は別。文字記録・該当なしも保存行に含む）',
      ),
      el(
        'p',
        '赤太字↑・青太字↓＝急変の参考判定：原則10%、気温3℃/K、割合10ポイント（金利・利回り0.25ポイント）、気圧5hPa、高度角15°、Kp 2以上。-＝未保存・比較不可。基準日をずらして代用しません。予報・解析・観測は別系列で、保存済み最新版同士を比較します。月次は前月・前年同月、年次は前年と比較します。',
        'muted',
      ),
    );
    let state = comparisonOffsets
      .map((n) => {
        let date = shift(currentDate || $('world500Date').value, -n);
        return (
          n +
          '日前 ' +
          date +
          '：' +
          (comparisonState.get(date) === 'ok'
            ? '読込済'
            : comparisonState.get(date) === 'error'
              ? '読込失敗'
              : '未読込')
        );
      })
      .join(' ｜ ');
    header.append(el('small', state));
    if (periodStatus) header.append(el('small', periodStatus), periodLoadButton());
    if (referenceStatus) header.append(el('small', referenceStatus));
    const guide = el('details');
    guide.append(
      el('summary', '期間統計と別日の参考値'),
      el(
        'p',
        '月次・年次は選択日までに終了した期間の保存済み改訂値です。選択日より前の保存値や別日の予報は対象日を明示します。これらは選択日の日次集計・日記JSON・CSVには含めません。',
      ),
    );
    guide.open = previousHeader?.querySelector('details')?.open || false;
    header.append(guide);
    let controls = el('div', '', 'world517-controls'),
      expand = el('button', '全分類を展開'),
      close = el('button', '全分類を折りたたむ'),
      scan = el('button', '直近30日＋選択日の保存状況を点検');
    for (let b of [expand, close, scan]) b.type = 'button';
    expand.onclick = () => {
      auditExpandAll = true;
      for (let g of panel.querySelectorAll('details[data-audit-group]')) g.open = true;
    };
    close.onclick = () => {
      auditExpandAll = false;
      auditGroups.clear();
      for (let g of panel.querySelectorAll('details[data-audit-group]')) g.open = false;
    };
    scan.disabled = historyAuditBusy || !lastFresh || fromCache;
    scan.onclick = auditHistory;
    controls.append(expand, close, scan, encButton(null));
    header.append(controls);
    if (historyAuditStatus) header.append(el('small', historyAuditStatus));
    let input = el('input');
    input.type = 'search';
    input.id = 'world500Search';
    input.setAttribute('aria-label', '観測項目を検索');
    input.placeholder = '全項目から検索（ID・名称・分類）';
    let filter = el('select');
    filter.id = 'world500Filter';
    filter.setAttribute('aria-label', '観測項目の表示条件');
    for (let [v, t] of [
      ['all', '全項目'],
      ['missing', '保存値なし'],
      ['available', '保存値あり'],
      ['supported', '取得コードあり'],
      ['unsupported', '未実装'],
      ['sharp', '急変あり'],
      ['top', '変化が大きい上位10項目'],
    ])
      filter.append(new Option(t, v));
    input.value = auditQuery;
    filter.value = auditFilter;
    controls.append(input, filter);
    const groups = panel.querySelector(':scope > [data-audit-groups]') || el('div');
    groups.dataset.auditGroups = '';
    const inUpperScope = (row) => upperAuditMatches(row, upperAuditRegion, upperAuditKind);
    const metricsByPeriod = groupObservationRows(periodReference);
    const priorByMetric = groupObservationRows(comparisonRows);
    const rowsByMetric = new Map();
    function auditRows(m) {
      if (rowsByMetric.has(m.id)) return rowsByMetric.get(m.id);
      const period = periodicIds.has(m.id);
      const candidates = (period ? metricsByPeriod : grouped).get(m.id) || [];
      const selected = astronomyRows(m.id, candidates, astronomySelection).filter(inUpperScope);
      let rows = [...(period ? latestPeriodByKey(selected) : latestByKey(selected)).values()];
      if (m.category === 'WX') rows = observationFirst(rows);
      const result = { rows, selected };
      rowsByMetric.set(m.id, result);
      return result;
    }
    function scopeRows(code) {
      const metrics = code ? catalogByCategory.get(code) : WORLD500_CATALOG;
      return metrics.flatMap((m) => (periodicIds.has(m.id) ? [] : auditRows(m).rows));
    }
    const nextAssistantContext = [currentDate, current, periodReference, astronomySelection];
    if (nextAssistantContext.some((value, index) => value !== assistantContext[index])) {
      assistantContext = nextAssistantContext;
      auditAssistant = observationDashboard.buildObservationAssistant(
        $('world500Assistant'),
        currentDate || $('world500Date').value,
        scopeRows,
        (metric) => auditRows(metric).rows,
        assistantSelection,
      );
    }
    function latestPeriodByKey(rows) {
      const latest = new Map();
      for (const row of rows) {
        const key = comparisonKey(row);
        const old = latest.get(key);
        if (
          !old ||
          row.local_date > old.local_date ||
          (row.local_date === old.local_date && row.payload.fetched_at > old.payload.fetched_at)
        ) {
          latest.set(key, row);
        }
      }
      return latest;
    }
    function strongestChange(rows) {
      let best = null;
      for (const row of rows) {
        for (const [, date] of compareDates(row)) {
          if (!date) continue;
          const base = comparisonIndex.get(JSON.stringify([date, comparisonKey(row)]));
          const result = changeResult(row, base);
          if (Number.isFinite(result.severity) && result.severity > (best?.score || 0)) {
            best = { score: result.severity, row, date, result, baseline: base };
          }
        }
      }
      return best;
    }
    if (
      currentDate === today() &&
      !fromCache &&
      lastFresh &&
      comparisonRows.length &&
      comparisonRows !== homeComparisonRows
    ) {
      homeComparisonRows = comparisonRows;
      const items = WORLD500_CATALOG.filter((m) => grouped.has(m.id))
        .map((m) => ({ m, best: strongestChange(auditRows(m).rows) }))
        .filter(({ best }) => best)
        .sort((a, b) => b.best.score - a.best.score)
        .slice(0, 10)
        .map(({ m, best }) => ({
          metricId: m.id,
          metricName: m.name,
          category: m.category,
          categoryName: WORLD500_GROUPS[m.category] || m.category,
          location: best.row.payload.location?.name || best.row.location_id,
          dataType: types[best.row.data_type] || best.row.data_type,
          currentValue: displayValue(best.row),
          baselineValue: best.baseline ? displayValue(best.baseline) : '',
          comparisonDate: best.date,
          source: sources[best.row.source_id]?.[0] || best.row.source_id,
          unit: best.row.payload.canonical_unit || m.unit || '',
          label: [
            m.name,
            best.row.payload.location?.name || best.row.location_id,
            types[best.row.data_type],
            displayValue(best.row),
            best.date + ' 比',
          ].join(' · '),
          text: best.result.text,
          direction: best.result.direction,
        }));
      try {
        localStorage.setItem(
          'nexus.home.changes',
          JSON.stringify({ schema: 2, date: currentDate, items }),
        );
      } catch (_) {}
      if (!$('homePane')?.hidden) window.renderHomeChanges?.();
    }
    const recentByMetric = groupObservationRows(recentReference);
    function auditFallbackRows(m, has, period) {
      const selectedDate = currentDate || $('world500Date').value;
      let fallbackRows = [];
      if (!has && !period) {
        const past = [
          ...(priorByMetric.get(m.id) || []),
          ...(recentByMetric.get(m.id) || []),
        ].filter(inUpperScope);
        const selectedPast = astronomyRows(m.id, past, astronomySelection);
        fallbackRows = riverReferenceIds.has(m.id)
          ? riverReferenceRows(m.id, selectedDate, selectedPast)
          : latestPastReference(selectedPast, m.id, selectedDate);
        if (sparseEqIds.has(m.id)) {
          fallbackRows = sparseEqReference(m.id, selectedPast, selectedDate);
        }
        if (Object.hasOwn(upperGapSources, m.id)) {
          fallbackRows = upperGapReference.filter((r) => r.metric_id === m.id && inUpperScope(r));
        }
      }
      return fallbackRows;
    }
    function auditCard({ m, rs, selected, period, referenceRows, has, fallbackRows }, top) {
      const code = m.category;
      let item = el('article', '', 'world517-audit-item');
      item.dataset.metricId = m.id;
      const entry = top.get(m.id);
      if (entry) {
        item.append(
          el(
            'small',
            '急変順位 ' +
              entry.rank +
              '位 ｜ 目安の' +
              Number(entry.score.toPrecision(3)).toLocaleString('ja-JP') +
              '倍',
            'muted',
          ),
        );
      }
      const selectedDate = currentDate || $('world500Date').value;
      const live = !has && forecastPreview.get(m.id);
      const air = m.id === 'AIR.07' || osakaAirSupports(m.id);
      const displayed =
        rs[0] ||
        live ||
        (marineSamplingIds.has(m.id) ? referenceRows[0] : null) ||
        fallbackRows[0] ||
        referenceRows[0];
      item.append(
        observationCardHeader(m, displayed, selectedDate),
        el(
          'small',
          (period
            ? '期間統計（' + (m.period_type === 'month' ? '月次' : '年次') + '）'
            : '日次・時別') +
            ' ｜ ' +
            (has
              ? '保存値あり'
              : !m.supported
                ? '未実装'
                : /probeのみ|保存.*停止/.test(m.blocker || '')
                  ? '保存制限あり'
                  : period
                    ? periodEmptyStatus()
                    : live
                      ? '当日の予報・直接取得'
                      : code === 'UP' && (upperAuditRegion !== 'all' || upperAuditKind !== 'all')
                        ? '表示条件に合う保存値なし（読込済み範囲）'
                        : missingStatus(m)),
        ),
      );
      if (marineSamplingIds.has(m.id) && (has || referenceRows.length)) {
        marineSamplingPanel(item, has ? rs : referenceRows, selectedDate);
      } else if (!has && !fallbackRows.length && referenceRows.length && marinePeakIds.has(m.id)) {
        const r = referenceRows[0];
        item.append(
          el('strong', displayValue(r)),
          el('small', referenceDateLabel(r.local_date, selectedDate)),
          el('small', '保存済みモデル予報'),
          el('small', fmt(r.payload.fetched_at) + ' 取得'),
          el(
            'small',
            (r.payload.location?.name || r.location_id) + ' ｜ ' + sources[r.source_id][0],
          ),
          rowDetail(r),
        );
      } else if (live) {
        item.append(
          ...observationValueHeading(live),
          el('small', '今日の予報（日平均） ' + selectedDate + ' ｜ Open-Meteo'),
          el('small', fmt(live.payload.fetched_at) + ' 取得'),
          rowDetail(live),
        );
      } else if (!has) {
        if (selectedDate === today() && FORECAST_FIELDS[m.id])
          item.append(el('small', forecastNotice));
        if (fallbackRows.length) {
          item.append(el('small', '選択日の値なし・以下は直近の保存参考値'));
          for (const r of fallbackRows) {
            const line = el('div', '', 'world503-line');
            const dateLabel = referenceDateLabel(r.local_date, selectedDate);
            line.append(
              ...observationValueHeading(r),
              el('small', (r.data_type === 'FCST' ? '予報対象日 ' : '観測・対象日 ') + dateLabel),
              el('small', fmt(r.payload.fetched_at) + ' 取得'),
              el('small', types[r.data_type] + ' ｜ ' + sources[r.source_id][0]),
              el('small', r.payload.location?.name || r.location_id),
              rowDetail(r),
            );
            item.append(line);
          }
        } else item.append(el('strong', '-'));
        const missingComparison = el('details');
        missingComparison.append(el('summary', '欠測時の比較基準'));
        appendObservationDetailOnOpen(missingComparison, (fragment) => {
          let missingStrip = el('div', '', 'world517-strip');
          for (let [label, d] of period
            ? m.period_type === 'month'
              ? [
                  ['前月', null],
                  ['前年同月', null],
                ]
              : [['前年', null]]
            : comparisonOffsets.map((n) => [
                n === 1 ? '前日' : n + '日前',
                shift(currentDate || $('world500Date').value, -n),
              ])) {
            let cell = el('div', '', 'world517-cell');
            cell.append(el('small', label + (d ? ' ' + d : '')), el('span', '-'));
            if (d) {
              for (let r of latestByKey(
                astronomyRows(m.id, priorByMetric.get(m.id) || [], astronomySelection).filter(
                  (r) => r.local_date === d && inUpperScope(r),
                ),
              ).values())
                cell.append(
                  el(
                    'small',
                    '基準 ' +
                      displayValue(r) +
                      ' ｜ ' +
                      sources[r.source_id][0] +
                      ' ｜ ' +
                      r.location_id,
                  ),
                );
              if (comparisonState.get(d) === 'error') cell.append(el('small', '読込失敗'));
            }
            missingStrip.append(cell);
          }
          fragment.append(missingStrip);
        });
        item.append(missingComparison);
        if (!period && !fallbackRows.length) {
          let past = astronomyRows(
            m.id,
            (priorByMetric.get(m.id) || []).filter(inUpperScope),
            astronomySelection,
          );
          if (past.length) {
            let d = past.reduce((a, r) => (r.local_date > a ? r.local_date : a), '');
            const label = referenceDateLabel(d, selectedDate);
            item.append(el('small', '比較日の保存あり：' + label));
            for (let r of latestByKey(past.filter((r) => r.local_date === d)).values()) {
              const sourceLabel = sources[r.source_id][0];
              const valueLabel = displayValue(r) + ' ｜ ' + sourceLabel;
              item.append(
                el('small', valueLabel + ' ｜ ' + r.location_id),
                el('small', fmt(r.payload.fetched_at) + ' 取得'),
              );
            }
          }
          let ref = astronomyRows(m.id, recentByMetric.get(m.id) || [], astronomySelection).filter(
            inUpperScope,
          );
          if (ref.length) {
            let day = ref.reduce((d, r) => (r.local_date > d ? r.local_date : d), '');
            const label = referenceDateLabel(day, selectedDate);
            item.append(el('small', '最新保存日 ' + label));
            for (let r of latestSeries(ref.filter((r) => r.local_date === day)))
              item.append(
                el('small', displayValue(r) + ' ｜ ' + sources[r.source_id][0]),
                el('small', fmt(r.payload.fetched_at) + ' 取得'),
              );
          }
        }
      } else if (m.id === 'AIR.07') {
        item.append(air07Panel(grouped.get(m.id) || []));
        if (rs.some(osakaAirObs)) item.append(el('small', '公式○の追加実測局は観測解説で選択'));
      } else if (osakaAirSupports(m.id)) {
        item.append(osakaAirPanel(m.id, grouped.get(m.id) || []));
      } else {
        if (code === 'WX' && !rs.some((r) => r.data_type === 'OBS'))
          item.append(el('small', '実測値なし（以下は別系列）'));
        for (let r of rs) {
          let line = el('div', '', 'world503-line');
          const periodLabel = period ? r.payload.extra.period_label || r.local_date : '';
          const dateLabel = referenceDateLabel(r.local_date, selectedDate, periodLabel);
          line.append(
            ...observationValueHeading(r),
            el(
              'small',
              (period ? '対象期間 ' + dateLabel : dateLabel) +
                ' ｜ ' +
                (code === 'AST' && m.id !== 'AST.30'
                  ? '地点別系列'
                  : r.payload.location?.name || r.location_id) +
                ' ｜ ' +
                types[r.data_type] +
                ' ｜ ' +
                sources[r.source_id][0],
            ),
            el('small', fmt(r.payload.fetched_at) + ' 取得'),
            compareStrip(r),
            encButton(r.metric_id, r),
            rowDetail(r, { compact: true }),
          );
          if (partialRecord(r))
            line.append(el('small', '暫定・資料不足・品質未確認の参考値（比較対象外）'));
          item.append(line);
        }
      }
      if (has) appendSavedSnapshots(item, selected, rs, { air, period });
      if (historyAudit && !period) {
        let days = historyAudit.get(m.id);
        item.append(
          el(
            'small',
            days?.size
              ? (code === 'UP' ? '全地域・全種別の保存行あり ' : '保存行あり ') +
                  days.size +
                  '/31日 ｜ 最終 ' +
                  [...days].sort().at(-1)
              : '31日間に保存行なし（品質未検証）',
          ),
        );
      }
      const kindRows = has ? rs : live ? [live] : referenceRows.concat(fallbackRows);
      const periodUnchecked = period && periodStatus;
      const uncheckedSea =
        code === 'SEA' &&
        (!lastFresh || fromCache || marineSavedCoverage([m], new Set()).unchecked);
      const emptyLabel = periodUnchecked || uncheckedSea ? '保存値未確認' : '保存値なし';
      attachMetricKinds(item, m.id, kindRows, emptyLabel);
      if (has) {
        const actions = item.querySelector('.world524-card-title') || item;
        observationDashboard.appendCardInsight(actions, rs, selectedDate, {
          openAssistant: (id) =>
            auditAssistant.selectMetric(id, true, metricKindSelections.get(id)),
        });
      }
      if (!m.supported || m.blocker || m.candidate_url) {
        const candidate = el('details');
        candidate.append(el('summary', '候補情報・実装状況'));
        candidate.append(
          el(
            'small',
            m.supported
              ? '取得コードあり'
              : m.stage === 'adapter_unverified'
                ? '取得コードあり・運用未検証'
                : '未実装',
          ),
        );
        if (m.blocker) candidate.append(el('small', m.blocker));
        if (m.candidate_url) candidate.append(dataLink(m.candidate_url, '提供元候補 ↗'));
        item.append(candidate);
      }
      return item;
    }
    function draw() {
      const previousGroups = new Map(
        [...groups.children]
          .filter((node) => node.dataset.auditGroup)
          .map((node) => [node.dataset.auditGroup, node]),
      );
      for (const node of [...groups.children]) {
        if (!node.dataset.auditGroup) node.remove();
      }
      let q = input.value.trim().toLowerCase(),
        f = filter.value;
      const top = new Map();
      if (f === 'top') {
        const ranked = WORLD500_CATALOG.filter((m) => matchesObservation(m, q))
          .map((m) => ({ id: m.id, score: strongestChange(auditRows(m).rows)?.score || 0 }))
          .filter((m) => m.score > 0)
          .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
          .slice(0, 10);
        ranked.forEach((m, i) => top.set(m.id, { rank: i + 1, score: m.score }));
        groups.prepend(
          el(
            'p',
            '急変上位 ' +
              ranked.length +
              '項目｜分類別表示・順位付き。各系列の急変目安に対する倍率で順位付け（前日・7日前・30日前、期間統計は前期比較）。欠測・不完全集計は除外。',
            'muted',
          ),
        );
      }
      for (const [code, name] of Object.entries(WORLD500_GROUPS)) {
        const previousGroup = previousGroups.get(code);
        const group = previousGroup || el('details', '', 'world503-group');
        pendingAuditDetails.get(group)?.();
        group.dataset.auditGroup = code;
        let have = 0,
          pending = 0;
        const cards = [];
        const shownMetrics = [];
        const shownAvailable = new Set();
        for (const m of catalogByCategory.get(code)) {
          if (!matchesObservation(m, q)) continue;
          if (f === 'top' && !top.has(m.id)) continue;
          const period = periodicIds.has(m.id);
          const { rows: rs, selected } = auditRows(m);
          const referenceRows = !rs.length && code === 'SEA' ? marineReferenceRows(m.id) : [];
          const has = !!rs.length;
          const fallbackRows = auditFallbackRows(m, has, period);
          const stored = !!(rs.length || referenceRows.length || fallbackRows.length);
          const sharp =
            f === 'sharp' &&
            rs.some((r) =>
              compareDates(r).some(
                ([_, date]) =>
                  changeResult(r, comparisonIndex.get(JSON.stringify([date, comparisonKey(r)])))
                    .sharp,
              ),
            );
          if (
            (f === 'missing' && (stored || (period && periodStatus && m.supported))) ||
            (f === 'available' && !stored) ||
            (f === 'unsupported' && m.supported) ||
            (f === 'supported' && !m.supported) ||
            (f === 'sharp' && !sharp)
          )
            continue;
          shownMetrics.push(m);
          if (has) {
            have++;
            shownAvailable.add(m.id);
          } else if (period && periodStatus) pending++;
          cards.push({ m, rs, selected, period, referenceRows, has, fallbackRows });
        }
        const heading = group.firstElementChild || el('summary', name);
        if (!previousGroup) {
          heading.onclick = () => {
            if (!group.open) auditAssistant.selectCategory(code);
          };
          group.append(heading);
          groups.append(group);
        }
        group.querySelector(':scope > [data-audit-body]')?.remove();
        group.hidden = !cards.length;
        if (cards.length) {
          group.open =
            auditExpandAll || (previousGroup?.open ?? auditGroups.has(code)) || !!q || f !== 'all';
          let summary = name + ' ｜ ' + coverageCountLabel(have, cards.length, pending);
          if (code === 'SEA') {
            const coverage = marineSavedCoverage(shownMetrics, shownAvailable);
            summary +=
              ' ｜ 保存実績 ' +
              coverage.available +
              ' / ' +
              coverage.total +
              (coverage.unchecked ? '（未確認 ' + coverage.unchecked + '項目）' : '');
          }
          if (code === 'UP') {
            const coverage = savedCoverage(
              shownMetrics,
              new Set([...shownAvailable, ...grouped.keys()]),
              new Set([...recentReference, ...upperGapReference].map((r) => r.metric_id)),
              new Set([...recentChecked, ...upperGapChecked]),
            );
            summary +=
              ' ｜ 全地域・全種別の直近保存値含む ' + coverage.available + ' / ' + coverage.total;
            if (coverage.unchecked) summary += '（未確認 ' + coverage.unchecked + '項目）';
          }
          if (code === 'RIV') {
            const coverage = savedCoverage(
              shownMetrics,
              new Set([...shownAvailable, ...grouped.keys()]),
              new Set(recentReference.map((record) => record.metric_id)),
              recentChecked,
            );
            summary += ' ｜ 別日含む保存実績 ' + coverage.available + ' / ' + coverage.total;
            if (coverage.unchecked) summary += '（未確認 ' + coverage.unchecked + '項目）';
          }
          if (code === 'SW') {
            const coverage = savedCoverage(
              shownMetrics,
              new Set(grouped.keys()),
              new Set(recentReference.map((record) => record.metric_id)),
              recentChecked,
            );
            summary +=
              ' ｜ 過去の保存値含む ' +
              coverage.available +
              ' / ' +
              coverage.total +
              (coverage.unchecked ? '（未確認 ' + coverage.unchecked + '項目）' : '');
          }
          if (heading.textContent !== summary) heading.textContent = summary;
          const populateOnOpen = () => {
            const cancel = appendObservationDetailOnOpen(
              group,
              (fragment) => {
                const body = el('div');
                body.dataset.auditBody = '';
                if (code === 'AST') body.append(astronomyRegionControl(grouped, 'audit'));
                if (code === 'UP') {
                  const controls = el('div', '', 'world517-controls');
                  const region = el('select');
                  region.setAttribute('aria-label', '高層気象の地域');
                  region.append(new Option('全国・全保存地点', 'all'));
                  for (const name of [
                    '北海道',
                    '東北',
                    '関東',
                    '中部',
                    '近畿',
                    '中国',
                    '四国',
                    '九州・沖縄',
                  ]) {
                    region.append(new Option(name, name));
                  }
                  region.value = upperAuditRegion;
                  const kind = el('select');
                  kind.setAttribute('aria-label', '高層気象のデータ種別');
                  kind.append(new Option('全データ種別', 'all'));
                  for (const type of ['OBS', 'DERIVED', 'ANALYSIS', 'FCST', 'CALC']) {
                    kind.append(new Option(types[type], type));
                  }
                  kind.value = upperAuditKind;
                  region.onchange = kind.onchange = () => {
                    upperAuditRegion = region.value;
                    upperAuditKind = kind.value;
                    auditGroups.add('UP');
                    draw();
                  };
                  controls.append(region, kind);
                  body.append(
                    controls,
                    el('small', '読込済みの保存値を絞り込みます。地点別実測の照会は別枠です。'),
                    upperStationPanel(),
                  );
                }
                if (code === 'AIR') body.append(airResearchPanel());
                if (code === 'SEA') {
                  body.append(
                    el(
                      'small',
                      '保存実績：選択日・期間統計、過去の保存値、最新の採水観測、ピーク周期の翌3日以内の保存済み予報。選択日への転記はしません。',
                      'muted',
                    ),
                  );
                }
                const grid = el('div', '', 'world517-audit-grid');
                grid.append(...cards.map((card) => auditCard(card, top)));
                body.append(grid);
                fragment.append(body);
              },
              panel,
            );
            pendingAuditDetails.set(group, cancel);
          };
          group.ontoggle = () => {
            if (group.hidden || group.parentElement !== groups) return;
            if (group.open) {
              auditGroups.add(code);
              return;
            }
            auditGroups.delete(code);
            const body = group.querySelector(':scope > [data-audit-body]');
            if (body) {
              body.remove();
              populateOnOpen();
            }
          };
          populateOnOpen();
        }
      }
      if (!groups.querySelector('[data-audit-group]:not([hidden])')) {
        groups.append(el('p', '条件に該当する項目なし'));
      }
    }
    input.oninput = () => {
      auditQuery = input.value;
      draw();
    };
    filter.onchange = () => {
      auditFilter = filter.value;
      draw();
    };
    const summary = header.firstElementChild;
    const previousSummary = panel.querySelector(':scope > summary');
    if (previousSummary) {
      if (previousSummary.textContent !== summary.textContent)
        previousSummary.textContent = summary.textContent;
      summary.remove();
    } else panel.prepend(summary);
    if (previousHeader) previousHeader.replaceWith(header);
    else panel.append(header);
    if (!groups.parentNode) panel.append(groups);
    if (!previousPanel) root.prepend(panel);
    draw();
    if (focusedControl === 'search') {
      input.focus({ preventScroll: true });
      input.setSelectionRange(...selection);
    } else if (focusedControl === 'select-one') filter.focus({ preventScroll: true });
    else if (focusedMetric) {
      const target = panel.querySelector(`article[data-metric-id="${focusedMetric}"]`);
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
  }
  function installComparisonStyle() {
    let style = el('style');
    style.textContent = `.world517-audit small,.world517-audit-item small{display:block;line-height:1.5;overflow-wrap:anywhere;color:var(--mut)}.world517-controls{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}.world517-controls input,.world517-controls select{max-width:100%;min-width:0}.world517-audit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:8px;margin-top:8px}.world517-audit-item:focus{outline:2px solid var(--accent);outline-offset:2px}.world517-audit-item{min-width:0;border:1px solid var(--line);border-radius:8px;padding:8px;overflow-wrap:anywhere}.world517-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,90px),1fr));gap:4px;margin:7px 0}.world517-cell{border:1px solid var(--line);padding:4px;border-radius:5px;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.world517-cell strong,.world517-cell span{display:block;font-size:12px;line-height:1.5}.world517-cell .world517-up{color:#dc2626;font-weight:800}.world517-cell .world517-down{color:#2563eb;font-weight:800}.world517-cell small{display:block;font-size:10px;line-height:1.4;color:var(--mut)}@media(max-width:550px){.world517-audit-grid{grid-template-columns:1fr}.world517-strip{grid-template-columns:1fr}.world517-cell strong,.world517-cell span{font-size:12px}}`;
    style.textContent += `.world517-audit-item .world524-card-title{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px}.world517-audit-item .world524-card-title>strong,.world517-audit-item .world524-card-title>small{flex:0 0 100%}.world517-audit-item button[data-encyclopedia]{min-height:36px;padding:5px 9px;font-size:12px;margin:0;background:transparent;color:var(--mut)}.world517-audit-item .world524-card-title>button[data-encyclopedia]{margin-inline-start:0;max-width:100%}.world517-audit-item .world503-line{padding:6px 0}.world517-audit-item details>summary{font-size:13px}`;
    document.head.append(style);
  }

  /* 5.2.3 encyclopedia: static content + existing authenticated personal store; read-only observations. */
  let encScript;
  function encLoad() {
    if (window.WorldEncyclopedia) return Promise.resolve(window.WorldEncyclopedia);
    if (!encScript) {
      encScript = new Promise((resolve, reject) => {
        let sc = el('script');
        sc.src = './world-encyclopedia.js?v=6.0-chart-layers-backdrop566';
        sc.onload = () =>
          window.WorldEncyclopedia
            ? resolve(window.WorldEncyclopedia)
            : reject(Error('解説機能が読み込めません'));
        sc.onerror = () => {
          sc.remove();
          reject(Error('解説機能の読込失敗'));
        };
        document.head.append(sc);
      }).catch((e) => {
        encScript = null;
        throw e;
      });
    }
    return encScript;
  }
  function encStrictKey(r) {
    let p = r.payload,
      e = p.extra || {},
      l = p.location || {},
      a = Date.parse(p.valid_from),
      b = Date.parse(p.valid_to);
    return JSON.stringify([
      comparisonKey(r),
      p.dataset_id || '',
      p.adapter_version || '',
      p.status || '',
      l.latitude ?? null,
      l.longitude ?? null,
      l.altitude ?? null,
      l.depth ?? null,
      l.datum ?? null,
      e.datum ?? null,
      e.variable ?? null,
      e.series_id ?? null,
      e.period_type ?? null,
      e.aggregation ?? null,
      e.aggregation_method ?? null,
      e.aggregation_window ?? null,
      e.height ?? null,
      e.depth ?? null,
      e.height_m ?? null,
      e.depth_m ?? null,
      e.pressure_hpa ?? null,
      e.time_basis ?? null,
      e.window ?? null,
      Number.isFinite(a) && Number.isFinite(b)
        ? [a - Date.parse(r.local_date + 'T00:00:00Z'), b - a]
        : null,
    ]);
  }
  const FORECAST_FIELDS = {
    'WX.29': ['cloud_cover', '%', 0, 100],
    'WX.30': ['cloud_cover_low', '%', 0, 100],
    'WX.31': ['cloud_cover_mid', '%', 0, 100],
    'WX.32': ['cloud_cover_high', '%', 0, 100],
    'WX.33': ['visibility', 'm', 0, 1000000],
    'WX.34': ['apparent_temperature', '°C', -150, 150],
  };
  let forecastPreview = new Map();
  let forecastNotice = '当日の予報を確認中';
  async function loadForecastPreview(day, serial) {
    if (
      day !== today() ||
      Object.keys(FORECAST_FIELDS).every((id) =>
        current.some((row) => row.metric_id === id && numeric(row) && row.data_type === 'FCST'),
      )
    )
      return;
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.search = new URLSearchParams({
      latitude: '34.71',
      longitude: '135.47',
      timezone: 'Asia/Tokyo',
      start_date: day,
      end_date: day,
      hourly: Object.values(FORECAST_FIELDS)
        .map((field) => field[0])
        .join(','),
    });
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000), credentials: 'omit' });
      if (!response.ok) throw Error('forecast unavailable');
      const data = await response.json();
      if (serial !== token) return;
      const times = data.hourly?.time;
      if (
        data.utc_offset_seconds !== 32400 ||
        !Number.isFinite(data.latitude) ||
        !Number.isFinite(data.longitude) ||
        Math.abs(data.latitude - 34.71) > 0.6 ||
        Math.abs(data.longitude - 135.47) > 0.6 ||
        !Array.isArray(times) ||
        times.length !== 24 ||
        !times.every((time, hour) => time === day + 'T' + String(hour).padStart(2, '0') + ':00')
      )
        throw Error('forecast coverage mismatch');
      for (const [id, [variable, unit, min, max]] of Object.entries(FORECAST_FIELDS)) {
        const values = data.hourly[variable];
        if (
          data.hourly_units?.[variable] !== unit ||
          !Array.isArray(values) ||
          values.length !== 24 ||
          !values.every((v) => Number.isFinite(v) && v >= min && v <= max)
        )
          continue;
        const row = {
          metric_id: id,
          local_date: day,
          data_type: 'FCST',
          source_id: 'om_hourly',
          location_id:
            'tsukamoto-grid:' + data.latitude.toFixed(4) + ',' + data.longitude.toFixed(4),
        };
        row.payload = {
          ...row,
          value_numeric: values.reduce((sum, v) => sum + v, 0) / 24,
          canonical_unit: unit === '°C' ? '℃' : unit,
          valid_from: day + 'T00:00:00+09:00',
          valid_to: shift(day, 1) + 'T00:00:00+09:00',
          status: 'FORECAST',
          fetched_at: new Date().toISOString(),
          source_url: url.href,
          location: {
            name: '塚本周辺モデル格子',
            latitude: data.latitude,
            longitude: data.longitude,
          },
          attribution: 'Open-Meteo',
          coverage: { valid_hours: 24, expected: 24 },
          extra: { variable, aggregation: 'mean', hourly_values: values, direct_forecast: true },
        };
        forecastPreview.set(id, row);
      }
      forecastNotice = '当日の予報は24時間分がそろっていません。次回の読込時に再確認します。';
    } catch {
      if (serial !== token) return;
      forecastNotice = '当日の予報を取得できませんでした。次回の読込時に再確認します。';
    }
    scheduleObservationRender(serial);
  }
  function encRecords(id, day) {
    if (day !== currentDate) return [];
    let list = periodicIds.has(id)
      ? periodReference.filter((r) => r.metric_id === id)
      : current.filter((r) => r.metric_id === id);
    let out = new Map();
    for (let r of list) {
      let k = encStrictKey(r),
        old = out.get(k);
      if (
        !old ||
        r.local_date > old.local_date ||
        (r.local_date === old.local_date &&
          String(r.payload.fetched_at) >= String(old.payload.fetched_at))
      )
        out.set(k, r);
    }
    if (!out.size && FORECAST_FIELDS[id]) {
      if (forecastPreview.has(id)) return [forecastPreview.get(id)];
      return latestPastNumeric([...comparisonRows, ...recentReference], id, day);
    }
    return [...out.values()];
  }
  const encHistoryCache = new Map();
  // AIR.07 p4: regional explorer; catalog is generated from air07_regions.json.
  const air07Catalog = {
    version: 'air07-regions-p4',
    verified_catalog_as_of: '2026-04-01',
    sources: {
      status: 'https://taiki.kankyo.pref.osaka.jp/status/',
      station: 'https://taiki.kankyo.pref.osaka.jp/download/secchi/',
      daily: 'https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/?day=&itemSelect=0',
      forecast: 'https://open-meteo.com/en/docs/air-quality-api',
      municipalities: 'https://www.pref.osaka.lg.jp/o040060/shinko/shichoson_gaiyou/index.html',
      representative_coordinates:
        'https://hspnext.sakura.ne.jp/leaflet/todoufuken/html/prefcode.html',
      toyonaka_station_confirmation:
        'https://www.city.toyonaka.osaka.jp/machi/kankyoseisaku/hozen_kougai/taiki/taikikankyojoho.html',
    },
    stations: [
      {
        code: '252',
        region: '大阪市',
        area: '西淀川区',
        owner: '大阪市',
        name: '出来島小学校',
        type: '自排',
        address: '大阪市西淀川区出来島2-2-24',
      },
      {
        code: '202',
        region: '大阪市',
        area: '此花区',
        owner: '大阪市',
        name: '此花区役所',
        type: '一般',
        address: '大阪市此花区春日出北1-8-4',
      },
      {
        code: '107',
        region: '大阪市',
        area: '中央区',
        owner: '大阪府',
        name: '国設大阪',
        type: '一般',
        address: '大阪市中央区大手前4-1-67',
      },
      {
        code: '208',
        region: '大阪市',
        area: '城東区',
        owner: '大阪市',
        name: '聖賢小学校',
        type: '一般',
        address: '大阪市城東区新喜多2-4-35',
      },
      {
        code: '210',
        region: '大阪市',
        area: '平野区',
        owner: '大阪市',
        name: '摂陽中学校',
        type: '一般',
        address: '大阪市平野区平野西3-4-7',
      },
      {
        code: '215',
        region: '大阪市',
        area: '住之江区',
        owner: '大阪市',
        name: '南港中央公園',
        type: '一般',
        address: '大阪市住之江区南港東8-5',
      },
      {
        code: '651',
        region: '豊中市',
        area: '千里',
        owner: '豊中市',
        name: '豊中市千里',
        type: '自排',
        address: '豊中市新千里西町1-1-3',
      },
      {
        code: '703',
        region: '吹田市',
        area: '北千里',
        owner: '吹田市',
        name: '吹田市北千里局',
        aliases: ['吹田市北千里'],
        type: '一般',
        address: '吹田市藤白台1-1-50',
      },
      {
        code: '753',
        region: '吹田市',
        area: '寿町',
        owner: '吹田市',
        name: '吹田簡易裁判所',
        type: '自排',
        address: '吹田市寿町1-5-5',
      },
      {
        code: '302',
        region: '堺市',
        area: '西区',
        owner: '堺市',
        name: '浜寺',
        type: '一般',
        address: '堺市西区浜寺船尾町西5-60',
      },
      {
        code: '304',
        region: '堺市',
        area: '堺区',
        owner: '堺市',
        name: '三宝',
        type: '一般',
        address: '堺市堺区三宝町5-286',
      },
      {
        code: '168',
        region: '四條畷市',
        owner: '大阪府',
        name: '国設四條畷',
        type: '自排',
        address: '四條畷市江瀬美町12-11',
      },
      {
        code: '109',
        region: '茨木市',
        owner: '大阪府',
        name: '茨木市役所',
        type: '一般',
        address: '茨木市駅前3-8-13',
      },
      {
        code: '112',
        region: '高石市',
        owner: '大阪府',
        name: '高石中学校',
        type: '一般',
        address: '高石市東羽衣6-6-45',
      },
      {
        code: '121',
        region: '富田林市',
        owner: '大阪府',
        name: '富田林市役所',
        type: '一般',
        address: '富田林市常盤町1-1',
      },
      {
        code: '129',
        region: '岸和田市',
        owner: '大阪府',
        name: '岸和田中央公園',
        type: '一般',
        address: '岸和田市西之内町279-2',
      },
      {
        code: '301',
        region: '堺市',
        owner: '堺市',
        name: '少林寺',
        type: '一般',
        address: '堺市堺区少林寺町東4-1-1',
      },
      {
        code: '305',
        region: '堺市',
        owner: '堺市',
        name: '若松台',
        type: '一般',
        address: '堺市南区若松台3-34-1',
      },
      {
        code: '307',
        region: '堺市',
        owner: '堺市',
        name: '石津',
        type: '一般',
        address: '堺市西区浜寺石津町中2-3-28',
      },
      {
        code: '311',
        region: '堺市',
        owner: '堺市',
        name: '深井',
        type: '一般',
        address: '堺市中区深井水池町3214',
      },
      {
        code: '313',
        region: '堺市',
        owner: '堺市',
        name: '金岡南',
        type: '一般',
        address: '堺市北区金岡町1182-1',
      },
      {
        code: '603',
        region: '豊中市',
        owner: '豊中市',
        name: '豊中市役所',
        type: '一般',
        address: '豊中市中桜塚3丁目6番',
        catalog_note:
          '設置履歴の局名表記に不整合あり。2026年4月測定実施状況と豊中市公式ページの所在地・局種別を照合。日報は豊中市役所・一般局の一致のみ許容。',
      },
      {
        code: '801',
        region: '東大阪市',
        owner: '東大阪市',
        name: '東大阪市西保健センター',
        type: '一般',
        address: '東大阪市高井田元町2-8-27',
      },
      {
        code: '802',
        region: '東大阪市',
        owner: '東大阪市',
        name: '東大阪市六万寺',
        type: '一般',
        address: '東大阪市南四条町3-33',
      },
      {
        code: '851',
        region: '東大阪市',
        owner: '東大阪市',
        name: '東大阪市環境衛生検査センター',
        type: '自排',
        address: '東大阪市西岩田3-3-2',
      },
      {
        code: '952',
        region: '枚方市',
        owner: '枚方市',
        name: '中振',
        type: '自排',
        address: '枚方市南中振3-294-8',
      },
      {
        code: '2151',
        region: '高槻市',
        owner: '高槻市',
        name: '高槻市役所',
        type: '自排',
        address: '高槻市桃園町2-1',
      },
      {
        code: '2202',
        region: '八尾市',
        owner: '八尾市',
        name: '八尾市保健所',
        type: '一般',
        address: '八尾市清水町1-2-5',
      },
      {
        code: '2203',
        region: '八尾市',
        owner: '八尾市',
        name: '水越',
        type: '一般',
        address: '八尾市水越3-70',
      },
      {
        code: '2301',
        region: '寝屋川市',
        owner: '寝屋川市',
        name: '成田',
        type: '一般',
        address: '寝屋川市成田町3-6',
      },
      {
        code: '1103',
        region: '守口市',
        owner: '守口市',
        name: '大日測定局',
        type: '一般',
        address: '守口市大日町3-168',
      },
      {
        code: '1201',
        region: '門真市',
        owner: '門真市',
        name: '門真市役所',
        type: '一般',
        address: '門真市中町1-1',
      },
      {
        code: '1202',
        region: '門真市',
        owner: '門真市',
        name: '門真市南',
        type: '一般',
        address: '門真市三ツ島1-6',
      },
      {
        code: '2402',
        region: '茨木市',
        owner: '茨木市',
        name: '耳原小学校',
        type: '一般',
        address: '茨木市耳原2-20-55',
      },
    ],
    forecast_points: [
      {
        id: 'tsukamoto',
        region: '大阪市',
        name: '塚本周辺（既存系列）',
        lat: 34.71,
        lon: 135.47,
        legacy: true,
      },
      {
        id: 'osaka-central',
        region: '大阪市',
        name: '大阪市中心部（代表座標）',
        lat: 34.69,
        lon: 135.5,
      },
      {
        id: 'toyonaka',
        region: '豊中市',
        name: '豊中市中心部（代表座標）',
        lat: 34.78,
        lon: 135.47,
      },
      { id: 'suita', region: '吹田市', name: '吹田市中心部（代表座標）', lat: 34.76, lon: 135.52 },
      { id: 'sakai', region: '堺市', name: '堺市中心部（代表座標）', lat: 34.57, lon: 135.48 },
      {
        id: 'osaka-muni-03',
        region: '岸和田市',
        name: '岸和田市（概略代表座標）',
        lat: 34.46,
        lon: 135.37,
      },
      {
        id: 'osaka-muni-05',
        region: '池田市',
        name: '池田市（概略代表座標）',
        lat: 34.82,
        lon: 135.43,
      },
      {
        id: 'osaka-muni-07',
        region: '泉大津市',
        name: '泉大津市（概略代表座標）',
        lat: 34.5,
        lon: 135.41,
      },
      {
        id: 'osaka-muni-08',
        region: '高槻市',
        name: '高槻市（概略代表座標）',
        lat: 34.85,
        lon: 135.62,
      },
      {
        id: 'osaka-muni-09',
        region: '貝塚市',
        name: '貝塚市（概略代表座標）',
        lat: 34.44,
        lon: 135.36,
      },
      {
        id: 'osaka-muni-10',
        region: '守口市',
        name: '守口市（概略代表座標）',
        lat: 34.74,
        lon: 135.56,
      },
      {
        id: 'osaka-muni-11',
        region: '枚方市',
        name: '枚方市（概略代表座標）',
        lat: 34.81,
        lon: 135.65,
      },
      {
        id: 'osaka-muni-12',
        region: '茨木市',
        name: '茨木市（概略代表座標）',
        lat: 34.82,
        lon: 135.57,
      },
      {
        id: 'osaka-muni-13',
        region: '八尾市',
        name: '八尾市（概略代表座標）',
        lat: 34.63,
        lon: 135.6,
      },
      {
        id: 'osaka-muni-14',
        region: '泉佐野市',
        name: '泉佐野市（概略代表座標）',
        lat: 34.41,
        lon: 135.33,
      },
      {
        id: 'osaka-muni-15',
        region: '富田林市',
        name: '富田林市（概略代表座標）',
        lat: 34.5,
        lon: 135.6,
      },
      {
        id: 'osaka-muni-16',
        region: '寝屋川市',
        name: '寝屋川市（概略代表座標）',
        lat: 34.77,
        lon: 135.63,
      },
      {
        id: 'osaka-muni-17',
        region: '河内長野市',
        name: '河内長野市（概略代表座標）',
        lat: 34.46,
        lon: 135.56,
      },
      {
        id: 'osaka-muni-18',
        region: '松原市',
        name: '松原市（概略代表座標）',
        lat: 34.58,
        lon: 135.55,
      },
      {
        id: 'osaka-muni-19',
        region: '大東市',
        name: '大東市（概略代表座標）',
        lat: 34.71,
        lon: 135.62,
      },
      {
        id: 'osaka-muni-20',
        region: '和泉市',
        name: '和泉市（概略代表座標）',
        lat: 34.48,
        lon: 135.42,
      },
      {
        id: 'osaka-muni-21',
        region: '箕面市',
        name: '箕面市（概略代表座標）',
        lat: 34.83,
        lon: 135.47,
      },
      {
        id: 'osaka-muni-22',
        region: '柏原市',
        name: '柏原市（概略代表座標）',
        lat: 34.58,
        lon: 135.63,
      },
      {
        id: 'osaka-muni-23',
        region: '羽曳野市',
        name: '羽曳野市（概略代表座標）',
        lat: 34.56,
        lon: 135.61,
      },
      {
        id: 'osaka-muni-24',
        region: '門真市',
        name: '門真市（概略代表座標）',
        lat: 34.74,
        lon: 135.59,
      },
      {
        id: 'osaka-muni-25',
        region: '摂津市',
        name: '摂津市（概略代表座標）',
        lat: 34.78,
        lon: 135.56,
      },
      {
        id: 'osaka-muni-26',
        region: '高石市',
        name: '高石市（概略代表座標）',
        lat: 34.52,
        lon: 135.44,
      },
      {
        id: 'osaka-muni-27',
        region: '藤井寺市',
        name: '藤井寺市（概略代表座標）',
        lat: 34.57,
        lon: 135.6,
      },
      {
        id: 'osaka-muni-28',
        region: '東大阪市',
        name: '東大阪市（概略代表座標）',
        lat: 34.68,
        lon: 135.6,
      },
      {
        id: 'osaka-muni-29',
        region: '泉南市',
        name: '泉南市（概略代表座標）',
        lat: 34.37,
        lon: 135.27,
      },
      {
        id: 'osaka-muni-30',
        region: '四條畷市',
        name: '四條畷市（概略代表座標）',
        lat: 34.74,
        lon: 135.64,
      },
      {
        id: 'osaka-muni-31',
        region: '交野市',
        name: '交野市（概略代表座標）',
        lat: 34.79,
        lon: 135.68,
      },
      {
        id: 'osaka-muni-32',
        region: '大阪狭山市',
        name: '大阪狭山市（概略代表座標）',
        lat: 34.5,
        lon: 135.56,
      },
      {
        id: 'osaka-muni-33',
        region: '阪南市',
        name: '阪南市（概略代表座標）',
        lat: 34.36,
        lon: 135.24,
      },
      {
        id: 'osaka-muni-34',
        region: '島本町',
        name: '島本町（概略代表座標）',
        lat: 34.88,
        lon: 135.66,
      },
      {
        id: 'osaka-muni-35',
        region: '豊能町',
        name: '豊能町（概略代表座標）',
        lat: 34.92,
        lon: 135.49,
      },
      {
        id: 'osaka-muni-36',
        region: '能勢町',
        name: '能勢町（概略代表座標）',
        lat: 34.97,
        lon: 135.41,
      },
      {
        id: 'osaka-muni-37',
        region: '忠岡町',
        name: '忠岡町（概略代表座標）',
        lat: 34.49,
        lon: 135.4,
      },
      {
        id: 'osaka-muni-38',
        region: '熊取町',
        name: '熊取町（概略代表座標）',
        lat: 34.4,
        lon: 135.36,
      },
      {
        id: 'osaka-muni-39',
        region: '田尻町',
        name: '田尻町（概略代表座標）',
        lat: 34.39,
        lon: 135.29,
      },
      {
        id: 'osaka-muni-40',
        region: '岬町',
        name: '岬町（概略代表座標）',
        lat: 34.32,
        lon: 135.14,
      },
      {
        id: 'osaka-muni-41',
        region: '太子町',
        name: '太子町（概略代表座標）',
        lat: 34.52,
        lon: 135.65,
      },
      {
        id: 'osaka-muni-42',
        region: '河南町',
        name: '河南町（概略代表座標）',
        lat: 34.49,
        lon: 135.63,
      },
      {
        id: 'osaka-muni-43',
        region: '千早赤阪村',
        name: '千早赤阪村（概略代表座標）',
        lat: 34.46,
        lon: 135.62,
      },
    ],
    municipalities: [
      '大阪市',
      '堺市',
      '岸和田市',
      '豊中市',
      '池田市',
      '吹田市',
      '泉大津市',
      '高槻市',
      '貝塚市',
      '守口市',
      '枚方市',
      '茨木市',
      '八尾市',
      '泉佐野市',
      '富田林市',
      '寝屋川市',
      '河内長野市',
      '松原市',
      '大東市',
      '和泉市',
      '箕面市',
      '柏原市',
      '羽曳野市',
      '門真市',
      '摂津市',
      '高石市',
      '藤井寺市',
      '東大阪市',
      '泉南市',
      '四條畷市',
      '交野市',
      '大阪狭山市',
      '阪南市',
      '島本町',
      '豊能町',
      '能勢町',
      '忠岡町',
      '熊取町',
      '田尻町',
      '岬町',
      '太子町',
      '河南町',
      '千早赤阪村',
    ],
  };
  function osakaAirHourlyValues(row, unit) {
    const payload = row?.payload;
    const extra = payload?.extra;
    const values = extra?.hourly_values;
    return payload?.canonical_unit === unit &&
      extra?.hourly_start_jst === row.local_date + 'T00:00' &&
      Array.isArray(values) &&
      values.length === 24 &&
      (row.data_type !== 'OBS' || extra.hourly_time_convention === 'interval_end_1_to_24_JST')
      ? values
      : null;
  }
  const AIR_FORECAST_INTERVAL_COUNT = 23;
  function forecastObservationIntervals(values, day, fetchedAt, isValid) {
    const midnight = Date.parse(day + 'T00:00:00+09:00');
    const acquired = Date.parse(fetchedAt);
    // Each interval uses two same-day instantaneous endpoints and a forecast already available at its start.
    return Array.from({ length: AIR_FORECAST_INTERVAL_COUNT }, (_, index) => {
      const start = values[index],
        end = values[index + 1];
      return acquired <= midnight + index * 3600000 && isValid(start) && isValid(end)
        ? (start + end) / 2
        : null;
    });
  }
  const airMean = (values) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const airNumber = (value) => Number(value.toFixed(3)).toLocaleString('ja-JP');

  function air07Value(r) {
    if (!r) return '— 未取得';
    if (r.metric_id !== 'AIR.07' || r.data_type !== 'OBS' || r.source_id !== 'osaka_so2_obs')
      return displayValue(r);
    const xs = osakaAirHourlyValues(r, 'μg/m³');
    if (!xs) return '— 有効時別値未確認';
    const i = xs.findLastIndex((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0);
    return i < 0 ? '— 実測欠測' : xs[i].toFixed(3) + ' μg/m³（最新1時間値）';
  }
  function air07RegionHeader(c, root, refresh) {
    const st = air07Catalog.stations,
      points = air07Catalog.forecast_points,
      items = [
        ...st.map((s) => ({
          ...s,
          id: 'obs:' + s.code,
          kind: 'OBS',
          label: s.name + '（' + s.type + '局）',
        })),
        ...points.map((s) => ({
          ...s,
          id: 'fc:' + s.id,
          point: s.id,
          kind: 'FCST',
          label: s.name,
        })),
      ];
    const good = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0,
      fmtN = (v) => (good(v) ? v.toFixed(3) : '—');
    const exact = (r, x) =>
      r.metric_id === 'AIR.07' &&
      r.local_date === c.day &&
      r.data_type === x.kind &&
      (x.kind === 'OBS'
        ? r.source_id === 'osaka_so2_obs' && r.location_id === 'osaka-air:' + x.code
        : x.legacy
          ? r.source_id === 'om_air'
          : r.source_id === 'om_air07_region' && r.payload.extra?.point_id === x.point);
    const rows = (x) =>
      c.rows
        .filter((r) => exact(r, x))
        .sort((a, b) => String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)));
    const fromRow = (r) => items.find((x) => r && exact(r, x));
    if (!c.air07Region)
      c.air07Region = {
        id: fromRow(c.r)?.id || 'obs:252',
        pins: [],
        filter: 'all',
        kind: fromRow(c.r)?.kind || 'OBS',
        snapshot: null,
      };
    const state = c.air07Region;
    state.kind = state.kind || items.find((x) => x.id === state.id)?.kind || 'OBS';
    const pool = items.filter(
        (x) => x.kind === state.kind && (state.filter === 'all' || x.region === state.filter),
      ),
      selected = pool.find((x) => x.id === state.id) || pool[0] || null,
      available = selected ? rows(selected) : [];
    state.id = selected?.id || '';
    const r = available.find((x) => x.record_id === state.snapshot) || available[0] || null;
    c.r = r;
    const p = r?.payload,
      e = p?.extra || {};
    const block = el('section', '', 'world503-line');
    block.style.cssText = 'display:grid;gap:8px;min-width:0;max-width:100%';
    root.append(block);
    const choose = (label, options, value, fn) => {
      const l = el('label', label + '：');
      l.style.cssText = 'display:grid;gap:4px;min-width:0';
      const s = el('select');
      s.style.cssText = 'width:100%;max-width:100%;min-width:0';
      s.setAttribute('aria-label', label);
      for (const [v, t] of options) {
        const o = el('option', t);
        o.value = v;
        s.append(o);
      }
      s.value = value;
      s.onchange = () => fn(s.value);
      l.append(s);
      block.append(l);
      return s;
    };
    function pick(x) {
      state.id = x?.id || '';
      state.snapshot = null;
      c.r = x ? rows(x)[0] || null : null;
      c.history = null;
      c.historyError = '';
      c.days = 0;
      c.busy = false;
      c.request++;
      refresh();
    }
    const vals = (row) => osakaAirHourlyValues(row, 'μg/m³') || [];
    const regions = ['all', ...air07Catalog.municipalities];
    choose(
      '地域',
      regions.map((x) => [
        x,
        x === 'all'
          ? '大阪府全域（43市町村）'
          : x + '（SO₂実測 ' + st.filter((t) => t.region === x).length + '局）',
      ]),
      state.filter,
      (x) => {
        state.filter = x;
        pick(
          items.find(
            (t) => t.kind === state.kind && (x === 'all' || t.region === x) && t.id === state.id,
          ) || items.find((t) => t.kind === state.kind && (x === 'all' || t.region === x)),
        );
      },
    );
    choose(
      'データ系統',
      [
        ['OBS', '実測（地上測定局）'],
        ['FCST', '予報（CAMSモデル）'],
      ],
      state.kind,
      (k) => {
        state.kind = k;
        pick(
          items.find(
            (x) =>
              x.kind === k &&
              (state.filter === 'all' || x.region === state.filter) &&
              x.region === selected?.region,
          ) ||
            items.find(
              (x) => x.kind === k && (state.filter === 'all' || x.region === state.filter),
            ),
        );
      },
    );
    if (!selected) {
      block.append(
        el('strong', '— SO₂実測局なし'),
        el(
          'small',
          '2026年4月の公式測定実施状況では、選択した市町村にSO₂測定局がありません。予報系統に切り替えると地域のモデル値を選べます。実測値の代用にはしません。',
        ),
      );
    } else {
      choose(
        '観測点・表示系列',
        pool.map((x) => [
          x.id,
          x.region +
            ' ｜ ' +
            (x.area ? x.area + ' ｜ ' : '') +
            x.label +
            ' ｜ ' +
            (rows(x).length ? '保存あり' : '未取得'),
        ]),
        selected.id,
        (id) => pick(items.find((x) => x.id === id)),
      );
      if (selected.kind === 'FCST' && available.length > 1)
        choose(
          '予報取得履歴',
          available.map((x) => [x.record_id, fmt(x.payload.fetched_at) + ' JST']),
          r?.record_id || '',
          (id) => {
            state.snapshot = id;
            c.r = available.find((x) => x.record_id === id);
            c.history = null;
            c.historyError = '';
            c.days = 0;
            c.busy = false;
            c.request++;
            refresh();
          },
        );
      const values = vals(r),
        valid = values.filter(good),
        last = values.findLastIndex(good);
      const value = el('strong', r ? air07Value(r) : '— 未取得');
      value.style.cssText = 'font-size:1.25em;color:#087e70';
      block.append(value);
      if (!r)
        block.append(
          el(
            'small',
            '公式測定局・予報地点の候補です。対象日の保存値はまだありません。予報値で実測を補完しません。',
          ),
        );
      else if (selected.kind === 'OBS') {
        block.append(
          el(
            'small',
            '測定終了：' +
              (e.latest_end ? fmt(e.latest_end) + ' JST' : '不明') +
              ' ｜ 原値：' +
              (good(e.latest_ppb) ? e.latest_ppb + ' ppb' : '不明'),
          ),
          el(
            'strong',
            (valid.length === 24 ? '日平均速報：' : '途中平均：') + fmtN(airMean(valid)) + ' μg/m³',
          ),
          el(
            'small',
            valid.length +
              '/24時間（' +
              (valid.length === 24 ? '速報・確定値ではない' : '日平均未確定') +
              '）',
          ),
        );
      } else
        block.append(
          el(
            'small',
            '対象日 ' +
              c.day +
              ' 00:00～23:00 JSTの時別瞬時値平均（' +
              valid.length +
              '/24時刻）｜ 実測ではない',
          ),
        );
      const meta = el('details');
      meta.append(el('summary', '詳細：定義・取得経路・原本・時刻'));
      const line = (k, v) => meta.append(el('p', k + '：' + (v ?? '不明')));
      if (selected.kind === 'OBS') {
        line('定義', '地上測定器が採取した大気のSO₂ 1時間値。原値ppb、25℃・101325 Paの参考換算');
        line(
          '取得経路',
          selected.name +
            ' → ' +
            selected.owner +
            ' → 大阪府項目別日報 → GitHub Actions → Supabase → UI',
        );
        line('局番号・住所', selected.code + ' ｜ ' + selected.address);
        if (selected.catalog_note) line('台帳注記', selected.catalog_note);
        line('測定終了', e.latest_end ? fmt(e.latest_end) + ' JST' : '未取得');
        line('原典公表時刻', p?.issued_at ? fmt(p.issued_at) + ' JST' : '未公表・不明');
        meta.append(
          dataLink(air07Catalog.sources.status, '公式測定実施状況 ↗'),
          dataLink(air07Catalog.sources.station, '公式測定局台帳 ↗'),
        );
      } else {
        line('定義', 'CAMS数値予報。地上局の実測ではない。');
        line(
          '取得経路',
          '観測・排出量推計・気象条件 → ECMWF CAMS → Open-Meteo → GitHub Actions → Supabase → UI',
        );
        line('要求座標', `${selected.lat}, ${selected.lon}`);
        line(
          '応答格子',
          p?.location?.latitude != null
            ? `${p.location.latitude}, ${p.location.longitude}`
            : '未取得',
        );
        line('予報初期時刻', p?.model_run_at ? fmt(p.model_run_at) + ' JST' : '原典との対応未確認');
        line('発表時刻', p?.issued_at ? fmt(p.issued_at) + ' JST' : '未確認');
        line('対象期間', c.day + ' 00:00～23:00 JST');
        if (p?.fetched_at) {
          const a = Date.parse(c.day + 'T00:00:00+09:00'),
            t = Date.parse(p.fetched_at),
            fday = new Intl.DateTimeFormat('sv-SE', {
              timeZone: 'Asia/Tokyo',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            }).format(new Date(t));
          line('取得日からの暦日差', (Date.parse(c.day) - Date.parse(fday)) / 86400000 + '日');
          line(
            '取得時刻から対象時刻まで',
            ((a - t) / 3600000).toFixed(1) +
              '～' +
              ((a + 23 * 3600000 - t) / 3600000).toFixed(1) +
              '時間（負値は取得前。予報初期時刻からのリードタイムとは別）',
          );
          if (p.model_run_at)
            line(
              '予報リードタイム',
              ((a - Date.parse(p.model_run_at)) / 3600000).toFixed(1) +
                '～' +
                ((a + 23 * 3600000 - Date.parse(p.model_run_at)) / 3600000).toFixed(1) +
                '時間',
            );
        }
        line('空間解像度', 'CAMS Global 約45km。別の要求地点でも同一格子になることがあります。');
        meta.append(dataLink(air07Catalog.sources.forecast, '公式API仕様 ↗'));
      }
      line('Portal取得日時', p?.fetched_at ? fmt(p.fetched_at) + ' JST' : '未取得');
      if (p?.source_url) meta.append(dataLink(p.source_url, '取得元原典 ↗'));
      if (p?.raw_hash) line('原本SHA-256', p.raw_hash);
      block.append(meta);
      const pin = el('button', '＋ この系列を比較に追加', 'world523-open');
      pin.type = 'button';
      pin.disabled = !r || state.pins.some((x) => x.id === selected.id) || state.pins.length >= 4;
      pin.onclick = () => {
        state.pins.push({ id: selected.id, record: r });
        refresh();
      };
      block.append(pin);
    }
    const cmp = el('details');
    cmp.open = state.pins.length > 0;
    cmp.append(el('summary', '地域・系列比較（' + state.pins.length + '/4）'));
    cmp.append(
      el(
        'small',
        '同じ対象日の保存系列を比較。予報取得時点と時間区間を区別し、異なる格子・地点は参考比較。',
      ),
    );
    const pins = state.pins.map((x) => ({ item: items.find((t) => t.id === x.id), r: x.record }));
    for (const x of pins) {
      const d = el('div', '', 'world503-line');
      d.append(
        el('strong', x.item.label + ' ｜ ' + x.item.kind),
        el('small', air07Value(x.r)),
        el('small', '取得：' + fmt(x.r.payload.fetched_at) + ' JST'),
      );
      const rm = el('button', '比較から外す', 'world523-open');
      rm.type = 'button';
      rm.onclick = () => {
        state.pins = state.pins.filter((t) => t.id !== x.item.id);
        refresh();
      };
      d.append(rm);
      cmp.append(d);
    }
    if (pins.length >= 2) {
      const mixed = new Set(pins.map((x) => x.r.data_type)).size > 1;
      const isObs = pins.every((x) => x.r.data_type === 'OBS');
      const limit = mixed ? AIR_FORECAST_INTERVAL_COUNT : 24;
      const xs = pins.map(({ r }) => {
        const values = vals(r);
        return mixed && r.data_type === 'FCST'
          ? forecastObservationIntervals(values, c.day, r.payload.fetched_at, good)
          : values;
      });
      const aligned = [];
      for (let i = 0; i < limit; i++) {
        const values = xs.map((series) => series[i]);
        if (values.every(good)) aligned.push([i, values]);
      }
      cmp.append(
        el(
          'p',
          mixed
            ? '混合比較：予報両端瞬時値の平均を1時間値の近似とし、取得が観測区間開始以前の場合だけ比較。'
            : isObs
              ? '実測同士：同一有効1時間区間の平均。'
              : '予報同士：同一有効瞬時時刻の平均。',
        ),
        el('strong', '共通有効時間：' + aligned.length + ' / ' + limit),
      );
      if (aligned.length) {
        const base = airMean(aligned.map((x) => x[1][0]));
        for (let j = 0; j < pins.length; j++) {
          const avg = airMean(aligned.map((x) => x[1][j]));
          cmp.append(
            el(
              'p',
              pins[j].item.label +
                '：' +
                fmtN(avg) +
                ' μg/m³' +
                (j
                  ? ' ｜ 先頭との差 ' +
                    (avg - base >= 0 ? '+' : '') +
                    (avg - base).toFixed(3) +
                    ' μg/m³' +
                    (base > 0
                      ? '（' + (((avg - base) / base) * 100).toFixed(2) + '%）'
                      : '（基準0：割合なし）')
                  : ''),
            ),
          );
        }
      } else cmp.append(el('p', '比較不可：同じ時間の有効値不足、または予報取得条件不一致。'));
      const gridKeys = pins
        .filter((x) => x.r.data_type === 'FCST')
        .map((x) => {
          const l = x.r.payload.location || {};
          return l.latitude != null && l.longitude != null ? `${l.latitude},${l.longitude}` : null;
        })
        .filter(Boolean);
      if (new Set(gridKeys).size < gridKeys.length)
        cmp.append(el('p', '注意：同じ応答格子の予報を含みます。独立した地域観測ではありません。'));
    }
    block.append(
      cmp,
      el(
        'small',
        '対象日は世界観測の日付で変更。対象：大阪府43市町村・SO₂測定34局・予報44地点（塚本を含む）。モデル格子は市町村境界とは異なります。',
      ),
    );
  }

  // OSAKA AIR ALL P1 — independently stored official circle series.
  const osakaAirSpecs = {
    SO2: {
      index: 0,
      code: 'SO2',
      label: '二酸化硫黄',
      raw_unit: 'ppb',
      unit: 'μg/m³',
      scale: 2.618636932157251,
      aggregation: 'mean',
      metrics: ['AIR.07'],
    },
    NO: {
      index: 1,
      code: 'NO',
      label: '一酸化窒素',
      raw_unit: 'ppb',
      unit: 'ppb',
      scale: 1,
      aggregation: 'mean',
      metrics: ['AIR.05'],
    },
    NO2: {
      index: 2,
      code: 'NO2',
      label: '二酸化窒素',
      raw_unit: 'ppb',
      unit: 'μg/m³',
      scale: 1.8804311394867854,
      aggregation: 'mean',
      metrics: ['AIR.04'],
    },
    NOx: {
      index: 3,
      code: 'NOx',
      label: '窒素酸化物',
      raw_unit: 'ppb',
      unit: 'ppb',
      scale: 1,
      aggregation: 'mean',
      metrics: ['AIR.06'],
    },
    CO: {
      index: 4,
      code: 'CO',
      label: '一酸化炭素',
      raw_unit: '0.1ppm',
      unit: 'μg/m³',
      scale: 114.48862475169015,
      aggregation: 'mean',
      metrics: ['AIR.08'],
    },
    CH4: {
      index: 5,
      code: 'CH4',
      label: 'メタン',
      raw_unit: '0.01ppmC',
      unit: 'ppmC',
      scale: 0.01,
      aggregation: 'mean',
      metrics: ['AIR.30'],
    },
    NMHC: {
      index: 6,
      code: 'NMHC',
      label: '非メタン',
      raw_unit: '0.01ppmC',
      unit: 'ppmC',
      scale: 0.01,
      aggregation: 'mean',
      metrics: ['AIR.11'],
    },
    THC: {
      index: 7,
      code: 'THC',
      label: '全炭化水素',
      raw_unit: '0.01ppmC',
      unit: 'ppmC',
      scale: 0.01,
      aggregation: 'mean',
      metrics: ['AIR.31'],
    },
    Ox: {
      index: 8,
      code: 'Ox',
      label: '光化学オキシダント',
      raw_unit: 'ppb',
      unit: 'ppb',
      scale: 1,
      aggregation: 'mean',
      metrics: ['AIR.10'],
    },
    SPM: {
      index: 9,
      code: 'SPM',
      label: '浮遊粒子状物質',
      raw_unit: 'μg/m3',
      unit: 'μg/m³',
      scale: 1,
      aggregation: 'mean',
      metrics: ['AIR.03'],
    },
    WS: {
      index: 10,
      code: 'WS',
      label: '風速',
      raw_unit: '0.1m/s',
      unit: 'm/s',
      scale: 0.1,
      aggregation: 'mean',
      metrics: ['WX.15'],
    },
    WD: {
      index: 11,
      code: 'WD',
      label: '風向',
      raw_unit: 'なし',
      unit: '方位',
      scale: 1,
      aggregation: 'mode',
      metrics: ['WX.18'],
    },
    TEMP: {
      index: 12,
      code: 'TEMP',
      label: '気温',
      raw_unit: '0.1℃',
      unit: '℃',
      scale: 0.1,
      aggregation: 'mean',
      metrics: ['WX.04', 'WX.03'],
    },
    HUM: {
      index: 13,
      code: 'HUM',
      label: '湿度',
      raw_unit: '%',
      unit: '%',
      scale: 1,
      aggregation: 'mean',
      metrics: ['WX.08'],
    },
    PREP: {
      index: 14,
      code: 'PREP',
      label: '雨量',
      raw_unit: '0.1mm',
      unit: 'mm',
      scale: 0.1,
      aggregation: 'sum',
      metrics: ['WX.19'],
    },
    SR: {
      index: 15,
      code: 'SR',
      label: '日射量',
      raw_unit: '0.01MJ/m2',
      unit: 'MJ/m²',
      scale: 0.01,
      aggregation: 'sum',
      metrics: ['WX.25'],
    },
    TRAF: {
      index: 16,
      code: 'TRAF',
      label: '交通量',
      raw_unit: '10台',
      unit: '台',
      scale: 10,
      aggregation: 'sum',
      metrics: ['AIR.32'],
    },
    'PM2.5': {
      index: 17,
      code: 'PM2.5',
      label: '微小粒子状物質',
      raw_unit: 'μg/m3',
      unit: 'μg/m³',
      scale: 1,
      aggregation: 'mean',
      metrics: ['AIR.01'],
    },
  };
  const osakaAirByMetric = new Map(
    Object.values(osakaAirSpecs).flatMap((s) => s.metrics.map((m) => [m, s])),
  );
  const osakaAirSource = 'osaka_air_all_obs';
  const osakaAirSupports = (id) => osakaAirByMetric.has(id);
  const osakaAirObs = (r) =>
    r?.source_id === osakaAirSource &&
    r.data_type === 'OBS' &&
    r.payload.extra?.station_catalog?.status_circle === true;
  const osakaAirValid = (r) => {
    const e = r?.payload?.extra || {},
      s = osakaAirByMetric.get(r?.metric_id),
      values = s ? osakaAirHourlyValues(r, s.unit) : null;
    return osakaAirObs(r) && values && e.parameter_code === s.code
      ? values.map((v) =>
          s.code === 'WD'
            ? typeof v === 'string' &&
              /^(N|NNE|NE|ENE|E|ESE|SE|SSE|S|SSW|SW|WSW|W|WNW|NW|NNW|CALM)$/.test(v)
              ? v
              : null
            : typeof v === 'number' && Number.isFinite(v)
              ? v
              : null,
        )
      : [];
  };
  function osakaAirAgg(xs, s) {
    let a = xs.filter((x) => x !== null && x !== undefined);
    if (!a.length) return null;
    if (s.aggregation === 'mode') {
      let n = new Map();
      for (let x of a) n.set(x, (n.get(x) || 0) + 1);
      let m = Math.max(...n.values());
      return [...n]
        .filter((x) => x[1] === m)
        .map((x) => x[0])
        .sort()
        .join(' / ');
    }
    let total = a.reduce((x, y) => x + y, 0);
    return s.aggregation === 'sum' ? total : total / a.length;
  }
  const osakaAirFmt = (v) => (v == null ? '—' : typeof v === 'number' ? airNumber(v) : String(v));
  function osakaAirValue(r) {
    if (!osakaAirObs(r)) return air07Value(r);
    let xs = osakaAirValid(r),
      v = xs.findLast((x) => x != null);
    return v == null
      ? '— 有効実測値なし'
      : osakaAirFmt(v) + ' ' + r.payload.canonical_unit + '（最新1時間値）';
  }
  function osakaAirSummary(r, root) {
    const s = osakaAirByMetric.get(r.metric_id),
      xs = osakaAirValid(r),
      e = r.payload.extra,
      idx = xs.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0),
      last = idx.at(-1);
    root.append(seriesBadge('OBS'), seriesValue('OBS', osakaAirValue(r)));
    if (!idx.length) {
      root.append(
        el('small', '公式○局・対象日の有効値なし（未受信・保守・停電等。0ではありません）'),
      );
      return;
    }
    root.append(
      el(
        'small',
        '測定終了 ' +
          (e.latest_end ? fmt(e.latest_end) + ' JST' : '不明') +
          ' ｜ 原値 ' +
          osakaAirFmt(e.latest_raw) +
          ' ' +
          e.raw_unit,
      ),
      seriesValue(
        'OBS',
        (idx.length === 24 ? '日' : '途中') +
          { mean: '平均', sum: '積算', mode: '最多方位' }[s.aggregation] +
          ': ' +
          osakaAirFmt(osakaAirAgg(xs, s)) +
          ' ' +
          s.unit,
      ),
      el('small', idx.length + '/24時間・' + (idx.length === 24 ? '速報' : '日集計未確定')),
    );
  }
  function osakaAirChanges(r, idx = comparisonIndex, states = comparisonState) {
    const strip = el('div', '', 'world517-strip'),
      s = osakaAirByMetric.get(r.metric_id),
      xs = osakaAirValid(r),
      ix = xs.map((x, i) => (x != null ? i : -1)).filter((i) => i >= 0);
    for (let [label, day] of compareDates(r)) {
      let cell = el('div', '', 'world517-cell');
      cell.append(el('small', label + ' ' + day));
      let b = idx.get(JSON.stringify([day, comparisonKey(r)])),
        ys = osakaAirValid(b);
      if (!ix.length || !ys.length || !ix.every((i) => ys[i] != null)) {
        cell.append(
          el('span', '—'),
          el(
            'small',
            states.get(day) === 'error'
              ? '比較日読込失敗'
              : states.get(day) !== 'ok'
                ? '比較日未読込'
                : '同一局・同一時間の有効値不足',
          ),
        );
      } else {
        const a = osakaAirAgg(
            ix.map((i) => xs[i]),
            s,
          ),
          v = osakaAirAgg(
            ix.map((i) => ys[i]),
            s,
          );
        if (s.aggregation === 'mode')
          cell.append(el('small', String(v) + ' → ' + String(a) + '（方位比較）'));
        else {
          const d = a - v,
            pc = v <= 0 || s.unit === '℃' ? null : (d / v) * 100,
            sharp = pc !== null && Math.abs(pc) >= 10;
          cell.append(
            el(
              sharp ? 'strong' : 'span',
              (d > 0 ? '↑ ' : d < 0 ? '↓ ' : '→ ') +
                osakaAirFmt(d) +
                ' ' +
                s.unit +
                (pc === null ? '' : ' (' + osakaAirFmt(pc) + '%)'),
              sharp ? 'world517-' + (d > 0 ? 'up' : 'down') : '',
            ),
            el('small', '同じ' + ix.length + '時間・基準 ' + osakaAirFmt(v) + ' ' + s.unit),
          );
        }
      }
      strip.append(cell);
    }
    return strip;
  }
  function osakaAirPanel(id, rs) {
    let panel = el('section', '', 'world503-line'),
      obs = latestSeries(rs.filter(osakaAirObs));
    let chosen =
      obs.find((r) => r.payload.extra.station_catalog.name === '出来島小学校') ||
      obs.find((r) => r.payload.extra.station_catalog.region === '大阪市') ||
      obs[0];
    panel.append(
      el(
        'small',
        '大阪府実測（主表示）｜ ' + (chosen?.payload.location.name || '対象日の収集待ち'),
      ),
    );
    if (chosen) {
      osakaAirSummary(chosen, panel);
      panel.append(
        osakaAirChanges(chosen),
        el(
          'small',
          '公式○局の保存系列 ' +
            (osakaDailyCounts.get(id) ?? obs.length) +
            '局（一覧は代表局のみ）。観測解説で全局を読み込み。',
        ),
      );
    } else panel.append(el('strong', '— 実測未取得'));
    let others = latestSeries(rs.filter((r) => !osakaAirObs(r)));
    const shown = id.startsWith('WX.') ? others : others.slice(0, 2);
    for (const r of shown) {
      let block = el('div', '', 'world503-line');
      block.append(
        el(
          'small',
          types[r.data_type] + '（別系列）｜ ' + (sources[r.source_id]?.[0] || r.source_id),
        ),
        ...(r.data_type === 'OBS' || r.data_type === 'FCST' ? [seriesBadge(r.data_type)] : []),
        seriesValue(r.data_type, displayValue(r)),
        el('small', r.payload.location?.name || r.location_id),
        compareStrip(r),
      );
      panel.append(block);
    }
    const remaining = others.length - shown.length;
    if (remaining > 0) {
      panel.append(el('small', 'その他 ' + remaining + ' 系列は観測解説で選択'));
    }
    return panel;
  }
  function osakaAirModelPairs(o, f) {
    const spec = osakaAirByMetric.get(o.metric_id),
      p = f.payload,
      e = p.extra || {},
      ov = osakaAirValid(o),
      fv = spec ? osakaAirHourlyValues(f, spec.unit) : null,
      vars = {
        SO2: 'sulphur_dioxide',
        NO2: 'nitrogen_dioxide',
        CO: 'carbon_monoxide',
        'PM2.5': 'pm2_5',
        TEMP: 'temperature_2m',
        HUM: 'relative_humidity_2m',
        WS: 'wind_speed_10m',
      };
    if (
      !spec ||
      f.data_type !== 'FCST' ||
      o.metric_id !== f.metric_id ||
      o.local_date !== f.local_date ||
      !fv ||
      !vars[spec.code] ||
      e.variable !== vars[spec.code] ||
      !['om_air', 'om_air07_region', 'om_hourly'].includes(f.source_id)
    )
      return [];
    // Only known instantaneous variables from the legacy expanded.py adapter and p4 CAMS; approximate hourly mean from endpoints.
    const num = (x) => typeof x === 'number' && Number.isFinite(x);
    const intervals = forecastObservationIntervals(fv, f.local_date, p.fetched_at, num);
    const pairs = [];
    intervals.forEach((prediction, i) => {
      const observed = ov[i];
      if (num(observed) && prediction !== null) pairs.push([observed, prediction]);
    });
    return pairs;
  }
  function osakaAirHeader(c, root, refresh) {
    const spec = osakaAirByMetric.get(c.id),
      all = c.rows.filter((r) => r.metric_id === c.id && r.local_date === c.day),
      obs = latestSeries(all.filter(osakaAirObs)),
      other = latestSeries(all.filter((r) => !osakaAirObs(r)));
    if (c.id === 'AIR.07' && !obs.length) {
      air07RegionHeader(c, root, refresh);
      return;
    }
    const candidates = [
      ...obs.map((r) => ({
        key: r.location_id,
        kind: 'OBS',
        region: r.payload.location.region || '所在地未照合',
        label: r.payload.location.name,
        row: r,
      })),
      ...other.map((r) => ({
        key: JSON.stringify([r.source_id, r.location_id, r.data_type]),
        kind: 'OTHER',
        region:
          r.payload.location?.region || (r.source_id === 'om_air' ? '大阪市' : 'モデル・その他'),
        label:
          (r.payload.location?.name || r.location_id) +
          ' ｜ ' +
          types[r.data_type] +
          ' ｜ ' +
          (sources[r.source_id]?.[0] || r.source_id),
        row: r,
      })),
    ];
    if (c.id === 'AIR.07')
      for (let p of air07Catalog.forecast_points) {
        if (
          !candidates.some(
            (x) =>
              x.kind === 'OTHER' &&
              (p.legacy ? x.row?.source_id === 'om_air' : x.row?.payload.extra?.point_id === p.id),
          )
        )
          candidates.push({
            key: 'fc-candidate:' + p.id,
            kind: 'OTHER',
            region: p.region,
            label: p.name + ' ｜ 予報未取得',
            row: null,
          });
      }
    const defaultRow =
      candidates.find(
        (x) => x.kind === 'OBS' && x.row?.payload.extra.station_catalog.name === '出来島小学校',
      ) ||
      candidates.find((x) => x.kind === 'OBS') ||
      candidates[0];
    const chosen = candidates.find(
      (x) => x.kind === 'OBS' && x.row && c.r && x.row.record_id === c.r.record_id,
    );
    let st = (c.osakaAirState ??= {
      kind: chosen?.kind || defaultRow?.kind || 'OBS',
      region: 'all',
      id: chosen?.key || defaultRow?.key || '',
      pins: [],
      snapshot: null,
    });
    const block = el('section', '', 'world503-line');
    block.style.cssText = 'display:grid;gap:8px;min-width:0;max-width:100%';
    root.append(block);
    function choice(label, options, value, change) {
      let l = el('label', label + '：'),
        s = el('select');
      l.style.cssText = 'display:grid;gap:4px;min-width:0';
      s.style.cssText = 'width:100%;max-width:100%';
      s.setAttribute('aria-label', label);
      for (let [v, t] of options) {
        let o = el('option', t);
        o.value = v;
        s.append(o);
      }
      s.value = value;
      s.onchange = () => change(s.value);
      l.append(s);
      block.append(l);
    }
    const regions = [
      'all',
      ...air07Catalog.municipalities,
      ...new Set(
        candidates.map((x) => x.region).filter((x) => !air07Catalog.municipalities.includes(x)),
      ),
    ];
    const reset = () => {
      st.snapshot = null;
      c.history = null;
      c.historyError = '';
      c.days = 0;
      c.busy = false;
      c.request++;
      refresh();
    };
    choice(
      'データ系統',
      [
        ['OBS', '大阪府実測（公式○）'],
        ['OTHER', '予報・既存の別系列'],
      ],
      st.kind,
      (v) => {
        st.kind = v;
        st.id = '';
        reset();
      },
    );
    choice(
      '地域',
      regions.map((x) => [
        x,
        x === 'all'
          ? '大阪府全域'
          : x +
            '（実測 ' +
            obs.filter((r) => r.payload.location.region === x).length +
            '局の保存行）',
      ]),
      st.region,
      (v) => {
        st.region = v;
        st.id = '';
        reset();
      },
    );
    let pool = candidates.filter(
        (x) => x.kind === st.kind && (st.region === 'all' || x.region === st.region),
      ),
      selected = pool.find((x) => x.key === st.id) || pool[0];
    st.id = selected?.key || '';
    if (selected) {
      choice(
        '観測点・表示系列',
        pool.map((x) => [
          x.key,
          x.region +
            ' ｜ ' +
            x.label +
            ' ｜ ' +
            (osakaAirObs(x.row)
              ? osakaAirValid(x.row).some((v) => v != null)
                ? '有効値あり'
                : '有効値なし'
              : x.row
                ? '保存あり'
                : '未取得'),
        ]),
        st.id,
        (v) => {
          st.id = v;
          reset();
        },
      );
    }
    let row = selected?.row || null;
    if (row && st.kind === 'OTHER') {
      let snapshots = all
        .filter(
          (r) =>
            r.source_id === row.source_id &&
            r.location_id === row.location_id &&
            r.data_type === row.data_type,
        )
        .sort((a, b) => String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)));
      if (snapshots.length > 1) {
        row = snapshots.find((r) => r.record_id === st.snapshot) || snapshots[0];
        choice(
          '取得履歴',
          snapshots.map((r) => [r.record_id, fmt(r.payload.fetched_at) + ' JST']),
          row.record_id,
          (v) => {
            st.snapshot = v;
            c.history = null;
            c.request++;
            refresh();
          },
        );
      }
    }
    c.r = row;
    let headline = root.querySelector('.world523-value');
    if (headline) headline.textContent = row ? osakaAirValue(row) : '— 未取得';
    if (!selected || !row) {
      block.append(
        el('strong', '— 選択地域の保存系列なし'),
        el(
          'small',
          '公式○の局は取得成功後に選択できます。未取得と実測局なしは区別し、他地域や予報を代用しません。',
        ),
      );
    } else if (osakaAirObs(row)) {
      osakaAirSummary(row, block);
      block.append(osakaAirChanges(row, c.seriesIndex, c.seriesStates));
      let p = row.payload,
        e = p.extra,
        meta = el('details');
      meta.append(
        el('summary', '実測の定義・取得経路・時刻・原本'),
        el(
          'p',
          spec.label +
            '：大阪府の項目別日報に掲載された地上測定局の1時間速報値。集計法：' +
            spec.aggregation +
            '。',
        ),
        el(
          'p',
          e.station_catalog.name +
            ' → ' +
            e.station_catalog.owner +
            ' → 大阪府項目別日報 → GitHub Actions → Supabase → UI',
        ),
        el(
          'p',
          '測定終了：' +
            (e.latest_end ? fmt(e.latest_end) + ' JST' : '不明') +
            ' ｜ 取得：' +
            fmt(p.fetched_at) +
            ' JST',
        ),
        el(
          'p',
          '原典公表時刻：' +
            (p.issued_at ? fmt(p.issued_at) + ' JST' : '不明') +
            ' ｜ 換算：' +
            e.conversion_reference +
            ' × ' +
            e.conversion_factor,
        ),
        el('p', '日報SHA-256：' + p.raw_hash),
        dataLink(p.source_url, '取得元原典 ↗'),
        dataLink(e.status_url, '公式○測定実施状況 ↗'),
      );
      let table = el('table');
      for (let [i, v] of (e.hourly_values || []).entries()) {
        let tr = el('tr');
        for (let a of [
          String(i + 1) + '時',
          osakaAirFmt(e.hourly_raw_values?.[i]) + ' ' + e.raw_unit,
          osakaAirFmt(v) + ' ' + p.canonical_unit,
          e.hourly_quality?.[i] || '',
        ])
          tr.append(el('td', a));
        table.append(tr);
      }
      meta.append(table);
      block.append(meta);
    } else {
      let p = row.payload;
      block.append(
        el('strong', displayValue(row)),
        el('small', types[row.data_type] + ' ｜ 実測系統とは別'),
        compareStrip(row, c.seriesIndex, c.seriesStates),
      );
      let d = el('details');
      d.append(
        el('summary', '取得経路・時刻・対象期間'),
        rowDetail(row),
        el(
          'p',
          '取得：' +
            fmt(p.fetched_at) +
            ' JST ｜ 初期時刻：' +
            (p.model_run_at ? fmt(p.model_run_at) + ' JST' : '未確認'),
        ),
        el('p', '対象期間：' + fmt(p.valid_from) + ' ～ ' + fmt(p.valid_to) + '（終端除外）'),
      );
      if (p.model_run_at)
        d.append(
          el(
            'p',
            '予報リードタイム：' +
              ((Date.parse(p.valid_from) - Date.parse(p.model_run_at)) / 3600000).toFixed(1) +
              '～' +
              ((Date.parse(p.valid_to) - Date.parse(p.model_run_at)) / 3600000).toFixed(1) +
              '時間（期間境界）',
          ),
        );
      block.append(d);
    }
    let add = el('button', '＋ 比較に追加');
    add.type = 'button';
    add.disabled =
      !row || st.pins.length >= 4 || st.pins.some((x) => x.record_id === row.record_id);
    add.onclick = () => {
      st.pins.push(row);
      refresh();
    };
    block.append(add);
    let comp = el('details');
    comp.open = st.pins.length > 0;
    comp.append(el('summary', '地域・系列比較（' + st.pins.length + '/4）'));
    for (let r of st.pins) {
      let line = el('div', '', 'world503-line');
      line.append(
        el('strong', r.payload.location?.name || r.location_id),
        el('small', osakaAirValue(r)),
      );
      let b = el('button', '比較から外す');
      b.type = 'button';
      b.onclick = () => {
        st.pins = st.pins.filter((x) => x.record_id !== r.record_id);
        refresh();
      };
      line.append(b);
      comp.append(line);
    }
    if (st.pins.length > 1) {
      let rows = st.pins;
      if (rows.every(osakaAirObs) && rows.every((r) => r.payload.canonical_unit === spec.unit)) {
        let vs = rows.map(osakaAirValid),
          ix = Array.from({ length: 24 }, (_, i) => i).filter((i) => vs.every((v) => v[i] != null));
        comp.append(el('p', '共通有効時間 ' + ix.length + '/24'));
        if (ix.length)
          for (let [j, r] of rows.entries())
            comp.append(
              el(
                'p',
                (r.payload.location?.name || r.location_id) +
                  '：' +
                  osakaAirFmt(
                    osakaAirAgg(
                      ix.map((i) => vs[j][i]),
                      spec,
                    ),
                  ) +
                  ' ' +
                  spec.unit,
              ),
            );
      } else {
        comp.append(
          el(
            'p',
            '実測・予報は同一単位・同一対象区間を満たす場合だけ参考乖離を計算。モデル瞬時値の両端平均で実測1時間値を近似し、観測開始前に取得した予報だけ使用。格子と点観測の違いを含みます。',
          ),
        );
        let matched = 0;
        for (let o of rows.filter(osakaAirObs))
          for (let f of rows.filter((r) => r.data_type === 'FCST')) {
            let pairs = osakaAirModelPairs(o, f);
            if (!pairs.length) continue;
            matched++;
            const ds = pairs.map(([a, b]) => b - a);
            comp.append(
              el(
                'p',
                (o.payload.location?.name || o.location_id) +
                  ' × ' +
                  (f.payload.location?.name || f.location_id) +
                  '：' +
                  pairs.length +
                  '共通区間 ｜ Bias ' +
                  osakaAirFmt(airMean(ds)) +
                  ' ｜ MAE ' +
                  osakaAirFmt(airMean(ds.map(Math.abs))) +
                  ' ｜ RMSE ' +
                  osakaAirFmt(Math.sqrt(airMean(ds.map((x) => x * x)))) +
                  ' ' +
                  spec.unit,
              ),
            );
          }
        if (!matched)
          comp.append(
            el('p', '比較可能な区間なし。未確認の単位・時刻・モデル仕様は参考並列表示のみ。'),
          );
      }
    }
    block.append(
      comp,
      el(
        'small',
        '公式公表の○局数（2026年4月）：' +
          {
            SO2: 34,
            NO: 92,
            NO2: 92,
            NOx: 92,
            CO: 15,
            CH4: 29,
            NMHC: 29,
            THC: 29,
            Ox: 63,
            SPM: 85,
            WS: 68,
            WD: 68,
            TEMP: 28,
            HUM: 19,
            PREP: 2,
            SR: 11,
            TRAF: 2,
            'PM2.5': 57,
          }[spec.code] +
          '。選択日保存行：' +
          obs.length +
          '。',
      ),
    );
  }

  const encBridge = {
    ensureMetric: loadOsakaMetric,
    air07RegionHeader,
    osakaAirHeader,
    osakaAirSupports,
    catalog: WORLD500_CATALOG,
    groups: WORLD500_GROUPS,
    icon: iconURL524,
    metric: (id) => metricMap.get(id),
    date: () => currentDate || $('world500Date').value,
    records: (id, day) =>
      osakaAirSupports(id) && day === currentDate
        ? current.filter((r) => r.metric_id === id && r.local_date === day)
        : encRecords(id, day),
    missing: (m) => (m.supported ? missingStatus(m) : '取得コード未実装'),
    periodic: (id) => periodicIds.has(id),
    type: (r) => types[r.data_type],
    source: (r) => sources[r.source_id]?.[0] || r.source_id,
    value: osakaAirValue,
    dateFmt: fmt,
    referenceDateLabel,
    shift,
    compareDates,
    change: changeResult,
    numeric,
    partial: partialRecord,
    key: encStrictKey,
    known: (r) =>
      [...current, ...comparisonRows, ...periodReference, ...recentReference].filter(
        (x) => x.metric_id === r.metric_id && encStrictKey(x) === encStrictKey(r),
      ),
    prior: (r, d) => {
      let xs = [...comparisonRows, ...periodReference].filter(
        (x) => x.local_date === d && encStrictKey(x) === encStrictKey(r),
      );
      return xs.sort((a, b) =>
        String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)),
      )[0];
    },
    async history(r, days) {
      let c = cfg();
      if (!c || !validDate(r.local_date)) throw Error('Supabase接続設定が必要です');
      if (![30, 366].includes(days)) throw Error('期間が不正です');
      const seriesKey = encStrictKey(r);
      const key = JSON.stringify([c.root, c.key, seriesKey, r.local_date, days]);
      const cached = encHistoryCache.get(key);
      if (cached && (cached.at === null || Date.now() - cached.at < 300000)) return cached.promise;
      const start = shift(r.local_date, -days);
      const shared =
        r.local_date < today()
          ? sharedObservationHistory.find(c, {
              start,
              end: r.local_date,
              metric: r.metric_id,
              source: r.source_id,
              location: r.location_id,
              kind: r.data_type,
            })
          : null;
      const filterRows = (rows) =>
        rows.filter(
          (x) =>
            x.local_date >= start &&
            x.local_date <= r.local_date &&
            validate([x], x.local_date).length &&
            encStrictKey(x) === seriesKey,
        );
      if (shared) return filterRows(shared);
      const entry = { at: null, promise: null };
      entry.promise = allRows(
        'world500_records',
        {
          select: '*',
          metric_id: 'eq.' + r.metric_id,
          source_id: 'eq.' + r.source_id,
          location_id: 'eq.' + r.location_id,
          data_type: 'eq.' + r.data_type,
          local_date: 'gte.' + start,
          and: '(local_date.lte.' + r.local_date + ')',
          order: 'record_id.asc',
        },
        c,
        5000,
        // The history cache owns sharing so refresh can bypass an older in-flight page.
        { share: false },
      )
        .then(filterRows)
        .then((rows) => {
          if (encHistoryCache.get(key) === entry) {
            entry.at = Date.now();
            const completed = [...encHistoryCache].filter(([, item]) => item.at !== null);
            if (completed.length > 20) encHistoryCache.delete(completed[0][0]);
          }
          return rows;
        })
        .catch((error) => {
          if (encHistoryCache.get(key) === entry) encHistoryCache.delete(key);
          throw error;
        });
      encHistoryCache.delete(key);
      encHistoryCache.set(key, entry);
      return entry.promise;
    },
    qualifications: () =>
      typeof data !== 'undefined' && Array.isArray(data)
        ? data.map((q) => ({ id: q.id, name: q.n || q.name || q.id }))
        : [],
    study: () =>
      typeof state !== 'undefined' &&
      state.worldEncyclopedia &&
      typeof state.worldEncyclopedia === 'object'
        ? state.worldEncyclopedia
        : {},
    async saveStudy(id, patch) {
      if (
        !metricMap.has(id) ||
        typeof state === 'undefined' ||
        typeof window.portalStore !== 'function' ||
        !window.portalDB?.ready
      )
        throw Error('個人保存の準備中');
      let block = window.sp414RegistrationBlock?.();
      if (block) throw Error(block);
      let old = state.worldEncyclopedia,
        prev = old?.[id] || {},
        next = { ...prev, ...patch, updated_at: new Date().toISOString() };
      state.worldEncyclopedia = { ...(old || {}), [id]: next };
      try {
        window.portalStore(state);
      } catch (e) {
        if (old === undefined) delete state.worldEncyclopedia;
        else state.worldEncyclopedia = old;
        throw e;
      }
      await window.portalDB.flush();
      return next;
    },
  };
  const iconMissing524 = new Set();
  function iconURL524(id) {
    return metricMap.has(id) && /^[A-Z]+\.\d+$/.test(id)
      ? new URL('assets/world-icons/' + id + '.png', document.baseURI).href
      : null;
  }
  // Labels describe persisted rows, never a catalog candidate or an inferred observation.
  const metricKindLabels = {
    OBS: '実測・観測',
    FCST: '予報値',
    ANALYSIS: '解析・再解析値',
    CALC: '推算値',
    DERIVED: '派生計算値',
    OBS_DERIVED: '実測由来派生',
    FCST_DERIVED: '予報由来派生',
    ANALYSIS_DERIVED: '再解析由来派生',
    ESTIMATE: '速報推定値',
    STAT: '公表統計値',
    UNKNOWN: '種別未確認',
  };
  function metricDataKind(row) {
    const source = row.source_id || '';
    const id = row.metric_id;
    if (row.data_type === 'FCST') return 'FCST';
    if (row.data_type === 'DERIVED') {
      const parent = row.payload?.extra?.parent_data_type;
      if (parent === 'FCST') return 'FCST_DERIVED';
      if (parent === 'ANALYSIS') return 'ANALYSIS_DERIVED';
      if (source === 'mlit_hirakata_gauge_probe' && id === 'RIV.02') return 'OBS_DERIVED';
    }
    if (source.startsWith('wb_')) return 'STAT';
    const estimatedKp = ['noaa_kp_series', 'noaa_swpc'].includes(source);
    if (estimatedKp && ['SW.12', 'SW.13', 'SW.15'].includes(id)) return 'ESTIMATE';
    if (source === 'era5_climate510') return 'ANALYSIS_DERIVED';
    if (
      (row.data_type === 'DERIVED' && row.payload?.extra?.parent_data_type === 'OBS') ||
      [
        'SW.11',
        'SW.26',
        'FIN.07',
        'FIN.10',
        'FIN.23',
        'FIN.68',
        'FIN.69',
        'FIN.70',
        'SEA.09',
      ].includes(id) ||
      /^(ecb_cross|treasury_spread|gml_)/.test(source)
    )
      return 'OBS_DERIVED';
    return Object.hasOwn(metricKindLabels, row.data_type) ? row.data_type : 'UNKNOWN';
  }
  function metricKinds(rows) {
    const order = Object.keys(metricKindLabels);
    return [...new Set(rows.map(metricDataKind))].sort(
      (a, b) => order.indexOf(a) - order.indexOf(b),
    );
  }
  const metricKindSelections = new Map();
  function attachMetricKinds(card, id, rows, emptyLabel = '保存値なし') {
    const title = card.querySelector('.world524-card-title');
    const heading = title?.firstElementChild;
    if (!heading) return;
    const detailButton = title.querySelector('button[data-encyclopedia]');
    if (detailButton) detailButton.observationRows = rows;
    const kinds = metricKinds(rows);
    const selectionKey = id;
    const suffix = el('small', '', 'world-metric-kind');
    suffix.style.cssText = 'font-size:.72em;font-weight:400;opacity:.8;white-space:normal';
    const label = (kind) => metricKindLabels[kind];
    const available = kinds.length ? kinds.map(label).join('・') : emptyLabel;
    suffix.textContent = '（' + available + '）';
    heading.append(suffix);
    if (!kinds.length && !(periodicIds.has(id) && !periodStatus)) {
      suffix.append(' ', provenanceBadge('CAUTION', '保存・取得状況未確認'));
    }
    if (kinds.length < 2) return;
    const select = el('select');
    select.setAttribute('aria-label', id + ' データ種別');
    select.style.cssText = 'font-size:.8em';
    select.append(new Option('全種別', 'ALL'), ...kinds.map((k) => new Option(label(k), k)));
    title.classList.add('world524-card-title-with-filter');
    title.append(select);
    const original = [...card.children].filter((node) => node !== title.parentElement);
    const displays = original.map((node) => node.style.display);
    const filtered = el('div');
    card.append(filtered);
    const applyKind = () => {
      const kind = select.value;
      const all = kind === 'ALL';
      original.forEach((node, index) => {
        node.style.display = all ? displays[index] : 'none';
      });
      filtered.replaceChildren();
      suffix.textContent = '（' + (all ? available : label(kind)) + '）';
      if (all) return;
      const fragment = document.createDocumentFragment();
      for (const row of latestSeries(rows.filter((r) => metricDataKind(r) === kind))) {
        const line = el('div', '', 'world503-line');
        const periodLabel = row.payload.extra?.period_label || '';
        const isReference = !!periodLabel || row.local_date !== currentDate;
        line.append(
          ...observationValueHeading(row),
          el(
            'small',
            referenceDateLabel(row.local_date, currentDate, periodLabel) +
              ' ｜ ' +
              (row.metric_id.startsWith('AST.') && row.metric_id !== 'AST.30'
                ? '地点別系列'
                : row.payload.location?.name || row.location_id),
          ),
          el('small', label(kind) + ' ｜ ' + (sources[row.source_id]?.[0] || row.source_id)),
          el(
            'small',
            row.payload.fetched_at ? fmt(row.payload.fetched_at) + ' 取得' : '取得日時不明',
          ),
        );
        if (partialRecord(row))
          line.append(el('small', '暫定・資料不足・品質未確認の参考値（比較対象外）'));
        else if (!isReference || periodLabel) line.append(compareStrip(row));
        line.append(encButton(id, row), rowDetail(row, { compact: true }));
        fragment.append(line);
      }
      filtered.append(fragment);
    };
    select.onchange = () => {
      metricKindSelections.set(selectionKey, select.value);
      applyKind();
    };
    const saved = metricKindSelections.get(selectionKey);
    if (kinds.includes(saved)) {
      select.value = saved;
      applyKind();
    }
  }
  function iconHeader524(id, ...children) {
    let head = el('div', '', 'world524-card-head'),
      left = el('div', '', 'world524-card-title'),
      slot = el('div', '', 'world524-icon-slot');
    left.append(...children);
    slot.dataset.iconMetric = id;
    head.append(left, slot);
    const hideIcon = () => {
      slot.hidden = true;
      head.classList.add('world524-card-no-icon');
    };
    let url = iconURL524(id);
    if (url && !iconMissing524.has(id)) {
      let img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 80;
      img.height = 80;
      img.onload = () => slot.classList.add('world524-icon-ready');
      img.onerror = () => {
        iconMissing524.add(id);
        img.remove();
        hideIcon();
      };
      slot.append(img);
      img.src = url;
    } else hideIcon();
    return head;
  }
  function observationCardHeader(metric, row, selectedDate) {
    const heading = el('strong', metric.id + ' ' + metric.name);
    const button = encButton(metric.id, row, '観測解説');
    const reference = countReferenceAction(metric, row, selectedDate);
    return iconHeader524(metric.id, heading, button, ...(reference ? [reference] : []));
  }
  function encIcon(button) {
    return iconURL524(button.dataset.encyclopedia);
  }
  function installIconStyle524() {
    let style = el('style');
    style.textContent = `.world524-card-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;min-width:0}.world524-card-no-icon{grid-template-columns:minmax(0,1fr)}.world524-card-title{min-width:0;overflow-wrap:anywhere}.world524-card-title h3{margin-top:0}.world524-card-title-with-filter{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}.world524-card-title-with-filter>strong,.world524-card-title-with-filter>h3,.world524-card-title-with-filter>small{flex:0 0 100%;min-width:0}.world524-card-title-with-filter>select,.world524-card-title>button[data-encyclopedia]{box-sizing:border-box;min-width:0;min-height:40px;max-width:100%;margin:0;vertical-align:middle;flex:0 1 auto}.world524-card-title:not(.world524-card-title-with-filter)>button[data-encyclopedia]{margin-inline-start:8px;max-width:calc(100% - 8px)}.world524-icon-slot{width:clamp(48px,6vw,80px);aspect-ratio:1;justify-self:end;box-sizing:border-box;border-radius:10px;overflow:hidden;display:grid;place-items:center;pointer-events:none}.world524-icon-slot[hidden]{display:none}.world524-icon-slot img{width:100%;height:100%;object-fit:contain;opacity:0}.world524-icon-ready{border-color:transparent}.world524-icon-ready img{opacity:1}`;
    document.head.append(style);
  }
  function encButton(id, r = null, label = null) {
    let b = el(
      'button',
      label || (id ? (r ? 'この系列の解説' : '観測解説') : '百科事典・整備率'),
      'world523-open',
    );
    b.type = 'button';
    b.dataset.encyclopedia = id || 'index';
    b.onclick = async (e) => {
      e.stopPropagation();
      let day = encBridge.date(),
        icon = encIcon(b);
      b.disabled = true;
      try {
        let api = await encLoad();
        if (!id && periodStatus) await ensurePeriodReference(day);
        if (day !== encBridge.date()) return;
        if (id) api.open(encBridge, id, day, r, icon, b, b.observationRows);
        else api.index(encBridge, day, b);
      } catch (e) {
        let msg = el('small', '百科事典：' + e.message);
        b.after(msg);
      } finally {
        b.disabled = false;
      }
    };
    return b;
  }
  async function loadOlderDailyReference(id, date, connection) {
    const common = {
      select: '*',
      metric_id: 'eq.' + id,
      order: 'local_date.desc,record_id.asc',
    };
    const before = shift(date, -30);
    for (let offset = 0; offset < 1000; offset += 100) {
      const rows = await req(
        'world500_records',
        { ...common, local_date: 'lt.' + before, limit: 100, offset },
        connection,
      );
      const valid = rows.filter((r) => {
        return r.metric_id === id && r.local_date < before && validate([r], r.local_date).length;
      });
      const candidate = latestPastReference(valid, id, date)[0];
      if (candidate) {
        const day = candidate.local_date;
        const fullDay = await allRows(
          'world500_records',
          { ...common, local_date: 'eq.' + day },
          connection,
          5000,
        );
        const result = latestPastReference(validate(fullDay, day), id, date);
        if (!result.length) throw Error('参照日の保存値が変化しました');
        return result;
      }
      if (rows.length < 100) return [];
    }
    throw Error('過去の保存値の検索上限に達しました');
  }
  function upperStationRows(rows, station, date, allSnapshots = false) {
    const valid = rows.filter((r) => {
      const p = r.payload;
      const location = p?.location;
      const extra = p?.extra;
      const jma = r.source_id === 'jma_upper_air' && r.location_id === 'jma-upper-' + station;
      const igra =
        r.source_id === 'noaa_igra_derived' &&
        r.data_type === 'DERIVED' &&
        r.location_id === 'igra-JAM000' + station;
      return (
        r.metric_id.startsWith('UP.') &&
        r.local_date <= date &&
        validate([r], r.local_date).length &&
        numeric(r) &&
        !partialRecord(r) &&
        location?.station_id === station &&
        ['OBS', 'DERIVED'].includes(r.data_type) &&
        (r.data_type === 'OBS' || extra?.parent_data_type === 'OBS') &&
        Number.isFinite(Date.parse(extra?.nominal_time)) &&
        (jma || igra)
      );
    });
    if (allSnapshots) return valid;
    const series = new Map();
    for (const row of valid) {
      const key = comparisonKey(row);
      const old = series.get(key);
      if (
        !old ||
        row.local_date > old.local_date ||
        (row.local_date === old.local_date &&
          String(row.payload.fetched_at) > String(old.payload.fetched_at))
      ) {
        series.set(key, row);
      }
    }
    return [...series.values()].sort((a, b) => {
      const byMetric = a.metric_id.localeCompare(b.metric_id);
      return byMetric || a.payload.extra.nominal_time.localeCompare(b.payload.extra.nominal_time);
    });
  }
  function upperProfileSnapshot(rows, station, date, hour) {
    const levels = [
      [925, 'UP.01', null, null],
      [850, 'UP.02', 'UP.08', 'UP.15'],
      [700, 'UP.03', 'UP.09', 'UP.17'],
      [500, 'UP.04', 'UP.10', 'UP.18'],
      [300, 'UP.05', null, 'UP.19'],
    ];
    const candidates = rows.filter((row) => {
      const extra = row.payload?.extra;
      const time = Date.parse(extra?.nominal_time);
      return (
        row.source_id === 'jma_upper_air' &&
        row.data_type === 'OBS' &&
        row.location_id === 'jma-upper-' + station &&
        row.payload?.location?.station_id === station &&
        row.local_date <= date &&
        Number.isFinite(time) &&
        new Date(time).getUTCHours() === (hour === 9 ? 0 : 12) &&
        Number.isFinite(row.payload.value_numeric) &&
        levels.some(
          ([pressure, ...ids]) => pressure === extra.pressure_hpa && ids.includes(row.metric_id),
        )
      );
    });
    if (!candidates.length) return null;
    const time = Math.max(...candidates.map((row) => Date.parse(row.payload.extra.nominal_time)));
    const snapshot = candidates.filter(
      (row) => Date.parse(row.payload.extra.nominal_time) === time,
    );
    const latest = new Map();
    for (const row of snapshot) {
      const previous = latest.get(row.metric_id);
      if (!previous || row.payload.fetched_at >= previous.payload.fetched_at) {
        latest.set(row.metric_id, row);
      }
    }
    return {
      time: new Date(time).toISOString(),
      date: snapshot[0].local_date,
      levels: levels.map(([pressure, ...ids]) => ({
        pressure,
        values: ids.map((id) => latest.get(id)?.payload.value_numeric ?? null),
      })),
    };
  }
  function upperProfileGraph(snapshot, index, label, unit) {
    const known = snapshot.levels.filter((level) => Number.isFinite(level.values[index]));
    const root = el('div');
    root.append(el('strong', label + '（' + unit + '）'));
    if (!known.length) {
      root.append(el('small', 'データなし'));
      return root;
    }
    const values = known.map((level) => level.values[index]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * 0.1, 0.5);
    const left = min - pad;
    const right = max + pad;
    const x = (value) => 55 + ((value - left) / (right - left)) * 240;
    const y = (pressure) => 16 + (Math.log(pressure / 300) / Math.log(925 / 300)) * 148;
    const node = (tag, attrs, text = '') => {
      const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, String(value));
      item.textContent = text;
      return item;
    };
    const graph = node('svg', {
      viewBox: '0 0 320 190',
      class: 'nexus-chart-surface',
      width: '100%',
      role: 'img',
      'aria-label': label + 'の気圧高度別実測値',
    });
    graph.style.maxWidth = '340px';
    let previous = null;
    for (const level of [...snapshot.levels].reverse()) {
      const vertical = y(level.pressure);
      graph.append(
        node(
          'text',
          { x: 4, y: vertical + 4, fill: 'currentColor', 'font-size': 11 },
          level.pressure,
        ),
        node('line', {
          x1: 55,
          x2: 295,
          y1: vertical,
          y2: vertical,
          stroke: 'currentColor',
          opacity: 0.15,
        }),
      );
      const value = level.values[index];
      if (!Number.isFinite(value)) {
        previous = null;
        continue;
      }
      const horizontal = x(value);
      if (previous) {
        graph.append(
          node('line', {
            x1: previous.x,
            x2: horizontal,
            y1: previous.y,
            y2: vertical,
            stroke: 'currentColor',
            'stroke-width': 1.5,
          }),
        );
      }
      const point = node('circle', {
        cx: horizontal,
        cy: vertical,
        r: 3,
        fill: 'currentColor',
        class: 'nexus-chart-marker',
      });
      point.append(node('title', {}, level.pressure + ' hPa：' + value + ' ' + unit));
      graph.append(point);
      previous = { x: horizontal, y: vertical };
    }
    graph.append(
      node('text', { x: 55, y: 184, fill: 'currentColor', 'font-size': 11 }, left.toFixed(1)),
      node(
        'text',
        { x: 295, y: 184, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'end' },
        right.toFixed(1),
      ),
    );
    root.append(graph);
    return root;
  }
  function upperProfilePanel(rows, station, date) {
    const panel = el('details', '', 'world503-group');
    panel.append(el('summary', '指定気圧面の実測鉛直プロファイル'));
    const controls = el('div', '', 'world517-controls');
    const select = el('select');
    select.setAttribute('aria-label', '鉛直プロファイルの観測時刻');
    select.append(new Option('9時', '9'), new Option('21時', '21'));
    const content = el('div');
    const draw = () => {
      const snapshot = upperProfileSnapshot(rows, station, date, Number(select.value));
      content.replaceChildren();
      if (!snapshot) {
        content.append(el('small', '選択日・過去30日に実測値なし'));
        return;
      }
      const suffix = snapshot.date === date ? '' : '（選択日とは別）';
      content.append(
        el('small', fmt(snapshot.time) + ' 観測' + suffix + ' ｜ 気象庁・実測'),
        el('small', '気圧面は最大5層。欠測は補間せず、異なる観測時刻は混ぜません。'),
        upperProfileGraph(snapshot, 0, '気温', '℃'),
        upperProfileGraph(snapshot, 1, '相対湿度', '%'),
        upperProfileGraph(snapshot, 2, '風速', 'm/s'),
      );
    };
    select.onchange = draw;
    controls.append(select);
    panel.append(controls, content);
    draw();
    return panel;
  }
  async function loadUpperStation(station, date, connection) {
    if (!Object.hasOwn(upperStations, station) || !validDate(date)) {
      throw Error('観測地点または日付が不正です');
    }
    const end = date > today() ? today() : date;
    const params = {
      select: '*',
      location_id: 'in.(jma-upper-' + station + ',igra-JAM000' + station + ')',
      source_id: 'in.(jma_upper_air,noaa_igra_derived)',
      local_date: 'gte.' + shift(end, -30),
      and: '(local_date.lte.' + end + ')',
      order: 'record_id.asc',
    };
    const rows = await allRows('world500_records', params, connection, 5000);
    return {
      rows: upperStationRows(rows, station, date),
      profileRows: upperStationRows(rows, station, date, true),
    };
  }
  function upperStationPanel() {
    const panel = el('details', '', 'world503-group');
    panel.open = upperStationOpen;
    panel.append(el('summary', '実測・観測由来データを地点別に確認'));
    const controls = el('div', '', 'world517-controls');
    const select = el('select');
    select.setAttribute('aria-label', '高層気象の観測地点');
    const regions = new Map();
    for (const [id, [region, name]] of Object.entries(upperStations)) {
      if (!regions.has(region)) {
        const group = el('optgroup');
        group.label = region;
        regions.set(region, group);
        select.append(group);
      }
      regions.get(region).append(new Option(name, id));
    }
    select.value = upperStation;
    const reload = el('button', '再取得');
    reload.type = 'button';
    const body = el('div');
    controls.append(select, reload);
    const guide = el('small', '国内16地点の9時・21時観測（モデル予報とは別）');
    panel.append(controls, guide, body);
    let requestId = 0;
    async function draw(force = false) {
      const serial = ++requestId;
      const station = select.value;
      const date = currentDate || $('world500Date').value;
      const connection = cfg();
      if (!connection) {
        body.replaceChildren(el('small', 'Supabase接続設定が必要です'));
        return;
      }
      const key = JSON.stringify([connection.root, connection.key, date, station]);
      body.replaceChildren(el('small', '観測地点の保存値を確認中…'));
      let request = force ? null : upperStationCache.get(key);
      if (!request) {
        request = loadUpperStation(station, date, connection);
        upperStationCache.set(key, request);
      }
      try {
        const { rows, profileRows } = await request;
        if (serial !== requestId) return;
        const heading = upperStations[station].join('・') + ' ｜ ' + rows.length + '系列';
        body.replaceChildren(el('small', heading));
        if (!rows.length) {
          body.append(el('small', '選択日・過去30日に有効な観測の保存値なし'));
          return;
        }
        body.append(upperProfilePanel(profileRows, station, date));
        for (const row of rows) {
          const metric = metricMap.get(row.metric_id);
          const line = el('div', '', 'world503-line');
          const label = row.data_type === 'OBS' ? '実測' : '観測由来の計算値';
          const suffix = row.local_date === date ? '' : '（選択日とは別）';
          const observationTime = fmt(row.payload.extra.nominal_time) + ' 観測' + suffix;
          line.append(
            el('strong', row.metric_id + ' ' + metric.name + ' ｜ ' + displayValue(row)),
            el('small', observationTime),
            el('small', fmt(row.payload.fetched_at) + ' 取得 ｜ ' + label),
            el('small', sources[row.source_id][0]),
            rowDetail(row),
          );
          body.append(line);
        }
      } catch (error) {
        if (upperStationCache.get(key) === request) upperStationCache.delete(key);
        if (serial === requestId) {
          body.replaceChildren(el('small', '観測地点の照会失敗：' + error.message));
        }
      }
    }
    panel.ontoggle = () => {
      upperStationOpen = panel.open;
      if (panel.open) void draw();
    };
    select.onchange = () => {
      upperStation = select.value;
      void draw();
    };
    reload.onclick = () => void draw(true);
    if (panel.open) void draw();
    return panel;
  }
  function validUpperGapReference(row, id) {
    const spec = upperGapSources[id];
    const p = row?.payload;
    if (
      !spec ||
      row?.metric_id !== id ||
      row.source_id !== spec[0] ||
      row.data_type !== spec[1] ||
      p?.canonical_unit !== spec[2] ||
      !validDate(row.local_date) ||
      !validate([row], row.local_date).length ||
      !numeric(row) ||
      partialRecord(row)
    )
      return false;
    if (id === 'UP.21') {
      return (
        p.extra?.model === 'ecmwf_ifs025' &&
        p.extra?.pressure_hpa === 700 &&
        p.coverage?.valid_hours === 24 &&
        p.coverage?.expected === 24 &&
        p.quality_flag === '24 hourly model forecast values; not observation'
      );
    }
    return (
      p.extra?.parent_data_type === 'OBS' &&
      p.extra?.height_reference === 'AGL' &&
      p.extra?.source_variable === (id === 'UP.28' ? 'LFCHGT' : 'LNBHGT') &&
      Number.isFinite(Date.parse(p.extra?.nominal_time)) &&
      p.value_numeric >= 0 &&
      p.value_numeric <= 35000 &&
      p.quality_flag === 'NOAA sounding-derived; missing levels not substituted'
    );
  }
  function upperReferenceTime(row) {
    return String(row.payload.extra?.nominal_time || '');
  }
  async function loadUpperGapReference(id, date, connection) {
    const [source, kind] = upperGapSources[id];
    const common = {
      select: '*',
      metric_id: 'eq.' + id,
      source_id: 'eq.' + source,
      data_type: 'eq.' + kind,
      order: 'local_date.desc,fetched_at.desc,record_id.asc',
      limit: 100,
    };
    async function find(bound) {
      for (let offset = 0; offset < 1000; offset += 100) {
        const params = { ...common, local_date: bound, offset };
        const rows = await req('world500_records', params, connection);
        const valid = rows.filter((row) => validUpperGapReference(row, id));
        if (valid.length) {
          const day = valid[0].local_date;
          return valid
            .filter((row) => row.local_date === day)
            .sort(
              (a, b) =>
                upperReferenceTime(b).localeCompare(upperReferenceTime(a)) ||
                String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)),
            )
            .slice(0, 1);
        }
        if (rows.length < 100) return [];
      }
      throw Error('高層気象の参照検索上限に達しました');
    }
    const past = await find('lt.' + date);
    if (past.length) return past;
    const latest = await find('lte.' + (kind === 'FCST' ? shift(today(), 3) : today()));
    return latest.filter((row) => row.local_date !== date);
  }
  // Sparse published earthquake/tsunami events need an unbounded past lookup.
  const sparseEqIds = new Set(['EQ.10', 'EQ.11']);
  function sparseEqReference(id, rows, day) {
    const past = rows.filter((r) => r.metric_id === id && r.local_date < day);
    const eligible = past.filter((r) => validate([r], r.local_date).length);
    const latest = eligible
      .map((r) => r.local_date)
      .sort()
      .at(-1);
    return latest ? latestSeries(eligible.filter((r) => r.local_date === latest)) : [];
  }
  async function loadMarineSamplingReference(id, date, connection) {
    const common = {
      select: '*',
      metric_id: 'eq.' + id,
      source_id: 'eq.osaka_pref_sea_water',
      data_type: 'eq.OBS',
      order: 'local_date.desc,record_id.asc',
    };
    const past = await req(
      'world500_records',
      { ...common, local_date: 'lt.' + date, limit: 100 },
      connection,
    );
    let first = past.find((r) => validate([r], r.local_date).length);
    if (!first) {
      const latest = await req(
        'world500_records',
        { ...common, local_date: 'lte.' + today(), limit: 100 },
        connection,
      );
      first = latest.find((r) => validate([r], r.local_date).length);
    }
    if (!first) return [];
    const rows = await allRows(
      'world500_records',
      { ...common, local_date: 'eq.' + first.local_date },
      connection,
      1000,
    );
    return validate(rows, first.local_date).filter(
      (r) => r.metric_id === id && r.source_id === 'osaka_pref_sea_water' && r.data_type === 'OBS',
    );
  }
  const riverReferenceIds = new Set(riverRoutes.map(([id]) => id));
  function riverReferenceRows(id, date, rows = recentReference) {
    if (!riverReferenceIds.has(id) || !validDate(date || '')) return [];
    const candidates = rows.filter(
      (r) =>
        r.metric_id === id &&
        r.source_id === metricMap.get(id)?.candidate_source &&
        r.local_date !== date &&
        r.local_date <= today() &&
        ['OBS', 'DERIVED'].includes(r.data_type) &&
        numeric(r) &&
        !/欠測|INVALID|MISSING|REJECTED/i.test(String(r.payload.quality_flag || '')),
    );
    const distance = (r) => Math.abs(Date.parse(r.local_date) - Date.parse(date));
    candidates.sort(
      (a, b) => distance(a) - distance(b) || a.local_date.localeCompare(b.local_date),
    );
    if (!candidates.length) return [];
    return latestSeries(candidates.filter((r) => r.local_date === candidates[0].local_date));
  }
  function marineReferenceRows(id) {
    const sampling = marineSamplingReference.filter((r) => r.metric_id === id);
    if (sampling.length) return latestSeries(sampling);
    const past = recentReference.filter((r) => r.metric_id === id);
    const future = marineFutureReference.filter((r) => r.metric_id === id);
    const rows = past.length ? past : future;
    if (!rows.length) return [];
    const dates = rows.map((r) => r.local_date).sort();
    const day = past.length ? dates.at(-1) : dates[0];
    return latestSeries(rows.filter((r) => r.local_date === day));
  }
  function marineSavedCoverage(metrics, selected) {
    const stored = new Set([
      ...selected,
      ...marineSamplingReference.map((r) => r.metric_id),
      ...recentReference.map((r) => r.metric_id),
      ...marineFutureReference.map((r) => r.metric_id),
    ]);
    const missing = metrics.filter((m) => !stored.has(m.id));
    return {
      available: metrics.length - missing.length,
      total: metrics.length,
      unchecked: missing.filter(
        (m) =>
          m.supported &&
          (periodicIds.has(m.id) ||
            (marineSamplingIds.has(m.id)
              ? !marineSamplingChecked.has(m.id)
              : !recentChecked.has(m.id)) ||
            (marinePeakIds.has(m.id) && !marineFutureChecked.has(m.id))),
      ).length,
    };
  }
  function marineSamplingPanel(card, rows, selectedDate) {
    const ordered = [...rows].sort((a, b) => a.location_id.localeCompare(b.location_id));
    const first = ordered.find((r) => r.location_id === 'osaka-pref-sea:A-2:surface') || ordered[0];
    if (!first) return;
    const value = el('strong');
    const name = el('small');
    const date = el('small');
    const fetched = el('small');
    const coords = el('small');
    const station = el('select');
    const layer = el('select');
    station.setAttribute('aria-label', '海洋水質の観測地点');
    layer.setAttribute('aria-label', '海洋水質の観測層');
    const stationCode = (r) => r.location_id.split(':')[1];
    const stationRows = new Map();
    for (const r of ordered) {
      if (!stationRows.has(stationCode(r))) stationRows.set(stationCode(r), r);
    }
    for (const [code, r] of stationRows) {
      const option = el('option', r.payload.location?.name?.split('（')[0] || code);
      option.textContent = code + ' ' + option.textContent;
      option.value = code;
      station.append(option);
    }
    for (const [key, label] of [
      ['surface', '表層'],
      ['bottom', '底層'],
      ['lowest', '最下層'],
    ]) {
      const option = el('option', label);
      option.value = key;
      layer.append(option);
    }
    station.value = stationCode(first);
    layer.value = first.location_id.split(':')[2];
    const controls = el('div', '', 'world503-line');
    controls.append(station, layer);
    const update = () => {
      const locationId = 'osaka-pref-sea:' + station.value + ':' + layer.value;
      const row = ordered.find((r) => r.location_id === locationId);
      const loc = row?.payload.location;
      value.textContent = row ? displayValue(row) : '選択した地点・層の採水値なし';
      name.textContent = row ? (loc?.name || row.location_id) + ' ｜ 実測採水値' : '';
      date.textContent = row ? '採水日 ' + referenceDateLabel(row.local_date, selectedDate) : '';
      fetched.textContent = row ? fmt(row.payload.fetched_at) + ' 取得' : '';
      coords.textContent = '';
      if (Number.isFinite(loc?.latitude) && Number.isFinite(loc?.longitude)) {
        const lat = loc.latitude.toFixed(5);
        const lon = loc.longitude.toFixed(5);
        coords.textContent = '登録地点：北緯 ' + lat + '°・東経 ' + lon + '°';
      }
    };
    station.addEventListener('change', update);
    layer.addEventListener('change', update);
    update();
    card.append(value, name, date, fetched, coords, controls);
    const details = el('details');
    details.append(el('summary', '観測地点・層別の値（' + ordered.length + '件）'));
    for (const r of ordered) {
      const line = el('div', '', 'world503-line');
      line.append(
        el('strong', displayValue(r)),
        el('small', r.payload.location?.name || r.location_id),
        el('small', '採水日 ' + referenceDateLabel(r.local_date, selectedDate)),
        el('small', fmt(r.payload.fetched_at) + ' 取得'),
        el('small', sources[r.source_id][0]),
        rowDetail(r),
      );
      details.append(line);
    }
    card.append(details);
  }
  function missingStatus(m) {
    const notice = observationDashboard.storageNotice(m);
    if (notice) return notice;
    if (periodicIds.has(m.id)) return periodEmptyStatus();
    if (!lastFresh || fromCache) return '選択日保存値なし・オンライン未確認';
    if (riverReferenceIds.has(m.id)) {
      if (riverReferenceRows(m.id, currentDate).length) return '選択日なし・別日保存値あり';
      return recentChecked.has(m.id) ? '有効保存値なし' : '別日保存値未確認';
    }
    if (marineSamplingIds.has(m.id)) {
      if (marineReferenceRows(m.id).length) return '選択日なし・採水観測の保存値あり';
      if (marineSamplingFailed.has(m.id)) return '採水観測の照会失敗（未保存とは断定不可）';
      return marineSamplingChecked.has(m.id) ? '有効な採水観測の保存値なし' : '採水観測を確認中…';
    }
    if (Object.hasOwn(upperGapSources, m.id)) {
      if (upperGapReference.some((r) => r.metric_id === m.id))
        return '選択日なし・直近の保存値あり';
      if (upperGapFailed.has(m.id)) return '直近保存値の照会失敗（未保存とは断定不可）';
      return upperGapChecked.has(m.id) ? '有効な保存値なし' : '直近の保存値を確認中…';
    }
    if (sparseEqIds.has(m.id)) {
      if (recentReference.some((r) => r.metric_id === m.id))
        return '選択日なし・過去の公表値保存あり';
      return recentChecked.has(m.id)
        ? '過去の公表値も未保存（未公表・未取得等）'
        : '過去の公表値を照会中または照会失敗';
    }
    if (marineFutureReference.some((r) => r.metric_id === m.id))
      return '選択日なし・翌日以降の予報保存あり';
    if (latestPastReference(recentReference, m.id, currentDate).length) {
      return '選択日なし・過去の保存値あり';
    }
    if (/probeのみ|保存.*停止/.test(m.blocker || '')) return '保存制限あり';
    return recentChecked.has(m.id)
      ? '選択日・過去に有効保存値なし（未公表/欠測/未実行等）'
      : '選択日なし・過去の保存値未確認';
  }
  function periodEmptyStatus() {
    return periodStatus || '期間統計の保存値なし（未公表・欠測等の理由は取得ログ参照）';
  }
  function ensurePeriodReference(day = currentDate) {
    const c = cfg();
    if (!c || !validDate(day) || day !== currentDate) return Promise.resolve(false);
    const serial = token;
    const key = JSON.stringify([serial, day, c.root, c.key]);
    return periodDemand.run(key, async (active) => {
      const valid = () => {
        const connection = cfg();
        return (
          active() &&
          serial === token &&
          currentDate === day &&
          connection?.root === c.root &&
          connection?.key === c.key
        );
      };
      if (!valid()) return false;
      const date = day;
      periodStatus = '期間統計：読込中';
      for (const button of document.querySelectorAll('[data-period-load]')) button.disabled = true;
      try {
        let start = shift(date, -5480);
        let rawPeriods = await allRows(
          'world500_records',
          {
            select: '*',
            source_id: 'in.(' + [...periodicSources].join(',') + ')',
            metric_id: 'in.(' + [...periodicIds].join(',') + ')',
            local_date: 'gte.' + start,
            and: '(local_date.lte.' + date + ')',
            order: 'record_id.asc',
          },
          c,
          5000,
        );
        const periodRows = rawPeriods.filter(
          (r) =>
            periodicIds.has(r.metric_id) &&
            periodicSources.has(r.source_id) &&
            r.local_date >= start &&
            r.local_date <= date &&
            r.payload?.extra?.reference_only === true &&
            ['month', 'year'].includes(r.payload.extra.period_type) &&
            validate([r], r.local_date).length,
        );
        if (!valid()) return false;
        periodReference = periodRows;
        periodStatus = '';
        indexComparisons();
        render();
        return true;
      } catch (e) {
        if (!valid()) return false;
        periodStatus = '期間統計の読み込み失敗（未保存とは断定不可）：' + e.message;
        render();
        return false;
      }
    });
  }
  function periodLoadButton() {
    const b = el('button', '月次・年次統計を読み込む');
    b.type = 'button';
    b.dataset.periodLoad = 'true';
    b.disabled = !currentDate || periodStatus === '期間統計：読込中';
    b.onclick = () => void ensurePeriodReference();
    return b;
  }
  // AIR.07 p2: restore forecast comparisons and observation numeric display
  // AIR.07 isolated observation/forecast card. All values come from persisted records.
  function air07Panel(rs) {
    if (
      !rs.some(
        (r) =>
          r.source_id === 'osaka_so2_obs' &&
          r.location_id === 'osaka-air:252' &&
          r.data_type === 'OBS',
      ) &&
      rs.some(osakaAirObs)
    )
      return osakaAirPanel('AIR.07', rs);
    const panel = el('section', '', 'world503-line air07-panel');
    panel.dataset.metricId = 'AIR.07';
    const isLegacyObs = (r) =>
      r?.data_type === 'OBS' &&
      r.source_id === 'osaka_so2_obs' &&
      r.location_id === 'osaka-air:252';
    const obs = rs
      .filter(isLegacyObs)
      .sort((a, b) => String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)))[0];
    const forecastRows = rs
      .filter((r) => r.data_type === 'FCST' && r.source_id === 'om_air')
      .sort((a, b) => String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)));
    const forecasts = forecastRows.filter(
      (r) => comparisonKey(r) === comparisonKey(forecastRows[0]),
    );
    const good = (v) => typeof v === 'number' && Number.isFinite(v),
      format = (v) => (good(v) ? airNumber(v) : '—');
    const op = obs?.payload,
      oe = op?.extra || {},
      day = currentDate;
    const add = (parent, label, value) =>
      parent.append(el('small', label + '：' + (value ?? '不明')));
    const hour = (day, i) =>
      new Date(Date.parse(day + 'T00:00:00+09:00') + i * 3600000).toISOString();
    const jst = (day, i) =>
      i === 24 ? day + ' 24:00 JST' : day + ' ' + String(i).padStart(2, '0') + ':00 JST';
    // Keep partial observations out of the stored daily series; derive a display-only mean.
    const validVal = (v) => good(v) && v >= 0;
    const vals = osakaAirHourlyValues(obs, 'μg/m³') || [];
    const ix = vals.map((v, i) => (validVal(v) ? i : -1)).filter((i) => i >= 0);
    const last = ix.at(-1),
      meanNow = airMean(ix.map((i) => vals[i]));
    const dates = (r) => compareDates(r);
    const baseFor = (r, d) => comparisonIndex.get(JSON.stringify([d, comparisonKey(r)]));
    const delta = (v, b, unit) => {
      const d = v - b,
        pc = b > 0 ? (d / b) * 100 : null;
      return {
        text:
          (d > 0 ? '↑' : d < 0 ? '↓' : '→') +
          ' ' +
          deltaText(d) +
          ' ' +
          unit +
          (pc === null ? '（基準0：割合算出不可）' : ' (' + deltaText(pc) + '%)'),
        direction: d > 0 ? 'up' : d < 0 ? 'down' : 'flat',
        sharp: pc !== null && Math.abs(pc) >= 10,
      };
    };
    const obsStrip = el('div', '', 'world517-strip');
    if (obs)
      for (const [label, d] of dates(obs)) {
        const cell = el('div', '', 'world517-cell'),
          b = baseFor(obs, d),
          priorValues = isLegacyObs(b) ? osakaAirHourlyValues(b, 'μg/m³') : null;
        cell.append(el('small', label + ' ' + d));
        if (
          !ix.length ||
          !priorValues ||
          b.payload.extra.conversion_factor !== oe.conversion_factor ||
          !ix.every((i) => validVal(priorValues[i]))
        ) {
          cell.append(
            el('span', '—'),
            el(
              'small',
              !b
                ? comparisonState.get(d) === 'error'
                  ? '読込失敗'
                  : comparisonState.get(d) === 'ok'
                    ? '同一系列の保存値なし'
                    : '未読込'
                : '比較不可：同一観測時間の有効値不足・条件不一致',
            ),
          );
        } else {
          let base = airMean(ix.map((i) => priorValues[i])),
            z = delta(meanNow, base, 'μg/m³');
          cell.append(
            el(z.sharp ? 'strong' : 'span', z.text, z.sharp ? 'world517-' + z.direction : ''),
            el('small', '同じ ' + ix.length + ' 時間の平均｜基準 ' + format(base) + ' μg/m³'),
          );
          const raw = oe.hourly_raw_ppb?.[last],
            rawPrior = b.payload.extra.hourly_raw_ppb?.[last];
          if (validVal(raw) && validVal(rawPrior)) {
            let h = delta(raw, rawPrior, 'ppb');
            cell.append(el('small', '最新時刻の比較：' + h.text));
          }
        }
        obsStrip.append(cell);
      }
    const displayObs = el('div', '', 'world503-line');
    const obsLabel = el('small', '実測速報（主表示）｜出来島小学校・自排局');
    displayObs.append(seriesBadge('OBS'), obsLabel);
    if (ix.length) {
      const raw = oe.hourly_raw_ppb?.[last];
      const meanLabel = ix.length === 24 ? '日平均 ' : '途中平均 ';
      displayObs.append(
        seriesValue('OBS', format(vals[last]) + ' μg/m³'),
        el(
          'small',
          '最新1時間値（参考換算）' + (validVal(raw) ? '｜原値 ' + format(raw) + ' ppb' : ''),
        ),
        el('small', '測定終了 ' + jst(day, last + 1)),
        seriesValue('OBS', meanLabel + format(meanNow) + ' μg/m³'),
        el(
          'small',
          ix.length + '/24時間の有効実測値' + (ix.length === 24 ? '（速報）' : '（日平均未確定）'),
        ),
      );
    } else displayObs.append(el('strong', '— 実測未取得・時別値なし'));
    displayObs.append(obsStrip);
    panel.append(displayObs);
    let fbox = el('div', '', 'world503-line'),
      fval = seriesValue('FCST', ''),
      fdesc = el('small'),
      fchanges = el('div');
    const forecastLabel = el('small', '予報（別系列）｜Open-Meteo / CAMS');
    fbox.append(seriesBadge('FCST'), forecastLabel, fval, fdesc, fchanges);
    panel.append(fbox);
    const details = el('details', '', 'world503-detail');
    details.append(el('summary', '詳細：実測・予報・取得経路・乖離分析'));
    panel.append(details);
    const nav = el('div');
    nav.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0';
    const body = el('div');
    details.append(nav, body);
    const snapshot = el('select');
    snapshot.setAttribute('aria-label', '予報取得スナップショット');
    snapshot.style.cssText = 'max-width:100%;width:100%';
    forecasts.forEach((r, i) => {
      const x = el('option', '取得 ' + fmt(r.payload.fetched_at) + ' JST');
      x.value = String(i);
      snapshot.append(x);
    });
    let mode = 'obs';
    const modes = { obs: '実測', fcst: '予報', compare: '比較・乖離', route: '取得経路・定義' };
    for (const [k, t] of Object.entries(modes)) {
      let b = el('button', t, 'world523-open');
      b.type = 'button';
      b.onclick = () => {
        mode = k;
        draw();
      };
      nav.append(b);
    }
    const table = (parent, rows) => {
      const t = el('table');
      t.style.cssText = 'width:100%;font-size:inherit;overflow-wrap:anywhere';
      for (const row of rows) {
        let tr = el('tr');
        for (const v of row) {
          let td = el('td', String(v));
          td.style.cssText =
            'padding:4px;border-bottom:1px solid var(--line,#8884);vertical-align:top';
          tr.append(td);
        }
        t.append(tr);
      }
      parent.append(t);
    };
    const selected = () => forecasts[Number(snapshot.value || 0)];
    const numHours = (x, y) => (Date.parse(y) - Date.parse(x)) / 3600000;
    function draw() {
      const f = selected(),
        p = f?.payload,
        e = p?.extra || {};
      body.replaceChildren();
      [...nav.children].forEach((b, i) =>
        b.setAttribute('aria-pressed', String(Object.keys(modes)[i] === mode)),
      );
      fval.textContent = f ? displayValue(f) : '— 予報未取得';
      fdesc.textContent = f
        ? '対象 ' + f.local_date + ' 0～23時のモデル時別値平均 ｜ 実測ではない'
        : '予報を実測の代わりにしません';
      fchanges.replaceChildren();
      if (f) {
        fchanges.append(el('small', '予報値同士の変動（実測の変化ではない）'), compareStrip(f));
      }
      if (mode === 'obs') {
        body.append(
          el(
            'p',
            '地上で採取した大気のSO₂濃度。公表された毎時速報値を取得し、時刻は1時間値の終了時刻（JST）として扱います。',
          ),
        );
        add(body, '提供元', '大阪府の大気情報 / 大阪市');
        add(body, '測定局', '出来島小学校（局番号252・自排局）');
        add(body, '所在地', '大阪市西淀川区出来島2-2-24');
        add(body, '測定終了', oe.latest_end ? fmt(oe.latest_end) + ' JST' : '未取得');
        add(body, 'Portal取得', op ? fmt(op.fetched_at) + ' JST' : '未取得');
        add(body, '原典公表', op?.issued_at ? fmt(op.issued_at) + ' JST' : '未公表・不明');
        add(body, '対象日', day);
        add(body, '取得済み時間', op ? `${op.coverage?.valid_hours ?? '不明'}/24` : '未取得');
        add(body, '換算条件', '25°C・101325 Pa、μg/m³は参考換算');
        if (op?.raw_hash) add(body, '原本SHA-256', op.raw_hash);
        body.append(
          dataLink(
            op?.source_url ||
              'https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/?itemSelect=0',
            '大阪府のSO₂日報 ↗',
          ),
        );
        if (Array.isArray(oe.hourly_raw_ppb))
          table(body, [
            ['観測終了時刻', '原値 ppb', '参考 μg/m³'],
            ...oe.hourly_raw_ppb.map((v, i) => [
              jst(day, i + 1),
              v == null ? '欠測' : v < 0 ? v + '（集計除外）' : v,
              format(oe.hourly_values?.[i]),
            ]),
          ]);
      } else if (mode === 'fcst') {
        body.append(
          el(
            'p',
            'CAMS Globalによる地上付近のSO₂数値予報。観測局の実測値ではありません。モデル格子と点観測には代表性の差があります。',
          ),
        );
        if (!f) {
          body.append(el('p', '保存された予報なし'));
          return;
        }
        body.append(snapshot);
        add(body, '配信元', 'Open-Meteo / ECMWF CAMS');
        add(
          body,
          '要求座標',
          `${p.location?.requested_latitude ?? '不明'}, ${p.location?.requested_longitude ?? '不明'}`,
        );
        add(
          body,
          '応答格子',
          `${p.location?.latitude ?? '不明'}, ${p.location?.longitude ?? '不明'}`,
        );
        add(body, '対象期間', `${day} 00:00～23:00 JST（時別瞬時値）`);
        add(body, '集計', `${p.coverage?.valid_hours ?? '不明'}/24時刻の平均`);
        add(body, 'Portal取得', fmt(p.fetched_at) + ' JST');
        add(
          body,
          '予報初期時刻',
          p.model_run_at ? fmt(p.model_run_at) + ' JST' : '原典と対応付け未確認',
        );
        add(body, '予報発表時刻', p.issued_at ? fmt(p.issued_at) + ' JST' : '原典と対応付け未確認');
        const t0 = hour(day, 0),
          t1 = hour(day, 23);
        const acquiredDay = new Intl.DateTimeFormat('sv-SE', {
          timeZone: 'Asia/Tokyo',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date(p.fetched_at));
        add(
          body,
          '取得日から何日後',
          `${(Date.parse(day) - Date.parse(acquiredDay)) / 86400000} 日（JST暦日差）`,
        );
        add(
          body,
          '取得から対象まで',
          `${format(numHours(p.fetched_at, t0))} ～ ${format(numHours(p.fetched_at, t1))} 時間（負値は取得前の対象）`,
        );
        add(
          body,
          '初期時刻からの予報時間',
          p.model_run_at
            ? `${format(numHours(p.model_run_at, t0))} ～ ${format(numHours(p.model_run_at, t1))} 時間`
            : '算出不可（初期時刻不明）',
        );
        add(body, 'API変数', 'sulphur_dioxide');
        add(body, '原本SHA-256', p.raw_hash || '未記録');
        body.append(
          dataLink(p.source_url, '取得API ↗'),
          el('p', '対象日を変更すると、明日・明後日の保存予報も閲覧できます。'),
        );
        if (Array.isArray(e.hourly_values))
          table(body, [
            ['対象時刻', '予報 μg/m³', '取得から（h）'],
            ...e.hourly_values.map((v, i) => [
              jst(day, i),
              format(v),
              format(numHours(p.fetched_at, hour(day, i))),
            ]),
          ]);
      } else if (mode === 'compare') {
        body.append(
          el(
            'p',
            '同じ時間区間に対応する予報と実測を比較。予報の両端瞬時値の平均を1時間平均の近似として用います。地点と格子の差、基準温度換算の差を含む参考乖離であり、厳密な予報精度ではありません。',
          ),
        );
        if (!obs || !f) {
          body.append(el('p', '比較不可：実測または予報が未取得'));
          return;
        }
        body.append(snapshot);
        const pairs = [];
        if (
          oe.hourly_time_convention === 'interval_end_1_to_24_JST' &&
          e.hourly_start_jst === day + 'T00:00' &&
          op.canonical_unit === 'μg/m³' &&
          p.canonical_unit === 'μg/m³' &&
          Array.isArray(oe.hourly_values) &&
          Array.isArray(e.hourly_values)
        ) {
          const intervals = forecastObservationIntervals(e.hourly_values, day, p.fetched_at, good);
          intervals.forEach((prediction, i) => {
            const observed = oe.hourly_values[i];
            if (good(observed) && prediction !== null)
              pairs.push([i, observed, prediction, prediction - observed]);
          });
        }
        add(body, '取得スナップショット', fmt(p.fetched_at) + ' JST');
        add(body, '比較条件', '予報取得が観測区間開始以前、両端予報値・実測値あり、単位一致');
        add(
          body,
          '対応時間数',
          pairs.length + ' / ' + AIR_FORECAST_INTERVAL_COUNT + '（24時は翌日境界のため除外）',
        );
        if (!pairs.length) {
          body.append(
            el('p', '比較可能な時間なし。過去の予報を選ぶか、次回の実測到着を待ってください。'),
          );
          return;
        }
        add(body, '平均Bias（予報−実測）', format(airMean(pairs.map((x) => x[3]))) + ' μg/m³');
        add(body, 'MAE', format(airMean(pairs.map((x) => Math.abs(x[3])))) + ' μg/m³');
        add(body, 'RMSE', format(Math.sqrt(airMean(pairs.map((x) => x[3] ** 2)))) + ' μg/m³');
        table(body, [
          ['区間 JST', '実測', '予報近似', '差', '相対差'],
          ...pairs.map(([i, o, pred, err]) => [
            `${String(i).padStart(2, '0')}–${String(i + 1).padStart(2, '0')}時`,
            format(o),
            format(pred),
            format(err),
            o === 0 ? '算出不可' : format((err / o) * 100) + '%',
          ]),
        ]);
      } else {
        const chain = (title, items) => {
          let d = el('div', '', 'world503-line');
          d.append(el('strong', title));
          for (let i = 0; i < items.length; i++) {
            if (i) d.append(el('small', '↓'));
            d.append(el('p', items[i]));
          }
          body.append(d);
        };
        chain('実測系統（OBS）', [
          '出来島小学校・自排局：大気を採取するSO₂測定器',
          '大阪市 → 大阪府の大気情報：毎時速報（ppb）',
          'AIR.07専用取得処理：測定局・日付・単位・欠測確認、原本保存',
          'Supabase → 実測値UI：最新有効観測・途中平均・日平均は24時間完備時のみ',
        ]);
        chain('予報系統（FCST）', [
          '観測・排出量推計・気象条件',
          'ECMWF CAMS：移流・拡散・化学反応等の数値予報',
          'Open-Meteo：sulphur_dioxide（μg/m³）',
          '既存収集処理 → Supabase：対象日・時別値・取得スナップショット',
          '予報値UI：実測値とは独立',
        ]);
        body.append(
          el(
            'p',
            '比較・検証：実測と予報を足し合わせず、対象時間・単位を合わせて差を計算。原典の発表時刻・予報初期時刻は確認できた場合だけ表示。',
          ),
          dataLink('https://taiki.kankyo.pref.osaka.jp/download/secchi/', '測定局の公式台帳 ↗'),
          dataLink('https://open-meteo.com/en/docs/air-quality-api', '予報API仕様 ↗'),
        );
      }
    }
    snapshot.onchange = draw;
    draw();
    return panel;
  }

  const astronomyLocations = [
    ['tsukamoto-astro:34.7100,135.4700', '大阪・塚本', '近畿'],
    ['naoj-astro:hokkaido', '北海道・札幌', '北海道・東北'],
    ['naoj-astro:aomori', '青森県・青森', '北海道・東北'],
    ['naoj-astro:iwate', '岩手県・盛岡', '北海道・東北'],
    ['naoj-astro:miyagi', '宮城県・仙台', '北海道・東北'],
    ['naoj-astro:akita', '秋田県・秋田', '北海道・東北'],
    ['naoj-astro:yamagata', '山形県・山形', '北海道・東北'],
    ['naoj-astro:fukushima', '福島県・福島', '北海道・東北'],
    ['naoj-astro:ibaraki', '茨城県・水戸', '関東'],
    ['naoj-astro:tochigi', '栃木県・宇都宮', '関東'],
    ['naoj-astro:gunma', '群馬県・前橋', '関東'],
    ['naoj-astro:saitama', '埼玉県・さいたま', '関東'],
    ['naoj-astro:chiba', '千葉県・千葉', '関東'],
    ['naoj-astro:tokyo', '東京都・東京', '関東'],
    ['naoj-astro:kanagawa', '神奈川県・横浜', '関東'],
    ['naoj-astro:niigata', '新潟県・新潟', '中部'],
    ['naoj-astro:toyama', '富山県・富山', '中部'],
    ['naoj-astro:ishikawa', '石川県・金沢', '中部'],
    ['naoj-astro:fukui', '福井県・福井', '中部'],
    ['naoj-astro:yamanashi', '山梨県・甲府', '中部'],
    ['naoj-astro:nagano', '長野県・長野', '中部'],
    ['naoj-astro:gifu', '岐阜県・岐阜', '中部'],
    ['naoj-astro:shizuoka', '静岡県・静岡', '中部'],
    ['naoj-astro:aichi', '愛知県・名古屋', '中部'],
    ['naoj-astro:mie', '三重県・津', '中部'],
    ['naoj-astro:shiga', '滋賀県・大津', '近畿'],
    ['naoj-astro:kyoto', '京都府・京都', '近畿'],
    ['naoj-astro:osaka', '大阪府・大阪', '近畿'],
    ['naoj-astro:hyogo', '兵庫県・神戸', '近畿'],
    ['naoj-astro:nara', '奈良県・奈良', '近畿'],
    ['naoj-astro:wakayama', '和歌山県・和歌山', '近畿'],
    ['naoj-astro:tottori', '鳥取県・鳥取', '中国・四国'],
    ['naoj-astro:shimane', '島根県・松江', '中国・四国'],
    ['naoj-astro:okayama', '岡山県・岡山', '中国・四国'],
    ['naoj-astro:hiroshima', '広島県・広島', '中国・四国'],
    ['naoj-astro:yamaguchi', '山口県・山口', '中国・四国'],
    ['naoj-astro:tokushima', '徳島県・徳島', '中国・四国'],
    ['naoj-astro:kagawa', '香川県・高松', '中国・四国'],
    ['naoj-astro:ehime', '愛媛県・松山', '中国・四国'],
    ['naoj-astro:kochi', '高知県・高知', '中国・四国'],
    ['naoj-astro:fukuoka', '福岡県・福岡', '九州・沖縄'],
    ['naoj-astro:saga', '佐賀県・佐賀', '九州・沖縄'],
    ['naoj-astro:nagasaki', '長崎県・長崎', '九州・沖縄'],
    ['naoj-astro:kumamoto', '熊本県・熊本', '九州・沖縄'],
    ['naoj-astro:oita', '大分県・大分', '九州・沖縄'],
    ['naoj-astro:miyazaki', '宮崎県・宮崎', '九州・沖縄'],
    ['naoj-astro:kagoshima', '鹿児島県・鹿児島', '九州・沖縄'],
    ['naoj-astro:okinawa', '沖縄県・那覇', '九州・沖縄'],
    ['naoj-astro:nemuro', '北海道・根室', '北海道・東北'],
    ['naoj-astro:ogasawara', '東京都・小笠原', '関東'],
    ['tsukamoto-model-grid', '塚本周辺（モデル格子）', '近畿'],
  ];
  const astronomyStorageKey = 'nexus.world.astronomyLocations.v1';
  function normalizeAstronomySelection(value) {
    const ids = Array.isArray(value) ? value : [astronomyLocations[0][0]];
    return astronomyLocations.map(([id]) => id).filter((id) => ids.includes(id));
  }
  function restoreAstronomySelection() {
    try {
      return normalizeAstronomySelection(JSON.parse(localStorage.getItem(astronomyStorageKey)));
    } catch {
      return normalizeAstronomySelection(null);
    }
  }
  let astronomySelection = restoreAstronomySelection();
  const astronomySearch = new Map();
  const astronomyCommonMetrics = new Set([
    'AST.15',
    'AST.16',
    'AST.23',
    'AST.24',
    'AST.25',
    'AST.26',
    'AST.27',
    'AST.28',
  ]);

  function astronomyRows(id, rows, selection) {
    if (!id.startsWith('AST.') || id === 'AST.30') return rows;
    const commonDates = new Set(
      rows.filter((r) => isAstronomyCommon(id, r)).map((r) => r.local_date),
    );
    return rows.filter((r) => {
      if (isAstronomyCommon(id, r)) return true;
      if (commonDates.has(r.local_date) && r.data_type === 'CALC') return false;
      const gridSource = r.source_id === 'om_forecast';
      const legacyGrid = gridSource && r.location_id.startsWith('tsukamoto-grid:');
      const point = legacyGrid ? 'tsukamoto-model-grid' : r.location_id;
      if (!selection.includes(point)) return false;
      if (r.data_type === 'CALC') return true;
      return id === 'AST.29' && r.data_type === 'FCST' && r.source_id === 'om_forecast';
    });
  }

  function isAstronomyCommon(id, row) {
    return (
      astronomyCommonMetrics.has(id) &&
      row.location_id === 'astro-common:jst' &&
      row.data_type === 'CALC' &&
      row.payload?.extra?.spatial_scope === 'common_jst'
    );
  }

  function astronomyLocationName(row) {
    const name = row.payload.location?.name || row.location_id;
    return name.replace(/（標高\s*0\s*m）/g, '');
  }

  function seriesBadge(kind) {
    return el(
      'span',
      kind === 'OBS' ? '実測・観測' : '予報値',
      'world-series-badge world-series-' + kind.toLowerCase(),
    );
  }

  function seriesValue(kind, value) {
    const known = kind === 'OBS' || kind === 'FCST';
    const className = known ? 'world-series-value world-series-' + kind.toLowerCase() : '';
    return el('strong', value, className);
  }

  // Data provenance is independent of completeness and verification.
  const metricBadgePalette = {
    OBS: ['#e1f5e9', '#14532d'],
    OBS_DERIVED: ['#e1f5e9', '#14532d'],
    FCST: ['#e0edff', '#1e40af'],
    FCST_DERIVED: ['#e0edff', '#1e40af'],
    ANALYSIS: ['#eee5ff', '#581c87'],
    ANALYSIS_DERIVED: ['#eee5ff', '#581c87'],
    CALC: ['#e0f2fe', '#075985'],
    STAT: ['#e5e7eb', '#374151'],
    REFERENCE: ['#e5e7eb', '#374151'],
    CAUTION: ['#fef3c7', '#78350f'],
    ERROR: ['#fee2e2', '#991b1b'],
  };
  function provenanceBadge(kind, label) {
    const [background, color] = metricBadgePalette[kind] || metricBadgePalette.CAUTION;
    const badge = el('span', label, 'world-series-badge');
    badge.style.backgroundColor = background;
    badge.style.color = color;
    badge.style.borderColor = color;
    return badge;
  }

  function observationQuality(row) {
    const p = row.payload;
    const e = p.extra || {};
    const flags = [p.status, p.quality_flag].map((flag) => String(flag || '').toUpperCase());
    const has = (values) => flags.some((flag) => values.includes(flag));
    if (has(['INVALID', 'REJECTED', 'EVIDENCE_CHANGED'])) return ['ERROR', '真正性要再確認', true];
    if (has(['MISSING', 'EVIDENCE_MISSING', 'NOT_AVAILABLE', '欠測']))
      return ['ERROR', '元データ不足・計算不可', true];
    if (has(['ERROR', 'FETCH_ERROR', 'SOURCE_ERROR'])) return ['ERROR', '取得エラー', true];
    if (has(['NOT_APPLICABLE'])) return ['REFERENCE', '該当なし', true];
    if (!Number.isFinite(p.value_numeric) && !String(p.value_text ?? '').trim())
      return ['ERROR', '有効値なし', true];
    if (partialRecord(row)) return ['CAUTION', '暫定・集計途中', false];
    if (
      row.data_type === 'DERIVED' &&
      row.metric_id === 'RIV.02' &&
      row.source_id === 'mlit_hirakata_gauge_probe'
    ) {
      if (!Number.isFinite(e.current_m) || !Number.isFinite(e.previous_m))
        return ['CAUTION', '計算根拠未確認', false];
      if (
        !Number.isFinite(p.value_numeric) ||
        Math.abs(p.value_numeric - (e.current_m - e.previous_m)) > 1e-9
      )
        return ['ERROR', '計算値不一致', true];
      return ['CAUTION', '元観測との独立照合未確認', false];
    }
    if (row.data_type === 'DERIVED' && metricDataKind(row) !== 'STAT')
      return ['CAUTION', '計算根拠未照合', false];
    return null;
  }

  function observationValueHeading(row) {
    const kind = metricDataKind(row);
    const quality = observationQuality(row);
    const labels = [provenanceBadge(kind, metricKindLabels[kind])];
    if (quality) labels.push(provenanceBadge(quality[0], quality[1]));
    if (row.payload.extra?.period_label || (currentDate && row.local_date < currentDate))
      labels.push(provenanceBadge('REFERENCE', '参考値・対象日確認'));
    const suppressedValue = quality?.[2] ? (quality[1] === '該当なし' ? '該当なし' : '—') : null;
    if (!row.metric_id.startsWith('AST.') || row.metric_id === 'AST.30') {
      if (suppressedValue) return [...labels, el('strong', suppressedValue)];
      if (!quality && (kind === 'OBS' || kind === 'FCST'))
        return [...labels, seriesValue(kind, displayValue(row))];
      return [...labels, el('strong', displayValue(row), 'world-series-value')];
    }
    const heading = el('strong', astronomyLocationName(row), 'world-astro-location-name');
    heading.style.cssText = 'display:block;color:var(--text);font-size:1em;line-height:1.45';
    const value = el(
      'strong',
      suppressedValue ?? displayValue(row).replace(/\s+JST$/, ''),
      'world-astro-value',
    );
    value.style.display = 'block';
    return [...labels, heading, value];
  }

  function updateAstronomySelection(next, control, key) {
    astronomySelection = normalizeAstronomySelection(next);
    try {
      localStorage.setItem(astronomyStorageKey, JSON.stringify(astronomySelection));
    } catch {
      // Storage may be disabled; the current session selection still works.
    }
    if (control === 'audit') {
      openObservationAuditGroup('AST');
    }
    render();
    const panel = document.querySelector('[data-astro-control="' + control + '"]');
    const buttons = [...(panel?.querySelectorAll('[data-astro-key]') || [])];
    const target = buttons.find((node) => node.dataset.astroKey === key);
    if (target?.closest('details[data-astro-region]')) {
      target.closest('details[data-astro-region]').open = true;
    }
    target?.focus({ preventScroll: true });
  }

  function astronomyRegionControl(grouped, control) {
    const panel = el('div', '', 'world503-line world-astro-regions');
    panel.dataset.astroControl = control;
    const search = el('input');
    search.type = 'search';
    search.placeholder = '都道府県・都市名で検索';
    search.setAttribute('aria-label', '天文地点を検索');
    search.value = astronomySearch.get(control) || '';
    const choices = el('div', '', 'world517-controls');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', '天文・暦の表示地点（複数選択）');
    const areas = el('div');
    const groups = new Map();
    const counts = new Map();
    for (const metric of WORLD500_CATALOG) {
      if (metric.category !== 'AST' || astronomyCommonMetrics.has(metric.id)) continue;
      if (metric.id === 'AST.30') continue;
      for (const row of grouped.get(metric.id) || []) {
        if (row.data_type !== 'CALC') continue;
        const id = row.location_id.startsWith('tsukamoto-grid:')
          ? 'tsukamoto-model-grid'
          : row.location_id;
        if (!counts.has(id)) counts.set(id, new Set());
        counts.get(id).add(metric.id);
      }
    }
    for (const [id, name, area] of astronomyLocations) {
      if (!groups.has(area)) {
        const detail = el('details');
        detail.dataset.astroRegion = area;
        detail.open = area === '近畿';
        const body = el('div', '', 'world517-controls');
        detail.append(el('summary', area), body);
        areas.append(detail);
        groups.set(area, { detail, body, labels: [] });
      }
      const group = groups.get(area);
      const label = el('label');
      label.style.cssText = 'display:inline-flex;align-items:center;gap:4px;white-space:normal';
      const check = el('input');
      check.type = 'checkbox';
      check.checked = astronomySelection.includes(id);
      check.dataset.astroKey = id;
      check.onchange = () => {
        const next = check.checked
          ? [...astronomySelection, id]
          : astronomySelection.filter((point) => point !== id);
        updateAstronomySelection(next, control, id);
      };
      const count = counts.get(id)?.size || 0;
      const state = count ? '（' + count + '/21）' : '（選択日未保存）';
      label.append(check, el('span', name + state));
      group.labels.push({ id, name, label });
      group.body.append(label);
      if (check.checked) group.detail.open = true;
    }
    function applySearch() {
      const query = search.value.trim().toLowerCase();
      astronomySearch.set(control, search.value);
      for (const [area, group] of groups) {
        let matches = 0;
        for (const item of group.labels) {
          const searchable = (item.name + ' ' + item.id + ' ' + area).toLowerCase();
          const show = !query || searchable.includes(query);
          item.label.hidden = !show;
          item.label.style.display = show ? 'inline-flex' : 'none';
          if (show) matches++;
        }
        group.detail.hidden = !matches;
        if (query && matches) group.detail.open = true;
      }
    }
    search.oninput = applySearch;
    applySearch();
    for (const [key, label, ids] of [
      ['all', '全選択', astronomyLocations.map(([id]) => id)],
      ['none', '全解除', []],
      ['home', '塚本のみ', [astronomyLocations[0][0]]],
    ]) {
      const button = el('button', label);
      button.type = 'button';
      button.dataset.astroKey = key;
      button.onclick = () => updateAstronomySelection(ids, control, key);
      choices.append(button);
    }
    const metrics = catalogByCategory.get('AST').filter((m) => m.id !== 'AST.30');
    const count = metrics.filter((m) => {
      return astronomyRows(m.id, grouped.get(m.id) || [], astronomySelection).length;
    }).length;
    const status = astronomySelection.length + '地点選択 ｜ 地点別保存値 ' + count + ' / ';
    panel.append(
      el('strong', '表示地点（複数選択）'),
      search,
      choices,
      areas,
      el('small', status + metrics.length),
      el('small', '未保存地点も選択可。選択は端末に保存し、時刻は日本標準時です。'),
      el('small', '全国共通値は保存済みの共通行がある日に限り一件だけ表示します。'),
    );
    return panel;
  }

  function openObservationAuditGroup(code) {
    auditOpen = true;
    auditGroups.add(code);
    const panel = $('world500Metrics').querySelector(':scope > .world517-audit');
    if (panel) panel.open = true;
    const group = panel?.querySelector(`details[data-audit-group="${code}"]`);
    if (group) group.open = true;
  }

  // On-demand public station analysis. Never infer observations from forecast rows.
  const airResearchMetrics = {
    'AIR.01': ['PM2.5', 'μg/m³'],
    'AIR.03': ['SPM', 'μg/m³'],
    'AIR.04': ['NO₂', 'μg/m³'],
    'AIR.05': ['NO', 'ppb'],
    'AIR.06': ['NOx', 'ppb'],
    'AIR.07': ['SO₂', 'μg/m³'],
    'AIR.08': ['CO', 'μg/m³'],
    'AIR.10': ['光化学オキシダント', 'ppb'],
    'AIR.11': ['非メタン炭化水素', 'ppmC'],
    'AIR.30': ['メタン', 'ppmC'],
    'AIR.31': ['全炭化水素', 'ppmC'],
  };
  const airResearchWeather = {
    'WX.03': ['平均気温', '℃', 'mean'],
    'WX.08': ['相対湿度', '%', 'mean'],
    'WX.15': ['平均風速', 'm/s', 'mean'],
    'WX.19': ['降水量', 'mm', 'sum'],
    'WX.25': ['全天日射量', 'MJ/m²', 'sum'],
  };
  function airResearchValue(row, spec, station) {
    const p = row.payload;
    if (!p || row.source_id !== osakaLazySource || row.data_type !== 'OBS') return null;
    const keys = ['record_id', 'metric_id', 'source_id', 'location_id', 'local_date', 'data_type'];
    if (keys.some((k) => !row[k] || row[k] !== p[k]) || row.location_id !== station) return null;
    if (!validDate(row.local_date) || !/^[a-f0-9]{64}$/.test(p.raw_hash || '')) return null;
    if (
      !Number.isFinite(p.value_numeric) ||
      (p.value_numeric < 0 && row.metric_id !== 'WX.03') ||
      (row.metric_id === 'WX.08' && p.value_numeric > 100) ||
      p.canonical_unit !== spec[1] ||
      p.extra?.aggregation !== (spec[2] || 'mean') ||
      p.extra?.value_available !== true ||
      p.coverage?.valid_hours !== 24 ||
      p.coverage?.expected !== 24 ||
      p.coverage?.complete_time_window !== true
    )
      return null;
    const start = Date.parse(row.local_date + 'T00:00:00+09:00');
    const end = start + 86400000;
    const fetched = Date.parse(p.fetched_at);
    if (
      Date.parse(p.valid_from) !== start ||
      Date.parse(p.valid_to) !== end ||
      !Number.isFinite(fetched) ||
      fetched < end
    )
      return null;
    try {
      const u = new URL(p.source_url);
      if (u.protocol !== 'https:' || u.hostname !== 'taiki.kankyo.pref.osaka.jp') return null;
    } catch (_) {
      return null;
    }
    return p.value_numeric;
  }
  function airResearchSeries(rows, station, id, spec) {
    const series = new Map();
    const conflicts = new Set();
    for (const row of rows) {
      if (row.metric_id !== id) continue;
      const value = airResearchValue(row, spec, station);
      if (value === null) continue;
      const day = row.local_date;
      if (series.has(day) && series.get(day) !== value) conflicts.add(day);
      series.set(day, value);
    }
    for (const day of conflicts) series.delete(day);
    return series;
  }
  function airResearchCorrelation(a, b) {
    const days = [...a.keys()].filter((d) => b.has(d));
    const n = days.length;
    if (n < 10) return { n, r: null, reason: '標本数不足（10日未満）' };
    const xs = days.map((d) => a.get(d));
    const ys = days.map((d) => b.get(d));
    const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    const mx = mean(xs);
    const my = mean(ys);
    const dx = xs.map((x) => x - mx);
    const dy = ys.map((y) => y - my);
    const xx = dx.reduce((s, x) => s + x * x, 0);
    const yy = dy.reduce((s, y) => s + y * y, 0);
    if (!xx || !yy) return { n, r: null, reason: '系列に変動なし' };
    const xy = dx.reduce((s, x, i) => s + x * dy[i], 0);
    const r = Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
    return { n, r, reason: '' };
  }
  function airResearchPanel() {
    const panel = el('details', '', 'world503-group');
    panel.append(
      el('summary', '大気環境の分析・データ品質'),
      el('small', '大阪府実測・同一局・完全日だけを対象。予報や欠測を補いません。'),
    );
    const controls = el('div');
    const metric = el('select');
    metric.setAttribute('aria-label', '大気汚染物質');
    for (const [id, spec] of Object.entries(airResearchMetrics)) {
      const opt = el('option', spec[0]);
      opt.value = id;
      metric.append(opt);
    }
    const station = el('select');
    station.setAttribute('aria-label', '測定局');
    station.disabled = true;
    const lookup = el('button', '測定局を照会');
    const analyze = el('button', '30日間を分析');
    lookup.type = analyze.type = 'button';
    analyze.disabled = true;
    const output = el('div');
    let request = 0;
    const selectedDay = currentDate || today();
    const end = selectedDay < today() ? selectedDay : shift(today(), -1);
    const start = shift(end, -29);
    const period = el('small', start + ' ～ ' + end + ' JST（選択日まで・最大30日）');
    controls.append(metric, lookup, station, analyze);
    panel.append(period, controls, output);
    const report = el('a', '定期品質監査・予報評価・相関分析の実行履歴 ↗');
    report.href = 'https://github.com/SatoshiSuzuki3104/study-portal/actions';
    report.target = '_blank';
    report.rel = 'noopener noreferrer';
    panel.append(report);
    const reset = () => {
      ++request;
      station.replaceChildren();
      station.disabled = analyze.disabled = true;
      lookup.disabled = false;
      output.replaceChildren();
    };
    metric.onchange = reset;
    lookup.onclick = async () => {
      reset();
      const serial = request;
      lookup.disabled = true;
      output.textContent = '測定局を照会中…';
      try {
        const rows = await allRows(
          'world500_records',
          {
            select: 'record_id,location_id',
            metric_id: 'eq.' + metric.value,
            source_id: 'eq.' + osakaLazySource,
            data_type: 'eq.OBS',
            and: '(local_date.gte.' + start + ',local_date.lte.' + end + ')',
            order: 'record_id.asc',
          },
          cfg(),
          6000,
        );
        if (serial !== request) return;
        const ids = [...new Set(rows.map((r) => r.location_id).filter(Boolean))].sort();
        for (const id of ids) {
          const opt = el('option', id.replace(/^osaka-air-all:/, ''));
          opt.value = id;
          station.append(opt);
        }
        station.disabled = analyze.disabled = !ids.length;
        output.textContent = ids.length
          ? ids.length + '局の保存行あり。分析で有効値を検証します。'
          : '指定期間に測定局の保存行なし。';
      } catch (_) {
        if (serial === request) output.textContent = '測定局照会失敗。未保存とは断定できません。';
      } finally {
        if (serial === request) lookup.disabled = false;
      }
    };
    analyze.onclick = async () => {
      const serial = ++request;
      const id = metric.value;
      const loc = station.value;
      analyze.disabled = lookup.disabled = true;
      output.textContent = '完全な日次実測値を照合中…';
      try {
        const rows = await allRows(
          'world500_records',
          {
            select: 'record_id,metric_id,source_id,location_id,local_date,data_type,payload',
            metric_id: 'in.(' + [id, ...Object.keys(airResearchWeather)].join(',') + ')',
            source_id: 'eq.' + osakaLazySource,
            data_type: 'eq.OBS',
            location_id: 'eq.' + loc,
            and: '(local_date.gte.' + start + ',local_date.lte.' + end + ')',
            order: 'record_id.asc',
          },
          cfg(),
          1000,
        );
        if (serial !== request) return;
        const series = airResearchSeries(rows, loc, id, airResearchMetrics[id]);
        output.replaceChildren(el('p', '有効な日平均：' + series.size + ' / 30日（速報値）'));
        if (id === 'AIR.01' && series.size) {
          const count = [...series.values()].filter((v) => v > 35).length;
          output.append(
            el(
              'p',
              'PM2.5の日平均参考基準35 μg/m³超過：' +
                count +
                '日 / ' +
                series.size +
                '日（' +
                ((100 * count) / series.size).toFixed(1) +
                '%）。正式な年度達成判定ではありません。',
            ),
          );
        }
        for (const [wx, spec] of Object.entries(airResearchWeather)) {
          const other = airResearchSeries(rows, loc, wx, spec);
          const { n, r, reason } = airResearchCorrelation(series, other);
          const label = r === null ? reason : 'Pearson r = ' + r.toFixed(3);
          output.append(el('p', spec[0] + ' ｜ ' + n + '日 ｜ ' + label));
        }
        output.append(el('small', '記述統計のみ。相関から因果関係や有意性を断定しません。'));
      } catch (_) {
        if (serial === request) output.textContent = '分析用データの照会失敗。再実行してください。';
      } finally {
        if (serial === request) analyze.disabled = lookup.disabled = false;
      }
    };
    station.onchange = () => {
      ++request;
      output.replaceChildren();
      analyze.disabled = lookup.disabled = false;
    };
    return panel;
  }

  function appendObservationDetailOnOpen(detail, build, parent) {
    const cancel = () => {
      detail.removeEventListener('toggle', populate);
      parent?.removeEventListener('toggle', populate);
    };
    const populate = () => {
      if (!detail.open || (parent && !parent.open)) return;
      cancel();
      const fragment = document.createDocumentFragment();
      build(fragment);
      detail.append(fragment);
    };
    detail.addEventListener('toggle', populate);
    parent?.addEventListener('toggle', populate);
    populate();
    return cancel;
  }
  function appendSavedSnapshots(card, rows, displayed, { air, period }) {
    const latest = new Map(displayed.map((row) => [comparisonKey(row), row]));
    const snapshots = rows
      .filter((row) => {
        const current = latest.get(comparisonKey(row));
        return air || (row !== current && (!period || row.local_date === current?.local_date));
      })
      .sort((a, b) => b.payload.fetched_at.localeCompare(a.payload.fetched_at));
    if (!snapshots.length) return;
    const detail = el('details');
    const label = air ? '系列別の保存レコード・取得履歴' : '過去の取得スナップショット';
    detail.append(el('summary', label + ' ' + snapshots.length + '件'));
    appendObservationDetailOnOpen(detail, (fragment) => {
      for (const row of snapshots) fragment.append(rowDetail(row));
    });
    card.append(detail);
  }
  function observationCoverageDetail(coverage) {
    const panel = el('details', '', 'world-row-coverage');
    panel.append(el('summary', 'データ収録状況（カバレッジ）'));
    const labels = {
      valid_hours: '有効時間数',
      expected_hours: '予定時間数',
      missing_hours: '欠測時間数',
      valid_samples: '有効サンプル数',
      expected_samples: '予定サンプル数',
      expected: '期待数',
    };
    if (coverage && typeof coverage === 'object' && !Array.isArray(coverage)) {
      for (const [key, value] of Object.entries(coverage)) {
        const name = Object.hasOwn(labels, key) ? labels[key] + '（' + key + '）' : key;
        const formatted = typeof value === 'string' ? value : JSON.stringify(value);
        panel.append(el('small', name + '：' + formatted));
      }
    } else panel.append(el('small', JSON.stringify(coverage)));
    const raw = el('details');
    raw.append(el('summary', '原データ（JSON）'));
    appendObservationDetailOnOpen(raw, (fragment) => {
      fragment.append(el('pre', JSON.stringify(coverage, null, 2)));
    });
    panel.append(raw);
    return panel;
  }
  function rowDetail(r, { compact = false } = {}) {
    let p = r.payload,
      d = el('details', '', 'world-row-detail');
    const rawName = p.location?.name || r.location_id;
    const locationName = r.metric_id.startsWith('AST.') ? astronomyLocationName(r) : rawName;
    const summary = compact
      ? '原典・詳細'
      : `${types[r.data_type]}：${displayValue(r)} ｜ ${sources[r.source_id][0]}`;
    d.append(el('summary', summary));
    const selectedDate = currentDate || $('world500Date').value;
    const periodLabel = periodicIds.has(r.metric_id) ? p.extra?.period_label || r.local_date : '';
    const dateLabel = referenceDateLabel(r.local_date, selectedDate, periodLabel);
    if (!compact) d.append(encButton(r.metric_id, r));
    d.append(
      el('small', (periodLabel ? '対象期間 ' : '対象日 ') + dateLabel),
      el('p', locationName + ' ｜ ' + (p.quality_flag || '品質不明')),
      el('small', `対象区間：${fmt(p.valid_from)} ～ ${fmt(p.valid_to)}（終端を含まない）`),
      el('small', '取得：' + fmt(p.fetched_at)),
      el('small', '発表：' + fmt(p.issued_at)),
      el('small', 'モデル初期：' + fmt(p.model_run_at)),
      el('small', '版 ' + (r.revision || 1)),
    );
    if (p.extra?.period_label && p.extra?.period_start && p.extra?.period_end_exclusive)
      d.append(
        el(
          'small',
          '期間統計：' +
            p.extra.period_label +
            '（' +
            p.extra.period_start +
            ' ～ ' +
            p.extra.period_end_exclusive +
            '、終端除外）',
        ),
      );
    if (p.extra?.reported_uncertainty != null)
      d.append(
        el('small', '原典公表の不確かさ：' + p.extra.reported_uncertainty + ' ' + p.canonical_unit),
      );
    if (p.snapshot_id)
      d.append(
        el(
          'small',
          '取得時点のスナップショット：' + p.snapshot_id + '（原典発表時刻ではありません）',
        ),
      );
    if (p.coverage != null) d.append(observationCoverageDetail(p.coverage));
    if (Array.isArray(p.extra?.hourly_values)) {
      let h = el('details');
      h.append(el('summary', '時別サンプル（JST、欠測は空欄）'));
      appendObservationDetailOnOpen(h, (fragment) => {
        for (let [i, v] of p.extra.hourly_values.entries())
          fragment.append(
            el(
              'small',
              String(i).padStart(2, '0') + ':00　' + (v == null ? '—' : v + ' ' + p.canonical_unit),
            ),
          );
      });
      d.append(h);
    }
    if (r.metric_id.startsWith('RIV.')) {
      if (p.extra?.observed_at) d.append(el('small', '観測日時：' + fmt(p.extra.observed_at)));
      if (p.extra?.definition) d.append(el('small', '定義：' + p.extra.definition));
      if (p.extra?.previous_at) {
        d.append(el('small', '比較元日時：' + fmt(p.extra.previous_at)));
        d.append(el('small', '比較元水位：' + p.extra.previous_m + ' m'));
        d.append(el('small', '比較元SHA-256：' + p.extra.previous_raw_hash));
      }
      if (r.metric_id === 'RIV.15' && Array.isArray(p.extra?.stage_labels))
        d.append(el('small', '水位基準区分：' + p.extra.stage_labels[p.value_numeric]));
    }
    if (p.extra?.sample_time) d.append(el('small', '観測値時刻：' + fmt(p.extra.sample_time)));
    if (r.metric_id === 'SOC.15' && r.source_id === 'egov_law_updates') {
      const entries = p.extra?.entries;
      if (Array.isArray(entries)) {
        const list = el('details');
        list.append(el('summary', '公式更新法令一覧（' + entries.length + '件）'));
        for (const entry of entries) {
          const item = el('div', '', 'world503-line');
          item.append(
            el('strong', entry.LawName + ' ｜ ' + entry.LawNo),
            el('small', '公布日：' + (entry.PromulgationDate || '原典未提供')),
            el('small', '改正法令公布日：' + (entry.AmendPromulgationDate || '原典未提供')),
            el('small', '施行日：' + (entry.EnforcementDate || '原典未提供')),
            el('small', '施行注記：' + (entry.EnforcementComment || '原典未提供')),
          );
          list.append(item);
        }
        d.append(list);
      }
    }
    if (p.extra?.date_basis) d.append(el('small', '提供元暦日：' + p.extra.date_basis));
    if (p.extra?.samples) {
      let q = el('details');
      q.append(el('summary', '時系列サンプル'));
      appendObservationDetailOnOpen(q, (fragment) => {
        for (let [k, v] of Object.entries(p.extra.samples))
          fragment.append(el('small', fmt(k) + '：' + v + ' Kp'));
      });
      d.append(q);
    }
    const countItems = savedCountItems(r);
    if (countItems.length) {
      const items = el('details');
      items.append(el('summary', '保存時の内訳（' + countItems.length + '件）'));
      appendObservationDetailOnOpen(items, (fragment) => {
        const list = el('ul');
        for (const { label, url } of countItems) {
          const item = el('li');
          item.append(url ? dataLink(url, label + ' ↗') : el('span', label));
          list.append(item);
        }
        fragment.append(list);
      });
      d.append(items);
    }
    if (p.extra?.formula) d.append(el('small', '計算式：' + p.extra.formula));
    d.append(
      el('small', p.attribution || ''),
      el(
        'small',
        '原データSHA-256：' + (p.raw_hash || '未提供') + ' ｜ ' + (p.adapter_version || ''),
      ),
      dataLink(p.source_url, '原典データ ↗'),
    );
    return d;
  }
  async function loadSourceRunHistory(id, connection) {
    const common = {
      select: 'source_id,end_at,status,accepted,error',
      source_id: 'eq.' + id,
      order: 'end_at.desc,run_id.asc',
      limit: 1,
    };
    const latest = await req('world500_runs', common, connection);
    const valid = (row) => row.source_id === id && Number.isFinite(Date.parse(row.end_at));
    const hasAccepted = (row) => row.status === 'success' && Number(row.accepted) > 0;
    if (latest.some((row) => !valid(row))) throw Error('取得元ログの照会結果が不正');
    if (!latest.length || latest.some(hasAccepted)) return latest;
    const accepted = await req(
      'world500_runs',
      { ...common, status: 'eq.success', accepted: 'gt.0' },
      connection,
    );
    if (accepted.some((row) => !valid(row) || !hasAccepted(row))) {
      throw Error('取得元ログの照会結果が不正');
    }
    return [...latest, ...accepted];
  }
  async function inspectSourceRunHistory(id) {
    if (sourceHistory.get(id)?.state === 'loading') return;
    const serial = token;
    const old = sourceHistory.get(id);
    sourceHistory.set(id, { state: 'loading', rows: old?.rows || [] });
    renderSourceStatus();
    try {
      const rows = await loadSourceRunHistory(id, cfg());
      if (serial !== token) return;
      sourceHistory.set(id, { state: 'online', rows });
    } catch (_) {
      if (serial !== token) return;
      sourceHistory.set(id, { state: 'error', rows: old?.rows || [] });
    }
    renderSourceStatus();
  }
  function sourceLogFreshness(rows, id, now) {
    const sorted = rows
      .filter((row) => row.source_id === id && Number.isFinite(Date.parse(row.end_at)))
      .sort((a, b) => Date.parse(b.end_at) - Date.parse(a.end_at));
    const latest = sorted[0];
    const accepted = sorted.find((row) => row.status === 'success' && Number(row.accepted) > 0);
    const age = accepted ? now - Date.parse(accepted.end_at) : NaN;
    return {
      latest,
      accepted,
      elapsedHours: Number.isFinite(age) && age >= 0 ? Math.floor(age / 3600000) : null,
    };
  }
  function groupObservationRows(rows) {
    const grouped = new Map();
    for (const row of rows) {
      if (!grouped.has(row.metric_id)) grouped.set(row.metric_id, []);
      grouped.get(row.metric_id).push(row);
    }
    return grouped;
  }
  let observationRenderFrame = null;
  function scheduleObservationRender(serial) {
    if (observationRenderFrame !== null) return;
    observationRenderFrame = requestAnimationFrame(() => {
      observationRenderFrame = null;
      if (serial === token) render();
    });
  }
  function render() {
    if (observationRenderFrame !== null) {
      cancelAnimationFrame(observationRenderFrame);
      observationRenderFrame = null;
    }
    const grouped = groupObservationRows(current);
    auditPanel($('world500Metrics'), grouped);
    $('world500Export').disabled = !current.length;
    renderDiaryWorld();
  }
  function renderSourceStatus() {
    let sr = $('world500Sources');
    sr.replaceChildren();
    const logNote = '取得ログは全取得元の直近100件です。受理成功日時は観測対象日とは異なります。';
    sr.append(el('p', logNote, 'muted'));
    if (sourceLogState !== 'online') {
      const stateLabel = {
        loading: '取得ログを照会中',
        cached: '端末キャッシュの取得ログ（最新状況未確認）',
        error: '取得ログの照会失敗（未取得とは断定不可）',
      };
      sr.append(el('p', stateLabel[sourceLogState] || '取得ログ未確認', 'muted'));
    }
    const runLabels = {
      success: '取得処理成功',
      partial: '部分成功・警告あり',
      failed: '取得失敗',
    };
    for (let [id, [name, url]] of Object.entries(sources)) {
      const history = sourceHistory.get(id);
      const rows = history?.state === 'online' ? history.rows : [...runs, ...(history?.rows || [])];
      const health = sourceLogFreshness(rows, id, Date.now());
      const latest = health.latest;
      const x = el('div', '', 'world500-item');
      let status = '照会範囲にログなし（取得の有無は未確定）';
      if (history?.state === 'online') status = '取得元の保存ログなし（取得の有無は未確定）';
      if (latest) {
        const label = runLabels[latest.status] || '状態未確定';
        status = label + ' ｜ ' + fmt(latest.end_at) + ' ｜ 受理 ' + latest.accepted + '件';
      }
      let acceptedLabel = 'ログ内の受理成功日時：未確認';
      if (health.accepted) {
        acceptedLabel = 'ログ内の最終受理成功：' + fmt(health.accepted.end_at);
        if (health.elapsedHours !== null) {
          acceptedLabel += '（約' + health.elapsedHours + '時間前）';
        }
      }
      x.append(
        el('strong', name),
        el('p', status),
        el('small', acceptedLabel),
        dataLink(url, '提供元仕様 ↗'),
      );
      if (latest?.error) x.append(el('small', latest.error));
      if (history?.state === 'online') x.append(el('small', '取得元別の保存履歴を照会済み'));
      if (history?.state === 'error') x.append(el('small', '履歴照会失敗（未保存とは断定不可）'));
      const button = el('button', history?.state === 'loading' ? '照会中…' : '取得元別の履歴照会');
      button.type = 'button';
      button.disabled = history?.state === 'loading';
      button.onclick = () => void inspectSourceRunHistory(id);
      x.append(button);
      sr.append(x);
    }
    let j = $('world502Jobs');
    if (j) {
      j.replaceChildren();
      j.append(
        el(
          'p',
          jobs.length
            ? '対象日の補完ジョブ ' + jobs.length + '件'
            : '補完ジョブなし・未接続・未導入のいずれか（理由未確定）',
          'muted',
        ),
      );
      for (let r of jobs)
        j.append(
          el(
            'p',
            `${r.source_id} ｜ ${r.local_date} ｜ ${r.state} ｜ 受理 ${r.accepted}件 ｜ 試行 ${r.attempts}回 ｜ 次回 ${fmt(r.next_retry_at)} ｜ ${r.error || ''}`,
          ),
        );
    }
  }
  function load(force = false) {
    const date = $('world500Date').value;
    if (!validDate(date)) return Promise.resolve(false);
    const c = cfg();
    return observationLoadGate.run(
      JSON.stringify([c?.root, c?.key, date]),
      () => loadFresh(date, c, force === true),
      force === true,
    );
  }
  async function loadFresh(date, c, force) {
    historicalOverviewCache.useConnection(c);
    if (force) {
      historicalOverviewCache.clear();
      sharedObservationHistory.clear();
      encHistoryCache.clear();
    }
    let serial = ++token,
      key = (c?.root || 'unconfigured') + '|overview-v1|' + date,
      t0 = performance.now();
    current = [];
    runs = [];
    sourceLogState = 'loading';
    sourceHistory = new Map();
    jobs = [];
    osakaDailyCounts = new Map();
    osakaDetailCache.clear();
    comparisonRows = [];
    comparisonState = new Map();
    comparisonIndex = new Map();
    historyAudit = null;
    historyAuditStatus = '';
    historyAuditBusy = false;
    periodDemand.reset();
    periodReference = [];
    periodStatus = '期間統計：未読込（必要時取得）';
    recentReference = [];
    marineSamplingReference = [];
    marineSamplingChecked = new Set();
    marineSamplingFailed = new Set();
    marineFutureReference = [];
    marineFutureChecked = new Set();
    upperGapReference = [];
    upperStationCache.clear();
    upperGapChecked = new Set();
    upperGapFailed = new Set();
    recentChecked = new Set();
    referenceStatus = '過去の参考値：未読込';
    currentDate = date;
    forecastPreview = new Map();
    forecastNotice = '当日の予報を確認中';
    lastFresh = null;
    fromCache = false;
    $('world500Status').textContent = '代表局・選択日を読み込み中…';
    renderSourceStatus();
    render();
    const cached = await cacheGet(key);
    if (serial !== token) return;
    if (cached) {
      current = validate(cached.records, date).filter((r) => !periodicIds.has(r.metric_id));
      osakaDailyCounts = new Map(cached.osakaCounts || []);
      runs = cached.runs || [];
      sourceLogState = 'cached';
      lastFresh = cached.cachedAt;
      fromCache = true;
      $('world500Status').textContent =
        '端末キャッシュ（代表局・古い可能性） ' + fmt(lastFresh) + ' ｜ 最新値を確認中…';
      renderSourceStatus();
      render();
    }
    let overview, rr;
    try {
      overview = await loadDayOverview(date, c);
      if (serial !== token) return;
      rr = validate(overview.rows, date).filter((r) => !periodicIds.has(r.metric_id));
      current = rr;
      osakaDailyCounts = overview.counts;
      lastFresh = overview.fetchedAt;
      fromCache = false;
      $('world500Status').textContent =
        date +
        ' JST ｜ 表示用 ' +
        rr.length +
        '行・大阪府索引 ' +
        overview.metadataRows +
        '行（全局詳細は選択時） ｜ ' +
        (overview.reused ? '短時間再利用（前回取得値） ' : '初期取得 ') +
        Math.round(performance.now() - t0) +
        'ms ｜ ' +
        fmt(lastFresh);
      const dates = comparisonOffsets.map((n) => shift(date, -n));
      for (const d of dates) comparisonState.set(d, 'loading');
      render();
      void cachePut({
        key,
        records: rr,
        runs,
        cachedAt: lastFresh,
        osakaCounts: [...osakaDailyCounts],
      });
      const previewTask = loadForecastPreview(date, serial);
      const samplingTask = Promise.allSettled(
        [...marineSamplingIds]
          .filter((id) => !rr.some((r) => r.metric_id === id))
          .map(async (id) => {
            try {
              const rows = await loadMarineSamplingReference(id, date, c);
              if (serial !== token) return;
              marineSamplingReference.push(...rows);
              marineSamplingChecked.add(id);
            } catch (_) {
              if (serial !== token) return;
              marineSamplingFailed.add(id);
            }
            if (serial === token) scheduleObservationRender(serial);
          }),
      );
      const upperGapTask = Promise.allSettled(
        Object.keys(upperGapSources)
          .filter((id) => !rr.some((r) => r.metric_id === id))
          .map(async (id) => {
            try {
              const rows = await loadUpperGapReference(id, date, c);
              if (serial !== token) return;
              upperGapReference.push(...rows);
              upperGapChecked.add(id);
            } catch (_) {
              if (serial !== token) return;
              upperGapFailed.add(id);
            }
            if (serial === token) scheduleObservationRender(serial);
          }),
      );
      const comparisonTask = (async () => {
        const results = await Promise.allSettled(
          dates.map((d) => loadDayOverview(d, c, overview.preferred)),
        );
        if (serial !== token) return;
        comparisonRows = [];
        results.forEach((res, i) => {
          let d = dates[i];
          comparisonState.set(d, res.status === 'fulfilled' ? 'ok' : 'error');
          if (res.status === 'fulfilled')
            comparisonRows.push(
              ...validate(res.value.rows, d).filter((r) => !periodicIds.has(r.metric_id)),
            );
        });
        indexComparisons();
        scheduleObservationRender(serial);
      })();
      const logsTask = (async () => {
        const [logs, jobRows] = await Promise.all([
          req(
            'world500_runs',
            { select: 'source_id,end_at,status,accepted,error', order: 'end_at.desc', limit: 100 },
            c,
          ).catch(() => null),
          req(
            'world502_backfill_jobs',
            {
              select: 'source_id,local_date,state,accepted,attempts,next_retry_at,error',
              local_date: 'eq.' + date,
              order: 'source_id.asc',
              limit: 100,
            },
            c,
          ).catch(() => null),
        ]);
        if (serial !== token) return;
        sourceLogState = logs === null ? 'error' : 'online';
        runs = logs || runs;
        jobs = jobRows || [];
        void cachePut({
          key,
          records: rr,
          runs,
          cachedAt: lastFresh,
          osakaCounts: [...osakaDailyCounts],
        });
        renderSourceStatus();
        return logs !== null && jobRows !== null;
      })();
      const refsTask = (async () => {
        let refRows = [],
          refState = '';
        let missingIds = WORLD500_CATALOG.filter(
            (m) => m.supported && !periodicIds.has(m.id) && !rr.some((r) => r.metric_id === m.id),
          ).map((m) => m.id),
          checked = new Set(),
          failed = 0;
        let end = shift(date, -1);
        const riverIds = missingIds.filter((id) => riverReferenceIds.has(id));
        const dailyIds = missingIds.filter(
          (id) =>
            !marineSamplingIds.has(id) &&
            !Object.hasOwn(upperGapSources, id) &&
            !riverReferenceIds.has(id) &&
            !sparseEqIds.has(id),
        );
        const batches = [];
        for (let i = 0; i < dailyIds.length; i += 25)
          batches.push({ ids: dailyIds.slice(i, i + 25), start: shift(date, -30) });
        // Query one latest prior record per sparse event, not the entire archive.
        for (const id of missingIds.filter((id) => sparseEqIds.has(id))) {
          if (serial !== token) return;
          try {
            const past = await req(
              'world500_records',
              {
                select: '*',
                metric_id: 'eq.' + id,
                local_date: 'lte.' + end,
                order: 'local_date.desc,fetched_at.desc,record_id.asc',
                limit: 20,
              },
              c,
            );
            const valid = sparseEqReference(id, past, date);
            refRows.push(...valid);
            checked.add(id);
          } catch {
            failed++;
          }
        }
        for (const { ids, start } of batches) {
          if (serial !== token) return;
          try {
            let past = await allRows(
              'world500_records',
              {
                select: '*',
                metric_id: 'in.(' + ids.join(',') + ')',
                local_date: 'gte.' + start,
                and: '(local_date.lte.' + end + ')',
                order: 'record_id.asc',
              },
              c,
              5000,
            );
            let valid = past.filter(
              (r) =>
                r.local_date >= start &&
                r.local_date <= end &&
                ids.includes(r.metric_id) &&
                validate([r], r.local_date).length,
            );
            refRows.push(...valid);
            for (let id of ids) checked.add(id);
          } catch (e) {
            failed += ids.length;
          }
        }
        // A monthly water sample may be older than the ordinary 30-day window.
        // Fetch at most one nearest row on either side, without changing its date.
        for (const id of riverIds) {
          if (serial !== token) return;
          try {
            const source = riverRoutes.find(([metric]) => metric === id)[2];
            const params = {
              select: '*',
              metric_id: 'eq.' + id,
              source_id: 'eq.' + source,
              data_type: 'in.(OBS,DERIVED)',
              limit: 1,
            };
            const before = req(
              'world500_records',
              { ...params, local_date: 'lt.' + date, order: 'local_date.desc,fetched_at.desc' },
              c,
            );
            const after =
              date < today()
                ? req(
                    'world500_records',
                    {
                      ...params,
                      local_date: 'gt.' + date,
                      and: '(local_date.lte.' + today() + ')',
                      order: 'local_date.asc,fetched_at.desc',
                    },
                    c,
                  )
                : Promise.resolve([]);
            const [past, next] = await Promise.all([before, after]);
            refRows.push(
              ...riverReferenceRows(
                id,
                date,
                [...past, ...next].filter((r) => validate([r], r.local_date).length),
              ),
            );
            checked.add(id);
          } catch (_) {
            failed++;
          }
        }
        // Keep the initial 30-day lookup fast; only unresolved metrics need older records.
        const olderIds = dailyIds.filter(
          (id) => checked.has(id) && !latestPastReference(refRows, id, date).length,
        );
        for (let i = 0; i < olderIds.length; i += 4) {
          if (serial !== token) return;
          await Promise.allSettled(
            olderIds.slice(i, i + 4).map(async (id) => {
              try {
                refRows.push(...(await loadOlderDailyReference(id, date, c)));
              } catch (_) {
                checked.delete(id);
                failed++;
              }
            }),
          );
        }
        let futureRows = [],
          futureChecked = new Set();
        const peakIds = missingIds.filter((id) => marinePeakIds.has(id));
        if (peakIds.length) {
          try {
            const start = shift(date, 1),
              end = shift(date, 3);
            const future = await allRows(
              'world500_records',
              {
                select: '*',
                metric_id: 'in.(' + peakIds.join(',') + ')',
                local_date: 'gte.' + start,
                and: '(local_date.lte.' + end + ')',
                data_type: 'eq.FCST',
                order: 'record_id.asc',
              },
              c,
              5000,
            );
            futureRows = future.filter(
              (r) =>
                r.local_date >= start &&
                r.local_date <= end &&
                peakIds.includes(r.metric_id) &&
                r.data_type === 'FCST' &&
                validate([r], r.local_date).length,
            );
            futureChecked = new Set(peakIds);
          } catch (e) {
            failed += peakIds.length;
          }
        }
        if (failed) refState = '参考値：' + failed + '項目の照会失敗（未保存とは断定不可）';
        if (serial !== token) return;
        recentReference = refRows;
        marineFutureReference = futureRows;
        marineFutureChecked = futureChecked;
        recentChecked = checked;
        referenceStatus = refState;
        indexComparisons();
        scheduleObservationRender(serial);
      })();
      const settled = await Promise.allSettled([
        samplingTask,
        upperGapTask,
        comparisonTask,
        logsTask,
        refsTask,
        previewTask,
      ]);
      return (
        serial === token &&
        settled.every((result) => result.status === 'fulfilled') &&
        settled[3].value === true &&
        [...comparisonState.values()].every((state) => state === 'ok') &&
        marineSamplingFailed.size === 0 &&
        upperGapFailed.size === 0 &&
        referenceStatus === ''
      );
    } catch (err) {
      if (serial !== token) return;
      referenceStatus = '過去日の参考値はオンラインで再読み込みしてください。';
      if (sourceLogState === 'loading') {
        sourceLogState = c ? 'error' : 'unconfigured';
        renderSourceStatus();
      }
      // Optional period loading has its own status and retry path.
      $('world500Status').textContent =
        err.message +
        (fromCache
          ? ' ｜ 端末キャッシュ（代表局・古い可能性）：' + fmt(lastFresh)
          : ' ｜ 未取得値は表示しません。');
      indexComparisons();
      render();
      await loadForecastPreview(date, serial);
    }
  }
  async function exportDay() {
    const date = currentDate;
    try {
      const rows = await fullExportRows(date);
      if (!rows.length) throw Error('対象日の保存行なし');
      download(
        'StudyPortal_world_' + date + '.json',
        JSON.stringify(
          { date, cache: false, read_at: new Date().toISOString(), records: rows, runs },
          null,
          2,
        ),
        'application/json',
      );
    } catch (e) {
      $('world500Status').textContent = '全局JSON出力失敗：' + e.message;
    }
  }
  const observationDashboard = createObservationDashboard({
    catalog: WORLD500_CATALOG,
    groups: WORLD500_GROUPS,
    req,
    cfg,
    validate,
    numeric,
    metricDataKind,
    partialRecord,
    shift,
    validDate,
    el,
    $,
    sources,
    types,
    getAstronomySelection: () => [...astronomySelection],
    sharedHistory: sharedObservationHistory,
    isHistorical: (date) => date < today(),
    onRefresh: () => encHistoryCache.clear(),
  });
  window.nexusExpansionWorld = () => ({
    catalog: { metrics: WORLD500_CATALOG },
    getDate: () => $('world500Date').value,
    readCurrent: () => ({
      date: currentDate,
      loaded: !!lastFresh,
      loadedAt: lastFresh,
      rows: current,
    }),
    analysis: {
      dashboard: observationDashboard,
      analyzeExports: window.NexusDiscovery?.analyzeExports,
    },
  });
  function chart() {
    return observationDashboard.render();
  }

  function renderDiaryWorld() {
    let root = $('world502DiarySummary');
    if (!root) return;
    const date = $('world500Date').value;
    if (root.dataset.observationDate === date) return;
    root.dataset.observationDate = date;
    root.replaceChildren();
    root.append(
      el('h2', '関連する世界観測'),
      el('p', date + ' JST ｜ 観測データは独立した「世界観測」画面で確認できます。', 'muted'),
    );
    let btn = el('button', 'この日の世界観測を開く', 'small');
    btn.type = 'button';
    btn.onclick = () => window.world500OpenLog(date);
    root.append(btn);
  }
  function download(name, text, type) {
    let a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function bundle(records) {
    let date = $('world500Date').value;
    if (!validDate(date) || date !== currentDate)
      throw Error('対象日の世界観測を先に読み込んでください');
    let r = typeof diary418Data === 'function' ? diary418Data().items[date] : null;
    if (!r || r.deleted) throw Error('対象日の日記がありません');
    let row = Object.fromEntries(
      ['date', 'summary', 'questions', 'coverage', 'good', 'bad', 'tomorrow', 'scores'].map((k) => [
        k,
        r[k],
      ]),
    );
    row.verified = true;
    let ids = new Set(records.map((x) => x.metric_id));
    return {
      schema: 'nexus.diary-world.bundle',
      version: 1,
      date,
      diary: { version: 1, type: 'dailyDiary', mode: 'explain', rows: [row] },
      conversation_url: r.url,
      world: {
        as_of: lastFresh,
        catalog_version: '5.1.6',
        cache: false,
        records,
        coverage: {
          candidate_ids: WORLD500_CATALOG.length - periodicIds.size,
          with_values: ids.size,
        },
        missing: WORLD500_CATALOG.filter((m) => !periodicIds.has(m.id) && !ids.has(m.id)).map(
          (m) => ({
            metric_id: m.id,
            reason: m.supported ? 'NO_SAVED_VALUE_REASON_UNCONFIRMED' : 'NOT_IMPLEMENTED',
            detail: m.blocker,
          }),
        ),
      },
    };
  }
  async function bundleAction(mode) {
    let status = $('world502BundleStatus');
    try {
      let date = $('world500Date').value;
      if (
        typeof diary418Data !== 'function' ||
        !diary418Data().items[date] ||
        diary418Data().items[date].deleted
      )
        throw Error('対象日の日記がありません');
      if (currentDate !== date || !lastFresh) {
        status.textContent = '統合出力用の観測値を読み込み中…';
        await load();
      }
      if (currentDate !== date || $('world500Date').value !== date || !lastFresh)
        throw Error('対象日の観測値を確認できません。再試行してください');
      let records = await fullExportRows(date),
        b = bundle(records),
        t = JSON.stringify(b, null, 2);
      if (mode === 'copy') {
        await navigator.clipboard.writeText(t);
        status.textContent = '統合JSONをコピーしました（個人日記を含みます）';
      } else {
        download('NEXUS_diary_world_' + b.date + '.json', t, 'application/json');
        status.textContent = '統合JSONを出力しました';
      }
    } catch (e) {
      status.textContent = e.message;
    }
  }
  async function csvDay() {
    const date = currentDate;
    try {
      const records = await fullExportRows(date);
      if (!records.length) throw Error('対象日の保存行なし');
      let keys = [
        'metric_id',
        'local_date',
        'location_id',
        'source_id',
        'data_type',
        'value_numeric',
        'value_text',
        'canonical_unit',
        'valid_from',
        'valid_to',
        'fetched_at',
        'status',
        'quality_flag',
        'source_url',
      ];
      let cell = (v) => {
        let s = String(v ?? '');
        if (/^[=+@\-\t\r]/.test(s) && typeof v !== 'number') s = "'" + s;
        return '"' + s.replace(/"/g, '""') + '"';
      };
      download(
        'NEXUS_world_' + date + '.csv',
        '\ufeff' +
          [
            keys.join(','),
            ...records.map((r) => keys.map((k) => cell(r.payload[k])).join(',')),
          ].join('\r\n'),
        'text/csv;charset=utf-8',
      );
    } catch (e) {
      $('world500Status').textContent = '全局CSV出力失敗：' + e.message;
    }
  }
  function previewBundle(b) {
    if (
      !b ||
      b.schema !== 'nexus.diary-world.bundle' ||
      b.version !== 1 ||
      !validDate(b.date) ||
      b.diary?.rows?.length !== 1 ||
      b.diary.rows[0].date !== b.date ||
      !Array.isArray(b.world?.records) ||
      b.world.records.length > 10000
    )
      throw Error('統合形式・日付・レコード数が不正です');
    let packet = { meta: b.diary, url: b.conversation_url };
    diary418Plan(packet);
    if (typeof sp40Packet === 'function') sp40Packet('SP26:' + JSON.stringify(packet));
    let good = validate(b.world.records, b.date);
    if (good.length !== b.world.records.length) throw Error('観測スナップショットの形式不正');
    let index = new Map(
      current.filter((r) => r.local_date === b.date).map((r) => [r.record_id, r]),
    );
    let matched = good.filter((r) => {
      let v = index.get(r.record_id);
      return (
        v && v.revision === r.revision && JSON.stringify(v.payload) === JSON.stringify(r.payload)
      );
    }).length;
    return { packet, matched, total: good.length, date: b.date, records: good };
  }
  let pendingBundle = null;
  $('world502BundleCopy').onclick = () => bundleAction('copy');
  $('world502BundleExport').onclick = () => bundleAction('export');
  $('world502CSV').onclick = csvDay;
  $('world502BundleFile').onchange = async (e) => {
    pendingBundle = null;
    $('world502SnapshotPreview').replaceChildren();
    $('world502BundleImport').disabled = true;
    let status = $('world502BundleStatus');
    try {
      let f = e.target.files[0];
      if (!f) return;
      if (f.size > 16000000) throw Error('ファイル上限16MB');
      let b = JSON.parse(await f.text());
      pendingBundle = previewBundle(b);
      let snap = $('world502SnapshotPreview');
      snap.replaceChildren();
      for (let r of pendingBundle.records) {
        let d = el('div', '', 'world500-item');
        d.append(
          el(
            'strong',
            r.metric_id +
              ' ｜ ' +
              (metricMap.get(r.metric_id)?.name || '') +
              '（' +
              metricKindLabels[metricDataKind(r)] +
              '）',
          ),
          el(
            'p',
            displayValue(r) + ' ｜ ' + r.source_id + ' ｜ ' + r.location_id + ' ｜ ' + r.data_type,
          ),
        );
        snap.append(d);
      }
      status.textContent = `日付 ${pendingBundle.date}・観測 ${pendingBundle.total}件（読取形式確認、現在読込済み正本と完全一致 ${pendingBundle.matched}件）。観測はDBへ書き込みません。日記のみ登録できます。`;
      $('world502BundleImport').disabled = false;
    } catch (e) {
      status.textContent = e.message;
    } finally {
      e.target.value = '';
    }
  };
  $('world502BundleImport').onclick = async () => {
    if (!pendingBundle) return;
    let b = pendingBundle;
    pendingBundle = null;
    $('world502BundleImport').disabled = true;
    let ok = await sp40Register('SP26:' + JSON.stringify(b.packet), 'world502BundleImportSource');
    $('world502BundleStatus').textContent = ok
      ? '日記登録完了。観測は書き込まず正本を再読込します。'
      : '日記の登録未完了。共通教材登録のエラーを確認してください。';
    if (ok) {
      setDate(b.date, false);
      setTab('diary');
    }
  };
  window.world502DiaryRefresh = () => {
    if (tab === 'diary' && !$('diary418Pane').hidden) renderDiaryWorld();
  };

  installComparisonStyle();
  installIconStyle524();
  $('world500Metric').replaceChildren(
    new Option('全項目・分野別ダッシュボード', '__all__'),
    ...WORLD500_CATALOG.filter((m) => m.supported).map((m) => new Option(m.name, m.id)),
  );
  $('world500Series').append(new Option('モデル予報（スナップショット別）', 'FCST'));
  $('world500Series').prepend(new Option('保存済み種別を自動選択（混合なし）', 'AUTO'));
  $('world500Series').value = 'AUTO';
  for (const id of ['world500Metric', 'world500Series', 'world500Period'])
    $(id).onchange = () => {
      if (tab === 'stats') chart();
    };
  $('world500ChartGo').textContent = '統計を更新';
  setDate($('diary418Date').value || today(), false, false);
  $('world500Date').onchange = (e) => setDate(e.target.value);
  for (let [id, delta, base] of [
    ['world500Prev', -1, false],
    ['world500Next', 1, false],
    ['world500Yesterday', -1, true],
    ['world500Tomorrow', 1, true],
  ])
    $(id).onclick = () => setDate(shift(base ? tabToday() : $('world500Date').value, delta));
  // Only the diary's Today button returns to automatic date selection.
  $('world500Today').onclick = () => setDate(tabToday(), true, tab !== 'diary');
  $('world500Refresh').onclick = () => load(true);
  $('world500Export').onclick = exportDay;
  $('world500ChartGo').onclick = () => observationDashboard.refresh();
  renderSourceStatus();
  render();
  window.world500SetDate = setDate;
  window.nexusWorldEncyclopedia = async (id, trigger) => {
    if (!metricMap.has(id)) throw Error('関連教材が見つかりません');
    const api = await encLoad();
    api.open(encBridge, id, encBridge.date(), null, null, trigger);
  };
  window.world500OpenDiary = (date) => {
    setDate(date, false);
    if (typeof setMode40 === 'function' && $('diary418Pane').hidden) setMode40('diary');
    else setTab('diary');
  };
  window.world500OpenLog = (date) => {
    setDate(date, false);
    if (typeof setMode40 === 'function') setMode40('world');
    else setTab('log');
    window.scrollTo(0, 0);
  };
  window.world500OpenMetric = (id, date) => {
    const metric = metricMap.get(id);
    if (!metric) return false;
    auditQuery = '';
    auditFilter = 'all';
    window.world500OpenLog(date || today());
    const root = $('world500Metrics');
    openObservationAuditGroup(metric.category);
    auditPanel(root, groupObservationRows(current));
    auditAssistant.selectMetric(id, false, metricKindSelections.get(id));
    const reveal = () => {
      const target = root.querySelector(`article[data-metric-id="${id}"]`);
      if (!target) return;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center',
      });
    };
    requestAnimationFrame(reveal);
    return true;
  };
  window.addEventListener('focus', () => {
    if (
      tab === 'log' &&
      !$('world527LogPane').hidden &&
      (!lastFresh || Date.now() - Date.parse(lastFresh) > 60000)
    )
      load();
    else window.world502DiaryRefresh();
  });
})();
