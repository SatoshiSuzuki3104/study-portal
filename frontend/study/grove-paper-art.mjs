// B11 original paper sculpture: reusable canvas layers, no image downloads.
// Coordinates are in the same 1200 x 800 scene space as grove-scene.mjs.
const WIDTH = 1200;
const HEIGHT = 800;
const SCALE = 3.62;

export const PAPER_PLOTS = Object.freeze(
  [
    [200, 333, 0.64],
    [865, 330, 0.64],
    [390, 355, 0.69],
    [1000, 373, 0.7],
    [190, 500, 0.87],
    [845, 485, 0.85],
    [405, 525, 0.9],
    [1010, 535, 0.9],
    [230, 665, 1],
    [864, 644, 1],
    [418, 685, 1.04],
    [755, 710, 1.04],
  ].map(([x, y, size], i) => Object.freeze({ i, order: i, x, y, size })),
);

function polygon(ctx, points, fill, edge = '') {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function crease(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function shifted(points, dx, dy) {
  return points.map(([x, y]) => [x + dx, y + dy]);
}

// The small displaced cardstock edge is part of the geometry, not a color filter.
function sheet(ctx, points, face, edge, depth = 3) {
  polygon(ctx, shifted(points, 0, depth), edge);
  polygon(ctx, points, face);
}

function shade(ctx, points, blur = 8, offset = 5) {
  ctx.save();
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = offset;
  ctx.shadowColor = '#392d2955';
  polygon(ctx, points, '#392d2926');
  ctx.restore();
}

function foldedFlower(ctx, x, y, r, face, fold) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    const petal = [
      [0, 0],
      [-r * 0.43, -r * 0.54],
      [-r * 0.2, -r],
      [r * 0.2, -r],
      [r * 0.43, -r * 0.54],
    ];
    sheet(ctx, petal, face, fold, 0.7);
    polygon(
      ctx,
      [
        [0, 0],
        [0, -r * 0.92],
        [r * 0.43, -r * 0.54],
      ],
      fold,
    );
    ctx.restore();
  }
  ellipse(ctx, 0, 0, r * 0.17, r * 0.17, '#f2cf78');
  ctx.restore();
}

function paperRidge(ctx, outline, face, fold, base) {
  shade(ctx, outline, 12, 6);
  sheet(ctx, outline, face, '#9bab9e', 4);
  for (const [i, point] of outline.slice(1, -1).entries()) {
    if (i % 2) polygon(ctx, [outline[i], point, [point[0] + 22, base]], fold);
  }
}
function paperCloud(ctx, x, y, size, night) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const points = [
    [-65, 12],
    [-64, -2],
    [-38, -7],
    [-22, -29],
    [8, -32],
    [27, -13],
    [52, -5],
    [67, 12],
  ];
  shade(ctx, points, 7, 5);
  sheet(ctx, points, night ? '#7789a2' : '#fff9e9', night ? '#526982' : '#c9cbb9', 4);
  crease(
    ctx,
    [
      [-64, 10],
      [4, 3],
      [67, 10],
    ],
    night ? '#a7b9c8' : '#e0dfcc',
  );
  ctx.restore();
}

function drawGarden(ctx, night) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, night ? '#243850' : '#f3e4d4');
  sky.addColorStop(1, night ? '#637979' : '#fff4dd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Paper fibers are deliberately subtle; they are deterministic and cached.
  for (let i = 0; i < 240; i++) {
    const x = (i * 193 + 19) % WIDTH;
    const y = (i * 137 + 37) % HEIGHT;
    crease(
      ctx,
      [
        [x, y],
        [x + 5 + (i % 7), y + 0.5],
      ],
      '#92826416',
      0.8,
    );
  }
  ellipse(ctx, 970, 102, 64, 64, night ? '#d7e4f1' : '#e5a857');
  ellipse(ctx, 967, 99, 59, 59, night ? '#f2ebc6' : '#f6cc80');
  paperCloud(ctx, 307, 124, 1.25, night);
  paperCloud(ctx, 790, 68, 0.82, night);
  paperCloud(ctx, 1110, 175, 0.8, night);
  paperRidge(
    ctx,
    [
      [24, 271],
      [145, 153],
      [239, 188],
      [376, 101],
      [502, 233],
      [611, 129],
      [733, 204],
      [914, 119],
      [1170, 264],
    ],
    night ? '#526b80' : '#b2c5b4',
    night ? '#41596e' : '#8fa596',
    271,
  );
  paperRidge(
    ctx,
    [
      [30, 292],
      [195, 237],
      [322, 204],
      [474, 267],
      [621, 192],
      [751, 245],
      [918, 202],
      [1170, 284],
    ],
    night ? '#425d62' : '#8ba78e',
    night ? '#354c53' : '#698b77',
    292,
  );
  // A raised book-shaped board, with three visible layers of cardboard.
  const platform = [
    [72, 275],
    [1125, 275],
    [1175, 725],
    [1115, 766],
    [83, 766],
    [25, 725],
  ];
  shade(ctx, shifted(platform, 0, 4), 25, 14);
  sheet(ctx, shifted(platform, 0, 12), '#b9946f', '#927252', 10);
  sheet(ctx, shifted(platform, 0, 6), '#dbbd94', '#ad8b68', 5);
  sheet(ctx, platform, night ? '#5e7b67' : '#b7c88a', '#829a69', 5);
  const lawn = [
    [89, 288],
    [1110, 288],
    [1158, 717],
    [1100, 750],
    [100, 750],
    [44, 717],
  ];
  sheet(ctx, lawn, night ? '#779077' : '#d1d6a0', '#9eaa74', 3);
  // Folded stream, bank edges and inlaid water ribbons are separate cut layers.
  const river = [
    [499, 288],
    [623, 288],
    [647, 365],
    [598, 430],
    [678, 510],
    [714, 584],
    [652, 661],
    [702, 750],
    [504, 750],
    [464, 661],
    [518, 584],
    [488, 514],
    [443, 442],
    [513, 367],
  ];
  shade(ctx, river, 5, 2);
  sheet(ctx, river, night ? '#577b82' : '#81c0c5', '#559da6', 3);
  crease(
    ctx,
    [
      [519, 293],
      [542, 364],
      [476, 442],
      [525, 515],
      [551, 581],
      [494, 660],
      [534, 747],
    ],
    night ? '#93b7b4' : '#c7e7db',
    4,
  );
  crease(
    ctx,
    [
      [586, 298],
      [617, 363],
      [571, 431],
      [650, 515],
      [686, 581],
      [630, 660],
      [681, 740],
    ],
    night ? '#79a2a8' : '#abd5d8',
    2,
  );
  // A folded pedestrian bridge: the center fold and the exposed risers cast shadows.
  const bridge = [
    [459, 442],
    [592, 405],
    [705, 452],
    [690, 481],
    [590, 441],
    [475, 480],
  ];
  shade(ctx, bridge, 10, 8);
  sheet(ctx, bridge, '#eace9d', '#9b7252', 8);
  polygon(
    ctx,
    [
      [459, 442],
      [592, 405],
      [590, 441],
      [475, 480],
    ],
    '#f2ddb3',
  );
  crease(
    ctx,
    [
      [459, 429],
      [592, 392],
      [705, 439],
    ],
    '#ae675d',
    6,
  );
  crease(
    ctx,
    [
      [475, 467],
      [590, 428],
      [690, 468],
    ],
    '#ae675d',
    6,
  );
  for (const [x, y] of [
    [459, 429],
    [520, 413],
    [592, 392],
    [645, 414],
    [705, 439],
    [475, 467],
    [533, 447],
    [590, 428],
    [640, 447],
    [690, 468],
  ]) {
    crease(
      ctx,
      [
        [x, y],
        [x, y + 15],
      ],
      '#a16f56',
      4,
    );
  }
  // Cardstock stepping stones, flower beds and raised grass tufts (not plantable objects).
  for (let i = 0; i < 16; i++) {
    const x = i < 8 ? 125 + i * 43 : 764 + (i - 8) * 42;
    const y = 570 + Math.sin(i * 0.72) * 19;
    const stone = [
      [x - 19, y],
      [x - 10, y - 8],
      [x + 13, y - 9],
      [x + 22, y],
      [x + 9, y + 8],
      [x - 12, y + 8],
    ];
    sheet(ctx, stone, '#e9dcbb', '#a9a683', 3);
  }
  for (let i = 0; i < 47; i++) {
    const x = i % 2 ? 92 + ((i * 73) % 91) : 1035 + ((i * 73) % 86);
    const y = 313 + ((i * 67) % 395);
    polygon(
      ctx,
      [
        [x - 8, y],
        [x - 10, y - 16],
        [x, y - 7],
        [x + 7, y - 20],
        [x + 12, y],
      ],
      '#78996d',
    );
    if (i % 3 === 0) foldedFlower(ctx, x, y - 12, 8, '#f8d5ca', '#d69ca3');
  }
}

function canopyColors(species) {
  const id = species.id;
  if (/cherry|plum|dream/.test(id)) return ['#f3d4cc', '#d99ba9', '#b7748e', '#fff0dd'];
  if (/star|constellation|moon|nebula|meteor/.test(id))
    return ['#d5d0eb', '#a1a4cf', '#777fba', '#f7da8b'];
  if (/water|ice|glow|salt/.test(id)) return ['#d5e9e4', '#8ec5ca', '#6598ab', '#f5f1d7'];
  return ['#d9dfad', '#a4b77a', '#779568', '#f1ca7c'];
}

// The canopy is a folded polygon on a freestanding card trunk. Branch support,
// bevel, fold line, paper petals and material tokens remain distinct at any scale.
export function drawPaperTree(ctx, species, x, y, size = 1, unfolding = 1) {
  const [face, fold, edge, highlight] = canopyColors(species);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ellipse(ctx, 4, 0.5, 16, 3.6, '#38423c36');
  const base = [
    [-9, -2],
    [0, -6],
    [9, -2],
    [0, 1.5],
  ];
  sheet(ctx, base, '#e5cc9e', '#b0926b', 1.2);
  const trunk = [
    [-4, -2],
    [-3.5, -33],
    [1, -44],
    [5, -31],
    [4, -2],
  ];
  sheet(ctx, trunk, '#b68f70', '#82664f', 0.8);
  polygon(
    ctx,
    [
      [0, -2],
      [1, -44],
      [5, -31],
      [4, -2],
    ],
    '#8c6c57',
  );
  ctx.translate(0, -13);
  ctx.scale(Math.max(0.1, unfolding), Math.max(0.15, unfolding));
  ctx.translate(0, 13);
  const crown = [
    [-25, -25],
    [-27, -37],
    [-18, -45],
    [-12, -56],
    [0, -52],
    [10, -58],
    [22, -48],
    [26, -35],
    [19, -23],
    [8, -19],
    [0, -23],
    [-11, -19],
  ];
  ctx.save();
  ctx.translate(1.1, 1.5);
  polygon(ctx, crown, edge);
  ctx.restore();
  sheet(ctx, crown, face, edge, 0.8);
  polygon(
    ctx,
    [
      [-27, -37],
      [-18, -45],
      [-12, -56],
      [-6, -37],
      [-11, -19],
    ],
    fold,
  );
  polygon(
    ctx,
    [
      [-6, -37],
      [0, -52],
      [10, -58],
      [11, -41],
      [8, -19],
      [0, -23],
    ],
    highlight,
  );
  polygon(
    ctx,
    [
      [11, -41],
      [22, -48],
      [26, -35],
      [19, -23],
      [8, -19],
    ],
    fold,
  );
  crease(
    ctx,
    [
      [-12, -56],
      [-6, -37],
      [-11, -19],
    ],
    edge,
    0.6,
  );
  crease(
    ctx,
    [
      [10, -58],
      [11, -41],
      [8, -19],
    ],
    edge,
    0.6,
  );
  for (const [i, [px, py]] of [
    [-15, -36],
    [-5, -46],
    [11, -44],
    [17, -31],
    [1, -28],
  ].entries()) {
    if (/cherry|plum|dream/.test(species.id))
      foldedFlower(ctx, px, py, 5.6 + (i % 2), '#fff1e3', '#e0a2b1');
    else {
      const fruit = [
        [px, py - 4],
        [px - 3.5, py],
        [px, py + 5],
        [px + 3.5, py],
      ];
      sheet(ctx, fruit, highlight, edge, 0.8);
      polygon(
        ctx,
        [
          [px, py - 4],
          [px, py + 5],
          [px + 3.5, py],
        ],
        fold,
      );
    }
  }
  ctx.restore();
}

function paperAnimal(canvas, species, time, stride) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 80, 80);
  ctx.save();
  ctx.translate(40, 58);
  ellipse(ctx, 0, 6, 20, 4, '#39504730');
  if (species.id === 'petal-butterfly') {
    const spread = 0.77 + Math.sin(time * 5) * 0.22;
    ctx.save();
    ctx.translate(0, -22);
    ctx.scale(spread, 1);
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.scale(direction, 1);
      sheet(
        ctx,
        [
          [0, 0],
          [8, -19],
          [24, -26],
          [26, -8],
          [15, 5],
          [8, 14],
        ],
        '#f4cbd4',
        '#b7789a',
        2,
      );
      polygon(
        ctx,
        [
          [0, 0],
          [24, -26],
          [15, 5],
        ],
        '#fff0d7',
      );
      crease(
        ctx,
        [
          [0, 0],
          [24, -26],
        ],
        '#ca8f9e',
        1,
      );
      ctx.restore();
    }
    ellipse(ctx, 0, 0, 3, 12, '#97617a');
    crease(
      ctx,
      [
        [0, -9],
        [-6, -17],
      ],
      '#97617a',
      1.5,
    );
    crease(
      ctx,
      [
        [0, -9],
        [6, -17],
      ],
      '#97617a',
      1.5,
    );
    ctx.restore();
  } else if (species.motion === 'fly') {
    const wing = Math.sin(time * 4) * 5;
    sheet(
      ctx,
      [
        [-20, -1],
        [-5, -22],
        [17, -17],
        [24, -4],
        [0, 1],
      ],
      '#9cb586',
      '#657e59',
      3,
    );
    polygon(
      ctx,
      [
        [-5, -22],
        [0, 1],
        [-20, -1],
      ],
      '#cfdaa0',
    );
    sheet(
      ctx,
      [
        [-13, -6],
        [-2, -26 + wing],
        [13, -10],
      ],
      '#dce7b8',
      '#9aaf82',
      2,
    );
    polygon(
      ctx,
      [
        [22, -13],
        [32, -9],
        [22, -5],
      ],
      '#d7a466',
    );
    ellipse(ctx, 17, -14, 2.8, 2.8, '#34403d');
  } else {
    sheet(
      ctx,
      [
        [-24, -7],
        [-15, -25],
        [11, -25],
        [21, -11],
        [4, -3],
      ],
      '#dcb8a4',
      '#a37967',
      3,
    );
    polygon(
      ctx,
      [
        [-15, -25],
        [4, -3],
        [-24, -7],
      ],
      '#f0d3be',
    );
    for (const x of [-15, 11]) {
      const step = Math.sin(stride) * Math.sign(x);
      polygon(
        ctx,
        [
          [x, -5],
          [x + 5, -6],
          [x + 2 + 6 * step, 8 - Math.max(0, Math.cos(stride) * Math.sign(x)) * 3],
        ],
        '#a37967',
      );
    }
    sheet(
      ctx,
      [
        [8, -20],
        [12, -39],
        [29, -35],
        [30, -16],
        [19, -11],
      ],
      '#e4bcad',
      '#a37967',
      2,
    );
    polygon(
      ctx,
      [
        [12, -39],
        [7, -48],
        [18, -42],
        [22, -39],
      ],
      '#a37967',
    );
    polygon(
      ctx,
      [
        [23, -38],
        [31, -47],
        [33, -36],
      ],
      '#a37967',
    );
    ellipse(ctx, 25, -31, 2.5, 2.5, '#35443a');
    if (species.id === 'sakura-deer') {
      crease(
        ctx,
        [
          [15, -42],
          [11, -55],
          [6, -60],
        ],
        '#9a775c',
        2.8,
      );
      crease(
        ctx,
        [
          [11, -55],
          [17, -61],
        ],
        '#9a775c',
        2.4,
      );
      crease(
        ctx,
        [
          [27, -41],
          [30, -54],
          [37, -59],
        ],
        '#9a775c',
        2.8,
      );
      crease(
        ctx,
        [
          [30, -54],
          [25, -60],
        ],
        '#9a775c',
        2.4,
      );
    }
  }
  ctx.restore();
}

// Clear strips above the canopy and below the last row of the original garden.
export function classicPose(species, time) {
  const bird = species.id === 'white-eye';
  const deer = species.id === 'sakura-deer';
  const phase = time * (deer ? 0.52 : 0.87);
  const direction = Math.sin(phase) < 0 ? -1 : 1;
  const x = (deer ? 256 : bird ? 653 : 987) - Math.cos(phase) * (deer ? 114 : 101);
  const y = deer ? 749 : 104 + Math.sin(phase * 2) * 16;
  return { x, y, direction, size: deer ? 84 : 66 };
}

export function paperVisitor(button, canvas, species) {
  return (time) => {
    const { x, y, direction, size } = classicPose(species, time);
    button.style.left = (x / WIDTH) * 100 + '%';
    button.style.top = (y / HEIGHT) * 100 + '%';
    button.style.width = (size / WIDTH) * 100 + '%';
    canvas.style.transform = 'scaleX(' + direction + ')';
    paperAnimal(canvas, species, time, (direction * x * Math.PI) / 22);
  };
}

export function animatePaper({
  stage,
  canvas,
  entries,
  visitors,
  title,
  nightPreview,
  newTreeId,
  photo,
}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const surface = document.createElement('canvas');
  surface.width = WIDTH;
  surface.height = HEIGHT;
  const background = surface.getContext('2d');
  if (!background) return;
  drawGarden(background, nightPreview);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ordered = [...entries].sort((a, b) => a.cell.y - b.cell.y);
  const start = performance.now();
  title.textContent = nightPreview ? '月夜の紙庭園' : '春の紙庭園・厚紙ジオラマ';
  stage.dataset.phase = nightPreview ? '夜' : '昼';
  function paint(now) {
    const time = reduced.matches ? 0 : (now - start) / 1000;
    ctx.drawImage(surface, 0, 0);
    const windTime = time + (photo?.active ? photo.wind : 0);
    for (const { cell, species, tree } of ordered) {
      const unfolding =
        tree.id === newTreeId && !reduced.matches ? Math.min(1, time * 1.6 + 0.12) : 1;
      ctx.save();
      ctx.translate(cell.x, cell.y);
      ctx.scale(SCALE * cell.size, SCALE * cell.size);
      // The crease moves subtly but the root stays fixed at its anchor.
      ctx.transform(1, 0, Math.sin(windTime * 1.1 + cell.x / 170) * 0.025, 1, 0, 0);
      drawPaperTree(ctx, species, 0, 0, 1, unfolding);
      ctx.restore();
    }
    const visitorTime = time + (photo?.active ? photo.pose * 2.7 : 0);
    for (const visitor of visitors) visitor(visitorTime);
    if (!reduced.matches) {
      for (let i = 0; i < 20; i++) {
        const x = (i * 131 + time * (9 + (i % 3) * 3)) % WIDTH;
        const y = 165 + ((i * 59 + time * 12) % 500);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 0.6 + i);
        polygon(
          ctx,
          [
            [0, -4],
            [4, 0],
            [0, 7],
            [-3, 1],
          ],
          '#f4cbd4bc',
        );
        ctx.restore();
      }
    }
    return true;
  }
  if (photo) photo.repaint = () => paint(photo.active ? photo.time : performance.now());
  function frame(now) {
    if (!stage.isConnected || !stage.closest('dialog[open]')) return;
    if (!document.hidden && !stage.hidden && !photo?.active) paint(now);
    if (!reduced.matches) setTimeout(() => requestAnimationFrame(frame), 60);
  }
  paint(start);
  requestAnimationFrame(frame);
}
