import { REFERENCE_PHOTOS } from './grove-real-recipes.mjs';
import { KITCHEN_RECIPES } from './grove-kitchen-catalog.mjs';
import { FANTASY_RECIPES } from './grove-cuisine-catalog.mjs';

// Each row is a fixed 4×4 AI-generated culinary atlas in row-major order.
// Keep the explicit IDs stable if recipe catalog order changes.
const atlasIds = [
  [
    'grove-omurice',
    'grove-oyakodon',
    'grove-miso-soup',
    'grove-nikujaga',
    'grove-cucumber-vinegar',
    'grove-tomato-pasta',
    'grove-omelet',
    'grove-vegetable-soup',
    'grove-pork-ginger',
    'grove-fried-rice',
    'grove-pancake',
    'grove-fruit-yogurt',
    'grove-apple-compote',
    'grove-curry-rice',
    'grove-rabbit-stew',
    'grove-camel-curry',
  ],
  [
    'grove-duck-roast',
    'grove-gyudon',
    'grove-tonjiru',
    'grove-chestnut-rice',
    'grove-sesame-rice',
    'grove-yaki-onigiri',
    'grove-egg-roll',
    'grove-tofu-ginger',
    'grove-cabbage-sesame',
    'grove-potato-miso',
    'grove-kinpira',
    'grove-garlic-pasta',
    'grove-potato-mash',
    'grove-carrot-glaze',
    'grove-garlic-toast',
    'grove-french-toast',
  ],
  [
    'grove-tomato-salad',
    'grove-onion-soup',
    'grove-hash-potato',
    'grove-tomato-egg',
    'grove-cucumber-garlic',
    'grove-egg-soup',
    'grove-ginger-pork',
    'grove-tofu-chili',
    'grove-wakame-salad',
    'grove-ginger-congee',
    'grove-sponge-cake',
    'grove-banana-shake',
    'grove-baked-apple',
    'grove-milk-pudding',
    'grove-butter-cookie',
    'grove-banana-toast',
  ],
  [
    'original-sardine-salt',
    'original-tuna-steak',
    'original-sea-bream-soup',
    'original-shrimp-garlic',
    'original-scallop-butter',
    'original-squid-ginger',
    'original-maitake-butter',
    'original-shiitake-grill',
    'original-mushroom-udon',
    'original-bamboo-soy',
    'original-fuki-sesame',
    'original-spinach-walnut',
    'original-asparagus-butter',
    'original-walnut-yogurt',
    'original-pear-compote',
    'original-strawberry-jam',
  ],
  [
    'original-cucumber-pickle',
    'original-sesame-dressing',
    'original-lemon-dressing',
    'original-edamame-salad',
    'original-cheese-toast',
    'original-maple-milk',
    'original-lemon-tea',
    'original-cafe-au-lait',
    'original-almond-cookie',
    'original-cold-soba',
  ],
  [
    'original-garden-pumpkin',
    'original-garden-corn',
    'original-garden-broccoli',
    'original-garden-eggplant',
    'original-garden-paprika',
    'original-garden-okra',
    'original-garden-mash',
    'original-garden-lotus',
    'original-garden-avocado',
    'original-garden-zucchini',
    'original-garden-ribbon',
    'original-garden-cauliflower',
    'original-garden-banana',
    'original-garden-kiwi',
    'original-garden-orange',
    'original-garden-blueberry',
  ],
  [
    'original-orchard-radish',
    'original-orchard-tofu',
    'original-orchard-mango',
    'original-orchard-green_bean',
    'original-orchard-daikon',
    'original-orchard-yellow_pepper',
    'original-orchard-cherry',
    'original-orchard-pineapple',
  ],
  [
    'original-main-hamburg',
    'original-main-cutlet',
    'original-main-lemon',
    'original-main-pepper',
    'original-main-cream',
    'original-main-aji',
    'original-main-chili',
    'original-main-balls',
  ],
  [
    'original-supper-stew',
    'original-supper-gratin',
    'original-supper-gyoza',
    'original-supper-roll',
    'original-supper-cod',
    'original-supper-pork',
    'original-supper-skewer',
    'original-supper-stuffed',
  ],
  [
    'original-bistro-pizza',
    'original-bistro-lasagna',
    'original-bistro-risotto',
    'original-bistro-stroganoff',
    'original-bistro-lamb',
    'original-bistro-paella',
    'original-bistro-greek',
    'original-bistro-ratatouille',
  ],
  [
    'original-cafe-bagel',
    'original-cafe-blt',
    'original-cafe-quiche',
    'original-cafe-muffin',
    'original-cafe-granola',
    'original-cafe-waffle',
    'original-cafe-chowder',
    'original-cafe-pea',
  ],
];

const generated = new Map(
  atlasIds.flatMap((ids, atlas) =>
    ids.map((id, index) => [
      id,
      {
        image: 'assets/grove-kitchen/recipe-art-' + atlas + '.webp',
        column: index % 4,
        row: Math.floor(index / 4),
        generated: true,
      },
    ]),
  ),
);

export function recipeArtFor(id) {
  const reference = REFERENCE_PHOTOS[id];
  return reference
    ? { image: reference.image, generated: false, subject: reference.subject, reference }
    : generated.get(id);
}

export function gameRecipeArtFor(id) {
  const fantasy = FANTASY_RECIPES.find((recipe) => recipe.id === id);
  if (fantasy) {
    const tile = fantasy.illustrationTile;
    return tile == null
      ? { image: fantasy.illustration, generated: true, standalone: true }
      : {
          image: fantasy.illustration,
          column: tile % 4,
          row: Math.floor(tile / 4),
          generated: true,
        };
  }
  return recipeArtFor(KITCHEN_RECIPES.find((recipe) => recipe.gameRecipeId === id)?.id);
}

// The original reference photos retain their credits. Generated images are
// visual serving suggestions, never documentation of an actual cooking result.
export function renderRecipeImage(art, name) {
  if (!art) return null;
  const frame = document.createElement('span');
  frame.className = 'nx-recipe-image';
  if (art.generated) {
    const tile = document.createElement('span');
    tile.className = 'nx-recipe-generated';
    tile.setAttribute('role', 'img');
    tile.setAttribute('aria-label', '完成イメージ：' + name);
    tile.style.backgroundImage =
      'url("' + new URL('../../' + art.image, import.meta.url).href + '")';
    if (art.standalone) {
      tile.style.backgroundSize = '100% 100%';
      tile.style.backgroundPosition = 'center';
    } else {
      tile.style.backgroundPosition = (art.column * 100) / 3 + '% ' + (art.row * 100) / 3 + '%';
    }
    const label = document.createElement('small');
    label.className = 'nx-recipe-image-label';
    label.textContent = 'イメージ';
    frame.append(tile, label);
  } else {
    const image = document.createElement('img');
    image.className = 'nx-kitchen-photo';
    image.src = new URL('../../' + art.image, import.meta.url).href;
    image.alt = '参考実写：' + art.subject;
    image.loading = 'lazy';
    frame.append(image);
  }
  return frame;
}

export function renderRecipeCredit(art) {
  if (!art || art.generated) return null;
  const credit = document.createElement('small');
  credit.textContent = '参考実写：' + art.subject + ' ｜ ';
  const source = document.createElement('a');
  source.href = art.reference.sourceUrl;
  source.textContent = art.reference.author;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const license = document.createElement('a');
  license.href = art.reference.licenseUrl;
  license.textContent = art.reference.license;
  license.target = '_blank';
  license.rel = 'noopener noreferrer';
  credit.append(source, document.createTextNode(' ・ '), license);
  return credit;
}
