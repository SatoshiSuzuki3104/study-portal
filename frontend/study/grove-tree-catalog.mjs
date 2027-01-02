// Fictional grove data. The star patterns are stylized game decorations, not sky maps.
import { BIOMES } from './grove-catalog.mjs';
import { PANTRY_TREES } from './grove-cuisine-catalog.mjs';

const NATIVE_TREES = [
  ['oak', '大樫', 'どんぐり'],
  ['desert-palm', '砂糖椰子', 'デーツ'],
  ['wave-tree', '波の木', '波の実'],
  ['glow-tree', '深海発光樹', '青光の実'],
  ['lava-tree', '溶岩樹', '火炎唐辛子'],
  ['cherry-tree', '八重桜', '桜蜜'],
  ['bamboo-tree', '瑠璃竹', '竹の露'],
  ['maple', '赤楓', '紅葉蜜'],
  ['cacao', '野生カカオ樹', '野生カカオ'],
  ['oasis-palm', '水晶ナツメヤシ', '黄金果実'],
  ['coral-tree', '珊瑚樹', '珊瑚糖'],
  ['chimney-tree', '煙突樹', '熱水鉱石'],
  ['ice-tree', '氷晶樹', '氷蜜'],
  ['steam-tree', '湯けむり樹', '湯の実'],
  ['cloud-tree', '雲綿樹', '雲綿糖'],
  ['wind-tree', '風翼樹', '天空の雫'],
  ['thunder-tree', '雷の木', '雷の実'],
  ['galaxy-tree', '銀河樹', '銀河蜜'],
  ['moon-tree', '月光樹', '月光蜜'],
  ['sun-tree', '日輪樹', '太陽果'],
  ['rainbow-tree', '七色樹', '虹糖'],
  ['crystal-tree', '紫晶樹', '晶蜜'],
  ['mushroom-tree', '傘樹', '幻キノコ'],
  ['salt-tree', '岩塩樹', '桃色塩'],
  ['candy-tree', '飴樹', 'キャラメル'],
  ['gear-tree', '歯車樹', '歯車'],
  ['amber-tree', '琥珀樹', '琥珀'],
  ['lotus-tree', '蓮樹', '蓮の実'],
  ['aurora-tree', '極光樹', '極光蜜'],
  ['dream-tree', '夢の木', '記憶果実'],
];

const SEASONAL_TREES = [
  ['spring-bamboo', '春竹', 'たけのこ', 'spring'],
  ['plum', '梅', '梅の実', 'spring'],
  ['lemon', 'レモン', 'レモン', 'summer'],
  ['mango', 'マンゴー', 'マンゴー', 'summer'],
  ['chestnut', '栗', '栗', 'autumn'],
  ['persimmon', '柿', '柿', 'autumn'],
  ['winter-orange', 'ミカン', 'ミカン', 'winter'],
  ['snow-tree', '雪の木', '雪蜜', 'winter'],
];

const CELESTIAL_TREES = [
  ['star-tree', '星の木', '星糖', 'rare'],
  ['meteor-tree', '流れ星の木', '流星のかけら', 'rare'],
  ['nebula-tree', '星雲樹', '星雲の雫', 'legendary'],
  ['first-star-tree', '一等星の木', '一等星光', 'legendary'],
  ['binary-tree', '二重星の木', '二重星光', 'legendary'],
  ['constellation-seed', '星座の苗木', '星座の雫', 'mythic'],
  ['constellation-i', '星座の木 I', '星座の雫 I', 'mythic'],
  ['constellation-ii', '星座の木 II', '星座の雫 II', 'mythic'],
  ['constellation-iii', '星座の木 III', '星座の雫 III', 'mythic'],
  ['constellation-iv', '星座の木 IV', '星座の雫 IV', 'mythic'],
  ['grand-cherry', '大桜', '大桜の花蜜', 'rare'],
  ['gold-bamboo', '黄金竹', '黄金の竹露', 'rare'],
  ['spice-tree', 'スパイスの木', '香りの実', 'rare'],
  ['honey-apple', '蜜りんご樹', '蜜りんご', 'rare'],
  ['snow-star', '星雪樹', '星雪の雫', 'rare'],
  ['moon-orbit', '月星樹', '月星の雫', 'rare'],
  ['maple-sun', '陽だまり楓', '琥珀色の樹液', 'rare'],
  ['constellation-v', '星座の木 V', '星座の雫 V', 'mythic'],
];

export const TREE_SPECIES = Object.freeze([
  ...NATIVE_TREES.map(([id, name, materialName], index) =>
    Object.freeze({
      id,
      name,
      materialName,
      materialId: 'tree-material-' + id,
      biomeId: BIOMES[index].id,
      rarity: 'common',
    }),
  ),
  ...SEASONAL_TREES.map(([id, name, materialName, season]) =>
    Object.freeze({
      id,
      name,
      materialName,
      materialId: id === 'spring-bamboo' ? 'ingredient-bamboo-shoot' : 'tree-material-' + id,
      season,
      rarity: 'common',
    }),
  ),
  ...PANTRY_TREES,
  ...CELESTIAL_TREES.map(([id, name, materialName, rarity]) =>
    Object.freeze({ id, name, materialName, materialId: 'tree-material-' + id, rarity }),
  ),
]);

export const CELESTIAL_FUSIONS = Object.freeze(
  [
    ['cherry-tree', 'cherry-tree', 'grand-cherry'],
    ['bamboo-tree', 'bamboo-tree', 'gold-bamboo'],
    ['pantry-salt', 'pantry-pepper', 'spice-tree'],
    ['pantry-apple', 'pantry-honey', 'honey-apple'],
    ['snow-tree', 'star-tree', 'snow-star'],
    ['moon-tree', 'star-tree', 'moon-orbit'],
    ['maple', 'sun-tree', 'maple-sun'],
    ['star-tree', 'meteor-tree', 'first-star-tree'],
    ['first-star-tree', 'first-star-tree', 'binary-tree'],
    ['binary-tree', 'nebula-tree', 'constellation-seed'],
    ['constellation-seed', 'constellation-seed', 'constellation-i'],
    ['constellation-i', 'constellation-i', 'constellation-ii'],
    ['constellation-ii', 'constellation-ii', 'constellation-iii'],
    ['constellation-iii', 'constellation-iii', 'constellation-iv'],
    ['constellation-iv', 'constellation-iv', 'constellation-v'],
  ].map((row) => Object.freeze(row)),
);

// Each pattern is an original simplified normalized drawing, not a positional
// astronomical atlas. Star groups and constellations are separately classified.
const CONSTELLATION_ROWS = [
  [
    'aries',
    'おひつじ座',
    [
      [12, 65],
      [35, 40],
      [65, 34],
      [82, 52],
    ],
  ],
  [
    'taurus',
    'おうし座',
    [
      [10, 20],
      [40, 50],
      [58, 74],
      [40, 50],
      [68, 21],
      [90, 12],
    ],
  ],
  [
    'gemini',
    'ふたご座',
    [
      [18, 15],
      [25, 46],
      [15, 86],
      [25, 46],
      [72, 47],
      [82, 13],
      [72, 47],
      [87, 85],
    ],
  ],
  [
    'cancer',
    'かに座',
    [
      [15, 20],
      [49, 48],
      [85, 23],
      [49, 48],
      [48, 87],
    ],
  ],
  [
    'leo',
    'しし座',
    [
      [10, 76],
      [42, 65],
      [62, 38],
      [79, 15],
      [91, 33],
      [76, 48],
      [62, 38],
      [86, 82],
      [42, 65],
    ],
  ],
  [
    'virgo',
    'おとめ座',
    [
      [16, 13],
      [43, 38],
      [65, 47],
      [84, 29],
      [65, 47],
      [56, 80],
      [28, 91],
    ],
  ],
  [
    'libra',
    'てんびん座',
    [
      [18, 20],
      [83, 22],
      [70, 75],
      [32, 76],
      [18, 20],
    ],
  ],
  [
    'scorpius',
    'さそり座',
    [
      [12, 12],
      [36, 32],
      [56, 49],
      [68, 72],
      [58, 88],
      [33, 84],
      [30, 70],
    ],
  ],
  [
    'sagittarius',
    'いて座',
    [
      [10, 58],
      [37, 25],
      [62, 54],
      [92, 32],
      [62, 54],
      [53, 88],
      [10, 58],
    ],
  ],
  [
    'capricornus',
    'やぎ座',
    [
      [10, 20],
      [31, 73],
      [69, 80],
      [91, 25],
      [52, 36],
      [10, 20],
    ],
  ],
  [
    'aquarius',
    'みずがめ座',
    [
      [10, 24],
      [31, 41],
      [49, 23],
      [62, 50],
      [84, 34],
      [89, 69],
      [65, 88],
    ],
  ],
  [
    'pisces',
    'うお座',
    [
      [10, 16],
      [36, 32],
      [48, 82],
      [62, 51],
      [78, 22],
      [91, 34],
      [78, 22],
    ],
  ],
  [
    'orion',
    'オリオン座',
    [
      [19, 15],
      [42, 45],
      [58, 48],
      [81, 15],
      [58, 48],
      [72, 89],
      [27, 89],
      [42, 45],
    ],
  ],
  [
    'cassiopeia',
    'カシオペヤ座',
    [
      [10, 23],
      [29, 76],
      [51, 28],
      [72, 77],
      [90, 29],
    ],
  ],
  [
    'big-dipper',
    '北斗七星',
    [
      [10, 21],
      [29, 35],
      [46, 50],
      [60, 34],
      [88, 27],
      [88, 71],
      [60, 74],
      [46, 50],
    ],
    'asterism',
  ],
];

export const CELESTIAL_PATTERNS = Object.freeze(
  CONSTELLATION_ROWS.map(([id, name, points, kind = 'constellation']) =>
    Object.freeze({
      id,
      name,
      kind,
      points: Object.freeze(points.map((point) => Object.freeze(point))),
      weight: 1,
    }),
  ),
);

export function seasonForMonth(month) {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw Error('月が不正です');
  return [
    'winter',
    'winter',
    'spring',
    'spring',
    'spring',
    'summer',
    'summer',
    'summer',
    'autumn',
    'autumn',
    'autumn',
    'winter',
  ][month - 1];
}

// Keep all ingredients obtainable in every world, with two local specialties.
const specialties = {
  meadow: ['rice', 'tomato'],
  desert: ['curry', 'cinnamon'],
  ocean: ['kombu', 'bonito'],
  abyss: ['wakame', 'dashi'],
  volcano: ['chili', 'garlic'],
  cherry: ['honey', 'apple'],
  bamboo: ['bamboo-shoot', 'soy'],
  autumn: ['potato', 'carrot'],
  rainforest: ['banana', 'pepper'],
  oasis: ['water', 'cucumber'],
  coral: ['wakame', 'salt'],
  vent: ['ginger', 'yuzu-pepper'],
  glacier: ['milk', 'yogurt'],
  spring: ['egg', 'miso'],
  cloud: ['flour', 'milk'],
  sky: ['bread', 'butter'],
  thunder: ['mustard', 'sansho'],
  star: ['vanilla', 'honey'],
  moon: ['egg', 'flour'],
  sun: ['tomato', 'olive-oil'],
  rainbow: ['apple', 'banana'],
  crystal: ['salt', 'sugar'],
  fungus: ['butter', 'garlic'],
  salt: ['salt', 'vinegar'],
  candy: ['sugar', 'vanilla'],
  machine: ['oil', 'pasta'],
  fossil: ['potato', 'onion'],
  wetland: ['rice', 'tofu'],
  aurora: ['milk', 'butter'],
  dream: ['honey', 'cinnamon'],
};
export function localCrops(id) {
  return PANTRY_TREES.filter((tree) => specialties[id]?.includes(tree.id.slice('pantry-'.length)));
}
// A new grassland reward should form a harvest garden, not nine identical
// oaks per 25 plots. This only affects future draws; stored species/material IDs
// are never changed. Existing rare rates, season boundaries, and other biomes stay intact.
const MEADOW_CROP_WEIGHTS = Object.freeze({
  rice: 80,
  tomato: 80,
  flour: 90,
  apple: 90,
  potato: 60,
  carrot: 55,
  cabbage: 60,
  cucumber: 35,
  onion: 30,
  honey: 35,
  water: 20,
  egg: 20,
  pepper: 15,
  curry: 15,
  sesame: 15,
  milk: 15,
});
export function treeCandidates(biomeId, season) {
  const native = TREE_SPECIES.find((tree) => tree.biomeId === biomeId);
  const seasonal = TREE_SPECIES.filter((tree) => tree.season === season);
  if (!native || !seasonal.length) throw Error('島または季節が不正です');
  const cosmic = ['star', 'moon', 'sky', 'sun'].includes(biomeId);
  // Totals remain 1000. Mythic seed is 1/1000 for every biome, including cosmic.
  const celestialWeights = cosmic ? [60, 40, 20, 1] : [14, 8, 2, 1];
  const preferred = localCrops(biomeId);
  const others = PANTRY_TREES.filter((tree) => !preferred.includes(tree));
  const pool = [
    { ...native, weight: cosmic ? 254 : 350 },
    ...preferred.map((tree) => ({ ...tree, weight: 80 })),
    ...others.map((tree, i) => ({
      ...tree,
      weight: Math.floor(240 / others.length) + (i < 240 % others.length ? 1 : 0),
    })),
    ...seasonal.map((tree) => ({ ...tree, weight: 225 / seasonal.length })),
  ];
  if (biomeId === 'meadow') {
    const unlisted = PANTRY_TREES.filter(
      (tree) => !Object.hasOwn(MEADOW_CROP_WEIGHTS, tree.id.slice(7)),
    );
    const remaining =
      765 - Object.values(MEADOW_CROP_WEIGHTS).reduce((total, weight) => total + weight, 0);
    for (const row of pool) {
      if (row.biomeId) row.weight = 95;
      else if (row.season) row.weight = 115 / seasonal.length;
      else if (row.id.startsWith('pantry-')) {
        const index = unlisted.findIndex((tree) => tree.id === row.id);
        row.weight =
          MEADOW_CROP_WEIGHTS[row.id.slice(7)] ??
          Math.floor(remaining / unlisted.length) + (index < remaining % unlisted.length ? 1 : 0);
      }
    }
  }
  for (const [index, id] of [
    'star-tree',
    'meteor-tree',
    'nebula-tree',
    'constellation-seed',
  ].entries()) {
    pool.push({ ...TREE_SPECIES.find((tree) => tree.id === id), weight: celestialWeights[index] });
  }
  return pool;
}
