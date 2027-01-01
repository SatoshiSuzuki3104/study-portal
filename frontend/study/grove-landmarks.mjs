const { sin, cos, PI } = Math;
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
  ocean: '#93fff6',
  crystal: '#92ffff',
  dream: '#f6aaff',
  candy: '#ff8ab5',
};

// The lava lip, splash basin and mineral lights use the original 1536 × 1024 plate coordinates.
function lavaFall(c, t, tap) {
  const n = (i) => 0.5 + 0.5 * sin(i * 937.37 + 1.228);
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, '#ff651100');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function stroke(x, y, u, v, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function sparks(x, y, time, i, s) {
    const u = (n(i) - 0.5) * 295 * s,
      v = (52 + n(i + 12) * 240) * s,
      px = x + u * time,
      py = y - v * time + 314 * time * time;
    if (py > y + 5) return;
    glow(px, py, 13 * s, '#ff5a00cd');
    stroke(px, py, px - u * 0.015, py + (v - 628 * time) * 0.015, 2 * s, '#fff4a5');
  }

  c.scale(1200 / 1536, 800 / 1024);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  glow(451, 345, 213 + sin(t * 3) * 26, '#ff530735');
  for (let i = 0; i < 106; i++) {
    const f = (t * (0.56 + n(i) * 0.24) + n(i + 44)) % 1;
    const pos = (q) => [
      443 -
        64 * Math.exp(-q * 7) +
        12 * q +
        (n(i + 17) - 0.5) * (38 + 22 * q) +
        sin(q * 10 + i) * 3,
      85 + 46 * q + 225 * q * q,
    ];
    c.globalAlpha = sin(Math.PI * f) * 0.46;
    stroke(...pos(f), ...pos(f + 0.047), 1 + n(i) * 4, '#ffbc45');
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 82; i++)
    sparks(451 + 58 * (n(i + 55) - 0.5), 353, (t * 0.99 + n(i + 82)) % 1, i, 0.85);
  for (let i = 0; i < 67; i++) {
    const f = (t * 0.34 + n(i)) % 1,
      x = 400 + n(i + 31) * 315 + f * 144,
      y = 362 + n(43 + i) * 38;
    c.globalAlpha = sin(f * Math.PI) * 0.6;
    stroke(x, y, x + 11 + n(i) * 38, y + sin(t * 4 + i) * 2, 2, '#ffb131');
  }
  for (let i = 0; i < 152; i++) {
    const f = (n(i) + t * (0.084 + n(i + 436) * 0.12)) % 1,
      x = n(i + 93) * 1420 + f * 120 + sin(f * 7 + i) * 39,
      y = 389 - f * 404;
    c.globalAlpha = sin(f * Math.PI) * 0.82;
    glow(x, y, 10, '#ff5000ce');
    stroke(x, y, x + 1, y + 2 + n(i) * 3, 1.8, '#ffcb71');
  }
  for (const [x, y] of [
    [99, 856],
    [1382, 952],
    [1497, 839],
    [105, 407],
    [1445, 364],
  ]) {
    c.globalAlpha = 0.45 + 0.36 * sin(t * 1.8 + x);
    glow(x, y, 84, '#35cdee8e');
  }
  c.globalAlpha = 1;
  if (tap && t >= tap.time && t - tap.time < 1.3)
    for (let i = 0; i < 55; i++) sparks(tap.x * 1.28, tap.y * 1.28, t - tap.time, i, 1.29);
}
// Crops are in the coordinate system of the full 1200 × 800 paintings.
export const backOrigins = {
  abyss: [0, 0],
  meadow: [840, 0],
  machine: [0, 0],
  cloud: [430, 0],
  ocean: [750, 100],
};
function surface(w, h) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  return a.getContext('2d');
}
function cut(image, x, y, w, h, path) {
  const g = surface(w, h);
  g.translate(-x, -y);
  if (path) g.clip(new Path2D(path));
  g.drawImage(image, 0, 0);
  return g.canvas;
}
// Feather only the interior seams. Keep the original painting outside the repair.
export function repairedArt(id, image, back) {
  const [x, y] = backOrigins[id],
    w = back.width,
    h = back.height;
  const patch = surface(w, h);
  patch.drawImage(back, 0, 0);
  patch.globalCompositeOperation = 'destination-in';
  for (const [a, b, u, v] of [
    [0, 0, x ? 22 : 0, 0],
    [0, 0, 0, y ? 16 : 0],
    [w, 0, w + x < 1200 ? w - 20 : w, 0],
    [0, h, 0, h - (id === 'machine' ? 60 : 19)],
  ]) {
    if (a === u && b === v) continue;
    const grad = patch.createLinearGradient(a, b, u, v);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, 'black');
    patch.fillStyle = grad;
    patch.fillRect(0, 0, w, h);
  }
  const draw = { abyss, meadow: mills, machine: clockwork, cloud: balloons, ocean: ship }[id](
    image,
  );
  return {
    base(c) {
      c.drawImage(patch.canvas, x, y);
    },
    draw,
  };
}
function place(c, sprite, x, y, angle, sx = 1, sy = sx) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(sx, sy);
  c.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
  c.restore();
}
function mills(image) {
  const rotor = surface(168, 168);
  rotor.translate(84, 84);
  // Reuse the intact upward sail for the obscured quadrant.
  const sail = cut(
    image,
    1069,
    12,
    42,
    78,
    'M1074 87L1079 72L1073 68L1094 15L1108 24L1083 75L1081 74L1077 89Z',
  );
  for (let i = 0; i < 4; i++) {
    rotor.drawImage(sail, -6, -75);
    rotor.rotate(PI / 2);
  }
  rotor.beginPath();
  rotor.arc(0, 0, 7, 0, 2 * PI);
  rotor.clip();
  rotor.drawImage(image, -1075, -87);
  return (c, t) => {
    for (const [x, y, size, period, offset] of [
      [894, 155, 0.25, 42, 0.3],
      [983, 131, 0.47, 54, 0.7],
      [1084, 89, 0.95, 68, 0],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(0.87, 1);
      place(c, rotor.canvas, 0, 0, offset + ((t + sin(t * 0.23) * 0.65) * 2 * PI) / period, size);
      c.restore();
    }
  };
}
function balloons(image) {
  const fleet = [
    [1046, 74, 46, 59, 32],
    [485, 81, 25, 33, 39],
    [622, 139, 12, 16, 45],
    [935, 144, 11, 14, 51],
  ].map(([x, y, r, h, period]) => {
    const g = surface(2 * r, 2 * h);
    g.scale(r / 46, h / 59);
    g.clip(
      new Path2D(
        'M46 0C21 0 0 18 0 40 Q0 63 33 92 L39 104 L35 104 L37 118 L55 118 L57 104 L52 104 L59 92 Q92 62 92 40 C92 17 70 0 46 0Z',
      ),
    );
    g.drawImage(image, x - r, y - h, 2 * r, 2 * h, 0, 0, 92, 118);
    return { x, y, r, period, sprite: g.canvas };
  });
  return (c, t) => {
    for (const { x, y, r, period, sprite } of fleet) {
      const a = (t * 2 * PI) / period + x;
      place(
        c,
        sprite,
        x + sin(a * 0.63) * (0.7 * r + 9),
        y + cos(a) * (0.15 * r + 5),
        0.035 * sin(a * 1.5),
      );
    }
  };
}
// The bell and trailing arms have different pivots. Extract translucent
// filaments by their blue highlights so the water between them stays clear.
function jelly(image, x, y, w, h, neck) {
  const arms = cut(image, x, y + neck, w, h - neck);
  const g = arms.getContext('2d'),
    pixels = g.getImageData(0, 0, w, h - neck);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const u = ((i / 4) % w) / w,
      v = Math.floor(i / 4 / w) / (h - neck);
    const fade = Math.min(1, (1 - v) * 6, u * 12, (1 - u) * 12);
    pixels.data[i + 3] = fade * Math.max(0, (pixels.data[i + 2] - 117) * 2.4);
  }
  g.putImageData(pixels, 0, 0);
  const bell = surface(w, neck + 8);
  bell.scale(w / 100, neck / 48);
  bell.clip(new Path2D('M1 32 C7 -14 85 -10 98 31 Q107 60 69 55 Q-4 52 1 32Z'));
  bell.drawImage(image, x, y, w, neck + 8, 0, 0, 100, 48 + 384 / neck);
  return (c, t) => {
    const phase = t * (0.78 + w * 0.002) + x;
    c.save();
    c.translate(
      x + w / 2 + sin(0.21 * t + y) * w * 0.08,
      y + neck + 7 + 6 * sin(0.32 * t + x) + 2 * cos(phase),
    );
    c.rotate(0.045 * sin(t * 0.38 + x));
    c.save();
    const step = arms.height / 5;
    for (let j = 0; j < 5; j++) {
      c.rotate(0.046 * sin(phase - j * 0.55));
      c.drawImage(arms, 0, j * step, w, step, -w / 2, 0, w, step + 0.5);
      c.translate(0, step);
    }
    c.restore();
    c.rotate(0.035 * sin(phase + 0.55));
    c.drawImage(bell.canvas, -w / 2, -neck);
    c.restore();
  };
}
function abyss(image) {
  const school = [
    jelly(image, 18, 0, 54, 55, 17),
    jelly(image, 77, 1, 105, 157, 45),
    jelly(image, 172, 74, 43, 69, 19),
    jelly(image, 219, 117, 32, 56, 13),
  ];
  const whale = cut(
    image,
    440,
    31,
    230,
    122,
    'M443 45Q438 25 503 40Q532 50 555 65L582 73L605 67L594 78Q647 90 667 115Q635 101 599 116L579 120L597 146Q570 134 552 121L524 116L531 146Q507 135 501 104Q470 85 443 45Z',
  );
  return (c, t) => {
    c.save();
    // Keep the whale distant, behind the two rock spires.
    c.clip(
      new Path2D(
        'M337 0H790L727 124L706 106L687 136L637 187L520 176L461 134L451 166L389 163L372 74L338 129Z',
      ),
    );
    const cycle = (t + 46) % 104;
    c.globalAlpha = Math.min(1, cycle / 18, (104 - cycle) / 15);
    place(c, whale, 670 - 2.5 * cycle, 92 + sin(t * 0.14) * 9, 0.045 * sin(t * 0.25));
    c.restore();
    for (const move of school) move(c, t);
  };
}
function ship(image) {
  const boat = cut(
    image,
    831,
    123,
    68,
    60,
    'M833 164L844 167L847 149L851 154L855 134L860 133L861 125L863 133L869 134L871 153L873 141L877 141L876 130L879 138L882 141L886 156L896 166L887 169L897 168L885 174L882 180L849 182L842 172Z',
  );
  return (c, t) => {
    const { x, water, angle } = sailingPosition(t);
    c.save();
    c.translate(x, water);
    // Short broken reflections underneath the hull, attenuated by depth.
    for (let d = 0; d < 17; d += 2) {
      c.globalAlpha = 0.35 * (1 - d / 17);
      c.drawImage(boat, 0, 55 - d * 3, 68, 3, -34 + sin(d + t * 1.5) * 2, d, 68, 1.5);
    }
    c.globalAlpha = 1;
    c.beginPath();
    c.rect(-38, -65, 76, 65);
    c.clip();
    place(c, boat, 0, -25, angle);
    c.restore();
  };
}
export function sailingPosition(t) {
  return {
    x: 865 + sin(t * 0.063) * 54,
    water: 191 + sin(t * 1.08) * 0.65,
    angle: 0.018 * sin(t * 1.08 + 0.8),
  };
}
export function handAngles(seconds) {
  return { hour: (seconds * PI) / 21600, minute: (seconds * PI) / 1800 };
}
// Rebuild the occluded brass rim from its exposed sector, leaving open
// spaces between the spokes. The staircase and banner remain in front.
function wheel(image) {
  const g = surface(256, 256);
  g.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.clip(
      new Path2D(
        'M0 0L-98 52L-106 39L-118 42L-122 30L-110 27L-112 17L-124 18L-125 6L-113 5L-113 -5L-125 -6L-124 -18L-112 -17L-110 -28L-90 -24L-99 20L-92 29L-36 7Z',
      ),
    );
    g.drawImage(image, -963, -105);
    g.restore();
    g.beginPath();
    g.arc(0, 0, 112, 2.66, 3.47);
    g.arc(0, 0, 96, 3.47, 2.66, true);
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(image, -963, -105);
    g.restore();
    g.rotate(PI / 4);
  }
  g.beginPath();
  g.arc(0, 0, 39, 0, PI * 2);
  g.clip();
  g.drawImage(image, -963, -105);
  return g.canvas;
}
function clockwork(image) {
  const gear = wheel(image);
  const hour = cut(
    image,
    174,
    65,
    86,
    70,
    'M175 66L207 85L228 93L233 104L260 128L254 135L226 112L216 114L207 102Z',
  );
  const minute = cut(
    image,
    255,
    52,
    88,
    86,
    'M255 130L280 104L291 90L308 82L342 54L315 87L300 106L289 110L261 137Z',
  );
  const cap = cut(image, 242, 117, 32, 32, 'M258 117A16 16 0 1 0 258 149A16 16 0 1 0 258 117');
  const steam = cut(image, 640, 22, 66, 70);
  const g = steam.getContext('2d'),
    pixels = g.getImageData(0, 0, 66, 70);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const x = (i / 4) % 66,
      y = Math.floor(i / 264);
    pixels.data[i + 3] = Math.max(
      0,
      Math.min(1, 1 - ((x - 33) / 33) ** 2 - ((y - 35) / 35) ** 2) * 2 * (pixels.data[i + 2] - 108),
    );
  }
  g.putImageData(pixels, 0, 0);
  return (c, t, seconds) => {
    c.save();
    c.clip(
      new Path2D(
        'M847 0H1010V61L1035 86L1059 60V105L977 127V174L937 221L932 241H852L835 175V64H847ZM526 128H612V150L605 162V183H622V202L611 209V222L622 217V250H526ZM55 211H119V274H55Z',
      ),
    );
    place(c, gear, 963, 105, (t * PI) / 52);
    place(c, gear, 577, 197, (-t * PI) / 28, 0.401);
    place(c, gear, 88, 242, (t * PI) / 17, 0.235);
    c.restore();
    c.save();
    c.translate(254, 138);
    c.save();
    const angles = handAngles(seconds);
    c.rotate(angles.hour + Math.atan2(83, 67));
    c.drawImage(hour, -84, -68);
    c.restore();
    c.rotate(angles.minute - Math.atan2(84, 79));
    c.drawImage(minute, -3, -81);
    c.drawImage(cap, -16, -16);
    c.restore();
    for (const [x, y, s] of [
      [650, 225, 1],
      [1141, 74, 0.87],
      [824, 82, 0.5],
    ]) {
      for (let i = 0; i < 6; i++) {
        const f = (i / 6 + t / 10 + x * 0.1) % 1;
        c.save();
        c.globalAlpha = 0.82 * sin(PI * f);
        place(
          c,
          steam,
          x + s * (f * 34 + sin(f * 9 + t * 0.46) * 7),
          y - s * f * 130,
          sin(f * 6) * 0.7,
          s * (0.36 + f * 1.2),
        );
        c.restore();
      }
    }
  };
}
// Use the painting's own highlights. Isolate them once, then vary the
// reflected light along the water, mist, canopy or luminous sky.
const regions = {
  desert: [0, 140, 1200, 480],
  ocean: [430, 180, 610, 282],
  abyss: [300, 180, 690, 120],
  cherry: [0, 0, 850, 193],
  bamboo: [100, 0, 490, 270],
  autumn: [495, 159, 481, 97],
  rainforest: [350, 0, 260, 268],
  oasis: [300, 138, 625, 83],
  coral: [0, 0, 855, 320],
  vent: [0, 0, 1200, 246],
  glacier: [150, 224, 900, 370],
  spring: [306, 128, 550, 138],
  sky: [432, 48, 671, 208],
  thunder: [397, 0, 803, 195],
  star: [345, 0, 550, 176],
  moon: [816, 0, 378, 169],
  sun: [310, 0, 560, 195],
  rainbow: [180, 0, 846, 208],
  crystal: [0, 43, 1200, 217],
  fungus: [0, 0, 1200, 317],
  salt: [667, 162, 496, 310],
  candy: [0, 0, 1200, 265],
  fossil: [74, 32, 965, 210],
  wetland: [312, 70, 589, 190],
  aurora: [0, 0, 1200, 168],
  dream: [300, 0, 560, 214],
  machine: [423, 40, 104, 143],
  cloud: [675, 62, 203, 150],
  meadow: [236, 253, 734, 136],
};
export function reflections(id, image) {
  if (!regions[id]) return null;
  const [x, y, w, h] = regions[id],
    g = surface(w, h);
  g.drawImage(image, -x, -y, 1200, 800);
  const frame = g.getImageData(0, 0, w, h),
    p = frame.data;
  for (let i = 0; i < p.length; i += 4) {
    const u = (i / 4) % w,
      v = Math.floor(i / 4 / w);
    const edge = Math.min(1, u / 32, (w - u) / 32, (h - v) / 25, y ? v / 20 : 1);
    p[i + 3] = edge * 2.9 * (Math.max(p[i], p[i + 1], p[i + 2]) - 146);
  }
  g.putImageData(frame, 0, 0);
  const falling = id === 'rainforest' || id === 'sky',
    rising = id === 'spring' || id === 'vent';
  return (c, t) => {
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const a = (t / (falling ? 5 : 12) + i / 3) % 1;
      c.globalAlpha = (id === 'thunder' ? 0.44 : 0.19) * sin(a * PI) ** 4;
      c.drawImage(
        g.canvas,
        x + (falling || rising ? 0 : sin(a * PI * 2) * 4),
        y + (a - 0.5) * (falling ? 64 : rising ? -42 : 4),
      );
    }
    c.restore();
  };
}
export function animateLandscape(c, id, light, t, tap, { oval, noise, glow, star }) {
  const water = sea.includes(id) || deep.includes(id);
  const accent = accents[id] || '#fff7c5';
  c.save();
  c.lineCap = 'round';
  if (id === 'volcano') {
    lavaFall(c, t, tap);
    c.restore();
    return;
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
