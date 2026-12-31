// Landscape coordinates share the planting plane (1200 × 800).
const { sin, cos, PI } = Math;
const dunes = ['desert', 'oasis', 'fossil'];
const ice = ['aurora', 'glacier', 'crystal'];
const sky = ['sky', 'cloud'];
const sea = ['ocean', 'coral'];
const deep = ['abyss', 'vent'];
const flowers = {
  cherry: '#ffb1ca',
  autumn: '#ef6535',
  rainforest: '#139374',
  candy: '#ff99bb',
  dream: '#e496ff',
  meadow: '#80b848',
  bamboo: '#509648',
  wetland: '#5e9562',
  spring: '#8ab890',
  rainbow: '#87ca78',
  sun: '#ffa932',
  fungus: '#cb5361',
};
const accents = {
  cherry: '#ffdef0',
  autumn: '#ffae32',
  candy: '#ffefcd',
  dream: '#fff0fa',
  rainforest: '#ff8261',
  fungus: '#ffce84',
  meadow: '#fff69b',
  wetland: '#ffbaca',
  bamboo: '#caf279',
};

export function paintTerrain(c, id, palette, { oval, line, poly, gradient, noise, glow }) {
  const [far, lit, mid, dark] = palette;
  const sand = dunes.includes(id),
    frozen = ice.includes(id);
  const leaf = flowers[id],
    accent = accents[id] || lit;
  let seed = id.split('').reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) | 0, 0);
  const rnd = () => noise(++seed);
  const phase = rnd() * 7;
  // Each successive ridge occludes the previous one. Keep the river source in the saddle.
  for (let layer = 0; layer < 3; layer++) {
    const edge = [];
    for (let x = -4; x <= 1204; x += 4) {
      const a = x / 103 + phase + layer * 4;
      const relief = sin(a) + 0.47 * sin(a * 2.4) + 0.21 * sin(a * 5.7);
      let y = 163 + layer * 45 + relief * (sand ? 22 : 34 - layer * 6);
      if (!sand) y += sin(a * 14) * 4 + rnd() * 6;
      if (frozen) y -= Math.abs(sin(a * 1.7)) * 57;
      if (id === 'machine') y = Math.round(y / 32) * 32;
      if (layer === 2) y = 256 + 13 * sin(a) - Math.abs(x - 665) * 0.095;
      edge.push([x, y]);
    }
    poly(c, gradient(c, 0, 70, 290, [layer === 2 ? dark : far, layer === 2 ? mid : lit]), [
      ...edge,
      [1204, 310],
      [-4, 310],
    ]);
    if (layer < 2) {
      if (frozen || id === 'fossil')
        for (let j = 2; j < edge.length; j += 4) {
          const [x, y] = edge[j];
          poly(c, j % 8 === 2 ? '#ffffff4a' : '#16275426', [
            [x, y],
            edge[j - 2],
            [x - 45, y + 110],
          ]);
        }
      c.save();
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = layer ? '#ffefd633' : '#fff6e077';
      c.fillRect(0, 0, 1200, 305);
      c.restore();
    } else if (leaf) {
      for (const [x, y] of edge) {
        const r = 5 + rnd() * 14;
        oval(c, x, y, r, r * (id === 'bamboo' ? 3 : 1), leaf);
        for (let k = 0; k < 5; k++)
          oval(
            c,
            x + rnd() * 16 - 8,
            y - r * rnd(),
            r * 0.44,
            r * 0.32,
            k ? '#ffffc52b' : accent + '77',
          );
      }
    }
  }
  c.fillStyle = gradient(c, 0, 246, 800, [lit, mid, mid, dark]);
  c.fillRect(0, 246, 1200, 554);
  if (id === 'volcano') {
    for (let j = 0; j < 95; j++) {
      const x = 815 + rnd() * 67;
      const base = x + (rnd() - 0.5) * 850;
      poly(c, gradient(c, 0, 110, 305, [j % 2 ? mid : dark, dark + '00']), [
        [x, 112],
        [x + 10, 116],
        [base + 95, 310],
        [base, 310],
      ]);
    }
  }
  // Broad, broken washes and small strokes at different perspective depths.
  for (let i = 0; i < 1550; i++) {
    const x = rnd() * 1200,
      z = rnd(),
      y = 246 + z * 559;
    const size = (0.15 + z) * rnd();
    const r = i < 95 ? 230 : 27;
    oval(
      c,
      x,
      y,
      1 + r * size,
      1 + r * size * (sand ? 0.21 : 0.085),
      i % 3 ? lit + '35' : dark + '21',
      sand ? sin(y / 100) * 0.18 : sin(x / 163) * 0.045,
    );
  }
  if (id === 'moon' || id === 'salt' || id === 'wetland' || id === 'spring') {
    for (let i = 0; i < 29; i++) {
      const x = rnd() * 1200,
        y = 278 + rnd() * 530,
        r = (0.35 + rnd()) * y * 0.18;
      oval(c, x, y, r, r * 0.26, lit + 'aa');
      oval(c, x, y - 3, r * 0.96, r * 0.25, id === 'moon' ? dark + '68' : '#65cbd6a6');
      oval(c, x, y + 4, r * 0.77, r * 0.18, id === 'moon' ? mid : '#bcf9f36c');
    }
  }
  if (id === 'fossil' || id === 'candy') {
    // Fossil whorls embedded in the sandstone and swirls in the sugar hills.
    for (let i = 0; i < 18; i++) {
      c.save();
      c.translate(rnd() * 1200, 290 + rnd() * 488);
      c.scale(1, 0.62);
      const size = 12 + rnd() * 41;
      const candy = id === 'candy';
      oval(c, 0, 0, size, size, candy ? '#fff1d6bb' : dark + '44');
      c.beginPath();
      for (let j = 0; j < 96; j++) {
        const angle = j * 0.16,
          r = (size * j) / 100;
        c.lineTo(cos(angle) * r, sin(angle) * r);
      }
      c.strokeStyle = candy ? '#fb719bab' : lit + 'ac';
      c.lineWidth = size * 0.15;
      c.stroke();
      c.restore();
    }
  }
  if (id === 'rainbow') {
    for (let j = 0; j < 7; j++) {
      c.beginPath();
      c.arc(540, 348, 340 - j * 10, PI, 2 * PI);
      c.strokeStyle =
        ['#ff6060', '#ffab52', '#ffef72', '#6ffcb4', '#50cffe', '#8792ff', '#df96ff'][j] + '89';
      c.lineWidth = 11;
      c.stroke();
    }
  }
  if (id === 'crystal' || id === 'machine') {
    for (let i = 0; i < 95; i++) {
      const x = rnd() * 1200,
        h = 30 + rnd() ** 3 * 165;
      if (id === 'machine') {
        c.fillStyle = dark;
        c.fillRect(x, 258 - h, 23, h);
        c.fillStyle = lit;
        for (let k = 0; k < h - 15; k += 13) c.fillRect(x + 3, 265 - h + k, 12, 4);
      } else {
        poly(c, dark, [
          [x - 29, 0],
          [x, h],
          [x + 32, 0],
        ]);
        poly(c, mid, [
          [x - 19, 0],
          [x, h],
          [x + 3, 0],
        ]);
      }
    }
  }
  if (leaf)
    for (let i = 0; i < 480; i++) {
      const x = rnd() * 1200,
        y = 270 + rnd() * 540,
        r = y / 165;
      line(c, dark + '69', 1.5, x, y, x + r, y - r * 2);
      if (i % 4 === 0) oval(c, x + r, y - r * 2, r, r * 0.66, accent);
    }
  glow(c, 630, 247, 238, '#fff7c657');
}

// Framing foliage, outcrops and reef fans grow from the margins, clear of the plots.
export function paintMargins(c, id, palette, light, { oval, line, poly, noise, glow }) {
  const [, lit, mid, dark] = palette;
  const leaf = flowers[id],
    accent = accents[id] || lit;
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(1200, 0);
      c.scale(-1, 1);
    }
    let seed = side * 133 + id.length * 17;
    const rnd = () => noise(++seed);
    if (leaf && id !== 'meadow' && id !== 'fungus' && id !== 'bamboo') {
      for (let j = 0; j < 9; j++) {
        const x = rnd() * (side ? 218 : 330),
          y = 18 + rnd() * 133 - x * 0.27;
        line(c, dark, 13, -20, 224, x * 0.46, 110, x, y);
        for (let i = 0; i < 72; i++) {
          const a = rnd() * 6.28,
            r = rnd() * 86,
            px = x + cos(a) * r,
            py = y + sin(a) * r * 0.53;
          oval(c, px, py, 7 + rnd() * 15, 5 + rnd() * 9, py > y + 14 ? mid : leaf);
          oval(c, px - 4, py - 6, 8, 4, accent + '70');
        }
      }
    }
    const span = 250 + rnd() * 180;
    const rise = (0.45 + rnd() * 0.55) * (ice.includes(id) ? 350 : 255);
    if (!sea.includes(id)) {
      const edge = Array.from({ length: 41 }, (_, j) => [
        (span * j) / 40,
        801 - rise * (1 - j / 40) ** 2,
      ]);
      poly(c, sky.includes(id) ? lit : dark, [...edge, [0, 801]]);
    }
    for (let i = 0; !sea.includes(id) && i < 135; i++) {
      const x = rnd() * span,
        y = 805 - (0.38 + 0.62 * rnd()) * (1 - x / span) ** 2 * rise,
        r = 5 + rnd() * 32;
      if (leaf || id === 'oasis') {
        const a = rnd() * 1.9 - 1;
        oval(c, x, y, r * 0.26, r * 1.7, i % 3 ? dark : mid, a);
        oval(c, x + 3, y - 5, r * 0.12, r * 1.5, lit + '49', a);
        if (i % 5 === 0) {
          for (let j = 0; j < 5; j++)
            oval(c, x + cos(j * 1.257) * 7, y + sin(j * 1.257) * 7, 7, 4, accent, j * 1.257);
          oval(c, x, y, 4, 4, '#ffbd51');
        }
      } else if (sky.includes(id)) {
        oval(c, x, y, r * 2, r, lit + 'aa');
      } else {
        const h = r * (ice.includes(id) ? 4 : 1),
          tip = [x + r * 0.45, y - h];
        poly(c, i % 2 ? dark : mid, [
          [x - r, y],
          tip,
          [x + r, y - r * 0.3],
          [x + r * 0.54, y + r * 0.43],
        ]);
        poly(c, lit + '70', [[x - r, y], tip, [x, y - r * 0.14]]);
      }
    }
    if (id === 'fungus') {
      for (const [x, y, r] of [
        [66, 554, 126],
        [163, 628, 65],
        [48, 739, 90],
      ]) {
        line(c, lit, r * 0.28, x, y, x - 18, y - r * 1.6);
        oval(c, x - 18, y - r * 1.7, r, r * 0.52, leaf);
        oval(c, x - 18, y - r * 1.47, r * 0.97, r * 0.24, accent);
        glow(c, x - 18, y - r * 1.4, r, accent + 'aa');
        for (let j = 0; j < 8; j++)
          oval(
            c,
            x - 18 + (rnd() - 0.5) * r * 1.5,
            y - r * (1.73 + rnd() * 0.25),
            r * 0.08,
            r * 0.05,
            lit,
          );
      }
    }
    if (id === 'coral' || id === 'vent') {
      function fan(x, y, a, r) {
        const u = x + sin(a) * r,
          v = y - cos(a) * r;
        line(c, id === 'vent' ? '#b83836' : r < 28 ? '#ffd1ab' : '#ff756b', r * 0.21, x, y, u, v);
        if (r > 16) for (const d of [-0.54, 0.39]) fan(u, v, a + d + rnd() * 0.24, r * 0.73);
      }
      for (let j = 0; j < 4; j++) fan(j * 66, 806, 0.2, 65 + rnd() * 61);
    }
    c.restore();
  }
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = light.night
    ? 0.68
    : Math.max(light.dusk * 0.62, light.twilight * 0.31, light.weather >= 2 ? 0.16 : 0);
  c.fillStyle = light.twilight > 0.4 && !light.night ? '#bf5361' : '#091940';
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
  if (id === 'bamboo' || id === 'oasis' || id === 'wetland') {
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
  if (id === 'spring' || id === 'vent' || id === 'volcano' || id === 'machine') {
    for (let i = 0; i < 34; i++) {
      const f = (noise(i) + t * 0.24) % 1;
      const x =
        id === 'volcano'
          ? 848
          : id === 'vent'
            ? i % 2
              ? 96
              : 1104
            : id === 'machine'
              ? 120 + (i % 4) * 294
              : 150 + (i % 5) * 223;
      const y =
        id === 'volcano' ? 116 : id === 'vent' ? 760 : id === 'machine' ? 210 : 416 + sin(i) * 137;
      c.globalAlpha = sin(f * PI) * 0.17;
      oval(
        c,
        x + sin(f * 5 + i) * f * 54,
        y - f * 196,
        13 + f * 64,
        12 + f * 39,
        id === 'vent' ? '#ff724a' : id === 'volcano' ? '#563145' : '#ebffff',
      );
    }
    c.globalAlpha = 1;
  }
  if (sky.includes(id)) {
    for (let i = 0; i < 5; i++) {
      const x = 118 + 245 * i + sin(t * 0.39 + i) * 33,
        y = 123 + 55 * sin(i * 4 + t * 0.64),
        r = 44 + i * 8;
      if (id === 'sky') {
        poly(c, night ? '#293658' : '#577584', [
          [x - r, y],
          [x - 24, y + 40],
          [x + 4, y + 66],
          [x + r, y],
        ]);
        oval(c, x, y, r, 12, night ? '#427587' : '#99db92');
        for (let j = 0; j < 14; j++) {
          const f = (noise(j) + t * 0.58) % 1;
          line(c, '#ccffff88', 3, x + j, y + f * 92, x + j, y + f * 92 + 16);
        }
      } else
        for (let j = 0; j < 8; j++)
          oval(c, x + j * 18, y - 22 * sin(j * 0.46), 42, 26, night ? '#8397c9' : '#fff9ef');
    }
  }
  if (id === 'thunder') {
    const f = (t + 0.25) % 6;
    if (f < 1) {
      c.globalAlpha = sin(PI * f);
      for (let i = 0; i < 11; i++) {
        const x = 807 + noise(i) * 67,
          y = i * 17;
        line(c, '#fffaff', 4, x, y, 807 + noise(i + 1) * 67, y + 17);
        glow(c, x, y, 52, '#ae9cff65');
      }
      c.globalAlpha = 1;
    }
  }
  if (['star', 'dream', 'moon', 'aurora', 'crystal', 'sun'].includes(id)) {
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
  if (dunes.includes(id) || id === 'salt') {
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
  } else if (!['machine', 'moon', 'crystal', 'star', 'volcano'].includes(id)) {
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
