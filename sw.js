const CACHE =
  'study-portal-v6.0-shared-ui-final-3-statistics-6-range-integrity-7-regression-8-clock-axis-5-startup-gallery-14-scenes105-observers-home-labo1-watercolor-logo-20261209-discovery-39-eso-gallery-planets-size-lazy-memory1-lazy-world6-axis10-etag1-restore512-backup521-restore521-mobile-layout-discovery40-audit-v91-css-air-intervals-discovery-history-utc-chart-datum-gaps-photos228-card-backup521-review-first95-study-protection-discovery-preservation-audit-collapse-finite-event-ledger-chart-details-attempt-backup-egress485-analytics-layers-observation-cards-backdrop566-observation-quality-intelligence-home-storage-startup-weather1-news-fields-nature517-home-weather-research-legacy-snapshot-origin2-direct511-dialogue545-exp615-discovery-dialogue-panel-discovery-owner-ai-origin3-home-conversation-navigation-scroll-scheduled-digest-observation-list-science-evidence-home-central1-area-all1-previous-edition-home-portraits1-welcome1-home-todo1-news-filters1-news-previews1-knowledge-discovery1-home-redesign1-gallery-focus1-chart-preview1-atlas693-coverage1-forecast-history1-precision529-wx-area1-atlas2-atlas3-atlas4-public-run-errors-exp-news-archive1-photo-filter1-paper-discovery1-paper-keywords1-paper-quality1-final03-cosmos-final04-photos3-media2-obs5-photos9-roadmap1-grove-mvp1-facilities28-journal-grove-world1-explore1-aquatic1-grove-backup859-paper860-grove-sync859-home840-cuisine818-kitchen1-landmarks30-preserve3-painted30-farm-sky-motion-horizon-abyss-backup859-integrity2-hidden-birds2-kitchen-series2-materials196-recipe-art1-depth-pedometer840-phone-today-art-migrate2-grove-review3-home-columns-grove-archive-choice1-fantasy-cuisine1-bird-guide-media1-kitchen-diary2-study-growth1-bird-home1-counter2-bird-medals2-awards1-phone-steps1-phone-delta2-home-counter-nav1-library1-today-annual1-grove-layout967-v1-meadow-painted1';
const ICON_CACHE = 'nexus-world-icons-v1';
const ENTRY = './%E6%8A%80%E8%A1%93%E8%B3%87%E6%A0%BC%20Study%20Portal%20Ver.2.6.html';
const ASSETS = [
  ENTRY,
  './frontend/study/roadmap.css?v=3',
  './frontend/study/roadmap.mjs?v=4',
  './frontend/study/roadmap-core.mjs',
  './frontend/study/grove-catalog.mjs',
  './frontend/study/grove-tree-catalog.mjs',
  './frontend/study/grove-material-icons.mjs',
  './assets/grove/processed-0.svg',
  './assets/grove/processed-1.svg',
  './assets/grove/materials-0.webp',
  './assets/grove/materials-1.webp',
  './assets/grove/materials-2.webp',
  './assets/grove/materials-3.webp',
  './assets/grove/materials-4.webp',
  './assets/grove/materials-5.webp',
  './assets/grove/materials-6.webp',
  './frontend/study/grove-cuisine-catalog.mjs',
  './frontend/study/grove-real-recipes.mjs',
  './frontend/study/grove-kitchen-ui.mjs',
  './frontend/study/grove-kitchen-diary.mjs',
  './frontend/study/grove-kitchen-catalog.mjs',
  './frontend/study/grove-recipe-art.mjs',
  './assets/grove-kitchen/recipe_001.jpg',
  './assets/grove-kitchen/recipe_002.jpg',
  './assets/grove-kitchen/recipe_003.jpg',
  './assets/grove-kitchen/recipe_004.jpg',
  './assets/grove-kitchen/recipe_005.jpg',
  './assets/grove-kitchen/recipe_006.jpg',
  './assets/grove-kitchen/recipe_007.jpg',
  './assets/grove-kitchen/recipe_008.jpg',
  './assets/grove-kitchen/recipe_009.jpg',
  './assets/grove-kitchen/recipe_010.jpg',
  './frontend/study/grove-ecosystem.mjs',
  './frontend/study/grove-mvp.mjs',
  './frontend/study/grove-ui.mjs',
  './frontend/study/grove-scene.mjs',
  './frontend/study/grove-meadow-art.mjs',
  './frontend/study/grove-meadow-art-data.mjs',
  './frontend/study/grove-depth.mjs',
  './frontend/study/grove-landmarks.mjs',
  './frontend/study/grove-explore.mjs',
  './frontend/study/grove-log.mjs',
  './frontend/study/grove-backup.mjs',
  './frontend/study/grove-sync.mjs',
  './frontend/study/grove-planting.mjs',
  './frontend/study/grove-paper-art.mjs',
  './frontend/study/grove-paper-trial.mjs',
  './frontend/home/conversation.css?v=2',
  './frontend/home/pedometer.css?v=1',
  './frontend/home/pedometer.mjs?v=4-phone-delta',
  './frontend/home/today.mjs?v=2',
  './frontend/home/today-events.mjs',
  './assets/home-koyomi/event-atlas-0.webp',
  './assets/home-koyomi/event-atlas-1.webp',
  './frontend/home/counter.mjs?v=2',
  './frontend/home/achievements.mjs',
  './frontend/home/conversation.mjs?v=2',
  './frontend/home/conversations.mjs?v=2',
  './frontend/home/hidden-birds.css?v=7',
  './frontend/home/hidden-birds.mjs?v=9',
  './frontend/home/hidden-bird-art.mjs?v=4',
  './assets/bird-medals/reliefs.webp',
  './assets/bird-medals/ornate.webp',
  './cloud.js?v=6.0-compact-status-discovery-1-restore512-card-backup521-study-protection-attempt-backup-egress485-origin3-dialogue545-owner-release-config1-paper-notes1-birds2-counter1-phone-steps1',
  './storage.js',
  './nexus-startup-art.js?v=16-character-gallery',
  './assets/startup/observers.webp',
  './assets/startup/observatory.webp',
  './assets/paper-discovery-atlas.webp',
  './frontend/home/observatory.css?v=13-home-columns',
  './frontend/home/character-art.js?v=2',
  './frontend/home/observatory.js?v=8',
  './nexus-startup-weather.js?v=2',
  './nexus-dialog-backdrop.js?v=1',
  './nexus-discovery.js?v=56-facilities28',
  './frontend/intelligence/intelligence.js?v=13-paper-quality',
  './frontend/intelligence/sources.json?v=3-paper-quality',
  './frontend/intelligence/keywords.json?v=1',
  './cosmos/index.html',
  './cosmos/atlas.css?v=693',
  './cosmos/atlas.mjs?v=final04-3',
  './cosmos/catalog.mjs?v=final04-3',
  './assets/cosmos/apollo17-blue-marble.webp',
  './assets/cosmos/pia22921.jpg',
  './assets/cosmos/pia23791.jpg',
  './assets/cosmos/pia18182.jpg',
  './assets/cosmos/pia01492.jpg',
  './assets/cosmos/lspm-j0207.jpg',
  './assets/exoplanets/gallery/eso1821a.webp',
  './nexus-discovery-lab.mjs?v=1',
  './nexus-discovery-catalog.json?v=28',
  './paper.js?v=6.0-paper-notes1',
  './research-routes/guided-routes.mjs',
  './frontend/expansion/research/observation-handoff.mjs',
  './portal4.js?v=6.0-shared-ui-intelligence-home-lab-navigation-scroll-science-todo1',
  './text417.js',
  './diary418.js',
  './world-loader.js?v=29-chart-preview-forecast-history1-precision529-wx-area1',
  './world500-catalog.js?v=6.0',
  './world500.js?v=6.0-regression-8-clock-axis-10-mobile-layout-audit-analysis-chart-datum-gaps-audit-collapse-finite-event-ledger-chart-details-egress485-analytics-layers-observation-cards-backdrop566-observation-quality-intelligence-home-legacy-snapshot-observation-list-science-area-all1-chart-preview1-forecast-history1-precision529-wx-area1',
  './world-encyclopedia.js?v=6.0-chart-layers-backdrop566',
  './memory-loader.js?v=1',
  './memory.js?v=6.0-voice11',
  './direct414.js',
  './register414.html',
  './practice-data.js',
  './portal4.css?v=6.0-shared-ui-final-v113-home-lab-ledger1-news-filters1',
  './chart-layers.js?v=3',
  './manifest.webmanifest?v=6.0-watercolor-20261209',
  './icon-192.png?v=20261209-watercolor',
  './icon-512.png?v=20261209-watercolor',
];
const APP_ROOT = new URL(self.registration.scope);
const ENTRY_URL = new URL(ENTRY, APP_ROOT).href;
const LEGACY_ENTRY_PATH = new URL('./index.html', APP_ROOT).pathname;
const ENCYCLOPEDIA_PATH = new URL('./assets/world-encyclopedia/', APP_ROOT).pathname;
const WORLD_ICONS_PATH = new URL('./assets/world-icons/', APP_ROOT).pathname;
// Keep the real install handler within the bounded static health probe, before the growing art digest map.
const APP_ASSETS = new Map(
  ASSETS.map((asset) => {
    const url = new URL(asset, APP_ROOT);
    return [url.pathname, url.href];
  }),
);
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll(
        Array.from(APP_ASSETS.values(), (url) => new Request(url, { cache: 'reload' })),
      );
      await self.skipWaiting();
    })(),
  ),
);
// BEGIN GENERATED GROVE ART SHA256
const GROVE_ART_DIGESTS = {
  'assets/startup/asto.webp': '6127360d429b539b356b2513b1755575631165852b98de0a1c66c0c57c8fa274',
  'assets/startup/asto-concern.webp':
    'eae3609e628def7a3a0260e7c711b19c76772730e677ca20ce9ba56ed28d0404',
  'assets/startup/asto-surprise.webp':
    '3eeebb89e91d17a514fe1c970e27f61cd83d681f1a67da7d0c38efe767f09240',
  'assets/startup/terra.webp': 'dc151952eb24b84656b65a64a07bb3a9652501b9225ab9543d2961e35e9341e8',
  'assets/startup/terra-concern.webp':
    'ad2eb9ee5e8603044e5662fdc1daf07d1847f616609f4237655ef3878e886a58',
  'assets/startup/terra-surprise.webp':
    'd4dd38f7fe707c4ca8a2842e709f0a255d35e184560d94e0fe4897c02fe165ae',
  'assets/startup/meteo.webp': '3f086a39c2ef5a095641cb2ae68a320416d888aeeae3638edb6e808b99a27c47',
  'assets/startup/meteo-concern.webp':
    'a85ef984274b575eb6eaee819c1c778f699212d30cd1805d13298db53d2c9755',
  'assets/startup/meteo-surprise.webp':
    '878cedefa61befbd3ae252519a389749b600daabe965425488e5cebfb0a0950b',
  'assets/startup/labo.webp': '4316b95f17dd4be70e1c92302008c33d1d01d196024613d336651291b29de743',
  'assets/startup/labo-concern.webp':
    '122b4f3d434918bd5b0c92a794ea5f7304e320963495535f68f764d2a81a1406',
  'assets/startup/labo-surprise.webp':
    '4fb4ba593a63bffc6e5d5da30057cf3f553952de143d013f32de1aa3f9b1cba3',
  'assets/startup/rio.webp': 'fb3c8666309e06fd8e8dd914b35613376451164e3654b214ef7b3252cab7c343',
  'assets/startup/rio-concern.webp':
    '5b0b93d8321dbb1f012f3f80e16ffec9eef11239b4ac3a79d2866ec8193efc22',
  'assets/startup/rio-surprise.webp':
    'e84f343a4c3e9741a638d6baba6477f827063928490386f9be07b296b3fce69f',
  'assets/startup/infra.webp': 'eb9445a878c54900fcea6d995596f391424f9a0d6882b576390bcf070106148d',
  'assets/startup/infra-concern.webp':
    '9fcaa5dabf6d1c2189a70f271f1f2884875aa4a7becfe3f600fed3e2521bf5f2',
  'assets/startup/infra-surprise.webp':
    '354c2cd06649c53b1fed9fc7cd04eaf61ed3641f6c3152fda1d3a732a7794e41',
  'assets/grove-worlds/abyss-back.webp':
    'e5aa7a58081a1d46da67468ccedfa69b68ab6254e2e9d52c0248e1a73bf5f178',
  'assets/grove-worlds/abyss-small.webp':
    '043a06ab007b39687ec9102ae0ea2d0608c5f340c51a37f6c034649367dacfff',
  'assets/grove-worlds/abyss.webp':
    '3f7525f6615a4c4c0abd639684299f2de35021831a6b08dff6ef2dff3fbe10a3',
  'assets/grove-worlds/aurora-small.webp':
    '7fcd9b0b8f6bde0f418da84e5f327e2aa47183841852cbbabc0d661ff7a08c1d',
  'assets/grove-worlds/aurora.webp':
    '34a9f6243e14ba7e095af9a213519e1365069a759fe1746debdf344acc862431',
  'assets/grove-worlds/autumn-small.webp':
    '90e9709b97b40543dad653cdb5360df7d98d564ed9fbebbe4453c695c439f03d',
  'assets/grove-worlds/autumn.webp':
    '40ecbf5e0f104c916a9f3953bbb45792227361e9a93218fe172e243baab26827',
  'assets/grove-worlds/bamboo-small.webp':
    'c9cc87e25369ba639ccbbbd6d526b14f445cb9d0f4f01d8c0becf06c6904d109',
  'assets/grove-worlds/bamboo.webp':
    '228f48a6bc98ca8d5826f9d8a71609c30deb52d68586cba34413dbfda6bf87c9',
  'assets/grove-worlds/candy-small.webp':
    'b7813830551bf3f5b66d14e756899bc3771c5ec59bbcefd71af7925618b01c0e',
  'assets/grove-worlds/candy.webp':
    '02bb3695d816601b1cba7d6ca7610dac8cc2deef110e7f7970040dd9d3b00caa',
  'assets/grove-worlds/cherry-small.webp':
    '59afa15a123ace38e57841f06b5cc8d11d4b3cefba8d7826f835a92087f053c5',
  'assets/grove-worlds/cherry.webp':
    '45bab44a9384e1e1277019cebb900cf04c2dc8801674ec6fdd525eeab0a25057',
  'assets/grove-worlds/cloud-back.webp':
    'fa1232b9eb162f67c63909e713911db9c824ef340f15a30fc19159ef5e917485',
  'assets/grove-worlds/cloud-small.webp':
    '8c8d00c61f2ce7397d2f07c99854777b4b4fdbbfca625f68cb02301b4a8f3590',
  'assets/grove-worlds/cloud.webp':
    'a473ff22ff4c51fc822c563501887908523c0a805cb0c8cb33ca0ee03eeaf060',
  'assets/grove-worlds/coral-small.webp':
    'f4166665c8246a5bd35a5ea9ce2b9413e9a8f4c166c5758a3e97668f486db0c8',
  'assets/grove-worlds/coral.webp':
    '7c18dae2f40f2f2cac796b84d48c53ca495fc723ecb9f0a7567688ed5675985c',
  'assets/grove-worlds/crops.webp':
    '6bddeb0660f153f9a706d8b4ca3a25f4dd3ac795f55b21bf12cc8215d0ee51e4',
  'assets/grove-worlds/crystal-small.webp':
    '6e26df73ed7f81e3043fab4f3b8bf7ea93514ea0685f2dd71b2125c8d46c2a1e',
  'assets/grove-worlds/crystal.webp':
    'bf6a85ef445ca28f1ed08f77cc92e0e81fdea3f73b8af8fa0dff9dec93caea3c',
  'assets/grove-worlds/desert-small.webp':
    '66c01053a40e39ec234a376ec3be14df2660c810cce098b65066f3fbe4033eb3',
  'assets/grove-worlds/desert.webp':
    '38790219522dc0234dba817dd4f7046fb4d1968895a14d8fe59b4eb6cf413dc7',
  'assets/grove-worlds/dream-small.webp':
    '36560772fcfd73441c7227317f73fdac0f9967ae0464b3c5ce7e50e6ccfa9c7c',
  'assets/grove-worlds/dream.webp':
    'd6dc4102aefc42f4229d80116e000f31f8b637e8055e7efe6dd7a00c2108c757',
  'assets/grove-worlds/fossil-small.webp':
    '1d40e6c2d6aede982c0dfde75a29fe69922b4e002c76eee8e456a2e05d11daa1',
  'assets/grove-worlds/fossil.webp':
    'c8905efe69d950f38494e95be8138d2ddd96d12492f465ee3049a4289b6d964b',
  'assets/grove-worlds/fungus-small.webp':
    'cb1e365ddf2485732a93cddf3e14419d2b860bdb84c0c6924a282ab8b1c5c6ce',
  'assets/grove-worlds/fungus.webp':
    'f2c332ae444df50e9e81d4709164048cb453fe50efcec108f322bf9c91e45601',
  'assets/grove-worlds/glacier-small.webp':
    '6c47a60108e984287facce9add382be60b7b4a9682e7a698a6e8393355897ec0',
  'assets/grove-worlds/glacier.webp':
    '1df6ccff7f4ed6be53826e24ded92e09146c25d6d63cbc676abb053c5c9524e4',
  'assets/grove-worlds/machine-back.webp':
    'ffeea44010969f8ca8cbb54d105e4b9f2c9ee44f8f49cea09159a4e1394b1948',
  'assets/grove-worlds/machine-small.webp':
    '029a3bbacee60893852ed3c6ca300d29a5ec3df5b5c07249db6276ecf2ea0e1f',
  'assets/grove-worlds/machine.webp':
    '73c598c6492ad042b13db1e036349a131787dac0728d2c4a061bcbff71bca078',
  'assets/grove-worlds/meadow-back.webp':
    'ce7aea547526d73523c353da03ed699b3bb6fe197658f94083f95aa9513c1633',
  'assets/grove-worlds/meadow-small.webp':
    'd58b3079b2437ec3cdf01fcddd6f1193d7b7c0772e57fc8ea45ce6e06bddd6bf',
  'assets/grove-worlds/meadow.webp':
    'e96bb6b9483114ffd2359169948f1f4063afe9b4be60b99162fcbe18dbf11579',
  'assets/grove-worlds/moon-small.webp':
    'f8a322de2f0fcd1dd030334e7fd813ed5f91b418a2f91f87497bcf179f6bd7e2',
  'assets/grove-worlds/moon.webp':
    '546d4da0282157acf449d8ccaadd0c376dc766496625b86acb8dca38345df283',
  'assets/grove-worlds/oasis-small.webp':
    '5c84be296bb84b1345fe263242c6ada1928f401766a11ca9f6d61ea62d8b7ed8',
  'assets/grove-worlds/oasis.webp':
    'c2912cb343f9828bb76282358dc0030ddc53f916ef80df39a159f431e3fdf494',
  'assets/grove-worlds/ocean-back.webp':
    '2ac1cdfa56a20a3048a1f2c8b7a1f5eb2cc14f161b54a416442f6917cd0ab093',
  'assets/grove-worlds/ocean-small.webp':
    '8d130b0ce3274b22d1244365356341a29579a2c54030c01d5fea8843eb8f3f78',
  'assets/grove-worlds/ocean.webp':
    'a0d09a0aff3d5a09f9f9e55ba62b69f53a1171ffef7af59670c56214250ab7d8',
  'assets/grove-worlds/rainbow-small.webp':
    '2d41efb4fe73fb57220d60f4e1a3498d43f96bd249a1a11a93e844a15c1aad86',
  'assets/grove-worlds/rainbow.webp':
    '0a8f6823c9058c94edc749d4e80a3659253a20cc922b05814d94ed0f859bc801',
  'assets/grove-worlds/rainforest-small.webp':
    '43903f27484fc5f018dbd766ec02198938ae52f0e4f5911e09f646d5a562dbe8',
  'assets/grove-worlds/rainforest.webp':
    'b08fa133277c4de7668fec28058b41a6d0f2bca1688c0c7427910e415e0a309b',
  'assets/grove-worlds/salt-small.webp':
    '6239269857bb0a3e8c273fe2ef167a5001350e26b3fe76666b99e1d06aa6d01a',
  'assets/grove-worlds/salt.webp':
    '9ca2cd8713f9f283eb7b2772369ca6553f65a1b55c6eee484c38549a3231ed06',
  'assets/grove-worlds/sky-small.webp':
    'c3cb0c4bff2b2c09eff0e8470912757172fc87b96dfebaccc3338b1e51f949f6',
  'assets/grove-worlds/sky.webp':
    'bf00074d0f3a8ab5954fc8f678e8ef74834066575351a867fb7ed803f0a9bb14',
  'assets/grove-worlds/spring-small.webp':
    'fd60c8ded2a506d2a142bfc3a1c7ffcdd6c440b60738afee96ae149c717964d9',
  'assets/grove-worlds/spring.webp':
    '0e5420f078cb943ac9efd46640743efb96592403098b08f155c8090bb571cc88',
  'assets/grove-worlds/star-small.webp':
    '23677379f56517d949edc63022c844ed6ad7808b482d970e2fe8a22499d2f2ee',
  'assets/grove-worlds/star.webp':
    '0cd8b71f3499d3e4a1f5e87e5d5ee446ef9baa925f9d6354b3ffd268be687352',
  'assets/grove-worlds/sun-small.webp':
    '056054fdcc74f097b2863f931265e64286f292550137a64c4e29f14c47aa21c6',
  'assets/grove-worlds/sun.webp':
    'f543c0db7f87b47a938147fe1255a17fed4968db714a9c1a74662971b28d4b56',
  'assets/grove-worlds/thunder-small.webp':
    '1f96d2be89649bce58c5f3ccd98840b7a101c02603c90823af92ffbea744c551',
  'assets/grove-worlds/thunder.webp':
    '9d8747f8951f6fcc8aa57258415684e1fdbb97a251810f37599a1d53c243c6f3',
  'assets/grove-worlds/vent-small.webp':
    'b657badb14c50dde21fbac13c76727ff173e27e565758d54d94eb2e003889057',
  'assets/grove-worlds/vent.webp':
    '19edbcfbfde860ca478d49120af458a999c5dd0be594a3c40bc48b07ef3b5027',
  'assets/grove-worlds/volcano-small.webp':
    '3a08904837e1ffd2f13a6c3b09645fcfb61dcccc19cff03733444c52b7453e45',
  'assets/grove-worlds/volcano.webp':
    '5a2ae5f3e0ce5fb2d6c75fb6a5f78ef7b6aca3edff0c476c12077f0e51236385',
  'assets/grove-worlds/wetland-small.webp':
    '187e63c875a70882a045c5f39f370d250dfb2ff635175ad2bf9426ec77686ec4',
  'assets/grove-worlds/wetland.webp':
    '2ef3859f9ae80fa6d7393d7b129bf756da7a57f8a94735c72500c3cac831d2d2',
  'assets/grove-meadow/animals/bee.webp':
    'ee485da204e91fa6d89447e61b36f2076f325b465ea3738947a8e06c34c1d1b2',
  'assets/grove-meadow/animals/chicken.webp':
    '174715a6d28d0860e9d06489a9a59e596d4280edd426fd1b024855d1f0c5e6da',
  'assets/grove-meadow/animals/cow.webp':
    '27c973af0fad9847ba2cc7ca151906889b29d60f1ee9de9a9376fcfd2d823bb1',
  'assets/grove-meadow/animals/pig.webp':
    'edea17070681af5bd9d00aecc8f4f9010ff7827f69842fc9e58fa3552cc82f62',
  'assets/grove-meadow/animals/rabbit.webp':
    'ebd9e21135783fb0528e486552362c2d9e3140fe5162e4e4725b8a3959b1a49b',
  'assets/grove-meadow/animals/sparrow.webp':
    '4d7cb214921b29e13dbda3123c97cd1654b51578995db51350c50e3a73d80968',
  'assets/grove-meadow/apple/0.webp':
    '34c473e6449ae3d6c0f0af584c837706e3b3d3f1a2c8578d084d0c40d189a19f',
  'assets/grove-meadow/apple/1.webp':
    '21a2f1dd9253a12f1217227bd340341bdab341a1d2965fdb035795ce2f3f17ed',
  'assets/grove-meadow/apple/2.webp':
    '4287df791febaa14c402a71f8e8e1bf83c36d9f60e10c472f395236ba9615039',
  'assets/grove-meadow/apple/3.webp':
    '1ca34a1b54465bea849fd8b670b37aa8450c6c7cd1dd8f1792bbacfaad087b54',
  'assets/grove-meadow/apple/4.webp':
    '3c2d6c13d480ee5942fabe968e80d5e6e41eb3be3d6a346c88a0bd097ea833b0',
  'assets/grove-meadow/apple/5.webp':
    'a6f1a2ad74aa460cd5994d159d8f7e1efca95758b9b1a352dd71089029f5bc00',
  'assets/grove-meadow/apple/6.webp':
    'b78b6c8df6b0b183d8a1c8ff949e9639811f2cc36b0334734974f9148c609475',
  'assets/grove-meadow/blueberries.webp':
    'a43605d1cce7537c20c4d6a7e52f73545a796c2e28a6eb267ea4e854bd8228dd',
  'assets/grove-meadow/curry.webp':
    'cbd7b8a84b48e6f00d9b3db3ed05cf2697b2bfe47df3c1218b8eaf7bc14c6c90',
  'assets/grove-meadow/dew.webp':
    '94bf15b68ea90de379a9bc35d9f13ed1ed667d3d620ff72f870e4878394cceb5',
  'assets/grove-meadow/eggs.webp':
    '197ad89ea40133d43a937d27e640dfed35da42d651865574a9e3556cfbfab3e4',
  'assets/grove-meadow/flowers.webp':
    'c832e43eac01b48fc94cbad4fc4a541b17a4105424955c3b3d4bf32d2ee413c6',
  'assets/grove-meadow/frost.webp':
    '3339bfc600a5e126483b32d244d3844ed55fd0c106eee1f7ef41b80f8b1fc2ac',
  'assets/grove-meadow/lavender.webp':
    '84f77991f56f02d594575b4dc1feea040516298473fbf45dc8ae330ecf79aff2',
  'assets/grove-meadow/mushrooms/0.webp':
    'd5c66eeeffd6d3aa2a5994c659b6548ea15da9d50ae59f47b6a8beaa781f5d2b',
  'assets/grove-meadow/mushrooms/1.webp':
    'ffefe59d26a795646a4173d43111a32467890c78b3928c7838dd8ddc218bbc1d',
  'assets/grove-meadow/mushrooms/2.webp':
    '756556804d4a63d081c86682c3033a6e265f897d81a3b9cc79e903809a3b1312',
  'assets/grove-meadow/mushrooms/3.webp':
    'e0c87744a8651b30f011123478e42149ff04d1df0e963ab834e4dcf70204c94e',
  'assets/grove-meadow/mushrooms/4.webp':
    '1f34389c617f58ba64497de7877edf8155983688da5e6dfd2ebe38f825da4f06',
  'assets/grove-meadow/mushrooms/5.webp':
    '2288ff63b862ed02887034df30e939dc006f9efdcef1657bb36e0e5432de1782',
  'assets/grove-meadow/mushrooms/6.webp':
    'a91691f0b5e635441865ce59c7574ccdedd7b59afaec1dc629fb670ce684d68c',
  'assets/grove-meadow/nest.webp':
    '416a2d4f8747c64661f5898339f835e83c0d4810a4ba818184962d1bfc20e6f0',
  'assets/grove-meadow/oak.webp':
    'd08a65f2d5d3ce19bdac462911815f00c325b66a32d7d8ebb601fcf00b0cbc44',
  'assets/grove-meadow/orange.webp':
    '0a4272e386dad11e4619d116f1c31e6e1e4c69c0db2764f9c35c818b00637afe',
  'assets/grove-meadow/pepper.webp':
    '662f83214342ec5796492ed69781eb7d258190d35fbf1c47042b82923e1d00c3',
  'assets/grove-meadow/potato.webp':
    '0c10fb94cb9f1656a67b41e99747f3e9d9111727a4f743efe01fe51fb7f8dc33',
  'assets/grove-meadow/rice.webp':
    '755ac642e7652e6278b9741cf713782c96b1077f52e85d90867305f9ecd0e244',
  'assets/grove-meadow/salt.webp':
    'f1918cc20db39289a601c8203b1a676c011250d31f616c9b83b70906e43c3406',
  'assets/grove-meadow/sesame.webp':
    '2dd076f45d889a916fd344701de67e5168a2e1b35ef85e547373b9f584c940a7',
  'assets/grove-meadow/snowflower.webp':
    'b66367283f237ea20aaed289c6c120c350e0d1306ddadf79cd7b444249c34a9c',
  'assets/grove-meadow/spring.webp':
    '21a1e56030a97a86d6792be4f0c926ec804b7316cb83756b1f0ad4c62d51440b',
  'assets/grove-meadow/tomato/0.webp':
    'f19918cde2a3c83638635ec3c206d25a6ef99e84a026353fa82006bd26f50430',
  'assets/grove-meadow/tomato/1.webp':
    'b0a78faa955b35e9d2010f64520179704707c58d3ff99c1a3fa2c9ed982c5647',
  'assets/grove-meadow/tomato/2.webp':
    '547243acb5ed83ff852cd69903cd6f5a3bb863b944d734b53b907253dc204cdd',
  'assets/grove-meadow/tomato/3.webp':
    '1819e827bf50a02733e3d0a0f89a55acf865a530bf710cd448739f714c712e0c',
  'assets/grove-meadow/tomato/4.webp':
    'a9b3820b91028a3903a8a91c6f475e152adf56825707e632968e4a79e2019432',
  'assets/grove-meadow/tomato/5.webp':
    '95ce6611c249739f09cfbd4e481f8e8f3e9f6aa70bec95d21b0d00c21bb32493',
  'assets/grove-meadow/tomato/6.webp':
    '18a7cdf06703308eea8a292601d781e5b1085a7304f8f91e14f9b4a327213784',
  'assets/grove-meadow/vegetables.webp':
    '5a1393f0cf40082cf4d1e7cd2cb4742236c24692ccd9e658b2ad197a44969e1b',
  'assets/grove-meadow/wheat/0.webp':
    '5514f67e5cf2c3ac2984bf6d54521b73ed04ccc519f3bbc2840c6a03dc5ed76a',
  'assets/grove-meadow/wheat/1.webp':
    'fa3e3f9012ee83a7ad358c15193294faef96fac4fb6599276e3f1144c81621c8',
  'assets/grove-meadow/wheat/2.webp':
    '1bae08be2cc35185ceb7156949a62cf701dedd1145218e0f72b5d12b248bc656',
  'assets/grove-meadow/wheat/3.webp':
    '978ca9e9606a8fcf33cca56a709eb145dd4b804b2d9444f31011a01bb1c7b190',
  'assets/grove-meadow/wheat/4.webp':
    '5575d79850c4c4014bf58cf06904e04ea65ef35e3dad15560953cda665b08a1b',
  'assets/grove-meadow/wheat/5.webp':
    '2e657b29e124eed051527c7e26f53075464ab9f621dfd0bd84971433557aa00c',
  'assets/grove-meadow/wheat/6.webp':
    '830368d964af9c573ff3ebf7ec2af78ba6d7136b9cfbb0d10809fab954124519',
  'assets/grove-meadow/yogurt.webp':
    'beb987a7de84e42be835440a890ed35d8e1b55678293019d4d73eff892c47a96',
  'assets/grove-kitchen/ingredients.webp':
    '2f5611a3d0a9ef3227e435c42a4451398804a4f1726ea2516cf69ed766072242',
  'assets/grove-kitchen/recipe-art-0.webp':
    '06685aa8aa48b3cce0c293bcc2a495fb5002d72b3c1579baf1fa930558c3ec5e',
  'assets/grove-kitchen/recipe-art-1.webp':
    'ce5cf56f677c318efce696c284b41a355731e00a39e1d29513b77842abfff99f',
  'assets/grove-kitchen/recipe-art-10.webp':
    'acb360d8c79dce5bbbbfed21205cf5528bd8b3d6328f54876aeb3cdedbb71ac6',
  'assets/grove-kitchen/recipe-art-11.webp':
    '32477df801b1aaf38b407cf14dbaa5ac6adeb25b23debc3db22593ac14347372',
  'assets/grove-kitchen/recipe-art-2.webp':
    '4e958bb40d937107688c3da48dd6c10ae761fc717d7f1291cb3162e0dbf278d5',
  'assets/grove-kitchen/recipe-art-3.webp':
    '8c85087e1ef66e19aac2a096d4f3486dccbffe18f63144d3167c742b98290dde',
  'assets/grove-kitchen/recipe-art-4.webp':
    '675d2f0c30716c6ac73ca3065cc129836788c291c6d9b8987b0faa2f49b42fab',
  'assets/grove-kitchen/recipe-art-5.webp':
    'd086ac88632c4f74381e4f3eb309ce2194e14e5ea345cf4c6796cafabc49ecbf',
  'assets/grove-kitchen/recipe-art-6.webp':
    '10804c5372bd7050114599134c42941de75e752e2557061fbd3af10ce5e4fe97',
  'assets/grove-kitchen/recipe-art-7.webp':
    'd25b4a29e6848c3e6429e62b79365ff223adbe7c1d29566d63ea185d6526fdbe',
  'assets/grove-kitchen/recipe-art-8.webp':
    'ff788a6e9da34af70789843d20cc1a8effba976ef477b464a65353e0b3350630',
  'assets/grove-kitchen/recipe-art-9.webp':
    '1376a74c9c14222b160c13b8551a2ef1b50e09e6f0df6b052779b9b4a19863a4',
  'assets/grove-kitchen/recipe_011.jpg':
    '6748292276171f1b3e7873e985aa9eed00c630423bfe4070efa4a8465e04b2a6',
  'assets/grove-kitchen/recipe_012.jpg':
    '639a40104b36a6566beb20f23d07c555e8e928eaef1dfe06cdf054b78c4c0a3e',
  'assets/grove-kitchen/recipe_013.jpg':
    'b5a9bc927dc87ec6baafe81fbb74858025b2067a3d0768f763299a783171415b',
  'assets/grove-kitchen/recipe_014.jpg':
    'a3be17d12de08c3e15ee4058b21365496591666970e66c65e8245b596945a31a',
  'assets/grove-kitchen/recipe_015.jpg':
    '7ceafbf99606136c81bc58d10b172d0ec6718636b1b89e8600bbe2876b603ac7',
  'assets/grove-kitchen/recipe_016.jpg':
    '78ea7a153934e912a52fbf0617e80880c5eef44920e366ce173498dffceb8173',
  'assets/grove-kitchen/recipe_017.jpg':
    '6eb166c7e61d1ec50b4074210e58ec2dc9f598e66d2f49d1d1f79b8eb1fed27d',
  'assets/grove-kitchen/recipe_018.jpg':
    'ab6938c6684dd469b4df8b391165143909ab79bff43b15bf01525a1d7a3fab32',
  'assets/grove-kitchen/recipe_019.jpg':
    '2e38d20e3e4204825287ac1c04c34a9519db7cb7de1583e45279a2bdc8a71b51',
  'assets/grove-kitchen/recipe_020.jpg':
    '289cbca75ca4a95f6bec111f154ba63c98eb3ac37c5b3c30a95309e721baa571',
  'assets/grove-kitchen/recipe_021.jpg':
    '2969918c1b0398fc0c77374eee169d72e56aec828c21321df00468addc6509e7',
  'assets/grove-kitchen/recipe_022.jpg':
    'fc52cdb4f972f4e98eeb0ae8475a4ce267a3a693b734d13b27dc16b65ed6b62a',
  'assets/grove-kitchen/recipe_023.jpg':
    '932ed1f0d315b6deb771136ffaeec65183539186eca4cd3ce26dadf996c754e0',
  'assets/grove-kitchen/recipe_024.jpg':
    'f7984bfd4d58598dc81255dc3c3b402d0ebc43e4ea460f634a279ade292c1281',
  'assets/grove-kitchen/recipe_025.jpg':
    'ca62122b5e3e05621e65125104d8b59bb884c2b38ed8fe80ad907984860385e8',
  'assets/grove-kitchen/recipe_026.jpg':
    '83912dd000fb083d1991791a2eb5bf7a6ba2ebe9a076776d193af87a59df6abf',
  'assets/grove-kitchen/recipe_027.jpg':
    '8abe46392b04b0f430e3a3e962f688925efdd5c1c5088cda9d21c50cbe8329e4',
  'assets/grove-kitchen/recipe_028.jpg':
    '25e490f58cbceb18789b235555809124c6ccd5ebad6c698294887d5a12c12b1e',
  'assets/grove-kitchen/recipe_029.jpg':
    '378d3ea07e3bf6de7645bd30f69f1649b7c9153406f2ebc66c42cd0916ccfaa9',
  'assets/grove-kitchen/recipe_030.jpg':
    '74d0b95adfccb9dbf4f7e6e4962bfe175fe9059232d6c9ceb1edd6acbc072990',
  'assets/grove-kitchen/recipe_031.jpg':
    'f357015a692326541ef1718c8438305533273b1264b338c713a96a0c491b588c',
  'assets/grove-kitchen/recipe_032.jpg':
    'cf05a72acf3ccb5f9a832a3d8b0cd4321cd656bce3c8b18bf28d37e7cb6a9812',
  'assets/grove-kitchen/recipe_033.jpg':
    '12a8be3901f565d92ad13d1b6bc1ad06110d19f6ec090bdbeacfbaa5f3d79cd3',
  'assets/grove-kitchen/recipe_034.jpg':
    '6981d3a2c1a444d588c9e3a2b747ac628302d3baaffea3df6682d041c3285d2b',
  'assets/grove-kitchen/recipe_035.jpg':
    'f7aeb46aec98bff31c1582ef051d6ba6df03f4191bd3a1e2a62a9f6c3be1c897',
  'assets/grove-kitchen/recipe_036.jpg':
    'a26ad9ffc5a1988e1de90e5f6a57a9cfb77b3168da2ed8319c15daa579c27bcf',
  'assets/grove-kitchen/recipe_037.jpg':
    '05e9b9c83ad9e070a996bd234e879d5c7f4350922ec5e10ce432c2aac09844ec',
  'assets/grove-kitchen/recipe_038.jpg':
    'f568ce911a5b505460c8a44e8e12cae85ffe68a81210fe071ddb973c6e90a24e',
  'assets/grove-kitchen/recipe_039.jpg':
    'cf10515a4e1253834ae781cc7ce9ddb69cb47eb9effcc86d9b5f90c7b63e96f4',
  'assets/grove-kitchen/recipe_040.jpg':
    'b3f120be2d6123733eba80b33f03cdf773262729a666ed3b4feb681f3312ef1e',
  'assets/grove-kitchen/recipe_041.jpg':
    'ac27d065269af72a52578fa8ba2b62e4e6056540e41e69a293a6a4cda6784635',
  'assets/grove-kitchen/recipe_042.jpg':
    'bbc5ce4ca0dd140ce61233a3e889d7bb58840fa6cea2b7a752f7cac30842ceca',
  'assets/grove-kitchen/recipe_043.jpg':
    'a8afa63eee7c69c147905cb092fda2ecf2f2d84da8ef63630caac9c6634d35a7',
  'assets/grove-kitchen/recipe_044.jpg':
    '1b52c6a76402a28fd5ae19a988a310e8f6ec2655ed8ea7114de8896125352342',
  'assets/grove-kitchen/recipe_045.jpg':
    '039a55c7ca68ea996bf37d84d053cd994b71a754ea0a7f614296fbb6f7c940fc',
  'assets/grove-kitchen/recipe_046.jpg':
    '7a92575fe84f7ef9713efd085fb2595b905f57f4d84312a5e9542133c8313174',
  'assets/grove-kitchen/recipe_047.jpg':
    '84ffd75cb36dcce8af75e57c3b4e0b287fbf88c1a683aa1c2755d360bafe081b',
  'assets/grove-kitchen/recipe_048.jpg':
    '921149c775ed842f93d72e991d5be524a0c0b9e79b91a49ed3d958856e5c7dcc',
  'assets/grove-kitchen/recipe_049.jpg':
    'd291e8aa74180817f4730d83243abe327c9b5867f7cd6158e499da8f944a48b2',
  'assets/grove-kitchen/recipe_050.jpg':
    'd16d901954a4aac4223c77df15c63643a6c6d02d430d7f770f371bffaaa296c3',
  'assets/grove-kitchen/recipe_051.jpg':
    'e0b19de8279f7740f41f45ba8feceea34e619bfdbd85790bafee16f28bc15210',
  'assets/grove-kitchen/recipe_052.jpg':
    '351c777f3faf4924470572dba0f3ac0f9215e8f9babdcd68429295662ee4b797',
  'assets/grove-kitchen/recipe_053.jpg':
    '6b9b4810ac95ad7b0bcf87850a7f4914ab4ab7247995e14a564a0959e4e530f0',
  'assets/grove-kitchen/recipe_054.jpg':
    '1169f0af20d8470e9d39c93ad8ea40a0eda0696098d768103f28662198856637',
  'assets/grove-kitchen/recipe_055.jpg':
    '765e4923ad58485d9a2af01290ba3a310dbea1568398154623a6b02ce6ebdf47',
  'assets/grove-kitchen/recipe_056.jpg':
    'a0acbcc4fd39adb87813a6d2ebf982073ae15ebe15b3d7ad0f1aa8842bf8e0ba',
  'assets/grove-kitchen/recipe_057.jpg':
    '259f67f68dc9b42cb1c2f742b40815539523d439664c80de48ffb1585e63bee8',
};
// END GENERATED GROVE ART SHA256
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const current = await caches.open(CACHE);
      const iconCache = await openAppCache(ICON_CACHE);
      for (const k of (await caches.keys()).reverse())
        if (k.startsWith('study-portal-') && k !== CACHE) {
          try {
            const old = await caches.open(k);
            for (const req of await old.keys()) {
              const url = new URL(req.url);
              if (isWorldIcon(url)) {
                if (!iconCache) throw new Error('Icon cache unavailable');
                if (!(await iconCache.match(req))) {
                  const response = await old.match(req);
                  if (isPngResponse(response)) await iconCache.put(req, response);
                }
                continue;
              }
              const digest = groveArtDigest(url);
              if (
                (digest || url.pathname.startsWith(ENCYCLOPEDIA_PATH)) &&
                !(await current.match(req))
              ) {
                const response = await old.match(req);
                if (response?.ok && (!digest || (await matchesGroveArt(response, digest)))) {
                  await current.put(req, response);
                }
              }
            }
            await caches.delete(k);
          } catch (_) {
            // Keep the old cache if migration fails (for example, storage quota).
            // A later worker activation can retry without losing offline resources.
          }
        }
      await self.clients.claim();
    })(),
  ),
);
// A disabled or full Cache Storage must not prevent normal online navigation.
async function openAppCache(name = CACHE) {
  try {
    return await caches.open(name);
  } catch (_) {
    return null;
  }
}

async function matchSafely(cache, request, options) {
  try {
    return await cache?.match(request, options);
  } catch (_) {
    return undefined;
  }
}

function isWorldIcon(url) {
  return url.origin === APP_ROOT.origin && url.pathname.startsWith(WORLD_ICONS_PATH);
}

function isPngResponse(response) {
  return response?.ok && /^image\/png(?:\s*;|$)/i.test(response.headers.get('content-type') || '');
}

// Old unversioned images are safe only when their actual bytes match this release.
function groveArtDigest(url) {
  if (url.origin !== APP_ROOT.origin || url.search || !url.pathname.startsWith(APP_ROOT.pathname))
    return null;
  const key = url.pathname.slice(APP_ROOT.pathname.length);
  return Object.hasOwn(GROVE_ART_DIGESTS, key) ? GROVE_ART_DIGESTS[key] : null;
}

async function matchesGroveArt(response, digest) {
  if (!digest || response?.status !== 200) return false;
  const bytes = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  return (
    Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('') ===
    digest
  );
}

// A quota failure leaves the old cache intact. Only an independently verified
// image from that cache is eligible for offline fallback, never an old script.
async function retainedGroveArtMatch(request, digest) {
  try {
    for (const name of (await caches.keys()).reverse()) {
      if (!name.startsWith('study-portal-') || name === CACHE) continue;
      const response = await matchSafely(await caches.open(name), request);
      if (await matchesGroveArt(response, digest)) return response;
    }
  } catch (_) {}
  return undefined;
}

// Only generic encyclopedia resources may use a retained migration cache.
// Never load old application scripts or unverified individual articles here.
async function retainedEncyclopediaMatch(request) {
  try {
    for (const name of (await caches.keys()).reverse()) {
      if (!name.startsWith('study-portal-') || name === CACHE) continue;
      const response = await matchSafely(await caches.open(name), request);
      if (response?.ok) return response;
    }
  } catch (_) {}
  return undefined;
}

// Only measured public static assets may use an exact-URL validator.
const REVALIDATABLE = new Set(
  [
    './world500-catalog.js',
    './world500.js',
    './world-encyclopedia.js',
    './memory.js',
    './nexus-discovery-lab.mjs',
    './nexus-discovery-catalog.json',
    './chart-layers.js',
    './nexus-dialog-backdrop.js',
    './nexus-startup-weather.js',
  ].map((asset) => new URL(asset, APP_ROOT).pathname),
);

function assetValidator(request, saved, pathname) {
  if (
    !REVALIDATABLE.has(pathname) ||
    saved?.status !== 200 ||
    saved.redirected ||
    saved.url !== request.url ||
    !request.headers ||
    request.mode === 'navigate' ||
    request.cache === 'reload' ||
    request.cache === 'no-store' ||
    [...request.headers.keys()].some(
      (name) => name.startsWith('if-') || name === 'range' || name === 'authorization',
    )
  )
    return null;
  const vary = saved.headers.get('vary');
  if (vary && vary.trim().toLowerCase() !== 'accept-encoding') return null;
  const etag = saved.headers.get('etag');
  return etag && /^(?:W\/)?"[^"]*"$/.test(etag) ? etag : null;
}

function compatibleNotModified(response, saved, etag) {
  if (response.status !== 304 || response.redirected) return false;
  const returned = response.headers.get('etag');
  if (returned && returned !== etag) return false;
  // If response metadata changed, obtain a full response instead of using old headers.
  return [
    'content-type',
    'content-security-policy',
    'cross-origin-resource-policy',
    'x-content-type-options',
    'vary',
  ].every(
    (name) => !response.headers.has(name) || response.headers.get(name) === saved.headers.get(name),
  );
}

self.addEventListener('fetch', (event) => {
  const u = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    u.origin !== self.location.origin ||
    !u.pathname.startsWith(APP_ROOT.pathname)
  )
    return;
  const cosmosIndex = new URL('./cosmos/index.html', APP_ROOT);
  const appAsset = APP_ASSETS.get(
    u.pathname === new URL('./cosmos/', APP_ROOT).pathname ? cosmosIndex.pathname : u.pathname,
  );
  const isLegacyEntry =
    event.request.mode === 'navigate' &&
    (u.pathname === APP_ROOT.pathname || u.pathname === LEGACY_ENTRY_PATH);
  if (isLegacyEntry) {
    event.respondWith(Promise.resolve(Response.redirect(ENTRY_URL, 302)));
    return;
  }
  const isEncy = u.pathname.startsWith(ENCYCLOPEDIA_PATH);
  const isIcon = isWorldIcon(u);
  const artDigest = groveArtDigest(u);
  if (!artDigest && !appAsset && !isEncy && !isIcon) return;
  /* Individual JSON is cached only after schema/revision validation by the encyclopedia loader. */ if (
    isEncy &&
    ['items/', 'status/'].some((part) => u.pathname.startsWith(ENCYCLOPEDIA_PATH + part))
  )
    return;
  event.respondWith(
    (async () => {
      // App files are static: store at the declared precache URL, not arbitrary query variants.
      // Encyclopedia and world icon requests keep their exact URL/revision identity.
      const cacheKey = appAsset ?? event.request;
      const c = await openAppCache(isIcon ? ICON_CACHE : CACHE),
        controller = new AbortController(),
        timeout = setTimeout(() => controller.abort(), 4500);
      let network;
      try {
        const cached = appAsset ? await matchSafely(c, cacheKey) : undefined;
        const validator = assetValidator(event.request, cached, u.pathname);
        if (validator) {
          const headers = new Headers(event.request.headers);
          headers.set('If-None-Match', validator);
          network = await fetch(event.request, {
            headers,
            mode: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          });
          if (compatibleNotModified(network, cached, validator)) return cached;
        }
        if (!validator || network.status === 304)
          network = await fetch(event.request, { cache: 'no-cache', signal: controller.signal });
        if (
          network.ok &&
          (!artDigest || (await matchesGroveArt(network, artDigest))) &&
          (!isIcon || isPngResponse(network))
        ) {
          try {
            await c?.put(cacheKey, network.clone());
          } catch (_) {}
          return network;
        }
      } catch (_) {
      } finally {
        clearTimeout(timeout);
      }
      if (isIcon && network?.status === 404) {
        try {
          await c?.delete(event.request);
        } catch (_) {}
        return network;
      }
      const saved = await matchSafely(c, cacheKey);
      if (
        saved?.ok &&
        (!artDigest || (await matchesGroveArt(saved, artDigest))) &&
        (!isIcon || isPngResponse(saved))
      )
        return saved;
      if (artDigest) {
        const retained = await retainedGroveArtMatch(event.request, artDigest);
        if (retained) return retained;
      }
      if ((artDigest || isIcon) && network?.ok) return new Response(null, { status: 502 });
      if (isEncy) {
        const retained = await retainedEncyclopediaMatch(event.request);
        if (retained) return retained;
      }
      if (event.request.mode === 'navigate') {
        const fallback = await matchSafely(c, ENTRY_URL);
        if (fallback?.ok) return fallback;
        return new Response(
          '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Study Portal 復旧</title><body><h1>Portalを読み込めませんでした</h1><p>通信を確認し、再読み込みしてください。保存データは削除していません。</p><button onclick="location.reload()">再読み込み</button></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
        );
      }
      return network || Response.error();
    })(),
  );
});
