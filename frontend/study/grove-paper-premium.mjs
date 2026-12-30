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
    deer: [645, 530],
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
    deer: [470, 520],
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
    deer: [526, 527],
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
    deer: [625, 535],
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
    deer: [287, 515],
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
    if (season === '秋') {
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(0, -7, 7, 0);
      ctx.quadraticCurveTo(0, 6, -6, 0);
    } else
      ctx.ellipse(0, 0, 2.7, season === '春' || season === '庭' ? 5 : 2.7, 0, Math.PI * 2, 0, true);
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

function treeRenderer(models, cherry) {
  return (ctx, species, x, y, size = 1, unfolding = 1, night = false, flip = false) => {
    const spread = Math.max(0.12, unfolding);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    contactShadow(ctx, night ? -8 : 9, 1, 24 * spread, 5);
    contactShadow(ctx, 0, -1, 9 * spread, 3);
    ctx.save();
    ctx.scale(flip ? -spread : spread, Math.max(0.35, spread));
    // Flat source cells contain precisely cut alpha silhouettes; bottom edge
    // is anchored to the plot. Tree variants use three distinct paper forms.
    const key = premiumTreeModel(species);
    if (cherry && key === 'blossom') ctx.drawImage(cherry(night), -26, -50, 52, 52);
    else sprite(ctx, models(night), key, -29, -58, 58);
    ctx.restore();
    ctx.restore();
  };
}

function visitorRenderer(models, map) {
  return (button, canvas, species, index) => {
    const ctx = canvas.getContext('2d');
    const key = SPRITES[species.id] ? species.id : 'white-eye';
    return (time, night = false) => {
      const bird = key === 'white-eye';
      const butterfly = key === 'petal-butterfly';
      const x = bird
        ? 660 + Math.sin(time * 0.45) * 115
        : butterfly
          ? 466 + Math.sin(time * 0.55 + index) * 72
          : map.deer[0] + Math.sin(time * 0.38 + 1) * 37;
      const y = bird
        ? 315 + Math.cos(time * 0.39) * 22
        : butterfly
          ? 465 + Math.cos(time * 0.43 + index) * 20
          : map.deer[1] + Math.cos(time * 0.32) * 13;
      button.style.left = (x / WIDTH) * 100 + '%';
      button.style.top = (y / HEIGHT) * 100 + '%';
      button.style.width = (bird ? 5.2 : butterfly ? 4 : 9.5) + '%';
      if (!ctx) return;
      ctx.clearRect(0, 0, 80, 80);
      if (!bird && !butterfly) contactShadow(ctx, 40, 73, 20, 5);
      ctx.save();
      ctx.translate(40, 40);
      if (butterfly) ctx.scale(0.85 + Math.cos(time * 8) * 0.15, 1);
      if (bird) ctx.rotate(Math.sin(time * 1.8) * 0.035);
      sprite(ctx, models(night), key, -36, -36, 72);
      ctx.restore();
    };
  };
}

function sceneRenderer(garden, drawTree) {
  return ({
    stage,
    canvas,
    entries,
    visitors,
    title,
    nightPreview,
    newTreeId,
    harvestId,
    season = '春',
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
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const ordered = [...entries].sort((a, b) => a.cell.y - b.cell.y);
    const start = performance.now();
    title.textContent = map.name + (nightPreview ? '・夜' : '・昼');
    stage.dataset.phase = nightPreview ? '夜' : '昼';
    function paint(now) {
      const time = reduced.matches ? 0 : (now - start) / 1000;
      ctx.drawImage(surface, 0, 0);
      reflections(ctx, time, nightPreview, map);
      const wind = Math.sin(time * 0.72) + 0.38 * Math.sin(time * 1.7);
      for (const { cell, species, tree } of ordered) {
        const progress =
          tree.id === newTreeId && !reduced.matches ? Math.min(1, time * 1.25 + 0.12) : 1;
        const unfolding = 1 - (1 - progress) ** 2 + 0.08 * Math.sin(progress * Math.PI);
        ctx.save();
        ctx.translate(cell.x, cell.y);
        ctx.scale(SCALE * cell.size, SCALE * cell.size);
        ctx.transform(1, 0, (wind + Math.sin(time * 0.85 + cell.x / 220)) * 0.013, 1, 0, 0);
        drawTree(ctx, species, 0, 0, 1, unfolding, nightPreview, cell.i % 2 === 1);
        if (!reduced.matches && time < 1 && (tree.id === harvestId || tree.id === newTreeId))
          scatter(ctx, time, tree.id === harvestId ? '#ffde83' : fleck);
        ctx.restore();
      }
      for (const visitor of visitors) visitor(time, nightPreview);
      if (!reduced.matches) weather(ctx, time, season, nightPreview, wind);
    }
    function frame(now) {
      if (!stage.isConnected || !stage.closest('dialog[open]')) return;
      if (!document.hidden && !stage.hidden) paint(now);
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
    animate: sceneRenderer(garden, drawTree),
    visitor: visitorRenderer(models, map),
    landscapes: MAPS,
    loadSeason: loadPremiumPaperArt,
  };
}
