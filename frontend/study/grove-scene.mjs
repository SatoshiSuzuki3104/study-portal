import { splitPainting, skyWindows } from './grove-depth.mjs';
export { skyWindows };
import { animateLandscape, backOrigins, repairedArt, reflections } from './grove-landmarks.mjs';
// The planting order is shared with the timer forest.
import { REAL_INGREDIENTS, RECIPES } from './grove-cuisine-catalog.mjs';
import {
  TREE_SPECIES,
  localCrops,
  CELESTIAL_FUSIONS,
  seasonForMonth,
} from './grove-tree-catalog.mjs';
import { SPECIES, variantAppearance } from './grove-catalog.mjs';
import {
  MINIMUM_FOOD_POPULATION,
  MATERIAL_COLLECTION_STEP,
  treeGrowth,
  GROWTH_STAGES,
} from './grove-ecosystem.mjs';
import { jstDate } from './roadmap-core.mjs';
import {
  meadowArtFor,
  meadowArtGeometry,
  meadowImage,
  loadMeadowArt,
  paintMeadowArt,
  paintMeadowThumbnail,
  loadMeadowAnimals,
  drawMeadowAnimal,
} from './grove-meadow-art.mjs';
import {
  naturalPlantingSite,
  rootClearance,
  meadowPlantFootprint,
  meadowCell,
  meadowPosition,
  planMeadowLayout,
} from './grove-planting.mjs';

const W = 1200;
const H = 800;
const SCALE = 3.62;

// One original transparent atlas, used by four existing food IDs. It is
// loaded only in the meadow pilot. Never change records, yields or credits.
const CROP_ROWS = Object.freeze({
  'pantry-tomato': 0,
  'pantry-rice': 1,
  'pantry-flour': 2,
  'pantry-carrot': 3,
});
const CROP_FRAME_WIDTH = 208;
const CROP_FRAME_HEIGHT = 176;
let cropAtlas;
let cropAtlasRequest;

export function cropVisualRow(biomeId, speciesId) {
  return biomeId === 'meadow' && Object.hasOwn(CROP_ROWS, speciesId) ? CROP_ROWS[speciesId] : null;
}

// These are strictly visual phases. Harvest eligibility continues to come
// exclusively from the existing transaction, not a wall-clock animation.
export function cropVisualFrame(ageMs, harvestAgeMs = null) {
  if (Number.isFinite(harvestAgeMs) && harvestAgeMs >= 0 && harvestAgeMs < 3600) {
    if (harvestAgeMs < 1100) return 4;
    if (harvestAgeMs < 2350) return 1;
    return 2;
  }
  return Number.isFinite(ageMs) ? Math.min(3, Math.floor(Math.max(0, ageMs) / 1500)) : 3;
}

// The first release reuses the existing four pre-harvest art frames. With
// additional art, each of the six biological stages can have its own frame.
export function cropFrameForGrowth(stage, regrowing = false) {
  return (regrowing ? [4, 4, 4, 2, 2, 3] : [0, 0, 1, 2, 2, 3])[stage] ?? 3;
}
function growthLabel(growth) {
  return growth.mature
    ? '成熟'
    : (growth.regrowing && growth.stage < 3 ? '再生育' : GROWTH_STAGES[growth.stage]) +
        '・あと学習 ' +
        Math.ceil(growth.remainingMs / 60000) +
        '分';
}

function loadCropAtlas() {
  if (cropAtlas) return Promise.resolve(cropAtlas);
  if (cropAtlasRequest) return cropAtlasRequest;
  cropAtlasRequest = new Promise((resolve) => {
    const image = new Image();
    const timeout = setTimeout(() => finish(false), 4500);
    function finish(ok) {
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      if (ok && image.naturalWidth === 1040 && image.naturalHeight === 704) cropAtlas = image;
      resolve(cropAtlas ?? null);
    }
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = new URL('../../assets/grove-worlds/crops.webp', import.meta.url).href;
  }).finally(() => {
    cropAtlasRequest = null;
  });
  return cropAtlasRequest;
}

function drawCropFrame(ctx, atlas, row, frame, width, height) {
  ctx.drawImage(
    atlas,
    frame * CROP_FRAME_WIDTH,
    row * CROP_FRAME_HEIGHT,
    CROP_FRAME_WIDTH,
    CROP_FRAME_HEIGHT,
    -width / 2,
    -height,
    width,
    height,
  );
}

// Bending increases toward the leaf tips; the root stays at the saved
// terrain anchor. Use the original scene's frame loop, no extra timers.
function drawCropWind(ctx, sprite, wind) {
  for (let y = 0; y < 208; y += 26) {
    const h = Math.min(27, 208 - y);
    const shift = wind * Math.pow(Math.max(0, 196 - y) / 196, 2);
    ctx.drawImage(sprite, 0, y, 192, h, -96 + shift, y - 196, 192, h);
  }
}

const speciesById = new Map(TREE_SPECIES.map((tree) => [tree.id, tree]));
const plant = {
  normal: ['#185e47', '#2d8755', '#69b867', '#b3df91'],
  tomato: ['#225e42', '#39834c', '#78b354', '#c0d979'],
  rice: ['#527b3d', '#82a84a', '#c8c875', '#f4dc94'],
  water: ['#236b72', '#318f99', '#74c6bf', '#c2f0dc'],
  egg: ['#606747', '#8a9a56', '#b9c675', '#e0dfa0'],
  oil: ['#536237', '#748f45', '#a4b664', '#dfd88f'],
  salt: ['#517d77', '#87b3ae', '#b9d9ce', '#e5fff0'],
  celestial: ['#394f85', '#6b70b6', '#8ea9e4', '#e2e9ff'],
  star: ['#326a62', '#519976', '#a1d69a', '#ffe6a0'],
  flower: ['#9b597c', '#c57898', '#ed9fb8', '#ffe0d5'],
  palm: ['#375b32', '#698846', '#a2b65b', '#e1daa0'],
  lava: ['#7d3d38', '#b75242', '#ed8750', '#ffd087'],
};

export function islandCells() {
  return Array.from({ length: 25 }, (_, i) => ({
    x: ((i % 5) - Math.floor(i / 5)) * 29,
    y: ((i % 5) + Math.floor(i / 5) - 4) * 13.2,
    order: ((i + 13) * 7) % 25,
    i,
  }));
}
function n(tag, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(text, action, cls = '') {
  const el = n('button', text, cls);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}
function poly(ctx, color, points, stroke) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
function oval(ctx, x, y, rx, ry, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(ctx, color, width, ...points) {
  if (typeof points[0] === 'number') {
    points = Array.from({ length: Math.floor(points.length / 2) }, (_, i) => [
      points[i * 2],
      points[i * 2 + 1],
    ]);
  }
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function gradient(ctx, x, y, endY, colors) {
  const g = ctx.createLinearGradient(x, y, x, endY);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}
function star(ctx, x, y, r, color) {
  poly(
    ctx,
    color,
    Array.from({ length: 8 }, (_, i) => [
      x + Math.cos((i * Math.PI) / 4) * (i % 2 ? r * 0.28 : r),
      y + Math.sin((i * Math.PI) / 4) * (i % 2 ? r * 0.28 : r),
    ]),
  );
}
function treeKind(id) {
  if (/palm/.test(id)) return 'palm';
  if (/lava|fire|thunder/.test(id)) return 'lava';
  if (id.includes('constellation') || /meteor|nebula|galaxy|binary|first-star|moon|aurora/.test(id))
    return 'celestial';
  if (id === 'star-tree' || id === 'sun-tree') return 'star';
  if (/tomato|apple|chili|persimmon/.test(id)) return 'tomato';
  if (/rice|bamboo|flour|pasta|wheat/.test(id)) return 'rice';
  if (/water|wave|glow|ice|snow/.test(id)) return 'water';
  if (/egg|milk|tofu|yogurt/.test(id)) return 'egg';
  if (/oil|olive|butter|honey|lemon|mango/.test(id)) return 'oil';
  if (/salt|sugar|crystal/.test(id)) return 'salt';
  if (/cherry|plum|maple|dream/.test(id)) return 'flower';
  return 'normal';
}
const nativeFruits = {
  'gear-tree': 'gear',
  'mushroom-tree': 'cap',
  cacao: 'pod',
  'lava-tree': 'chili',
  'pantry-chili': 'chili',
  'crystal-tree': 'gem',
  'chimney-tree': 'gem',
  'thunder-tree': 'bolt',
  'lotus-tree': 'lotus',
  'coral-tree': 'pearl',
  'candy-tree': 'mint',
  'rainbow-tree': 'prism',
  'pantry-milk': 'milk',
  'pantry-banana': 'banana',
  'pantry-carrot': 'carrot',
  'pantry-bamboo-shoot': 'shoot',
  'pantry-apple': 'apple',
  maple: 'maple',
  oak: 'acorn',
  'steam-tree': 'steam',
};
function specialFruit(ctx, shape) {
  ctx.save();
  if (shape === 'gear') {
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffdf89';
      ctx.fillRect(-0.82, -5, 1.64, 3);
    }
    oval(ctx, 0, 0, 4, 4, '#d59038');
    oval(ctx, 0, 0, 2, 2, '#664327');
    oval(ctx, 0, 0, 1, 1, '#ffde83');
  } else if (shape === 'cap') {
    line(ctx, '#fff2c9', 2.8, 0, -1, 0, 4);
    oval(ctx, 0, -1, 5, 3.7, '#ed5441');
    for (const x of [-3, 0, 3]) oval(ctx, x, x === 0 ? -3 : -1, 1, 1, '#fff8e6');
  } else if (shape === 'pod' || shape === 'acorn') {
    oval(ctx, 0, 0, 3.3, 5, shape === 'pod' ? '#bc4921' : '#df9243');
    oval(ctx, -1, 0, 0.58, 3.9, '#ffe18a');
    oval(ctx, 0, -3.2, 3.8, 1.9, '#713f25');
  } else if (shape === 'bolt') {
    poly(ctx, '#fff49c', [
      [2, -6],
      [-4, 1],
      [0, 1],
      [-2, 6],
      [4, -1],
      [1, -1],
    ]);
  } else if (shape === 'lotus' || shape === 'maple') {
    for (let j = -2; j <= 2; j++)
      oval(
        ctx,
        Math.sin(j * 0.69) * 2.9,
        -Math.cos(j * 0.69) * 2.9,
        1.6,
        3.6,
        shape === 'lotus' ? '#ffc7e0' : '#ff7b25',
        j * 0.69,
      );
    oval(ctx, 0, 0, 1.5, 1.5, '#ffdf72');
  } else if (shape === 'milk') {
    ctx.fillStyle = '#fffeec';
    ctx.fillRect(-2.6, -2, 5.2, 6);
    ctx.fillRect(-1.6, -4, 3.2, 3);
    ctx.fillStyle = '#5fb0e0';
    ctx.fillRect(-2, -5, 4, 1.7);
    ctx.fillRect(-2.6, 0, 5.2, 2);
  } else if (shape === 'chili' || shape === 'banana') {
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.bezierCurveTo(-6, 0, -2, 7, 5, 4);
    ctx.quadraticCurveTo(1, 3, 1, -4);
    ctx.fillStyle = shape === 'chili' ? '#ff2418' : '#ffe44b';
    ctx.fill();
    line(ctx, '#8ec559', 1.4, -2, -4, 2, -5);
  } else if (shape === 'shoot' || shape === 'carrot') {
    if (shape === 'shoot') ctx.rotate(Math.PI);
    poly(ctx, shape === 'shoot' ? '#e9ca85' : '#ff8725', [
      [-3, -3],
      [3, -3],
      [0, 6],
    ]);
    line(ctx, '#ace95e', 1.4, -2, -5, 0, -3, 2, -5);
  } else if (shape === 'gem' || shape === 'prism') {
    poly(ctx, shape === 'gem' ? '#d4a7ff' : '#6ef3ff', [
      [0, -6],
      [4, -1],
      [0, 6],
      [-4, -1],
    ]);
    poly(ctx, '#fffde6', [
      [0, -6],
      [0, 4],
      [-3, -1],
    ]);
  } else {
    oval(
      ctx,
      0,
      0,
      4,
      4,
      { mint: '#fff4cb', apple: '#f13c38', steam: '#85e5ed', pearl: '#ffe3ed' }[shape],
    );
    if (shape === 'mint')
      for (let j = 0; j < 5; j++) {
        ctx.rotate(Math.PI * 0.4);
        line(ctx, '#ff6279', 1.4, 0, 0, 2, 3);
      }
    oval(ctx, -1, -2, 1, 1, '#ffffff');
  }
  ctx.restore();
}
function fruit(ctx, kind, x, y, s = 1, shape) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (shape) specialFruit(ctx, shape);
  else if (kind === 'celestial' || kind === 'star') {
    oval(ctx, 0, 0, 4.4, 4.4, '#ffe8a438');
    star(ctx, 0, 0, 4.1, '#fff4be');
    star(ctx, 0, 0, 2, '#fff');
  } else if (kind === 'salt') {
    poly(ctx, '#fff8e5', [
      [0, -4],
      [3, -1],
      [3, 3],
      [0, 4],
      [-3, 1],
      [-3, -2],
    ]);
    poly(ctx, '#bfece3', [
      [0, -4],
      [0, 4],
      [-3, 1],
      [-3, -2],
    ]);
  } else if (kind === 'water') {
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(8, 4, -6, 7, -3, 0);
    ctx.closePath();
    ctx.fillStyle = '#78deed';
    ctx.fill();
    oval(ctx, -0.8, -0.4, 0.85, 1.6, '#effff9');
  } else if (kind === 'egg') {
    oval(ctx, 0, 0, 2.8, 4, '#fff0ce');
    oval(ctx, -0.8, -1.2, 1.1, 1.5, '#fffcef');
  } else if (kind === 'rice') {
    oval(ctx, -1, 0, 1, 3, '#f5e1a0', -0.4);
    oval(ctx, 1, 1, 1, 2.6, '#e7c66e', 0.4);
  } else {
    const color = kind === 'tomato' ? '#e6604d' : kind === 'oil' ? '#e9c45b' : '#efb36b';
    oval(ctx, 0, 0, 3.7, 3.2, '#233d3850');
    oval(ctx, -0.3, -0.6, 3.4, 3.1, color);
    oval(ctx, -1.2, -1.7, 1.1, 0.9, '#fff5bd9c');
    line(ctx, '#467445', 0.85, -2, -3, 0, -2, 2, -3);
  }
  ctx.restore();
}
function drawTree(ctx, species, x, y, size = 1, shadow = true, palette) {
  const kind = treeKind(species.id),
    colors =
      {
        maple: ['#793326', '#b43720', '#ed6927', '#ffbb3a'],
        'gear-tree': ['#52312d', '#806147', '#bb8a51', '#fed58a'],
        'crystal-tree': ['#403376', '#815ace', '#b690ff', '#a4fcff'],
        'coral-tree': ['#85375e', '#c35573', '#ff8785', '#ffcec3'],
        'mushroom-tree': ['#39324e', '#6d3966', '#bc537c', '#ffb36e'],
        'candy-tree': ['#944473', '#de6799', '#ff9ebf', '#ffe8ce'],
        'aurora-tree': ['#20366a', '#317995', '#46beae', '#9fffe3'],
      }[species.id] ||
      palette ||
      plant[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  if (shadow) {
    oval(ctx, 3, 1, 16, 6, '#203b3b36');
    oval(ctx, 0, 0, 9, 4, '#213b3330');
  }
  // A tapered trunk, bark highlight and branch silhouettes.
  poly(ctx, '#694e3c', [
    [-3, 0],
    [-1, -24],
    [2, -26],
    [4, 0],
  ]);
  poly(ctx, '#b68d60', [
    [-3, 0],
    [-1, -24],
    [0, -18],
    [0, 0],
  ]);
  line(ctx, '#785b42', 2.6, 0, -12, -9, -23);
  line(ctx, '#785b42', 2.3, 1, -16, 8, -28);
  if (species.id === 'glow-tree') {
    for (const [a, b] of [
      [-18, -34],
      [-8, -46],
      [5, -48],
      [18, -33],
      [12, -22],
      [-15, -18],
    ]) {
      line(ctx, '#295c70', 4.4, 0, -4, a * 0.45, b * 0.5, a, b);
      line(ctx, '#70bfbe', 1.7, 0, -4, a * 0.45, b * 0.5, a, b);
      oval(ctx, a, b, 6.2, 6.2, '#70fadb29');
      oval(ctx, a, b, 3.4, 4, '#9af9e8');
      oval(ctx, a - 0.6, b - 1, 1.5, 1.7, '#f1ffee');
      line(ctx, '#65bfbd', 1.6, a * 0.7, b * 0.7, a * 0.7 - 6, b * 0.7 - 5);
    }
    oval(ctx, 0, -5, 10, 3, '#5dcdb078');
  } else if (kind === 'palm') {
    line(ctx, '#906649', 5, 0, 0, -1, -21, 2, -40);
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 6;
      const y = -35 + Math.abs(j - 3) * 3;
      poly(ctx, colors[(j % 2) + 1], [
        [1, -39],
        [x * 0.55, -49],
        [x, y],
        [x * 0.5, y + 4],
        [0, -35],
      ]);
      line(ctx, colors[3], 0.6, 1, -39, x, y);
    }
    for (const x of [-5, 1, 7]) fruit(ctx, 'oil', x, -31, 0.8);
  } else if (kind === 'lava') {
    for (let j = 0; j < 4; j++) {
      let x = (j % 2 ? 1 : -1) * (6 + j * 2),
        top = -40 + j * 5;
      poly(ctx, colors[j % 3], [
        [x - 7, top + 25],
        [x, top],
        [x + 9, top + 14],
        [x + 7, top + 25],
      ]);
      line(ctx, colors[3], 1, x, top + 2, x + 1, top + 12, x - 2, top + 19);
      fruit(ctx, 'tomato', x, top + 17, 0.92, nativeFruits[species.id]);
    }
  } else if (kind === 'rice') {
    for (let i = 0; i < 7; i++) {
      let t = i - 3;
      line(
        ctx,
        colors[i % 2],
        1.9,
        t * 0.7,
        0,
        t * 3.6,
        -23 - Math.abs(t) * 1.2,
        t * 4.8,
        -36 + Math.abs(t) * 2,
      );
      for (let k = 0; k < 4; k++) fruit(ctx, kind, t * 4.1 + (k % 2 ? 1 : -1), -32 + k * 3, 0.72);
    }
    oval(ctx, 0, -5, 12, 3, '#9dc77a54');
  } else {
    // Layered asymmetric canopy with a lit upper surface and small foliage facets.
    const crowns = [
      [-10, -23, 10, 11],
      [10, -25, 11, 12],
      [-3, -34, 13, 13],
      [2, -19, 15, 10],
      [-13, -30, 8, 9],
      [9, -36, 9, 9],
    ];
    crowns.forEach(([a, b, rx, ry], i) => {
      oval(ctx, a + 1, b + 2, rx, ry, colors[0]);
      oval(
        ctx,
        a,
        b,
        rx * 0.91,
        ry * 0.94,
        gradient(ctx, a, b - ry, b + ry, [colors[2], colors[1], colors[0]]),
      );
      // Clustered foliage with shaded lower leaves and sunlit tips.
      for (let j = 0; j < 108; j++) {
        const angle = j * 2.4,
          radius = Math.sqrt(noise(i * 137 + j)) * 1.08;
        const dx = Math.cos(angle) * radius,
          dy = Math.sin(angle) * radius;
        const lit = 0.52 - dy * 0.42 - dx * 0.18 + noise(j + 41) * 0.45;
        const tint = colors[Math.min(3, Math.max(0, Math.floor(lit * 2.07)))];
        oval(
          ctx,
          a + dx * rx,
          b + dy * ry,
          1.25 + noise(j) * 1.38,
          0.72 + noise(j + 84),
          tint + 'bd',
          angle * 0.25,
        );
      }
    });
    for (const [a, b, s] of [
      [-10, -24, 1],
      [9, -26, 1.05],
      [-2, -34, 0.95],
      [0, -19, 0.85],
      [13, -34, 0.72],
    ])
      fruit(ctx, kind, a, b, s * 0.84, nativeFruits[species.id]);
    if (kind === 'celestial' || kind === 'star') {
      star(ctx, 0, -43, 5.2, '#fff4c6');
      star(ctx, -19, -37, 2, '#e7faff');
      star(ctx, 18, -20, 2.7, '#fff9dd');
    }
  }
  ctx.restore();
}
// Aquatic locations retain the invisible logical cells; there is no land platform.
function drawWaterRoots(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  oval(ctx, 0, 1, 20, 7, '#154b6570');
  for (const [a, b] of [
    [-12, 1],
    [-6, 7],
    [9, 4],
    [15, 0],
  ])
    line(ctx, '#315c676f', 2, 0, -1, a, b);
  for (const [rx, ry] of [
    [12, 3.6],
    [18, 5.8],
    [24, 8],
  ]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#c1faff99';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();
}
// Osaka, the same location as HOME. NOAA fractional-year approximation,
// including the conventional 90.833 degree sunrise/sunset zenith.
export function osakaSeconds(now) {
  return (now / 1000 + 9 * 3600) % 86400;
}
export function groveLight(now, data, preview = false) {
  const local = new Date(now + 9 * 3600000);
  const year = local.getUTCFullYear();
  const day = Math.floor((local.getTime() - Date.UTC(year, 0, 1)) / 86400000);
  const gamma =
    (2 * Math.PI * day) / ((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000);
  const { sin, cos, acos, PI } = Math;
  const lat = (34.69 * PI) / 180;
  const decl =
    0.006918 -
    0.399912 * cos(gamma) +
    0.070257 * sin(gamma) -
    0.006758 * cos(2 * gamma) +
    0.000907 * sin(2 * gamma) -
    0.002697 * cos(3 * gamma) +
    0.00148 * sin(3 * gamma);
  const noon =
    720 +
    4 * (135 - 135.5) -
    229.18 *
      (0.000075 +
        0.001868 * cos(gamma) -
        0.032077 * sin(gamma) -
        0.014615 * cos(2 * gamma) -
        0.040849 * sin(2 * gamma));
  const span =
    (720 / PI) * acos((cos((90.833 * PI) / 180) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl)));
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const height = span - Math.abs(minute - noon);
  const night = preview || height < -30;
  const phase = night
    ? '夜'
    : height < 55
      ? minute < noon
        ? '朝焼け'
        : '夕焼け'
      : minute < 600
        ? '朝'
        : '昼';
  const valid =
    data?.forecastDate === jstDate(now) &&
    data.forecastSummary &&
    Number(data.forecastIssued) > 0 &&
    now >= Number(data.forecastIssued) &&
    now < Number(data.forecastUntil);
  const weather = valid && /^[1-4]$/.test(data.forecastWeather) ? Number(data.forecastWeather) : 0;
  const arc = (minute - noon + span) / (2 * span);
  return {
    night,
    phase,
    weather,
    seconds: minute * 60 + local.getUTCSeconds(),
    morning: minute < noon,
    sunrise: noon - span,
    sunset: noon + span,
    dusk: preview ? 1 : Math.max(0, Math.min(1, -height / 30)),
    twilight: night ? 0 : Math.max(0, Math.min(1, (68 - height) / 55)),
    x: night ? 945 : 140 + 920 * arc,
    y: night ? 88 : 222 - 166 * sin(PI * arc),
  };
}

// Stable detail positions keep the canopy and banks still between frames.
function noise(i) {
  const v = Math.sin(i * 78.233 + 4.17) * 43758.5453;
  return v - Math.floor(v);
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
const environments = {
  meadow: ['#599e76', '#b4d878', '#599e51', '#266747'],
  desert: ['#c38468', '#ffdc8a', '#e6a555', '#975438'],
  volcano: ['#834955', '#995348', '#592e40', '#271f36'],
  cherry: ['#aa7894', '#e2d38a', '#9fc26b', '#45654a'],
  bamboo: ['#458b79', '#a4cd77', '#44895a', '#174e4b'],
  autumn: ['#a66751', '#f2c575', '#c87e40', '#704336'],
  rainforest: ['#457f79', '#87c77a', '#32846b', '#103f40'],
  oasis: ['#c18962', '#edce78', '#94b864', '#378269'],
  glacier: ['#78a7c6', '#edffff', '#addaeb', '#4b85aa'],
  spring: ['#649691', '#bec995', '#86a482', '#42625d'],
  cloud: ['#9294c9', '#fff1ec', '#c6c6ef', '#8784bb'],
  sky: ['#639bc4', '#ccecd7', '#69c5b3', '#4f83aa'],
  thunder: ['#655984', '#a9a5b8', '#68618f', '#342f51'],
  star: ['#575887', '#8894dc', '#565aa2', '#242858'],
  moon: ['#706d9a', '#e0dce4', '#ada7cb', '#595580'],
  sun: ['#d77742', '#ffe572', '#f69b34', '#ae4728'],
  rainbow: ['#b07dc2', '#f9dd9c', '#75bf8e', '#448888'],
  crystal: ['#645896', '#c8ace7', '#8a75ba', '#49396e'],
  fungus: ['#8e6b94', '#c4b470', '#798856', '#364655'],
  salt: ['#9189ae', '#f4d3da', '#d9a6b8', '#7e8098'],
  candy: ['#c67596', '#ffdca6', '#ec98a4', '#98618d'],
  machine: ['#5a7885', '#cab990', '#968579', '#484859'],
  fossil: ['#996445', '#ddae70', '#b47c55', '#784737'],
  wetland: ['#437e82', '#92c184', '#549475', '#245864'],
  aurora: ['#487795', '#cee7ec', '#8fb8cc', '#474981'],
  dream: ['#a164a3', '#e7bceb', '#ad84d3', '#58539e'],
};
function atmosphere(ctx, id, t, weather, richness = 1, night = false) {
  const deep = id === 'abyss' || id === 'vent';
  const sea = id === 'ocean' || id === 'coral';
  const desert = id === 'desert' || id === 'fossil';
  const sheltered = [
    'star',
    'moon',
    'sun',
    'rainbow',
    'dream',
    'crystal',
    'coral',
    'machine',
    'volcano',
    'vent',
    'abyss',
  ].includes(id);
  const snow = (!sheltered && weather === 4) || id === 'glacier' || id === 'aurora';
  const rain = !sheltered && weather === 3 && !snow;
  const count =
    id === 'meadow' && !rain && !snow
      ? Math.round((night ? 8 : 5) + richness * (night ? 36 : 27))
      : 85;
  for (let i = 0; i < count; i++) {
    const p = noise(i + 197),
      x = noise(i + 56) * W;
    if (deep) {
      const y = H - ((p * H + t * (12 + noise(i) * 21)) % H);
      const bx = x + Math.sin(y * 0.021 + i) * 9;
      ctx.globalAlpha = Math.min(1, 0.1 + y / 620);
      oval(ctx, bx, y, 1 + (i % 4), 1 + (i % 4), '#96f7ff49');
      if (i % 6 === 0) glow(ctx, bx, y, 16, '#48ffe883');
      ctx.globalAlpha = 1;
    } else if (sea) {
      const y = 225 + ((p * 575 + t * 14) % 575);
      const sx = x + Math.sin(t + i) * 19;
      line(ctx, '#c9fffc75', 1 + y / 480, sx, y, sx + 6 + y / 24, y - 1);
    } else if (desert) {
      const sx = (x + t * (32 + p * 36)) % W;
      line(ctx, '#fff4ca70', 1, sx, 300 + p * 480, sx + 24, 299 + p * 480);
    } else if (!rain && !snow && (id === 'cherry' || id === 'autumn' || id === 'meadow')) {
      const rising = id === 'meadow';
      const y = (p * 800 + t * (9 + (i % 18))) % 800;
      const px = x + Math.sin(i + t * 0.7) * 20;
      if (rising) {
        const py = 800 - y * 0.68;
        const pulse = 0.48 + 0.45 * Math.sin(t * 1.1 + i * 1.6);
        ctx.globalAlpha = pulse;
        glow(ctx, px, py, night ? 10 : 5, night ? '#ffe36b70' : '#fff3b050');
        oval(ctx, px, py, night ? 1.55 : 1.1, night ? 1.55 : 1.1, '#fff3a8');
        ctx.globalAlpha = 1;
      } else oval(ctx, px, y, 4, 2, id === 'cherry' ? '#ffd6e3' : '#ffb338', t + i);
    }
    if (!deep && (snow || rain)) {
      const y = (p * 830 + t * (rain ? 330 : 28 + (i % 15))) % 830;
      if (rain) line(ctx, '#e1f6ff66', 1.4, x - y * 0.13 + 50, y, x - y * 0.13 + 47, y + 16);
      else oval(ctx, x + Math.sin(t + i) * 12, y, 2 + (i % 3), 2 + (i % 3), '#f5faffaf');
    }
  }
}

export function forestPlots(id) {
  // Distribute early plantings before filling the intervening gaps.
  const slots = [
    11, 1, 23, 5, 14, 3, 21, 8, 17, 10, 2, 19, 7, 24, 0, 12, 16, 4, 22, 6, 18, 9, 15, 13, 20,
  ];
  const plots = islandCells();
  return plots
    .map((cell) => {
      const i = slots[cell.order];
      const row = Math.floor(i / 5),
        col = i % 5;
      // Opposite half-row offsets keep adjacent crowns and tap targets apart.
      const offset = [0, 108, 4, 112, 8][row];
      const x = 116 + col * 214 + offset + (noise(i + 35) - 0.5) * 8;
      const y = (id === 'volcano' ? 356 + row * 83 : 324 + row * 91) + noise(i + 15) * 11;
      return { ...cell, x, y, size: 0.45 + row * 0.051 };
    })
    .sort((a, b) => a.order - b.order);
}

// An isolated meadow pilot. Use continuously sampled scene positions, not
// jittered rows. The production ledger and historical coordinates are unchanged.
export function naturalMeadowPlots(trees) {
  const occupied = [];
  const plots = [];
  const sizeAt = (y) => 0.45 + ((y - 324) / 410) * 0.204;
  for (const [order, tree] of trees.slice(0, 25).entries()) {
    const site = naturalPlantingSite({
      bounds: { left: 93, right: 1107, top: 330, bottom: 740 },
      occupied,
      // Reserve a winding opening in the middle, without drawing a grid.
      blocked: [
        { x: 620, y: 537, rx: 46, ry: 55 },
        { x: 557, y: 655, rx: 46, ry: 64 },
      ],
      mode: 'auto',
      seed: 'meadow-v1:' + tree.id,
      footprint: ({ y }) => ({ rx: 78 * sizeAt(y), ry: 40 * sizeAt(y) }),
    });
    if (!site) return null;
    occupied.push(site);
    plots.push({ i: order, order, x: site.x, y: site.y, size: sizeAt(site.y) });
  }
  return plots;
}

function lighting(ctx, id, light, depth) {
  const palette = environments[id];
  const deep = id === 'abyss' || id === 'vent';
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = (palette?.[0] || (deep ? '#167793' : '#2dadaf')) + '2f';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = deep
    ? '#04324e65'
    : light.night
      ? '#12255289'
      : light.twilight > 0.35
        ? '#de674b52'
        : light.weather >= 2
          ? '#50698455'
          : '#ffe7a908';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.globalAlpha = Math.max(0, 1 - depth) * 0.27;
  ctx.fillStyle = light.night || deep ? '#345079' : '#cfe5de';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}
// Only the rendering changes. One bed always maps to one saved tree and one action.
const habitats = {
  meadow: ['grove', '#32663b', '#84b543', '#fff3b3'],
  desert: ['dune', '#5b6640', '#c7b556', '#ffcb72'],
  ocean: ['kelp', '#126e71', '#47c7ae', '#cafbfb'],
  abyss: ['kelp', '#236895', '#52c3e7', '#8efff8'],
  volcano: ['ember', '#793343', '#d35422', '#ffce5d'],
  cherry: ['grove', '#8f4b68', '#ee93ac', '#ffe5e4'],
  bamboo: ['cane', '#2e6848', '#75a445', '#e7f499'],
  autumn: ['grove', '#95392b', '#de5621', '#ffbd43'],
  rainforest: ['grove', '#134d42', '#418c4e', '#dcdf68'],
  oasis: ['dune', '#266358', '#66a955', '#ffe785'],
  coral: ['kelp', '#a43d6f', '#fc8580', '#ffe3c1'],
  vent: ['kelp', '#754552', '#ce6760', '#ffde90'],
  glacier: ['pine', '#25628c', '#75bbd2', '#e4ffff'],
  spring: ['pine', '#354759', '#698178', '#f8faf8'],
  cloud: ['cloud', '#896693', '#ebafba', '#fff5d9'],
  sky: ['cloud', '#45849c', '#a1dae1', '#fff9db'],
  thunder: ['ember', '#523d87', '#9678ca', '#fff3ac'],
  star: ['orbit', '#453a83', '#8f77c9', '#ffe5ae'],
  moon: ['orbit', '#414967', '#9299bf', '#e2f6ff'],
  sun: ['orbit', '#ae532d', '#f7ae38', '#fff8ab'],
  rainbow: ['grove', '#317464', '#8bc977', '#ffabdb'],
  crystal: ['shard', '#45316e', '#9a6ddb', '#eeecff'],
  fungus: ['caps', '#783858', '#dc6c42', '#ffe689'],
  salt: ['shard', '#93567e', '#ed9dba', '#fff8e7'],
  candy: ['caps', '#af4570', '#fa8aa6', '#ffffda'],
  machine: ['brass', '#553632', '#b77436', '#fce093'],
  fossil: ['shard', '#88401d', '#e28429', '#ffe9a3'],
  wetland: ['pond', '#276043', '#7db555', '#ffe0ec'],
  aurora: ['pine', '#193c63', '#359489', '#b8fff4'],
  dream: ['cloud', '#775ba3', '#c593d4', '#fff0bf'],
};
function bed(ctx, species, id, seed) {
  const [shape, dark, mid, light] = habitats[id];
  const crop = species.id.startsWith('pantry-');
  const native = species.biomeId === id;
  const grain = treeKind(species.id) === 'rice' && crop;
  if (!native && !crop) {
    drawTree(ctx, species, 0, 0, 1, false);
    return;
  }
  const bunch = grain || crop || shape === 'shard' || shape === 'caps' || shape === 'pond';
  const shoots = bunch
    ? [
        [-9, -9, 0.77],
        [9, -8, 0.83],
        [-15, -1, 0.72],
        [1, 0, 0.95],
        [15, 1, 0.67],
      ]
    : [[0, 0, 1]];
  for (const [x, y, s] of shoots) {
    ctx.save();
    ctx.translate(x, y);
    const k = s * (0.87 + 0.17 * noise(seed + x + 42));
    ctx.scale(k, k);
    ctx.rotate((noise(seed + 43 + x) - 0.5) * 0.2);
    if (grain) {
      for (let j = -2; j <= 2; j++) {
        const top = -18 + Math.abs(j) * 2;
        line(ctx, '#658442', 1, 0, 0, j * 2, -9, j * 2.5, top);
        oval(ctx, j * 2.5, top, 1.15, 3.5, '#f1d584', j * 0.16);
        oval(ctx, j * 2.5 - 0.3, top - 1, 0.4, 1.8, '#fff3bd', j * 0.16);
      }
    } else if (shape === 'shard') {
      const tint =
        species.id === 'pantry-salt' ? '#76deff' : species.id === 'pantry-sugar' ? '#fbb4de' : mid;
      const h = (crop ? 19 : 31) + noise(seed + x) * 10;
      ctx.rotate(x * 0.022);
      poly(ctx, dark, [
        [-6, -3],
        [-7, -h + 8],
        [0, -h],
        [7, -h + 9],
        [5, 0],
        [-3, 1],
      ]);
      poly(ctx, tint, [
        [0, -h],
        [7, -h + 9],
        [3, -2],
        [0, 0],
      ]);
      poly(ctx, light, [
        [0, -h],
        [-6, -h + 8],
        [-1, -h + 11],
        [6, -h + 9],
      ]);
      line(ctx, '#ffffffbf', 0.62, -6, -h + 8, -1, -h + 11, 0, -2);
      star(ctx, -2, -h + 8, 2.5, '#fffaff');
    } else if (shape === 'cloud') {
      const h = crop ? 16 : 32;
      line(ctx, dark, 2, 0, 0, -2, -h * 0.48, 2, -h);
      for (let j = -2; j <= 2; j++) {
        const r = (crop ? 4 : 9) - Math.abs(j) * 0.9;
        const u = j * r * 0.92,
          v = -h + j * j * r * 0.24;
        oval(ctx, u, v, r * 1.22, r, gradient(ctx, u, v - r, v + r, [light, mid, dark]));
        oval(ctx, u - 1, v - r * 0.57, r * 0.57, r * 0.26, '#ffffff99', -0.25);
      }
      if (crop) star(ctx, 0, -h, 3, light);
      else for (const a of [-9, 0, 9]) star(ctx, a, -h + 4 + Math.abs(a) * 0.35, 2.7, '#fff9cb');
    } else if (shape === 'kelp' || shape === 'pond' || shape === 'cane') {
      for (let j = -2; j <= 2; j++) {
        const u = j * (bunch ? 3 : 7),
          v = -(bunch ? 16 : 36) + Math.abs(j) * 3;
        if (shape === 'pond') {
          oval(ctx, u, -2, 5.8, 2.6, mid, j * 0.15);
          for (let l = -1; l <= 1; l++) oval(ctx, u + l * 1.6, -5, 1.7, 3.6, light, l * 0.6);
        } else {
          line(ctx, dark, 2.6, 0, 0, u * 0.6, v * 0.44, u, v);
          line(ctx, mid, 1.4, 0, 0, u * 0.6, v * 0.44, u, v);
          oval(ctx, u, v, 2.3, 4.2, light, j * 0.22);
          for (const l of [-1, 1]) oval(ctx, u * 0.74 + l * 2, v * 0.7, 1.7, 4, mid, l * 0.97);
        }
      }
    } else if (shape === 'caps') {
      const h = 12 + noise(seed + x) * 10;
      line(ctx, light, 3, 0, 0, 1, -h);
      oval(ctx, 1, -h, 8, 4, dark);
      oval(ctx, 1, -h - 2, 8, 5, gradient(ctx, 0, -h - 7, -h + 3, [light, mid, dark]));
      for (let i = -1; i <= 1; i++) oval(ctx, i * 4, -h - 3 + (i % 2), 1, 0.8, light);
    } else if (crop) {
      for (let j = -2; j <= 2; j++) oval(ctx, j * 2.4, -5, 2.6, 6.8, j % 2 ? mid : dark, j * 0.48);
      fruit(ctx, treeKind(species.id), 0, -10, 1.1, nativeFruits[species.id]);
    } else if (shape === 'pine') {
      line(ctx, dark, 3, 0, 0, 0, -35);
      for (let j = 0; j < 4; j++) {
        const v = -8 - j * 8,
          u = 19 - j * 3;
        poly(ctx, dark, [
          [-u, v],
          [0, v - 18],
          [u, v],
          [0, v + 3],
        ]);
        poly(ctx, mid, [
          [-u, v],
          [0, v - 18],
          [1, v],
        ]);
        poly(ctx, light, [
          [-u * 0.8, v - 3],
          [0, v - 18],
          [u * 0.8, v - 3],
          [0, v - 8],
        ]);
      }
    } else if (shape === 'orbit' || shape === 'brass') {
      line(ctx, dark, 3, 0, 0, 0, -32);
      for (const [u, v, r] of [
        [-10, -20, 8],
        [11, -24, 8],
        [0, -34, 11],
      ]) {
        line(ctx, mid, 1.4, 0, -11, u, v);
        if (shape === 'brass') fruit(ctx, 'normal', u, v, 2, 'gear');
        else {
          oval(ctx, u, v, r, r, gradient(ctx, u, v - r, v + r, [light, mid, dark]));
          oval(ctx, u, v, r * 1.45, r * 0.19, '#ffeab28c', -0.4);
          star(ctx, u - r * 0.35, v - r * 0.46, 2.6, light);
        }
      }
    } else drawTree(ctx, species, 0, 0, 1, false, [dark, mid, mid, light]);
    ctx.restore();
  }
}
function treesFor(entries, id, light, atlas, visual) {
  return [...entries]
    .sort((a, b) => a.cell.y - b.cell.y)
    .map(({ cell, species, tree, growth }) => {
      const painted = id === 'meadow' ? meadowArtFor(species.id, growth, tree.id) : null;
      if (painted && meadowImage(painted.frame[0])) {
        const after =
          tree.id === visual.harvestId ? meadowArtFor(species.id, growth, tree.id, true) : null;
        return {
          y: cell.y,
          cell,
          tree(ctx, t, tilt, at, contact = 0) {
            const art =
              after && meadowImage(after.frame[0]) && !visual.reduced() && at - visual.start < 1100
                ? after
                : painted;
            const wind = visual.reduced()
              ? 0
              : Math.sin(t * 1.6 + cell.x / 180 + cell.y / 90) +
                0.35 * Math.sin(t * 2.1 + cell.y / 55) +
                contact * Math.sin(t * 8) * 1.5;
            paintMeadowArt(ctx, art, cell, light, wind * (light.weather === 3 ? 2 : 1));
          },
        };
      }
      const sprite = n('canvas');
      sprite.width = 192;
      sprite.height = 208;
      const g = sprite.getContext('2d');
      const crop = atlas ? cropVisualRow(id, species.id) : null;
      let frame = -1;
      function repaint(next) {
        g.clearRect(0, 0, 192, 208);
        g.save();
        g.translate(96, 196);
        if (crop !== null) drawCropFrame(g, atlas, crop, next, 192, 160);
        else {
          g.scale(SCALE, SCALE);
          bed(g, species, id, cell.order);
        }
        g.restore();
        lighting(g, id, light, cell.size);
        frame = next;
      }
      repaint(growth ? cropFrameForGrowth(growth.stage, growth.regrowing) : 3);
      return {
        y: cell.y,
        cell,
        tree(ctx, t, tilt, at, contact = 0) {
          if (crop !== null && !visual.still) {
            const elapsed = Math.max(0, at - visual.start);
            const age = Number.isFinite(tree?.obtainedAt)
              ? visual.openedAt - tree.obtainedAt + elapsed
              : Infinity;
            const next = growth
              ? !visual.reduced() && tree?.id === visual.harvestId && elapsed < 1100
                ? 4
                : cropFrameForGrowth(growth.stage, growth.regrowing)
              : visual.reduced()
                ? 3
                : cropVisualFrame(age, tree?.id === visual.harvestId ? elapsed : null);
            if (next !== frame) repaint(next);
          }
          ctx.save();
          ctx.translate(cell.x, cell.y);
          ctx.scale(cell.size, cell.size);
          if (['ocean', 'coral'].includes(id)) {
            ctx.save();
            ctx.scale(SCALE, SCALE);
            drawWaterRoots(ctx, 0, 0);
            ctx.restore();
          } else {
            const shift = (600 - light.x) * 0.09;
            if (crop !== null) {
              oval(ctx, shift / 2, 2, 46 + Math.abs(shift) * 0.3, 9, '#22391c35', -shift * 0.003);
              oval(ctx, 0, 0, 30, 5, '#213b332c');
            } else {
              oval(ctx, shift / 2, 3, 54 + Math.abs(shift) * 0.42, 13, '#102b383d', -shift * 0.003);
              oval(ctx, 0, 1, 24, 7, '#15282e57');
            }
          }
          if (tilt) ctx.rotate(tilt(cell.x));
          const wind =
            Math.sin(t * 1.45 + cell.x / 230) +
            0.42 * Math.sin(t * 2.8 + cell.y / 42) +
            contact * Math.sin(t * 8) * 0.45;
          if (crop !== null) {
            const sway = visual.reduced() ? 0 : wind * (light.weather === 3 ? 7 : 4);
            drawCropWind(ctx, sprite, sway);
          } else {
            ctx.transform(1, 0, wind * (light.weather === 3 ? 0.055 : 0.032), 1, 0, 0);
            ctx.drawImage(sprite, -96, -196);
          }
          ctx.restore();
        },
      };
    });
}

// Relative sprite sizes compress real height differences for small screens.
export function animalScale(id) {
  if (/whale|dragon/.test(id)) return 1.95;
  if (id === 'camel') return 1.8;
  if (/cow|horse|bear|lion/.test(id)) return 1.48;
  if (/deer|panda|tapir|dolphin|seal/.test(id)) return 1.22;
  if (/pig|sheep|flamingo|peacock/.test(id)) return 1;
  if (/rabbit|hare/.test(id)) return 0.48;
  if (id === 'fennec') return 0.44;
  if (/mouse|bug|moth|beetle|insect|bee|frog|butterfly|spider|snail/.test(id)) return 0.32;
  if (/sparrow|white-eye|lizard|squirrel|shrimp|seahorse|mole/.test(id)) return 0.4;
  return 0.68;
}

// Route preference only: the actual collision geometry and painter ordering
// remain independent. At high planting density give walkers occasional vistas
// instead of choosing a perfectly clear root path hidden under every canopy.
function meadowVisibleFraction(points, size, entries) {
  const silhouettes = entries
    .filter((entry) => entry.species && entry.tree)
    .map(({ cell, species, tree, growth }) => ({
      cell,
      geometry: meadowArtGeometry(meadowArtFor(species.id, growth, tree.id), cell),
    }));
  if (!silhouettes.length) return 0.5;
  let visible = 0;
  for (const { x, y } of points) {
    const bodyY = y - 40 * size;
    const hidden = silhouettes.some(({ cell, geometry }) => {
      if (cell.y <= y) return false;
      return (
        Math.abs(x - cell.x - geometry.center) < Math.max(15, geometry.width * 0.45) + 2 &&
        bodyY > cell.y + geometry.bottom - Math.max(25, geometry.height) - 2 &&
        bodyY < cell.y + geometry.bottom
      );
    });
    if (!hidden) visible++;
  }
  return visible / points.length;
}

// Choose a continuous clear stretch once per visitor, including the full sprite above its feet.
export function animalTrail(id, species, i, entries, fit = 1, trails = [], rootOnly = false) {
  const flying = species.motion === 'fly';
  let best;
  for (let y = flying ? 105 : 350; y <= (flying ? 215 : 766); y += 16) {
    const size = fit * animalScale(species.id) * (flying ? 0.85 : 0.42 + y / 1100);
    const radius = 42 * size;
    const blocked =
      rootOnly && !flying
        ? entries
            .map(({ cell }) => rootClearance(meadowPlantFootprint(cell), y, radius, 15 * size))
            .filter(Boolean)
        : entries
            .filter(({ cell }) => y >= cell.y - 190 * cell.size && y - 80 * size <= cell.y + 6)
            .map(({ cell }) => [
              cell.x - 94 * cell.size - radius,
              cell.x + 94 * cell.size + radius,
            ]);
    let start = 62 + radius;
    const end = 1138 - radius;
    blocked.push([end, Infinity]);
    for (const [left, right] of blocked.sort((a, b) => a[0] - b[0])) {
      const length = left - start;
      const target = flying ? 110 + (i % 4) * 30 : 400 + ((i * 137 + 235) % 355);
      // Prefer separate swept hit areas even when the accessibility setting freezes motion.
      const overlaps = trails.some(
        (other) =>
          Math.abs(other.y - 40 * other.size - (y - 40 * size)) < 92 &&
          left + 90 > other.start &&
          start < other.start + other.length + 90,
      );
      const visibility =
        rootOnly && !flying && length > 0
          ? meadowVisibleFraction(
              Array.from({ length: 7 }, (_, k) => ({ x: start + (length * k) / 6, y })),
              size,
              entries,
            )
          : 0.5;
      const score =
        Math.min(length, 320) +
        visibility * 180 -
        (overlaps ? 340 : 0) -
        Math.abs(y - target) * 0.75 +
        (start > 600 === Boolean(i % 2) ? 45 : 0);
      if (length > 0 && (!best || score > best.score)) best = { start, length, y, size, score };
      start = Math.max(start, right);
      if (start >= end) break;
    }
  }
  if (!best && !rootOnly && fit > 0.3)
    return animalTrail(id, species, i, entries, fit * 0.85, trails);
  return best;
}

// Conservative, axis-aligned swept ground collision. Route turns are checked
// with the largest actor size encountered, so movement never clips roots.
export function meadowSegmentClear(a, b, roots, size) {
  const radiusX = 42 * size;
  const radiusY = 15 * size;
  if (a.x !== b.x && a.y !== b.y) return false;
  if (a.x < 62 + radiusX || b.x < 62 + radiusX || a.x > 1138 - radiusX || b.x > 1138 - radiusX)
    return false;
  if (a.y < 350 || b.y < 350 || a.y > 766 || b.y > 766) return false;
  return roots.every((root) => {
    if (a.y === b.y) {
      const interval = rootClearance(root, a.y, radiusX, radiusY);
      return !interval || Math.max(a.x, b.x) <= interval[0] || Math.min(a.x, b.x) >= interval[1];
    }
    return (
      Math.abs(a.x - root.x) >= root.rx + radiusX ||
      Math.max(a.y, b.y) <= root.y - root.ry - radiusY ||
      Math.min(a.y, b.y) >= root.y + root.ry + radiusY
    );
  });
}

export function meadowAnimalRoute(species, trail, entries) {
  const roots = entries.map(({ cell }) => meadowPlantFootprint(cell));
  const { start, length, y, size } = trail;
  const straight = {
    points: [
      { x: start, y },
      { x: start + length, y },
    ],
    size,
  };
  if (species.motion !== 'walk') return straight;
  let best = null;
  let bestScore = -Infinity;
  for (const dy of [-96, 96, -64, 64]) {
    const nextY = y + dy;
    if (nextY < 350 || nextY > 766) continue;
    const nextSize = animalScale(species.id) * (0.42 + nextY / 1100);
    const safeSize = Math.max(size, nextSize);
    for (const fraction of [0.2, 0.4, 0.6, 0.8]) {
      const x = start + length * fraction;
      for (const direction of [-1, 1]) {
        const first = { x: x - direction * Math.min(length * 0.18, 72), y };
        const turn = { x, y };
        const second = { x, y: nextY };
        const end = { x: x + direction * 85, y: nextY };
        const points = [first, turn, second, end];
        if (
          !points
            .slice(1)
            .every((point, index) => meadowSegmentClear(points[index], point, roots, safeSize))
        )
          continue;
        const distance = Math.abs(first.x - x) + Math.abs(dy) + Math.abs(end.x - x);
        const samples = points.slice(1).flatMap((point, index) => {
          const a = points[index];
          return [0, 0.25, 0.5, 0.75, 1].map((p) => ({
            x: a.x + (point.x - a.x) * p,
            y: a.y + (point.y - a.y) * p,
          }));
        });
        const visible = meadowVisibleFraction(samples, safeSize, entries);
        // Prefer a route with visible stretches and natural occlusion.
        const score = distance + visible * 150 - (visible === 0 ? 150 : 0);
        if (score > bestScore) {
          best = { points, size: safeSize };
          bestScore = score;
        }
      }
    }
  }
  return best ?? straight;
}

function routeSampler(points) {
  const lengths = points
    .slice(1)
    .map((point, index) => Math.hypot(point.x - points[index].x, point.y - points[index].y));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  return (progress, forward) => {
    let distance = total * progress;
    let index = 0;
    while (index < lengths.length - 1 && distance > lengths[index]) {
      distance -= lengths[index];
      index++;
    }
    const a = points[index];
    const b = points[index + 1];
    const fraction = lengths[index] ? distance / lengths[index] : 0;
    return {
      x: a.x + (b.x - a.x) * fraction,
      y: a.y + (b.y - a.y) * fraction,
      direction: Math.sign(b.x - a.x) * (forward ? 1 : -1),
      gait: progress * total * (forward ? 1 : -1),
    };
  };
}

function wander(a, art, species, appearance, id, i, entries, trails, rootOnly = false) {
  const trail = animalTrail(id, species, i, entries, 1, trails, rootOnly);
  if (!trail) {
    a.hidden = true;
    return () => {};
  }
  trails.push(trail);
  const { start, length } = trail;
  const route = rootOnly ? meadowAnimalRoute(species, trail, entries) : null;
  const size = route?.size ?? trail.size;
  const sample = route ? routeSampler(route.points) : null;
  // With reduced motion, freeze in an exposed part of the root-safe route.
  // Otherwise an animal could remain permanently behind a foreground crop.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let stationaryLocation = sample
    ? Array.from({ length: 41 }, (_, k) => sample(k / 40, true)).find(
        (point) => meadowVisibleFraction([point], size, entries) === 1,
      )
    : null;
  if (sample && !stationaryLocation && species.motion === 'walk') {
    const roots = entries.map(({ cell }) => meadowPlantFootprint(cell));
    const origin = sample(0.5, true);
    const candidates = [];
    for (let cy = 350; cy <= 766; cy += 16) {
      for (let cx = 115; cx <= 1085; cx += 24) {
        const point = { x: cx, y: cy };
        if (meadowSegmentClear(point, point, roots, size))
          candidates.push({ ...point, gait: 0, direction: 1 });
      }
    }
    candidates.sort(
      (a, b) =>
        Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y),
    );
    stationaryLocation = candidates.find(
      (point) => meadowVisibleFraction([point], size, entries) === 1,
    );
  }
  let y = trail.y;
  // Match the 80-unit swept box used by animalTrail, independent of CSS width.
  a.style.width = ((80 * (rootOnly ? size : 1)) / W) * 100 + '%';

  let elapsed = i * 5.7,
    previous = 0,
    held = false,
    ready = false;
  let pause = 0,
    cooldown = 0,
    contactCell = null;
  a.addEventListener('pointerdown', (e) => {
    held = true;
    a.setPointerCapture(e.pointerId);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    a.addEventListener(event, () => (held = false));
  // Keep the accessible hit target in the DOM. Composite its pixels at foot depth.
  art.style.opacity = '0';
  let x = start,
    right = true;
  function prepare(t, light) {
    const dt = Math.min(0.16, Math.max(0, t - previous));
    previous = t;
    if (!ready || !(held || a.matches(':hover,:focus-visible'))) {
      ready = true;
      cooldown = Math.max(0, cooldown - dt);
      pause = Math.max(0, pause - dt);
      if (!pause) {
        contactCell = null;
        elapsed += dt;
      }
      const fly = species.motion === 'fly';
      const p = elapsed * (fly ? 0.32 : 0.19);
      const progress = 0.5 + 0.49 * Math.sin(p);
      const forward = Math.cos(p) > 0;
      const location = (reduced.matches && stationaryLocation) || sample?.(progress, forward);
      x = location?.x ?? start + length * progress;
      y = location?.y ?? trail.y;
      if (!location || location.direction) right = location ? location.direction > 0 : forward;
      move.y = y;
      if (rootOnly) a.style.zIndex = String(Math.round(y * 100));
      // Cosmetic contact only: pause beside a plant, never enter its root.
      if (rootOnly && species.motion === 'walk' && dt > 0 && !cooldown) {
        contactCell = entries.find(({ cell }) => {
          const root = meadowPlantFootprint(cell);
          const dx = Math.abs(x - root.x);
          const dy = Math.abs(y - root.y);
          return (
            dx < root.rx + 42 * size + 32 &&
            dy < root.ry + 15 * size + 22 &&
            (dx >= root.rx + 42 * size || dy >= root.ry + 15 * size)
          );
        })?.cell;
        if (contactCell) {
          pause = 1.1;
          cooldown = 9;
        }
      }
      a.style.left = (x / W) * 100 + '%';
      a.style.top = ((y - 40 * size) / H) * 100 + '%';

      const gait =
        species.motion === 'walk'
          ? pause
            ? 0
            : ((location?.gait ?? (right ? x : -x)) * Math.PI) / (18 * size)
          : elapsed * 9;
      if (id !== 'meadow' || !drawMeadowAnimal(art, species, appearance, light, gait))
        drawAnimal(art, species, appearance, elapsed, id, light, size, gait);
    }
  }
  function paintAnimal(ctx) {
    ctx.save();
    ctx.translate(x, y - 40 * size);
    ctx.scale(right !== (species.motion === 'swim') ? size : -size, size);
    ctx.drawImage(art, -40, -40);
    ctx.restore();
  }
  function move(t, light, ctx) {
    prepare(t, light);
    paintAnimal(ctx);
  }
  move.y = y;
  move.speciesId = species.id;
  if (rootOnly) {
    move.prepare = prepare;
    move.paintAnimal = paintAnimal;
  }
  move.contact = () => (pause > 0 ? contactCell : null);
  return move;
}

// Back-to-front foot order, recalculated from the moving actor each frame.
// At equal depth an animal appears in front; its ground path still avoids roots.
export function compareGroveActorDepth(a, b) {
  return (
    (a.move?.y ?? a.y) - (b.move?.y ?? b.y) || Number(Boolean(a.move)) - Number(Boolean(b.move))
  );
}

// Reuse one decoded scene across harvests without retaining the entire atlas.
let lastScene;
function animateGrove(
  stage,
  canvas,
  id,
  preview,
  entries,
  patterns,
  title,
  visitors,
  stillAt = null,
  trial,
  lastEvent,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const deep = ['abyss', 'vent'].includes(id);
  const scale = canvas.width / W;
  ctx.scale(scale, scale);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visual = {
    start: performance.now(),
    openedAt: Date.now(),
    still: stillAt !== null,
    reduced: () => reduced.matches,
    harvestId: lastEvent?.type === 'harvest' ? lastEvent.treeId : null,
  };
  const layer = () => {
    const surface = document.createElement('canvas');
    surface.width = canvas.width;
    surface.height = canvas.height;
    return surface.getContext('2d');
  };
  const brush = { oval, line, poly, gradient, glow, noise, star };

  let tap;
  if (stillAt === null)
    stage.addEventListener('pointerdown', (event) => {
      if (reduced.matches || event.target.closest('button')) return;
      const rect = canvas.getBoundingClientRect();
      tap = {
        time: performance.now() / 1000,
        x: ((event.clientX - rect.left) * W) / rect.width,
        y: ((event.clientY - rect.top) * H) / rect.height,
      };
    });
  let background,
    parts,
    reflect,
    ready = false;
  let meadowReady = id !== 'meadow';
  let platesReady = false;
  const richness = Math.min(
    1,
    entries.reduce((sum, entry) => sum + ((entry.growth?.stage ?? 5) + 1) / 6, 0) / 25,
  );
  const loader = stage === canvas ? null : n('div', '森を読み込んでいます…', 'nx-grove-loader');
  if (loader) {
    loader.setAttribute('role', 'status');
    stage.setAttribute('aria-busy', 'true');
    stage.append(loader);
  }
  const sky = skyWindows[id] ? new Path2D(skyWindows[id]) : null;
  let planes;
  const land = layer();
  land.scale(scale, scale);
  let actors;
  let atlas = cropAtlas;
  let key = '',
    light,
    checked = -Infinity;
  function paint(time) {
    if (!ready) return;
    if (time - checked >= 10000) {
      checked = time;
      light = groveLight(Date.now(), document.getElementById('startupWeather')?.dataset, preview);
    }
    const { night, phase, weather } = light;
    const t = reduced.matches ? 0 : time / 1000;
    const next = [
      phase,
      reduced.matches,
      weather,
      light.dusk > 0.5,
      Math.round(light.dusk * 30),
      Math.round(light.twilight * 55),
      Math.round(light.x),
    ].join('/');
    if (key !== next) {
      key = next;
      const trees = treesFor(entries, id, light, atlas, visual);
      actors = [...trees, ...visitors.map((move) => ({ move, y: move.y ?? 800 }))].sort(
        (a, b) => a.y - b.y,
      );
      stage.dataset.phase = deep ? '深海' : phase;
      stage.dataset.weather = ['未取得', '晴れ', '曇り', '雨', '雪'][weather];
      title.textContent =
        stage.dataset.phase +
        (deep || preview
          ? ''
          : weather
            ? ' ・ 大阪の予報 ' + stage.dataset.weather
            : ' ・ 大阪時間');
      if (!deep && !preview) {
        const minutes = Math.round(light.sunset);
        title.title =
          '大阪の日の入り（推定） ' +
          Math.floor(minutes / 60) +
          '時' +
          String(minutes % 60).padStart(2, '0') +
          '分';
      }
      land.clearRect(0, 0, W, H);
      const colors =
        environments[id] ||
        (deep ? ['#051728', '#113454', '#06273e'] : ['#a6efff', '#238fa6', '#135377']);
      land.fillStyle = gradient(land, 0, 0, H, colors);
      land.fillRect(0, 0, W, H);
      if (background) land.drawImage(background, 0, 0, W, H);
      parts?.base(land);
      planes = splitPainting(land, id, light, layer, scale);
    }
    const visible =
      sky && (night || light.dusk > 0.5)
        ? skyPatterns(patterns, light.seconds, planes.slots.length)
        : [];
    stage.dataset.stars = visible.map((p) => p.id).join(' ');
    planes.air?.(ctx);
    if (visible.length) drawConstellations(ctx, visible, t, light.dusk, sky, planes.slots);
    planes.ridge(ctx);
    planes.field(ctx);
    ctx.save();
    ctx.globalAlpha = 1 - light.dusk * 0.36;
    parts?.draw(ctx, t, osakaSeconds(Date.now()));
    reflect?.(ctx, t);
    ctx.restore();
    animateLandscape(ctx, id, light, t, reduced.matches ? null : tap, brush);
    const player = trial?.player;
    const effect = player?.update(time, reduced.matches);
    const tilt = effect ? (x) => player.treeTilt(effect, x) : null;
    for (const visitor of visitors) visitor.prepare?.(t, light);
    if (visitors.some((visitor) => visitor.prepare)) actors.sort(compareGroveActorDepth);
    for (const actor of actors) {
      if (actor.tree) {
        const contact =
          !reduced.matches && visitors.some((move) => move.contact?.() === actor.cell) ? 1 : 0;
        actor.tree(ctx, t, tilt, time, contact);
      } else if (actor.move.paintAnimal) actor.move.paintAnimal(ctx);
      else actor.move(t, light, ctx);
    }
    if (effect) player.paint(ctx, effect);
    planes.front(ctx);
    if (id !== 'volcano') atmosphere(ctx, id, t, weather, richness, light.night);
  }
  // Only the active, visible dialog needs a frame loop.

  function frame() {
    if (!stage.isConnected || !stage.closest('dialog[open]')) return;
    if (!document.hidden && !stage.hidden) paint(performance.now());
    setTimeout(() => requestAnimationFrame(frame), reduced.matches ? 10000 : 55);
  }
  if (trial)
    trial.refresh = () => {
      if (reduced.matches && stage.isConnected && !document.hidden && !stage.hidden)
        paint(performance.now());
    };
  // The atlas loads small plates only. A cached thumbnail also works offline
  // when a full-size scene has never been visited.
  function reveal() {
    platesReady = true;
    if (!meadowReady) return;
    ready = true;
    canvas.dataset.motion = parts ? 'layers' : 'base';
    paint(stillAt ?? performance.now());
    loader?.remove();
    stage.setAttribute('aria-busy', 'false');
  }
  function loadPlate(small, repair = false) {
    const picture = new Image();
    const timeout = setTimeout(() => finish(false), 8000);
    function finish(ok) {
      clearTimeout(timeout);
      picture.onerror = picture.onload = null;
      if (repair) {
        if (ok) parts = repairedArt(id, background, picture);
      } else {
        if (!ok && !small) return loadPlate(true);
        canvas.dataset.art = ok ? (small ? 'thumbnail' : 'full') : 'fallback';
        if (ok) {
          background = picture;
          if (stillAt !== 0) reflect = reflections(id, picture);
          if (!small && Object.hasOwn(backOrigins, id)) return loadPlate(false, true);
        }
      }
      if (!small && ok && (!Object.hasOwn(backOrigins, id) || parts))
        lastScene = { id, background, parts, reflect };
      reveal();
    }
    picture.onload = () => finish(true);
    picture.onerror = () => finish(false);
    picture.src = new URL(
      '../../assets/grove-worlds/' + id + (small ? '-small' : repair ? '-back' : '') + '.webp',
      import.meta.url,
    ).href;
  }
  // A failed or unavailable art request retains the previous vector render.
  // The lazy atlas is shared by all four crops and reuses the existing cache.
  if (entries.some(({ species }) => cropVisualRow(id, species.id) !== null)) {
    canvas.dataset.cropArt = atlas ? 'ready' : 'loading';
    if (!atlas)
      void loadCropAtlas().then((image) => {
        atlas = image;
        canvas.dataset.cropArt = image ? 'ready' : 'fallback';
        if (!image) return;
        key = '';
        // Do not reset genuine growth age, but give the harvest animation a
        // chance to play when the requested art has finished loading.
        if (visual.harvestId) visual.start = performance.now();
        paint(stillAt ?? performance.now());
      });
  }
  if (id === 'meadow') {
    canvas.dataset.meadowArt = 'loading';
    void Promise.all([
      loadMeadowArt(entries, visual.harvestId),
      loadMeadowAnimals(visitors.map((move) => move.speciesId)),
    ]).then((results) => {
      const complete = results.every(Boolean);
      meadowReady = true;
      canvas.dataset.meadowArt = complete ? 'ready' : 'fallback';
      if (!complete && loader) loader.textContent = '一部の描画素材を読み込めませんでした';
      if (platesReady) reveal();
    });
  }
  if (stillAt === null && lastScene?.id === id) {
    ({ background, parts, reflect } = lastScene);
    canvas.dataset.art = 'full';
    reveal();
  } else loadPlate(stillAt !== null);
  if (stillAt === null) requestAnimationFrame(frame);
}
export function skyPatterns(patterns, seconds, limit = 5) {
  if (!limit) return [];
  if (patterns.length <= limit) return patterns;
  const start = (Math.floor(seconds / 60) * limit) % patterns.length;
  return patterns.concat(patterns).slice(start, start + limit);
}
function drawConstellations(ctx, patterns, t, dusk, sky, slots) {
  const { sin } = Math;
  ctx.save();
  ctx.clip(sky);
  ctx.globalAlpha = Math.min(1, (dusk - 0.5) * 2);
  ctx.shadowColor = '#8ecaff';
  ctx.shadowBlur = 6;
  const count = Math.min(patterns.length, 5);
  for (let i = 0; i < count; i++) {
    const slot = slots[Math.floor(((i + 0.5) * slots.length) / count)];
    const size = (slot.r - 7) / 50;
    const points = patterns[i].points.map(([x, y]) => [
      slot.x + (x - 50) * size,
      slot.y + (y - 50) * size,
    ]);
    line(ctx, '#dcf5ff85', 1.5, ...points);
    for (const [x, y] of points)
      star(ctx, x, y, Math.min(4, slot.r * 0.083) + 0.35 * sin(t * 0.91 + x), '#fff6c3');
  }
  ctx.restore();
}
function drawAnimal(canvas, species, appearance, t, id, light, size, gait) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 80, 80);
  ctx.save();
  const beat = Math.sin(gait),
    step = beat * 2.6;
  const natural = {
    fennec: '#efd3a2',
    cow: '#f8edd3',
    pig: '#e49884',
    frog: '#72ac45',
    'tree-frog': '#77bb54',
    'steam-frog': '#99b06a',
    'pearl-turtle': '#7eb886',
    'polar-bear': '#fbfffa',
    'snow-rabbit': '#fbf6ee',
    'aurora-fox': '#a5dce7',
    camel: '#cba16a',
    panda: '#fff8e7',
    'fire-lizard': '#ef8456',
    'fire-bird': '#f5974f',
    deer: '#b88760',
    'sakura-deer': '#daa8ac',
    squirrel: '#c58454',
    'white-eye': '#a9c65a',
    'bamboo-owl': '#8cae86',
    'glow-jelly': '#9deee8',
    anglerfish: '#748eaa',
    gull: '#f2f2e5',
  };
  const color =
    appearance.color ||
    natural[species.id] ||
    (species.motion === 'swim' ? '#66b5c6' : species.motion === 'fly' ? '#dfad61' : '#c8a07b');
  ctx.translate(40, 52);
  const coat = gradient(ctx, 0, -31, 10, ['#fff1cf', color, color, '#604536']);

  ctx.scale(1.65, 1.65);
  if (species.motion === 'walk') {
    oval(ctx, 0, 5, 14, 2.6, '#17353650');
    ctx.translate(0, -Math.abs(beat) * 1.3);
  }
  if (species.id === 'camel') {
    oval(ctx, -4, -7, 12, 7, coat);
    oval(ctx, -8, -13, 5, 6, coat);
    oval(ctx, 1, -13, 5, 6, coat);
    line(ctx, color, 5, [5, -9], [9, -20]);
    oval(ctx, 12, -20, 5, 3, coat);
    oval(ctx, 13, -21, 0.9, 0.9, '#192b32');
    for (const x of [-10, -4, 3, 7]) line(ctx, color, 2.6, [x, -4], [x + step * Math.sign(x), 4]);
  } else if (species.id === 'fennec' || species.id.includes('fox')) {
    oval(ctx, -5, -3, 10, 5, coat);
    oval(ctx, -14, -6, 7, 3, coat, -0.4);
    poly(ctx, color, [
      [1, -7],
      [1, -20],
      [7, -13],
      [12, -20],
      [13, -6],
      [16, -3],
      [7, 0],
    ]);
    poly(ctx, '#e8ae91', [
      [3, -17],
      [4, -9],
      [7, -12],
    ]);
    poly(ctx, '#e8ae91', [
      [11, -17],
      [9, -10],
      [12, -9],
    ]);
    oval(ctx, 11, -6, 1.2, 1.2, '#192b32');
    oval(ctx, 16, -3, 1.5, 1.1, '#192b32');
    for (const x of [-8, 4]) line(ctx, color, 3, [x, 0], [x + step * Math.sign(x), 4]);
  } else if (species.id === 'panda') {
    oval(ctx, -4, -4, 11, 7, coat);
    for (const x of [-9, 1]) oval(ctx, x, 1, 4, 3, '#29363b');
    for (const x of [0, 12]) oval(ctx, x, -13, 4, 4, '#29363b');
    oval(ctx, 6, -8, 9, 7, coat);
    for (const x of [2, 10]) {
      oval(ctx, x, -8, 3, 3, '#29363b');
      oval(ctx, x + 0.6, -8, 0.8, 0.8, '#fff');
    }
    oval(ctx, 7, -4, 2, 1.5, '#29363b');
  } else if (species.id.includes('deer')) {
    oval(ctx, -5, -7, 11, 5, coat);
    line(ctx, color, 5, [4, -7], [8, -15]);
    oval(ctx, 11, -15, 5, 4, coat);
    for (const x of [-9, -3, 3, 7]) line(ctx, color, 2, [x, -4], [x + step * Math.sign(x), 4]);
    for (const x of [7, 13]) {
      line(ctx, '#8c6547', 1.5, [x, -16], [x, -27]);
      line(ctx, '#8c6547', 1.3, [x, -22], [x - 4, -25]);
    }
    oval(ctx, 13, -16, 1, 1, '#192b32');
  } else if (species.id.includes('lizard')) {
    line(ctx, color, 3, [-8, -4], [-15, -4], [-19, 1]);
    oval(ctx, -2, -4, 11, 4, coat);
    oval(ctx, 10, -5, 5, 4, coat);
    for (const x of [-7, 5]) line(ctx, color, 2, [x, -2], [x - 3, 3], [x + 1, 4]);
    oval(ctx, 12, -6, 1.2, 1.2, '#192b32');
  } else if (species.id === 'squirrel') {
    oval(ctx, -11, -10, 6, 12, coat, -0.5);
    oval(ctx, -1, -4, 8, 7, coat);
    oval(ctx, 8, -10, 6, 6, coat);
    oval(ctx, 5, -17, 2.4, 4, coat);
    oval(ctx, 11, -17, 2.4, 4, coat);
    oval(ctx, 10, -11, 1.3, 1.3, '#192b32');
    oval(ctx, 5, 2, 5, 3, coat);
  } else if (species.id === 'glow-jelly') {
    oval(ctx, 0, -10, 10, 7, coat);
    for (const x of [-6, -2, 2, 6]) line(ctx, color, 1.8, [x, -6], [x + step, 0], [x - 1, 5]);
    oval(ctx, 0, -12, 4, 2, '#edffff');
  } else if (/cow|pig|horse|sheep|tapir/.test(species.id)) {
    const wool = species.id.includes('sheep'),
      horse = species.id.includes('horse');
    line(ctx, coat, 1.6, -13, -9, -17, -6, -18, step);
    for (const [i, x] of [-12, -7, 2, 6].entries()) {
      const foot = x + (i % 2 ? step : -step);
      line(ctx, i % 2 ? coat : '#604b45', 2.7, x, -6, foot, 4);
      oval(ctx, foot, 4, 1.8, 1.1, '#483833');
    }
    oval(ctx, -4, -8, 12, 7, coat);
    if (wool)
      for (let j = 0; j < 10; j++)
        oval(ctx, -4 + 10 * Math.cos(j * 0.63), -9 + 5 * Math.sin(j * 0.63), 4, 4, coat);
    if (species.id === 'cow') for (const x of [-10, 0]) oval(ctx, x, -9, 3.8, 4, '#473c36', 0.34);
    const head = horse ? -16 : -10;
    line(ctx, coat, 7, 4, -8, 9, head);
    oval(ctx, 11, head, 5, 5, coat);
    oval(ctx, 9, head - 5, 2, 3, coat, -0.6);
    oval(ctx, 15, head + 3, 4, 2.9, horse ? '#835c41' : '#edb6a0');
    oval(ctx, 16, head + 2.5, 0.8, 0.9, '#523736');
    oval(ctx, 12, head - 1, 1, 1.3, '#172e32');
  } else if (/frog/.test(species.id)) {
    oval(ctx, -3, -3, 10, 6, coat);
    oval(ctx, 5, -6, 8, 6, coat);
    oval(ctx, 7, -4, 6, 2.3, '#ffedba');
    oval(ctx, 7, -11, 3.7, 3.7, coat);
    oval(ctx, 8, -11, 2, 2, '#173639');
    oval(ctx, 9, -12, 0.6, 0.6, '#fff');
    for (const x of [-10, 3]) line(ctx, coat, 3, x, -4, x - 4, step, x + 1, 4, x + 6, 4);
  } else if (/duck/.test(species.id)) {
    oval(ctx, -1, -4, 12, 6, coat);
    oval(ctx, 0, -5, 7, 4, '#ffebbfaa', beat * 0.2);
    oval(ctx, -9, -11, 5, 5, coat);
    oval(ctx, -10, -12, 1, 1, '#1d303b');
    oval(ctx, -15, -9, 4, 1.6, '#f4a040');
    line(ctx, '#defaffac', 0.8, -16, 2, 14, 2);
  } else if (species.id.includes('turtle')) {
    for (const x of [-6, 7]) oval(ctx, x, -2, 3, 6, coat, beat * 0.6);
    oval(ctx, 1, -6, 11, 7, coat);
    for (const x of [-5, 1, 7]) oval(ctx, x, -7, 2.8, 3.8, '#25483699');
    oval(ctx, -12, -6, 4, 4, coat);
    oval(ctx, -13, -7, 1, 1, '#213736');
  } else if (/butterfly|moth|bee|insect|bug|beetle|spider|crab/.test(species.id)) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        line(ctx, '#50393d', 1, 0, -5 + j * 3, side * 9, -7 + j * 4 + step, side * 12, -4 + j * 4);
      if (species.motion === 'fly') {
        oval(ctx, side * 8, -10, 6 + beat * 3, 9, coat, side * 0.65);
        oval(ctx, side * 7, -2, 5 + beat * 2, 5, color);
        oval(ctx, side * 9, -11, 2, 2, '#fff5c5');
      }
      line(ctx, '#553c38', 0.8, 0, -10, side * 5, -16);
    }
    oval(ctx, 0, -4, species.motion === 'fly' ? 2 : 7, 8, coat);
    oval(ctx, 0, -10, 3, 3, '#382e38');
  } else if (species.motion === 'fly' || /chicken|peacock/.test(species.id)) {
    poly(ctx, color, [
      [-16, -8 + beat * 9],
      [-6, -4],
      [0, -9],
      [6, -5],
      [17, -8 + beat * 9],
      [11, 0],
      [0, 3],
      [-11, 0],
    ]);
    oval(ctx, -1, -4, 9, 5, coat);
    oval(ctx, 1, -2, 6, 2.4, '#fff4d8');
    oval(ctx, 5, -7, 4.5, 4, coat);
    oval(ctx, 5, -7, 1, 1, '#162e35');
    poly(ctx, '#efc46a', [
      [8, -6],
      [12, -4],
      [8, -3],
    ]);
  } else if (species.motion === 'swim') {
    oval(ctx, -1, -4, 13, 6, coat);
    poly(ctx, color, [
      [9, -4],
      [16 + step, -12],
      [16 + step, 4],
    ]);
    oval(ctx, -2, -2, 9, 2, '#daf4eb80');
    oval(ctx, 1, -4, 4, 2, '#28537880', beat * 0.6);
    oval(ctx, -8, -5, 1.3, 1.3, '#183646');
    if (species.id === 'anglerfish') {
      line(ctx, color, 1.5, [-5, -9], [-10, -17], [-16, -14]);
      oval(ctx, -16, -14, 2.7, 2.7, '#d9ffe5');
    }
  } else {
    const rabbit = /rabbit|hare/.test(species.id),
      cat = /cat|lion/.test(species.id);
    const ear = rabbit ? 7 : cat ? 4 : 2.7;
    for (const x of [-9, 4]) {
      line(ctx, '#765446', 2.5, x, -3, x - step, 4);
      line(ctx, coat, 3, x, -3, x + step, 4, x + step + 2, 4);
    }
    if (cat) line(ctx, coat, 2.4, -10, -3, -17, -7, -18, -12, -15, -14);
    else oval(ctx, -14, -4, 3.5, 3.4, '#fff3da');
    oval(ctx, -4, -4, 10, 6, coat, -0.09);
    oval(ctx, -8, -3, 5.5, 5.7, coat);
    oval(ctx, 5, -8, 7, 6.6, coat);
    for (const x of [2, 8]) {
      const lean = (x - 6) * 0.12 + beat * 0.09;
      oval(ctx, x, -12 - ear * 0.65, 2.45, ear, coat, lean);
      oval(ctx, x, -12 - ear * 0.65, 1.12, ear * 0.79, '#e19f93', lean);
    }
    oval(ctx, 9, -5, 4.3, 2.8, '#ffecca');
    oval(ctx, 12.5, -6, 1.3, 1, '#694539');
    oval(ctx, 7, -9, 1.55, 1.85, '#252332');
    oval(ctx, 7.4, -9.6, 0.55, 0.6, '#ffffff');
    for (const dy of [-1, 1]) line(ctx, '#fff5dbbd', 0.42, 9, -5, 16, -5 + dy * 1.6);
  }
  ctx.restore();
  lighting(ctx, id, light, size);
}
function projection(cell) {
  return [(cell.x / W) * 100, (cell.y / H) * 100];
}
export function fusionResult(left, right, growthClockMs) {
  if (
    !left ||
    !right ||
    !treeGrowth({ growthClockMs }, left).mature ||
    !treeGrowth({ growthClockMs }, right).mature
  )
    return null;
  const recipe = CELESTIAL_FUSIONS.find(
    ([a, b]) =>
      (a === left.speciesId && b === right.speciesId) ||
      (b === left.speciesId && a === right.speciesId),
  );
  return recipe && speciesById.get(recipe[2]);
}

function foodName(id) {
  return REAL_INGREDIENTS.find((item) => item.id === id)?.name;
}
function harvestGuide(biome, entries, animals) {
  const guide = n('details', '', 'nx-grove-guide');
  const native = TREE_SPECIES.find((row) => row.biomeId === biome.id);
  const crops = localCrops(biome.id);
  const species = SPECIES.filter((row) => row.biomeId === biome.id);
  const here = [...new Set(entries.map((row) => row.species.materialName))];
  guide.append(
    n('summary', biome.name + 'で育つもの・採れるもの'),
    n('strong', 'この島の名物'),
    n('p', native.name + ' → ' + native.materialName),
    n('p', '育ちやすい食材　' + crops.map((tree) => tree.materialName).join('・') + '（各8%）'),
    n('strong', 'いま植わっている木の収穫物'),
    n('p', here.join('・') || 'まだ木がありません'),
    n('strong', '出会える動物と現在の活動数'),
  );
  for (const animal of species) {
    const count = animals.filter(
      (row) => row.speciesId === animal.id && row.status === 'active',
    ).length;
    const products = animal.protected
      ? '観察のみ'
      : [foodName(animal.produceId), animal.materialName, foodName(animal.meatId)]
          .filter(Boolean)
          .join('・');
    guide.append(n('p', animal.name + '　' + count + '匹 → ' + products));
  }
  if (species.some((row) => row.food || row.meatId))
    guide.append(
      n('small', '食肉加工は同じ島に同種が活動中で' + MINIMUM_FOOD_POPULATION + '匹以上必要です。'),
    );
  const dishes = crops
    .map(
      (crop) =>
        RECIPES.find((recipe) =>
          recipe.ingredients.some((row) => row.materialId === crop.materialId),
        )?.name,
    )
    .filter(Boolean);
  if (dishes.length)
    guide.append(n('strong', '名産の食材を使う料理'), n('p', [...new Set(dishes)].join('・')));
  return guide;
}
function meadowPlacementPanel(stage, canvas, trees, placement, run, onInspect) {
  const panel = n('section', '', 'nx-grove-placement');
  const saved = new Map((placement.layout ?? []).map((row) => [row.treeId, row.position]));
  const pending = (tree) => placement.layout !== null && !saved.get(tree.id);
  const pendingCount = trees.filter(pending).length;
  const heading = n('strong', pendingCount ? '植栽待ち ' + pendingCount + '本' : '植栽場所');
  const selector = n('select');
  selector.setAttribute('aria-label', '植える個体');
  for (const tree of trees) {
    const name = speciesById.get(tree.speciesId)?.name ?? tree.speciesId;
    selector.append(new Option((pending(tree) ? '未配置・' : '') + name, tree.id));
  }
  selector.value = trees.find(pending)?.id ?? trees[0]?.id ?? '';
  const status = n('small', '既存の個体・植栽権は保持します。');
  status.setAttribute('role', 'status');
  const controls = n('div', '', 'nx-grove-placement-controls');
  controls.hidden = true;
  const marker = n('span', '', 'nx-grove-placement-marker');
  marker.hidden = true;
  marker.setAttribute('aria-hidden', 'true');
  stage.append(marker);
  const inputs = ['横位置（%）', '縦位置（%）'].map((label) => {
    const field = n('label', label);
    const input = n('input');
    input.type = 'number';
    input.min = '0';
    input.max = '100';
    input.step = '0.01';
    input.inputMode = 'decimal';
    field.append(input);
    controls.append(field);
    return input;
  });
  let target = null;
  let choosing = false;
  const confirm = button('この場所に植える', () => {
    if (!target) return;
    run('plant-position', {
      island: placement.island,
      treeId: selector.value,
      mode: 'manual',
      target,
    });
    end();
  });
  confirm.disabled = true;
  const auto = button('自動で場所を選ぶ', () => {
    if (selector.value)
      run('plant-position', { island: placement.island, treeId: selector.value, mode: 'auto' });
    end();
  });
  function end() {
    choosing = false;
    controls.hidden = true;
    marker.hidden = true;
    confirm.disabled = true;
    target = null;
  }
  function update(point) {
    target = null;
    confirm.disabled = true;
    if (!point) {
      marker.hidden = true;
      return;
    }
    marker.hidden = false;
    marker.style.left = point.x / 100 + '%';
    marker.style.top = point.y / 100 + '%';
    try {
      const previewLayout = planMeadowLayout({
        activeIds: trees.map((tree) => tree.id),
        baselineIds: trees.map((tree) => tree.id),
        previous: placement.layout,
        treeId: selector.value,
        mode: 'manual',
        target: point,
        seed: placement.seed,
      });
      const previewCell = meadowCell(
        previewLayout.find((row) => row.treeId === selector.value)?.position,
        0,
      );
      if (previewCell) {
        marker.style.width = ((156 * previewCell.size) / W) * 100 + '%';
        marker.style.height = ((80 * previewCell.size) / H) * 100 + '%';
      }
      marker.dataset.valid = 'true';
      status.textContent = '植えられます。確定するまで位置は変わりません。';
      target = point;
      confirm.disabled = false;
    } catch {
      marker.dataset.valid = 'false';
      status.textContent = '植栽できない場所です。空いている地面を指定してください。';
    }
  }
  function begin() {
    choosing = true;
    controls.hidden = false;
    marker.hidden = true;
    status.textContent = '地面をタップ、または座標を入力してください。';
    for (const input of inputs) input.value = '';
    inputs[0].focus();
  }
  for (const input of inputs)
    input.addEventListener('input', () => {
      const values = inputs.map((field) => Number(field.value));
      update(
        inputs.every((field) => field.value !== '' && field.validity.valid)
          ? { x: Math.round(values[0] * 100), y: Math.round(values[1] * 100) }
          : null,
      );
    });
  selector.addEventListener('change', () => {
    end();
    status.textContent = '個体を選びました。配置方法を選んでください。';
  });
  // Explicit planting mode captures only scene content, never the basket or
  // toolbar. It cannot start a harvesting drag or inspect an obscured actor.
  const sceneTarget = (event) =>
    event.target === canvas ||
    Boolean(event.target.closest('.nx-grove-tree-hit, .nx-grove-animal-hit'));
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (!choosing || !sceneTarget(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const point = meadowPosition(
        ((event.clientX - rect.left) / rect.width) * W,
        ((event.clientY - rect.top) / rect.height) * H,
      );
      inputs[0].value = String(point.x / 100);
      inputs[1].value = String(point.y / 100);
      update(point);
    },
    true,
  );
  stage.addEventListener(
    'click',
    (event) => {
      if (choosing && sceneTarget(event)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
  controls.append(
    confirm,
    button('取消', () => {
      end();
      status.textContent = '植栽操作を取り消しました。';
    }),
  );
  panel.append(
    heading,
    selector,
    button('個体を確認', () => {
      end();
      if (!onInspect(selector.value)) status.textContent = '未配置の個体は先に植えてください。';
    }),
    button('場所を指定', begin),
    auto,
    controls,
    status,
  );
  return panel;
}

export function groveScene({
  trees,
  animals,
  biome,
  patterns,
  nightPreview,
  credits,
  inventory,
  growthClockMs,
  regrowingIds,
  demo,
  run,
  lastEvent,
  map,
  paper,
  placement,
}) {
  const root = n('div', '', 'nx-grove-world');
  const stage = n('div', '', 'nx-grove-stage');
  stage.dataset.biome = biome.id;
  if (paper) {
    stage.dataset.stageId = paper.stageId;
    stage.dataset.artVersion = paper.version;
  }
  stage.dataset.terrain =
    biome.id === 'ocean' ? 'open-water' : biome.id === 'abyss' ? 'seafloor' : 'island';
  const canvas = n('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'nx-grove-landscape';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    (paper ? '厚紙の立体模型・' : '斜俯瞰の') + biome.name + '・樹木' + trees.length + '本',
  );
  const stored = placement?.layout ?? null;
  const byId = new Map((stored ?? []).map((row) => [row.treeId, row.position]));
  const natural = stored
    ? trees.map((tree, order) => meadowCell(byId.get(tree.id), order))
    : demo && !paper && biome.id === 'meadow'
      ? naturalMeadowPlots(trees)
      : null;
  const cells = paper?.plots ?? natural ?? forestPlots(biome.id);
  const naturalMode = !paper && biome.id === 'meadow' && (Boolean(placement) || natural !== null);
  if (naturalMode) stage.dataset.placement = 'natural-b';
  const actorLayer = naturalMode ? n('div', '', 'nx-grove-actor-layer') : stage;
  const entries = trees
    .slice(0, cells.length)
    .map((tree, i) => ({
      tree,
      cell: paper ? cells.find((cell) => cell.i === paper.positions[tree.id]) : cells[i],
      species: speciesById.get(tree.speciesId),
      growth:
        !demo && !paper
          ? {
              ...treeGrowth({ growthClockMs }, tree),
              regrowing: regrowingIds?.has(tree.id) === true,
            }
          : null,
    }))
    .filter((e) => e.species && e.cell);
  const visitors = [];
  stage.append(canvas);
  if (naturalMode) stage.append(actorLayer);
  if (patterns.length && skyWindows[biome.id]) {
    const stars = n('span', '', 'nx-grove-sr');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', '獲得した星空 ' + patterns.map((p) => p.name).join('、'));
    stage.append(stars);
  }
  const stageTitle = n('div', '', 'nx-grove-stage-title');
  const skyLabel = n('small');
  stageTitle.append(
    n(
      'strong',
      (paper ? (paper.version === 'premium' ? 'B11' : 'B11 春の紙庭園') : biome.name) +
        '　' +
        trees.length +
        '/' +
        (natural ? 25 : cells.length),
    ),
    skyLabel,
  );

  stage.append(stageTitle);
  const basket = button(
    '収穫かご',
    () => {
      if (selected) harvest(selected);
    },
    'nx-grove-basket',
  );
  basket.setAttribute('aria-label', '選んだ木を収穫かごへ');
  basket.disabled = credits.length === 0;
  basket.append(n('small', '収穫権：' + credits.length + '回'));
  if (!paper) basket.classList.add('nx-grove-upper-basket');
  stage.append(basket);
  const announcement = n('div', '', 'nx-grove-scene-live');
  announcement.setAttribute('role', 'status');
  stage.append(announcement);
  if (paper?.onPlant) {
    const occupied = new Set(Object.values(paper.positions));
    for (const cell of cells) {
      if (occupied.has(cell.i)) continue;
      const spot = button('＋', () => paper.onPlant(cell.i));
      spot.setAttribute('aria-label', '空き地 ' + (cell.i + 1) + ' に植樹');
      spot.dataset.plotId = String(cell.i);
      spot.style.cssText =
        'position:absolute;z-index:95;transform:translate(-50%,-50%);border-radius:50%;' +
        'min-width:28px;min-height:28px;padding:0;background:#fff9dc;color:#54754f;' +
        'border:1px dashed #78996d;';
      if (paper.version === 'premium') {
        spot.style.background = '#f7efd6cf';
        spot.style.color = '#3e4c2c';
        spot.style.border = '1px solid #6e7756';
        spot.style.boxShadow = '0 1px 4px #49432b36';
      }
      spot.style.left = (cell.x / W) * 100 + '%';
      spot.style.top = (cell.y / H) * 100 + '%';
      stage.append(spot);
    }
  }
  const inspector = n('div', '', 'nx-grove-inspector');
  inspector.setAttribute('role', 'region');
  inspector.setAttribute('aria-label', '木と動物の情報');
  const prompt = n(
    'p',
    '木にカーソルを合わせて素材を確認。クリックで収穫、木をドラッグして合成。',
    'nx-grove-tip',
  );
  const buttons = new Map();
  let selected = null,
    candidate = null,
    drag = null,
    picking = false;
  function allowed(e) {
    return (
      credits.length > 0 &&
      (!e.growth || e.growth.mature) &&
      (!e.species.season ||
        e.species.season === seasonForMonth(Number(jstDate(Date.now()).slice(5, 7))))
    );
  }
  function harvest(e) {
    if (!allowed(e)) return;
    run('harvest', { treeId: e.tree.id, ordinal: credits[0] });
  }
  function fusion(a, b) {
    if (!a || !b || a === b) return;
    const result = fusionResult(a.tree, b.tree, growthClockMs);
    if (!result) return;
    if (
      demo ||
      window.confirm(
        a.species.name + 'と' + b.species.name + 'を消費して' + result.name + 'にしますか？',
      )
    )
      run('fusion', { leftId: a.tree.id, rightId: b.tree.id, island: a.tree.island });
  }
  function mark() {
    for (const [entry, el] of buttons) {
      el.classList.toggle('is-selected', selected === entry);
      el.classList.toggle('is-target', candidate === entry);
      el.classList.toggle(
        'is-compatible',
        !!selected &&
          entry !== selected &&
          !!fusionResult(selected.tree, entry.tree, growthClockMs),
      );
      el.setAttribute('aria-pressed', String(selected === entry));
    }
  }
  function preview(e) {
    if (!e) {
      announcement.textContent = '';
      return;
    }
    announcement.textContent =
      e.species.name +
      '　→　' +
      e.species.materialName +
      ' ×1' +
      (e.growth && !e.growth.mature
        ? '（' + growthLabel(e.growth) + '）'
        : allowed(e)
          ? ''
          : '（現在は収穫不可）');
  }
  function show(e, target = null) {
    inspector.replaceChildren();
    if (!e) {
      inspector.append(
        n('div', '採集・合成', 'nx-grove-inspect-kicker'),
        n('h3', entries.length ? 'どの木を選ぶ？' : 'これから育つ森'),
        ...(entries.length
          ? [prompt, n('p', '木の実や葉を調べると、入手できる素材が表示されます。', 'nx-grove-tip')]
          : [
              n(
                'p',
                '確定したタイマー学習で木を育てて、収穫しましょう。試遊の森では今すぐ体験できます。',
                'nx-grove-tip',
              ),
            ]),
      );
      return;
    }
    const art = n('canvas');
    art.width = 150;
    art.height = 150;
    art.className = 'nx-grove-tree-preview';
    const ac = art.getContext('2d');
    if (ac) {
      ac.translate(75, 124);
      if (!paper && biome.id === 'meadow' && paintMeadowThumbnail(ac, e, 116)) {
        // The painted preview has already been drawn at its root.
      } else {
        ac.scale(paper ? 1.9 : 2.65, paper ? 1.9 : 2.65);
        const crop = cropAtlas ? cropVisualRow(biome.id, e.species.id) : null;
        if (paper) paper.drawTree(ac, e.species, 0, 0);
        else if (crop !== null)
          drawCropFrame(
            ac,
            cropAtlas,
            crop,
            e.growth ? cropFrameForGrowth(e.growth.stage, e.growth.regrowing) : 3,
            49,
            41.5,
          );
        else bed(ac, e.species, biome.id, e.cell.order);
      }
    }
    const material = n('div', '', 'nx-grove-material');
    const token = n('canvas');
    token.width = 64;
    token.height = 64;
    const tc = token.getContext('2d');
    if (tc) {
      tc.translate(32, 32);
      tc.scale(4.8, 4.8);
      fruit(tc, treeKind(e.species.id), 0, 0, 1);
    }
    material.append(
      token,
      n('div', e.species.materialName + ' ×1'),
      n('small', '所持 ' + (inventory[e.species.materialId] || 0)),
    );
    inspector.append(
      n('div', '採集・合成', 'nx-grove-inspect-kicker'),
      art,
      n('h3', e.species.name),
      n(
        'small',
        { mythic: '神話', legendary: '伝説', rare: '希少', common: '通常' }[e.species.rarity] ||
          e.species.rarity,
      ),
      material,
    );
    const h = button(e.species.name + 'を収穫', () => harvest(e), 'nx-grove-harvest');
    h.disabled = !allowed(e);
    inspector.append(h);
    if (e.growth) inspector.append(n('p', growthLabel(e.growth), 'nx-grove-tip'));
    const crop = !paper ? cropVisualRow(biome.id, e.species.id) : null;
    if (!paper && biome.id === 'meadow') {
      const growth = button(
        '成長を見る',
        async () => {
          growth.disabled = true;
          const samples = Array.from({ length: 6 }, (_, stage) => ({
            ...e,
            growth: { stage, regrowing: false },
          }));
          const loaded = await loadMeadowArt(samples, e.tree.id);
          if (!loaded || !art.isConnected) {
            growth.disabled = false;
            return;
          }
          const previewCtx = art.getContext('2d');
          const labels = [
            '芽',
            '生育中',
            '葉の形成',
            '実・穂の形成',
            '成熟間近',
            '収穫可能',
            '収穫後',
          ];
          let index = 0;
          function step() {
            if (!art.isConnected) return;
            const phase = index++;
            previewCtx.setTransform(1, 0, 0, 1, 75, 124);
            previewCtx.clearRect(-75, -124, 150, 150);
            paintMeadowThumbnail(previewCtx, samples[Math.min(5, phase)], 116, phase === 6);
            growth.textContent = labels[phase] + (e.growth ? '（見本）' : '');
            if (index <= 7) {
              if (index === 7)
                setTimeout(() => {
                  if (!art.isConnected) return;
                  previewCtx.clearRect(-75, -124, 150, 150);
                  paintMeadowThumbnail(previewCtx, e, 116);
                  growth.disabled = false;
                  growth.textContent = '成長を見る';
                }, 2500);
              else setTimeout(step, 1100);
            }
          }
          step();
        },
        'nx-grove-secondary',
      );
      inspector.append(growth);
    } else if (crop !== null) {
      const growth = button(
        '成長を見る',
        async () => {
          growth.disabled = true;
          const atlas = await loadCropAtlas();
          if (!atlas || !art.isConnected) {
            growth.disabled = false;
            return;
          }
          const previewCtx = art.getContext('2d');
          const phases = [
            0,
            1,
            2,
            3,
            4,
            e.growth ? cropFrameForGrowth(e.growth.stage, e.growth.regrowing) : 3,
          ];
          const names = e.growth
            ? [
                '芽（見本）',
                '生育中（見本）',
                '実・穂の形成（見本）',
                '成熟（見本）',
                '収穫後（見本）',
              ]
            : ['芽', '生育中', '実・穂の形成', '収穫可能', '収穫後'];
          let index = 0;
          function step() {
            if (!art.isConnected) return;
            const phase = phases[index++];
            previewCtx.setTransform(1, 0, 0, 1, 75, 124);
            previewCtx.clearRect(-75, -124, 150, 150);
            drawCropFrame(previewCtx, atlas, crop, phase, 138, 117);
            growth.textContent = names[phase];
            if (index < phases.length) setTimeout(step, 1000);
            else {
              growth.disabled = false;
              growth.textContent = '成長を見る';
            }
          }
          step();
        },
        'nx-grove-secondary',
      );
      inspector.append(growth);
    }
    const result = target && fusionResult(e.tree, target.tree, growthClockMs);
    if (target) {
      const box = n('div', '', 'nx-grove-fusion-preview');
      box.append(
        n('small', '合成プレビュー'),
        n('strong', e.species.name + ' ＋ ' + target.species.name),
        n('p', result ? '→ ' + result.name : 'この組み合わせは合成できません'),
      );
      if (result) box.append(button('この2本を合成', () => fusion(e, target), 'nx-grove-harvest'));
      inspector.append(box);
    } else
      inspector.append(
        button(
          picking ? '合成相手の選択をやめる' : '合成相手を選ぶ',
          () => {
            picking = !picking;
            show(e);
          },
          'nx-grove-secondary',
        ),
        n(
          'small',
          picking
            ? '別の木を選んでください。適合する木が光ります。'
            : '木を別の木に重ねると合成結果を確認できます。',
        ),
      );
  }
  function choose(e) {
    if (picking && selected && selected !== e) {
      candidate = e;
      picking = false;
      show(selected, e);
      mark();
      return;
    }
    selected = e;
    candidate = null;
    picking = false;
    show(e);
    mark();
    preview(e);
  }
  function ghost(e) {
    const art = n('canvas');
    art.width = 130;
    art.height = 130;
    art.className = 'nx-grove-drag-ghost';
    const ac = art.getContext('2d');
    if (ac) {
      ac.translate(65, 112);
      if (!paper && biome.id === 'meadow' && paintMeadowThumbnail(ac, e, 102)) {
        // Use the actual painted sprite for drag feedback.
      } else {
        ac.scale(paper ? 1.7 : 2.3, paper ? 1.7 : 2.3);
        const crop = cropAtlas ? cropVisualRow(biome.id, e.species.id) : null;
        if (paper) paper.drawTree(ac, e.species, 0, 0);
        else if (crop !== null) drawCropFrame(ac, cropAtlas, crop, 3, 49, 41.5);
        else bed(ac, e.species, biome.id, e.cell.order);
      }
    }
    stage.append(art);
    return art;
  }
  function positionGhost(event) {
    const rect = stage.getBoundingClientRect();
    drag.ghost.style.left = event.clientX - rect.left + 'px';
    drag.ghost.style.top = event.clientY - rect.top + 'px';
  }
  function stopDrag(event, commit) {
    if (!drag) return;
    const active = drag;
    drag = null;
    active.ghost?.remove();
    stage.classList.remove('is-dragging');
    basket.classList.remove('is-target');
    if (active.moved) {
      const target = commit
        ? document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest('.nx-grove-tree-hit, .nx-grove-basket')
        : null;
      const dest = [...buttons].find(([, el]) => el === target)?.[0];
      if (target === basket) {
        harvest(active.entry);
        return;
      }
      if (dest && dest !== active.entry) {
        candidate = dest;
        selected = active.entry;
        show(selected, candidate);
        mark();
        preview(dest);
        return;
      }
      candidate = null;
      show(selected);
      mark();
    } else if (commit) choose(active.entry);
  }
  for (const entry of entries) {
    const [x, y] = projection(entry.cell);
    const el = button(
      '',
      (event) => {
        if (event.detail === 0 && !drag) choose(entry);
      },
      'nx-grove-tree-hit',
    );
    el.setAttribute('aria-label', entry.species.name + 'を選択');
    el.dataset.treeId = entry.tree.id;
    if (entry.growth) {
      el.dataset.growthStage = String(entry.growth.stage);
      el.title = growthLabel(entry.growth);
    }
    el.style.width = (paper ? Math.max(7, entry.cell.size * 17) : 7.6) + '%';
    el.style.height = (paper ? Math.max(12, entry.cell.size * 28) : 11.8) + '%';
    el.style.left = x + '%';
    el.style.top = y + '%';
    if (!paper && biome.id === 'meadow') {
      const art = meadowArtFor(entry.species.id, entry.growth, entry.tree.id);
      const geometry = meadowArtGeometry(art, entry.cell);
      el.style.width = (Math.max(30, geometry.width * 0.9) / W) * 100 + '%';
      el.style.height = (Math.max(25, geometry.height) / H) * 100 + '%';
      el.style.left = ((entry.cell.x + geometry.center) / W) * 100 + '%';
      el.style.top = ((entry.cell.y + geometry.bottom) / H) * 100 + '%';
      el.style.transform = 'translate(-50%, -100%)';
    }
    el.style.zIndex = String(
      naturalMode ? Math.round(entry.cell.y * 100) : 100 + Math.round(entry.cell.y / 10),
    );
    el.append(n('span', entry.species.name, 'nx-grove-tree-tag'));
    buttons.set(entry, el);
    actorLayer.append(el);
    el.addEventListener('pointerenter', () => {
      if (!drag) {
        preview(entry);
      }
    });
    el.addEventListener('pointerleave', () => {
      if (!drag) {
        preview(selected);
      }
    });
    el.addEventListener('focus', () => {
      preview(entry);
    });
    el.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      el.setPointerCapture(event.pointerId);
      drag = { entry, x: event.clientX, y: event.clientY, moved: false, ghost: null };
    });
    el.addEventListener('pointermove', (event) => {
      if (!drag || drag.entry !== entry) return;
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 7) {
        drag.moved = true;
        selected = entry;
        picking = false;
        drag.ghost = ghost(entry);
        stage.classList.add('is-dragging');
        mark();
        show(entry);
      }
      if (!drag.moved) return;
      positionGhost(event);
      const hit = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest('.nx-grove-tree-hit, .nx-grove-basket');
      const nextCandidate = [...buttons].find(([a, b]) => b === hit && a !== entry)?.[0] || null;
      basket.classList.toggle('is-target', hit === basket);
      if (nextCandidate !== candidate) {
        candidate = nextCandidate;
        mark();
        show(entry, candidate);
      }
    });
    el.addEventListener('pointerup', (event) => {
      if (drag?.entry === entry) {
        event.preventDefault();
        stopDrag(event, true);
      }
    });
    el.addEventListener('pointercancel', (event) => stopDrag(event, false));
    el.addEventListener('lostpointercapture', (event) => stopDrag(event, false));
  }
  const visibleAnimals = [...animals].sort(
    (a, b) => Number(a.status !== 'active') - Number(b.status !== 'active'),
  );
  const trails = [];
  const roster = n('select');
  roster.setAttribute('aria-label', '島の動物を選択');
  roster.append(new Option('動物を一覧から選ぶ（' + visibleAnimals.length + '匹）', ''));
  function inspectAnimal(animal) {
    const species = SPECIES.find((s) => s.id === animal.speciesId);
    if (!species) return;
    roster.value = animal.id;
    selected = null;
    candidate = null;
    picking = false;
    mark();
    const actions = [];
    if (!species.protected) {
      const population = animals.filter(
        (row) =>
          row.island === animal.island &&
          row.speciesId === animal.speciesId &&
          row.status === 'active',
      ).length;
      const enough = population >= MINIMUM_FOOD_POPULATION;
      if (animal.status === 'resting') actions.push(n('p', '休養中です。素材は採取済みです。'));
      else {
        if (!species.food)
          actions.push(n('p', '素材採取でHPが0になると素材を受け取り、この個体は休養します。'));
        if (species.food || species.meatId)
          actions.push(
            n(
              'p',
              '同じ島の活動中の仲間 ' +
                population +
                '匹 ／ 食肉加工には' +
                MINIMUM_FOOD_POPULATION +
                '匹以上必要です。HPが0になると加工が完了し、個体は島を離れます。',
            ),
          );
      }
      if (species.produceId) {
        const name = foodName(species.produceId);
        const produce = button(
          name + 'を採取する',
          () => run('collect', { animalId: animal.id, collectProduce: true }),
          'nx-grove-harvest',
        );
        produce.disabled = animal.status !== 'active';
        if (!produce.disabled)
          actions.push(
            n(
              'p',
              name +
                'は1匹から採れます。あと' +
                Math.ceil(animal.hp / MATERIAL_COLLECTION_STEP) +
                '回で1つ受け取り、休養に入ります。以後この個体からは採取・加工できません。',
            ),
          );
        actions.push(produce);
      }
      const collect = button(
        species.food
          ? species.name + 'を食肉加工（' + species.materialName + '）'
          : species.name + 'の素材採取',
        () => {
          if (
            !species.food ||
            window.confirm(
              'HPが0になると' +
                species.materialName +
                'を受け取り、この個体は島を離れます。続けますか？',
            )
          )
            run('collect', { animalId: animal.id });
        },
        'nx-grove-harvest',
      );
      collect.disabled = animal.status !== 'active' || (species.food && !enough);
      actions.push(collect);
      if (species.meatId) {
        const meat = button(
          species.name + 'を食肉加工',
          () => {
            if (
              window.confirm(
                '同じ島に同種が5匹以上必要です。HPが0になると肉に加工されます。続けますか？',
              )
            )
              run('collect', { animalId: animal.id, processMeat: true });
          },
          'nx-grove-harvest',
        );
        meat.disabled = collect.disabled || !enough;
        actions.push(meat);
      }
    } else actions.push(n('p', '観察のみ（採取・食肉加工不可）'));
    inspector.replaceChildren(
      n('div', '動物', 'nx-grove-inspect-kicker'),
      n('h3', species.name),
      n('p', 'HP ' + animal.hp + '/' + animal.maxHp + ' ／ ATK ' + animal.attack),
      ...actions,
    );
  }
  roster.addEventListener('change', () => {
    const animal = animals.find((row) => row.id === roster.value);
    if (animal) inspectAnimal(animal);
    else show(null);
  });
  for (const [i, animal] of visibleAnimals.entries()) {
    const species = SPECIES.find((s) => s.id === animal.speciesId);
    if (!species) continue;
    roster.append(
      new Option(
        i +
          1 +
          '　' +
          species.name +
          ' ・ ' +
          (animal.status === 'active' ? 'HP ' + animal.hp : '休養中'),
        animal.id,
      ),
    );
    if (i >= 8) continue;
    const a = button('', () => inspectAnimal(animal), 'nx-grove-animal-hit');
    a.dataset.motion = species.motion;
    a.setAttribute('aria-label', species.name + 'を調べる');
    const art = n('canvas');
    art.width = 80;
    art.height = 80;
    visitors.push(
      paper
        ? paper.visitor(a, art, species, i)
        : wander(
            a,
            art,
            species,
            variantAppearance(species.biomeId, animal.variantId),
            biome.id,
            i,
            entries,
            trails,
            naturalMode,
          ),
    );
    a.append(art, n('span', species.name, 'nx-grove-animal-tag'));
    actorLayer.append(a);
  }
  const trial = demo && !paper ? {} : null;
  if (paper)
    paper.animate({
      stage,
      canvas,
      entries,
      visitors,
      title: skyLabel,
      nightPreview,
      newTreeId: paper.newTreeId,
      season: paper.season,
      harvestId: paper.harvestId,
    });
  else
    animateGrove(
      stage,
      canvas,
      biome.id,
      nightPreview,
      entries,
      patterns,
      skyLabel,
      visitors,
      null,
      trial,
      lastEvent,
    );
  if (lastEvent?.type === 'harvest') {
    const e = entries.find((e) => e.tree.id === lastEvent.treeId);
    if (e) {
      const gain = n('div', '＋1 ' + e.species.materialName, 'nx-grove-gain');
      const [x, y] = projection(e.cell);
      gain.style.left = x + '%';
      gain.style.top = y - 12 + '%';
      stage.append(gain);
      selected = e;
      preview(e);
    }
  }
  if (lastEvent?.type === 'fusion') {
    const e = entries.find((e) => e.tree.id === lastEvent.treeId);
    if (e) {
      const gain = n('div', '合成成功！ ' + e.species.name, 'nx-grove-gain');
      const [x, y] = projection(e.cell);
      gain.style.left = x + '%';
      gain.style.top = y - 12 + '%';
      stage.append(gain);
      selected = e;
    }
  }
  show(selected);
  mark();
  const side = n('div', '', 'nx-grove-side');
  if (placement && trees.length)
    side.append(
      meadowPlacementPanel(stage, canvas, trees, placement, run, (id) => {
        const entry = entries.find((row) => row.tree.id === id);
        if (!entry) return false;
        choose(entry);
        return true;
      }),
    );
  if (map) side.append(map);
  if (trial) {
    import('./grove-phenomena.mjs')
      .then(({ trialPlayer }) => {
        trial.player = trialPlayer(
          biome.id,
          { n, button, oval, line, gradient, star },
          nightPreview,
          trial.refresh,
        );
        if (trial.player) side.prepend(trial.player.panel);
      })
      .catch(() => {
        /* Optional trial may be unavailable offline. */
      });
  }
  if (!paper && animals.length) side.append(roster);
  side.append(inspector);
  if (!paper && lastEvent?.type === 'collect') {
    const current = animals.find((a) => a.id === lastEvent.animalId);
    if (current) inspectAnimal(current);
  }
  if (!paper) side.append(harvestGuide(biome, entries, animals));
  root.append(stage, side);
  return root;
}

// One static, reduced-resolution frame per destination. Never start an overview animation loop.
export function landscapePreview(id, trees, night, sampleMs = 0, layout = null) {
  const canvas = n('canvas');
  canvas.width = 240;
  canvas.height = 160;
  const cells = forestPlots(id);
  const positions = new Map((layout ?? []).map((row) => [row.treeId, row.position]));
  const entries = trees
    .slice(0, 25)
    .map((tree, i) => ({
      cell: layout ? meadowCell(positions.get(tree.id), i) : cells[i],
      species: speciesById.get(tree.speciesId),
      tree,
    }))
    .filter((e) => e.species && e.cell);
  animateGrove(canvas, canvas, id, night, entries, [], n('span'), [], sampleMs);
  return canvas;
}
