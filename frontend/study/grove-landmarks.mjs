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
// Pitch radii scale with tooth count. Meshing wheels turn at opposite angular speeds.
function brassWheel(c, x, y, teeth, pitch, angle) {
  const r = teeth * pitch,
    step = (PI * 2) / teeth;
  c.save();
  c.translate(x, y);
  c.globalAlpha = 0.87;
  const brass = c.createLinearGradient(-r, -r, r * 0.65, r);
  ['#552b15', '#ffdf85', '#b36a2c', '#713911', '#e5ab52', '#613215'].forEach((color, i) =>
    brass.addColorStop(i / 5, color),
  );
  c.rotate(angle);
  c.beginPath();
  for (let i = 0; i < teeth; i++) {
    for (const [offset, d] of [
      [-0.5, -1.45],
      [-0.24, -1.45],
      [-0.15, 1.45],
      [0.15, 1.45],
      [0.24, -1.45],
    ]) {
      const a = (i + offset) * step;
      c.lineTo(cos(a) * (r + pitch * d), sin(a) * (r + pitch * d));
    }
  }
  c.closePath();
  c.moveTo(0.71 * r, 0);
  c.arc(0, 0, 0.71 * r, 0, 2 * PI, true);
  c.fillStyle = brass;
  c.fill('evenodd');
  c.strokeStyle = '#532a11';
  c.lineWidth = 1.5;
  c.stroke();
  for (let i = 0; i < 6; i++) {
    c.rotate(PI / 3);
    c.fillRect(0, -r * 0.071, r * 0.76, r * 0.142);
    c.fillStyle = '#ffdd86';
    c.fillRect(0, -r * 0.071, r * 0.73, 1.7);
    c.beginPath();
    c.arc(0.838 * r, 0, r * 0.033, 0, 2 * PI);
    c.fillStyle = '#422a1d';
    c.fill();
    c.beginPath();
    c.arc(0.838 * r - 1, -1, r * 0.023, 0, 2 * PI);
    c.fillStyle = '#fbd783';
    c.fill();
    c.fillStyle = brass;
  }
  for (const scale of [0.74, 0.91]) {
    c.beginPath();
    c.arc(0, 0, scale * r, 0, 2 * PI);
    c.strokeStyle = scale === 0.74 ? '#ffde92' : '#7f4827';
    c.stroke();
  }
  for (const [size, paint] of [
    [0.32, brass],
    [0.21, '#63361d'],
    [0.14, brass],
  ]) {
    c.fillStyle = paint;
    c.beginPath();
    c.arc(0, 0, size * r, 0, 2 * PI);
    c.fill();
  }
  c.restore();
}
function plume(c, glow, x, y, h, time, drift, color) {
  for (let j = 0; j < 22; j++) {
    const f = (j / 22 + time * 0.42) % 1;
    const r = h * (0.07 + 0.32 * f);
    const u = x + drift * f * f + sin(j * 5 + f * 7) * r * 0.45;
    const v = y - h * f ** 1.45;
    c.globalAlpha = 0.62 * sin(PI * f) ** 0.7;
    glow(c, u, v, r, color);
    glow(c, u + cos(j) * r * 0.43, v - r * 0.2, r * 0.71, color);
  }
  c.globalAlpha = 1;
}

// Draw from elapsed time so the atlas needs no timers or persistent particles.
export function animateLandscape(c, id, light, t, tap, { oval, line, poly, noise, glow, star }) {
  const water = sea.includes(id) || deep.includes(id);
  const night = light.night;
  const accent = accents[id] || '#fff7c5';
  c.save();
  c.lineCap = 'round';
  if (id === 'volcano') {
    lavaFall(c, t, tap);
    c.restore();
    return;
  }
  if (id === 'bamboo' || id === 'oasis') {
    for (let i = 0; i < 29; i++) {
      const f = (noise(i) + t * (0.046 + noise(i + 57) * 0.054)) % 1;
      const x = (noise(i + 12) * 1200 + f * 347 + sin(t + i) * 35) % 1200,
        y = f * 800;
      oval(c, x, y, 4 + sin(t * 3 + i) * 3, 11, id === 'oasis' ? '#ffdb815c' : '#8ebc43c4', t + i);
    }
  }
  if (id === 'machine') {
    // The stair rail hides the lower-right part of the main wheel.
    c.save();
    c.beginPath();
    c.moveTo(819, 0);
    c.lineTo(1007, 0);
    c.lineTo(1007, 151);
    c.lineTo(933, 239);
    c.lineTo(819, 239);
    c.clip();
    brassWheel(c, 962, 105, 32, 3.5, t * 0.29);
    c.restore();
    brassWheel(c, 585, 199, 24, 2.45, t * 0.51);
    brassWheel(c, 487, 199, 16, 2.45, PI / 16 - (t * 0.51 * 24) / 16);
    brassWheel(c, 90, 241, 16, 1.83, -t * 0.69);
    plume(c, glow, 651, 108, 129, t, 65, '#fff8e8bf');
    plume(c, glow, 1141, 69, 95, t + 1, 37, '#fff8e8a6');
    plume(c, glow, 819, 195, 72, t + 2, -18, '#fff3d39a');
    // Sweep hands from the hub of the large clock on the west wall.
    for (const [length, speed, width] of [
      [72, 0.09, 5],
      [119, 1.08, 2.5],
    ]) {
      const a = t * speed;
      line(c, '#482819cc', width, 254, 132, 254 + sin(a) * length, 132 - cos(a) * length);
    }
    glow(c, 254, 132, 47, '#ffbc39ac');
    for (let i = 0; i < 50; i++) {
      const f = (noise(i) + t * 0.31) % 1;
      const x = 350 + sin(i) * 200 + f * 394,
        y = 32 + f * 387;
      glow(c, x, y, 15, '#ffb72a57');
      oval(c, x, y, 2, 2, '#ffda7c');
    }
  }
  if (id === 'rainforest') {
    for (let i = 0; i < 70; i++) {
      const f = (noise(i + 93) + t * 1.31) % 1;
      const x = 381 + noise(i) * 55 + 39 * (1 - Math.exp(-f * 5)),
        y = 7 + 210 * f * f;
      line(c, '#ffffff57', 1 + (i % 3), x, y + 36, x + 4 * (1 - f), y + 49 + f * 16);
    }
  }
  if (id === 'glacier' || id === 'salt' || id === 'ocean' || id === 'coral') {
    for (let i = 0; i < 65; i++) {
      const x = noise(i + 402) * 1200,
        y = 304 + noise(i) * 475;
      const f = Math.max(0, sin(i + t * (1.5 + noise(i)))) ** 8;
      c.globalAlpha = f * 0.8;
      star(c, x, y, 2 + 6 * f, '#e5ffff');
      glow(c, x, y, 19, '#aafaff88');
    }
    c.globalAlpha = 1;
  }
  if (id === 'rainbow') {
    for (let i = 0; i < 18; i++) {
      const a = PI + ((noise(i) + t * 0.072) % 1) * PI;
      glow(c, 720 + 515 * cos(a), 340 + 309 * sin(a), 43, '#fff9dc70');
    }
  }
  if (id === 'rainforest') {
    for (let i = 0; i < 26; i++) {
      const f = (noise(i) + t * 0.92) % 1;
      const x = 434 + (noise(i + 201) - 0.5) * 163 * f;
      c.globalAlpha = 1 - f;
      oval(c, x, 260 - 104 * f * (1 - f), 2, 3, '#ddffff');
    }
    c.globalAlpha = 1;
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
      const r = 40 + noise(i) * (id === 'dream' ? 568 : 262),
        a = i + t * (0.2 + 84 / r),
        x = (id === 'thunder' ? 741 : 580) + cos(a) * r,
        y =
          (id === 'thunder' ? 78 : id === 'star' ? 95 : 295) + sin(a) * r * 0.49 - cos(a) * r * 0.3;
      if (id === 'thunder')
        line(c, '#eadfff5b', 3, x, y, x - sin(a) * 31, y + cos(a) * 15 + sin(a) * 9);
      else star(c, x, y, 3 + 2 * sin(t * 3 + i), '#fff6dd');
    }
  }
  if (id === 'spring') {
    for (const [x, y, h] of [
      [355, 286, 101],
      [463, 298, 116],
      [561, 309, 156],
      [687, 281, 94],
    ]) {
      plume(c, glow, x, y, h, t * 0.55 + x, 41, '#fcffff68');
    }
  }
  if (id === 'vent') {
    for (const [x, y] of [
      [87, 186],
      [193, 128],
      [298, 191],
      [952, 117],
      [1066, 183],
    ]) {
      plume(c, glow, x, y, 211, t * 0.76 + x, -67, '#bcceee84');
      glow(c, x, y, 48 + sin(t * 2 + x) * 11, '#ff562a71');
    }
  }
  if (id === 'sun') {
    for (let i = 0; i < 40; i++) {
      const f = (noise(i) + t * 0.36) % 1;
      const x = 503 + noise(i + 73) * 188;
      c.globalAlpha = sin(f * PI);
      const v = 175 - 4 * f * (1 - f) * (71 + noise(i) * 198);
      glow(c, x + f * 93, v, 18, '#ff8e24a1');
      oval(c, x + f * 93, v, 2, 4, '#fff494');
    }
    c.globalAlpha = 1;
  }
  if (id === 'wetland' || id === 'oasis' || id === 'spring' || id === 'salt') {
    for (let i = 0; i < 9; i++) {
      const f = (t * 0.46 + noise(i)) % 1;
      const x =
        id === 'spring' ? 511 + sin(i) * 119 : id === 'salt' ? noise(i) * 1200 : 600 + sin(i) * 214;
      const y =
        id === 'oasis'
          ? 220 + cos(i) * 24
          : id === 'spring'
            ? 282 + cos(i) * 6
            : id === 'salt'
              ? 378 + noise(i) * 215
              : 200 + sin(i) * 22;
      c.beginPath();
      c.ellipse(x, y, f * 45, f * 6, 0, 0, 2 * PI);
      c.strokeStyle = '#eaffff';
      c.globalAlpha = sin(PI * f) * 0.7;
      c.lineWidth = 3;
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (id === 'sky' || id === 'cloud') {
    for (let i = 0; i < 14; i++) {
      const x = ((noise(i) * 1800 + t * (18 + i * 2)) % 1800) - 300,
        y = 130 + noise(i + 3) * 486;
      c.save();
      c.translate(x, y);
      c.scale(1, 0.24);
      glow(c, 0, 0, 270, '#fffffa56');
      c.restore();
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
          y = 74 + i * 17;
        line(c, '#fffaff', 4, x, y, 708 + noise(i + 1) * 67, y + 17);
        glow(c, x, y, 52, '#ae9cff65');
      }
      c.globalAlpha = 1;
    }
  }
  if (id === 'crystal') {
    for (let i = 0; i < 55; i++) {
      const x = noise(i) * 1200,
        y = noise(i + 64) * 247;
      const pulse = Math.max(0, sin(i + t * 1.9)) ** 6;
      glow(c, x, y, 7 + 41 * pulse, '#bbf7ff90');
      star(c, x, y, pulse * 9, '#dcffff');
    }
  }
  if (id === 'moon') {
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
  if (id === 'abyss') {
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 191 + sin(t * 0.65 + i) * 46,
        y = 294 + sin(i * 5 + t * 0.8) * 102;
      const r = 23 + sin(i + t * 3) * 5;
      glow(c, x, y, 83, '#48eefc75');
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
      oval(c, x, y, r, r * 0.74, '#82fefaba');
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
  } else if (['desert', 'glacier', 'oasis', 'salt', 'cloud', 'meadow', 'sky'].includes(id)) {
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
