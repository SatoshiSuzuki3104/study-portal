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
  const types = {
    OBS: '観測速報・カタログ速報',
    FCST: 'モデル予報',
    CALC: '推算・計算',
    ANALYSIS: '再解析（実測ではない）',
    DERIVED: '派生集計',
  };
  const sources = {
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
  /* @NEXUS_STATISTICS@ */
  const {
    savedCoverage,
    today,
    shift,
    fmt,
    validDate,
    displayValue,
    latestSeries,
    observationFirst,
    comparisonOffsets,
    numeric,
    comparisonKey,
    latestByKey,
    latestPastNumeric,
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
    periodStatus = '',
    recentReference = [],
    referenceStatus = '',
    current = [],
    currentDate = '',
    runs = [],
    jobs = [],
    token = 0,
    tab = 'diary',
    lastFresh = null,
    fromCache = false;
  /* @NEXUS_REPOSITORY@ */
  /* @NEXUS_DASHBOARD@ */
  const { cfg, req, allRows, cacheGet, cachePut } = createObservationRepository();

  /* Osaka observations: lightweight daily index, representative rows, on-demand full metric.
   The database remains the source of truth; no data are deleted or replaced. */
  const osakaLazySource = 'osaka_air_all_obs';
  let osakaDailyCounts = new Map();
  const osakaDetailCache = new Map();
  /* @NEXUS_OSAKA_REPRESENTATIVES@ */
  async function loadDayOverview(date, c, preferred = new Map()) {
    const params = { local_date: 'eq.' + date, order: 'record_id.asc' };
    const [ordinary, meta] = await Promise.all([
      allRows(
        'world500_records',
        { ...params, select: '*', source_id: 'neq.' + osakaLazySource },
        c,
        10000,
      ),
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

  function validate(rows, date) {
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
        (typeof x.payload.value_text === 'string' ||
          (typeof x.payload.value_numeric === 'number' &&
            Number.isFinite(x.payload.value_numeric))),
    );
  }
  function setDate(s, refresh = true) {
    if (!validDate(s)) return;
    $('world500Date').value = s;
    $('diary418Date').value = s;
    if (!refresh) return;
    if (tab === 'log') load();
    else if (tab === 'stats') chart();
    else renderDiaryWorld(new Map());
  }
  function setTab(next) {
    if (!['diary', 'log', 'stats'].includes(next)) return;
    tab = next;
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
    if (next !== 'stats') observationDashboard.cancel();
    if (next === 'log') load();
    else if (next === 'stats') chart();
    else renderDiaryWorld(new Map());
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
  /* 5.1.7: exact-day comparison and complete catalog audit (read-only). */
  let comparisonRows = [],
    comparisonState = new Map(),
    comparisonIndex = new Map(),
    auditOpen = true,
    auditGroups = new Set(),
    auditExpandAll = false,
    auditQuery = '',
    auditFilter = 'all',
    historyAudit = null,
    historyAuditStatus = '',
    historyAuditBusy = false;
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
    let x = el('div', '', 'world517-strip');
    for (let [label, date] of compareDates(r)) x.append(compareCell(r, label, date, idx, states));
    return x;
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
  function auditPanel(root, grouped) {
    let panel = el('details', '', 'world503-group world517-audit');
    panel.open = auditOpen;
    panel.ontoggle = () => {
      auditOpen = panel.open;
    };
    let periodicCount = new Set(periodReference.map((r) => r.metric_id)).size,
      fullCount = WORLD500_CATALOG.length,
      supported = WORLD500_CATALOG.filter((m) => m.supported).length;
    panel.append(
      el(
        'summary',
        '全' +
          fullCount +
          '項目 点検・増減比較 ｜ 選択日・期間統計の保存値あり ' +
          (grouped.size + periodicCount) +
          ' / ' +
          fullCount,
      ),
      el('p', '大阪府全局は詳細で取得。一覧の急変判定は代表局・既存系列のみ。'),
      el(
        'p',
        '日次 ' +
          grouped.size +
          ' / ' +
          (fullCount - periodicIds.size) +
          ' ｜ 期間統計 ' +
          periodicCount +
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
    panel.append(el('small', state));
    if (periodStatus) panel.append(el('small', periodStatus));
    if (referenceStatus) panel.append(el('small', referenceStatus));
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
    panel.append(controls);
    if (historyAuditStatus) panel.append(el('small', historyAuditStatus));
    let input = el('input');
    input.type = 'search';
    input.placeholder = '全項目から検索（ID・名称・分類）';
    let filter = el('select');
    for (let [v, t] of [
      ['all', '全項目'],
      ['missing', '保存値なし'],
      ['available', '保存値あり'],
      ['unsupported', '未実装'],
      ['sharp', '急変あり'],
    ])
      filter.append(new Option(t, v));
    input.value = auditQuery;
    filter.value = auditFilter;
    controls.append(input, filter);
    let groups = el('div');
    panel.append(groups);
    let metricsByPeriod = new Map();
    for (let r of periodReference) {
      if (!metricsByPeriod.has(r.metric_id)) metricsByPeriod.set(r.metric_id, []);
      metricsByPeriod.get(r.metric_id).push(r);
    }
    let priorByMetric = new Map();
    for (let r of comparisonRows) {
      if (!priorByMetric.has(r.metric_id)) priorByMetric.set(r.metric_id, []);
      priorByMetric.get(r.metric_id).push(r);
    }
    function draw() {
      groups.replaceChildren();
      let q = input.value.trim().toLowerCase(),
        f = filter.value;
      for (let [code, name] of Object.entries(WORLD500_GROUPS)) {
        let group = el('details', '', 'world503-group');
        group.dataset.auditGroup = code;
        group.open = auditExpandAll || auditGroups.has(code) || !!q || f !== 'all';
        group.ontoggle = () => {
          if (group.open) auditGroups.add(code);
          else auditGroups.delete(code);
        };
        let grid = el('div', '', 'world517-audit-grid'),
          count = 0,
          have = 0;
        const missingNames = [];
        const shownMetrics = [];
        const shownAvailable = new Set();
        for (let m of WORLD500_CATALOG.filter((m) => m.category === code)) {
          if (q && !(m.id + ' ' + m.name + ' ' + name).toLowerCase().includes(q)) continue;
          let period = periodicIds.has(m.id),
            rs = period ? metricsByPeriod.get(m.id) || [] : grouped.get(m.id) || [];
          if (period) {
            let latest = new Map();
            for (let r of rs) {
              let key = comparisonKey(r),
                old = latest.get(key);
              if (
                !old ||
                r.local_date > old.local_date ||
                (r.local_date === old.local_date &&
                  String(r.payload.fetched_at) > String(old.payload.fetched_at))
              )
                latest.set(key, r);
            }
            rs = [...latest.values()];
          } else rs = [...latestByKey(rs).values()];
          if (code === 'WX') rs = observationFirst(rs);
          rs = astronomyRows(m.id, rs, astronomySelection);
          const referenceRows = !rs.length && code === 'SEA' ? marineReferenceRows(m.id) : [];
          const stored = !!(rs.length || referenceRows.length);
          let has = !!rs.length,
            sharp = rs.some((r) =>
              compareDates(r).some(
                ([_, date]) =>
                  changeResult(r, comparisonIndex.get(JSON.stringify([date, comparisonKey(r)])))
                    .sharp,
              ),
            );
          if (
            (f === 'missing' && stored) ||
            (f === 'available' && !stored) ||
            (f === 'unsupported' && m.supported) ||
            (f === 'sharp' && !sharp)
          )
            continue;
          count++;
          shownMetrics.push(m);
          if (has) {
            have++;
            shownAvailable.add(m.id);
          } else missingNames.push(m.id + ' ' + m.name);
          let item = el('article', '', 'world517-audit-item');
          item.dataset.metricId = m.id;
          item.append(
            iconHeader524(m.id, el('strong', m.id + ' ' + m.name), encButton(m.id)),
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
                        ? '期間統計の保存値なし（理由未確定）'
                        : missingStatus(m)),
            ),
          );
          const selectedDate = currentDate || $('world500Date').value;
          let fallbackRows = [];
          if (!has && !period) {
            const past = [...(priorByMetric.get(m.id) || []), ...recentReference];
            const selectedPast = astronomyRows(m.id, past, astronomySelection);
            fallbackRows = latestPastNumeric(selectedPast, m.id, selectedDate);
            if (sparseEqIds.has(m.id)) {
              fallbackRows = sparseEqReference(m.id, selectedPast, selectedDate);
            }
            if (Object.hasOwn(upperGapSources, m.id)) {
              fallbackRows = upperGapReference.filter((r) => r.metric_id === m.id);
            }
          }
          if (marineSamplingIds.has(m.id) && (has || referenceRows.length)) {
            marineSamplingPanel(item, has ? rs : referenceRows, !has);
          } else if (
            !has &&
            !fallbackRows.length &&
            referenceRows.length &&
            marinePeakIds.has(m.id)
          ) {
            const r = referenceRows[0];
            item.append(
              el('strong', displayValue(r)),
              el('small', r.local_date + ' ｜ 保存済みモデル予報（選択日とは別）'),
              el('small', fmt(r.payload.fetched_at) + ' 取得'),
              el(
                'small',
                (r.payload.location?.name || r.location_id) + ' ｜ ' + sources[r.source_id][0],
              ),
              rowDetail(r),
            );
          } else if (!has) {
            if (fallbackRows.length) {
              item.append(el('small', '選択日の値なし・以下は直近の保存参考値'));
              for (const r of fallbackRows) {
                const line = el('div', '', 'world503-line');
                line.append(
                  ...observationValueHeading(r),
                  el(
                    'small',
                    (r.data_type === 'FCST' ? '予報対象日 ' : '観測・対象日 ') +
                      r.local_date +
                      '（選択日とは別）',
                  ),
                  el('small', fmt(r.payload.fetched_at) + ' 取得'),
                  el('small', types[r.data_type] + ' ｜ ' + sources[r.source_id][0]),
                  el('small', r.payload.location?.name || r.location_id),
                  rowDetail(r),
                );
                item.append(line);
              }
            } else item.append(el('strong', '-'));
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
                    (r) => r.local_date === d,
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
            item.append(missingStrip);
            if (m.blocker) item.append(el('small', m.blocker));
            if (!period && !fallbackRows.length) {
              let past = astronomyRows(m.id, priorByMetric.get(m.id) || [], astronomySelection);
              if (past.length) {
                let d = past.reduce((a, r) => (r.local_date > a ? r.local_date : a), '');
                item.append(el('small', '比較日の保存あり：' + d));
                for (let r of latestByKey(past.filter((r) => r.local_date === d)).values())
                  item.append(
                    el(
                      'small',
                      displayValue(r) +
                        ' ｜ ' +
                        sources[r.source_id][0] +
                        ' ｜ ' +
                        r.location_id +
                        '（当日値ではない）',
                    ),
                  );
              }
              let ref = astronomyRows(
                m.id,
                recentReference.filter((r) => r.metric_id === m.id),
                astronomySelection,
              );
              if (ref.length) {
                let day = ref.reduce((d, r) => (r.local_date > d ? r.local_date : d), '');
                item.append(el('small', '最新保存日 ' + day + '（選択日とは別）'));
                for (let r of latestSeries(ref.filter((r) => r.local_date === day)))
                  item.append(el('small', displayValue(r) + ' ｜ ' + sources[r.source_id][0]));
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
              line.append(
                ...observationValueHeading(r),
                el(
                  'small',
                  (period
                    ? '対象期間 ' + r.payload.extra.period_label + '（参考値）'
                    : r.local_date) +
                    ' ｜ ' +
                    (code === 'AST' && m.id !== 'AST.30'
                      ? '地点別系列'
                      : r.payload.location?.name || r.location_id) +
                    ' ｜ ' +
                    types[r.data_type] +
                    ' ｜ ' +
                    sources[r.source_id][0],
                ),
                compareStrip(r),
                rowDetail(r),
              );
              item.append(line);
            }
          }
          if (historyAudit && !period) {
            let days = historyAudit.get(m.id);
            item.append(
              el(
                'small',
                days?.size
                  ? '保存行あり ' + days.size + '/31日 ｜ 最終 ' + [...days].sort().at(-1)
                  : '31日間に保存行なし（品質未検証）',
              ),
            );
          }
          const kindRows = has ? rs : referenceRows.concat(fallbackRows);
          const unchecked =
            !lastFresh || fromCache || marineSavedCoverage([m], new Set()).unchecked;
          const emptyLabel = code === 'SEA' && unchecked ? '保存値未確認' : '保存値なし';
          attachMetricKinds(item, m.id, kindRows, emptyLabel);
          grid.append(item);
        }
        if (count) {
          const countLabel = name + ' ｜ ' + have + ' / ' + count;
          let summary = countLabel + ' 選択日・期間統計の保存値あり';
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
              shownAvailable,
              new Set([...recentReference, ...upperGapReference].map((r) => r.metric_id)),
              new Set([...recentChecked, ...upperGapChecked]),
            );
            summary += ' ｜ 直近保存値含む ' + coverage.available + ' / ' + coverage.total;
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
              ' ｜ 過去30日含む ' +
              coverage.available +
              ' / ' +
              coverage.total +
              (coverage.unchecked ? '（未確認 ' + coverage.unchecked + '項目）' : '');
          }
          group.append(el('summary', summary));
          if (code === 'AST') group.append(astronomyRegionControl(grouped, 'audit'));
          if (code === 'SEA') {
            group.append(
              el(
                'small',
                '保存実績：選択日・期間統計、過去30日、最新の採水観測、ピーク周期の翌3日以内の保存済み予報。選択日への転記はしません。',
                'muted',
              ),
            );
          }
          if (code === 'WX' && missingNames.length) {
            const missingLabel = missingNames.join('、');
            group.append(el('p', '選択日の保存値なし：' + missingLabel));
          }
          group.append(grid);
          groups.append(group);
        }
      }
      if (!groups.childNodes.length) groups.append(el('p', '条件に該当する項目なし'));
    }
    input.oninput = () => {
      auditQuery = input.value;
      draw();
    };
    filter.onchange = () => {
      auditFilter = filter.value;
      draw();
    };
    draw();
    root.prepend(panel);
  }
  function installComparisonStyle() {
    let style = el('style');
    style.textContent = `.world517-audit small,.world517-audit-item small{display:block;line-height:1.5;overflow-wrap:anywhere;color:var(--mut)}.world517-controls{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}.world517-controls input,.world517-controls select{max-width:100%;min-width:0}.world517-audit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:8px;margin-top:8px}.world517-audit-item{min-width:0;border:1px solid var(--line);border-radius:8px;padding:8px;overflow-wrap:anywhere}.world517-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,90px),1fr));gap:4px;margin:7px 0}.world517-cell{border:1px solid var(--line);padding:4px;border-radius:5px;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.world517-cell strong,.world517-cell span{display:block;font-size:12px;line-height:1.5}.world517-cell .world517-up{color:#dc2626;font-weight:800}.world517-cell .world517-down{color:#2563eb;font-weight:800}.world517-cell small{display:block;font-size:10px;line-height:1.4;color:var(--mut)}@media(max-width:550px){.world517-audit-grid{grid-template-columns:1fr}.world517-strip{grid-template-columns:1fr}.world517-cell strong,.world517-cell span{font-size:12px}}`;
    document.head.append(style);
  }

  /* 5.2.3 encyclopedia: static content + existing authenticated personal store; read-only observations. */
  let encScript;
  function encLoad() {
    if (window.WorldEncyclopedia) return Promise.resolve(window.WorldEncyclopedia);
    if (!encScript) {
      encScript = new Promise((resolve, reject) => {
        let sc = el('script');
        sc.src = './world-encyclopedia.js?v=6.0';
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
  function air07Value(r) {
    if (!r) return '— 未取得';
    if (r.metric_id !== 'AIR.07' || r.data_type !== 'OBS' || r.source_id !== 'osaka_so2_obs')
      return displayValue(r);
    const p = r.payload,
      e = p.extra || {},
      xs = e.hourly_values;
    if (
      p.canonical_unit !== 'μg/m³' ||
      e.hourly_time_convention !== 'interval_end_1_to_24_JST' ||
      e.hourly_start_jst !== r.local_date + 'T00:00' ||
      !Array.isArray(xs) ||
      xs.length !== 24
    )
      return '— 有効時別値未確認';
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
      fmtN = (v) => (good(v) ? v.toFixed(3) : '—'),
      mean = (vs) => (vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null);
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
    const vals = (x) => {
      const q = x?.payload,
        a = q?.extra || {},
        v = a.hourly_values;
      return q?.canonical_unit === 'μg/m³' &&
        a.hourly_start_jst === x.local_date + 'T00:00' &&
        Array.isArray(v) &&
        v.length === 24 &&
        (x.data_type !== 'OBS' || a.hourly_time_convention === 'interval_end_1_to_24_JST')
        ? v
        : [];
    };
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
            (valid.length === 24 ? '日平均速報：' : '途中平均：') + fmtN(mean(valid)) + ' μg/m³',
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
      const xs = pins.map((x) => vals(x.r)),
        kinds = new Set(pins.map((x) => x.r.data_type)),
        mixed = kinds.size > 1;
      const isObs = pins.every((x) => x.r.data_type === 'OBS');
      let aligned = [];
      for (let i = 0; i < (mixed ? 23 : 24); i++) {
        let a = xs.map((v, j) =>
          mixed && pins[j].r.data_type === 'FCST'
            ? good(v[i]) &&
              good(v[i + 1]) &&
              Date.parse(pins[j].r.payload.fetched_at) <=
                Date.parse(c.day + 'T00:00:00+09:00') + i * 3600000
              ? (v[i] + v[i + 1]) / 2
              : null
            : v[i],
        );
        if (a.every(good)) aligned.push([i, a]);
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
        el('strong', '共通有効時間：' + aligned.length + ' / ' + (mixed ? 23 : 24)),
      );
      if (aligned.length) {
        const base = mean(aligned.map((x) => x[1][0]));
        for (let j = 0; j < pins.length; j++) {
          const avg = mean(aligned.map((x) => x[1][j]));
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
      s = osakaAirByMetric.get(r?.metric_id);
    return osakaAirObs(r) &&
      s &&
      e.parameter_code === s.code &&
      r.payload.canonical_unit === s.unit &&
      e.hourly_start_jst === r.local_date + 'T00:00' &&
      e.hourly_time_convention === 'interval_end_1_to_24_JST' &&
      Array.isArray(e.hourly_values) &&
      e.hourly_values.length === 24
      ? e.hourly_values.map((v) =>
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
  const osakaAirFmt = (v) =>
    v == null
      ? '—'
      : typeof v === 'number'
        ? Number(v.toFixed(3)).toLocaleString('ja-JP')
        : String(v);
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
    root.append(el('strong', osakaAirValue(r)));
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
      el(
        'strong',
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
        el('strong', displayValue(r)),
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
      fv = e.hourly_values,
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
      p.canonical_unit !== spec.unit ||
      !vars[spec.code] ||
      e.variable !== vars[spec.code] ||
      !['om_air', 'om_air07_region', 'om_hourly'].includes(f.source_id) ||
      e.hourly_start_jst !== f.local_date + 'T00:00' ||
      !Array.isArray(fv) ||
      fv.length !== 24
    )
      return [];
    // Only known instantaneous variables from the legacy expanded.py adapter and p4 CAMS; approximate hourly mean from endpoints.
    const base = Date.parse(f.local_date + 'T00:00:00+09:00'),
      fetch = Date.parse(p.fetched_at),
      num = (x) => typeof x === 'number' && Number.isFinite(x);
    let pairs = [];
    for (let i = 0; i < 23; i++)
      if (
        num(ov[i]) &&
        num(fv[i]) &&
        num(fv[i + 1]) &&
        Number.isFinite(fetch) &&
        fetch <= base + i * 3600000
      )
        pairs.push([ov[i], (fv[i] + fv[i + 1]) / 2]);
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
            let ds = pairs.map(([a, b]) => b - a),
              mean = (xs) => xs.reduce((x, y) => x + y, 0) / xs.length;
            comp.append(
              el(
                'p',
                (o.payload.location?.name || o.location_id) +
                  ' × ' +
                  (f.payload.location?.name || f.location_id) +
                  '：' +
                  pairs.length +
                  '共通区間 ｜ Bias ' +
                  osakaAirFmt(mean(ds)) +
                  ' ｜ MAE ' +
                  osakaAirFmt(mean(ds.map(Math.abs))) +
                  ' ｜ RMSE ' +
                  osakaAirFmt(Math.sqrt(mean(ds.map((x) => x * x)))) +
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
      let key = JSON.stringify([c.root, encStrictKey(r), r.local_date, days]),
        cached = encHistoryCache.get(key);
      if (cached && Date.now() - cached.at < 300000) return cached.rows;
      let start = shift(r.local_date, -days);
      let rows = await allRows(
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
      );
      rows = rows.filter(
        (x) =>
          x.local_date >= start &&
          x.local_date <= r.local_date &&
          validate([x], x.local_date).length &&
          encStrictKey(x) === encStrictKey(r),
      );
      encHistoryCache.set(key, { at: Date.now(), rows });
      if (encHistoryCache.size > 20) encHistoryCache.delete(encHistoryCache.keys().next().value);
      return rows;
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
    OBS: '実績値',
    FCST: '予報値',
    ANALYSIS: '解析・再解析値',
    CALC: '推算値',
    DERIVED: '派生計算値',
    OBS_DERIVED: '実績由来の計算値',
    ANALYSIS_DERIVED: '再解析由来の計算値',
    ESTIMATE: '速報推定値',
    STAT: '公表統計値',
    UNKNOWN: '種別未確認',
  };
  function metricDataKind(row) {
    const source = row.source_id || '';
    const id = row.metric_id;
    if (row.data_type === 'FCST') return 'FCST';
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
  function attachMetricKinds(card, id, rows, emptyLabel = '保存値なし') {
    const title = card.querySelector('.world524-card-title');
    const heading = title?.firstElementChild;
    if (!heading) return;
    const kinds = metricKinds(rows);
    const suffix = el('small', '', 'world-metric-kind');
    suffix.style.cssText = 'font-size:.72em;font-weight:400;opacity:.8;white-space:normal';
    const label = (kind) => metricKindLabels[kind];
    const available = kinds.length ? kinds.map(label).join('・') : emptyLabel;
    suffix.textContent = '（' + available + '）';
    heading.append(suffix);
    if (kinds.length < 2) return;
    const select = el('select');
    select.setAttribute('aria-label', id + ' データ種別');
    select.style.cssText = 'max-width:100%;font-size:.8em;margin-block:4px';
    select.append(new Option('全種別', 'ALL'), ...kinds.map((k) => new Option(label(k), k)));
    title.append(select);
    const original = [...card.children].filter((node) => node !== title.parentElement);
    const displays = original.map((node) => node.style.display);
    const filtered = el('div');
    card.append(filtered);
    select.onchange = () => {
      const kind = select.value;
      const all = kind === 'ALL';
      original.forEach((node, index) => {
        node.style.display = all ? displays[index] : 'none';
      });
      filtered.replaceChildren();
      suffix.textContent = '（' + (all ? available : label(kind)) + '）';
      if (all) return;
      for (const row of latestSeries(rows.filter((r) => metricDataKind(r) === kind))) {
        const line = el('div', '', 'world503-line');
        line.append(
          ...observationValueHeading(row),
          el(
            'small',
            row.local_date +
              ' ｜ ' +
              (row.metric_id.startsWith('AST.') && row.metric_id !== 'AST.30'
                ? '地点別系列'
                : row.payload.location?.name || row.location_id),
          ),
          el('small', label(kind) + ' ｜ ' + (sources[row.source_id]?.[0] || row.source_id)),
          compareStrip(row),
          encButton(id, row),
          rowDetail(row),
        );
        filtered.append(line);
      }
    };
  }
  function iconHeader524(id, ...children) {
    let head = el('div', '', 'world524-card-head'),
      left = el('div', '', 'world524-card-title'),
      slot = el('div', '', 'world524-icon-slot');
    left.append(...children);
    slot.dataset.iconMetric = id;
    slot.title = id + '.png';
    head.append(left, slot);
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
      };
      slot.append(img);
      img.src = url;
    }
    return head;
  }
  function encIcon(button) {
    return iconURL524(button.dataset.encyclopedia);
  }
  function installIconStyle524() {
    let style = el('style');
    style.textContent = `.world524-card-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(40px,38%);gap:6px;align-items:center;min-width:0}.world524-card-title{min-width:0;overflow-wrap:anywhere}.world524-card-title h3{margin-top:0}.world524-card-title>button[data-encyclopedia]{margin-inline-start:8px;margin-block:3px;vertical-align:middle;max-width:calc(100% - 8px)}.world524-icon-slot{width:100%;max-width:80px;aspect-ratio:1;justify-self:end;box-sizing:border-box;border:1px dashed var(--line,#8884);border-radius:10px;overflow:hidden;display:grid;place-items:center;pointer-events:none}.world524-icon-slot img{width:100%;height:100%;object-fit:contain;opacity:0}.world524-icon-ready{border-color:transparent}.world524-icon-ready img{opacity:1}`;
    document.head.append(style);
  }
  function encButton(id, r = null) {
    let b = el(
      'button',
      id ? (r ? 'この系列の解説' : '観測解説') : '百科事典・整備率',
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
        if (id) api.open(encBridge, id, day, r, icon, b);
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
  function marineSamplingPanel(card, rows, reference) {
    const ordered = [...rows].sort((a, b) => a.location_id.localeCompare(b.location_id));
    const first = ordered.find((r) => r.location_id === 'osaka-pref-sea:A-2:surface') || ordered[0];
    if (!first) return;
    card.append(
      el('strong', displayValue(first)),
      el('small', (first.payload.location?.name || first.location_id) + ' ｜ 実測採水値'),
      el('small', '採水日 ' + first.local_date + (reference ? '（選択日とは別）' : '')),
      el('small', fmt(first.payload.fetched_at) + ' 取得'),
    );
    const details = el('details');
    details.append(el('summary', '観測地点・層別の値（' + ordered.length + '件）'));
    for (const r of ordered) {
      const line = el('div', '', 'world503-line');
      line.append(
        el('strong', displayValue(r)),
        el('small', r.payload.location?.name || r.location_id),
        el('small', r.local_date + ' ｜ ' + sources[r.source_id][0]),
        rowDetail(r),
      );
      details.append(line);
    }
    card.append(details);
  }
  function missingStatus(m) {
    if (!lastFresh || fromCache) return '選択日保存値なし・オンライン未確認';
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
              fallbackRows = sparseEqReference(m.id, selectedPast, selectedDate);
            }
            if (Object.hasOwn(upperGapSources, m.id)) {
              fallbackRows = upperGapReference.filter((r) => r.metric_id === m.id);
            }
          }
          if (marineSamplingIds.has(m.id) && (has || referenceRows.length)) {
            marineSamplingPanel(item, has ? rs : referenceRows, !has);
          } else if (
            !has &&
            !fallbackRows.length &&
            referenceRows.length &&
            marinePeakIds.has(m.id)
          ) {
            const r = referenceRows[0];
            item.append(
              el('strong', displayValue(r)),
              el('small', r.local_date + ' ｜ 保存済みモデル予報（選択日とは別）'),
              el('small', fmt(r.payload.fetched_at) + ' 取得'),
              el(
                'small',
                (r.payload.location?.name || r.location_id) + ' ｜ ' + sources[r.source_id][0],
              ),
              rowDetail(r),
            );
          } else if (!has) {
            if (fallbackRows.length) {
              item.append(el('small', '選択日の値なし・以下は直近の保存参考値'));
              for (const r of fallbackRows) {
                const line = el('div', '', 'world503-line');
                line.append(
                  ...observationValueHeading(r),
                  el(
                    'small',
                    (r.data_type === 'FCST' ? '予報対象日 ' : '観測・対象日 ') +
                      r.local_date +
                      '（選択日とは別）',
                  ),
                  el('small', fmt(r.payload.fetched_at) + ' 取得'),
                  el('small', types[r.data_type] + ' ｜ ' + sources[r.source_id][0]),
                  el('small', r.payload.location?.name || r.location_id),
                  rowDetail(r),
                );
                item.append(line);
              }
            } else item.append(el('strong', '-'));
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
                    (r) => r.local_date === d,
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
            item.append(missingStrip);
            if (m.blocker) item.append(el('small', m.blocker));
            if (!period && !fallbackRows.length) {
              let past = astronomyRows(m.id, priorByMetric.get(m.id) || [], astronomySelection);
              if (past.length) {
                let d = past.reduce((a, r) => (r.local_date > a ? r.local_date : a), '');
                item.append(el('small', '比較日の保存あり：' + d));
                for (let r of latestByKey(past.filter((r) => r.local_date === d)).values())
                  item.append(
                    el(
                      'small',
                      displayValue(r) +
                        ' ｜ ' +
                        sources[r.source_id][0] +
                        ' ｜ ' +
                        r.location_id +
                        '（当日値ではない）',
                    ),
                  );
              }
              let ref = astronomyRows(
                m.id,
                recentReference.filter((r) => r.metric_id === m.id),
                astronomySelection,
              );
              if (ref.length) {
                let day = ref.reduce((d, r) => (r.local_date > d ? r.local_date : d), '');
                item.append(el('small', '最新保存日 ' + day + '（選択日とは別）'));
                for (let r of latestSeries(ref.filter((r) => r.local_date === day)))
                  item.append(el('small', displayValue(r) + ' ｜ ' + sources[r.source_id][0]));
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
              line.append(
                ...observationValueHeading(r),
                el(
                  'small',
                  (period
                    ? '対象期間 ' + r.payload.extra.period_label + '（参考値）'
                    : r.local_date) +
                    ' ｜ ' +
                    (code === 'AST' && m.id !== 'AST.30'
                      ? '地点別系列'
                      : r.payload.location?.name || r.location_id) +
                    ' ｜ ' +
                    types[r.data_type] +
                    ' ｜ ' +
                    sources[r.source_id][0],
                ),
                compareStrip(r),
                rowDetail(r),
              );
              item.append(line);
            }
          }
          if (historyAudit && !period) {
            let days = historyAudit.get(m.id);
            item.append(
              el(
                'small',
                days?.size
                  ? '保存行あり ' + days.size + '/31日 ｜ 最終 ' + [...days].sort().at(-1)
                  : '31日間に保存行なし（品質未検証）',
              ),
            );
          }
          const kindRows = has ? rs : referenceRows.concat(fallbackRows);
          attachMetricKinds(item, m.id, kindRows);
          grid.append(item);
        }
        if (count) {
          const countLabel = name + ' ｜ ' + have + ' / ' + count;
          let summary = countLabel + ' 選択日・期間統計の保存値あり';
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
              shownAvailable,
              new Set([...recentReference, ...upperGapReference].map((r) => r.metric_id)),
              new Set([...recentChecked, ...upperGapChecked]),
            );
            summary += ' ｜ 直近保存値含む ' + coverage.available + ' / ' + coverage.total;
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
              ' ｜ 過去30日含む ' +
              coverage.available +
              ' / ' +
              coverage.total +
              (coverage.unchecked ? '（未確認 ' + coverage.unchecked + '項目）' : '');
          }
          group.append(el('summary', summary));
          if (code === 'AST') group.append(astronomyRegionControl(grouped, 'audit'));
          if (code === 'SEA') {
            group.append(
              el(
                'small',
                '保存実績：選択日・期間統計、過去30日、最新の採水観測、ピーク周期の翌3日以内の保存済み予報。選択日への転記はしません。',
                'muted',
              ),
            );
          }
          if (code === 'WX' && missingNames.length) {
            const missingLabel = missingNames.join('、');
            group.append(el('p', '選択日の保存値なし：' + missingLabel));
          }
          group.append(grid);
          groups.append(group);
        }
      }
      if (!groups.childNodes.length) groups.append(el('p', '条件に該当する項目なし'));
    }
    input.oninput = () => {
      auditQuery = input.value;
      draw();
    };
    filter.onchange = () => {
      auditFilter = filter.value;
      draw();
    };
    draw();
    root.prepend(panel);
  }
  function installComparisonStyle() {
    let style = el('style');
    style.textContent = `.world517-audit small,.world517-audit-item small{display:block;line-height:1.5;overflow-wrap:anywhere;color:var(--mut)}.world517-controls{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}.world517-controls input,.world517-controls select{max-width:100%;min-width:0}.world517-audit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:8px;margin-top:8px}.world517-audit-item{min-width:0;border:1px solid var(--line);border-radius:8px;padding:8px;overflow-wrap:anywhere}.world517-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,90px),1fr));gap:4px;margin:7px 0}.world517-cell{border:1px solid var(--line);padding:4px;border-radius:5px;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.world517-cell strong,.world517-cell span{display:block;font-size:12px;line-height:1.5}.world517-cell .world517-up{color:#dc2626;font-weight:800}.world517-cell .world517-down{color:#2563eb;font-weight:800}.world517-cell small{display:block;font-size:10px;line-height:1.4;color:var(--mut)}@media(max-width:550px){.world517-audit-grid{grid-template-columns:1fr}.world517-strip{grid-template-columns:1fr}.world517-cell strong,.world517-cell span{font-size:12px}}`;
    document.head.append(style);
  }

  /* 5.2.3 encyclopedia: static content + existing authenticated personal store; read-only observations. */
  let encScript;
  function encLoad() {
    if (window.WorldEncyclopedia) return Promise.resolve(window.WorldEncyclopedia);
    if (!encScript) {
      encScript = new Promise((resolve, reject) => {
        let sc = el('script');
        sc.src = './world-encyclopedia.js?v=6.0';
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
  function air07Value(r) {
    if (!r) return '— 未取得';
    if (r.metric_id !== 'AIR.07' || r.data_type !== 'OBS' || r.source_id !== 'osaka_so2_obs')
      return displayValue(r);
    const p = r.payload,
      e = p.extra || {},
      xs = e.hourly_values;
    if (
      p.canonical_unit !== 'μg/m³' ||
      e.hourly_time_convention !== 'interval_end_1_to_24_JST' ||
      e.hourly_start_jst !== r.local_date + 'T00:00' ||
      !Array.isArray(xs) ||
      xs.length !== 24
    )
      return '— 有効時別値未確認';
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
      fmtN = (v) => (good(v) ? v.toFixed(3) : '—'),
      mean = (vs) => (vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null);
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
    const vals = (x) => {
      const q = x?.payload,
        a = q?.extra || {},
        v = a.hourly_values;
      return q?.canonical_unit === 'μg/m³' &&
        a.hourly_start_jst === x.local_date + 'T00:00' &&
        Array.isArray(v) &&
        v.length === 24 &&
        (x.data_type !== 'OBS' || a.hourly_time_convention === 'interval_end_1_to_24_JST')
        ? v
        : [];
    };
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
            (valid.length === 24 ? '日平均速報：' : '途中平均：') + fmtN(mean(valid)) + ' μg/m³',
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
      const xs = pins.map((x) => vals(x.r)),
        kinds = new Set(pins.map((x) => x.r.data_type)),
        mixed = kinds.size > 1;
      const isObs = pins.every((x) => x.r.data_type === 'OBS');
      let aligned = [];
      for (let i = 0; i < (mixed ? 23 : 24); i++) {
        let a = xs.map((v, j) =>
          mixed && pins[j].r.data_type === 'FCST'
            ? good(v[i]) &&
              good(v[i + 1]) &&
              Date.parse(pins[j].r.payload.fetched_at) <=
                Date.parse(c.day + 'T00:00:00+09:00') + i * 3600000
              ? (v[i] + v[i + 1]) / 2
              : null
            : v[i],
        );
        if (a.every(good)) aligned.push([i, a]);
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
        el('strong', '共通有効時間：' + aligned.length + ' / ' + (mixed ? 23 : 24)),
      );
      if (aligned.length) {
        const base = mean(aligned.map((x) => x[1][0]));
        for (let j = 0; j < pins.length; j++) {
          const avg = mean(aligned.map((x) => x[1][j]));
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
      s = osakaAirByMetric.get(r?.metric_id);
    return osakaAirObs(r) &&
      s &&
      e.parameter_code === s.code &&
      r.payload.canonical_unit === s.unit &&
      e.hourly_start_jst === r.local_date + 'T00:00' &&
      e.hourly_time_convention === 'interval_end_1_to_24_JST' &&
      Array.isArray(e.hourly_values) &&
      e.hourly_values.length === 24
      ? e.hourly_values.map((v) =>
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
  const osakaAirFmt = (v) =>
    v == null
      ? '—'
      : typeof v === 'number'
        ? Number(v.toFixed(3)).toLocaleString('ja-JP')
        : String(v);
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
    root.append(el('strong', osakaAirValue(r)));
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
      el(
        'strong',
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
        el('strong', displayValue(r)),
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
      fv = e.hourly_values,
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
      p.canonical_unit !== spec.unit ||
      !vars[spec.code] ||
      e.variable !== vars[spec.code] ||
      !['om_air', 'om_air07_region', 'om_hourly'].includes(f.source_id) ||
      e.hourly_start_jst !== f.local_date + 'T00:00' ||
      !Array.isArray(fv) ||
      fv.length !== 24
    )
      return [];
    // Only known instantaneous variables from the legacy expanded.py adapter and p4 CAMS; approximate hourly mean from endpoints.
    const base = Date.parse(f.local_date + 'T00:00:00+09:00'),
      fetch = Date.parse(p.fetched_at),
      num = (x) => typeof x === 'number' && Number.isFinite(x);
    let pairs = [];
    for (let i = 0; i < 23; i++)
      if (
        num(ov[i]) &&
        num(fv[i]) &&
        num(fv[i + 1]) &&
        Number.isFinite(fetch) &&
        fetch <= base + i * 3600000
      )
        pairs.push([ov[i], (fv[i] + fv[i + 1]) / 2]);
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
            let ds = pairs.map(([a, b]) => b - a),
              mean = (xs) => xs.reduce((x, y) => x + y, 0) / xs.length;
            comp.append(
              el(
                'p',
                (o.payload.location?.name || o.location_id) +
                  ' × ' +
                  (f.payload.location?.name || f.location_id) +
                  '：' +
                  pairs.length +
                  '共通区間 ｜ Bias ' +
                  osakaAirFmt(mean(ds)) +
                  ' ｜ MAE ' +
                  osakaAirFmt(mean(ds.map(Math.abs))) +
                  ' ｜ RMSE ' +
                  osakaAirFmt(Math.sqrt(mean(ds.map((x) => x * x)))) +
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
      let key = JSON.stringify([c.root, encStrictKey(r), r.local_date, days]),
        cached = encHistoryCache.get(key);
      if (cached && Date.now() - cached.at < 300000) return cached.rows;
      let start = shift(r.local_date, -days);
      let rows = await allRows(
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
      );
      rows = rows.filter(
        (x) =>
          x.local_date >= start &&
          x.local_date <= r.local_date &&
          validate([x], x.local_date).length &&
          encStrictKey(x) === encStrictKey(r),
      );
      encHistoryCache.set(key, { at: Date.now(), rows });
      if (encHistoryCache.size > 20) encHistoryCache.delete(encHistoryCache.keys().next().value);
      return rows;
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
    OBS: '実績値',
    FCST: '予報値',
    ANALYSIS: '解析・再解析値',
    CALC: '推算値',
    DERIVED: '派生計算値',
    OBS_DERIVED: '実績由来の計算値',
    ANALYSIS_DERIVED: '再解析由来の計算値',
    ESTIMATE: '速報推定値',
    STAT: '公表統計値',
    UNKNOWN: '種別未確認',
  };
  function metricDataKind(row) {
    const source = row.source_id || '';
    const id = row.metric_id;
    if (row.data_type === 'FCST') return 'FCST';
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
  function attachMetricKinds(card, id, rows) {
    const title = card.querySelector('.world524-card-title');
    const heading = title?.firstElementChild;
    if (!heading) return;
    const kinds = metricKinds(rows);
    const suffix = el('small', '', 'world-metric-kind');
    suffix.style.cssText = 'font-size:.72em;font-weight:400;opacity:.8;white-space:normal';
    const label = (kind) => metricKindLabels[kind];
    const available = kinds.length ? kinds.map(label).join('・') : '保存値なし';
    suffix.textContent = '（' + available + '）';
    heading.append(suffix);
    if (kinds.length < 2) return;
    const select = el('select');
    select.setAttribute('aria-label', id + ' データ種別');
    select.style.cssText = 'max-width:100%;font-size:.8em;margin-block:4px';
    select.append(new Option('全種別', 'ALL'), ...kinds.map((k) => new Option(label(k), k)));
    title.append(select);
    const original = [...card.children].filter((node) => node !== title.parentElement);
    const displays = original.map((node) => node.style.display);
    const filtered = el('div');
    card.append(filtered);
    select.onchange = () => {
      const kind = select.value;
      const all = kind === 'ALL';
      original.forEach((node, index) => {
        node.style.display = all ? displays[index] : 'none';
      });
      filtered.replaceChildren();
      suffix.textContent = '（' + (all ? available : label(kind)) + '）';
      if (all) return;
      for (const row of latestSeries(rows.filter((r) => metricDataKind(r) === kind))) {
        const line = el('div', '', 'world503-line');
        line.append(
          ...observationValueHeading(row),
          el(
            'small',
            row.local_date +
              ' ｜ ' +
              (row.metric_id.startsWith('AST.') && row.metric_id !== 'AST.30'
                ? '地点別系列'
                : row.payload.location?.name || row.location_id),
          ),
          el('small', label(kind) + ' ｜ ' + (sources[row.source_id]?.[0] || row.source_id)),
          compareStrip(row),
          encButton(id, row),
          rowDetail(row),
        );
        filtered.append(line);
      }
    };
  }
  function iconHeader524(id, ...children) {
    let head = el('div', '', 'world524-card-head'),
      left = el('div', '', 'world524-card-title'),
      slot = el('div', '', 'world524-icon-slot');
    left.append(...children);
    slot.dataset.iconMetric = id;
    slot.title = id + '.png';
    head.append(left, slot);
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
      };
      slot.append(img);
      img.src = url;
    }
    return head;
  }
  function encIcon(button) {
    return iconURL524(button.dataset.encyclopedia);
  }
  function installIconStyle524() {
    let style = el('style');
    style.textContent = `.world524-card-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(40px,38%);gap:6px;align-items:center;min-width:0}.world524-card-title{min-width:0;overflow-wrap:anywhere}.world524-card-title h3{margin-top:0}.world524-card-title>button[data-encyclopedia]{margin-inline-start:8px;margin-block:3px;vertical-align:middle;max-width:calc(100% - 8px)}.world524-icon-slot{width:100%;max-width:80px;aspect-ratio:1;justify-self:end;box-sizing:border-box;border:1px dashed var(--line,#8884);border-radius:10px;overflow:hidden;display:grid;place-items:center;pointer-events:none}.world524-icon-slot img{width:100%;height:100%;object-fit:contain;opacity:0}.world524-icon-ready{border-color:transparent}.world524-icon-ready img{opacity:1}`;
    document.head.append(style);
  }
  function encButton(id, r = null) {
    let b = el(
      'button',
      id ? (r ? 'この系列の解説' : '観測解説') : '百科事典・整備率',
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
        if (id) api.open(encBridge, id, day, r, icon, b);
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
  function marineSamplingPanel(card, rows, reference) {
    const ordered = [...rows].sort((a, b) => a.location_id.localeCompare(b.location_id));
    const first = ordered.find((r) => r.location_id === 'osaka-pref-sea:A-2:surface') || ordered[0];
    if (!first) return;
    card.append(
      el('strong', displayValue(first)),
      el('small', (first.payload.location?.name || first.location_id) + ' ｜ 実測採水値'),
      el('small', '採水日 ' + first.local_date + (reference ? '（選択日とは別）' : '')),
      el('small', fmt(first.payload.fetched_at) + ' 取得'),
    );
    const details = el('details');
    details.append(el('summary', '観測地点・層別の値（' + ordered.length + '件）'));
    for (const r of ordered) {
      const line = el('div', '', 'world503-line');
      line.append(
        el('strong', displayValue(r)),
        el('small', r.payload.location?.name || r.location_id),
        el('small', r.local_date + ' ｜ ' + sources[r.source_id][0]),
        rowDetail(r),
      );
      details.append(line);
    }
    card.append(details);
  }
  function missingStatus(m) {
    if (!lastFresh || fromCache) return '選択日保存値なし・オンライン未確認';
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
    const window = '30日';
    if (marineFutureReference.some((r) => r.metric_id === m.id))
      return '選択日なし・翌日以降の予報保存あり';
    if (recentReference.some((r) => r.metric_id === m.id))
      return '選択日なし・過去' + window + '保存値あり';
    if (/probeのみ|保存.*停止/.test(m.blocker || '')) return '保存制限あり';
    return recentChecked.has(m.id)
      ? '選択日・過去' + window + 'に有効保存値なし（未公表/欠測/未実行等）'
      : '選択日なし・過去' + window + '未確認';
  }
  function referencePanel(root, grouped) {
    const allReferences = [...recentReference, ...marineSamplingReference, ...upperGapReference];
    let missing = [...new Set(allReferences.map((r) => r.metric_id))].filter(
      (id) => !grouped.has(id) && metricMap.get(id)?.category !== 'SEA',
    );
    if (!missing.length) return;
    let section = el('details', '', 'world503-group');
    section.open = true;
    section.append(el('summary', '過去の最新保存値（選択日とは別）'));
    section.append(
      el(
        'p',
        '選択日より前の30日間の最新保存値と、直近の長周期地震動・津波情報を表示します。海洋は項目点検一覧に統合。当日集計・日記JSON・CSVには含めません。',
        'muted',
      ),
    );
    if (referenceStatus) section.append(el('p', referenceStatus, 'muted'));
    let grid = el('div', '', 'world503-grid');
    for (let id of missing) {
      let m = metricMap.get(id),
        card = el('article', '', 'world503-card'),
        rs = allReferences.filter((r) => r.metric_id === id),
        day = rs.reduce((v, r) => (r.local_date > v ? r.local_date : v), '');
      card.append(
        iconHeader524(
          id,
          el('h3', m.name),
          encButton(id),
          el('small', id + ' ｜ 選択日の保存値なし'),
        ),
      );
      if (Object.hasOwn(upperGapSources, id)) {
        rs = upperGapReference.filter((r) => r.metric_id === id);
        day = rs[0]?.local_date || '';
      }
      if (day && marineSamplingIds.has(id)) {
        marineSamplingPanel(card, latestSeries(rs.filter((r) => r.local_date === day)), true);
      } else if (day) {
        for (let r of latestSeries(rs.filter((r) => r.local_date === day))) {
          let line = el('div', '', 'world503-line');
          line.append(
            el('strong', displayValue(r)),
            el('small', '対象日 ' + r.local_date + ' ｜ 選択日とは別の参考値'),
            el('small', fmt(r.payload.fetched_at) + ' 取得'),
            el('small', sources[r.source_id][0] + ' ｜ ' + types[r.data_type]),
            rowDetail(r),
          );
          card.append(line);
        }
      } else card.append(el('small', '参考値なし・未公表/取得状況は未確定'));
      attachMetricKinds(
        card,
        id,
        rs.filter((r) => r.local_date === day),
      );
      grid.append(card);
    }
    section.append(grid);
    root.append(section);
  }
  function periodicPanel(root) {
    let section = el('details', '', 'world503-group');
    section.open = true;
    section.append(
      el(
        'summary',
        '月次・年次統計 ' +
          new Set(periodReference.map((r) => r.metric_id)).size +
          ' / ' +
          periodicIds.size +
          '（最新の保存済み対象期間・当日値ではない）',
      ),
    );
    section.append(
      el(
        'p',
        '選択日までに終了した期間の保存済み最新値を表示します。現在の改訂値であり、当時の公表値を再現するものではありません。日次件数・日記JSON・CSVには含めません。',
        'muted',
      ),
    );
    if (periodStatus) section.append(el('small', periodStatus));
    for (let [code, name] of Object.entries(WORLD500_GROUPS)) {
      if (code === 'SEA') continue;
      let ids = [...periodicIds].filter((id) => metricMap.get(id).category === code);
      if (!ids.length) continue;
      let group = el('details', '', 'world503-group');
      group.open = true;
      group.append(
        el(
          'summary',
          name +
            ' ｜ ' +
            ids.filter((id) => periodReference.some((r) => r.metric_id === id)).length +
            ' / ' +
            ids.length +
            '期間項目',
        ),
      );
      let grid = el('div', '', 'world503-grid');
      for (let id of ids) {
        let m = metricMap.get(id),
          card = el('article', '', 'world503-card'),
          rs = periodReference.filter((r) => r.metric_id === id),
          day = rs.reduce((v, r) => (r.local_date > v ? r.local_date : v), '');
        card.append(
          iconHeader524(
            id,
            el('h3', m.name),
            encButton(id),
            el('small', id + ' ｜ ' + (m.period_type === 'month' ? '月次' : '年次')),
          ),
        );
        if (day) {
          for (let r of latestSeries(rs.filter((r) => r.local_date === day))) {
            let line = el('div', '', 'world503-line');
            line.append(
              el('strong', displayValue(r)),
              el('small', '対象期間 ' + r.payload.extra.period_label + ' ｜ 参考値'),
              el('small', sources[r.source_id][0]),
              compareStrip(r),
              rowDetail(r),
            );
            card.append(line);
          }
        } else card.append(el('small', '保存済み期間なし・未公表/欠測/利用条件等はログ参照'));
        attachMetricKinds(
          card,
          id,
          rs.filter((r) => r.local_date === day),
        );
        grid.append(card);
      }
      group.append(grid);
      section.append(group);
    }
    root.append(section);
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
    const obs = rs
      .filter(
        (r) =>
          r.data_type === 'OBS' &&
          r.source_id === 'osaka_so2_obs' &&
          r.location_id === 'osaka-air:252',
      )
      .sort((a, b) => String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)))[0];
    const forecastRows = rs
      .filter((r) => r.data_type === 'FCST' && r.source_id === 'om_air')
      .sort((a, b) => String(b.payload.fetched_at).localeCompare(String(a.payload.fetched_at)));
    const forecasts = forecastRows.filter(
      (r) => comparisonKey(r) === comparisonKey(forecastRows[0]),
    );
    const good = (v) => typeof v === 'number' && Number.isFinite(v),
      format = (v) => (good(v) ? Number(v.toFixed(3)).toLocaleString('ja-JP') : '—');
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
    const validObs = (r) =>
      r?.data_type === 'OBS' &&
      r.source_id === 'osaka_so2_obs' &&
      r.location_id === 'osaka-air:252' &&
      r.payload.canonical_unit === 'μg/m³' &&
      r.payload.extra?.hourly_time_convention === 'interval_end_1_to_24_JST' &&
      r.payload.extra?.hourly_start_jst === r.local_date + 'T00:00' &&
      Array.isArray(r.payload.extra.hourly_values) &&
      r.payload.extra.hourly_values.length === 24;
    const validVal = (v) => good(v) && v >= 0;
    const mean = (vs) => vs.reduce((a, b) => a + b, 0) / vs.length;
    const vals = validObs(obs) ? oe.hourly_values : [];
    const ix = vals.map((v, i) => (validVal(v) ? i : -1)).filter((i) => i >= 0);
    const last = ix.at(-1),
      meanNow = ix.length ? mean(ix.map((i) => vals[i])) : null;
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
          b = baseFor(obs, d);
        cell.append(el('small', label + ' ' + d));
        if (
          !ix.length ||
          !validObs(b) ||
          b.payload.extra.conversion_factor !== oe.conversion_factor ||
          !ix.every((i) => validVal(b.payload.extra.hourly_values[i]))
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
          let base = mean(ix.map((i) => b.payload.extra.hourly_values[i])),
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
    displayObs.append(el('small', '実測速報（主表示）｜出来島小学校・自排局'));
    if (ix.length) {
      const raw = oe.hourly_raw_ppb?.[last];
      displayObs.append(
        el('strong', format(vals[last]) + ' μg/m³'),
        el(
          'small',
          '最新1時間値（参考換算）' + (validVal(raw) ? '｜原値 ' + format(raw) + ' ppb' : ''),
        ),
        el('small', '測定終了 ' + jst(day, last + 1)),
        el('strong', (ix.length === 24 ? '日平均 ' : '途中平均 ') + format(meanNow) + ' μg/m³'),
        el(
          'small',
          ix.length + '/24時間の有効実測値' + (ix.length === 24 ? '（速報）' : '（日平均未確定）'),
        ),
      );
    } else displayObs.append(el('strong', '— 実測未取得・時別値なし'));
    displayObs.append(obsStrip);
    panel.append(displayObs);
    let fbox = el('div', '', 'world503-line'),
      fval = el('strong'),
      fdesc = el('small'),
      fchanges = el('div');
    fbox.append(el('small', '予報（別系列）｜Open-Meteo / CAMS'), fval, fdesc, fchanges);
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
        let pairs = [];
        if (
          oe.hourly_time_convention === 'interval_end_1_to_24_JST' &&
          e.hourly_start_jst === day + 'T00:00' &&
          op.canonical_unit === 'μg/m³' &&
          p.canonical_unit === 'μg/m³' &&
          Array.isArray(oe.hourly_values) &&
          Array.isArray(e.hourly_values)
        )
          for (let i = 0; i < 23; i++) {
            let o = oe.hourly_values[i],
              a = e.hourly_values[i],
              b = e.hourly_values[i + 1];
            if (
              !good(o) ||
              !good(a) ||
              !good(b) ||
              !(Date.parse(p.fetched_at) <= Date.parse(hour(day, i)))
            )
              continue;
            let pred = (a + b) / 2;
            pairs.push([i, o, pred, pred - o]);
          }
        add(body, '取得スナップショット', fmt(p.fetched_at) + ' JST');
        add(body, '比較条件', '予報取得が観測区間開始以前、両端予報値・実測値あり、単位一致');
        add(body, '対応時間数', pairs.length + ' / 23（24時は翌日境界のため除外）');
        if (!pairs.length) {
          body.append(
            el('p', '比較可能な時間なし。過去の予報を選ぶか、次回の実測到着を待ってください。'),
          );
          return;
        }
        let mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
        add(body, '平均Bias（予報−実測）', format(mean(pairs.map((x) => x[3]))) + ' μg/m³');
        add(body, 'MAE', format(mean(pairs.map((x) => Math.abs(x[3])))) + ' μg/m³');
        add(body, 'RMSE', format(Math.sqrt(mean(pairs.map((x) => x[3] ** 2)))) + ' μg/m³');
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
    ['tsukamoto-astro:34.7100,135.4700', '大阪・塚本'],
    ['naoj-astro:osaka', '大阪府・大阪'],
    ['naoj-astro:kyoto', '京都府・京都'],
    ['naoj-astro:hyogo', '兵庫県・神戸'],
    ['naoj-astro:nara', '奈良県・奈良'],
    ['naoj-astro:shiga', '滋賀県・大津'],
    ['naoj-astro:wakayama', '和歌山県・和歌山'],
    ['tsukamoto-model-grid', '塚本周辺（モデル格子）'],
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

  function astronomyRows(id, rows, selection) {
    if (!id.startsWith('AST.') || id === 'AST.30') return rows;
    return rows.filter((r) => {
      const gridSource = r.source_id === 'om_forecast';
      const legacyGrid = gridSource && r.location_id.startsWith('tsukamoto-grid:');
      const point = legacyGrid ? 'tsukamoto-model-grid' : r.location_id;
      if (!selection.includes(point)) return false;
      if (r.data_type === 'CALC') return true;
      return id === 'AST.29' && r.data_type === 'FCST' && r.source_id === 'om_forecast';
    });
  }

  function astronomyLocationName(row) {
    const name = row.payload.location?.name || row.location_id;
    return name.replace(/（標高\s*0\s*m）/g, '');
  }

  function observationValueHeading(row) {
    if (!row.metric_id.startsWith('AST.') || row.metric_id === 'AST.30') {
      return [el('strong', displayValue(row))];
    }
    const heading = el('strong', astronomyLocationName(row), 'world-astro-location-name');
    heading.style.cssText = 'display:block;color:var(--text);font-size:1em;line-height:1.45';
    const value = el('strong', displayValue(row).replace(/\s+JST$/, ''), 'world-astro-value');
    value.style.display = 'block';
    return [heading, value];
  }

  function updateAstronomySelection(next, control, key) {
    astronomySelection = normalizeAstronomySelection(next);
    try {
      localStorage.setItem(astronomyStorageKey, JSON.stringify(astronomySelection));
    } catch {
      // Storage may be disabled; the current session selection still works.
    }
    if (control === 'audit') {
      auditOpen = true;
      auditGroups.add('AST');
    }
    render();
    const panel = document.querySelector('[data-astro-control="' + control + '"]');
    const buttons = [...(panel?.querySelectorAll('[data-astro-key]') || [])];
    const target = buttons.find((node) => node.dataset.astroKey === key);
    target?.focus({ preventScroll: true });
  }

  function astronomyRegionControl(grouped, control) {
    const panel = el('div', '', 'world503-line world-astro-regions');
    panel.dataset.astroControl = control;
    const choices = el('div', '', 'world517-controls');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', '天文・暦の表示地点（複数選択）');
    for (const [id, name] of astronomyLocations) {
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
      label.append(check, el('span', name));
      choices.append(label);
    }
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
    const metrics = WORLD500_CATALOG.filter((m) => m.category === 'AST' && m.id !== 'AST.30');
    const count = metrics.filter((m) => {
      return astronomyRows(m.id, grouped.get(m.id) || [], astronomySelection).length;
    }).length;
    const status = astronomySelection.length + '地点選択 ｜ 地点別保存値 ' + count + ' / ';
    panel.append(
      el('strong', '表示地点（複数選択）'),
      choices,
      el('small', status + metrics.length),
      el('small', '時刻は日本標準時。選択は端末に保存。流星群活動暦は地点共通です。'),
    );
    return panel;
  }

  function marineAuditLink(query = '') {
    const button = el('button', '海洋56項目の観測一覧を開く');
    button.type = 'button';
    button.dataset.marineAuditLink = 'true';
    button.onclick = () => {
      auditOpen = true;
      auditGroups.add('SEA');
      auditQuery = query;
      auditFilter = 'all';
      render();
      const group = $('world500Metrics').querySelector('details[data-audit-group="SEA"]');
      group?.scrollIntoView({ block: 'start' });
    };
    return button;
  }
  function dashboard(root, grouped) {
    let closed = new Set(
      [...root.querySelectorAll('details[data-dashboard-group]:not([open])')].map(
        (d) => d.dataset.dashboardGroup,
      ),
    );
    root.replaceChildren();
    root.classList.add('world503-dashboard');
    let head = el('div', '', 'world503-overview');
    head.append(
      el(
        'strong',
        grouped.size +
          ' / ' +
          (WORLD500_CATALOG.length - periodicIds.size) +
          ' 日次対象項目に保存値',
      ),
      el(
        'small',
        current.length +
          ' 表示用レコード ｜ 大阪府は代表局のみ。全局は観測解説で取得。予報・解析・観測を区別。',
      ),
    );
    root.append(head, marineAuditLink());
    if (!grouped.size) {
      root.append(
        el('p', '選択日の保存値はまだ表示できません。読み込み状況を確認してください。', 'muted'),
      );
      referencePanel(root, grouped);
      periodicPanel(root);
      return;
    }
    for (let [code, name] of Object.entries(WORLD500_GROUPS)) {
      if (code === 'SEA') continue;
      let ms = WORLD500_CATALOG.filter(
        (m) => m.category === code && (code === 'AST' || grouped.has(m.id)),
      );
      if (!ms.length) continue;
      let d = el('details', '', 'world503-group');
      d.dataset.dashboardGroup = code;
      d.open = !closed.has(code);
      const available = ms.filter((m) => {
        return astronomyRows(m.id, grouped.get(m.id) || [], astronomySelection).length;
      }).length;
      const prefix = code === 'AST' ? available + ' / ' : '';
      d.append(el('summary', name + ' ｜ ' + prefix + ms.length + '項目'));
      if (code === 'AST') d.append(astronomyRegionControl(grouped, 'dashboard'));
      let grid = el('div', '', 'world503-grid');
      for (let m of ms) {
        const selectedRows = astronomyRows(m.id, grouped.get(m.id) || [], astronomySelection);
        const list = latestSeries(selectedRows);
        const card = el('article', '', 'world503-card');
        card.append(
          iconHeader524(
            m.id,
            el('h3', m.name),
            encButton(m.id),
            el('small', m.id + ' ｜ ' + list.length + '系列'),
          ),
        );
        if (m.id === 'AIR.07') {
          card.append(air07Panel(grouped.get(m.id)));
          attachMetricKinds(card, m.id, list);
          grid.append(card);
          continue;
        }
        if (osakaAirSupports(m.id)) {
          card.append(osakaAirPanel(m.id, grouped.get(m.id)));
          attachMetricKinds(card, m.id, list);
          grid.append(card);
          continue;
        }
        if (m.category === 'AST' && !list.length) {
          card.append(el('small', '選択日の対象地点に保存値なし（未収集・該当なし等）'));
        }
        for (let r of list) {
          let line = el('div', '', 'world503-line');
          line.append(
            ...observationValueHeading(r),
            el(
              'small',
              (m.category === 'AST' && m.id !== 'AST.30'
                ? r.local_date
                : r.payload.location?.name || r.location_id) +
                ' ｜ ' +
                types[r.data_type],
            ),
            el('small', sources[r.source_id][0] + ' ｜ ' + fmt(r.payload.fetched_at)),
          );
          if (partialRecord(r))
            line.append(el('small', '暫定・資料不足・品質未確認の参考値（比較対象外）'));
          line.append(compareStrip(r), encButton(r.metric_id, r));
          let detail = el('details', '', 'world503-detail');
          detail.append(el('summary', '原典・詳細'), rowDetail(r));
          line.append(detail);
          card.append(line);
        }
        attachMetricKinds(card, m.id, list);
        grid.append(card);
      }
      d.append(grid);
      root.append(d);
    }
    const missingCount = WORLD500_CATALOG.filter(
      (m) => m.category !== 'SEA' && !periodicIds.has(m.id) && !grouped.has(m.id),
    ).length;
    let missing = el('details', '', 'world503-group');
    missing.append(
      el('summary', '選択日の保存値なし ' + missingCount + '日次対象項目（海洋は統合一覧）'),
    );
    for (let [code, name] of Object.entries(WORLD500_GROUPS)) {
      let ms = WORLD500_CATALOG.filter(
        (m) =>
          m.category === code && code !== 'SEA' && !periodicIds.has(m.id) && !grouped.has(m.id),
      );
      if (ms.length) {
        let d = el('details');
        d.append(el('summary', name + ' ' + ms.length + '項目'));
        for (let m of ms) {
          const status = m.supported ? missingStatus(m) : '未実装';
          let p = el('p', m.id + ' ' + m.name);
          const day = currentDate || $('world500Date').value;
          let historical = [];
          if (sparseEqIds.has(m.id)) historical = sparseEqReference(m.id, recentReference, day);
          let savedLabel = '（選択日保存値なし）';
          if (historical.length) savedLabel = '（過去公表値あり）';
          p.append(el('small', savedLabel));
          p.append(el('span', '：' + status));
          for (const r of historical) {
            const acquired = fmt(r.payload.fetched_at) + ' 取得';
            const detail = ' ｜ 対象日 ' + r.local_date + ' ｜ ' + acquired;
            p.append(el('strong', ' ｜ ' + displayValue(r)), el('small', detail));
          }
          p.append(encButton(m.id), el('small', ' ｜ ' + (m.blocker || '')));
          if (m.candidate_url) p.append(dataLink(m.candidate_url, ' 提供元候補 ↗'));
          d.append(p);
        }
        missing.append(d);
      }
    }
    root.append(missing);
    referencePanel(root, grouped);
    periodicPanel(root);
  }
  function rowDetail(r) {
    let p = r.payload,
      d = el('details');
    const rawName = p.location?.name || r.location_id;
    const locationName = r.metric_id.startsWith('AST.') ? astronomyLocationName(r) : rawName;
    d.append(
      el('summary', `${types[r.data_type]}：${displayValue(r)} ｜ ${sources[r.source_id][0]}`),
    );
    d.append(
      encButton(r.metric_id, r),
      el('p', locationName + ' ｜ ' + (p.quality_flag || '品質不明')),
      el('small', `対象区間：${fmt(p.valid_from)} ～ ${fmt(p.valid_to)}（終端を含まない）`),
      el(
        'small',
        `取得：${fmt(p.fetched_at)} ｜ 発表：${fmt(p.issued_at)} ｜ モデル初期：${fmt(p.model_run_at)} ｜ 版 ${r.revision || 1}`,
      ),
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
    if (p.coverage) d.append(el('small', 'カバレッジ：' + JSON.stringify(p.coverage)));
    if (Array.isArray(p.extra?.hourly_values)) {
      let h = el('details');
      h.append(el('summary', '時別サンプル（JST、欠測は空欄）'));
      for (let [i, v] of p.extra.hourly_values.entries())
        h.append(
          el(
            'small',
            String(i).padStart(2, '0') + ':00　' + (v == null ? '—' : v + ' ' + p.canonical_unit),
          ),
        );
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
    if (p.extra?.date_basis) d.append(el('small', '提供元暦日：' + p.extra.date_basis));
    if (p.extra?.samples) {
      let q = el('details');
      q.append(el('summary', '時系列サンプル'));
      for (let [k, v] of Object.entries(p.extra.samples))
        q.append(el('small', fmt(k) + '：' + v + ' Kp'));
      d.append(q);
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
  function render() {
    let filter = $('world500Filter').value,
      q = $('world500Search').value.trim().toLowerCase();
    let grouped = new Map();
    for (let r of current) {
      if (!grouped.has(r.metric_id)) grouped.set(r.metric_id, []);
      grouped.get(r.metric_id).push(r);
    }
    dashboard($('world500Metrics'), grouped);
    auditPanel($('world500Metrics'), grouped);
    let cat = $('world500Catalog');
    let opens = new Set(
      [...cat.querySelectorAll('details[data-category][open]')].map((x) => x.dataset.category),
    );
    cat.replaceChildren();
    for (let [code, name] of Object.entries(WORLD500_GROUPS)) {
      let ms = WORLD500_CATALOG.filter(
        (m) =>
          m.category === code &&
          (!q || (m.id + ' ' + m.name + ' ' + name).toLowerCase().includes(q)) &&
          (filter === 'all' ||
            (filter === 'available' &&
              (grouped.has(m.id) ||
                periodReference.some((r) => r.metric_id === m.id) ||
                (code === 'SEA' && marineReferenceRows(m.id).length))) ||
            (filter === 'supported' && m.supported)),
      );
      if (!ms.length) continue;
      let d = el('details', '', 'world500-cat');
      d.dataset.category = code;
      d.open = opens.has(code) || !!q || filter === 'available';
      d.append(
        el(
          'summary',
          `${name}（${ms.length}項目、保存あり（日次/期間） ${ms.filter((m) => grouped.has(m.id) || periodReference.some((r) => r.metric_id === m.id)).length}）`,
        ),
      );
      if (code === 'AST') d.append(astronomyRegionControl(grouped, 'catalog'));
      if (code === 'SEA') {
        d.append(el('small', '海洋の値・取得日・欠測状態は観測一覧に統合しました。'));
        d.append(marineAuditLink(q));
        cat.append(d);
        continue;
      }
      for (let m of ms) {
        let x = el('div', '', 'world500-item');
        x.append(
          iconHeader524(m.id, el('strong', m.id + '　' + m.name), encButton(m.id)),
          el('small', m.stage === 'adapter_unverified' ? '取得コードあり・運用未検証' : '未実装'),
          el('small', m.blocker || ''),
        );
        if (periodicIds.has(m.id)) {
          let n = periodReference.filter((r) => r.metric_id === m.id);
          x.append(
            el(
              'small',
              n.length
                ? '期間統計の保存値あり（専用欄参照）'
                : '期間統計の保存値なし（専用欄・取得ログ参照）',
            ),
          );
          const latestDay = n.reduce((day, r) => (r.local_date > day ? r.local_date : day), '');
          attachMetricKinds(
            x,
            m.id,
            n.filter((r) => r.local_date === latestDay),
          );
          d.append(x);
          continue;
        }
        let rs = [...astronomyRows(m.id, grouped.get(m.id) || [], astronomySelection)].sort(
          (a, b) => b.payload.fetched_at.localeCompare(a.payload.fetched_at),
        );
        if (code === 'WX') rs = observationFirst(rs);
        if (m.id === 'AIR.07') {
          x.append(air07Panel(rs));
          attachMetricKinds(x, m.id, rs);
          d.append(x);
          continue;
        }
        if (osakaAirSupports(m.id)) {
          x.append(osakaAirPanel(m.id, rs));
          attachMetricKinds(x, m.id, rs);
          d.append(x);
          continue;
        }
        if (!rs.length) {
          x.append(
            el(
              'p',
              m.supported
                ? currentDate > today()
                  ? '— 未来の観測は対象時刻前・予報等は未取得'
                  : '— 保存データなし（未取得・未公表・欠測等は取得ログ参照）'
                : '— 未対応・無効',
              'muted',
            ),
          );
        } else {
          let groups = new Map();
          for (let r of rs) {
            let k = r.data_type + '|' + r.source_id + '|' + r.location_id;
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
          }
          for (let list of groups.values()) {
            x.append(rowDetail(list[0]));
            if (list.length > 1) {
              let h = el('details');
              h.append(el('summary', '過去の取得スナップショット ' + (list.length - 1) + '件'));
              for (let r of list.slice(1)) h.append(rowDetail(r));
              x.append(h);
            }
          }
        }
        attachMetricKinds(x, m.id, rs);
        d.append(x);
      }
      cat.append(d);
    }
    let sr = $('world500Sources');
    sr.replaceChildren();
    for (let [id, [name, url]] of Object.entries(sources)) {
      let latest = runs.find((r) => r.source_id === id),
        x = el('div', '', 'world500-item');
      x.append(
        el('strong', name),
        el(
          'p',
          latest
            ? `${latest.status === 'success' ? '取得処理成功' : latest.status === 'partial' ? '部分成功・警告あり' : '取得失敗'} ｜ ${fmt(latest.end_at)} ｜ 受理 ${latest.accepted}件`
            : '実取得記録なし・未有効化または未接続',
        ),
        dataLink(url, '提供元仕様 ↗'),
      );
      if (latest?.error) x.append(el('small', latest.error));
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
    $('world500Export').disabled = !current.length;
    renderDiaryWorld(grouped);
  }
  async function load() {
    let date = $('world500Date').value;
    if (!validDate(date)) return;
    let serial = ++token,
      c = cfg(),
      key = (c?.root || 'unconfigured') + '|overview-v1|' + date,
      t0 = performance.now();
    current = [];
    runs = [];
    jobs = [];
    osakaDailyCounts = new Map();
    osakaDetailCache.clear();
    comparisonRows = [];
    comparisonState = new Map();
    comparisonIndex = new Map();
    historyAudit = null;
    historyAuditStatus = '';
    historyAuditBusy = false;
    periodReference = [];
    periodStatus = '期間統計：未読込';
    recentReference = [];
    marineSamplingReference = [];
    marineSamplingChecked = new Set();
    marineSamplingFailed = new Set();
    marineFutureReference = [];
    marineFutureChecked = new Set();
    upperGapReference = [];
    upperGapChecked = new Set();
    upperGapFailed = new Set();
    recentChecked = new Set();
    referenceStatus = '過去の参考値：未読込';
    currentDate = date;
    lastFresh = null;
    fromCache = false;
    $('world500Status').textContent = '代表局・選択日を読み込み中…';
    render();
    const cached = await cacheGet(key);
    if (serial !== token) return;
    if (cached) {
      current = validate(cached.records, date).filter((r) => !periodicIds.has(r.metric_id));
      osakaDailyCounts = new Map(cached.osakaCounts || []);
      runs = cached.runs || [];
      lastFresh = cached.cachedAt;
      fromCache = true;
      $('world500Status').textContent =
        '端末キャッシュ（代表局・古い可能性） ' + fmt(lastFresh) + ' ｜ 最新値を確認中…';
      render();
    }
    let overview, rr;
    try {
      overview = await loadDayOverview(date, c);
      if (serial !== token) return;
      rr = validate(overview.rows, date).filter((r) => !periodicIds.has(r.metric_id));
      current = rr;
      osakaDailyCounts = overview.counts;
      lastFresh = new Date().toISOString();
      fromCache = false;
      $('world500Status').textContent =
        date +
        ' JST ｜ 表示用 ' +
        rr.length +
        '行・大阪府索引 ' +
        overview.metadataRows +
        '行（全局詳細は選択時） ｜ 初期取得 ' +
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
            if (serial === token) render();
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
            if (serial === token) render();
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
        render();
      })();
      const logsTask = (async () => {
        const [logs, jobRows] = await Promise.all([
          req(
            'world500_runs',
            { select: 'source_id,end_at,status,accepted,error', order: 'end_at.desc', limit: 100 },
            c,
          ).catch(() => []),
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
        runs = logs;
        jobs = jobRows || [];
        void cachePut({
          key,
          records: rr,
          runs: logs,
          cachedAt: lastFresh,
          osakaCounts: [...osakaDailyCounts],
        });
        render();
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
        const dailyIds = missingIds
          .filter((id) => !marineSamplingIds.has(id))
          .filter((id) => !Object.hasOwn(upperGapSources, id))
          .filter((id) => !sparseEqIds.has(id));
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
        let periodRows = [],
          periodError = '';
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
          periodRows = rawPeriods.filter(
            (r) =>
              periodicIds.has(r.metric_id) &&
              periodicSources.has(r.source_id) &&
              r.local_date >= start &&
              r.local_date <= date &&
              r.payload?.extra?.reference_only === true &&
              ['month', 'year'].includes(r.payload.extra.period_type) &&
              validate([r], r.local_date).length,
          );
        } catch (e) {
          periodError = '期間統計の読み込み失敗：' + e.message;
        }
        if (serial !== token) return;
        periodReference = periodRows;
        periodStatus = periodError;
        recentReference = refRows;
        marineFutureReference = futureRows;
        marineFutureChecked = futureChecked;
        recentChecked = checked;
        referenceStatus = refState;
        indexComparisons();
        render();
      })();
      await Promise.allSettled([samplingTask, upperGapTask, comparisonTask, logsTask, refsTask]);
    } catch (err) {
      if (serial !== token) return;
      referenceStatus = '過去日の参考値はオンラインで再読み込みしてください。';
      periodStatus = '期間統計はオンラインで再読み込みしてください。';
      $('world500Status').textContent =
        err.message +
        (fromCache
          ? ' ｜ 端末キャッシュ（代表局・古い可能性）：' + fmt(lastFresh)
          : ' ｜ 未取得値は表示しません。');
      indexComparisons();
      render();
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
    partialRecord,
    shift,
    validDate,
    el,
    $,
    sources,
    types,
  });
  function chart() {
    return observationDashboard.render();
  }

  function renderDiaryWorld(_grouped) {
    let root = $('world502DiarySummary');
    if (!root) return;
    let date = $('world500Date').value;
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
    if (tab === 'diary' && !$('diary418Pane').hidden) renderDiaryWorld(new Map());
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
  $('world500Date').value = today();
  $('diary418Date').value = today();
  $('world500Date').onchange = (e) => setDate(e.target.value);
  for (let [id, delta, base] of [
    ['world500Prev', -1, false],
    ['world500Next', 1, false],
    ['world500Yesterday', -1, true],
    ['world500Today', 0, true],
    ['world500Tomorrow', 1, true],
  ])
    $(id).onclick = () => setDate(shift(base ? today() : $('world500Date').value, delta));
  $('world500Refresh').onclick = load;
  $('world500Export').onclick = exportDay;
  $('world500Search').oninput = render;
  $('world500Filter').onchange = render;
  $('world500ChartGo').onclick = () => observationDashboard.refresh();
  render();
  window.world500SetDate = setDate;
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
