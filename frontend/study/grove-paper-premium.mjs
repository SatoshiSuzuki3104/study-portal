// B11 seasonal paper landscapes. Load only the selected map and shared atlas.
const WIDTH = 1200;
const HEIGHT = 800;
const CELL = 384;
const SCALE = 3.35;
const MAPS = {
  春: {
    name: '桜の水車小屋',
    image: 'mill-spring',
    color: '#ffd4df',
    speed: 22,
    deer: [441, 520, 710],
    roots: [
      [548, 225],
      [820, 168],
      [702, 303],
      [1055, 222],
      [405, 384],
      [940, 368],
      [588, 430],
      [1090, 509],
      [822, 581],
      [481, 619],
      [677, 692],
      [949, 696],
    ],
    ripples: [
      [109, 290],
      [170, 445],
      [144, 495],
    ],
  },
  夏: {
    name: 'ひまわりの入江',
    image: 'mill-summer',
    color: '#fff9a5',
    speed: 9,
    deer: [255, 583, 738],
    roots: [
      [398, 227],
      [565, 267],
      [198, 325],
      [720, 365],
      [367, 388],
      [567, 427],
      [119, 496],
      [755, 523],
      [284, 586],
      [469, 668],
      [637, 590],
      [157, 662],
    ],
    ripples: [
      [805, 142],
      [1045, 184],
      [993, 464],
      [1105, 509],
    ],
  },
  秋: {
    name: '実りの棚田',
    image: 'mill-autumn',
    color: '#bd4920',
    speed: 31,
    deer: [100, 285, 741],
    roots: [
      [119, 271],
      [332, 294],
      [561, 337],
      [797, 365],
      [227, 439],
      [677, 474],
      [423, 407],
      [897, 496],
      [105, 629],
      [342, 670],
      [566, 612],
      [735, 683],
    ],
    ripples: [],
  },
  冬: {
    name: '雪あかりの湯',
    image: 'mill-winter',
    color: '#fff',
    speed: 37,
    deer: [429, 530, 699],
    roots: [
      [491, 279],
      [719, 268],
      [871, 382],
      [1053, 360],
      [388, 440],
      [619, 410],
      [758, 522],
      [1110, 515],
      [496, 602],
      [317, 635],
      [688, 696],
      [927, 649],
    ],
    ripples: [
      [128, 281],
      [215, 321],
      [83, 355],
    ],
  },
  庭: {
    name: '和紙の庭園',
    image: 'paper-garden-v2',
    color: '#ffd4df',
    speed: 12,
    deer: [125, 374, 650],
    ripples: [
      [552, 240],
      [593, 442],
      [578, 555],
      [595, 666],
    ],
  },
};

function reflections(ctx, time, night, map) {
  ctx.save();
  ctx.fillStyle = night ? '#c9ecff' : '#fffee2';
  for (const [x, y] of map.ripples) {
    const phase = time * 1.6 + y;
    ctx.globalAlpha = 0.32 + 0.25 * Math.sin(phase);
    ctx.beginPath();
    ctx.ellipse(x + 9 * Math.sin(phase), y + 2 * Math.cos(phase), 22, 1.7, -0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Move the glass bell and its paper strip on two different pivots. The
// original textures come from the selected, already colour-graded landscape.
function beachProps(surface) {
  const base = document.createElement('canvas');
  base.width = 1200;
  base.height = 800;
  const ctx = base.getContext('2d');
  ctx.drawImage(surface, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.arc(340, 109, 22, 0, Math.PI * 2);
  ctx.moveTo(335, 125);
  ctx.lineTo(351, 125);
  ctx.lineTo(368, 170);
  ctx.lineTo(352, 177);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(surface, 301, 91, 15, 89, 317, 85, 52, 96);
  ctx.restore();
  return base;
}

function beachWind(ctx, source, t, wind) {
  ctx.save();
  ctx.translate(340, 74);
  ctx.rotate(0.13 * wind + 0.07 * Math.sin(t * 4));
  ctx.strokeStyle = '#b29866';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 24);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 35, 20.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(source, 318, 87, 44, 44, -22, 13, 44, 44);
  ctx.restore();
  ctx.translate(2, 54);
  ctx.rotate(0.32 * wind + 0.17 * Math.sin(t * 3.7));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(2, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, 9);
  ctx.lineTo(10, 6);
  ctx.lineTo(24, 43);
  ctx.lineTo(11, 48);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(source, 337, 132, 31, 46, -5, 4, 31, 46);
  ctx.restore();
  // Flowers pivot about their own stems with a travelling phase delay.
  for (const [x, y, r] of [
    [927, 727, 42],
    [1002, 698, 43],
    [36, 330, 38],
    [57, 587, 38],
  ]) {
    ctx.save();
    ctx.translate(x, y + r * 0.9);
    ctx.rotate(0.108 * wind + 0.045 * Math.sin(t * 2.2 + x));
    ctx.translate(0, -r * 0.9);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(source, x - r, y - r, 2 * r, 2 * r, -r, -r, 2 * r, 2 * r);
    ctx.restore();
  }
}

function scenery(ctx, source, season, t, wind) {
  ctx.save();
  if (season === '夏') {
    beachWind(ctx, source, t, wind);
    // Receding foam follows the two open sections either side of the pier.
    for (const [x, y, angle, length] of [
      [643, 142, 0.57, 210],
      [889, 443, 1.02, 165],
      [981, 583, 0.66, 94],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      for (let n = 0; n < 3; n++) {
        const age = (t * 0.31 + n / 3) % 1;
        ctx.globalAlpha = 0.74 * Math.sin(age * Math.PI);
        ctx.strokeStyle = '#fffcf0';
        ctx.lineWidth = 1 + age * 3;
        ctx.beginPath();
        for (let k = 0; k <= length; k += 4) {
          const edge = -42 + age * 39 + Math.sin(k / 13 + t) * 4 + Math.cos(k / 6 - t) * 1.7;
          ctx.lineTo(k, edge);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (season === '冬') {
    for (let i = 0; i < 4; i++) {
      const age = (t * 0.24 + i / 4) % 1;
      const x = 142 + i * 37 + Math.sin(t + i) * 13,
        y = 325 - age * 158;
      const mist = ctx.createRadialGradient(x, y, 1, x, y, 25 + age * 37);
      mist.addColorStop(0, '#fffdf2');
      mist.addColorStop(1, '#ffffff00');
      ctx.globalAlpha = 0.44 * Math.sin(age * Math.PI);
      ctx.fillStyle = mist;
      ctx.fillRect(x - 65, y - 65, 130, 130);
    }
  } else if (season === '春') {
    ctx.strokeStyle = '#f9ffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const age = (t * 1.25 + i * 0.37) % 1;
      const x = 86 + i * 5 - 14 * age,
        y = 536 + age * 69;
      ctx.globalAlpha = 0.65 * Math.sin(age * Math.PI);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  } else if (season === '秋') {
    ctx.strokeStyle = '#fff0a4';
    ctx.lineWidth = 2;
    for (let i = 0; i < 66; i++) {
      const x = 385 + i * 6,
        y = 77 + Math.sin(i * 0.76) * 6;
      ctx.globalAlpha = 0.45 + 0.23 * Math.sin(t * 2 - i / 8);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 1, y - 9, x + wind * 5 + 3 * Math.sin(t * 2 - i / 6), y - 16);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The mill bridge hides the channel between the two visible bends.
export function streamPetalPose(age) {
  const fall = Math.min(1, age / 2);
  const drift = Math.max(0, age - 2);
  const bend = Math.max(0, (age - 6) / 4);
  const x =
    104 +
    18 * Math.sin(fall * Math.PI * 2) +
    12 * drift +
    33 * Math.sin(bend * Math.PI) -
    76 * bend ** 2;
  const y = 129 + 154 * fall + 26 * drift + 66 * bend ** 3;
  const opacity = Math.min(1, age * 2, Math.max(0, 3.1 - age, age - 5.9) * 3, (10 - age) * 2);
  return { x, y, opacity, fall };
}

function paperPetal(ctx, night) {
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-8, 1, -6, -11, 0, -5);
  ctx.bezierCurveTo(5, -12, 9, 0, 0, 8);
  ctx.fillStyle = night ? '#bea2cd' : '#ef90ab';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-8, 1, -6, -11, 0, -5);
  ctx.lineTo(-1, 1);
  ctx.fillStyle = night ? '#eadcf6' : '#fff1ef';
  ctx.fill();
}

function streamPetals(ctx, time, night) {
  for (let i = 0; i < 5; i++) {
    const age = (time + i * 2.03) % 10;
    const { x, y, opacity, fall } = streamPetalPose(age);
    if (!opacity) continue;
    ctx.save();
    ctx.translate(x + 9 * Math.sin(i * 4), y);
    const ripple = age - 2;
    if (ripple >= 0 && ripple < 1) {
      ctx.globalAlpha = 0.7 * (1 - ripple);
      ctx.strokeStyle = '#fff5ea';
      ctx.beginPath();
      ctx.ellipse(-12 * ripple, -26 * ripple, 5 + ripple * 21, 2 + ripple * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
    ctx.scale(1, 1 - 0.43 * fall ** 5);
    ctx.rotate(age * 1.5 + i);
    ctx.scale(1 - 0.8 * (1 - fall) * Math.sin(age * 5) ** 2, 1);
    paperPetal(ctx, night);
    ctx.restore();
  }
}

function weather(ctx, time, season, night, wind) {
  const map = MAPS[season];
  const summer = season === '夏';
  if (summer && !night) return;
  ctx.save();
  ctx.fillStyle = map.color;
  for (let i = 0; i < (season === '冬' ? 32 : 12); i++) {
    const phase = time + i * 2.4;
    const x = (110 + wind * 14 + i * 139 + time * (6 + (i % 3) * 3)) % WIDTH;
    const y = summer ? 350 + i * 22 + Math.sin(phase) * 30 : (i * 97 + time * map.speed) % HEIGHT;
    ctx.save();
    ctx.translate(summer ? 360 + Math.sin(phase * 0.35) * 252 + i * 10 : x, y);
    ctx.rotate(phase * 0.7);
    if (summer) {
      ctx.globalAlpha = 0.52 + 0.46 * Math.sin(phase * 2);
      ctx.shadowColor = '#fbff75';
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    if (season === '春' || season === '庭') {
      ctx.scale(0.65 + 0.3 * Math.sin(phase * 2), 0.8);
      paperPetal(ctx, night);
      ctx.restore();
      continue;
    }
    if (season === '秋') {
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(0, -7, 7, 0);
      ctx.quadraticCurveTo(0, 6, -6, 0);
    } else ctx.ellipse(0, 0, 2.7, 2.7, 0, Math.PI * 2, 0, true);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function scatter(ctx, time, color) {
  ctx.globalAlpha = 1 - time;
  ctx.fillStyle = color;
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(angle) * (9 + time * 16),
      -32 - time * (24 + 10 * Math.sin(angle)),
      0.8,
      1.8,
      angle + time * 3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}
const ASSETS = {
  models: new URL('../../assets/grove/paper-models-v2.webp', import.meta.url),
};

// Twelve roots on the six terraced grass beds, with the river and bridge clear.
export const PREMIUM_PLOTS = Object.freeze(
  [
    [162, 267, 0.53],
    [829, 261, 0.53],
    [385, 279, 0.56],
    [1044, 270, 0.55],
    [156, 396, 0.68],
    [850, 384, 0.67],
    [379, 397, 0.68],
    [1067, 390, 0.68],
    [1005, 574, 0.87],
    [170, 562, 0.86],
    [394, 579, 0.89],
    [812, 566, 0.84],
  ].map(([x, y, size], i) => Object.freeze({ i, order: i, x, y, size })),
);

export function seasonalPlots(season) {
  const roots = MAPS[season].roots;
  return roots
    ? roots.map(([x, y], i) => ({ i, order: i, x, y, size: 0.43 + y / 1700 }))
    : PREMIUM_PLOTS;
}

const SPRITES = {
  blossom: [0, 0],
  fruit: [1, 0],
  celestial: [2, 0],
  'white-eye': [0, 1],
  'sakura-deer': [1, 1],
  'petal-butterfly': [2, 1],
};

export function premiumTreeModel(species) {
  if (/cherry|plum|dream/.test(species.id)) return 'blossom';
  if (/star|nebula|meteor|constellation|moon/.test(species.id)) return 'celestial';
  return 'fruit';
}

async function decode(url, width, height) {
  const img = new Image();
  img.src = url.href;
  await img.decode();
  if (img.naturalWidth !== width || img.naturalHeight !== height)
    throw Error('紙庭園の画像サイズが不正です');
  return img;
}

function sprite(ctx, atlas, key, x, y, size) {
  const [col, row] = SPRITES[key];
  ctx.drawImage(atlas, col * CELL, row * CELL, CELL, CELL, x, y, size, size);
}

function contactShadow(ctx, x, y, width, height) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  const shade = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
  shade.addColorStop(0, '#372c219c');
  shade.addColorStop(0.45, '#4a3c3150');
  shade.addColorStop(1, '#372c2100');
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// Grade the atlas once, so a full garden needs no per-frame filter passes.
function modelSource(atlas) {
  let moonlit;
  return (night) => {
    if (!night) return atlas;
    if (moonlit) return moonlit;
    const sheet = document.createElement('canvas');
    sheet.width = atlas.width;
    sheet.height = atlas.height;
    const ctx = sheet.getContext('2d');
    if (!ctx) return atlas;
    ctx.filter = 'brightness(0.78) saturate(0.8) hue-rotate(12deg)';
    ctx.drawImage(atlas, 0, 0);
    moonlit = sheet;
    return sheet;
  };
}

async function cherrySource(season) {
  const column = ['夏', '秋', '冬'].indexOf(season);
  if (column < 0) return null;
  const url = new URL('../../assets/grove/seasonal-cherry.webp', import.meta.url);
  const atlas = await decode(url, 2172, 724);
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = CELL;
  const ctx = sheet.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(atlas, column * 724, 0, 724, 724, 0, 0, CELL, CELL);
  return modelSource(sheet);
}

// Project each cut edge from the root. The light is on the left by day,
// on the right by night. Keep the canopy clear of the next terrace.
export function paperProjection(night, spread, flip) {
  const direction = night ? -1 : 1;
  return [flip ? -spread : spread, 0, -direction * 0.54 * spread, -0.22 * spread, 0, 0];
}

function treeRenderer(models, cherry) {
  // At most three silhouettes per landscape. Preserve the holes between
  // branches, including the winter bare twigs, without reading back pixels.
  const silhouettes = new Map();
  function face(ctx, key, night) {
    if (cherry && key === 'blossom') ctx.drawImage(cherry(night), -26, -50, 52, 52);
    else sprite(ctx, models(night), key, -29, -58, 58);
  }
  function silhouette(key) {
    if (silhouettes.has(key)) return silhouettes.get(key);
    const mask = document.createElement('canvas');
    mask.width = mask.height = 174;
    const ink = mask.getContext('2d');
    if (!ink) return null;
    ink.scale(3, 3);
    ink.translate(29, 58);
    face(ink, key, false);
    ink.globalCompositeOperation = 'source-in';
    ink.fillStyle = '#352339';
    ink.fillRect(-29, -58, 58, 58);
    silhouettes.set(key, mask);
    return mask;
  }
  return (ctx, species, x, y, size = 1, unfolding = 1, night = false, flip = false) => {
    const spread = Math.max(0.12, unfolding);
    const key = premiumTreeModel(species);
    const mask = silhouette(key);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    if (mask) {
      ctx.save();
      ctx.transform(...paperProjection(night, spread, flip));
      ctx.globalAlpha = night ? 0.19 : 0.25;
      ctx.drawImage(mask, -29, -58, 58, 58);
      ctx.restore();
    }
    contactShadow(ctx, 0, -1, 10 * spread, 3);
    ctx.scale(flip ? -spread : spread, Math.max(0.35, spread));
    if (mask) {
      // Offset the backing sheet away from the light, even on mirrored trees.
      ctx.save();
      ctx.globalAlpha = 0.64;
      ctx.drawImage(mask, -29 + (flip === night ? 0.72 : -0.72), -57.18, 58, 58);
      ctx.restore();
    }
    face(ctx, key, night);
    ctx.restore();
  };
}

// Each lane bounds the entire motion, including the turn. Reserve it even
// before planting so adding the last tree cannot displace a visitor.
const AIR = {
  春: [
    [482, 670, 51],
    [112, 240, 361],
  ],
  夏: [
    [753, 986, 104],
    [886, 1010, 420],
  ],
  秋: [
    [585, 800, 124],
    [1025, 1134, 428],
  ],
  冬: [
    [504, 795, 91],
    [112, 261, 295],
  ],
  庭: [
    [536, 688, 133],
    [538, 669, 389],
  ],
};

export function visitorPose(season, key, time) {
  const walking = key === 'sakura-deer';
  const bird = key === 'white-eye';
  const [left, right, level] = walking ? MAPS[season].deer : AIR[season][bird ? 0 : 1];
  const phase = time * (walking ? 0.48 : bird ? 0.83 : 0.64);
  const distance = ((right - left) * (1 - Math.cos(phase))) / 2;
  const direction = Math.sin(phase) < 0 ? -1 : 1;
  const size = walking ? 94 : bird ? 64 : 50;
  return {
    x: left + distance,
    y: level + (walking ? 0 : Math.sin(phase * 2) * (bird ? 12 : 17)),
    direction,
    size,
    // One gait cycle per 44 scene pixels. Feet stop with the body at each turn.
    stride: (direction * distance * Math.PI) / 22,
  };
}

// Hinged cut-paper limbs. Separate front/back legs at the belly seam and
// swing diagonal pairs in opposition. The planted hoof stays at ground level.
function walkingDeer(ctx, atlas, stride) {
  const lift = Math.abs(Math.sin(stride)) * 1.45;
  const legs = [
    [35, 83, 61, 1],
    [86, 152, 108, -1],
    [177, 219, 199, -1],
    [219, 273, 233, 1],
  ];
  for (const [left, right, hip, side] of legs) {
    const swing = side * Math.sin(stride);
    ctx.save();
    ctx.translate((hip - 192) * 0.18, 11 - lift);
    ctx.rotate(0.34 * swing);
    ctx.scale(1, 1 + lift / 23 - 0.16 * Math.max(0, -side * Math.cos(stride)));
    ctx.drawImage(
      atlas,
      CELL + left,
      CELL + 249,
      right - left,
      119,
      (left - hip) * 0.18,
      -1,
      (right - left) * 0.18,
      21.42,
    );
    ctx.restore();
  }
  ctx.drawImage(atlas, CELL, CELL, CELL, 255, -34.56, -34.56 - lift, 69.12, 45.9);
}

function flyingBird(ctx, atlas, time) {
  const flap = Math.sin(time * 12);
  ctx.rotate(0.08 * Math.sin(time * 3));
  // Pivot the folded wing at the shoulder. The tail and head stay level.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-35, -36);
  ctx.lineTo(3, -36);
  ctx.lineTo(9, -4);
  ctx.lineTo(-9, 6);
  ctx.lineTo(-35, 6);
  ctx.closePath();
  ctx.clip();
  ctx.translate(5, -2);
  ctx.rotate(flap * 0.25);
  ctx.translate(-5, 2);
  sprite(ctx, atlas, 'white-eye', -36, -36, 72);
  ctx.restore();
  ctx.beginPath();
  ctx.rect(-36, -36, 72, 72);
  ctx.moveTo(-36, -36);
  ctx.lineTo(2, -36);
  ctx.lineTo(8, -5);
  ctx.lineTo(-9, 5);
  ctx.lineTo(-36, 5);
  ctx.closePath();
  ctx.clip('evenodd');
  sprite(ctx, atlas, 'white-eye', -36, -36, 72);
}

function visitorRenderer(models, season) {
  return (button, canvas, species, index) => {
    const ctx = canvas.getContext('2d');
    const key = SPRITES[species.id] ? species.id : 'white-eye';
    return (time, night = false) => {
      const { x, y, size, direction, stride } = visitorPose(season, key, time);
      button.style.left = (x / WIDTH) * 100 + '%';
      button.style.top = (y / HEIGHT) * 100 + '%';
      button.style.width = (size / WIDTH) * 100 + '%';
      if (!ctx) return;
      ctx.clearRect(0, 0, 80, 80);
      if (key === 'sakura-deer') contactShadow(ctx, 40, 72, 22, 5);
      ctx.save();
      ctx.translate(40, 40);
      ctx.scale(direction, 1);
      if (key === 'sakura-deer') walkingDeer(ctx, models(night), stride);
      else if (key === 'white-eye') flyingBird(ctx, models(night), time);
      else {
        ctx.rotate(Math.sin(time * 3) * 0.18);
        ctx.scale(0.66 + Math.cos(time * 10) * 0.33, 1);
        sprite(ctx, models(night), key, -36, -36, 72);
      }
      ctx.restore();
    };
  };
}

function sceneRenderer(garden, drawTree, season) {
  return ({
    stage,
    canvas,
    entries,
    visitors,
    title,
    nightPreview,
    newTreeId,
    harvestId,
    photo,
  }) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const surface = document.createElement('canvas');
    surface.width = WIDTH;
    surface.height = HEIGHT;
    const bg = surface.getContext('2d');
    if (!bg) return;
    bg.drawImage(garden, 0, 0, WIDTH, HEIGHT);
    const map = MAPS[season];
    const fleck = map.color;
    stage.dataset.season = season;
    // Older cached scene shells may still supply a spring-only heading.
    const heading = title.parentElement?.querySelector('.nx-grove-stage-title strong');
    if (heading) heading.textContent = 'B11　' + entries.length + '/12';
    canvas.setAttribute('aria-label', map.name + '・樹木' + entries.length + '本');

    if (nightPreview) {
      // A cool, single photographic grade, cached for every frame. Keep the
      // paper contours visible rather than obscuring the scene with black.
      bg.fillStyle = '#19284665';
      bg.fillRect(0, 0, WIDTH, HEIGHT);
      const light = bg.createRadialGradient(870, 45, 20, 870, 45, 800);
      light.addColorStop(0, '#c4dafa45');
      light.addColorStop(0.45, '#8a9ec822');
      light.addColorStop(1, '#0c1b393d');
      bg.fillStyle = light;
      bg.fillRect(0, 0, WIDTH, HEIGHT);
    }
    const background = season === '夏' ? beachProps(surface) : surface;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const ordered = [...entries].sort((a, b) => a.cell.y - b.cell.y);
    const start = performance.now();
    title.textContent = map.name + (nightPreview ? '・夜' : '・昼');
    stage.dataset.phase = nightPreview ? '夜' : '昼';
    function paint(now) {
      const time = reduced.matches ? 0 : (now - start) / 1000;
      ctx.drawImage(background, 0, 0);
      reflections(ctx, time, nightPreview, map);
      const wind = Math.sin(time * 0.72) + 0.38 * Math.sin(time * 1.7);
      scenery(ctx, surface, season, time, wind);
      if (season === '春') streamPetals(ctx, time, nightPreview);
      const windTime = time + (photo?.active ? photo.wind : 0);
      const treeWind = Math.sin(windTime * 0.72) + 0.38 * Math.sin(windTime * 1.7);
      for (const { cell, species, tree } of ordered) {
        const progress =
          tree.id === newTreeId && !reduced.matches ? Math.min(1, time * 1.25 + 0.12) : 1;
        const unfolding = 1 - (1 - progress) ** 2 + 0.08 * Math.sin(progress * Math.PI);
        ctx.save();
        ctx.translate(cell.x, cell.y);
        ctx.scale(SCALE * cell.size, SCALE * cell.size);
        ctx.transform(1, 0, (treeWind + Math.sin(windTime * 0.85 + cell.x / 220)) * 0.031, 1, 0, 0);
        drawTree(ctx, species, 0, 0, 1, unfolding, nightPreview, cell.i % 2 === 1);
        if (!reduced.matches && time < 1 && (tree.id === harvestId || tree.id === newTreeId))
          scatter(ctx, time, tree.id === harvestId ? '#ffde83' : fleck);
        ctx.restore();
      }
      const visitorTime = time + (photo?.active ? photo.pose * 2.7 : 0);
      for (const visitor of visitors) visitor(visitorTime, nightPreview);
      if (!reduced.matches) weather(ctx, time, season, nightPreview, wind);
      return true;
    }
    if (photo) photo.repaint = () => paint(photo.active ? photo.time : performance.now());
    function frame(now) {
      if (!stage.isConnected || !stage.closest('dialog[open]')) return;
      if (!document.hidden && !stage.hidden && !photo?.active) paint(now);
      if (!reduced.matches) setTimeout(() => requestAnimationFrame(frame), 60);
    }
    paint(start);
    if (!reduced.matches) requestAnimationFrame(frame);
  };
}

// Keep one shared model atlas. The trial holds only its current landscape.
let loading;
export async function loadPremiumPaperArt(season = '春') {
  const map = MAPS[season];
  const url = new URL('../../assets/grove/' + map.image + '.webp', import.meta.url);
  loading ??= decode(ASSETS.models, 1152, 768)
    .then(modelSource)
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  const [garden, models, cherry] = await Promise.all([
    decode(url, season === '庭' ? WIDTH : 1536, season === '庭' ? HEIGHT : 1024),
    loading,
    cherrySource(season),
  ]);
  const drawTree = treeRenderer(models, cherry);
  return {
    version: 'premium',
    plots: seasonalPlots(season),
    drawTree,
    animate: sceneRenderer(garden, drawTree, season),
    visitor: visitorRenderer(models, season),
    landscapes: MAPS,
    loadSeason: loadPremiumPaperArt,
  };
}
