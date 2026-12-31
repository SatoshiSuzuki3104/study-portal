// Read-only view of sourced recipes and the existing game catalog. Game IDs,
// amounts and event contracts remain owned by grove-cuisine-catalog.
import { RECIPES, REAL_INGREDIENTS } from './grove-cuisine-catalog.mjs';
import { REAL_RECIPES, RECIPE_INGREDIENTS } from './grove-real-recipes.mjs';

export const KITCHEN_SERIES = Object.freeze([
  ['fish', '魚料理'],
  ['seafood', '貝・甲殻類料理'],
  ['beef', '牛肉料理'],
  ['pork', '豚肉料理'],
  ['chicken', '鶏肉料理'],
  ['game', 'ジビエ・その他肉料理'],
  ['egg', '卵料理'],
  ['mushroom', 'きのこ料理'],
  ['mountain', '山菜料理'],
  ['vegetable', '野菜料理'],
  ['fruit', '果実料理'],
  ['nut', '木の実料理'],
  ['rice', '米料理'],
  ['noodle', '麺料理'],
  ['bread', 'パン料理'],
  ['bean', '豆・大豆料理'],
  ['soup', '鍋・汁物料理'],
  ['dairy', '乳製品料理'],
  ['preserve', '保存食・加工食品'],
  ['sauce', '調味料・ソース'],
  ['drink', '飲み物'],
  ['dessert', '洋菓子'],
]);

// Explicit dish tags (multi-series, not inferred from incidental seasonings).
const seriesRows = {
  fish: ['recipe_001', 'recipe_002', 'recipe_008'],
  seafood: ['recipe_007'],
  beef: ['nikujaga', 'gyudon'],
  pork: ['recipe_018', 'pork-ginger', 'tonjiru', 'ginger-pork'],
  chicken: ['recipe_006', 'oyakodon', 'curry-rice'],
  game: ['recipe_009', 'recipe_010', 'rabbit-stew', 'camel-curry', 'duck-roast'],
  egg: ['recipe_017', 'omurice', 'omelet', 'fried-rice', 'egg-roll', 'tomato-egg', 'egg-soup'],
  mushroom: ['recipe_003', 'recipe_008', 'recipe_010'],
  mountain: ['recipe_004', 'recipe_005'],
  vegetable: [
    'recipe_015',
    'cucumber-vinegar',
    'vegetable-soup',
    'cabbage-sesame',
    'potato-miso',
    'kinpira',
    'potato-mash',
    'carrot-glaze',
    'tomato-salad',
    'onion-soup',
    'hash-potato',
    'cucumber-garlic',
    'wakame-salad',
  ],
  fruit: ['fruit-yogurt', 'apple-compote', 'banana-shake', 'baked-apple', 'banana-toast'],
  nut: ['chestnut-rice'],
  rice: [
    'recipe_012',
    'recipe_011',
    'recipe_002',
    'recipe_003',
    'recipe_004',
    'omurice',
    'oyakodon',
    'fried-rice',
    'curry-rice',
    'gyudon',
    'chestnut-rice',
    'sesame-rice',
    'yaki-onigiri',
    'ginger-congee',
  ],
  noodle: ['recipe_018', 'tomato-pasta', 'garlic-pasta'],
  bread: ['garlic-toast', 'french-toast', 'banana-toast'],
  bean: ['recipe_016', 'recipe_014', 'recipe_013', 'miso-soup', 'tofu-ginger', 'tofu-chili'],
  soup: [
    'recipe_010',
    'miso-soup',
    'vegetable-soup',
    'rabbit-stew',
    'camel-curry',
    'tonjiru',
    'potato-miso',
    'onion-soup',
    'egg-soup',
  ],
  dairy: ['recipe_017', 'fruit-yogurt', 'banana-shake', 'milk-pudding'],
  drink: ['banana-shake'],
  dessert: [
    'recipe_017',
    'recipe_016',
    'recipe_015',
    'pancake',
    'fruit-yogurt',
    'apple-compote',
    'french-toast',
    'sponge-cake',
    'baked-apple',
    'milk-pudding',
    'butter-cookie',
    'banana-toast',
  ],
  preserve: [],
  sauce: [],
};

const materials = new Map(REAL_INGREDIENTS.map((row) => [row.id, row]));
const materialIngredientId = (materialId) => 'grove-' + materialId;
const materialIngredients = Object.fromEntries(
  REAL_INGREDIENTS.map((row) => [
    materialIngredientId(row.id),
    { name: row.name, category: row.category, gameMaterialId: row.id },
  ]),
);

// These real-life ingredients have no game equivalent. Do not invent stock IDs.
const extraIngredients = {
  radish: ['ラディッシュ', '野菜'],
  mango: ['マンゴー', '果物'],
  green_bean: ['さやいんげん', '野菜'],
  yellow_pepper: ['黄パプリカ', '野菜'],
  cherry: ['さくらんぼ', '果物'],
  pineapple: ['パイナップル', '果物'],
  sardine: ['イワシ', '魚介'],
  tuna: ['マグロ', '魚介'],
  shrimp: ['むきエビ', '魚介'],
  scallop: ['ホタテ貝柱', '魚介'],
  squid: ['イカ', '魚介'],
  walnut: ['クルミ', '木の実'],
  almond: ['アーモンド', '木の実'],
  spinach: ['ホウレンソウ', '野菜'],
  maitake: ['マイタケ', 'きのこ'],
  asparagus: ['アスパラガス', '野菜'],
  strawberry: ['イチゴ', '果物'],
  pear: ['梨', '果物'],
  cheese: ['チーズ', '乳製品'],
  udon: ['うどん', '穀物'],
  soba: ['そば', '穀物'],
  green_tea: ['緑茶', '飲み物'],
  coffee: ['コーヒー', '飲み物'],
  maple: ['メープルシロップ', '蜜・樹液'],
  pumpkin: ['かぼちゃ', '野菜'],
  corn: ['とうもろこし', '野菜'],
  broccoli: ['ブロッコリー', '野菜'],
  eggplant: ['なす', '野菜'],
  paprika: ['赤パプリカ', '野菜'],
  okra: ['オクラ', '野菜'],
  lotus: ['れんこん', '野菜'],
  avocado: ['アボカド', '野菜'],
  zucchini: ['ズッキーニ', '野菜'],
  cauliflower: ['カリフラワー', '野菜'],
  kiwi: ['キウイ', '果物'],
  orange: ['オレンジ', '果物'],
  blueberry: ['ブルーベリー', '果物'],
};

export const KITCHEN_INGREDIENTS = Object.freeze({
  ...RECIPE_INGREDIENTS,
  ...materialIngredients,
  ...Object.fromEntries(
    Object.entries(extraIngredients).map(([id, [name, category]]) => [
      id,
      { name, category, gameMaterialId: null },
    ]),
  ),
});

function seriesFor(id) {
  return KITCHEN_SERIES.filter(([key]) => seriesRows[key].includes(id)).map(([key]) => key);
}

const gameRecipeIds = new Set(REAL_RECIPES.map((recipe) => recipe.gameRecipeId).filter(Boolean));

const fromGame = RECIPES.filter((recipe) => !gameRecipeIds.has(recipe.id)).map((recipe) => ({
  id: 'grove-' + recipe.id,
  name: recipe.name,
  category: recipe.category,
  series: seriesFor(recipe.id),
  method: null,
  yield: recipe.servings + '人分（目安）',
  minutes: null,
  equipment: [],
  ingredients: recipe.ingredients.map((row) => [
    materialIngredientId(row.materialId),
    row.amount,
    'required',
    null,
    null,
  ]),
  alternatives: {},
  summary: recipe.steps.join(' '),
  publisher: 'NEXUSオリジナル',
  sourceUrl: null,
  gameRecipeId: recipe.id,
}));

// Independent original home-cooking ideas, not copies of third-party recipes.
// Ingredient quantities are approximate for two servings. Use store-bought
// edible ingredients; a forest game item is never evidence of edibility.
const ownRows = [
  [
    'sardine-salt',
    'イワシの塩焼き',
    ['fish'],
    '焼く',
    [
      ['sardine', '2尾'],
      ['salt', '少々'],
      ['lemon', '1/4個'],
    ],
    '下処理済みのイワシに塩を振り、水気を拭く。グリルで両面を焼き、中まで火を通す。レモンを添える。',
  ],
  [
    'tuna-steak',
    'マグロの醤油ステーキ',
    ['fish'],
    '焼く',
    [
      ['tuna', '200g'],
      ['soy', '大さじ1'],
      ['ginger', '少々'],
      ['cooking_oil', '小さじ2'],
    ],
    '加熱用マグロを食べやすく切る。油を熱し、両面を焼いて中まで加熱する。生姜と醤油をからめる。',
  ],
  [
    'sea-bream-soup',
    '鯛とねぎの澄まし汁',
    ['fish', 'soup'],
    '煮る',
    [
      ['sea_bream_fillet', '150g'],
      ['long_onion', '1/3本'],
      ['dashi', '400ml'],
      ['salt', '少々'],
    ],
    '鯛を食べやすく切り、だしを温めて鯛とねぎを煮る。魚に火が通ったら塩で味を整える。骨に注意して盛り付ける。',
  ],
  [
    'shrimp-garlic',
    'エビのガーリック炒め',
    ['seafood'],
    '炒める',
    [
      ['shrimp', '180g'],
      ['garlic', '1片'],
      ['olive_oil', '大さじ1'],
      ['salt', '少々'],
    ],
    'エビの背わたを取り除いて水気を拭く。刻んだにんにくを油で温め、エビを加えて十分に加熱する。塩で調える。',
  ],
  [
    'scallop-butter',
    'ホタテのバター醤油焼き',
    ['seafood'],
    '焼く',
    [
      ['scallop', '6個'],
      ['butter', '10g'],
      ['soy', '小さじ2'],
    ],
    '貝柱の水気を拭く。バターを温め、貝柱を両面焼いて十分に加熱し、醤油を少量からめる。',
  ],
  [
    'squid-ginger',
    'イカの生姜炒め',
    ['seafood'],
    '炒める',
    [
      ['squid', '180g'],
      ['ginger', '小さじ1'],
      ['soy', '大さじ1'],
      ['cooking_oil', '小さじ2'],
    ],
    '下処理済みのイカを食べやすく切り、油で炒めて十分に加熱する。生姜と醤油を加えて仕上げる。',
  ],
  [
    'maitake-butter',
    '舞茸のバター炒め',
    ['mushroom'],
    '炒める',
    [
      ['maitake', '150g'],
      ['butter', '10g'],
      ['soy', '小さじ1'],
    ],
    '舞茸をほぐしてバターで炒め、中まで火を通す。醤油を鍋肌から加えて仕上げる。',
  ],
  [
    'shiitake-grill',
    'しいたけの香ばし焼き',
    ['mushroom'],
    '焼く',
    [
      ['shiitake', '6枚'],
      ['soy', '小さじ2'],
      ['cooking_oil', '小さじ1'],
    ],
    'しいたけの硬い石づきを取り、油を薄く引いたフライパンで両面を焼いて十分加熱する。醤油を少量添える。',
  ],
  [
    'mushroom-udon',
    'きのこうどん',
    ['mushroom', 'noodle', 'soup'],
    '煮る',
    [
      ['udon', '2玉'],
      ['shimeji', '100g'],
      ['enoki', '100g'],
      ['dashi', '500ml'],
      ['soy', '大さじ1'],
    ],
    'だしにほぐしたきのこを入れ、しっかり煮る。うどんを加えて温め、醤油で味を調える。',
  ],
  [
    'bamboo-soy',
    'たけのこの醤油焼き',
    ['mountain'],
    '焼く',
    [
      ['boiled_bamboo', '150g'],
      ['soy', '小さじ2'],
      ['mirin', '小さじ2'],
      ['cooking_oil', '小さじ2'],
    ],
    '市販の下ゆで済みたけのこの水気を拭き、薄切りにする。油で両面を焼き、醤油とみりんをからめる。',
  ],
  [
    'fuki-sesame',
    'ふきのごま和え',
    ['mountain'],
    '和える',
    [
      ['boiled_fuki', '150g'],
      ['grove-ingredient-sesame', '大さじ1'],
      ['soy', '小さじ2'],
      ['sugar', '小さじ1'],
    ],
    '市販の下処理済みふきを煮て火を通し、水気を切って冷ます。すりごま、醤油、砂糖で和える。',
  ],
  [
    'spinach-walnut',
    'ほうれん草のくるみ和え',
    ['vegetable', 'nut'],
    '和える',
    [
      ['spinach', '1束'],
      ['walnut', '20g'],
      ['soy', '小さじ2'],
      ['sugar', '小さじ1'],
    ],
    'ほうれん草をゆでて冷水に取り、水気を絞って切る。食用くるみを刻み、醤油と砂糖を混ぜて和える。',
  ],
  [
    'asparagus-butter',
    'アスパラのバター焼き',
    ['vegetable'],
    '焼く',
    [
      ['asparagus', '6本'],
      ['butter', '10g'],
      ['salt', '少々'],
    ],
    '根元の硬い部分を除き、食べやすく切る。フライパンでバターを温め、転がしながら火を通し、塩で調える。',
  ],
  [
    'walnut-yogurt',
    'くるみと果物のヨーグルト',
    ['nut', 'fruit', 'dairy'],
    '和える',
    [
      ['walnut', '20g'],
      ['grove-ingredient-apple', '1/2個'],
      ['grove-ingredient-yogurt', '200g'],
    ],
    'りんごを洗って芯を除き、小さく切る。食用くるみを刻み、ヨーグルトと合わせる。',
  ],
  [
    'pear-compote',
    '梨のコンポート',
    ['fruit', 'dessert'],
    '煮る',
    [
      ['pear', '1個'],
      ['sugar', '大さじ2'],
      ['water', '150ml'],
      ['lemon', '小さじ1'],
    ],
    '梨の皮と芯を除いて切り、水、砂糖、レモン汁で柔らかくなるまで煮る。粗熱が取れたら冷蔵する。',
  ],
  [
    'strawberry-jam',
    'いちごの小鍋ジャム',
    ['fruit', 'preserve'],
    '煮る',
    [
      ['strawberry', '150g'],
      ['sugar', '50g'],
      ['lemon', '小さじ2'],
    ],
    'いちごを洗ってへたを除き、砂糖とレモン汁を加えて小鍋で混ぜながら煮詰める。冷まして冷蔵し、早めに使う。常温保存用ではない。',
  ],
  [
    'cucumber-pickle',
    'きゅうりの即席酢漬け',
    ['vegetable', 'preserve'],
    '漬ける',
    [
      ['grove-ingredient-cucumber', '1本'],
      ['grove-ingredient-vinegar', '大さじ1'],
      ['sugar', '小さじ1'],
      ['salt', '少々'],
    ],
    '洗ったきゅうりを薄切りにして調味料と混ぜる。冷蔵庫で味をなじませ、早めに食べる。',
  ],
  [
    'sesame-dressing',
    'ごま醤油ドレッシング',
    ['sauce'],
    '混ぜる',
    [
      ['grove-ingredient-sesame', '大さじ1'],
      ['soy', '大さじ1'],
      ['grove-ingredient-vinegar', '大さじ1'],
      ['sesame_oil', '小さじ2'],
    ],
    'すりごまと醤油、酢をよく混ぜ、ごま油を加える。食べる直前に野菜へかける。',
  ],
  [
    'lemon-dressing',
    'レモンオイルソース',
    ['sauce'],
    '混ぜる',
    [
      ['lemon', '大さじ1分の果汁'],
      ['olive_oil', '大さじ2'],
      ['salt', '少々'],
      ['pepper', '少々'],
    ],
    'レモン果汁に塩と胡椒を混ぜ、オリーブ油を少しずつ加えながら混ぜる。使用直前に作る。',
  ],
  [
    'edamame-salad',
    '枝豆とトマトのサラダ',
    ['bean', 'vegetable'],
    '和える',
    [
      ['edamame', '正味80g'],
      ['grove-ingredient-tomato', '1個'],
      ['olive_oil', '小さじ2'],
      ['salt', '少々'],
    ],
    '枝豆を表示に従って加熱し、さやから出す。洗って切ったトマトと合わせ、油と塩で調える。',
  ],
  [
    'cheese-toast',
    'チーズトースト',
    ['dairy', 'bread'],
    '焼く',
    [
      ['grove-ingredient-bread', '2枚'],
      ['cheese', '40g'],
    ],
    '食パンにチーズをのせ、トースターでチーズが溶けるまで焼く。',
  ],
  [
    'maple-milk',
    'メープルミルク',
    ['drink', 'dairy'],
    '混ぜる',
    [
      ['grove-ingredient-milk', '300ml'],
      ['maple', '小さじ2'],
    ],
    '牛乳をカップに分け、メープルシロップをよく混ぜる。温かくする場合は沸騰させないよう加熱する。',
  ],
  [
    'lemon-tea',
    'レモン緑茶',
    ['drink'],
    'いれる',
    [
      ['green_tea', '2杯分'],
      ['water', '300ml'],
      ['lemon', '2枚'],
    ],
    '茶葉の表示に従って緑茶をいれ、洗って薄切りにしたレモンを添える。',
  ],
  [
    'cafe-au-lait',
    'カフェオレ',
    ['drink', 'dairy'],
    '混ぜる',
    [
      ['coffee', '180ml分'],
      ['grove-ingredient-milk', '180ml'],
    ],
    'コーヒーをいれ、温めた牛乳を合わせる。',
  ],
  [
    'almond-cookie',
    'アーモンドクッキー',
    ['nut', 'dessert'],
    '焼く',
    [
      ['grove-ingredient-flour', '80g'],
      ['almond', '25g'],
      ['butter', '50g'],
      ['sugar', '25g'],
    ],
    '柔らかいバターに砂糖、薄力粉、刻んだアーモンドを混ぜる。薄く成形し170℃のオーブンで焼き色がつくまで十分焼く。',
  ],
  [
    'cold-soba',
    '冷やしそば',
    ['noodle'],
    'ゆでる',
    [
      ['soba', '2人分'],
      ['dashi', '200ml'],
      ['soy', '大さじ2'],
      ['mirin', '大さじ1'],
      ['scallion', '適量'],
    ],
    'だし、醤油、みりんを加熱してつゆを作り、冷ます。そばを表示どおりゆでて冷水で締め、つゆとねぎを添える。',
  ],
  [
    'garden-pumpkin',
    'かぼちゃのポタージュ',
    ['soup', 'vegetable'],
    '煮る',
    [
      ['pumpkin', '200g'],
      ['grove-ingredient-milk', '200ml'],
      ['water', '150ml'],
      ['salt', '少々'],
    ],
    '皮と種を除いて薄切りにし、水で柔らかく煮る。つぶして牛乳を加え、弱火で温めて塩で調える。',
  ],
  [
    'garden-corn',
    'バターコーン',
    ['vegetable'],
    '炒める',
    [
      ['corn', '1本'],
      ['butter', '10g'],
      ['soy', '小さじ1'],
    ],
    '粒を包丁でそぎ、バターで火が通るまで炒める。鍋肌から醤油を回し入れる。',
  ],
  [
    'garden-broccoli',
    'ブロッコリーのごま和え',
    ['vegetable'],
    '和える',
    [
      ['broccoli', '150g'],
      ['grove-ingredient-sesame', '大さじ1'],
      ['soy', '小さじ2'],
      ['sugar', '小さじ1'],
    ],
    '小房に分けて塩なしでゆで、水気を切る。すったごまと醤油、砂糖で和える。',
  ],
  [
    'garden-eggplant',
    'なすの田楽',
    ['vegetable'],
    '焼く',
    [
      ['eggplant', '2本'],
      ['miso', '大さじ1'],
      ['mirin', '大さじ1'],
      ['sugar', '小さじ1'],
      ['cooking_oil', '大さじ1'],
    ],
    '縦半分のなすに格子状の切れ目を入れ、油で両面を焼く。みそとみりん、砂糖を小鍋で煮詰めて塗る。',
  ],
  [
    'garden-paprika',
    '赤パプリカのソテー',
    ['vegetable'],
    '炒める',
    [
      ['paprika', '2個'],
      ['olive_oil', '大さじ1'],
      ['garlic', '1片'],
      ['salt', '少々'],
    ],
    '種を除いて細切りにする。油と薄切りのにんにくを弱火にかけ、香りが立ったらパプリカを炒めて塩を振る。',
  ],
  [
    'garden-okra',
    'オクラのおかか和え',
    ['vegetable'],
    '和える',
    [
      ['okra', '10本'],
      ['grove-ingredient-bonito', '3g'],
      ['soy', '小さじ2'],
    ],
    'がくを削り、熱湯で約2分ゆでる。冷まして小口切りにし、かつお節と醤油をからめる。',
  ],
  [
    'garden-mash',
    'さつまいものミルクサラダ',
    ['vegetable', 'dairy'],
    'つぶす',
    [
      ['sweet_potato', '200g'],
      ['grove-ingredient-milk', '大さじ2'],
      ['butter', '10g'],
    ],
    'よく洗って皮付きのまま角切りにし、柔らかくゆでる。湯を切り、温かいうちにバターと牛乳を混ぜて粗くつぶす。',
  ],
  [
    'garden-lotus',
    'れんこんの煮物',
    ['vegetable'],
    '煮る',
    [
      ['lotus', '180g'],
      ['dashi', '150ml'],
      ['soy', '大さじ1'],
      ['mirin', '大さじ1'],
    ],
    '皮をむいて薄い輪切りにし、水にさらして水気を切る。だしと調味料で柔らかくなるまで煮る。',
  ],
  [
    'garden-avocado',
    'アボカドとトマトのサラダ',
    ['vegetable'],
    '和える',
    [
      ['avocado', '1個'],
      ['grove-ingredient-tomato', '1個'],
      ['lemon', '1/4個'],
      ['olive_oil', '小さじ2'],
      ['salt', '少々'],
    ],
    'アボカドの皮と種を除き、トマトとともに角切りにする。レモン汁、油、塩を合わせて軽く和える。',
  ],
  [
    'garden-zucchini',
    'ズッキーニのチーズ焼き',
    ['vegetable', 'dairy'],
    '焼く',
    [
      ['zucchini', '1本'],
      ['cheese', '40g'],
      ['olive_oil', '小さじ2'],
    ],
    '輪切りにして油をからめ、耐熱皿に並べる。チーズをのせ、200度に予熱したオーブンで約12分焼く。',
  ],
  [
    'garden-ribbon',
    'にんじんのレモンラペ',
    ['vegetable'],
    '和える',
    [
      ['carrot', '1本'],
      ['lemon', '1/2個'],
      ['olive_oil', '大さじ1'],
      ['salt', '少々'],
    ],
    '皮むき器で薄い帯状に削り、塩を振る。しんなりしたら水気を絞り、レモン汁と油で和える。',
  ],
  [
    'garden-cauliflower',
    'カリフラワーのガーリックロースト',
    ['vegetable'],
    '焼く',
    [
      ['cauliflower', '200g'],
      ['garlic', '1片'],
      ['olive_oil', '大さじ1'],
      ['salt', '少々'],
    ],
    '小房に分け、刻んだにんにく、油、塩をまぶす。200度に予熱したオーブンで約20分、途中で返して焼く。',
  ],
  [
    'garden-banana',
    'バナナのメープルヨーグルト',
    ['fruit', 'dairy', 'dessert'],
    '盛る',
    [
      ['grove-ingredient-banana', '1本'],
      ['grove-ingredient-yogurt', '200g'],
      ['maple', '小さじ2'],
    ],
    'ヨーグルトを器に分け、皮をむいたバナナを輪切りにして並べる。メープルシロップをかける。',
  ],
  [
    'garden-kiwi',
    'キウイヨーグルト',
    ['fruit', 'dairy', 'dessert'],
    '盛る',
    [
      ['kiwi', '2個'],
      ['grove-ingredient-yogurt', '200g'],
    ],
    'キウイの皮をむき、薄い輪切りにする。ヨーグルトを器に盛り、食べる直前に果肉を重ねて並べる。',
  ],
  [
    'garden-orange',
    'オレンジのシロップ煮',
    ['fruit', 'dessert'],
    '煮る',
    [
      ['orange', '2個'],
      ['sugar', '大さじ2'],
      ['water', '100ml'],
    ],
    '皮と薄皮を除く。水と砂糖を煮立て、果肉を入れて弱火で2分煮る。粗熱を取って冷蔵庫で冷やす。',
  ],
  [
    'garden-blueberry',
    'ブルーベリーの小鍋ジャム',
    ['fruit', 'preserve'],
    '煮る',
    [
      ['blueberry', '150g'],
      ['sugar', '45g'],
      ['lemon', '1/4個'],
    ],
    '洗った生の実に砂糖をまぶす。果汁が出たらレモン汁を加え、混ぜながら弱火でとろみがつくまで煮る。清潔な器で冷蔵し早めに食べ切る。',
  ],
  [
    'orchard-radish',
    'ラディッシュときゅうりのサラダ',
    ['vegetable'],
    '和える',
    [
      ['radish', '5個'],
      ['grove-ingredient-cucumber', '1本'],
      ['lemon', '1/4個'],
      ['olive_oil', '小さじ2'],
      ['salt', '少々'],
    ],
    'よく洗った野菜を薄い輪切りにして塩を振る。水気を切り、搾ったレモン汁と油で和える。',
  ],
  [
    'orchard-tofu',
    'こんがり豆腐ステーキ',
    ['bean'],
    '焼く',
    [
      ['tofu', '木綿1丁'],
      ['grove-ingredient-starch', '大さじ2'],
      ['cooking_oil', '大さじ1'],
      ['soy', '大さじ1'],
      ['mirin', '大さじ1'],
    ],
    '水切りした豆腐を厚く切り、片栗粉を薄くまぶす。油で両面を焼き、醤油とみりんを加えて煮からめる。',
  ],
  [
    'orchard-mango',
    'マンゴーヨーグルト',
    ['fruit', 'dessert', 'dairy'],
    '盛る',
    [
      ['mango', '1個'],
      ['grove-ingredient-yogurt', '200g'],
    ],
    'マンゴーの皮と種を取り、果肉を角切りにする。半量をつぶしてヨーグルトに混ぜ、残りをのせる。',
  ],
  [
    'orchard-green_bean',
    'いんげんのごま炒め',
    ['vegetable', 'bean'],
    '炒める',
    [
      ['green_bean', '150g'],
      ['grove-ingredient-sesame', '大さじ1'],
      ['sesame_oil', '小さじ2'],
      ['soy', '小さじ2'],
    ],
    'いんげんの筋を取り、柔らかくなるまでゆでる。水を切ってごま油で炒め、醤油とすりごまをからめる。',
  ],
  [
    'orchard-daikon',
    '大根のだし煮',
    ['vegetable'],
    '煮る',
    [
      ['daikon', '400g'],
      ['dashi', '400ml'],
      ['light_soy', '大さじ1'],
      ['mirin', '大さじ1'],
      ['scallion', '少々'],
    ],
    '皮をむき厚さ2cmに切って下ゆでする。だしと調味料を加え、箸がすっと通るまで煮て刻みねぎを散らす。',
  ],
  [
    'orchard-yellow_pepper',
    '二色パプリカのきんぴら',
    ['vegetable'],
    '炒める',
    [
      ['yellow_pepper', '1個'],
      ['paprika', '1個'],
      ['sesame_oil', '小さじ2'],
      ['soy', '小さじ2'],
      ['mirin', '小さじ2'],
    ],
    'パプリカを縦に切って種を除き、細い帯に切る。ごま油で炒めて醤油とみりんを加え、汁気を飛ばす。',
  ],
  [
    'orchard-cherry',
    'さくらんぼのコンポート',
    ['fruit', 'dessert', 'preserve'],
    '煮る',
    [
      ['cherry', '200g'],
      ['sugar', '40g'],
      ['water', '60ml'],
      ['lemon', '1/4個'],
    ],
    '軸と種を除いた実を砂糖と水で静かに煮る。実が柔らかくなったらレモン汁を加え、粗熱を取って冷蔵する。',
  ],
  [
    'orchard-pineapple',
    '焼きパインのカラメル風味',
    ['fruit', 'dessert'],
    '焼く',
    [
      ['pineapple', '正味200g'],
      ['sugar', '大さじ1'],
      ['butter', '10g'],
    ],
    '芯と皮を取り除いた果肉をくし形に切る。バターで両面を焼き、砂糖を振って薄く色づくまで加熱する。',
  ],
];

const originalRecipes = ownRows.map(([id, name, series, method, rows, summary]) => ({
  id: 'original-' + id,
  name,
  category: KITCHEN_SERIES.find(([key]) => key === series[0])[1],
  series,
  method,
  yield: '2人分（目安）',
  minutes: null,
  equipment: [],
  ingredients: rows.map(([key, amount]) => [key, amount, 'required', null, null]),
  alternatives: {},
  summary,
  publisher: 'NEXUSオリジナル',
  sourceUrl: null,
  gameRecipeId: null,
}));

export const KITCHEN_RECIPES = Object.freeze([
  ...REAL_RECIPES.map((recipe) => ({ ...recipe, series: seriesFor(recipe.id) })),
  ...fromGame,
  ...originalRecipes,
]);

export function kitchenIngredientKey(id) {
  return KITCHEN_INGREDIENTS[id]?.gameMaterialId ?? id;
}

// Group by the real type of food, not the fantasy tree that drops it.
const forestGroups = {
  fruit: ['果物', 'ingredient-apple', 'ingredient-banana'],
  nut: ['木の実', '種実', 'tree-material-chestnut', 'ingredient-sesame'],
  mushroom: ['きのこ'],
  mountain: ['ingredient-bamboo-shoot', 'boiled_fuki'],
  spice: [
    '香味野菜',
    '香辛料',
    'ingredient-sansho',
    'ingredient-yuzu-pepper',
    'ingredient-cinnamon',
    'ingredient-vanilla',
    'ingredient-garlic',
    'ingredient-ginger',
    'ingredient-chili',
    'ingredient-pepper',
    'ingredient-mustard',
  ],
  sap: ['蜜・樹液', 'ingredient-honey', 'ingredient-olive-oil'],
  fish: ['魚介'],
  animal: [
    '肉',
    '乳製品',
    'ingredient-egg',
    'ingredient-milk',
    'ingredient-yogurt',
    'ingredient-butter',
  ],
  grain: ['穀物', 'ingredient-rice', 'ingredient-flour', 'ingredient-pasta', 'ingredient-bread'],
  vegetable: ['野菜', '豆', '海藻', '加工野菜', '加工品', 'food'],
};

export const KITCHEN_INGREDIENT_GROUPS = Object.freeze([
  ['fruit', '果樹の恵み'],
  ['nut', '木の実・種子'],
  ['mushroom', 'きのこの恵み'],
  ['mountain', '山菜の恵み'],
  ['spice', '香草・香辛料'],
  ['sap', '蜜・樹液・植物油'],
  ['fish', '魚介類'],
  ['animal', '動物由来・卵・乳製品'],
  ['grain', '米・穀物・麺'],
  ['vegetable', '野菜・豆・海藻'],
  ['other', '調味料・その他'],
]);

function ingredientGroup(id, ingredient) {
  const key = kitchenIngredientKey(id);
  if (key.startsWith('animal-')) return 'animal';
  for (const [group, keys] of Object.entries(forestGroups)) {
    if (keys.includes(key) || keys.includes(ingredient.category)) return group;
  }
  if (ingredient.category === 'staple') return 'grain';
  return 'other';
}

export const KITCHEN_LOOKUP = Object.freeze(
  [
    ...new Map(
      KITCHEN_RECIPES.flatMap((recipe) =>
        recipe.ingredients.map(([id]) => {
          const ingredient = KITCHEN_INGREDIENTS[id];
          const key = kitchenIngredientKey(id);
          return [
            key,
            {
              key,
              name: materials.get(key)?.name ?? ingredient.name,
              group: ingredientGroup(id, ingredient),
              gameMaterialId: ingredient.gameMaterialId,
            },
          ];
        }),
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, 'ja')),
);

export function filterKitchenRecipes({ series = '', ingredient = '', wanted = null } = {}) {
  return KITCHEN_RECIPES.filter(
    (recipe) =>
      (!series || recipe.series.includes(series)) &&
      (!ingredient || recipe.ingredients.some(([id]) => kitchenIngredientKey(id) === ingredient)) &&
      (!wanted || wanted.has(recipe.id)),
  );
}
