// #818 §16: independent theme data, not numeric legacy island IDs or saved state.
// Planting anchors are local to each theme, normalized to its own illustration.
// A renderer can transform an entire group (e.g. planets) without changing IDs.
import { BIOMES, SPECIES } from './grove-catalog.mjs';

// id, name, legacy biome for compatible flora/fauna, stage-specific equipment,
// terrain groups [id, label, center x/y, radius x/y, capacity], exhibits [id, title].
const THEME_ROWS = [
  [
    'aquarium',
    '蒼穹水族館',
    'coral',
    'dive-helmet',
    [
      ['walkway', '水槽回廊', 0.23, 0.65, 0.15, 0.14, 6],
      ['tank', '幻想水中庭園', 0.7, 0.45, 0.2, 0.19, 9],
    ],
    [
      ['jellyfish', 'クラゲ'],
      ['shark', 'サメ'],
      ['garden-eel', 'チンアナゴ'],
      ['filter', '濾過装置'],
      ['acrylic', 'アクリル水槽'],
    ],
    'fish-school',
  ],
  [
    'cosmos',
    '星間樹園',
    'star',
    'space-helmet',
    [
      ['planet-a', '第一惑星', 0.23, 0.38, 0.15, 0.15, 7],
      ['planet-b', '第二惑星', 0.68, 0.63, 0.19, 0.17, 10],
      ['asteroid', '小天体', 0.81, 0.21, 0.08, 0.08, 3],
    ],
    [
      ['saturn', '土星'],
      ['planet', '惑星'],
      ['moon', '衛星'],
      ['asteroid', '小惑星'],
      ['sun', '太陽'],
    ],
    'meteor-shower',
  ],
  [
    'clockwork',
    '時仕掛けの工房',
    'machine',
    'goggles',
    [
      ['drawer', 'からくり引き出し', 0.29, 0.68, 0.17, 0.08, 6],
      ['rotating-stand', '回転台', 0.68, 0.37, 0.17, 0.12, 8],
    ],
    [
      ['cam', 'カム'],
      ['linkage', 'リンク機構'],
      ['spring', 'ばね'],
      ['doll', 'からくり人形'],
      ['pendulum', '振り子'],
    ],
    'mechanical-motion',
  ],
  [
    'gears',
    '歯輪機関庭園',
    'machine',
    'goggles',
    [
      ['large-gear', '大歯輪花壇', 0.31, 0.5, 0.21, 0.17, 10],
      ['small-gear', '小歯輪花壇', 0.72, 0.61, 0.12, 0.12, 5],
    ],
    [
      ['spur', '平歯車'],
      ['planetary', '遊星歯車'],
      ['worm', 'ウォーム歯車'],
      ['bearing', '軸受'],
      ['clock', '時計機構'],
    ],
    'gear-train',
  ],
  [
    'sunken-city',
    '碧い沈没市街',
    'abyss',
    'dive-helmet',
    [
      ['roof', '屋上庭園', 0.27, 0.34, 0.15, 0.1, 5],
      ['square', '水没広場', 0.65, 0.65, 0.22, 0.17, 10],
    ],
    [
      ['bridge', '石橋'],
      ['lamp', '街灯'],
      ['column', '石柱'],
      ['building', '建造物'],
      ['sediment', '堆積物'],
    ],
    'light-rays',
  ],
  [
    'sunken-ship',
    '眠れる航海船',
    'abyss',
    'dive-helmet',
    [
      ['cabin', '船室', 0.24, 0.42, 0.13, 0.12, 4],
      ['hold', '船倉', 0.62, 0.62, 0.24, 0.13, 9],
      ['porthole', '船窓の鉢', 0.79, 0.26, 0.1, 0.06, 3],
    ],
    [
      ['compass', '羅針盤'],
      ['porthole', '船窓'],
      ['rudder', '舵'],
      ['anchor', '錨'],
      ['bell', '船鐘'],
    ],
    'glowing-jellyfish',
  ],
  [
    'glassworks',
    '透晶硝子工房',
    'rainbow',
    'goggles',
    [
      ['terrarium', '透明容器の庭', 0.28, 0.58, 0.17, 0.17, 7],
      ['stained-glass', '色ガラスの庭', 0.72, 0.52, 0.17, 0.11, 6],
    ],
    [
      ['furnace', 'ガラス炉（展示）'],
      ['blowpipe', '吹き竿'],
      ['prism', 'プリズム'],
      ['lens', 'レンズ'],
      ['stained-glass', 'ステンドグラス'],
    ],
    'prismatic-light',
  ],
  [
    'oilworks',
    '琥珀の油精製工場',
    'machine',
    'hard-hat',
    [
      ['rooftop', '屋上花壇', 0.27, 0.3, 0.17, 0.08, 6],
      ['greenhouse', '隔離温室', 0.7, 0.65, 0.2, 0.12, 8],
    ],
    [
      ['column', '蒸留塔'],
      ['exchanger', '熱交換器'],
      ['pump', 'ポンプ'],
      ['tank', '貯蔵タンク'],
      ['gauge', '圧力計'],
    ],
    'process-display',
  ],
  [
    'balloon',
    '風待ち気球庭',
    'cloud',
    'harness',
    [
      ['basket-a', '第一ゴンドラ', 0.27, 0.55, 0.12, 0.07, 5],
      ['basket-b', '第二ゴンドラ', 0.69, 0.7, 0.15, 0.09, 6],
    ],
    [
      ['envelope', '気球'],
      ['basket', 'ゴンドラ'],
      ['barometer', '気圧計'],
      ['altimeter', '高度計'],
      ['cloud', '雲'],
    ],
    'migrating-birds',
  ],
  [
    'airship',
    '雲海の空中船',
    'sky',
    'harness',
    [
      ['deck', '甲板庭園', 0.43, 0.44, 0.28, 0.1, 12],
      ['terrace', '船尾テラス', 0.76, 0.67, 0.14, 0.08, 5],
    ],
    [
      ['airship', '飛行船'],
      ['propeller', 'プロペラ'],
      ['helm', '操舵輪'],
      ['weather', '気象計'],
      ['hull', '船体構造'],
    ],
    'cloud-waterfall',
  ],
  [
    'spring-garden',
    '春霞の忘れ庭',
    'cherry',
    null,
    [
      ['avenue', '桜並木', 0.31, 0.43, 0.2, 0.13, 8],
      ['stream', '花の水路沿い', 0.69, 0.67, 0.2, 0.09, 7],
    ],
    [
      ['cherry', '桜'],
      ['pollen', '花粉'],
      ['swallow', 'ツバメ'],
      ['rain', '春の雨'],
      ['bud', '芽'],
    ],
    'petal-storm',
  ],
  [
    'summer-garden',
    '夏影の夕凪',
    'meadow',
    null,
    [
      ['shade', '木陰の庭', 0.28, 0.52, 0.16, 0.17, 6],
      ['coast', '海辺の小径', 0.7, 0.72, 0.19, 0.08, 8],
    ],
    [
      ['cicada', '蝉'],
      ['cumulonimbus', '積乱雲'],
      ['wind-chime', '風鈴'],
      ['sunflower', '向日葵'],
      ['tide', '潮'],
    ],
    'fireflies',
  ],
  [
    'autumn-garden',
    '秋灯りの帰り道',
    'autumn',
    null,
    [
      ['upper-path', '紅葉の坂上', 0.34, 0.35, 0.23, 0.09, 7],
      ['lower-path', '石段の下庭', 0.62, 0.71, 0.24, 0.11, 9],
    ],
    [
      ['maple', '楓'],
      ['acorn', 'ドングリ'],
      ['mushroom', 'キノコ'],
      ['migration', '渡り鳥'],
      ['leaves', '枯葉'],
    ],
    'falling-leaves',
  ],
  [
    'winter-garden',
    '冬星の静寂庭',
    'glacier',
    null,
    [
      ['snowfield', '雪原', 0.27, 0.56, 0.19, 0.15, 8],
      ['warmhouse', '灯りの温室', 0.72, 0.47, 0.14, 0.1, 5],
    ],
    [
      ['snowflake', '雪結晶'],
      ['frost', '霜'],
      ['ice', '氷'],
      ['dormant-bud', '冬芽'],
      ['stars', '星空'],
    ],
    'snowfall',
  ],
  [
    'ruins',
    '忘却の地下神殿',
    'fossil',
    'explorer-hat',
    [
      ['courtyard', '石柱の中庭', 0.31, 0.56, 0.2, 0.16, 8],
      ['terraces', '階段状テラス', 0.7, 0.42, 0.17, 0.12, 7],
    ],
    [
      ['stone', '石材'],
      ['inscription', '碑文'],
      ['pottery', '土器'],
      ['fossil', '化石'],
      ['arch', 'アーチ'],
    ],
    'hidden-chamber',
  ],
  [
    'deep-garden',
    '蒼光の深海庭園',
    'abyss',
    'dive-helmet',
    [
      ['basin', '海底盆地', 0.28, 0.7, 0.2, 0.12, 9],
      ['ledge', '岩棚', 0.68, 0.43, 0.19, 0.12, 7],
    ],
    [
      ['anglerfish', 'チョウチンアンコウ'],
      ['vent', '熱水噴出孔'],
      ['glow', '発光生物'],
      ['seafloor', '海底地形'],
      ['submersible', '潜水艇'],
    ],
    'giant-squid',
  ],
  [
    'blocks',
    '積層ブロック庭園',
    'meadow',
    null,
    [
      ['lower-block', '下段ブロック', 0.27, 0.73, 0.2, 0.1, 8],
      ['upper-block', '上段ブロック', 0.67, 0.35, 0.17, 0.12, 6],
    ],
    [
      ['block', '積み木'],
      ['beam', '梁'],
      ['arch', 'アーチ'],
      ['fulcrum', '支点'],
      ['gravity', '重心'],
    ],
    'building-blocks',
  ],
  [
    'crystal-cave',
    '燐光結晶洞',
    'crystal',
    null,
    [
      ['shelf', '結晶岩棚', 0.29, 0.46, 0.18, 0.12, 7],
      ['geode-rim', '晶洞の縁', 0.72, 0.64, 0.16, 0.15, 8],
    ],
    [
      ['quartz', '水晶'],
      ['calcite', '方解石'],
      ['fluorite', '蛍石'],
      ['geode', '晶洞'],
      ['rock', '岩石'],
    ],
    'crystal-glow',
  ],
  [
    'phantom-garden',
    '幻月の忘れ庭',
    'dream',
    null,
    [
      ['floating-garden', '浮遊庭園', 0.32, 0.35, 0.18, 0.14, 7],
      ['mirror-pool', '水鏡の岸', 0.68, 0.68, 0.2, 0.1, 8],
    ],
    [
      ['mirror', '鏡'],
      ['rainbow', '虹'],
      ['mirage', '蜃気楼'],
      ['moon', '月'],
      ['droplet', '水滴'],
    ],
    'light-path',
  ],
  [
    'museum',
    '時の蒐集博物館',
    'fossil',
    null,
    [
      ['gallery', '展示回廊', 0.26, 0.52, 0.13, 0.19, 6],
      ['courtyard', '博物館中庭', 0.68, 0.58, 0.19, 0.16, 9],
    ],
    [
      ['skeleton', '恐竜骨格'],
      ['fossil', '化石'],
      ['machine', '発明機械'],
      ['instrument', '測定器'],
      ['specimen', '標本'],
    ],
    'fossil-illusion',
  ],
  [
    'botanical-garden',
    '緑玻璃の植物園',
    'rainforest',
    null,
    [
      ['tropical', '熱帯温室', 0.25, 0.4, 0.16, 0.15, 7],
      ['dry', '乾燥室', 0.73, 0.32, 0.13, 0.1, 5],
      ['wetland', '湿地庭園', 0.62, 0.74, 0.19, 0.1, 7],
    ],
    [
      ['carnivorous', '食虫植物'],
      ['fern', 'シダ'],
      ['succulent', '多肉植物'],
      ['orchid', 'ラン'],
      ['stoma', '気孔'],
    ],
    'flowering',
  ],
];

// Original Japanese summaries of verified source facts. Pending exhibits deliberately
// contain no factual claim or fake citation. The fictional stage never implies habitability.
const NASA = 'https://science.nasa.gov/';
const SPACE_FACTS = Object.freeze({
  saturn: [
    '土星の環は、大小さまざまな氷や岩石の粒子の集まりです。環ごとに公転する速さも異なります。',
    NASA + 'saturn/facts/',
  ],
  planet: [
    '太陽系には8個の惑星があります。冥王星などは準惑星に分類されています。',
    NASA + 'solar-system/planets/',
  ],
  moon: [
    '衛星は惑星の周りだけでなく、準惑星や小惑星の周りを回るものもあります。',
    NASA + 'solar-system/solar-system-facts/',
  ],
  asteroid: [
    '小惑星帯には、太陽系の初期に惑星になるまで集合しなかった物質が残っています。',
    NASA + 'solar-system/solar-system-facts/',
  ],
  sun: [
    '太陽は太陽系唯一の恒星です。その重力が惑星などを太陽系につなぎとめています。',
    NASA + 'sun/facts/',
  ],
});

const LINE_GROUPS = new Set([
  'drawer',
  'roof',
  'porthole',
  'stained-glass',
  'rooftop',
  'basket-a',
  'basket-b',
  'terrace',
  'avenue',
  'stream',
  'coast',
  'upper-path',
  'lower-path',
  'ledge',
  'gallery',
]);
const GRID_GROUPS = new Set([
  'cabin',
  'hold',
  'greenhouse',
  'deck',
  'warmhouse',
  'terraces',
  'lower-block',
  'upper-block',
  'tropical',
  'dry',
  'wetland',
]);

function groupAnchors([id, name, x, y, radiusX, radiusY, capacity]) {
  const layout = LINE_GROUPS.has(id) ? 'path' : GRID_GROUPS.has(id) ? 'terrace' : 'ring';
  const columns = Math.ceil(Math.sqrt(capacity));
  const rows = Math.ceil(capacity / columns);
  const anchors = Array.from({ length: capacity }, (_, index) => {
    const angle = (2 * Math.PI * index) / capacity;
    const progress = (2 * index) / (capacity - 1) - 1;
    const [offsetX, offsetY] =
      layout === 'path'
        ? [progress, progress * 0.65 + (index % 2 ? 0.15 : -0.15)]
        : layout === 'terrace'
          ? [
              2 * ((index % columns) / (columns - 1)) - 1,
              2 * (Math.floor(index / columns) / (rows - 1)) - 1,
            ]
          : [Math.cos(angle), Math.sin(angle)];
    return Object.freeze({
      id: id + ':' + (index + 1),
      groupId: id,
      x: Number((x + radiusX * offsetX).toFixed(5)),
      y: Number((y + radiusY * offsetY).toFixed(5)),
    });
  });
  return Object.freeze({ id, name, layout, anchors: Object.freeze(anchors) });
}

export const GROVE_THEMES = Object.freeze(
  THEME_ROWS.map(([id, name, referenceBiomeId, equipment, rows, exhibitRows, eventMotif]) => {
    const groups = Object.freeze(rows.map(groupAnchors));
    const exhibits = Object.freeze(
      exhibitRows.map(([exhibitId, title]) => {
        const fact = id === 'cosmos' ? SPACE_FACTS[exhibitId] : null;
        return Object.freeze({
          id: exhibitId,
          title,
          fact: fact ? fact[0] : null,
          source: fact ? Object.freeze({ publisher: 'NASA', url: fact[1] }) : null,
        });
      }),
    );
    return Object.freeze({
      id,
      name,
      referenceBiomeId,
      equipment,
      groups,
      exhibits,
      eventMotif,
      anchorCount: groups.reduce((sum, group) => sum + group.anchors.length, 0),
      fictionalStage: true,
    });
  }),
);

const themeById = new Map(GROVE_THEMES.map((theme) => [theme.id, theme]));

export function groveTheme(themeId) {
  return themeById.get(themeId) ?? null;
}

// Only consult existing individual species; never invent a reward or change its ID.
export function themeAnimalEquipment(themeId, speciesId) {
  const theme = groveTheme(themeId);
  const species = SPECIES.find((row) => row.id === speciesId);
  if (!theme || !species) return null;
  if (theme.equipment === 'space-helmet') return theme.equipment;
  if (theme.equipment === 'dive-helmet' && species.motion !== 'swim') return theme.equipment;
  return species.motion === 'walk' ? theme.equipment : null;
}

// Pure selection; the host must revalidate in its existing scoped transaction.
// No caller may treat this as a grant, planting write, or unlock check.
export function selectThemeAnchor(themeId, occupiedIds, requestedId = null) {
  const theme = groveTheme(themeId);
  if (!theme || !Array.isArray(occupiedIds)) return null;
  const anchors = theme.groups.flatMap((group) => group.anchors);
  const ids = new Set(anchors.map((anchor) => anchor.id));
  const occupied = new Set(occupiedIds);
  if (occupied.size !== occupiedIds.length || occupiedIds.some((id) => !ids.has(id))) return null;
  return (
    anchors.find(
      (anchor) => !occupied.has(anchor.id) && (requestedId === null || requestedId === anchor.id),
    ) ?? null
  );
}

// Unreviewed topics must not produce an educational card.
export function themeExhibitFact(themeId, exhibitId) {
  const exhibit = groveTheme(themeId)?.exhibits.find((row) => row.id === exhibitId);
  return exhibit?.fact && exhibit.source ? exhibit : null;
}

// Validate the reference links without conflating themes and legacy island ordering.
export function validThemeReferences() {
  return GROVE_THEMES.every((theme) => BIOMES.some((biome) => biome.id === theme.referenceBiomeId));
}
