// B11 v2. Original generated paper models on a photographed-style washi diorama.
// No server calls, live data, or startup downloads; the two local assets are lazy.
const WIDTH = 1200;
const HEIGHT = 800;
const CELL = 384;
const SCALE = 3.35;
const SEASONS = {
  春: ['#ffd9bc12', '#ffdfdc', 10],
  夏: ['#258d783b', '#dcff94', 4],
  秋: ['#e479224a', '#e78030', 14],
  冬: ['#d3edff73', '#ffffff', 19],
};

// Change only the channel below the bridge. Keep the outside edges and all
// twelve plot anchors fixed. This runs once on the cached background.
function riverTerrain(ctx, garden, season) {
  if (season === '夏') {
    // Stretch the channel and compress the adjacent banks by the same amount.
    for (let y = 410; y < 695; y++) {
      const rise = Math.round(34 * Math.sin(((y - 410) / 285) * Math.PI));
      if (!rise) continue;
      const center = Math.round(584 + 48 * Math.sin((y - 410) / 45));
      const left = center - 66;
      const right = center + 66;
      ctx.drawImage(garden, 410, y, left - 410, 1, 410, y, left - 410 - rise, 1);
      ctx.drawImage(garden, left, y, 132, 1, left - rise, y, 132 + 2 * rise, 1);
      ctx.drawImage(garden, right, y, 780 - right, 1, right + rise, y, 780 - right - rise, 1);
    }
    return;
  }
  if (season === '春') return;
  const ice = season === '冬';
  const edges = ice
    ? [
        'M540 430 L568 443 590 470 587 485 620 502 614 521 582 525 573 510 555 469 Z',
        'M710 492 L680 502 655 530 621 545 624 558 591 576 576 598 608 615 631 593 659 561 Z',
        'M474 614 L503 599 531 599 519 619 540 640 519 650 534 672 486 675 Z',
      ]
    : [
        'M589 490 Q599 470 619 470 L641 463 661 471 670 485 660 496 637 503 626 515 602 512 590 504 Z',
      ];
  for (const edge of edges) {
    const shape = new Path2D(edge);
    ctx.save();
    ctx.shadowColor = '#19332e9c';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 6;
    ctx.translate(0, ice ? 4 : 9);
    ctx.fillStyle = ice ? '#77a7bc' : '#735234';
    ctx.fill(shape);
    ctx.restore();
    ctx.save();
    ctx.clip(shape);
    if (ice) ctx.drawImage(garden, 606, 467, 61, 45, 465, 425, 255, 260);
    else ctx.drawImage(garden, 221, 516, 139, 85, 465, 425, 255, 260);
    ctx.fillStyle = ice ? '#dcfaff86' : '#df7f2577';
    ctx.fill(shape);
    ctx.lineWidth = ice ? 2 : 4;
    ctx.strokeStyle = ice ? '#fffefab0' : '#ffdfa2';
    ctx.stroke(shape);
    ctx.restore();
  }
  if (!ice) {
    // Fallen leaves along the ridge of the sandbar.
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = ['#963b18', '#ffbd36', '#ce5a28'][i % 3];
      ctx.beginPath();
      ctx.ellipse(
        628 + Math.sin(i * 8) * 25,
        488 + Math.cos(i * 3) * 10,
        5,
        2.5,
        i,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}

// Short bands follow the two exposed bends, avoiding the bridge deck.
function reflections(ctx, time, night, season) {
  ctx.save();
  ctx.fillStyle = night ? '#c9ecff' : '#fffee2';
  for (const [x, y, w] of [
    [552, 240, 12],
    [531, 274, 18],
    [593, 442, 24],
    [628, 480, 18],
    [578, 555, 29],
    [532, 611, 20],
    [595, 666, 36],
  ]) {
    if (season === '秋' && y === 480) continue;
    if (season === '冬' && [442, 555, 611].includes(y)) continue;
    const phase = time * 1.6 + y;
    ctx.globalAlpha = 0.32 + 0.25 * Math.sin(phase);
    ctx.beginPath();
    ctx.ellipse(x + 9 * Math.sin(phase), y + 2 * Math.cos(phase), w, 1.7, -0.09, 0, Math.PI * 2);
    ctx.fill();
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
  garden: new URL('../../assets/grove/paper-garden-v2.webp', import.meta.url),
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
    sheet.width = atlas.naturalWidth;
    sheet.height = atlas.naturalHeight;
    const ctx = sheet.getContext('2d');
    if (!ctx) return atlas;
    ctx.filter = 'brightness(0.78) saturate(0.8) hue-rotate(12deg)';
    ctx.drawImage(atlas, 0, 0);
    moonlit = sheet;
    return sheet;
  };
}

function treeRenderer(models) {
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
    sprite(ctx, models(night), premiumTreeModel(species), -29, -58, 58);
    ctx.restore();
    ctx.restore();
  };
}

function visitorRenderer(models) {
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
          : 287 + Math.sin(time * 0.38 + 1) * 37;
      const y = bird
        ? 315 + Math.cos(time * 0.39) * 22
        : butterfly
          ? 465 + Math.cos(time * 0.43 + index) * 20
          : 515 + Math.cos(time * 0.32) * 13;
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
    riverTerrain(bg, garden, season);
    const [tint, fleck, speed] = SEASONS[season];
    stage.dataset.season = season;
    bg.fillStyle = tint;
    bg.fillRect(0, 0, WIDTH, HEIGHT);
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
    title.textContent = nightPreview ? '月明かりの紙庭園' : '和紙の花と水の庭';
    stage.dataset.phase = nightPreview ? '夜' : '昼';
    function paint(now) {
      const time = reduced.matches ? 0 : (now - start) / 1000;
      ctx.drawImage(surface, 0, 0);
      reflections(ctx, time, nightPreview, season);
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
      // A few floating paper petals, not a particle veil.
      if (!reduced.matches) {
        for (let i = 0; i < 9; i++) {
          const x = (110 + wind * 14 + i * 139 + time * (6 + (i % 3) * 3)) % WIDTH;
          const y = 155 + ((i * 79 + time * speed) % 490);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 0.4 + i);
          ctx.fillStyle = fleck;
          ctx.beginPath();
          ctx.ellipse(0, 0, 2.2, season === '冬' ? 2.2 : 4.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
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

// Decode once only after the user enters the new trial. Failed loads are
// retryable, and the classic renderer has no dependency on these images.
let loading;
export function loadPremiumPaperArt() {
  loading ??= Promise.all([decode(ASSETS.garden, WIDTH, HEIGHT), decode(ASSETS.models, 1152, 768)])
    .then(([garden, atlas]) => {
      const models = modelSource(atlas);
      const drawTree = treeRenderer(models);
      return {
        version: 'premium',
        plots: PREMIUM_PLOTS,
        drawTree,
        animate: sceneRenderer(garden, drawTree),
        visitor: visitorRenderer(models),
      };
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}
