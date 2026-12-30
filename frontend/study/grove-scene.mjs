// Original isometric grove art. Shares the timer forest's 5×5 diamond projection.
import { TREE_SPECIES, CELESTIAL_FUSIONS, seasonForMonth } from './grove-tree-catalog.mjs';
import { SPECIES, variantAppearance } from './grove-catalog.mjs';
import { jstDate } from './roadmap-core.mjs';

const W = 1200;
const H = 800;
const SCALE = 3.62;
const ORIGIN_X = 600;
const ORIGIN_Y = 420;
const speciesById = new Map(TREE_SPECIES.map((tree) => [tree.id, tree]));
const palette = {
  meadow: ['#c9e9d3', '#5faea0', '#b9dc81', '#96c96b', '#587b45', '#a47b55', '#80543e'],
  desert: ['#fbe3b6', '#d9a768', '#f0d58a', '#e5b96c', '#af864f', '#bd8855', '#945e46'],
  ocean: ['#bce9ed', '#4598bd', '#a8d7c2', '#76c5b4', '#438780', '#7e9b91', '#477574'],
  abyss: ['#203e61', '#0f2847', '#78b5b6', '#548799', '#375a7a', '#504d82', '#353457'],
  volcano: ['#f5c3a2', '#a55e57', '#c7a079', '#96745e', '#695044', '#89564e', '#543b41'],
  cherry: ['#f5dfe6', '#a6bbbd', '#d5dca1', '#b6ca8d', '#738e61', '#a67c6c', '#77584d'],
  autumn: ['#f6e0bd', '#b1b5a0', '#ebcd80', '#d3a354', '#976744', '#b57850', '#7d4e38'],
};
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
function seed(i) {
  return ((i * 73 + 19) % 101) / 101;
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
function fruit(ctx, kind, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (kind === 'celestial' || kind === 'star') {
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
function drawTree(ctx, species, x, y, size = 1, shadow = true) {
  const kind = treeKind(species.id),
    colors = plant[kind];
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
      fruit(ctx, 'tomato', x, top + 17, 0.7);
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
      if (i !== 3) oval(ctx, a - 3, b - 4, rx * 0.43, ry * 0.31, colors[3] + '9a', -0.28);
    });
    for (let i = 0; i < 15; i++) {
      const a = (seed(i + 5) - 0.5) * 27,
        b = -17 - seed(i + 12) * 24;
      oval(ctx, a, b, 1.4, 0.85, colors[3] + 'aa', -0.3);
    }
    for (const [a, b, s] of [
      [-10, -24, 1],
      [9, -26, 1.05],
      [-2, -34, 0.95],
      [0, -19, 0.85],
      [13, -34, 0.72],
    ])
      fruit(ctx, kind, a, b, s);
    if (kind === 'celestial' || kind === 'star') {
      star(ctx, 0, -43, 5.2, '#fff4c6');
      star(ctx, -19, -37, 2, '#e7faff');
      star(ctx, 18, -20, 2.7, '#fff9dd');
    }
  }
  ctx.restore();
}
// Aquatic locations retain the invisible logical cells; there is no land platform.
function drawOcean(ctx, night) {
  ctx.fillStyle = gradient(
    ctx,
    0,
    0,
    245,
    night ? ['#131f40', '#314a69', '#58899a'] : ['#8cc9e2', '#d5f4ee', '#addbdf'],
  );
  ctx.fillRect(0, 0, W, 245);
  oval(ctx, 1010, 91, 53, 53, night ? '#d7e5e9' : '#fff2c8');
  for (let i = 0; i < 5; i++) {
    const x = 80 + i * 250,
      y = 72 + seed(i + 6) * 95;
    oval(ctx, x, y, 72, 10, '#f5ffff35');
    oval(ctx, x - 20, y - 8, 46, 12, '#f5ffff45');
  }
  ctx.fillStyle = gradient(
    ctx,
    0,
    220,
    H,
    night ? ['#477788', '#225966', '#112f49'] : ['#8bcfd6', '#3b9eb6', '#146881'],
  );
  ctx.fillRect(0, 220, W, H - 220);
  line(ctx, night ? '#b1d2e04d' : '#e8ffffa0', 1.6, 0, 220, W, 220);
  // Perspective-scaled wavelets: continuous sea, no checkerboard or islands.
  for (let i = 0; i < 128; i++) {
    const y = 225 + seed(i * 3 + 9) * 560;
    const x = seed(i * 7 + 4) * (W + 100) - 50;
    const depth = (y - 220) / 580;
    const length = 11 + depth * (38 + seed(i) * 65);
    const color = i % 4 === 0 ? '#d9ffff70' : '#c5f6f337';
    line(
      ctx,
      color,
      0.8 + depth * 2,
      x,
      y,
      x + length * 0.28,
      y - 2 - depth * 4,
      x + length * 0.68,
      y + depth * 3,
      x + length,
      y,
    );
  }
  for (let i = 0; i < 16; i++) {
    const y = 230 + i * i * 2.15,
      x = 995 + (seed(i) - 0.5) * (55 + i * 3);
    line(ctx, night ? '#d9f7ff36' : '#fff6c744', 3, x - 20 - i, y, x + 12 + i, y);
  }
}
function kelp(ctx, x, y, size, bright) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  for (let i = 0; i < 5; i++) {
    const offset = (i - 2) * 8,
      h = 30 + seed(i + Math.round(x)) * 32;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(offset * 2, -h * 0.35, -offset * 0.9, -h * 0.7, offset, -h);
    ctx.strokeStyle = bright ? '#53bdb7' : '#2e747f';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    for (let j = 1; j < 5; j++) {
      const y = (-h * j) / 5;
      oval(
        ctx,
        offset * (j / 5) + (j % 2 ? 6 : -6),
        y,
        8,
        2.5,
        bright ? '#469e9b' : '#245c6c',
        j % 2 ? -0.5 : 0.5,
      );
    }
  }
  ctx.restore();
}
function drawAbyss(ctx, night) {
  ctx.fillStyle = gradient(
    ctx,
    0,
    0,
    H,
    night ? ['#07162c', '#102c43', '#071f31'] : ['#113a59', '#09273e', '#071e2f'],
  );
  ctx.fillRect(0, 0, W, H);
  // Dim diffuse light filtering from far above, never a surface sky or sun.
  for (let i = 0; i < 5; i++) {
    const x = 110 + i * 210;
    poly(ctx, night ? '#4ebbc307' : '#67d9de0d', [
      [x, 0],
      [x + 38, 0],
      [x + 220, 490],
      [x + 95, 455],
    ]);
  }
  poly(ctx, '#102b3d', [
    [0, 270],
    [90, 233],
    [180, 300],
    [303, 238],
    [445, 300],
    [590, 248],
    [732, 280],
    [895, 220],
    [1050, 285],
    [1200, 240],
    [1200, 800],
    [0, 800],
  ]);
  // A continuous sediment basin fills the bottom of the frame.
  ctx.beginPath();
  ctx.moveTo(0, 365);
  ctx.bezierCurveTo(205, 259, 370, 309, 570, 286);
  ctx.bezierCurveTo(805, 265, 1038, 321, 1200, 280);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, 0, 285, H, ['#175268', '#174256', '#102e40']);
  ctx.fill();
  for (let i = 0; i < 122; i++) {
    const x = seed(i * 7 + 3) * W,
      y = 325 + seed(i * 11 + 10) * 475;
    oval(ctx, x, y, 1 + seed(i) * 5, 0.6 + seed(i + 1) * 2, '#6bafa72b');
  }
  // Rock contours and patches of coral on the edges, leaving harvest targets unobscured.
  for (const [x, y, r] of [
    [65, 480, 70],
    [1145, 520, 64],
    [80, 710, 95],
    [1080, 740, 82],
    [250, 763, 57],
    [980, 350, 41],
    [240, 350, 39],
  ]) {
    oval(ctx, x, y + 12, r * 1.25, r * 0.25, '#071c2b9c');
    poly(ctx, '#295267', [
      [x - r, y],
      [x - r * 0.55, y - r * 0.55],
      [x + r * 0.15, y - r * 0.72],
      [x + r * 0.75, y - r * 0.28],
      [x + r, y + 8],
      [x, y + r * 0.24],
    ]);
    poly(ctx, '#3f6c78', [
      [x - r * 0.55, y - r * 0.55],
      [x + r * 0.15, y - r * 0.72],
      [x + r * 0.75, y - r * 0.28],
      [x - r * 0.03, y - r * 0.11],
    ]);
    kelp(ctx, x - r * 0.45, y - r * 0.2, r / 65, true);
  }
  for (let i = 0; i < 31; i++) {
    const x = seed(i * 11 + 4) * W,
      y = seed(i * 13 + 17) * H;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + seed(i + 6) * 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#a7e9ee38';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const x = seed(i * 17 + 10) * W,
      y = seed(i * 9 + 5) * H;
    oval(ctx, x, y, 2, 2, '#a3f7e931');
    oval(ctx, x, y, 0.9, 0.9, '#c5ffeea0');
  }
}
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
function drawBackdrop(ctx, biome, night) {
  if (biome === 'ocean') return drawOcean(ctx, night);
  if (biome === 'abyss') return drawAbyss(ctx, night);
  const c = palette[biome] || palette.meadow;
  ctx.fillStyle = gradient(
    ctx,
    0,
    0,
    H,
    night ? ['#101e3b', '#234f62', '#155b5b'] : [c[0], c[1], c[1]],
  );
  ctx.fillRect(0, 0, W, H);
  if (night) {
    for (let i = 0; i < 58; i++) {
      const x = seed(i + 2) * W,
        y = seed(i * 3 + 18) * 300;
      star(ctx, x, y, 1.1 + seed(i) * 2, '#e6f9e9' + (i % 2 ? '99' : '55'));
    }
    oval(ctx, 1010, 108, 39, 39, '#f7edb9');
    oval(ctx, 1026, 96, 39, 39, '#162944');
  } else {
    oval(ctx, 1002, 100, 62, 62, '#fffadc39');
    oval(ctx, 1002, 100, 46, 46, '#fff2c6aa');
    for (let i = 0; i < 5; i++) {
      const x = 95 + i * 245,
        y = 55 + seed(i) * 95;
      oval(ctx, x, y, 62, 13, '#ffffed56');
      oval(ctx, x - 27, y - 9, 36, 15, '#ffffed49');
      oval(ctx, x + 13, y - 13, 47, 19, '#ffffed60');
    }
  }
  if (biome === 'desert') {
    for (let i = 0; i < 4; i++) {
      const x = i * 350;
      oval(ctx, x, 265 + (i % 2) * 35, 260, 51, '#f4d6a050');
      oval(ctx, x + 80, 275 + (i % 2) * 35, 130, 29, '#b57d4c32');
    }
  } else if (biome === 'volcano') {
    for (let i = 0; i < 3; i++) {
      const x = 150 + i * 470;
      poly(ctx, '#6a41447c', [
        [x - 145, 260],
        [x - 45, 110],
        [x + 35, 115],
        [x + 140, 260],
      ]);
      line(ctx, '#ffd48a70', 6, x, 120, x - 13, 175, x + 45, 230);
    }
  }
  // Distant floating landforms and quiet water reflections, not a flat horizon.
  for (let i = 0; i < 3; i++) {
    const x = 95 + i * 505,
      y = 258 + seed(i + 5) * 65;
    poly(ctx, night ? '#315b68' : '#79b5a5', [
      [x - 85, y],
      [x, y - 28],
      [x + 95, y],
      [x, y + 30],
    ]);
    poly(ctx, night ? '#254652' : '#5e9e91', [
      [x - 85, y],
      [x, y + 30],
      [x + 95, y],
      [x + 72, y + 42],
      [x, y + 53],
      [x - 65, y + 35],
    ]);
  }
  for (let i = 0; i < 93; i++) {
    let x = seed(i + 13) * W,
      y = 279 + seed(i * 2 + 41) * H * 0.64;
    line(ctx, night ? '#9bdfd51f' : '#efffec43', 1.3, x, y, x + 15 + seed(i + 9) * 45, y);
  }
  ctx.save();
  ctx.translate(ORIGIN_X, ORIGIN_Y);
  ctx.scale(SCALE, SCALE);
  oval(ctx, 0, 44, 137, 61, '#163e4540');
  oval(ctx, 4, 36, 126, 52, '#163e452b');
  const front = [
    [-145, 0],
    [0, 66],
    [145, 0],
    [145, 20],
    [0, 90],
    [-145, 20],
  ];
  poly(ctx, c[6], front);
  poly(ctx, c[5], [
    [-145, 0],
    [0, 66],
    [0, 90],
    [-145, 20],
  ]);
  poly(ctx, c[6], [
    [0, 66],
    [145, 0],
    [145, 20],
    [0, 90],
  ]);
  for (let i = 0; i < 15; i++) {
    let x = -139 + i * 19,
      y = 66 - Math.abs(x) * 0.455;
    line(ctx, '#362e3535', 0.8, x, y + 2, x + 3, y + 14);
    line(ctx, '#fff3bd25', 1, x + 5, y + 5, x + 14, y + 9);
  }
  poly(ctx, c[4], [
    [0, -68],
    [148, 0],
    [0, 68],
    [-148, 0],
  ]);
  for (const { x, y, i } of islandCells()) {
    poly(ctx, i % 2 ? c[3] : c[2], [
      [x - 28.5, y],
      [x, y - 13],
      [x + 28.5, y],
      [x, y + 13],
    ]);
    line(ctx, '#ffffff27', 0.45, x - 28, y, x, y - 12.8, x + 28, y);
    line(ctx, '#3e655b2a', 0.46, x - 28, y, x, y + 12.9, x + 28, y);
    for (let j = 0; j < 4; j++) {
      let a = x + (seed(i * 5 + j) - 0.5) * 28,
        b = y + (seed(i + j * 9) - 0.5) * 10;
      line(ctx, c[4] + '70', 0.75, a, b, a - 1.1, b - 2.4);
    }
    if (i % 4 === 0) {
      oval(ctx, x - 13, y + 1.4, 1.1, 0.8, '#fff8cb');
      oval(ctx, x - 12.5, y + 1.4, 0.45, 0.5, '#e8ad57');
    }
    if (i === 6 || i === 18) {
      oval(ctx, x + 11, y + 4, 2.9, 1.2, '#4267546e');
      oval(ctx, x + 10, y + 3.3, 2.3, 1.4, '#d6d6b8');
    }
  }
  if (night)
    poly(ctx, '#13295339', [
      [0, -66],
      [145, 0],
      [0, 66],
      [-145, 0],
    ]);
  ctx.restore();
}
function drawConstellations(ctx, patterns) {
  const count = Math.min(patterns.length, 5);
  for (let i = 0; i < count; i++) {
    const points = patterns[i].points.map(([x, y]) => [
      160 + i * (900 / Math.max(1, count)) + (x / 100) * 105,
      80 + y * 0.8,
    ]);
    line(ctx, '#dcf5ff85', 1.5, ...points);
    for (const [x, y] of points) star(ctx, x, y, 3.5, '#fff6c3');
  }
}
function drawAnimal(canvas, species, appearance) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const natural = {
    fennec: '#efd3a2',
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
  const color = appearance.color || natural[species.id] || '#d4b89a';
  ctx.translate(40, 48);
  ctx.scale(1.65, 1.65);
  oval(ctx, 0, 4, 12, 3, '#17353640');
  if (species.id === 'camel') {
    oval(ctx, -4, -7, 12, 7, color);
    oval(ctx, -8, -13, 5, 6, color);
    oval(ctx, 1, -13, 5, 6, color);
    line(ctx, color, 5, [5, -9], [9, -20]);
    oval(ctx, 12, -20, 5, 3, color);
    oval(ctx, 13, -21, 0.9, 0.9, '#192b32');
    for (const x of [-10, -4, 3, 7]) line(ctx, color, 2.6, [x, -4], [x, 4]);
  } else if (species.id === 'fennec' || species.id.includes('fox')) {
    oval(ctx, -5, -3, 10, 5, color);
    oval(ctx, -14, -6, 7, 3, color, -0.4);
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
    for (const x of [-8, 4]) line(ctx, color, 3, [x, 0], [x, 4]);
  } else if (species.id === 'panda') {
    oval(ctx, -4, -4, 11, 7, color);
    for (const x of [-9, 1]) oval(ctx, x, 1, 4, 3, '#29363b');
    for (const x of [0, 12]) oval(ctx, x, -13, 4, 4, '#29363b');
    oval(ctx, 6, -8, 9, 7, color);
    for (const x of [2, 10]) {
      oval(ctx, x, -8, 3, 3, '#29363b');
      oval(ctx, x + 0.6, -8, 0.8, 0.8, '#fff');
    }
    oval(ctx, 7, -4, 2, 1.5, '#29363b');
  } else if (species.id.includes('deer')) {
    oval(ctx, -5, -7, 11, 5, color);
    line(ctx, color, 5, [4, -7], [8, -15]);
    oval(ctx, 11, -15, 5, 4, color);
    for (const x of [-9, -3, 3, 7]) line(ctx, color, 2, [x, -4], [x, 4]);
    for (const x of [7, 13]) {
      line(ctx, '#8c6547', 1.5, [x, -16], [x, -27]);
      line(ctx, '#8c6547', 1.3, [x, -22], [x - 4, -25]);
    }
    oval(ctx, 13, -16, 1, 1, '#192b32');
  } else if (species.id.includes('lizard')) {
    line(ctx, color, 3, [-8, -4], [-15, -4], [-19, 1]);
    oval(ctx, -2, -4, 11, 4, color);
    oval(ctx, 10, -5, 5, 4, color);
    for (const x of [-7, 5]) line(ctx, color, 2, [x, -2], [x - 3, 3], [x + 1, 4]);
    oval(ctx, 12, -6, 1.2, 1.2, '#192b32');
  } else if (species.id === 'squirrel') {
    oval(ctx, -11, -10, 6, 12, color, -0.5);
    oval(ctx, -1, -4, 8, 7, color);
    oval(ctx, 8, -10, 6, 6, color);
    oval(ctx, 5, -17, 2.4, 4, color);
    oval(ctx, 11, -17, 2.4, 4, color);
    oval(ctx, 10, -11, 1.3, 1.3, '#192b32');
    oval(ctx, 5, 2, 5, 3, color);
  } else if (species.id === 'glow-jelly') {
    oval(ctx, 0, -10, 10, 7, color);
    for (const x of [-6, -2, 2, 6]) line(ctx, color, 1.8, [x, -6], [x + 2, 0], [x - 1, 5]);
    oval(ctx, 0, -12, 4, 2, '#edffff');
  } else if (species.motion === 'fly') {
    poly(ctx, color, [
      [-16, -13],
      [-6, -4],
      [0, -9],
      [6, -5],
      [17, -14],
      [11, 0],
      [0, 3],
      [-11, 0],
    ]);
    oval(ctx, 3, -5, 6, 5, color);
    oval(ctx, 5, -7, 1, 1, '#162e35');
    poly(ctx, '#efc46a', [
      [8, -6],
      [12, -4],
      [8, -3],
    ]);
  } else if (species.motion === 'swim') {
    oval(ctx, -1, -4, 13, 6, color);
    poly(ctx, color, [
      [9, -4],
      [16, -12],
      [16, 4],
    ]);
    oval(ctx, -8, -5, 1.3, 1.3, '#183646');
    if (species.id === 'anglerfish') {
      line(ctx, color, 1.5, [-5, -9], [-10, -17], [-16, -14]);
      oval(ctx, -16, -14, 2.7, 2.7, '#d9ffe5');
    }
  } else {
    oval(ctx, -6, 0, 9, 5, color);
    oval(ctx, 5, -6, 7, 7, color);
    oval(ctx, 1, -15, 2.8, 7, color, -0.2);
    oval(ctx, 7, -15, 2.8, 7, color, 0.22);
    oval(ctx, 1, -15, 1.1, 4, '#f2bbaf');
    oval(ctx, 7, -15, 1.1, 4, '#f2bbaf');
    oval(ctx, 7, -7, 1.4, 1.5, '#192b32');
    oval(ctx, -15, -1, 4, 4, '#f4e5cb');
    oval(ctx, 8, 0, 3.8, 2, color);
  }
}
function projection(cell) {
  return [((ORIGIN_X + cell.x * SCALE) / W) * 100, ((ORIGIN_Y + (cell.y + 3) * SCALE) / H) * 100];
}
function fusionResult(left, right) {
  const recipe = CELESTIAL_FUSIONS.find(
    ([a, b]) =>
      (a === left.speciesId && b === right.speciesId) ||
      (b === left.speciesId && a === right.speciesId),
  );
  return recipe && speciesById.get(recipe[2]);
}

export function groveScene({
  trees,
  animals,
  biome,
  patterns,
  night,
  credits,
  inventory,
  demo,
  run,
  lastEvent,
  map,
}) {
  const root = n('div', '', 'nx-grove-world');
  const stage = n('div', '', 'nx-grove-stage');
  stage.dataset.biome = biome.id;
  stage.dataset.terrain =
    biome.id === 'ocean' ? 'open-water' : biome.id === 'abyss' ? 'seafloor' : 'island';
  const canvas = n('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'nx-grove-landscape';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '斜俯瞰の' + biome.name + '・樹木' + trees.length + '本');
  const ctx = canvas.getContext('2d');
  const cells = islandCells().sort((a, b) => a.order - b.order);
  const entries = trees
    .slice(0, 25)
    .map((tree, i) => ({ tree, cell: cells[i], species: speciesById.get(tree.speciesId) }))
    .filter((e) => e.species);
  if (ctx) {
    drawBackdrop(ctx, biome.id, night);
    if (patterns.length && biome.id !== 'abyss') drawConstellations(ctx, patterns);
    ctx.save();
    ctx.translate(ORIGIN_X, ORIGIN_Y);
    ctx.scale(SCALE, SCALE);
    for (const { cell, species } of [...entries].sort((a, b) => a.cell.y - b.cell.y)) {
      if (biome.id === 'ocean') drawWaterRoots(ctx, cell.x, cell.y + 3);
      drawTree(ctx, species, cell.x, cell.y + 3, 0.93, biome.id !== 'ocean');
    }
    ctx.restore();
  }
  stage.append(canvas);
  if (patterns.length && biome.id !== 'abyss') {
    const stars = n('span', '', 'nx-grove-sr');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', '獲得した星空 ' + patterns.map((p) => p.name).join('、'));
    stage.append(stars);
  }
  const stageTitle = n('div', '', 'nx-grove-stage-title');
  stageTitle.append(
    n('strong', biome.name),
    n(
      'small',
      trees.length + ' / 25 本 ｜ ' + (biome.id === 'abyss' ? '深海' : night ? '夜' : '昼'),
    ),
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
  stage.append(basket);
  const announcement = n('div', '', 'nx-grove-scene-live');
  announcement.setAttribute('role', 'status');
  stage.append(announcement);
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
    picking = false,
    animalSelected = false;
  function allowed(e) {
    return (
      credits.length > 0 &&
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
    const result = fusionResult(a.tree, b.tree);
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
        !!selected && entry !== selected && !!fusionResult(selected.tree, entry.tree),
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
      (allowed(e) ? '' : '（現在は収穫不可）');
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
      ac.scale(2.65, 2.65);
      drawTree(ac, e.species, 0, 0, 1);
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
    const result = target && fusionResult(e.tree, target.tree);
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
    animalSelected = false;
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
      ac.scale(2.3, 2.3);
      drawTree(ac, e.species, 0, 0, 1, false);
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
    el.style.left = x + '%';
    el.style.top = y + '%';
    el.style.zIndex = String(100 + Math.round(entry.cell.y));
    el.append(n('span', entry.species.name, 'nx-grove-tree-tag'));
    buttons.set(entry, el);
    stage.append(el);
    el.addEventListener('pointerenter', () => {
      if (!drag) {
        preview(entry);
        if (!selected && !animalSelected) show(entry);
      }
    });
    el.addEventListener('pointerleave', () => {
      if (!drag) {
        preview(selected);
        if (!selected && !animalSelected) show(null);
      }
    });
    el.addEventListener('focus', () => {
      preview(entry);
      if (!selected && !animalSelected) show(entry);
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
        animalSelected = false;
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
  // Animals use empty tiles first, so their hit regions do not cover tree canopies.
  const animalCells = cells.slice(entries.length).sort((a, b) => b.y - a.y);
  for (const [i, animal] of animals.slice(0, 8).entries()) {
    const species = SPECIES.find((s) => s.id === animal.speciesId);
    if (!species) continue;
    const a = button(
      '',
      () => {
        selected = null;
        candidate = null;
        picking = false;
        animalSelected = true;
        mark();
        const collect = button(
          species.name + 'の素材採取',
          () => {
            if (!species.food || window.confirm('ゲーム内の個体から素材を加工しますか？'))
              run('collect', { animalId: animal.id });
          },
          'nx-grove-harvest',
        );
        collect.disabled = animal.status !== 'active';
        inspector.replaceChildren(
          n('div', '動物', 'nx-grove-inspect-kicker'),
          n('h3', species.name),
          n('p', 'HP ' + animal.hp + '/' + animal.maxHp + ' ／ ATK ' + animal.attack),
          collect,
        );
      },
      'nx-grove-animal-hit',
    );
    a.dataset.motion = species.motion;
    a.setAttribute('aria-label', species.name + 'を調べる');
    const [ax, ay] = animalCells[i] ? projection(animalCells[i]) : [12 + i * 9, 88];
    a.style.left = ax + '%';
    a.style.top = ay + 2 + '%';
    const art = n('canvas');
    art.width = 80;
    art.height = 80;
    drawAnimal(art, species, variantAppearance(species.biomeId, animal.variantId));
    a.append(art, n('span', species.name, 'nx-grove-animal-tag'));
    stage.append(a);
  }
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
  if (map) side.append(map);
  side.append(inspector);
  root.append(stage, side);
  return root;
}
