// B11 v2. Original generated paper models on a photographed-style washi diorama.
// No server calls, live data, or startup downloads; the two local assets are lazy.
const WIDTH = 1200;
const HEIGHT = 800;
const CELL = 384;
const SCALE = 3.62;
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

function treeRenderer(atlas) {
  return (ctx, species, x, y, size = 1, unfolding = 1, night = false, flip = false) => {
    const spread = Math.max(0.12, unfolding);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    contactShadow(ctx, 5, 1, 22 * spread, 6);
    ctx.save();
    ctx.scale(flip ? -spread : spread, Math.max(0.35, spread));
    // Flat source cells contain precisely cut alpha silhouettes; bottom edge
    // is anchored to the plot. Tree variants use three distinct paper forms.
    if (night) ctx.filter = 'brightness(0.78) saturate(0.8) hue-rotate(12deg)';
    sprite(ctx, atlas, premiumTreeModel(species), -29, -58, 58);
    ctx.restore();
    ctx.restore();
  };
}

function visitorRenderer(atlas) {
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
          : 545 + Math.cos(time * 0.32) * 13;
      button.style.left = (x / WIDTH) * 100 + '%';
      button.style.top = (y / HEIGHT) * 100 + '%';
      button.style.width = (bird ? 7.4 : butterfly ? 6.4 : 11) + '%';
      if (!ctx) return;
      ctx.clearRect(0, 0, 80, 80);
      if (!bird && !butterfly) contactShadow(ctx, 40, 73, 20, 5);
      ctx.save();
      ctx.translate(40, 40);
      if (butterfly) ctx.scale(0.85 + Math.cos(time * 8) * 0.15, 1);
      if (bird) ctx.rotate(Math.sin(time * 1.8) * 0.035);
      if (night) ctx.filter = 'brightness(0.76) saturate(0.75) hue-rotate(12deg)';
      sprite(ctx, atlas, key, -36, -36, 72);
      ctx.restore();
    };
  };
}

function sceneRenderer(garden, drawTree) {
  return ({ stage, canvas, entries, visitors, title, nightPreview, newTreeId }) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const surface = document.createElement('canvas');
    surface.width = WIDTH;
    surface.height = HEIGHT;
    const bg = surface.getContext('2d');
    if (!bg) return;
    bg.drawImage(garden, 0, 0, WIDTH, HEIGHT);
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
      for (const { cell, species, tree } of ordered) {
        const progress =
          tree.id === newTreeId && !reduced.matches ? Math.min(1, time * 1.8 + 0.12) : 1;
        const unfolding = 1 - (1 - progress) ** 2;
        ctx.save();
        ctx.translate(cell.x, cell.y);
        ctx.scale(SCALE * cell.size, SCALE * cell.size);
        ctx.transform(1, 0, Math.sin(time * 0.85 + cell.x / 220) * 0.012, 1, 0, 0);
        drawTree(ctx, species, 0, 0, 1, unfolding, nightPreview, cell.i % 2 === 1);
        ctx.restore();
      }
      for (const visitor of visitors) visitor(time, nightPreview);
      // A few floating paper petals, not a particle veil.
      if (!reduced.matches) {
        for (let i = 0; i < 9; i++) {
          const x = (110 + i * 139 + time * (6 + (i % 3) * 3)) % WIDTH;
          const y = 155 + ((i * 79 + time * 9) % 490);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 0.4 + i);
          ctx.fillStyle = nightPreview ? '#d4b9d4bc' : '#f9d6d1da';
          ctx.beginPath();
          ctx.ellipse(0, 0, 2.2, 4.1, 0, 0, Math.PI * 2);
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
      const drawTree = treeRenderer(atlas);
      return {
        version: 'premium',
        plots: PREMIUM_PLOTS,
        drawTree,
        animate: sceneRenderer(garden, drawTree),
        visitor: visitorRenderer(atlas),
      };
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}
