// Every world owns its projection and horizon. Only brushes and lighting are shared.
const { sin, cos, PI } = Math;
const floatingIslands = [
  [182, 211, 124],
  [753, 268, 227],
  [1077, 124, 74],
  [344, 518, 232],
  [976, 619, 196],
  [107, 752, 108],
];
const sea = ['ocean', 'coral'],
  deep = ['abyss', 'vent'];
const flowers = {
  meadow: true,
  cherry: true,
  autumn: true,

  wetland: true,
  fungus: true,
};
const accents = {
  cherry: '#ffcee0',
  autumn: '#ff9c39',
  volcano: '#ff7022',
  ocean: '#93fff6',
  crystal: '#92ffff',
  dream: '#f6aaff',
  candy: '#ff8ab5',
};

function gear(c, x, y, r, a, { line, oval }) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  for (let i = 0; i < 24; i++) {
    c.rotate(PI / 12);
    line(c, '#563521', r * 0.16, 0, r * 0.79, 0, r);
    line(c, '#d5984e', r * 0.11, 0, r * 0.79, 0, r * 0.98);
    if (i % 4 === 0) line(c, '#b27a3c', r * 0.12, 0, 0, 0, r * 0.84);
  }
  for (const [size, w, color] of [
    [0.81, 0.21, '#582f24'],
    [0.81, 0.16, '#c78840'],
    [0.87, 0.02, '#ffda80'],
    [0.2, 0.14, '#efb65c'],
  ]) {
    c.beginPath();
    c.arc(0, 0, size * r, 0, 2 * PI);
    c.strokeStyle = color;
    c.lineWidth = r * w;
    c.stroke();
  }
  oval(c, 0, 0, r * 0.13, r * 0.13, '#364455');
  c.restore();
}

export function paintTerrain(c, id, light, plots, brush) {
  const { oval, line, poly, gradient, noise, glow, star } = brush;
  let seed = 417;
  const rnd = () => noise(seed++);
  const wash = (colors, y = 0, h = 800) => {
    c.fillStyle = gradient(c, 0, y, y + h, colors);
    c.fillRect(0, y, 1200, h);
  };
  const dot = (x, y, r, color) => oval(c, x, y, r, r, color);
  const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i));
  const band = (profile, fill) =>
    poly(c, fill, [[0, 810], ...range(121, (i) => [i * 10, profile(i * 10)]), [1200, 810]]);
  const scatter = (x, y, w, h, n, r, colors) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * PI * 2,
        d = Math.sqrt(rnd()),
        s = r * (0.38 + rnd());
      oval(
        c,
        x + cos(a) * d * w,
        y + sin(a) * d * h,
        s,
        s * 0.7,
        colors[i % colors.length],
        rnd() - 0.5,
      );
    }
  };
  const ripples = (y, color) => {
    for (let i = 0; i < 370; i++) {
      const x = rnd() * 1200,
        v = y + rnd() * (800 - y);
      oval(c, x, v, 3 + rnd() * 54, 1 + rnd() * 2, color);
    }
  };
  const rocks = (x, y, w, h, n) => {
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n,
        r = 24 + rnd() * 35,
        u = x + w * cos(a),
        v = y + h * sin(a);
      oval(c, u, v, r, r * 0.65, '#374449');
      oval(c, u, v - 8, r * 0.96, r * 0.53, '#727e79');
      oval(c, u - 4, v - 15, r * 0.74, r * 0.3, '#a7afa0');
    }
  };
  const stars = () => {
    for (let i = 0; i < 500; i++) {
      const x = rnd() * 1200,
        y = rnd() * 800;
      if (i % 14 === 0) {
        star(c, x, y, 4 + rnd() * 4, '#fff8d6');
        glow(c, x, y, 24, '#afdcff89');
      } else dot(x, y, 0.4 + rnd() * 1.7, '#ffffffa8');
    }
  };
  const spiral = (x, y, r, n, color, width, squash = 1) => {
    c.beginPath();
    for (let j = 0; j <= 180; j++) {
      const f = j / 180,
        a = f * n * PI * 2;
      c.lineTo(x + r * f * cos(a), y + r * f * sin(a) * squash);
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const cloud = (x, y, r, color) => {
    for (let j = -4; j <= 4; j++)
      dot(x + j * r * 0.52, y + rnd() * r * 0.35, r * (1 - Math.abs(j) * 0.12), color);
  };
  const canopy = (x, y, r, tones) => {
    scatter(x, y, r, r * 0.62, 120, r * 0.21, tones);
    scatter(x - 12, y - r * 0.28, r * 0.91, r * 0.35, 130, r * 0.072, [tones[2], '#fff8cd58']);
  };
  const worlds = {
    meadow() {
      for (let j = 0; j < 4; j++)
        band(
          (x) => 140 + 36 * j + sin(x / (114 + j * 26) + j * 2) * 33 + rnd() * 5,
          ['#87b9bd', '#72a799', '#71af70', '#acd96e'][j],
        );
      wash(['#bedd74', '#81be51', '#488e48', '#255d47'], 257, 543);
      for (let i = 0; i < 2000; i++) {
        const x = rnd() * 1200,
          y = 275 + rnd() * 540,
          r = (y - 200) / 84;
        line(c, i % 2 ? '#ffe87750' : '#204f3935', r * 0.56, x, y, x + r, y - r * 2);
        if (i % 5 === 0) dot(x + r, y - 2 * r, r * 0.8, i % 3 ? '#fffbdc' : '#ffce35');
      }
    },
    desert() {
      for (let j = 0; j < 6; j++) {
        const y = 188 + j * 115;
        band(
          (x) => y + Math.sin(x / 245 + j * 2.4) * (80 + j * 11),
          gradient(c, 0, y - 130, y + 140, ['#fff2b0', '#e9a34b', '#b55733']),
        );
        band(
          (x) =>
            y +
            Math.sin(x / 245 + j * 2.4) * (80 + j * 11) +
            Math.abs(cos(x / 245 + j * 2.4)) * 112,
          '#9b412831',
        );
      }
      for (let i = 0; i < 2000; i++) dot(rnd() * 1200, 280 + rnd() * 520, rnd() * 2, '#fff5bf5f');
    },
    ocean() {
      ripples(240, '#c6fff435');
    },
    abyss() {},
    volcano() {
      wash(['#190f26', '#7b2030', '#ff4213', '#ffca35']);
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.ellipse(452, 410, 848 - 110 * j, 467 - 61 * j, -0.26, 0, 2 * PI);
        c.lineWidth = 125;
        c.strokeStyle = ['#23182b', '#4d2330', '#742833', '#b63322', '#ff6714'][j];
        c.stroke();
      }
      oval(c, 452, 410, 375, 157, '#ffb21e', -0.26);
      for (let i = 0; i < 330; i++) {
        const x = rnd() * 1200,
          y = rnd() * 800,
          r = 15 + rnd() * 88;
        if (Math.hypot((x - 452) / 2, y - 410 + (x - 452) * 0.2) < 127) continue;
        poly(
          c,
          i % 2 ? '#371d2d' : '#57202c',
          range(7, (k) => [x + cos(k * 0.898) * r, y + sin(k * 0.898) * r * 0.6]),
        );
        line(c, '#ff612c77', 3, x - r, y, x - r * 0.4, y - r * 0.53, x + r * 0.5, y - r * 0.47);
      }
      glow(c, 440, 403, 370, '#ffed5cd9');
    },
    cherry() {
      wash(['#ffced8', '#fff4db', '#ef9faa']);
      for (let i = 0; i < 11; i++) {
        const x = i % 2 ? 1200 - i * 41 : i * 42,
          y = 790 - i * 49,
          r = 170 - i * 9;
        line(c, '#70404e', r * 0.32, x, y, x + (i % 2 ? -54 : 54), y - r * 2, x, y - r * 3);
        oval(c, x, y, r * 0.91, 18, '#aa516833');
        canopy(x, y - r * 3, r * 1.65, ['#c5688e', '#ff9fbc', '#ffdaea']);
      }
      scatter(595, 55, 705, 90, 560, 28, ['#e987a9', '#ffb6c2', '#fff0ed']);
      for (let i = 0; i < 900; i++)
        oval(
          c,
          rnd() * 1200,
          360 + rnd() * 440,
          5,
          2.6,
          i % 2 ? '#fff3ec' : '#d5669355',
          rnd() * PI,
        );
    },
    bamboo() {
      wash(['#114e45', '#9ccf6c', '#e1ed97', '#336944']);
      glow(c, 755, 314, 495, '#fffed5');
      for (let i = 0; i < 156; i++) {
        const x = rnd() * 1200,
          y = 254 + rnd() * 550;
        if (Math.abs(x - 725) < (y - 100) * 0.5) continue;
        const w = y / 25,
          dx = (600 - x) * 0.18;
        line(c, y < 457 ? '#538656' : '#194e3e', w, x, y, x + dx, -16);
        line(c, '#bbdd717a', w * 0.21, x + 5, y, x + dx + 5, -16);
        for (let v = 0; v < y; v += w * 4) {
          const u = x + dx * (1 - v / y);
          line(c, '#abcd75', 3, u - w * 0.5, v, u + w * 0.5, v);
          if (i % 4 === 0) oval(c, u + 18, v - 11, 6, 29, '#598d43', 1);
        }
      }
    },
    autumn() {
      wash(['#e58c47', '#ffd979', '#b64123']);
      for (let i = 0; i < 62; i++) {
        const x = rnd() * 1200,
          y = rnd() * 330;
        canopy(x, y, 40 + y * 0.25, ['#982427', '#de4620', '#ffa423']);
      }
      wash(['#feaa4a', '#a33827', '#59253a'], 401, 399);
      ripples(405, '#ffcc6d44');
      for (const dy of [0, 82, 96]) {
        c.beginPath();
        c.moveTo(-20, 471 + dy);
        c.quadraticCurveTo(550, -65 + dy, 1220, 402 + dy);
        c.lineWidth = dy === 82 ? 49 : 14;
        c.strokeStyle = dy === 96 ? '#68202b' : '#b92018';
        c.stroke();
      }
      for (let i = 0; i <= 22; i++) {
        const f = i / 22,
          y = 471 * (1 - f) ** 2 - 130 * f * (1 - f) + 402 * f * f,
          x = -20 + 1140 * f + 100 * f * f;
        line(c, '#912424', 11, x, y - 15, x, y + 75);
        dot(x, y - 19, 8, '#ffc25d');
      }
    },
    rainforest() {
      wash(['#072f38', '#4c9c88', '#0e534d']);
      for (let i = 0; i < 85; i++) {
        const x = rnd() * 1200,
          h = 84 + rnd() * 362;
        c.fillStyle = i % 2 ? '#125548' : '#154840';
        c.fillRect(x, 0, 65, h);
        scatter(x, h, 58, 43, 40, 19, ['#367c48', '#528f43', '#1e603f']);
      }
      wash(['#a8f4d5', '#1d9490', '#093c46'], 488, 312);
      for (const [x, w] of [
        [378, 186],
        [589, 67],
        [711, 45],
      ]) {
        poly(c, gradient(c, 0, 0, 540, ['#569a99', '#bcffef', '#e0ffff']), [
          [x, 0],
          [x + w, 0],
          [x + w + 34, 526],
          [x - 24, 526],
        ]);
        scatter(x + w / 2, 519, w * 0.78, 36, 100, 18, ['#dcfffba1', '#ffffff8a']);
      }
      ripples(540, '#bafff83c');
      for (let i = 0; i < 105; i++) {
        const x = i % 2 ? rnd() * 224 : 1200 - rnd() * 275,
          y = rnd() * 800;
        oval(c, x, y, 29, 120, i % 3 ? '#0c493a' : '#387a43', sin(i) * 1.2);
      }
    },
    oasis() {
      wash(['#d28846', '#ffe491', '#f4b45d']);
      for (let i = 0; i < 5; i++)
        oval(
          c,
          649,
          428,
          541 - i * 26,
          300 - i * 27,
          ['#b77733', '#ffea9a', '#9eba59', '#5ae0c2', '#1ca6af'][i],
          -0.39,
        );
      glow(c, 811, 343, 237, '#b2fff885');
      scatter(305, 672, 245, 70, 280, 15, ['#669436', '#86ad3a', '#446828']);
    },
    coral() {
      wash(['#92fff0', '#0baaba', '#0f467c', '#30275e']);
      for (let i = 0; i < 12; i++)
        poly(c, '#e4ffff15', [
          [i * 100, 0],
          [i * 100 + 55, 0],
          [i * 100 - 250, 710],
        ]);
      function fan(x, y, a, r, col) {
        const u = x + sin(a) * r,
          v = y - cos(a) * r;
        line(c, col, r * 0.22, x, y, u, v);
        if (r > 12) for (const d of [-0.48, 0.46]) fan(u, v, a + d + rnd() * 0.23, r * 0.69, col);
        else dot(u, v, 4, '#ffebac');
      }
      for (let j = 0; j < 14; j++)
        fan(
          j * 96,
          830,
          sin(j) * 0.38,
          40 + rnd() * 172,
          ['#ff8278', '#f0548a', '#ffb55c', '#a36bee'][j % 4],
        );
    },
    vent() {
      wash(['#051024', '#0e3546', '#0d1b29']);
      for (let j = 0; j < 24; j++) {
        const x = rnd() * 1200,
          y = 250 + rnd() * 493,
          r = 32 + rnd() * 66;
        poly(c, gradient(c, 0, y, 810, ['#6a4141', '#19303a', '#081724']), [
          [x - r, y],
          [x + r, y],
          [x + r * 2, 810],
          [x - r * 2, 810],
        ]);
        oval(c, x, y, r, r * 0.33, '#0e1624');
        oval(c, x, y, r * 0.75, r * 0.14, '#ff782a');
        glow(c, x, y, r * 1.6, '#fb4e2691');
      }
    },
    glacier() {
      wash(['#6daacb', '#edffff', '#4eaccb', '#204779']);
      for (const sign of [-1, 1])
        for (let i = 0; i < 24; i++) {
          const y = 145 + i * 33,
            x = 600 + sign * (56 + y * 0.52 + sin(i * 0.5) * 65);
          const h = 125 + rnd() * 348;
          poly(c, i % 2 ? '#5296bd' : '#93dae7', [
            [x, y],
            [x + sign * 630, y - 60],
            [x + sign * 636, y - h],
            [x + sign * 47, y - h * 0.8],
          ]);
          poly(c, '#e1ffff', [
            [x, y],
            [x + sign * 47, y - h * 0.8],
            [x + sign * 85, y - h * 0.92],
            [x + sign * 29, y + 26],
          ]);
        }
      for (let i = 0; i < 95; i++) oval(c, rnd() * 1200, 380 + rnd() * 420, 38, 5, '#ffffff7a');
    },
    spring() {
      wash(['#48615c', '#a0bb90', '#494a3e']);
      for (const [x, y, w, h] of [
        [76, 175, 355, 140],
        [801, 220, 458, 162],
        [349, 515, 455, 194],
        [1030, 774, 466, 239],
      ]) {
        oval(c, x, y, w, h, '#7fd7cd');
        oval(c, x, y, w * 0.88, h * 0.83, '#a6e7d6');
        rocks(x, y, w, h, 44);
        glow(c, x, y, w, '#ffffd785');
      }
    },
    cloud() {
      wash(['#417add', '#dda6ec', '#ffeabc']);
      for (let i = 0; i < 56; i++) {
        const x = rnd() * 1200,
          y = rnd() * 820;
        if (Math.hypot(x - 652, y - 288) < 222) continue;
        cloud(x, y, 50 + y * 0.096, '#e4c6ef');
        cloud(x, y - 36, 46 + y * 0.095, '#fff7ed');
      }
      glow(c, 624, 254, 313, '#fff6cd');
    },
    sky() {
      wash(['#2270ac', '#72cdec', '#ffe9a9']);
      for (let i = 0; i < 21; i++) cloud(rnd() * 1200, rnd() * 800, 25 + rnd() * 68, '#ffffff42');
      const platforms = plots.map(({ x, y, size }) => [x, y, size * 61]);
      for (const [x, y, w] of [...floatingIslands, ...platforms].sort((a, b) => a[1] - b[1])) {
        poly(c, '#485158', [
          [x - w, y],
          [x + w, y],
          [x + 28, y + w],
          [x - 14, y + w * 1.56],
        ]);
        poly(c, '#917e62', [
          [x - w, y],
          [x + 12, y],
          [x - 14, y + w * 1.56],
        ]);
        for (let j = 0; j < 22; j++) {
          const u = (rnd() - 0.5) * w * 1.6;
          line(
            c,
            j % 2 ? '#596459' : '#776656',
            w * 0.07,
            x + u,
            y,
            x + u * 0.73,
            y + rnd() * (w - Math.abs(u)),
          );
        }
        oval(c, x, y, w, w * 0.31, '#438456');
        oval(c, x, y - 8, w, w * 0.28, '#b8df69');
        scatter(x, y - w * 0.22, w * 0.84, w * 0.14, 90, w * 0.064, [
          '#65a955',
          '#2d7758',
          '#a7ce51',
        ]);
      }
    },
    thunder() {
      wash(['#161630', '#453967', '#7673a3']);
      for (let i = 0; i < 460; i++) {
        const r = 825 - i * 1.68,
          a = r * 0.023,
          x = 741 + cos(a) * r,
          y = 254 + sin(a) * r * 0.58;
        dot(
          x,
          y,
          r * 0.18 + 20,
          ['#2a2547', '#484472', '#59517d', '#28284d'][Math.floor(i / 32) % 4],
        );
      }
      glow(c, 741, 254, 220, '#ccc6ff');
    },
    star() {
      wash(['#070e30', '#362062', '#0d1a45']);
      for (let i = 0; i < 5600; i++) {
        const r = rnd() * 690,
          a = r * 0.007 + PI * (i % 2) + rnd() * 0.54;
        const x = r * cos(a),
          y = r * sin(a) * 0.49;
        dot(580 + x, 380 + y - x * 0.3, 1 + rnd() * 6, i % 3 ? '#82bfff39' : '#f6a8ff60');
      }
      glow(c, 580, 380, 260, '#fbcbff');
      glow(c, 580, 380, 110, '#fff7dd');
      stars();
    },
    moon() {
      wash(['#030923', '#2e245a', '#564979']);
      stars();
      glow(c, 834, 168, 257, '#74ddff97');
      dot(834, 168, 142, '#4288bd');
      scatter(813, 146, 93, 112, 130, 22, ['#81b399', '#72bab8', '#f8ffff70']);
      dot(884, 144, 111, '#1825599d');
      band(
        (x) => 305 - x * 0.115 + sin(x / 78) * 22,
        gradient(c, 0, 190, 800, ['#ddd7eb', '#776d91']),
      );
      for (let i = 0; i < 65; i++) {
        const x = rnd() * 1200,
          y = 325 + rnd() * 476,
          r = 10 + rnd() ** 3 * 161;
        oval(c, x, y, r, r * 0.35, '#efe3ff');
        oval(c, x, y - 6, r * 0.98, r * 0.33, '#514964');
        oval(c, x - 8, y + 1, r * 0.83, r * 0.24, '#a39ab9');
      }
    },
    sun() {
      wash(['#310e28', '#b73218', '#ffb01c']);
      for (let i = 0; i < 61; i++) {
        const x = rnd() * 1200;
        c.beginPath();
        c.ellipse(x, 567, 50 + rnd() * 125, 180 + rnd() * 305, sin(i) * 0.36, 0, PI * 2);
        c.strokeStyle = '#ff9f334a';
        c.lineWidth = 8;
        c.stroke();
      }
      dot(600, 1236, 1000, gradient(c, 0, 236, 800, ['#fffca5', '#ffb118', '#ce3612']));
      for (let i = 0; i < 4600; i++) {
        const x = rnd() * 1200,
          y = rnd() * 800;
        if (Math.hypot(x - 600, y - 1236) < 990)
          oval(c, x, y, 3 + rnd() * 18, 7, '#ffec653b', sin(x / 130));
      }
    },
    rainbow() {
      for (let j = 0; j < 7; j++) {
        c.beginPath();
        c.arc(152, 850, 1120 - j * 88, PI, 2 * PI);
        c.strokeStyle = [
          '#ff6986',
          '#ffae62',
          '#ffe979',
          '#80db8e',
          '#69d0f5',
          '#8886ed',
          '#d38ff7',
        ][j];
        c.lineWidth = 90;
        c.stroke();
      }
      for (let j = 0; j < 14; j++) cloud(j * 106, 657 + sin(j * 0.66) * 125, 105, '#fff8ef');
    },
    crystal() {
      wash(['#160e39', '#6440ab', '#0e1440']);
      for (let j = 0; j < 110; j++) {
        const x = rnd() * 1200,
          y = j % 2 ? 840 : -40,
          r = 20 + rnd() * 78,
          h = (80 + rnd() * 425) * (j % 2 ? 1 : -1);
        const tip = [x + sin(j) * 95, y - h],
          a = [x - r, y - h * 0.68],
          b = [x + r, y - h * 0.69];
        poly(c, ['#44bcd9', '#8e6ede', '#424eae'][j % 3], [[x - r, y], a, tip, b, [x + r, y]]);
        poly(c, '#c4ffff8a', [a, tip, [x, y]]);
        poly(c, '#27145a66', [tip, b, [x + r, y], [x, y]]);
        if (j % 4 === 0) glow(c, ...tip, 74, '#97ffff94');
      }
    },
    fungus() {
      wash(['#172343', '#235354', '#13353c']);
      glow(c, 554, 356, 414, '#9affbc91');
      for (let i = 0; i < 39; i++) {
        const x = rnd() * 1200,
          y = 156 + i * 18,
          r = (0.24 + rnd()) * y * 0.26;
        line(c, '#cfaa92', r * 0.31, x, y, x + 18, y - r * 1.55);
        oval(c, x + 18, y - r * 1.6, r, r * 0.57, ['#bd4273', '#fe6746', '#6954b6'][i % 3]);
        oval(c, x + 18, y - r * 1.42, r, r * 0.24, '#ffea99');
        for (let j = 0; j < 9; j++)
          dot(x + 18 + (rnd() - 0.5) * r * 1.4, y - (1.7 + rnd() * 0.24) * r, r * 0.06, '#ffdcb2');
        glow(c, x + 18, y - r * 1.31, r, '#ffbf51ad');
      }
    },
    salt() {
      wash(['#6556a2', '#ffc4a1', '#f9add2', '#8763b2']);
      dot(433, 360, 95, '#fff6cf');
      glow(c, 433, 360, 280, '#fff6c9');
      for (let i = 0; i < 120; i++) {
        const x = i * 10,
          y = 398 - rnd() * 17 - 54 * Math.abs(sin(x / 117));
        c.fillStyle = '#643c73';
        c.fillRect(x, y, 11, 400 - y);
        c.fillStyle = '#703c7c66';
        c.fillRect(x, 400, 11, 400 - y);
      }
      ripples(401, '#ffedd849');
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 12; i++) {
          const r = 63 + j * 6,
            x = i * r * 1.74 + (j % 2) * r * 0.87,
            y = 486 + j * j * 14;
          poly(
            c,
            '#fff7f509',
            range(6, (k) => [
              x + r * cos((k * PI) / 3 + PI / 6),
              y + r * 0.5 * sin((k * PI) / 3 + PI / 6),
            ]),
            '#fff5ec98',
          );
        }
    },
    candy() {
      wash(['#f68ab2', '#ffeecd', '#e580ad']);
      for (let j = 0; j < 5; j++) {
        const y = 215 + j * 166;
        band(
          (x) => y + 21 * sin(x / 138 + j),
          gradient(c, 0, y, y + 145, ['#904632', '#d68a51', '#ffcc72']),
        );
        for (let k = 0; k < 24; k++)
          dot(k * 53, y + 21 * sin((k * 53) / 138 + j), 41, j % 2 ? '#ffb5cc' : '#fff4dd');
        for (let k = 0; k < 105; k++) {
          const x = rnd() * 1200;
          oval(
            c,
            x,
            y + 21 * sin(x / 138 + j) + rnd() * 39 - 27,
            9,
            3,
            ['#56cccc', '#d44374', '#ffac38'][k % 3],
            rnd() * PI,
          );
        }
      }
      for (const [x, y, r] of [
        [159, 164, 105],
        [934, 175, 131],
        [671, 415, 70],
      ]) {
        line(c, '#fff9ed', 20, x, y, x, y + 193);
        dot(x, y, r, '#fffce4');
        spiral(x, y, r, 3, '#ef5374', r * 0.16);
      }
    },
    machine() {
      wash(['#132535', '#455351', '#182532']);
      for (let i = 0; i < 18; i++) {
        const x = i * 78;
        line(c, '#111d27', 38, x, 0, x, 800);
        line(c, '#704432', 28, x, 0, x, 800);
        line(c, '#dfa258', 5, x - 8, 0, x - 8, 800);
      }
      for (let i = 0; i < 6; i++) {
        const y = i * 150;
        line(c, '#22343d', 48, 0, y, 1200, y);
        line(c, '#556972', 6, 0, y - 21, 1200, y - 21);
        for (let j = 0; j < 13; j++) dot(j * 98, y, 9, '#8d9190');
      }
    },
    fossil() {
      wash(['#6b423a', '#e4ad64', '#7f4032']);
      for (let i = 0; i < 22; i++)
        band(
          (x) => i * 45 + sin(x / 185 + i * 0.26) * 65,
          ['#e19f56', '#bc7046', '#f5c580', '#a06145'][i % 4],
        );
      for (let i = 0; i < 28; i++) {
        const x = rnd() * 1200,
          y = rnd() * 800,
          r = 18 + rnd() * 68;
        dot(x, y, r, '#673c2d6e');
        spiral(x, y, r, 2.7, '#ffda90aa', 6);
      }
      c.save();
      c.translate(95, 593);
      c.rotate(-0.39);
      for (let i = 0; i < 31; i++) {
        const x = i * 33,
          y = sin(i * 0.28) * 40;
        if (i > 4 && i < 23)
          for (const d of [-1, 1]) {
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x - 80, y + d * 144, x - 11, y + d * 196 * sin((i - 4) * 0.161));
            c.strokeStyle = '#ffe3ac';
            c.lineWidth = 15;
            c.stroke();
          }
        oval(c, x, y, 23, 28, '#744531');
        oval(c, x, y - 5, 20, 24, '#ffedbf');
      }
      oval(c, 12, 0, 104, 74, '#ffe3ac');
      dot(44, -18, 29, '#7c4630');
      dot(-55, 18, 15, '#7c4630');
      c.restore();
    },
    wetland() {
      wash(['#0d4747', '#749941', '#1e6560']);
      ripples(0, '#afffaf2c');
      for (let i = 0; i < 130; i++) {
        const x = rnd() * 1200,
          y = rnd() * 800,
          r = 12 + rnd() ** 2 * 73;
        oval(c, x, y + 7, r, r * 0.74, '#0b3b39');
        c.beginPath();
        c.ellipse(x, y, r, r * 0.74, 0, 0.25, PI * 2);
        c.lineTo(x, y);
        c.fillStyle = i % 3 ? '#76ab50' : '#9cca53';
        c.fill();
        if (i % 8 === 0) {
          for (let j = 0; j < 8; j++)
            oval(c, x + cos(j * 0.785) * 16, y + sin(j * 0.785) * 13, 21, 8, '#ffc6df', j * 0.785);
          dot(x, y, 9, '#ffe161');
        }
      }
    },
    aurora() {
      wash(['#042440', '#1b797d', '#192659']);
      stars();
      band((x) => 423 - 115 * Math.abs(sin(x / 146)) + rnd() * 8, '#b4e6ef');
      band((x) => 443 - 92 * Math.abs(sin(x / 146)) + rnd() * 8, '#244568');
      wash(['#639eb7', '#174066', '#112449'], 442, 358);
      ripples(442, '#cce7ff34');
      for (let i = 0; i < 126; i++) {
        const x = rnd() * 1200,
          h = 15 + Math.abs(x - 600) * rnd() * 0.42;
        for (let j = 0; j < 3; j++)
          poly(c, '#112e44', [
            [x, 463 - h + j * h * 0.25],
            [x - h * 0.19, 463 - h * 0.5 + j * h * 0.25],
            [x + h * 0.19, 463 - h * 0.5 + j * h * 0.25],
          ]);
      }
    },
    dream() {
      wash(['#412974', '#f7a6cf', '#8c64c4']);
      stars();
      glow(c, 644, 184, 218, '#fff0cf');
      dot(644, 184, 88, '#fff8dc');
      for (let i = 0; i < 17; i++) cloud(rnd() * 1200, 524 + rnd() * 345, 93, '#eed6fb66');
      for (let i = 0; i < 50; i++) {
        const f = i / 49,
          x = 644 + sin(f * 9) * 410 * f,
          y = 214 + f * f * 601,
          w = 16 + f * 138;
        c.fillStyle = '#8357ac';
        c.fillRect(x - w, y, 2 * w, 7 + f * 26);
        poly(c, '#ffefd9', [
          [x - w, y],
          [x - w + 18, y - 12],
          [x + w - 18, y - 12],
          [x + w, y],
        ]);
      }
    },
  };
  worlds[id]();
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = light.night
    ? deep.includes(id) || ['aurora', 'star', 'dream', 'volcano'].includes(id)
      ? 0.16
      : 0.48
    : Math.max(light.dusk * 0.47, light.twilight * 0.25);
  c.fillStyle = light.twilight > 0.4 && !light.night ? '#bd5558' : '#091443';
  c.fillRect(0, 0, 1200, 800);
  c.restore();
}
// Draw from elapsed time so the atlas needs no timers or persistent particles.
export function animateLandscape(c, id, light, t, tap, { oval, line, poly, noise, glow, star }) {
  const water = sea.includes(id) || deep.includes(id);
  const night = light.night;
  const accent = accents[id] || '#fff7c5';
  c.save();
  c.lineCap = 'round';
  if (id === 'bamboo' || id === 'oasis') {
    for (let i = 0; i < 22; i++) {
      const x = i % 2 ? 1200 - noise(i) * 167 : noise(i) * 167;
      const bamboo = id === 'bamboo',
        palm = id === 'oasis';
      const h = (bamboo ? 630 : palm ? 340 : 130) * (0.65 + noise(i + 32) * 0.67);
      const y = bamboo ? 474 + sin(i) * 95 : palm ? 406 + sin(i) * 60 : 756;
      oval(c, x, y, 30, 5, '#19394640');
      c.save();
      c.translate(x, y);
      c.rotate(0.22 * sin(i) + 0.045 * sin(t * 1.6 + i * 0.3));
      const w = bamboo ? 16 : palm ? 14 : 4;
      line(c, night ? '#173549' : palm ? '#885640' : '#285f43', w, 0, 0, 0, -h);
      for (let j = 0; j < 10; j++) {
        const v = palm ? -h : -h + (j * h) / 11;
        const a = (j % 2 ? 1 : -1) * (1 + j * 0.12) + 0.17 * sin(t * 2 + j);
        if (bamboo) line(c, '#a2bf75', 4, -9, v, 9, v);
        if (!palm && j > 5) continue;
        const r = palm ? 67 : bamboo ? 38 : 23;
        oval(
          c,
          sin(a) * r,
          v - cos(a) * r,
          r * 0.22,
          r * 1.13,
          night ? '#204058' : j % 3 ? '#357852' : '#75a740',
          a,
        );
      }
      c.restore();
    }
  }
  if (id === 'machine') {
    for (const [x, y, r, d] of [
      [309, 321, 317, 1],
      [805, 321, 176, -1],
      [939, 645, 170, 1],
      [338, 784, 145, -1],
      [1158, 60, 250, 1],
    ])
      gear(c, x, y, r, t * d * 0.23, { line, oval });
  }
  if (id === 'rainforest') {
    for (let i = 0; i < 92; i++) {
      const x = [378, 589, 711][i % 3] + noise(i) * [186, 67, 45][i % 3],
        y = (noise(i + 93) * 560 + t * 395) % 560;
      line(c, '#ffffff99', 1 + (i % 5), x, y - 61, x, y);
    }
  }
  if (id === 'aurora') {
    for (let i = 0; i < 240; i++) {
      const y = 166 + 68 * sin(i / 35 + t * 0.54) + 32 * sin(i / 15 + t),
        h = 145 + 74 * sin(i / 21 + t);
      const g = c.createLinearGradient(0, y - h, 0, y + 38);
      g.addColorStop(0, '#9249ff00');
      g.addColorStop(0.72, '#71f7da6e');
      g.addColorStop(0.89, '#4affbfc7');
      g.addColorStop(1, '#36fec400');
      c.fillStyle = g;
      c.fillRect(i * 5, y - h, 5, h + 38);
      line(c, '#7affdf29', 2, i * 5, 700 - y * 0.6, i * 5 + 17, 700 - y * 0.6);
    }
  }
  if (id === 'star' || id === 'thunder' || id === 'dream') {
    for (let i = 0; i < 110; i++) {
      const r = 40 + noise(i) * 568,
        a = i + t * (0.2 + 84 / r),
        x = (id === 'thunder' ? 741 : 580) + cos(a) * r,
        y = (id === 'thunder' ? 254 : 380) + sin(a) * r * 0.49 - cos(a) * r * 0.3;
      if (id === 'thunder')
        line(c, '#eadfff5b', 3, x, y, x - sin(a) * 31, y + cos(a) * 15 + sin(a) * 9);
      else star(c, x, y, 3 + 2 * sin(t * 3 + i), '#fff6dd');
    }
  }
  if (id === 'spring' || id === 'vent' || id === 'volcano' || id === 'sun') {
    for (let i = 0; i < 58; i++) {
      const f = (noise(i) + t * (id === 'spring' ? 0.21 : 0.43)) % 1;
      const fire = id === 'volcano' || id === 'sun';
      const x = id === 'volcano' ? 450 + sin(i * 37) * 246 : noise(i + 73) * 1200;
      const y =
        id === 'volcano'
          ? 409 - (x - 450) * 0.23
          : id === 'sun'
            ? 356
            : id === 'vent'
              ? 644
              : 283 + noise(i + 32) * 495;
      c.globalAlpha = sin(f * PI);
      if (fire) {
        const v = y - 4 * f * (1 - f) * (71 + noise(i) * 270);
        glow(c, x + f * 93, v, 24, '#ff5424');
        oval(c, x + f * 93, v, 5, 8, '#fff494');
      } else
        glow(
          c,
          x + sin(t + i) * 34,
          y - f * 242,
          65 + f * 71,
          id === 'vent' ? '#ff733558' : '#ffffff9a',
        );
    }
    c.globalAlpha = 1;
  }
  if (id === 'sky') {
    for (const [x, y, w] of floatingIslands) {
      const u = x + w * 0.43;
      for (let i = 0; i < 13; i++) {
        const f = (noise(i) + t * 0.65) % 1;
        c.globalAlpha = 1 - f;
        line(c, '#cffeff', 4, u + i * 2, y + w * (0.2 + f), u + i * 2, y + w * (0.5 + f));
      }
      c.globalAlpha = 1;
    }
  }
  if (id === 'wetland' || id === 'oasis' || id === 'spring' || id === 'salt') {
    for (let i = 0; i < 9; i++) {
      const f = (t * 0.46 + noise(i)) % 1;
      const x = id === 'oasis' ? 600 + sin(i) * 232 : noise(41 + i) * 1200;
      const y =
        id === 'oasis' ? 420 + cos(i) * 88 : id === 'salt' ? 475 + noise(i) * 298 : noise(i) * 800;
      c.beginPath();
      c.ellipse(x, y, f * 88, f * 28, 0, 0, 2 * PI);
      c.strokeStyle = '#eaffff';
      c.globalAlpha = sin(PI * f) * 0.7;
      c.lineWidth = 3;
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (id === 'ocean') {
    const x = ((t * 69 + 510) % 1980) - 390,
      y = 387 + sin(t) * 24;
    c.save();
    c.translate(x, y);
    c.rotate(0.055 * sin(t * 2));
    oval(c, 0, 0, 174, 46, '#104a64b0');
    for (const d of [-1, 1]) {
      oval(c, -174, 19 * d, 55, 16, '#104a64b0', -d * (0.44 + sin(t * 2) * 0.21));
      oval(c, 38, 37 * d, 57, 12, '#104a64b0', -d * 0.57);
    }
    oval(c, 66, -15, 91, 9, '#b3ffff44');
    for (let i = 0; i < 31; i++) {
      const f = (noise(i) + t * 0.55) % 1;
      line(
        c,
        '#eaffff85',
        2,
        98 + f * sin(i) * 58,
        -33 - f * (1 - f) * 435,
        98 + f * sin(i) * 58 + 3,
        -37 - f * (1 - f) * 435,
      );
    }
    c.restore();
  }
  if (id === 'sky' || id === 'cloud') {
    for (let j = 0; j < 12; j++) {
      const x = ((noise(j) * 1640 + t * (13 + j * 2)) % 1640) - 220;
      for (let k = 0; k < 7; k++)
        oval(c, x + k * 23, noise(j + 43) * 800 - sin(k * 0.53) * 23, 51, 31, '#ffffff22');
    }
  }
  if (id === 'candy' || id === 'rainbow') {
    for (let i = 0; i < 55; i++) {
      const x = noise(i) * 1200 + sin(i + t) * 27,
        y = ((noise(i + 52) * 900 + t * 96) % 900) - 50;
      if (id === 'candy') oval(c, x, y, 12, 5, ['#fff3be', '#e74483', '#44eee2'][i % 3], i + t * 2);
      else star(c, x, y, 9 + sin(t + i) * 5, '#fffde2');
    }
  }
  if (id === 'thunder') {
    const f = (t + 0.25) % 6;
    if (f < 1) {
      c.globalAlpha = sin(PI * f);
      for (let i = 0; i < 11; i++) {
        const x = 708 + noise(i) * 67,
          y = 254 + i * 37;
        line(c, '#fffaff', 4, x, y, 708 + noise(i + 1) * 67, y + 37);
        glow(c, x, y, 52, '#ae9cff65');
      }
      c.globalAlpha = 1;
    }
  }
  if (['moon', 'crystal'].includes(id)) {
    for (let i = 0; i < 5; i++) {
      const f = (noise(i) + t * 0.26) % 1;
      const x = 1120 - 660 * f - 103 * i,
        y = -30 + 208 * f + sin(i) * 40;
      c.globalAlpha = sin(f * PI);
      line(c, '#fffcdc99', 2, x, y, x + 124, y - 39);
      glow(c, x, y, 32, '#fffac1bd');
      star(c, x, y, 7, '#fffad8');
    }
    c.globalAlpha = 1;
  }
  if (['desert', 'fossil'].includes(id) || id === 'salt') {
    for (let i = 0; i < 16; i++) {
      const x = ((noise(i) * 1690 + t * (68 + i * 5)) % 1690) - 335,
        y = 275 + noise(i + 23) * 510;
      for (let j = 0; j < 25; j++)
        oval(c, x + j * 12, y + sin(j * 0.25 + t + i) * 9, 22, 5 * sin((j / 25) * PI), '#fff4cc23');
    }
  }
  if (deep.includes(id)) {
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 191 + sin(t * 0.65 + i) * 46,
        y = 294 + sin(i * 5 + t * 0.8) * 102;
      const r = 23 + sin(i + t * 3) * 5;
      glow(c, x, y, 83, id === 'vent' ? '#ff906280' : '#48eefc75');
      for (let j = -2; j <= 2; j++) {
        c.beginPath();
        c.moveTo(x + j * 7, y);
        c.bezierCurveTo(
          x + j * 8 + sin(t * 3) * 23,
          y + 25,
          x + j * 11 - 14,
          y + 45,
          x + j * 8 + sin(t * 3 + j) * 12,
          y + 72,
        );
        c.strokeStyle = '#afffff99';
        c.lineWidth = 2;
        c.stroke();
      }
      oval(c, x, y, r, r * 0.74, id === 'vent' ? '#ffaa82ba' : '#82fefaba');
      oval(c, x, y + 9, r * 0.91, 6, '#e5ffffb0');
    }
  } else if (sea.includes(id)) {
    for (let i = 0; i < 23; i++) {
      const x = ((t * 81 + noise(i) * 320 + sin(i) * 70 + 720) % 1700) - 230;
      const y = 512 + sin(t * 0.9 + i * 0.62) * 57 + noise(i) * 104;
      const tail = 6 + sin(i + t * 12) * 5;
      poly(c, '#06446393', [
        [x - 8, y],
        [x - 24, y - tail],
        [x - 24, y + tail],
      ]);
      oval(c, x, y, 17, 7, '#064463a1');
      oval(c, x + 8, y - 2, 1.6, 1.6, '#bcffff');
    }
  } else if (flowers[id]) {
    for (let i = 0; i < 11; i++) {
      const x = 600 + sin(i * 63 + t * 0.38) * 518 + cos(i + t * 2) * 21,
        y = 422 + cos(i * 34 + t * 0.61) * 157 + sin(i + t * 3) * 15;
      if (night || id === 'fungus' || id === 'wetland') {
        const pulse = 1 + sin(i + t * 2) * 0.44;
        glow(c, x, y, 32 * pulse, '#b8ff7faa');
        oval(c, x, y, 3 * pulse, 3 * pulse, '#ffffb3');
        continue;
      }
      const wing = 3 + Math.abs(sin(t * 9 + i)) * 10;
      glow(c, x, y, 26, accent + '68');
      for (const d of [-1, 1]) {
        oval(c, x + d * wing * 0.77, y - 4, wing * 0.83, 10, i % 2 ? accent : '#ffdc72', d * 0.52);
        oval(c, x + d * wing * 0.48, y + 5, wing * 0.48, 6, accent, -d * 0.41);
      }
      oval(c, x, y, 1.7, 6, '#573e51');
    }
  } else if (['desert', 'glacier', 'oasis', 'salt', 'cloud', 'fossil'].includes(id)) {
    for (let i = 0; i < 9; i++) {
      const x = ((t * 67 + 400 + i * 38) % 1640) - 176,
        y = 64 + Math.abs(i - 4) * 12 + sin(i + t * 2) * 8;
      const wing = sin(t * 5 + i * 0.8) * 11;
      line(
        c,
        night ? '#c9e3ef' : '#3e5166',
        3,
        x - 13,
        y - wing,
        x - 6,
        y - wing * 0.7 - 2,
        x,
        y,
        x + 6,
        y - wing * 0.7 - 2,
        x + 13,
        y - wing,
      );
    }
  }
  const age = t - tap?.time;
  if (age >= 0 && age < 1.65) {
    const f = age / 1.65;
    c.globalAlpha = 1 - f;
    if (water)
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.ellipse(tap.x, tap.y, 18 * j + f * 127, 8 * j + f * 53, 0, 0, PI * 2);
        c.strokeStyle = '#b8ffff';
        c.lineWidth = 3;
        c.stroke();
      }
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        r = (1 - (1 - f) ** 3) * (58 + noise(i) * 128);
      const x = tap.x + cos(a) * r,
        y = tap.y + sin(a) * r * 0.65 - 110 * f + (water ? 0 : 167 * f * f);
      glow(c, x, y, 19, accent + '88');
      if (flowers[id] || water) oval(c, x, y, 8, 4, water ? '#ccffff' : accent, a + t * 4);
      else star(c, x, y, 7, accent);
    }
  }
  c.restore();
}
