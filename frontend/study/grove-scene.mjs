import { paintLandmarks } from './grove-landmarks.mjs';
// The planting order is shared with the timer forest.
import { TREE_SPECIES, CELESTIAL_FUSIONS, seasonForMonth } from './grove-tree-catalog.mjs';
import { SPECIES, variantAppearance } from './grove-catalog.mjs';
import { MINIMUM_FOOD_POPULATION } from './grove-ecosystem.mjs';
import { jstDate } from './roadmap-core.mjs';

const W = 1200;
const H = 800;
const SCALE = 3.62;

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
      fruit(ctx, kind, a, b, s * 0.78);
    if (kind === 'celestial' || kind === 'star') {
      star(ctx, 0, -43, 5.2, '#fff4c6');
      star(ctx, -19, -37, 2, '#e7faff');
      star(ctx, 18, -20, 2.7, '#fff9dd');
    }
  }
  ctx.restore();
}
// Aquatic locations retain the invisible logical cells; there is no land platform.
function drawOcean(ctx, night, sunX) {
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
      x = sunX + (seed(i) - 0.5) * (55 + i * 3);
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
// Osaka, the same location as HOME. NOAA fractional-year approximation,
// including the conventional 90.833 degree sunrise/sunset zenith.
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
function skyLayer(ctx, light, id, t) {
  const { night, weather, x, y, twilight } = light;
  const overcast = weather >= 2;
  const cosmic = ['star', 'moon', 'dream', 'aurora'].includes(id);
  const stars = night || cosmic;
  const colors = night
    ? ['#081732', '#1c3862', '#527697']
    : cosmic
      ? ['#302964', '#8d82ca', '#f6c8cb']
      : overcast
        ? ['#5385a2', '#98bcc7', '#dee5ce']
        : ['#419acc', '#8fd7ea', '#fff1bd'];
  ctx.fillStyle = gradient(ctx, 0, 0, 282, colors);
  ctx.fillRect(0, 0, W, H);
  if (twilight) {
    ctx.globalAlpha = twilight * (overcast ? 0.62 : 1);
    ctx.fillStyle = gradient(ctx, 0, 0, 244, ['#514376', '#de7382', '#ffae60', '#ffe39c']);
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (!night && light.dusk) {
    ctx.globalAlpha = light.dusk;
    ctx.fillStyle = gradient(ctx, 0, 0, 282, ['#081732', '#1c3862', '#527697']);
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (stars) {
    glow(ctx, 380, 60, 320, '#797cfa45');
    for (let i = 0; i < 145; i++) {
      const sx = noise(i) * W,
        sy = noise(i + 232) * 236;
      ctx.globalAlpha = 0.58 + 0.38 * Math.sin(t * (0.6 + noise(i)) + i);
      if (i % 9 === 0) {
        glow(ctx, sx, sy, 13, '#96e0ff86');
        star(ctx, sx, sy, 4.8, '#fff7cb');
      } else oval(ctx, sx, sy, 1.2, 1.2, '#ffffff');
    }
    ctx.globalAlpha = 1;
    if (id === 'aurora' || id === 'dream' || id === 'star') {
      for (let i = 0; i < 240; i++) {
        const h = 82 + 31 * Math.sin(i / 29 + t * 0.3) + 13 * Math.sin(i / 13);
        ctx.fillStyle = gradient(ctx, 0, h - 90, h + 12, ['#40f2ef00', '#4aefb855', '#7284ff00']);
        ctx.fillRect(i * 5, h - 90, 5, 102);
      }
    }
  }
  ctx.globalAlpha = id === 'sun' || id === 'moon' ? 0 : overcast ? 0.44 : 1;
  glow(ctx, x, y, night ? 102 : 215, night ? '#a3dcf681' : '#fff1abde');
  glow(ctx, x, y, 58, '#ffefca99');
  oval(ctx, x, y, night ? 25 : 32, night ? 25 : 32, night ? '#fff0ce' : '#fffee1');
  if (night)
    for (let i = 0; i < 8; i++)
      oval(
        ctx,
        x + noise(i) * 30 - 15,
        y + noise(i + 3) * 30 - 15,
        2 + (i % 4),
        2 + (i % 4),
        '#babaab50',
      );
  ctx.globalAlpha = overcast ? 0.44 : 1;
  for (let i = 0; i < (overcast ? 15 : 7); i++) {
    const cx = ((noise(i + 45) * 1600 + t * (4 + (i % 4) * 2)) % 1600) - 200;
    const cy = 30 + noise(i + 49) * 155;
    const size = 0.52 + noise(i) * 0.82;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(size, size);
    ctx.globalAlpha = night ? 0.18 : overcast ? 0.86 : 0.64;
    const fill = gradient(
      ctx,
      0,
      -43,
      12,
      night
        ? ['#93b2cc', '#32446a']
        : twilight > 0.4
          ? ['#ffe5ae', '#ec947f', '#a15e80']
          : overcast
            ? ['#e3edf2', '#adbfce', '#798fa9']
            : ['#ffffea', '#fffef6', '#cee8ef'],
    );
    ctx.beginPath();
    for (let j = 0; j < 14; j++) {
      const dx = (j - 7) * 17,
        r = 13 + noise(i * 40 + j) * 31 * (1 - Math.abs(dx) / 145);
      ctx.moveTo(dx + 1.55 * r, 3 - r * 0.65);
      ctx.ellipse(dx, 3 - r * 0.65, 1.55 * r, r * 0.8, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = fill;
    ctx.fill();
    oval(ctx, 5, 7, 152, 3, night ? '#8298ba' : '#fff0cc');
    ctx.restore();
  }
  ctx.globalAlpha = 1;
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
function ridge(ctx, id, colors) {
  const sand = ['desert', 'oasis', 'fossil'].includes(id);
  for (let layer = 0; layer < 4; layer++) {
    const points = [[0, H]];
    for (let x = 0; x <= W; x += 4) {
      const a = x / 112 + layer * 4.7;
      const wave = 33 * Math.sin(a) + 18 * Math.cos(a * 1.9) + 12 * Math.sin(a * 0.52);
      const y =
        171 +
        layer * 34 +
        wave * (sand ? 0.62 : 1) +
        (sand ? 0 : noise(x + layer) * 9 + 7 * Math.sin(a * 6)) +
        Math.sin((x / W) * Math.PI) * 29;
      points.push([x, y]);
    }
    ctx.globalAlpha = 0.45 + layer * 0.15;
    poly(ctx, gradient(ctx, 0, 100, 330, [colors[0], layer < 2 ? '#eed8ab' : colors[3]]), [
      ...points,
      [W, H],
    ]);
    ctx.globalAlpha = 1;
    if (!sand && layer >= 2 && id !== 'volcano')
      for (const [x, y] of points) {
        const h = 6 + noise(x + layer) * 24;
        poly(ctx, colors[3] + '88', [
          [x - 6, y + 6],
          [x, y - h],
          [x + 6, y + 6],
        ]);
      }
  }
}
function field(ctx, id, light) {
  const c = environments[id] || environments.meadow;
  const lava = id === 'volcano';
  const sand = ['desert', 'fossil', 'moon', 'salt'].includes(id);
  const snow = ['glacier', 'aurora', 'cloud'].includes(id);
  ridge(ctx, id, c);
  if (lava) {
    poly(ctx, gradient(ctx, 0, 85, 330, ['#542637', '#432333', '#a34e3b']), [
      [540, 354],
      [728, 219],
      [808, 112],
      [851, 104],
      [888, 116],
      [975, 203],
      [1200, 330],
      [1200, 400],
    ]);
    for (let i = 0; i < 18; i++) {
      const x = 813 + i * 4;
      poly(ctx, i % 2 ? '#321d354f' : '#ff9c4c20', [
        [x, 113],
        [x + 5, 121],
        [610 + i * 31, 329],
      ]);
    }
    glow(ctx, 850, 109, 136, '#ff5728d0');
    oval(ctx, 848, 111, 38, 6, '#fff18a');
  }
  // Soft overlapping hills extend through the foreground without a board edge.
  for (let layer = 0; layer < 4; layer++) {
    const y = 291 + layer * 127;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      320,
      y - 92 * Math.cos(layer * 2),
      685,
      y + 72 * Math.cos(layer * 2),
      1200,
      y - 35 * Math.cos(layer * 2),
    );
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, 0, y - 38, y + 220, [c[1], c[2], c[3]]);
    ctx.fill();
  }
  for (let i = 0; i < 2800; i++) {
    const x = noise(i + 55) * W,
      y = 281 + noise(i * 3) * 522;
    const s = y / H;
    const color = i % 3 ? '#fff0ae42' : c[3] + '50';
    if (sand || snow || lava) oval(ctx, x, y, noise(i) * 19 * s, 1.6 * s, color);
    else line(ctx, color, s * 1.8, x, y, x + 4 * s, y - 6 * s);
  }
  for (let i = 0; i < 95; i++) {
    const x = noise(i + 834) * W,
      y = 265 + noise(i + 400) * 520;
    const s = (y - 190) / 520;
    if (i % 5 === 0 || sand || lava || snow) {
      oval(ctx, x, y + 2, 22 * s, 6 * s, '#12293744');
      poly(ctx, c[3], [
        [x - 16 * s, y],
        [x - 10 * s, y - 12 * s],
        [x + 7 * s, y - 16 * s],
        [x + 14 * s, y],
      ]);
      poly(ctx, c[0], [
        [x - 16 * s, y],
        [x - 10 * s, y - 12 * s],
        [x + 7 * s, y - 16 * s],
        [x, y - 4 * s],
      ]);
    } else {
      for (let j = 0; j < 6; j++) {
        const dx = x + noise(j + i) * 32,
          dy = y + noise(i * 6 + j) * 15;
        line(ctx, c[3], 2 * s, dx, dy, dx - 3 * s, dy - 11 * s);
        oval(
          ctx,
          dx - 3 * s,
          dy - 11 * s,
          4 * s,
          3 * s,
          ['#fffbd9', '#ffba53', '#ff909d', '#d9b4fd'][i % 4],
        );
        oval(ctx, dx - 3 * s, dy - 11 * s, s, s, '#ffbf32');
      }
    }
  }
  // Foliage, spires and boulders at the perimeter leave all 25 planting sites free.
  for (let i = 0; i < 100; i++) {
    const x = i < 52 ? noise(i + 19) * W : (i % 2 ? W : 0) + (i % 2 ? -1 : 1) * noise(i) * 101;
    const y = i < 52 ? 239 + noise(i + 24) * 67 : 353 + noise(i + 35) * 462;
    const h = (i < 52 ? 18 : 56) + noise(i + 81) * (i < 52 ? 45 : 125);
    if (lava && x > 730 && x < 970) continue;
    if (sand || snow || lava || id === 'crystal') {
      if (i % 3) continue;
      const height = sand ? h * 0.54 : h;
      poly(ctx, c[3], [
        [x - 0.28 * h, y],
        [x - height * 0.06, y - height],
        [x + 0.15 * h, y - height * 0.76],
        [x + 0.32 * h, y],
      ]);
      poly(ctx, c[0], [
        [x - 0.28 * h, y],
        [x - height * 0.06, y - height],
        [x + 0.06 * h, y],
      ]);
    } else {
      oval(ctx, x, y, h * 0.33, h * 0.08, '#15342936');
      line(ctx, '#604338', h * 0.058, x, y, x, y - h * 0.67);
      if (['cherry', 'autumn', 'candy', 'rainforest', 'fungus', 'dream'].includes(id)) {
        const bloom = id === 'cherry' ? '#f791b0' : id === 'autumn' ? '#eb7838' : c[2];
        for (let j = 0; j < 7; j++)
          oval(
            ctx,
            x + Math.cos(j) * h * 0.2,
            y - h * (0.58 + 0.17 * Math.sin(j)),
            h * 0.26,
            h * 0.23,
            j < 3 ? c[3] : bloom,
          );
        oval(
          ctx,
          x - h * 0.08,
          y - h * 0.83,
          h * 0.25,
          h * 0.16,
          id === 'cherry' ? '#ffd5d8' : c[1],
        );
      } else if (id === 'bamboo') {
        for (let j = -2; j <= 2; j++) {
          line(ctx, j % 2 ? c[2] : c[3], 5, x + j * 6, y, x + j * 9, y - h);
          for (let k = 1; k < 5; k++) oval(ctx, x + j * 8, y - (k * h) / 5, 12, 3, c[3], j * 0.38);
        }
      } else
        for (let j = 0; j < 4; j++) {
          const w = h * (0.3 - j * 0.04),
            base = y - h * (0.16 + j * 0.16);
          poly(ctx, j === 3 ? c[2] : c[3], [
            [x - w, base],
            [x, base - h * 0.36],
            [x + w, base],
          ]);
          poly(ctx, '#fff7b32b', [
            [x - w, base],
            [x, base - h * 0.36],
            [x - 0.04 * h, base - 0.07 * h],
          ]);
        }
    }
  }
  if (light.night || light.twilight || light.weather >= 2) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = light.night ? '#071842a8' : light.twilight > 0.35 ? '#b2443854' : '#31476533';
    ctx.fillRect(0, 0, W, H);
    if (!light.night && light.dusk) {
      ctx.globalAlpha = light.dusk;
      ctx.fillStyle = '#071842a8';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
function current(id, z) {
  const lava = id === 'volcano';
  const y = (lava ? 113 : 258) + (lava ? 742 : 600) * z;
  const bend = Math.sin(z * 9.6 - 1.42) * (40 + 260 * z) + Math.cos(z * 16) * 32;
  const x = lava
    ? 848 + z * (bend - 250 + 14 * Math.sin(z * 58))
    : 685 + bend + Math.exp(-z * 23) * Math.sin(z * 65) * 84;
  const width = (lava ? 5 : 2) + (lava ? 52 : 135) * z ** 1.5;
  return { x, y, width };
}

function stream(ctx, id, night) {
  const hot = id === 'volcano';
  const shore = [],
    other = [];
  for (let i = 0; i <= 240; i++) {
    const { x, y, width } = current(id, i / 240);
    const ripple = 2 * Math.sin(i / 3) + noise(i) * 3;
    shore.push([x - width - ripple, y]);
    other.push([x + width + ripple, y]);
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = hot ? 21 : 17;
  const points = shore.concat(other.reverse());
  poly(ctx, hot ? '#fd5b19' : '#5ca9b5', points, hot ? '#441f2a' : '#496143');
  ctx.lineWidth = hot ? 7 : 6;
  poly(
    ctx,
    gradient(
      ctx,
      0,
      hot ? 110 : 260,
      H,
      hot
        ? ['#ffef90', '#ff8a13', '#f64512', '#a81f15']
        : night
          ? ['#588ba5', '#25527c', '#0b3553']
          : ['#c5f2ea', '#4bbac3', '#20889f', '#195f7c'],
    ),
    points,
    hot ? '#e94418' : night ? '#54869c' : '#b8e6bb',
  );
  for (let i = 0; i < 80; i++) {
    const z = noise(i + 58),
      { x, y, width } = current(id, z);
    const bank = x + (i % 2 ? -1 : 1) * (width + 9 + noise(i) * 23);
    const r = 3 + z * noise(i + 213) * 18;
    oval(ctx, bank, y, r, r * 0.63, hot ? '#522740' : night ? '#203556' : '#45635c');
    oval(
      ctx,
      bank - 2,
      y - r * 0.38,
      r * 0.85,
      r * 0.34,
      hot ? '#be4734' : night ? '#475880' : '#9aa994',
    );
  }
}
function flowing(ctx, id, t, night) {
  const lava = id === 'volcano';
  for (let i = 0; i < 150; i++) {
    const z = (noise(i) + t * (lava ? 0.048 : 0.084)) % 1;
    const u = (noise(2 * i + 23) - 0.5) * 1.66;
    const a = current(id, z),
      b = current(id, z + 0.006 + noise(i + 52) * 0.012);
    ctx.globalAlpha = 0.23 + 0.42 * Math.sin(z * Math.PI);
    if (lava) {
      line(
        ctx,
        i % 4 ? '#ffcf32' : '#fff6a2',
        2 + z * 8,
        a.x + a.width * u,
        a.y,
        b.x + b.width * u,
        b.y,
      );
    } else {
      const x = a.x + a.width * u;
      line(ctx, night ? '#7be5f6' : '#edfffb', 1 + z * 2, x, a.y, x + (5 + 18 * z), a.y - 1);
    }
  }
  ctx.globalAlpha = 1;
  if (lava) {
    glow(ctx, 847, 108, 108 + 10 * Math.sin(t * 3), '#ff7b29bc');
    for (let i = 0; i < 44; i++) {
      const f = (noise(i) + t * 0.21) % 1;
      const x = 848 + Math.sin(i * 7 + f * 3) * (24 + 56 * f),
        y = 110 - f * 115;
      oval(ctx, x, y, 2, 3, '#ffde61');
      if (i % 4 === 0) glow(ctx, x, y, 9, '#ff8626e6');
    }
  }
}
function atmosphere(ctx, id, t, weather) {
  const deep = id === 'abyss' || id === 'vent';
  const sea = id === 'ocean' || id === 'coral';
  const desert = id === 'desert' || id === 'fossil';
  const snow = weather === 4 || id === 'glacier' || id === 'aurora';
  const rain = weather === 3 && !snow;
  for (let i = 0; i < 85; i++) {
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
    } else if (
      !rain &&
      !snow &&
      (id === 'cherry' || id === 'autumn' || id === 'volcano' || i % 3 === 0)
    ) {
      const rising = id === 'volcano' || (id !== 'cherry' && id !== 'autumn');
      const y = (p * 800 + t * (9 + (i % 18))) % 800;
      const px = x + Math.sin(i + t * 0.7) * 20;
      if (rising) {
        const py = 800 - y * 0.68;
        glow(ctx, px, py, 10, '#ffdb586c');
        oval(ctx, px, py, 1.8, 1.8, '#ffea86');
      } else oval(ctx, px, y, 4, 2, id === 'cherry' ? '#ffd6e3' : '#ffb338', t + i);
    }
    if (!deep && (snow || rain)) {
      const y = (p * 830 + t * (rain ? 330 : 28 + (i % 15))) % 830;
      if (rain) line(ctx, '#e1f6ff66', 1.4, x - y * 0.13 + 50, y, x - y * 0.13 + 47, y + 16);
      else oval(ctx, x + Math.sin(t + i) * 12, y, 2 + (i % 3), 2 + (i % 3), '#f5faffaf');
    }
  }
}

function hasStream(id) {
  return ![
    'ocean',
    'coral',
    'abyss',
    'vent',
    'desert',
    'fossil',
    'moon',
    'salt',
    'cloud',
    'sky',
    'machine',
  ].includes(id);
}
function bank(id, y) {
  return current(id, id === 'volcano' ? (y - 113) / 742 : (y - 258) / 600);
}
// Keep the original planting order. Spread rows across the banks, away from the current.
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
      const y = 303 + row * 103 + noise(i + 15) * 9;
      const { x: mid, width } = bank(id, y);
      let x = 160 + col * 213 + (row % 2) * 42;
      if (hasStream(id)) {
        const left = Math.max(1, Math.min(4, Math.round((mid - 80) / 208)));
        const start = col < left ? 106 : mid + width + 50;
        const end = col < left ? mid - width - 50 : 1094;
        x =
          start +
          (end - start) * (col < left ? (col + 0.5) / left : (col - left + 0.5) / (5 - left));
      }
      return { ...cell, x, y, size: 0.52 + row * 0.117 };
    })
    .sort((a, b) => a.order - b.order);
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
function treesFor(entries, id, light) {
  return [...entries]
    .sort((a, b) => a.cell.y - b.cell.y)
    .map(({ cell, species }) => {
      const sprite = n('canvas');
      sprite.width = 192;
      sprite.height = 208;
      const g = sprite.getContext('2d');
      g.save();
      g.translate(96, 196);
      g.scale(SCALE, SCALE);
      drawTree(g, species, 0, 0, 1, false);
      g.restore();
      lighting(g, id, light, cell.size);
      return (ctx, t, tilt) => {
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
          oval(ctx, shift / 2, 3, 54 + Math.abs(shift) * 0.42, 13, '#102b383d', -shift * 0.003);
          oval(ctx, 0, 1, 24, 7, '#15282e57');
        }
        if (tilt) ctx.rotate(tilt(cell.x));
        const wind = Math.sin(t * 1.45 + cell.x / 230) + 0.42 * Math.sin(t * 2.8 + cell.y / 42);
        ctx.transform(1, 0, wind * (light.weather === 3 ? 0.055 : 0.032), 1, 0, 0);
        ctx.drawImage(sprite, -96, -196);
        ctx.restore();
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

// Choose a continuous clear stretch once per visitor, including the full sprite above its feet.
export function animalTrail(id, species, i, entries, fit = 1) {
  const flying = species.motion === 'fly';
  const stream = hasStream(id);
  const swimming = stream && species.motion === 'swim';
  let best;
  for (let y = flying ? 105 : 350; y <= (flying ? 215 : 766); y += 16) {
    const size = fit * animalScale(species.id) * (flying ? 0.85 : 0.42 + y / 1100);
    const radius = 42 * size;
    const { x, width } = bank(id, y);
    const blocked = entries
      .filter(({ cell }) => y >= cell.y - 190 * cell.size && y - 80 * size <= cell.y + 6)
      .map(({ cell }) => [cell.x - 94 * cell.size - radius, cell.x + 94 * cell.size + radius]);
    if (stream && !flying && !swimming)
      blocked.push([x - width - radius - 14, x + width + radius + 14]);
    let start = swimming ? x - width * 0.48 : 62 + radius;
    const end = swimming ? x + width * 0.48 : 1138 - radius;
    blocked.push([end, Infinity]);
    for (const [left, right] of blocked.sort((a, b) => a[0] - b[0])) {
      const length = left - start;
      const target = flying ? 110 + (i % 4) * 30 : 400 + ((i * 137 + 235) % 355);
      const score =
        Math.min(length, 320) -
        Math.abs(y - target) * 0.75 +
        (start > 600 === Boolean(i % 2) ? 45 : 0);
      if (length > 0 && (!best || score > best.score)) best = { start, length, y, size, score };
      start = Math.max(start, right);
      if (start >= end) break;
    }
  }
  if (!best && fit > 0.3) return animalTrail(id, species, i, entries, fit * 0.85);
  return best;
}

function wander(a, art, species, appearance, id, i, entries) {
  const trail = animalTrail(id, species, i, entries);
  if (!trail) {
    a.hidden = true;
    return () => {};
  }
  const { start, length, y, size } = trail;
  // Match the 80-unit swept box used by animalTrail, independent of CSS width.
  a.style.width = (80 / W) * 100 + '%';
  art.style.transformOrigin = 'center';
  let elapsed = i * 5.7,
    previous = 0,
    held = false,
    ready = false;
  a.addEventListener('pointerdown', (e) => {
    held = true;
    a.setPointerCapture(e.pointerId);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    a.addEventListener(event, () => (held = false));
  return (t, light) => {
    const dt = Math.min(0.16, Math.max(0, t - previous));
    previous = t;
    if (ready && (held || a.matches(':hover,:focus-visible'))) return;
    ready = true;
    elapsed += dt;
    const fly = species.motion === 'fly',
      swim = species.motion === 'swim';
    const p = elapsed * (fly ? 0.32 : 0.19);
    const x = start + length * (0.5 + 0.49 * Math.sin(p));
    const right = Math.cos(p) > 0;
    a.style.left = (x / W) * 100 + '%';
    a.style.top = ((y - 40 * size) / H) * 100 + '%';
    art.style.transform = 'scale(' + (right !== swim ? size : -size) + ',' + size + ')';
    const gait =
      species.motion === 'walk' ? ((right ? x : -x) * Math.PI) / (18 * size) : elapsed * 9;
    drawAnimal(art, species, appearance, elapsed, id, light, size, gait);
  };
}

function animateGrove(
  stage,
  canvas,
  id,
  preview,
  entries,
  patterns,
  title,
  visitors,
  still = false,
  trial,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const water = ['ocean', 'coral'].includes(id),
    deep = ['abyss', 'vent'].includes(id);
  const river = hasStream(id);
  const scale = canvas.width / W;
  ctx.scale(scale, scale);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = () => {
    const surface = document.createElement('canvas');
    surface.width = canvas.width;
    surface.height = canvas.height;
    return surface.getContext('2d');
  };
  const land = layer();
  land.scale(scale, scale);
  let trees;
  let key = '',
    light,
    checked = -Infinity;
  function paint(time) {
    if (time - checked >= 10000) {
      checked = time;
      light = groveLight(Date.now(), document.getElementById('startupWeather')?.dataset, preview);
    }
    const { night, phase, weather } = light;
    const t = reduced.matches ? 0 : time / 1000;
    const next = [
      phase,
      weather,
      Math.round(light.dusk * 10),
      Math.round(light.twilight * 8),
      Math.round(light.x),
    ].join('/');
    if (key !== next) {
      key = next;
      trees = treesFor(entries, id, light);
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
      if (deep) drawAbyss(land, night);
      else if (water) drawOcean(land, night, light.x);
      else {
        field(land, id, light);
        if (river) stream(land, id, night);
      }
      paintLandmarks(land, id, light, { oval, line, star, gradient, glow, noise });
    }
    if (!deep) skyLayer(ctx, light, id, t);
    ctx.drawImage(land.canvas, 0, 0, W, H);
    if (river) flowing(ctx, id, t, night);
    if (patterns.length && night && !deep) drawConstellations(ctx, patterns);
    const player = trial?.player;
    const effect = player?.update(time, reduced.matches);
    const tilt = effect ? (x) => player.treeTilt(effect, x) : null;
    for (const tree of trees) tree(ctx, t, tilt);
    if (effect) player.paint(ctx, effect);
    for (const move of visitors) move(t, light);
    atmosphere(ctx, id, t, weather);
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
  paint(0);
  if (!still) requestAnimationFrame(frame);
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
export function fusionResult(left, right) {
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
  nightPreview,
  credits,
  inventory,
  demo,
  run,
  lastEvent,
  map,
  paper,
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
  const cells = paper?.plots ?? forestPlots(biome.id);
  const entries = trees
    .slice(0, cells.length)
    .map((tree, i) => ({
      tree,
      cell: paper ? cells.find((cell) => cell.i === paper.positions[tree.id]) : cells[i],
      species: speciesById.get(tree.speciesId),
    }))
    .filter((e) => e.species && e.cell);
  const visitors = [];
  stage.append(canvas);
  if (patterns.length && biome.id !== 'abyss') {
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
        cells.length,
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
      ac.scale(paper ? 1.9 : 2.65, paper ? 1.9 : 2.65);
      if (paper) paper.drawTree(ac, e.species, 0, 0);
      else drawTree(ac, e.species, 0, 0, 1);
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
      ac.scale(paper ? 1.7 : 2.3, paper ? 1.7 : 2.3);
      if (paper) paper.drawTree(ac, e.species, 0, 0);
      else drawTree(ac, e.species, 0, 0, 1, false);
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
    el.style.width = Math.max(7, entry.cell.size * (paper ? 17 : 12)) + '%';
    el.style.height = Math.max(12, entry.cell.size * (paper ? 28 : 21)) + '%';
    el.style.left = x + '%';
    el.style.top = y + '%';
    el.style.zIndex = String(100 + Math.round(entry.cell.y / 10));
    el.append(n('span', entry.species.name, 'nx-grove-tree-tag'));
    buttons.set(entry, el);
    stage.append(el);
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
  for (const [i, animal] of animals.slice(0, 8).entries()) {
    const species = SPECIES.find((s) => s.id === animal.speciesId);
    if (!species) continue;
    const a = button(
      '',
      () => {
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
          const collect = button(
            species.name + 'の素材採取',
            () => {
              if (!species.food || window.confirm('ゲーム内の個体から素材を加工しますか？'))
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
      },
      'nx-grove-animal-hit',
    );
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
          ),
    );
    a.append(art, n('span', species.name, 'nx-grove-animal-tag'));
    stage.append(a);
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
      false,
      trial,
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
  side.append(inspector);
  root.append(stage, side);
  return root;
}

// One static, reduced-resolution frame per destination. Never start an overview animation loop.
export function landscapePreview(id, trees, night) {
  const canvas = n('canvas');
  canvas.width = 240;
  canvas.height = 160;
  const cells = forestPlots(id);
  const entries = trees
    .slice(0, 25)
    .map((tree, i) => ({ cell: cells[i], species: speciesById.get(tree.speciesId) }))
    .filter((e) => e.species);
  animateGrove(canvas, canvas, id, night, entries, [], n('span'), [], true);
  return canvas;
}
