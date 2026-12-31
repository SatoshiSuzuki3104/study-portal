// Original fictional game catalog. HP/ATK and materials are game data, not biological facts.
// Tuple fields: species ID, name, base HP, ATK, motion, material name, food processing allowed.
const BIOME_ROWS = [
  [
    'meadow',
    '草原の島',
    [
      ['rabbit', 'ウサギ', 20, 3, 'walk', 'ウサギ毛'],
      ['sparrow', 'スズメ', 10, 2, 'fly', 'スズメの羽'],
      ['chicken', 'ニワトリ', 25, 4, 'walk', '鶏肉', true],
      ['cow', 'ウシ', 90, 12, 'walk', '牛肉', true],
      ['pig', 'ブタ', 60, 8, 'walk', '豚肉', true],
    ],
  ],
  [
    'desert',
    '砂漠の島',
    [
      ['fennec', 'フェネック', 35, 5, 'walk', '砂色の毛'],
      ['camel', 'ラクダ', 100, 10, 'walk', 'ラクダ毛'],
      ['sand-lizard', '砂トカゲ', 24, 4, 'walk', '砂トカゲの鱗'],
    ],
  ],
  [
    'ocean',
    '海上浮遊林',
    [
      ['gull', 'カモメ', 18, 4, 'fly', '海鳥の羽'],
      ['flying-fish', 'トビウオ', 23, 5, 'swim', '飛魚の輝き'],
      ['wave-cat', '波ネコ', 40, 7, 'walk', '波の髭'],
    ],
  ],
  [
    'abyss',
    '深海の島',
    [
      ['anglerfish', 'チョウチンアンコウ', 35, 6, 'swim', '灯のエッセンス'],
      ['glow-jelly', '発光クラゲ', 20, 3, 'swim', '深海の光'],
      ['abyss-whale', '深海クジラ', 160, 20, 'swim', '深海の歌'],
    ],
  ],
  [
    'volcano',
    '火山内部の島',
    [
      ['fire-lizard', '火トカゲ', 45, 9, 'walk', '火トカゲの鱗'],
      ['fire-bird', '炎の鳥', 60, 14, 'fly', '炎の羽'],
      ['lava-dragon', '溶岩竜', 180, 25, 'walk', '溶岩竜の鱗'],
    ],
  ],
  [
    'cherry',
    '桜の島',
    [
      ['white-eye', 'メジロ', 12, 2, 'fly', '花色の羽'],
      ['sakura-deer', '桜シカ', 55, 7, 'walk', '桜角のかけら'],
      ['petal-butterfly', '花びら蝶', 10, 1, 'fly', '花の鱗粉'],
    ],
  ],
  [
    'bamboo',
    '竹林の島',
    [
      ['panda', 'パンダ', 80, 8, 'walk', '竹の毛'],
      ['bamboo-owl', '竹フクロウ', 28, 5, 'fly', '竹フクロウの羽'],
      ['bamboo-mouse', '竹ネズミ', 16, 3, 'walk', '竹色の毛'],
    ],
  ],
  [
    'autumn',
    '紅葉の島',
    [
      ['squirrel', 'リス', 20, 3, 'walk', 'リスの毛'],
      ['deer', 'シカ', 55, 7, 'walk', 'シカ角のかけら'],
      ['maple-bird', '紅葉鳥', 22, 4, 'fly', '紅葉の羽'],
    ],
  ],
  [
    'rainforest',
    '雨林の島',
    [
      ['toucan', 'オオハシ', 30, 5, 'fly', '虹の羽'],
      ['tree-frog', 'アマガエル', 14, 2, 'walk', '雨林の雫'],
      ['rain-monkey', '雨猿', 45, 7, 'walk', '雨猿の毛'],
    ],
  ],
  [
    'oasis',
    'オアシスの島',
    [
      ['oasis-bird', 'オアシス鳥', 22, 3, 'fly', '水の羽'],
      ['date-beetle', 'デーツ甲虫', 15, 2, 'walk', '黄金の翅'],
      ['oasis-fox', '水鏡キツネ', 45, 7, 'walk', '水鏡の毛'],
    ],
  ],
  [
    'coral',
    '珊瑚の島',
    [
      ['butterflyfish', 'チョウチョウウオ', 18, 2, 'swim', '珊瑚の光'],
      ['seahorse', 'タツノオトシゴ', 15, 2, 'swim', '海馬の雫'],
      ['pearl-turtle', '真珠ガメ', 75, 9, 'swim', '真珠の貝殻'],
    ],
  ],
  [
    'vent',
    '海底火山の島',
    [
      ['vent-shrimp', '熱水域エビ', 12, 2, 'swim', '熱水の結晶'],
      ['chimney-crab', '煙突ガニ', 40, 6, 'walk', '黒鉱の殻'],
      ['thermal-eel', '熱水ウナギ', 55, 9, 'swim', '黒潮の鱗'],
    ],
  ],
  [
    'glacier',
    '氷河の島',
    [
      ['snow-rabbit', '雪ウサギ', 25, 3, 'walk', '雪の毛'],
      ['polar-bear', 'シロクマ', 120, 18, 'walk', '氷雪の毛'],
      ['ice-seal', '氷アザラシ', 65, 6, 'swim', '氷の雫'],
    ],
  ],
  [
    'spring',
    '温泉の島',
    [
      ['capybara', 'カピバラ', 65, 5, 'walk', '温泉の毛'],
      ['onsen-duck', 'アヒル', 25, 3, 'swim', 'アヒル肉', true],
      ['steam-frog', '湯けむりガエル', 18, 3, 'walk', '湯けむりの雫'],
    ],
  ],
  [
    'cloud',
    '雲海の島',
    [
      ['cloud-sheep', '雲ヒツジ', 50, 5, 'walk', '雲の羊毛'],
      ['mist-bird', '霧鳥', 22, 4, 'fly', '霧の羽'],
      ['cloud-dolphin', '雲イルカ', 80, 10, 'swim', '雲の雫'],
    ],
  ],
  [
    'sky',
    '空中浮遊島',
    [
      ['wing-cat', '翼ネコ', 45, 8, 'fly', '翼ネコの羽'],
      ['sky-fish', '空魚', 30, 4, 'swim', '空魚の鱗'],
      ['wind-horse', '風の馬', 85, 12, 'walk', '風のたてがみ'],
    ],
  ],
  [
    'thunder',
    '雷雲の島',
    [
      ['thunderbird', '雷鳥', 45, 9, 'fly', '雷の羽'],
      ['spark-spirit', '雷精', 38, 12, 'fly', '雷のエッセンス'],
      ['bolt-hare', '稲妻ウサギ', 35, 7, 'walk', '稲妻の毛'],
    ],
  ],
  [
    'star',
    '星の島',
    [
      ['star-bird', '星鳥', 45, 8, 'fly', '星の羽'],
      ['comet-fox', '彗星キツネ', 70, 12, 'walk', '彗星の尾'],
      ['nebula-whale', '星雲クジラ', 200, 24, 'swim', '星雲の歌'],
    ],
  ],
  [
    'moon',
    '月面の島',
    [
      ['moon-rabbit', '月ウサギ', 30, 4, 'walk', '月の毛'],
      ['moon-moth', '月蛾', 20, 3, 'fly', '月光の鱗粉'],
      ['crescent-cat', '三日月ネコ', 50, 8, 'walk', '月の髭'],
    ],
  ],
  [
    'sun',
    '太陽の島',
    [
      ['sun-bird', '日輪鳥', 65, 13, 'fly', '日輪の羽'],
      ['solar-lion', '太陽ライオン', 140, 20, 'walk', '太陽のたてがみ'],
      ['solar-bee', '陽光ミツバチ', 14, 2, 'fly', '陽光の蜜'],
    ],
  ],
  [
    'rainbow',
    '虹の島',
    [
      ['rainbow-butterfly', '虹蝶', 16, 2, 'fly', '虹の鱗粉'],
      ['rainbow-peacock', '虹孔雀', 45, 7, 'walk', '七色の羽'],
      ['prism-cat', 'プリズムネコ', 55, 9, 'walk', '七色の毛'],
    ],
  ],
  [
    'crystal',
    '水晶洞窟の島',
    [
      ['crystal-bat', '水晶コウモリ', 28, 5, 'fly', '水晶の翼片'],
      ['crystal-spider', '水晶グモ', 30, 6, 'walk', '水晶糸'],
      ['gem-mole', '宝石モグラ', 50, 8, 'walk', '宝石の毛'],
    ],
  ],
  [
    'fungus',
    '巨大キノコの島',
    [
      ['glow-bug', 'ヒカリムシ', 14, 2, 'fly', '胞子の光'],
      ['mushroom-snail', 'キノコカタツムリ', 32, 3, 'walk', 'キノコ殻'],
      ['spore-mouse', '胞子ネズミ', 24, 4, 'walk', '胞子毛'],
    ],
  ],
  [
    'salt',
    '塩湖の島',
    [
      ['flamingo', 'フラミンゴ', 40, 6, 'fly', '桃色の羽'],
      ['salt-sprite', '塩精', 25, 3, 'walk', '塩精の結晶'],
      ['salt-duck', '塩湖カモ', 28, 4, 'swim', '塩湖の羽'],
    ],
  ],
  [
    'candy',
    'お菓子の島',
    [
      ['candy-bird', 'キャンディ鳥', 22, 3, 'fly', '飴色の羽'],
      ['choco-bear', 'チョコクマ', 65, 9, 'walk', 'チョコの雫'],
      ['marshmallow-sheep', 'マシュマロヒツジ', 45, 5, 'walk', '甘い綿毛'],
    ],
  ],
  [
    'machine',
    '機械の島',
    [
      ['machine-bird', '機械鳥', 45, 9, 'fly', '歯車の羽'],
      ['clockwork-cat', 'ぜんまいネコ', 55, 10, 'walk', 'ぜんまい'],
      ['copper-beetle', '銅甲虫', 30, 5, 'walk', '銅の翅'],
    ],
  ],
  [
    'fossil',
    '化石の島',
    [
      ['ancient-lizard', '古代トカゲ', 75, 12, 'walk', '古代の鱗'],
      ['amber-insect', '琥珀ムシ', 20, 3, 'fly', '琥珀の翅'],
      ['fossil-bird', '化石鳥', 65, 11, 'fly', '古代の羽'],
    ],
  ],
  [
    'wetland',
    '沼地の島',
    [
      ['frog', 'カエル', 18, 3, 'walk', '沼の雫'],
      ['kingfisher', 'カワセミ', 25, 4, 'fly', '翡翠の羽'],
      ['lotus-fish', '蓮魚', 35, 5, 'swim', '蓮の鱗'],
    ],
  ],
  [
    'aurora',
    'オーロラの島',
    [
      ['aurora-fox', '極光キツネ', 70, 12, 'walk', '極光の毛'],
      ['aurora-owl', '極光フクロウ', 45, 8, 'fly', '極光の羽'],
      ['polar-spirit', '極光精', 60, 11, 'fly', '極光の雫'],
    ],
  ],
  [
    'dream',
    '夢の島',
    [
      ['dream-tapir', '夢バク', 80, 10, 'walk', '夢のエッセンス'],
      ['memory-bird', '記憶鳥', 48, 8, 'fly', '記憶の羽'],
      ['dream-dragon', '夢竜', 180, 25, 'fly', '夢竜の鱗'],
    ],
  ],
];

export const BIOMES = Object.freeze(
  BIOME_ROWS.map(([id, name, rows]) =>
    Object.freeze({
      id,
      name,
      speciesIds: Object.freeze(rows.map((row) => row[0])),
    }),
  ),
);

export const SPECIES = Object.freeze(
  BIOME_ROWS.flatMap(([biomeId, , rows]) =>
    rows.map(([id, name, maxHp, attack, motion, materialName, food = false], index) =>
      Object.freeze({
        id,
        name,
        biomeId,
        maxHp,
        attack,
        motion,
        materialId: 'animal-' + id,
        materialName,
        food,
        produceId: id === 'chicken' ? 'ingredient-egg' : id === 'cow' ? 'ingredient-milk' : null,
        protected: id === 'fennec',
        meatId: ['rabbit', 'camel'].includes(id) ? 'animal-' + id + '-meat' : null,
        weight: [60, 30, 10][index % 3],
      }),
    ),
  ),
);

export const VARIANTS = Object.freeze([
  Object.freeze({ id: 'normal', name: '通常色', color: null, weight: 80, statPercent: 100 }),
  Object.freeze({ id: 'pale', name: '白色', color: '#f3f0e5', weight: 9, statPercent: 105 }),
  Object.freeze({ id: 'dark', name: '黒色', color: '#34405b', weight: 6, statPercent: 105 }),
  Object.freeze({ id: 'gold', name: '金色', color: '#f1bf49', weight: 4, statPercent: 110 }),
  Object.freeze({ id: 'special', name: '環境特別色', color: null, weight: 1, statPercent: 115 }),
]);

// Distinct environmental appearance, applied only to the special variant.
const SPECIAL_COLORS = Object.freeze([
  '#78db91',
  '#f5c273',
  '#50b9db',
  '#62f8f5',
  '#ff7151',
  '#f99cbb',
  '#a4e45b',
  '#f29942',
  '#42be6b',
  '#62c6a9',
  '#ff8f9e',
  '#e36d3c',
  '#9ce7ff',
  '#f9bca8',
  '#e0e4fa',
  '#9bd6ff',
  '#c4a4ff',
  '#aaa8ff',
  '#ecedba',
  '#ffd454',
  '#ed8bca',
  '#c397f6',
  '#a2df6c',
  '#ffd2e2',
  '#f8a5cc',
  '#91b9c4',
  '#d5ad73',
  '#8bd0a9',
  '#62ffc3',
  '#c2a6e8',
]);

export function variantAppearance(biomeId, variantId) {
  const variant = VARIANTS.find((item) => item.id === variantId);
  const biomeIndex = BIOMES.findIndex((item) => item.id === biomeId);
  if (!variant || biomeIndex < 0) throw Error('色・島が不明です');
  return variant.id === 'special'
    ? { name: BIOMES[biomeIndex].name + '特別色', color: SPECIAL_COLORS[biomeIndex] }
    : { name: variant.name, color: variant.color };
}
