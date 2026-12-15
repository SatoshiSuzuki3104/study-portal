/* NEXUS startup art: optional science gallery; bounded device-local history, no external API. */
(function startupArt(doc, random = Math.random) {
  const host = doc.getElementById('storageStartup');
  if (!host || host.querySelector('.nx-launch-art')) return;
  const target = host.querySelector('.nexus-startup-content');
  if (!target) return;
  const line = (x, y, X, Y, extra = '') => `<path d="M${x} ${y}L${X} ${Y}" ${extra}/>`;
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  let sceneSerial = 0;
  function scienceScene(index, id) {
    const u = (name) => `url(#${id}-${name})`;
    const n = (v) => Number(v.toFixed(2));
    const many = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
    const p = (d, a = '') => `<path d="${d}" ${a}/>`;
    const l = (x, y, X, Y, a = '') => p(`M${n(x)} ${n(y)}L${n(X)} ${n(Y)}`, a);
    const c = (x, y, r, a = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${a}/>`;
    const e = (x, y, rx, ry, a = '') =>
      `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${a}/>`;
    const rect = (x, y, w, h, a = '') =>
      `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ${a}/>`;
    const g = (body, a = '') => `<g ${a}>${body}</g>`;
    const txt = (x, y, t, a = '') =>
      `<text x="${x}" y="${y}" fill="#c6d7e1" stroke="none" font-size="7" letter-spacing=".55" ${a}>${t}</text>`;
    const a = (color, opacity = 1, width = 0.8) =>
      `stroke="${color}" opacity="${opacity}" stroke-width="${width}" fill="none"`;
    const fill = (color, opacity = 1) => `fill="${color}" stroke="none" opacity="${opacity}"`;
    const ink = '#83d9db',
      gold = '#e8be7c',
      ice = '#a5c9f5',
      muted = '#425c74';
    const rad = (name, stops) =>
      `<radialGradient id="${id}-${name}">${stops.map(([offset, color, opacity]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</radialGradient>`;
    const lin = (name, stops) =>
      `<linearGradient id="${id}-${name}" x1="0" y1="0" x2="0" y2="1">${stops.map(([offset, color, opacity]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')}</linearGradient>`;
    const defs = `<defs>${rad('halo', [
      [0, '#92cbff', 0.38],
      [0.45, '#4378a8', 0.13],
      [1, '#07131e', 0],
    ])}${rad('sun', [
      [0, '#fff2c9', 1],
      [0.65, '#f2b76c', 1],
      [1, '#b44e30', 1],
    ])}${rad('earth', [
      [0, '#3679a0', 1],
      [0.7, '#174560', 1],
      [1, '#071724', 1],
    ])}${rad('flare', [
      [0, '#fff3d1', 1],
      [0.15, '#efb479', 0.85],
      [0.48, '#bc5890', 0.27],
      [1, '#597bd8', 0],
    ])}${lin('aurora', [
      [0, '#abffe5', 0.04],
      [0.35, '#71e4bd', 0.32],
      [0.72, '#4ce2c4', 0.68],
      [1, '#748eff', 0],
    ])}${lin('water', [
      [0, '#30657c', 0.65],
      [1, '#081c2e', 0.85],
    ])}${lin('land', [
      [0, '#6a8678', 0.75],
      [1, '#172f35', 1],
    ])}<clipPath id="${id}-globe">${c(160, 84, 48)}</clipPath></defs>`;
    const starfield = (count = 52) =>
      many(count, (i) =>
        c(
          15 + ((i * 83) % 290),
          27 + ((i * 47) % 117),
          i % 11 === 0 ? 1.05 : 0.42,
          fill('#d3e5ff', 0.22 + (i % 5) * 0.12),
        ),
      );
    const waveform = (y, amp, phase = 0) =>
      Array.from(
        { length: 81 },
        (_, i) => `${i ? 'L' : 'M'}${n(24 + i * 3.4)} ${n(y + amp * Math.sin(i * 0.135 + phase))}`,
      ).join(' ');
    const flow = (y, phase, amp = 13) =>
      p(
        `M-8 ${y}C65 ${n(y - amp)} 94 ${n(y + amp * 1.5)} 154 ${n(y + Math.sin(phase) * amp)}S252 ${n(y - amp)} 328 ${n(y + amp * 0.3)}`,
        a(ink, 0.28, 0.65),
      );
    const grid = () =>
      many(7, (i) => l(22, 24 + i * 18, 298, 24 + i * 18, a(muted, 0.36, 0.45))) +
      many(12, (i) => l(28 + i * 24, 14, 28 + i * 24, 148, a(muted, 0.24, 0.45)));
    const globe = () =>
      c(160, 84, 65, fill(u('halo'))) +
      c(160, 84, 48, fill(u('earth'))) +
      g(
        many(5, (i) => {
          const theta = ((i - 2) * Math.PI) / 6;
          const x = 160 + 48 * Math.sin(theta);
          return p(`M160 36Q${n(2 * x - 160)} 84 160 132`, a(ice, 0.36, 0.6));
        }) +
          many(5, (i) => {
            const theta = ((i - 2) * Math.PI) / 6,
              y = 84 + 48 * Math.sin(theta),
              w = 48 * Math.cos(theta);
            return l(160 - w, y, 160 + w, y, a(ice, 0.32, 0.6));
          }),
        `clip-path="url(#${id}-globe)"`,
      ) +
      c(160, 84, 48, a(ice, 0.75, 1));
    const axis = () => l(25, 143, 25, 23, a(muted, 0.8)) + l(25, 143, 296, 143, a(muted, 0.8));
    const marker = (x, y, color = ink) => c(x, y, 5, a(color, 0.35)) + c(x, y, 1.6, fill(color));
    const frame = (label, right) =>
      rect(6, 6, 308, 160, 'rx="5" fill="#091827" stroke="#30475a" stroke-width=".6"') +
      l(16, 22, 304, 22, a(muted, 0.55)) +
      txt(16, 17, label) +
      txt(304, 17, right, 'text-anchor="end"') +
      l(16, 151, 304, 151, a(muted, 0.55)) +
      txt(16, 161, 'NEXUS / CONCEPTUAL MODEL') +
      txt(304, 161, 'NOT OBSERVED DATA', 'text-anchor="end"') +
      '<!--nx-scene-content-->';
    const scenes = [
      () =>
        frame('01 / ATMOSPHERE', 'PRECIPITATION') +
        g(
          many(9, (i) =>
            p(
              `M${8 + i * 14} ${80 + i * 4}C${46 + i * 12} ${31 + i * 4} ${126 + i * 6} ${26 + i * 6} ${169 + i * 9} ${60 + i * 4}S${237 + i * 3} ${125 - i * 4} 310 ${88 + i * 4}`,
              a(ice, 0.2 + i * 0.035, 0.8),
            ),
          ),
        ) +
        g(
          many(14, (i) =>
            l(
              72 + i * 12,
              82 + (i % 3) * 9,
              65 + i * 12,
              111 + (i % 3) * 9,
              a(ink, 0.25 + (i % 4) * 0.13, 0.8),
            ),
          ),
          'class="nx-ob-rain"',
        ) +
        p('M19 140Q80 122 125 136T300 135', a(ice, 0.5)) +
        txt(25, 38, 'CLOUD FIELD') +
        txt(228, 128, 'RAIN SHAFT'),
      () =>
        frame('02 / ATMOSPHERIC DYNAMICS', 'JET STREAM') +
        grid() +
        many(13, (i) =>
          p(
            `M12 ${39 + i * 7}C68 ${17 + i * 7} 96 ${104 + i * 4} 157 ${67 + i * 5}S234 ${37 + i * 7} 308 ${64 + i * 5}`,
            a(i > 4 && i < 8 ? ice : ink, i > 4 && i < 8 ? 0.72 : 0.23, i > 4 && i < 8 ? 1.4 : 0.6),
          ),
        ) +
        g(
          p(
            'M12 77C68 55 96 128 157 97S234 79 308 94',
            'stroke="#e8be7c" stroke-width="1.5" stroke-dasharray="8 28" fill="none"',
          ),
          'class="nx-ob-flow"',
        ) +
        txt(20, 38, 'UPPER TROPOSPHERE'),
      () =>
        frame('03 / CELESTIAL MECHANICS', 'ORBITS') +
        starfield() +
        c(160, 84, 36, fill(u('halo'))) +
        c(160, 84, 11, fill(u('sun'))) +
        many(4, (i) => {
          const rx = 33 + i * 29,
            ry = 13 + i * 12;
          return (
            e(160, 84, rx, ry, a(ice, 0.38, 0.65)) +
            e(
              160,
              84,
              rx,
              ry,
              `class="nx-ob-orbit" pathLength="100" fill="none" stroke="${[ice, ink, gold, '#a8b5d9'][i]}" stroke-width="${[4.6, 6, 8, 5][i]}" stroke-dasharray=".01 99.99" stroke-linecap="round" style="--nx-orbit-period:${[9, 15, 23, 34][i]}s;--nx-orbit-phase:${[2, 34, 16, 64][i]}px"`,
            )
          );
        }) +
        txt(18, 140, 'ORBITAL PATHS / NOT TO SCALE'),
      () =>
        frame('04 / SPACE WEATHER', 'MAGNETOSPHERE') +
        starfield() +
        c(26, 84, 35, fill(u('flare'))) +
        c(26, 84, 16, fill(u('sun'))) +
        many(8, (i) =>
          p(
            `M68 ${30 + i * 14}C111 ${30 + i * 14} 126 ${34 + i * 10} 152 ${48 + i * 9}`,
            a(gold, 0.26, 0.8),
          ),
        ) +
        many(6, (i) =>
          p(
            `M${143 - i * 5} 84C${143 - i * 5} ${18 + i * 5} 207 ${21 + i * 5} 300 ${35 + i * 8}M${143 - i * 5} 84C${143 - i * 5} ${150 - i * 5} 207 ${147 - i * 5} 300 ${133 - i * 8}`,
            a(ice, 0.35, 0.85),
          ),
        ) +
        c(177, 84, 13, fill(u('earth'))) +
        g(
          many(5, (i) => marker(76 + i * 12, 60 + i * 11, gold)),
          'class="nx-ob-drift"',
        ) +
        txt(59, 140, 'SOLAR WIND') +
        txt(219, 140, 'MAGNETOTAIL'),
      () =>
        frame('05 / ATMOSPHERIC CHEMISTRY', 'INFRARED ABSORPTION') +
        grid() +
        many(21, (i) =>
          c(25 + ((i * 67) % 270), 29 + ((i * 41) % 111), 0.8 + (i % 3) * 0.6, fill(ice, 0.26)),
        ) +
        many(2, (i) => {
          const y = 81 + i * 6;
          return l(116, y, 150, y, a(ice, 0.85, 1.25)) + l(170, y, 204, y, a(ice, 0.85, 1.25));
        }) +
        c(105, 84, 12, fill('#b56c67')) +
        c(160, 84, 10, fill('#647e97')) +
        c(215, 84, 12, fill('#b56c67')) +
        txt(105, 87, 'O', 'text-anchor="middle"') +
        txt(160, 87, 'C', 'text-anchor="middle"') +
        txt(215, 87, 'O', 'text-anchor="middle"') +
        g(
          p(waveform(53, 4), a(gold, 0.78, 1.1)) + p(waveform(114, 4, 2), a(gold, 0.46, 1.1)),
          'class="nx-ob-pulse"',
        ) +
        txt(19, 38, 'CO₂ / SCHEMATIC'),
      () =>
        frame('06 / OCEAN DYNAMICS', 'CURRENT STREAMLINES') +
        rect(12, 25, 296, 123, fill(u('water'))) +
        many(15, (i) => flow(32 + i * 7, i * 0.7, 12 + (i % 4) * 3)) +
        many(
          6,
          (i) =>
            p(`M${20 + i * 45} ${60 + (i % 2) * 32}q12 -10 22 -4`, a(ice, 0.8, 1)) +
            p(`M${40 + i * 45} ${51 + (i % 2) * 32}l3 5-6 1`, a(ice, 0.8, 1)),
        ) +
        g(
          p(
            'M16 88C90 61 106 106 163 88S247 70 304 82',
            'stroke="#78e1dc" stroke-width="1.4" stroke-dasharray="5 24" fill="none"',
          ),
          'class="nx-ob-flow"',
        ) +
        txt(21, 37, 'ILLUSTRATIVE FLOW'),
      () =>
        frame('07 / HYDROLOGY', 'CATCHMENT') +
        p(
          'M12 139L42 105 68 50 95 83 119 45 148 95 173 72 201 116 238 100 307 139Z',
          fill(u('land')),
        ) +
        p('M68 50L57 74 70 68 81 76Z M119 45L103 77 118 68 133 77Z', fill(ice, 0.85)) +
        many(4, (i) =>
          p(
            `M${56 + i * 5} ${83 + i * 6}Q${115 + i * 7} ${95 + i * 8} ${134 + i * 12} 111`,
            a(ice, 0.4),
          ),
        ) +
        p('M123 68Q137 99 161 103T216 124Q253 125 299 141', a(ice, 0.65, 3)) +
        g(
          p(
            'M123 68Q137 99 161 103T216 124Q253 125 299 141',
            'stroke="#77e6e4" stroke-width="1.5" stroke-dasharray="6 19" fill="none"',
          ),
          'class="nx-ob-flow"',
        ) +
        txt(22, 38, 'HEADWATERS') +
        txt(239, 140, 'OUTLET'),
      () =>
        frame('08 / SEISMOLOGY', 'BODY WAVES') +
        many(4, (i) =>
          c(84, 85, 49 - i * 11, fill(['#28495c', '#6f5657', '#b27e59', '#e0af6c'][i], 0.9)),
        ) +
        many(4, (i) =>
          p(`M${84 - 46 + i * 11} 85Q84 ${32 + i * 12} ${84 + 46 - i * 11} 85`, a(ice, 0.52, 0.65)),
        ) +
        g(c(84, 85, 52, a(gold, 0.6, 0.85)), 'class="nx-ob-pulse"') +
        l(145, 85, 300, 85, a(muted, 0.7)) +
        p(
          'M145 85h14l4-4 4 8 5-13 5 18 5-15 5 7h12l4-6 5 12 5-23 7 35 8-39 7 30 8-17 8 6h34',
          a(ink, 0.9, 1.2),
        ) +
        txt(161, 62, 'P / S ARRIVALS') +
        txt(31, 140, 'EARTH SECTION'),
      () =>
        frame('09 / POWER ENGINEERING', 'THREE-PHASE AC') +
        grid() +
        axis() +
        many(3, (i) =>
          p(waveform(85, 35, (i * 2 * Math.PI) / 3), a([ice, ink, gold][i], 0.88, 1.3)),
        ) +
        g(
          l(160, 29, 160, 143, a('#ffffff', 0.55, 0.75)) + c(160, 85, 2.5, fill('#ffffff')),
          'class="nx-ob-scan"',
        ) +
        txt(30, 36, '120° PHASE SEPARATION') +
        txt(298, 140, 'TIME', 'text-anchor="end"'),
      () =>
        frame('10 / ECONOMIC SYSTEMS', 'FLOW NETWORK') +
        many(5, (i) => rect(35, 40 + i * 20, 14, 10, fill(ice, 0.62))) +
        many(5, (i) => rect(271, 40 + i * 20, 14, 10, fill(ink, 0.62))) +
        many(10, (i) =>
          p(
            `M49 ${45 + (i % 5) * 20}C124 ${45 + (i % 5) * 20} 185 ${45 + ((i * 3) % 5) * 20} 271 ${45 + ((i * 3) % 5) * 20}`,
            a(i % 2 ? ink : ice, 0.32, 1.4 + (i % 3) * 0.6),
          ),
        ) +
        g(
          p(
            'M49 65C124 65 185 105 271 105',
            'stroke="#e8be7c" stroke-width="1.2" stroke-dasharray="5 26" fill="none"',
          ),
          'class="nx-ob-flow"',
        ) +
        txt(24, 139, 'ORIGIN') +
        txt(296, 139, 'DESTINATION', 'text-anchor="end"') +
        txt(160, 34, 'NO REAL TRANSACTION DATA', 'text-anchor="middle"'),
      () =>
        frame('11 / BIOSPHERE', 'LEAF VENATION') +
        p('M73 133C72 49 164 23 247 33C250 102 181 144 73 133Z', fill(u('land'))) +
        `<defs><clipPath id="${id}-leaf">${p('M73 133C72 49 164 23 247 33C250 102 181 144 73 133Z')}</clipPath></defs>` +
        g(
          p('M73 133C134 103 194 73 247 33', a(ink, 0.9, 1.3)) +
            many(7, (i) => {
              const x = 98 + i * 20,
                y = 120 - i * 11;
              return p(
                `M${x} ${y}Q${x - 3} ${y - 25} ${x + 10} ${y - 47}M${x} ${y}Q${x + 26} ${y + 10} ${x + 47} ${y - 3}`,
                a(ink, 0.48, 0.65),
              );
            }) +
            g(
              p(
                'M73 133C134 103 194 73 247 33',
                'stroke="#e8d18c" stroke-width="1.1" stroke-dasharray="4 31" fill="none"',
              ),
              'class="nx-ob-flow"',
            ),
          `clip-path="url(#${id}-leaf)"`,
        ) +
        p('M73 133C72 49 164 23 247 33C250 102 181 144 73 133Z', a(ink, 0.46, 0.7)) +
        txt(20, 38, 'TRANSPORT TISSUE'),
      () =>
        frame('12 / BUILT ENVIRONMENT', 'STRUCTURAL GRID') +
        many(7, (i) => {
          const x = 28 + i * 37,
            h = 20 + ((i * 23) % 64),
            y = 137 - h;
          return (
            p(`M${x} 137V${y}l13 -9 17 7v${h + 2}Z`, fill('#284b63', 0.95)) +
            p(`M${x} ${y}l13 -9 17 7-13 9Z`, fill('#6e9fb0', 0.6)) +
            p(`M${x + 17} ${y + 7}V137`, a(ice, 0.45)) +
            many(Math.floor(h / 9), (j) =>
              l(x + 4, y + 8 + j * 9, x + 12, y + 8 + j * 9, a(ink, 0.6, 0.9)),
            )
          );
        }) +
        l(18, 142, 302, 142, a(ice, 0.55)) +
        g(
          l(40, 144, 280, 144, 'stroke="#e8be7c" stroke-dasharray="9 31" stroke-width="1.3"'),
          'class="nx-ob-flow"',
        ) +
        txt(22, 38, 'INFRASTRUCTURE / SCHEMATIC'),
      () =>
        frame('13 / REMOTE SENSING', 'EARTH OBSERVATION') +
        starfield() +
        globe() +
        e(160, 84, 100, 26, 'transform="rotate(-27 160 84)" ' + a(gold, 0.65, 0.8)) +
        p('M242 48L178 68 205 116Z', fill('#7cd9db', 0.1)) +
        g(
          rect(234, 42, 13, 8, 'rx="1" ' + fill(ice)) +
            rect(217, 43, 14, 6, fill('#3b789d')) +
            rect(250, 43, 14, 6, fill('#3b789d')) +
            l(231, 46, 250, 46, a(ice, 0.9)),
          'class="nx-ob-pulse"',
        ) +
        txt(20, 140, 'GRATICULE / NO LAND BOUNDARIES'),
      () =>
        frame('14 / HUMAN SYSTEMS', 'POPULATION NETWORK') +
        many(8, (i) => {
          const x = 49 + i * 31,
            y = 45 + ((i * 37) % 77);
          return (
            l(x, y, 160, 84, a(ice, 0.22, 0.6)) + c(x, y, 7, a(ink, 0.55)) + c(x, y, 2.1, fill(ink))
          );
        }) +
        c(160, 84, 22, a(gold, 0.5)) +
        c(160, 84, 10, a(gold, 0.8)) +
        g(c(160, 84, 30, a(ice, 0.5, 0.65)), 'class="nx-ob-pulse"') +
        txt(20, 140, 'CONCEPTUAL RELATIONSHIPS'),
      () =>
        frame('15 / SCIENCE AND TECHNOLOGY', 'OPTICAL SIGNAL') +
        grid() +
        p('M25 84H94L120 49H200L226 84H295', a(ice, 0.65, 1)) +
        p('M94 84L120 119H200L226 84', a(ice, 0.65, 1)) +
        rect(119, 49, 81, 70, 'rx="5" fill="#17344a" stroke="#63869b" stroke-width=".7"') +
        many(9, (i) =>
          p(`M125 ${57 + i * 6}Q160 ${51 + i * 7} 194 ${57 + i * 6}`, a(ink, 0.28, 0.75)),
        ) +
        g(
          p(
            'M25 84H94L120 49H200L226 84H295',
            'stroke="#e8be7c" stroke-width="1.8" stroke-dasharray="7 23" fill="none"',
          ),
          'class="nx-ob-flow"',
        ) +
        txt(20, 38, 'SIGNAL PATH') +
        txt(160, 140, 'OPTICAL NETWORK / CONCEPT', 'text-anchor="middle"'),
      () =>
        frame('SPECIAL / AURORA', 'UPPER ATMOSPHERE') +
        starfield() +
        g(
          many(9, (i) =>
            p(
              `M12 ${48 + i * 2}C57 ${12 + i * 2} 86 ${73 + i * 3} 139 ${52 + i * 2}S237 ${8 + i * 3} 308 ${53 + i * 2}L308 ${91 + i * 3}C242 ${41 + i * 4} 196 ${124 + i * 2} 139 ${103 + i * 2}S58 ${63 + i * 3} 12 ${103 + i * 2}Z`,
              fill(u('aurora'), 0.24),
            ),
          ),
          'class="nx-ob-aurora"',
        ) +
        many(44, (i) => {
          const x = 16 + i * 6.6,
            y = 53 + 15 * Math.sin(i * 0.25) + 5 * Math.sin(i * 0.56);
          return p(
            `M${n(x)} ${n(y)}q-2 18 1 ${n(23 + (i % 5) * 4)}`,
            a(i % 4 === 0 ? '#b5f5e1' : ink, 0.13 + (i % 4) * 0.04, 0.55),
          );
        }) +
        p(
          'M12 148L47 125 66 135 106 114 147 138 187 120 226 137 265 117 308 145V149H12Z',
          fill('#071421'),
        ) +
        txt(19, 143, 'EMISSION CURTAIN / SCHEMATIC'),
      () =>
        frame('SPECIAL / ECLIPSE', 'SOLAR CORONA') +
        starfield() +
        c(160, 85, 67, fill(u('halo'), 0.8)) +
        g(
          many(56, (i) => {
            const t = (i * 2 * Math.PI) / 56,
              polar = 0.45 + 0.55 * Math.abs(Math.cos(t - 0.35)),
              r = 40 + (13 + 11 * Math.sin(i * 1.9) ** 2) * polar;
            return p(
              `M${n(160 + 35 * Math.cos(t))} ${n(85 + 35 * Math.sin(t))}Q${n(160 + (r - 2) * Math.cos(t + 0.09))} ${n(85 + (r - 2) * Math.sin(t + 0.09))} ${n(160 + (r + 6) * Math.cos(t + 0.17))} ${n(85 + (r + 6) * Math.sin(t + 0.17))}`,
              a(i % 5 === 0 ? '#e9d9bb' : '#e4edfa', 0.12 + (i % 4) * 0.055, 0.55 + (i % 3) * 0.16),
            );
          }),
          'class="nx-ob-corona"',
        ) +
        c(160, 85, 35, a('#fff4dc', 0.92, 1.4)) +
        c(160, 85, 34.2, fill('#07111b')) +
        txt(20, 140, 'OCCULTED PHOTOSPHERE'),
      () =>
        frame('SPECIAL / METEOR SHOWER', 'RADIANT') +
        starfield(65) +
        many(8, (i) => {
          const t = [0.13, 0.63, 1.92, 2.72, 3.52, 4.46, 5.2, 5.72][i],
            dx = Math.cos(t),
            dy = Math.sin(t),
            start = 24 + ((i * 13) % 34),
            len = 18 + ((i * 7) % 19),
            x = 160 + start * dx,
            y = 84 + start * dy;
          return g(
            l(x, y, x + len * dx, y + len * dy, a(ice, 0.28, 0.55)) +
              l(
                x + len * dx * 0.45,
                y + len * dy * 0.45,
                x + len * dx,
                y + len * dy,
                a('#d5edff', 0.9, 1.1),
              ) +
              c(x + len * dx, y + len * dy, 0.8, fill('#f1f8ff')),
            `class="nx-ob-meteor-streak" style="--nx-meteor-delay:${n(i * -0.81)}s;--nx-meteor-x:${n(dx * 12)}px;--nx-meteor-y:${n(dy * 12)}px"`,
          );
        }) +
        c(160, 84, 2, a(gold, 0.38)) +
        txt(160, 95, 'RADIANT', 'text-anchor="middle"') +
        txt(20, 140, 'APPARENT TRAJECTORIES'),
      () =>
        frame('SPECIAL / STELLAR EVOLUTION', 'SUPERNOVA REMNANT') +
        starfield() +
        c(160, 84, 60, fill(u('flare'), 0.45)) +
        g(
          many(42, (i) => {
            const t = (i * 2 * Math.PI) / 42,
              r = 23 + 11 * Math.sin(t * 3 + 0.9) ** 2 + 5 * Math.cos(t * 5),
              w = 9 + (i % 5) * 2;
            return p(
              `M${n(160 + r * Math.cos(t))} ${n(84 + r * Math.sin(t))}Q${n(160 + (r + w) * Math.cos(t + 0.32))} ${n(84 + (r + w) * Math.sin(t + 0.32))} ${n(160 + (r + w + 8) * Math.cos(t + 0.11))} ${n(84 + (r + w + 8) * Math.sin(t + 0.11))}`,
              a(
                [gold, '#b19ddc', ice, '#df9c8b'][i % 4],
                0.22 + (i % 5) * 0.09,
                0.55 + (i % 4) * 0.25,
              ),
            );
          }) +
            many(35, (i) => {
              const t = i * 2.39996,
                r = 16 + (i % 13) * 3;
              return c(
                160 + r * Math.cos(t),
                84 + r * Math.sin(t),
                0.45 + (i % 3) * 0.22,
                fill(i % 2 ? gold : ice, 0.43),
              );
            }),
          'class="nx-ob-remnant"',
        ) +
        txt(20, 140, 'EXPANDING EJECTA / CONCEPT'),
      () =>
        frame('SPECIAL / NEXUS', 'OBSERVATION NETWORK') +
        starfield() +
        globe() +
        many(9, (i) => {
          const t = (i * Math.PI * 2) / 9,
            x = 160 + 99 * Math.cos(t),
            y = 84 + 56 * Math.sin(t);
          return (
            l(x, y, 160 + 30 * Math.cos(t), 84 + 30 * Math.sin(t), a(ice, 0.25)) +
            marker(x, y, i % 3 === 0 ? gold : ink)
          );
        }) +
        e(160, 84, 101, 27, 'transform="rotate(-25 160 84)" ' + a(gold, 0.48, 0.75)) +
        e(160, 84, 91, 23, 'transform="rotate(28 160 84)" ' + a(ice, 0.38, 0.75)) +
        g(
          e(
            160,
            84,
            101,
            27,
            'transform="rotate(-25 160 84)" stroke="#f3ce93" stroke-width="1.4" stroke-dasharray="9 45" fill="none"',
          ),
          'class="nx-ob-flow"',
        ) +
        g(
          e(
            160,
            84,
            91,
            23,
            'transform="rotate(28 160 84)" stroke="#8edbdf" stroke-width="1.4" stroke-dasharray="4 34" fill="none"',
          ),
          'class="nx-ob-network"',
        ) +
        txt(20, 140, 'MULTI-DOMAIN OBSERVATION'),
    ];
    const [chrome, body] = scenes[index]().split('<!--nx-scene-content-->');
    return (
      defs +
      chrome +
      `<defs><clipPath id="${id}-panel">${rect(12, 24, 296, 125)}</clipPath></defs>` +
      g(body, `clip-path="url(#${id}-panel)"`)
    );
  }
  const rows = [
    [
      'WX',
      '地上気象',
      'CLOUD & PRECIPITATION',
      '79cce5',
      () => scienceScene(0, 'nxscene' + ++sceneSerial),
    ],
    [
      'UP CLM',
      '高層気象・大気循環',
      'JET STREAM',
      '91c7ff',
      () => scienceScene(1, 'nxscene' + ++sceneSerial),
    ],
    [
      'AST',
      '天文・暦',
      'PLANETARY ORBITS',
      'a6baff',
      () => scienceScene(2, 'nxscene' + ++sceneSerial),
    ],
    ['SW', '宇宙天気', 'SOLAR WIND', 'ffc17a', () => scienceScene(3, 'nxscene' + ++sceneSerial)],
    [
      'AIR GHG',
      '大気環境・温室効果ガス',
      'ATMOSPHERIC PARTICLES',
      'a8d8ad',
      () => scienceScene(4, 'nxscene' + ++sceneSerial),
    ],
    ['SEA', '海洋', 'OCEAN CURRENTS', '6cdbe5', () => scienceScene(5, 'nxscene' + ++sceneSerial)],
    [
      'RIV WAT',
      '河川・水資源',
      'WATER CYCLE',
      '78d4ef',
      () => scienceScene(6, 'nxscene' + ++sceneSerial),
    ],
    [
      'EQ',
      '地震・地球科学',
      'SEISMIC WAVES',
      'efba92',
      () => scienceScene(7, 'nxscene' + ++sceneSerial),
    ],
    [
      'PWR SOL WND',
      '電力・日射・風況',
      'ENERGY SYSTEMS',
      'e7d58a',
      () => scienceScene(8, 'nxscene' + ++sceneSerial),
    ],
    [
      'FIN TRD',
      '経済・金融・貿易',
      'GLOBAL MARKETS',
      'a0e4b0',
      () => scienceScene(9, 'nxscene' + ++sceneSerial),
    ],
    [
      'BIO AGR SOIL',
      '季節・生物・農林業・土壌',
      'BIOSPHERE',
      'b6d68e',
      () => scienceScene(10, 'nxscene' + ++sceneSerial),
    ],
    [
      'IND URB',
      '産業・交通・都市',
      'INFRASTRUCTURE',
      '9cc5da',
      () => scienceScene(11, 'nxscene' + ++sceneSerial),
    ],
    [
      'GLB ENV RES',
      '全球観測・環境保全・天然資源',
      'EARTH OBSERVATION',
      '7cdec9',
      () => scienceScene(12, 'nxscene' + ++sceneSerial),
    ],
    [
      'SOC LAB EDU',
      '社会・公衆衛生・労働・教育',
      'HUMAN SYSTEMS',
      'c2b6ed',
      () => scienceScene(13, 'nxscene' + ++sceneSerial),
    ],
    [
      'SCI ICT',
      '科学技術・知的財産・通信',
      'SCIENCE NETWORK',
      '92d1ef',
      () => scienceScene(14, 'nxscene' + ++sceneSerial),
    ],
    [
      'RARE',
      'オーロラ',
      'AURORA OBSERVATORY',
      '9bf5c0',
      () => scienceScene(15, 'nxscene' + ++sceneSerial),
    ],
    [
      'RARE',
      '皆既日食',
      'TOTAL SOLAR ECLIPSE',
      'ffd7a0',
      () => scienceScene(16, 'nxscene' + ++sceneSerial),
    ],
    [
      'RARE',
      '流星群',
      'METEOR SHOWER',
      'c4e1ff',
      () => scienceScene(17, 'nxscene' + ++sceneSerial),
    ],
    ['RARE', '超新星', 'SUPERNOVA', 'ff9ebf', () => scienceScene(18, 'nxscene' + ++sceneSerial)],
    [
      'RARE',
      'NEXUS全観測網',
      'NEXUS GRAND CONVERGENCE',
      'e9d598',
      () => scienceScene(19, 'nxscene' + ++sceneSerial),
    ],
  ];
  // Append IDs 20–104; unified IDs 0–99 remain fixed. Unreleased child IDs remapped.
  const extraThemes = [
    [
      'SCI',
      '黒体放射',
      'BLACKBODY SPECTRUM',
      'ffbd82',
      '高温の黒体ほど分光放射のピーク波長は短くなります。',
      '図はプランク分布の相対形状であり、測定値ではありません。',
    ],
    [
      'SCI',
      '光の干渉',
      'DOUBLE-SLIT INTERFERENCE',
      '9fd8ff',
      '二つのコヒーレントな光波は光路差によって強め合いと弱め合いを生じます。',
      '明暗の間隔は波長、スリット間隔、観測距離に依存します。',
    ],
    [
      'SCI',
      '偏光',
      'LINEAR POLARIZATION',
      'a5e5e5',
      '直線偏光では電場が一定方向に振動します。',
      '理想偏光子を通過する直線偏光の強度はマリュスの法則に従います。',
    ],
    [
      'SCI',
      '磁力線',
      'MAGNETIC DIPOLE',
      '8ad8ff',
      '磁力線は磁場の方向を示し、孤立した始点・終点を持ちません。',
      '描画する線の本数自体は測定値ではありません。',
    ],
    [
      'PWR',
      '変圧器',
      'TRANSFORMER INDUCTION',
      'e8c780',
      '共通磁束の変化によって二次巻線に起電力が生じます。',
      '理想変圧器の電圧比は巻数比に等しく、実機では損失が生じます。',
    ],
    [
      'SCI',
      'フーリエ合成',
      'FOURIER SYNTHESIS',
      'c7b8ff',
      '周期波形は基本周波数とその整数倍の成分に分解できます。',
      '方形波の有限項近似では不連続点付近にギブズ現象が現れます。',
    ],
    [
      'SCI',
      'カルマン渦列',
      'VORTEX SHEDDING',
      '79e0d3',
      '条件によって円柱後方から交互に渦が放出されます。',
      '渦放出周波数は流速や代表長さなどに依存します。',
    ],
    [
      'UP CLM',
      'ロスビー波',
      'ROSSBY WAVES',
      'b4ceff',
      'ロスビー波は惑星の回転に伴う渦度の緯度変化と関係します。',
      '蛇行する流れの概念図であり、実際の気圧配置ではありません。',
    ],
    [
      'WX',
      '台風の鉛直構造',
      'TROPICAL CYCLONE',
      'a8e5ff',
      '発達した熱帯低気圧の眼壁では強い上昇流が生じます。',
      '低層流入・眼壁上昇・上層流出の模式断面です。',
    ],
    [
      'SEA',
      '海洋深層循環',
      'OVERTURNING CIRCULATION',
      '75d9e0',
      '海水の密度は温度と塩分などに依存し、海洋循環と関係します。',
      '深層循環には風や混合も関与し、固定された一本の流路ではありません。',
    ],
    [
      'EQ',
      'P波・S波',
      'P AND S WAVES',
      'f3b68c',
      'P波は縦波、S波は横波です。',
      '一般に固体中ではP波が先に伝わり、液体はせん断S波を伝えません。',
    ],
    [
      'SCI ICT',
      '衛星測位',
      'SATELLITE NAVIGATION',
      '91d4f0',
      '衛星測位では信号の伝播時間などから疑似距離を求めます。',
      '一般的な三次元位置と受信機時計のずれの推定には少なくとも四衛星が必要です。',
    ],
    [
      'SCI ICT',
      '電波伝搬',
      'RADIO PROPAGATION',
      '8edce9',
      '電波は媒質の境界で反射や屈折を生じることがあります。',
      '複数経路の波は位相差によって受信強度を変化させます。',
    ],
    [
      'SCI',
      '回折格子と分光',
      'DIFFRACTION SPECTROSCOPY',
      'e0b8ff',
      '回折格子では波長によって回折角が異なります。',
      '分光器は光の波長別情報を取得する装置です。',
    ],
    [
      'PWR',
      '三相交流',
      'ROTATING MAGNETIC FIELD',
      '9ee4bc',
      '対称三相交流の各相は120度ずつ位相が異なります。',
      '適切に配置された三相巻線では合成磁界が回転します。',
    ],
    [
      'RARE',
      '重力レンズ',
      'GRAVITATIONAL LENS',
      'dfc3ff',
      '質量による時空の曲がりは背景天体の光の経路に影響します。',
      'ほぼ一直線に並ぶ場合、像がリング状に見えることがあります。',
    ],
    [
      'RARE',
      '土星の環',
      'SATURN RING SYSTEM',
      'f4d19a',
      '土星の環は主に氷粒子などからなる多数の粒子の集まりです。',
      '環は固い一枚板ではありません。',
    ],
    [
      'RARE',
      'パルサー',
      'PULSAR BEACON',
      'b5d5ff',
      'パルサーは回転する中性子星からの放射が周期的に観測される天体です。',
      '放射ビームが観測者の方向を通過するとパルスとして見えます。',
    ],
    [
      'RARE',
      '太陽フレア',
      'SOLAR RECONNECTION',
      'ffb27f',
      '磁気再結合では磁場の結びつきが変わり、磁気エネルギーが変換されます。',
      '太陽フレアには磁気エネルギーの急速な解放が関与します。',
    ],
    [
      'RARE',
      '時空の曲率',
      'SPACETIME CURVATURE',
      'b6e4ff',
      '一般相対論では質量やエネルギーと時空の曲率が関係します。',
      '曲面は空間の曲がりを説明する比喩で、四次元時空そのものではありません。',
    ],
  ];
  extraThemes.push(
    ...[
      [
        'SCI',
        'ドップラー効果',
        'DOPPLER SHIFT',
        '9bdaf2',
        '波源と観測者の相対運動によって観測周波数が変化します。',
        '音波では接近する波源の前方で波面間隔が短くなります。',
      ],
      [
        'SCI',
        '共振',
        'RESONANCE RESPONSE',
        'efc184',
        '減衰を伴う振動系では駆動周波数によって応答振幅が変化します。',
        '弱い減衰では固有振動数付近で大きな応答が生じます。',
      ],
      [
        'SCI',
        '熱伝導',
        'THERMAL DIFFUSION',
        'f4ad86',
        '熱伝導は温度勾配に伴う熱輸送です。',
        '一次元定常熱伝導では熱伝導率が一定なら熱流束は温度勾配に比例します。',
      ],
      [
        'SCI',
        'ブラウン運動',
        'BROWNIAN MOTION',
        'b5d8f0',
        '流体中の微粒子は周囲の分子の熱運動により不規則に動きます。',
        '図の軌跡は説明用で、測定された粒子の運動ではありません。',
      ],
      [
        'SCI',
        '半導体PN接合',
        'SEMICONDUCTOR JUNCTION',
        'b8d4fc',
        'PN接合ではキャリアの拡散によって空乏層と内部電場が形成されます。',
        '順方向バイアスは一般に接合の障壁を低下させます。',
      ],
      [
        'PWR',
        '整流回路',
        'FULL-WAVE RECTIFICATION',
        'd9cc91',
        '全波整流では交流の両半周期を同じ極性の出力に変換します。',
        '理想的な全波整流出力の脈動周波数は入力周波数の二倍です。',
      ],
      [
        'WX',
        '断熱膨張と雲',
        'ADIABATIC ASCENT',
        'a8dce9',
        '上昇する空気塊は周囲の気圧低下に伴って膨張し、断熱的なら冷却します。',
        '飽和に達した後は凝結が生じ得ます。',
      ],
      [
        'SEA',
        '表面重力波',
        'SURFACE GRAVITY WAVES',
        '79d9e5',
        '水面の変位に対して重力が復元力として働く波があります。',
        '小振幅の深水波では流体粒子の軌道半径は深さとともに減少します。',
      ],
      [
        'SCI',
        '結晶格子と回折',
        'CRYSTAL DIFFRACTION',
        'c5bdf6',
        '結晶の周期構造によって散乱波が特定の方向で強め合います。',
        'ブラッグ条件は面間隔、波長、入射角の関係を表します。',
      ],
      [
        'SCI',
        '質量分析',
        'MASS SPECTROMETRY',
        'a6e2ca',
        '磁場型質量分析ではイオンの軌道が運動量と電荷に依存します。',
        '同じ速度と電荷なら質量の大きいイオンほど曲率半径が大きくなります。',
      ],
    ],
  );
  extraThemes.push(
    ...[
      [
        'SCI',
        'ファラデーの電磁誘導',
        'FARADAY INDUCTION',
        '8bdce5',
        '閉回路に鎖交する磁束が時間変化すると誘導起電力が生じます。',
        'レンツの法則により誘導電流の磁場は磁束の変化を妨げる向きになります。',
      ],
      [
        'SCI',
        'コンデンサの充放電',
        'RC TRANSIENT',
        'f1cd89',
        '直流電圧を抵抗経由でコンデンサに加えると、電圧は時定数RCで指数関数的に変化します。',
        '理想的なRC充電では一時定数後の電圧は最終値の約63.2%です。',
      ],
      [
        'SCI',
        '電気双極子',
        'ELECTRIC DIPOLE',
        'b8d5ff',
        '等しい大きさで符号が反対の二つの電荷は電気双極子を構成します。',
        '静電場の電気力線は正電荷から負電荷へ向かい、等電位線と直交します。',
      ],
      [
        'SCI',
        '全反射と光ファイバー',
        'TOTAL INTERNAL REFLECTION',
        '86e0d2',
        '屈折率の高い媒質から低い媒質に向かう光は、入射角が臨界角を超えると全反射します。',
        '光ファイバーの導波はコアとクラッドの屈折率差に関係します。',
      ],
      [
        'SCI',
        '光電効果',
        'PHOTOELECTRIC EFFECT',
        'e5b8ff',
        '金属などの表面から光照射によって電子が放出される現象です。',
        '単光子過程では光子エネルギーが仕事関数を超えた分が電子の最大運動エネルギーになります。',
      ],
      [
        'SCI',
        '応力とひずみ',
        'STRESS STRAIN',
        'd7c1a1',
        '単軸引張における応力とひずみは、弾性域の一部で比例関係を示します。',
        '降伏後には塑性変形が生じ得ます。図は特定材料の試験結果ではありません。',
      ],
      [
        'SCI',
        '梁の曲げ',
        'BEAM BENDING',
        'a1d4f2',
        '小変形・線形弾性の梁では曲げモーメントと曲率は曲げ剛性EIで関係づけられます。',
        '単純支持梁の中央集中荷重では中央たわみが最大です。',
      ],
      [
        'SCI',
        'カルノーサイクル',
        'CARNOT CYCLE',
        'f1aa8c',
        '理想カルノーサイクルは二つの等温過程と二つの可逆断熱過程からなります。',
        '高温熱源TH・低温熱源TCの絶対温度に対し、可逆熱機関の効率は1−TC/THです。',
      ],
      [
        'SCI',
        '干渉計測',
        'MICHELSON INTERFEROMETER',
        'a9cef7',
        'マイケルソン干渉計は分割した光を再結合して光路差の変化を検出します。',
        '鏡を波長の半分だけ移動させると、往復光路長が一波長変わります。',
      ],
      [
        'SCI',
        '核磁気共鳴',
        'NUCLEAR MAGNETIC RESONANCE',
        'c2b9f0',
        '外部磁場中で磁気モーメントを持つ原子核はラーモア周波数で歳差運動します。',
        '共鳴周波数は磁場の大きさと核種の磁気回転比に依存します。',
      ],
    ],
  );
  extraThemes.push(
    ...[
      [
        'SCI',
        'LC振動回路',
        'LC OSCILLATION',
        '8ed8e7',
        '理想LC回路では電場と磁場に蓄えられたエネルギーが周期的に交換されます。',
        '固有角周波数は1/√(LC)です。抵抗があると振動は減衰します。',
      ],
      [
        'SCI',
        'RLC回路の減衰',
        'RLC DAMPING',
        'c6bdf4',
        '直列RLC回路の自由応答は抵抗によって不足減衰・臨界減衰・過減衰に分かれます。',
        '臨界減衰の条件はR=2√(L/C)です。',
      ],
      [
        'SCI',
        'ホール効果',
        'HALL EFFECT',
        '9acdf5',
        '磁場中を流れる電荷にローレンツ力が働き、電流と磁場に垂直な電圧が生じます。',
        '単一キャリア近似ではホール電圧の符号からキャリアの符号を推定できます。',
      ],
      [
        'SCI ICT',
        'アンテナ放射',
        'DIPOLE RADIATION',
        'a3e4cf',
        '理想的な微小電気双極子の遠方放射強度は軸に対する角度の正弦の二乗に比例します。',
        '放射パターンは三次元形状の断面として示しています。',
      ],
      [
        'SCI',
        '光の屈折',
        'SNELL REFRACTION',
        'b8d4ff',
        '屈折率の異なる媒質の境界ではスネルの法則が成り立ちます。',
        '屈折角と入射角は境界面の法線から測ります。',
      ],
      [
        'SCI',
        'レンズの結像',
        'THIN LENS IMAGING',
        'e5c69c',
        '薄い凸レンズでは物体距離と像距離が焦点距離によって関係づけられます。',
        '物体が焦点より遠い場合、反対側に倒立実像が生じます。',
      ],
      [
        'SCI',
        '半導体のバンド構造',
        'ENERGY BAND GAP',
        'b7c2ff',
        '半導体では価電子帯と伝導帯の間に禁制帯があります。',
        '熱や光などによって電子が伝導帯に励起され、価電子帯に正孔が残る場合があります。',
      ],
      [
        'SCI',
        '電解質のイオン移動',
        'ION MIGRATION',
        '9be0d2',
        '電解質中ではイオンが電荷を運びます。',
        '電場中の陽イオンと陰イオンは互いに反対方向へ移動します。',
      ],
      [
        'SCI',
        '拡散方程式',
        'DIFFUSION PROFILE',
        '9ac9f5',
        '単純な一次元拡散では濃度分布が時間とともに広がります。',
        '一定拡散係数の無限領域で点源から広がる分布はガウス型になります。',
      ],
      [
        'SCI',
        '流体の連続の式',
        'FLOW CONTINUITY',
        '7fded8',
        '定常非圧縮流の流量は流路断面積と断面平均流速の積です。',
        '同じ流量なら狭い断面で平均流速が大きくなります。',
      ],
      [
        'SCI',
        '層流の速度分布',
        'POISEUILLE FLOW',
        'a6d6eb',
        '円管内の十分発達したニュートン流体の定常層流では軸方向速度は放物線分布になります。',
        '壁面で速度はゼロ、中心軸で最大です。',
      ],
      [
        'WX',
        'コリオリ効果',
        'CORIOLIS DEFLECTION',
        '9bcaf0',
        '回転座標系では運動する物体に見かけのコリオリ加速度が現れます。',
        '北半球の水平運動では進行方向の右側へ偏向する成分があります。',
      ],
      [
        'EQ',
        'プレートの沈み込み',
        'PLATE SUBDUCTION',
        'eeb591',
        '収束境界では海洋プレートが別のプレートの下に沈み込む場合があります。',
        '沈み込むプレート周辺では地震や火山活動が生じ得ます。',
      ],
      [
        'SCI',
        'ばねと単振動',
        'SIMPLE HARMONIC MOTION',
        'e3c68e',
        '理想ばねの復元力は変位に比例し、向きは変位と逆です。',
        '摩擦のない質点ばね系の固有角周波数は√(k/m)です。',
      ],
      [
        'SCI',
        'フィードバック制御',
        'CLOSED LOOP CONTROL',
        'a2dfb7',
        '負帰還制御では目標値と出力の差を用いて制御入力を調整します。',
        '安定性や応答速度はプラントと制御器の動特性に依存します。',
      ],
    ],
  );
  extraThemes.push(
    ...[
      [
        'AST',
        '渦巻銀河',
        'SPIRAL GALAXY',
        'c6baf5',
        '渦巻銀河には恒星・ガス・塵などが含まれ、渦巻腕は星形成領域と関係する場合があります。',
        '図の回転は銀河の構造を示す演出で、実際の恒星の運動や回転速度を再現するものではありません。',
      ],
      [
        'AST SW',
        '彗星の尾',
        'COMET TAILS',
        'a8d8f7',
        '彗星のイオン尾は主に太陽風の影響で反太陽方向へ伸びます。',
        '塵の尾は太陽放射圧や粒子の軌道運動の影響を受け、一般に湾曲します。',
      ],
      [
        'AST',
        '月の満ち欠け',
        'LUNAR PHASES',
        'e4d9bc',
        '月の満ち欠けは太陽に照らされた半球の見える割合の変化によります。',
        '図は北半球での代表的な見え方を模式化したもので、地球の影による月食とは別です。',
      ],
      [
        'WX SCI',
        '虹の光学',
        'RAINBOW OPTICS',
        'c9e1f3',
        '主虹は水滴への入射・一回の内部反射・出射によって生じます。',
        '水の屈折率は波長によって異なり、主虹では赤が外側、紫が内側に見えます。',
      ],
      [
        'WX',
        '雪の結晶',
        'HEXAGONAL ICE',
        'a8e6ff',
        '通常の氷Ihの結晶構造は六方晶系です。',
        '雪結晶の成長形状は温度や過飽和度などに依存し、必ず樹枝状になるわけではありません。',
      ],
      [
        'BIO',
        'DNAの二重らせん',
        'DNA DOUBLE HELIX',
        '91e1c6',
        'DNAの二本の鎖は互いに逆平行で、相補的な塩基対によって結び付いています。',
        '図は二重らせんの模式図で、特定の塩基配列や原子配置を表していません。',
      ],
      [
        'SCI',
        '熱対流',
        'THERMAL CONVECTION',
        'efbc98',
        '加熱による密度差は重力場で浮力を生じ、条件によって対流を引き起こします。',
        '対流の発生には温度差、流体物性、層の厚さなどが関係します。',
      ],
      [
        'PWR WAT',
        '水力タービン',
        'HYDRAULIC TURBINE',
        '7dd8ec',
        '水車は水の持つエネルギーを回転軸の機械エネルギーに変換します。',
        '水力発電の出力は流量、有効落差、効率に依存し、図は概念的なランナー断面です。',
      ],
      [
        'SCI',
        '定在波',
        'STANDING WAVES',
        'c4baff',
        '同じ周波数と振幅の逆向きの波が重なると定在波を形成できます。',
        '両端固定弦の固有振動では節の位置は変化せず、腹の振幅が大きくなります。',
      ],
      [
        'AST',
        '系外惑星のトランジット',
        'EXOPLANET TRANSIT',
        'b5c8ed',
        '惑星が恒星の手前を通過すると、観測される恒星の光量が低下することがあります。',
        '一様な恒星面を仮定した小さな惑星では、減光の深さはおおむね半径比の二乗です。',
      ],
      [
        'AST',
        '恒星の年周視差',
        'STELLAR PARALLAX',
        'c4b3f3',
        '地球の公転に伴い、近い恒星の見かけの方向が遠方の恒星に対して変化します。',
        '年周視差が1秒角の恒星までの距離は1パーセクです。図では角度を誇張しています。',
      ],
      [
        'UP CLM AIR',
        '気温の逆転層',
        'TEMPERATURE INVERSION',
        '9ed6e5',
        '気温が高度とともに上昇する層を気温逆転層と呼びます。',
        '地表付近の安定した成層は鉛直混合を弱め、条件によって汚染物質の滞留を助長します。',
      ],
      [
        'SEA AST',
        '月と潮汐',
        'LUNAR TIDES',
        '8dcfdc',
        '月による重力の空間的な差は潮汐を生じさせます。',
        '実際の潮位は海岸形状、水深、海洋の力学、太陽の作用などにも依存し、単純な二つの膨らみとは異なります。',
      ],
      [
        'RIV WAT',
        '跳水現象',
        'HYDRAULIC JUMP',
        '79d9ed',
        '開水路の射流が常流へ移行する際に水深が急増する現象を跳水と呼びます。',
        '跳水には強い乱れとエネルギー散逸が伴い、減勢工などに利用されます。',
      ],
      [
        'SCI',
        'ヒートポンプ',
        'HEAT PUMP CYCLE',
        'e8ba91',
        '蒸気圧縮式ヒートポンプは圧縮機への仕事によって低温側から高温側へ熱を移動させます。',
        '代表的なサイクルは蒸発、圧縮、凝縮、膨張の四過程からなります。',
      ],
      [
        'IND SCI',
        'トラス構造',
        'TRUSS LOAD PATH',
        'b9cde6',
        '理想的なピン接合トラスでは部材に軸方向の引張力または圧縮力が作用します。',
        '部材力は支持条件、荷重位置、形状に依存します。図は構造解析の結果ではありません。',
      ],
      [
        'SCI PWR',
        'ホイートストンブリッジ',
        'WHEATSTONE BRIDGE',
        'd9ca92',
        '四つの抵抗からなるブリッジ回路は抵抗の比較測定に利用されます。',
        '理想的な平衡条件では二つの分圧点の電位が等しくなり、検出器に電流が流れません。',
      ],
      [
        'PWR SOL',
        '太陽電池の光起電力',
        'PHOTOVOLTAIC CELL',
        'f3c789',
        '半導体が光を吸収すると電子・正孔対が生成され得ます。',
        '接合などの内部電場による電荷分離と外部回路への取り出しによって電力を得られます。',
      ],
      [
        'BIO SCI',
        '神経の活動電位',
        'ACTION POTENTIAL',
        'c9b8ed',
        '多くの神経細胞では電位依存性イオンチャネルの開閉により活動電位が生じます。',
        '活動電位は脱分極と再分極を伴います。模式波形は特定の細胞の測定値ではありません。',
      ],
      [
        'SCI',
        '渦電流',
        'EDDY CURRENTS',
        '9cdef1',
        '時間変化する磁束が導体を貫くと、導体内部に渦状の誘導電流が生じ得ます。',
        '渦電流は導体の発熱や電磁ブレーキに関係します。図は電流経路の模式表現です。',
      ],
      [
        'SCI',
        '単振り子',
        'SIMPLE PENDULUM',
        'e6c48e',
        '小振幅の単振り子の周期は糸の長さと重力加速度で決まります。',
        '空気抵抗などを無視した小角近似では周期は2π√(l/g)です。',
      ],
      [
        'SCI',
        '静水圧',
        'HYDROSTATIC PRESSURE',
        '85cdee',
        '一定密度の静止液体では圧力は深さに比例して増加します。',
        '自由表面からの深さhにおけるゲージ圧はρghです。',
      ],
      [
        'SCI',
        '向流熱交換器',
        'COUNTERFLOW HEAT EXCHANGER',
        'f0b99a',
        '向流式熱交換器では高温流体と低温流体が逆方向へ流れ、温度差により壁を介して熱が移動します。',
        '熱は高温側から低温側へ移動します。温度分布は流量や熱容量などに依存し、図は流れと熱移動の模式図です。',
      ],
      [
        'PWR',
        '降圧チョッパ',
        'BUCK CONVERTER',
        'a6dfbd',
        '降圧形DC-DCコンバータはスイッチングとインダクタなどによって直流電圧を変換します。',
        '理想的な連続導通モードの定常状態では出力電圧は入力電圧とデューティ比の積です。',
      ],
      [
        'SCI',
        'うなり',
        'ACOUSTIC BEATS',
        'c5b9f0',
        '周波数がわずかに異なる二つの正弦波を重ねると振幅が周期的に変化します。',
        'うなりの周波数は二つの周波数の差の絶対値です。',
      ],
    ],
  );
  extraThemes.push(
    ...[
      [
        'SCI WAT',
        'ベンチュリ効果',
        'VENTURI FLOW',
        '90d9e6',
        '定常で非圧縮の流れでは、流路断面が狭い場所ほど平均流速が大きくなります。',
        '水平な理想流れでは流速の増加に伴い静圧が低下します。実際の管路には損失があります。',
      ],
      [
        'SCI WAT',
        '毛細管現象',
        'CAPILLARY RISE',
        '91dfce',
        'ぬれやすい細管では表面張力により液面が上昇します。',
        '円管の静的な上昇高さは、接触角などが一定なら管半径に反比例します。',
      ],
      [
        'SCI PWR',
        'ゼーベック効果',
        'SEEBECK EFFECT',
        'e2c3a2',
        '異なる導体や半導体を組み合わせ、接合部に温度差を設けると熱起電力が生じます。',
        '熱起電力の大きさは材料のゼーベック係数の差と温度差に関係します。',
      ],
      [
        'SCI IND',
        'オイラー座屈',
        'EULER BUCKLING',
        'a9c9ec',
        '細長い柱は軸方向圧縮力によって横方向に不安定になることがあります。',
        '理想的な両端ピン支持柱の弾性座屈荷重はπ²EI/L²です。図は変形を誇張しています。',
      ],
      [
        'SCI',
        '蛍光発光',
        'FLUORESCENCE',
        'd7b9f8',
        '蛍光では物質が光を吸収して励起され、光を放出して低いエネルギー状態に移ります。',
        '多くの蛍光では緩和により放出光の波長が励起光より長くなります。',
      ],
    ],
  );
  function extraScene(k, id) {
    const n = (x) => Number(x.toFixed(2));
    const many = (q, f) => Array.from({ length: q }, (_, i) => f(i)).join('');
    const C = '#8ce3df',
      B = '#9cc9ff',
      G = '#edc487',
      P = '#d0b8f4',
      R = '#fa9c8d',
      D = '#35586f';
    const path = (d, s = C, w = 1.2, a = '') =>
      `<path d="${d}" stroke="${s}" stroke-width="${w}" fill="none" ${a}/>`;
    const circ = (x, y, r, f = 'none', s = C, a = '') =>
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" stroke="${s}" ${a}/>`;
    const ell = (x, y, rx, ry, s, a = '') =>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${s}" ${a}/>`;
    const rect = (x, y, w, h, f, s = D) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}"/>`;
    const label = (x, y, t) =>
      `<text x="${x}" y="${y}" fill="#c4d8e3" font-size="7" stroke="none" letter-spacing=".4">${t}</text>`;
    const group = (s, c) => `<g class="${c}">${s}</g>`;
    const dash = 'stroke-dasharray="5 8"';
    const flow = (d, s = C) => group(path(d, s, 1.6, dash), 'nx-ob-flow');
    const pulse = (s) => group(s, 'nx-ob-pulse');
    const curve = (f, x = 28, w = 264, q = 80) =>
      many(q + 1, (i) => `${i ? 'L' : 'M'}${n(x + (w * i) / q)} ${n(f(i / q))}`);
    const grid =
      path('M20 145H300 M20 25V145', D, 0.7) +
      many(7, (i) => path(`M${40 + i * 40} 26V145`, D, 0.4)) +
      many(4, (i) => path(`M20 ${40 + i * 30}H300`, D, 0.4));
    const sine = (phase, y, a, cycles, x = 28, w = 264) =>
      curve((t) => y + a * Math.sin(2 * Math.PI * cycles * t + phase), x, w);
    const gauss = (x) => Math.exp(-x * x);
    let s = '';
    switch (k) {
      case 0: {
        const vals = [1, 1.25, 1.5].map((T) =>
          Array.from({ length: 81 }, (_, i) => {
            const x = 0.25 + (3 * i) / 80;
            return 1 / (x ** 5 * Math.expm1(4 / (x * T)));
          }),
        );
        const max = Math.max(...vals.flat());
        s =
          grid +
          vals
            .map((v, i) =>
              path(
                curve((t) => 140 - (108 * v[Math.round(t * 80)]) / max),
                [R, G, B][i],
                1.8,
              ),
            )
            .join('') +
          label(25, 19, 'PLANCK SPECTRUM / RELATIVE') +
          label(244, 158, 'WAVELENGTH') +
          pulse(circ(54, 38, 3, B, 'none'));
        break;
      }
      case 1:
        s =
          path('M90 24V64M90 76V96M90 108V148', D, 3) +
          many(7, (i) => {
            const r = 12 + i * 20;
            return path(
              `M90 ${70 - r}A${r} ${r} 0 0 1 90 ${70 + r}M90 ${102 - r}A${r} ${r} 0 0 1 90 ${102 + r}`,
              i % 2 ? B : C,
              0.7,
              'opacity=".65"',
            );
          }) +
          many(9, (i) => path(`M280 ${38 + i * 12}h17`, i % 2 ? D : G, i % 2 ? 1 : 5)) +
          flow('M25 86H80', G) +
          label(65, 18, 'TWO SLITS') +
          label(250, 18, 'FRINGES');
        break;
      case 2:
        s =
          path('M20 86H300', D, 0.9, dash) +
          path(sine(0, 86, 24, 3, 25, 117), C, 1.6) +
          path(sine(1, 86, 13, 3, 25, 117), B, 0.9) +
          ell(160, 86, 17, 54, G, 'stroke-width="2"') +
          many(7, (i) => path(`M${151 + i * 3} 48V124`, G, 0.6)) +
          path(sine(0, 86, 16, 3, 181, 112), C, 1.8) +
          flow('M183 86H295') +
          label(134, 22, 'POLARIZER');
        break;
      case 3:
        s =
          rect(140, 66, 20, 40, '#a85b69', R) +
          rect(160, 66, 20, 40, '#41678d', B) +
          label(146, 89, 'N') +
          label(166, 89, 'S') +
          many(6, (i) => {
            const y = 18 + i * 8;
            return path(
              `M140 80C${45 - i * 3} ${y} ${275 + i * 3} ${y} 180 80M140 92C${45 - i * 3} ${172 - y} ${275 + i * 3} ${172 - y} 180 92`,
              C,
              0.85,
            );
          }) +
          flow('M140 80C40 5 280 5 180 80', G) +
          label(23, 155, 'DIPOLE FIELD / SCHEMATIC');
        break;
      case 4:
        s =
          `<rect x="107" y="37" width="106" height="98" rx="8" fill="none" stroke="${D}" stroke-width="12"/>` +
          many(8, (i) => ell(107, 57 + i * 8, 24, 5, G)) +
          many(5, (i) => ell(213, 66 + i * 10, 24, 5, B)) +
          path('M83 57H44V42M83 113H44V130M237 66H277V42M237 106H277V130', C, 1.8) +
          flow('M111 41H209V131H111Z') +
          label(25, 24, 'PRIMARY') +
          label(245, 24, 'SECONDARY') +
          label(141, 86, 'FLUX');
        break;
      case 5:
        s =
          grid +
          path(sine(0, 53, 12, 2), B, 0.9) +
          path(sine(0, 84, 9, 6), P, 0.9) +
          pulse(
            path(
              curve(
                (t) =>
                  119 +
                  13 *
                    (Math.sin(4 * Math.PI * t) +
                      Math.sin(12 * Math.PI * t) / 3 +
                      Math.sin(20 * Math.PI * t) / 5 +
                      Math.sin(28 * Math.PI * t) / 7),
              ),
              C,
              2,
            ),
          ) +
          label(26, 20, 'FUNDAMENTAL + ODD HARMONICS') +
          label(260, 112, 'SUM');
        break;
      case 6:
        s =
          many(7, (i) =>
            path(
              `M20 ${36 + i * 17}Q64 ${36 + i * 17} 83 ${i < 3 ? 36 + i * 12 : 55 + i * 13}T295 ${36 + i * 17}`,
              D,
              0.8,
            ),
          ) +
          circ(82, 86, 20, '#234456', B) +
          many(6, (i) => {
            const x = 125 + i * 28,
              y = 86 + (i % 2 ? 18 : -18),
              v = i % 2 ? 1 : -1;
            return path(
              `M${x - 12} ${y}a12 12 0 1 ${v === 1 ? 1 : 0} 12 ${12 * v}a6 6 0 1 ${v === 1 ? 1 : 0} 6 ${-6 * v}`,
              i % 2 ? G : C,
              1.5,
            );
          }) +
          flow('M20 86H52', B) +
          label(22, 19, 'FLOW') +
          label(120, 153, 'ALTERNATING VORTICES');
        break;
      case 7:
        s =
          grid +
          many(5, (i) =>
            path(sine(i * 0.2, 46 + i * 19, 14, 2), i === 2 ? G : B, i === 2 ? 2 : 0.8),
          ) +
          flow(sine(0.4, 84, 14, 2)) +
          label(24, 20, 'PLANETARY WAVE / JET');
        break;
      case 8:
        s =
          path('M25 142H295', B, 1.2) +
          many(5, (i) =>
            path(
              `M${40 + i * 7} 142Q${105 + i * 3} 132 ${126 + i * 2} 64Q${140 + i * 2} 25 24 30M${280 - i * 7} 142Q${215 - i * 3} 132 ${194 - i * 2} 64Q${180 - i * 2} 25 296 30`,
              C,
              0.8,
            ),
          ) +
          path('M147 136V53M173 136V53', G, 1.4) +
          flow('M124 130Q133 104 139 64Q144 33 57 30M196 130Q187 104 181 64Q176 33 263 30', G) +
          label(146, 106, 'EYE') +
          label(22, 156, 'INFLOW') +
          label(236, 20, 'OUTFLOW');
        break;
      case 9:
        s =
          rect(22, 35, 276, 111, '#16374f') +
          rect(22, 35, 276, 31, '#3b6974') +
          path('M28 65H292 M28 104H292', D, 0.8) +
          path('M42 52H250Q283 52 283 100V118Q283 135 248 135H62Q37 135 37 100V76', B, 2) +
          path('M42 52H250Q283 52 283 100', G, 2) +
          flow('M42 52H250Q283 52 283 100V118Q283 135 248 135H62Q37 135 37 100V76') +
          label(29, 21, 'WARM SURFACE') +
          label(40, 158, 'COLD DEEP WATER');
        break;
      case 10:
        s =
          grid +
          many(23, (i) => circ(28 + i * 11.5 + 3 * Math.sin(i * 0.85), 59, 2.1, G, 'none')) +
          path(sine(0, 116, 16, 3), C, 1.8) +
          flow('M28 59H292 M28 116H292', B) +
          label(28, 23, 'P / COMPRESSION') +
          label(28, 91, 'S / SHEAR');
        break;
      case 11:
        s =
          circ(160, 95, 46, '#193d56', B) +
          ell(160, 95, 22, 46, D) +
          ell(160, 95, 46, 17, D) +
          many(4, (i) => {
            const x = [50, 112, 220, 276][i],
              y = [48, 23, 23, 48][i];
            return (
              rect(x - 7, y - 4, 14, 8, '#325f82', B) +
              path(`M${x - 16} ${y}H${x + 16}`, G, 2) +
              path(`M${x} ${y + 5}L160 91`, C, 0.8, dash)
            );
          }) +
          pulse(circ(160, 91, 4, G, 'none')) +
          label(28, 155, '4 SIGNALS / CLOCK OFFSET');
        break;
      case 12:
        s =
          path('M20 140H300', D, 2) +
          path('M30 40L160 140L288 40', G, 1.8) +
          path('M30 40H288', C, 1.2, dash) +
          path('M30 40V120M288 40V120', B, 1.8) +
          many(4, (i) =>
            path(
              `M${30 + i * 5} ${40 - i * 5}Q${55 + i * 8} ${51 - i * 4} ${30 + i * 5} ${64 + i * 5}`,
              B,
              0.7,
            ),
          ) +
          flow('M30 40L160 140L288 40', G) +
          label(25, 22, 'TX') +
          label(270, 22, 'RX') +
          label(128, 157, 'REFLECTION');
        break;
      case 13:
        s =
          path('M22 86H130', C, 2) +
          many(10, (i) => path(`M${130 + i * 3} 46V126`, D, 1.2)) +
          many(7, (i) =>
            path(`M160 86L290 ${42 + i * 15}`, [P, B, '#65d5ed', '#7cdb98', '#edd774', G, R][i], 2),
          ) +
          flow('M23 86H128', G) +
          label(115, 26, 'GRATING') +
          label(241, 155, 'SPECTRUM');
        break;
      case 14:
        s =
          grid +
          many(3, (i) => path(sine((i * 2 * Math.PI) / 3, 82, 30, 2, 24, 170), [R, G, C][i], 1.5)) +
          circ(245, 86, 41, '#18394a', B) +
          many(3, (i) => {
            const a = (i * 2 * Math.PI) / 3;
            return path(
              `M245 86L${n(245 + 37 * Math.cos(a))} ${n(86 + 37 * Math.sin(a))}`,
              [R, G, C][i],
              1.3,
            );
          }) +
          pulse(path('M245 86L271 60L260 62M271 60L270 71', C, 2)) +
          label(218, 142, 'FIELD VECTOR');
        break;
      case 15:
        s =
          many(24, (i) =>
            circ(20 + ((i * 71) % 280), 25 + ((i * 43) % 122), 0.7 + (i % 3) * 0.3, B, 'none'),
          ) +
          circ(160, 86, 59, 'none', P, 'stroke-width="8" opacity=".12"') +
          circ(160, 86, 53, 'none', B, 'stroke-width="2" stroke-dasharray="92 15 64 18"') +
          circ(160, 86, 16, '#1b334c', G) +
          pulse(circ(160, 86, 53, 'none', C, 'stroke-width="3"')) +
          label(105, 155, 'EINSTEIN RING / ALIGNMENT');
        break;
      case 16:
        s =
          ell(160, 86, 102, 28, G, 'transform="rotate(-19 160 86)" stroke-width="9" opacity=".4"') +
          ell(160, 86, 88, 24, G, 'transform="rotate(-19 160 86)" stroke-width="2"') +
          circ(160, 86, 39, '#977e59', G) +
          many(6, (i) =>
            path(
              `M${126 + (i % 2) * 2} ${67 + i * 7}Q160 ${60 + i * 7} ${194 - (i % 2) * 2} ${67 + i * 7}`,
              G,
              0.7,
            ),
          ) +
          path('M63 121Q160 98 257 51', G, 4, 'opacity=".75"') +
          pulse(circ(245, 51, 2, C, 'none')) +
          label(27, 155, 'ICE PARTICLES / RING PLANE');
        break;
      case 17:
        s =
          circ(160, 86, 24, '#25496d', B) +
          circ(160, 86, 13, '#7295c9', B) +
          ell(160, 86, 53, 16, B, 'transform="rotate(-25 160 86)"') +
          path('M148 68L95 17L156 65Z M172 104L225 155L164 107Z', C, 1) +
          flow('M148 68L95 17 M172 104L225 155', P) +
          path('M240 86h12l3-12 4 24 4-12h22', G, 1.4) +
          label(24, 154, 'ROTATION / BEAM');
        break;
      case 18:
        s =
          path('M35 140Q78 38 121 140M105 140Q160 -15 215 140M199 140Q242 38 285 140', G, 2) +
          path('M25 145H295', R, 5) +
          many(7, (i) =>
            path(
              `M${123 + i * 12} ${45 + Math.abs(i - 3) * 7}Q160 86 ${197 - i * 12} ${125 - Math.abs(i - 3) * 7}`,
              i % 2 ? B : C,
              0.8,
            ),
          ) +
          pulse(circ(160, 86, 8, R, 'none')) +
          label(168, 81, 'RECONNECTION');
        break;
      case 19:
        s =
          many(11, (i) => {
            const x = 20 + i * 28;
            return path(
              many(41, (j) => {
                const t = j / 40;
                return `${j ? 'L' : 'M'}${n(x + ((18 * (x - 160)) / 140) * gauss((t - 0.5) * 4))} ${n(28 + 112 * t + 25 * gauss((x - 160) / 56) * gauss((t - 0.5) * 5))}`;
              }),
              D,
              0.6,
            );
          }) +
          many(9, (i) =>
            path(
              curve((t) => 32 + i * 14 + 25 * gauss((t - 0.5) * 5) * gauss((i - 4) / 2)),
              B,
              0.8,
            ),
          ) +
          circ(160, 90, 17, '#285275', C) +
          flow(
            curve((t) => 58 + 50 * gauss((t - 0.5) * 4)),
            G,
          ) +
          label(27, 20, 'CURVATURE / ANALOGY');
        break;

      case 20:
        s =
          many(7, (i) =>
            circ(141 - i * 10, 86, 12 + i * 11, 'none', i % 2 ? B : C, 'opacity=".65"'),
          ) +
          circ(141, 86, 4, G, 'none') +
          flow('M145 86H211', G) +
          path('M211 86l-9 -5m9 5l-9 5', G, 1.5) +
          label(20, 20, 'LONGER WAVELENGTH') +
          label(208, 20, 'SHORTER') +
          label(119, 153, 'MOVING SOURCE');
        break;
      case 21:
        s =
          grid +
          [0.08, 0.2, 0.42]
            .map((z, i) =>
              path(
                curve((t) => {
                  const f = 0.05 + 2 * t;
                  return 141 - 16 / Math.sqrt((1 - f * f) ** 2 + (2 * z * f) ** 2);
                }),
                [G, C, B][i],
                1.6,
              ),
            )
            .join('') +
          path('M151 25V145', G, 0.8, dash) +
          label(27, 20, 'DRIVEN OSCILLATOR') +
          label(223, 158, 'FREQUENCY') +
          pulse(circ(151, 41, 3, G, 'none'));
        break;
      case 22:
        s =
          many(24, (i) =>
            rect(
              37 + i * 10,
              51,
              10,
              60,
              'rgb(' +
                Math.round(232 - (112 * i) / 23) +
                ',132,' +
                Math.round(96 + (126 * i) / 23) +
                ')',
              'none',
            ),
          ) +
          path('M37 51H277V111H37Z', B, 0.8) +
          many(3, (i) => flow('M60 ' + (66 + i * 15) + 'H256', G)) +
          path('M256 81l-9 -5m9 5l-9 5', G, 1.4) +
          label(37, 39, 'HOT') +
          label(254, 39, 'COLD') +
          label(101, 132, 'HEAT FLUX / GRADIENT');
        break;
      case 23: {
        let x = 160,
          y = 86,
          d = 'M160 86';
        let seed = 173;
        for (let i = 1; i <= 180; i++) {
          seed = (seed * 16807) % 2147483647;
          const a = (seed / 2147483647) * Math.PI * 2;
          x = Math.min(287, Math.max(33, x + 5 * Math.cos(a)));
          y = Math.min(139, Math.max(30, y + 5 * Math.sin(a)));
          d += 'L' + n(x) + ' ' + n(y);
        }
        s =
          grid +
          many(45, (i) =>
            circ(25 + ((i * 83) % 270), 28 + ((i * 59) % 111), 0.7, B, 'none', 'opacity=".45"'),
          ) +
          path(d, C, 1.1) +
          pulse(circ(x, y, 3.8, G, 'none')) +
          label(28, 20, 'ILLUSTRATIVE RANDOM WALK') +
          label(28, 158, 'NOT MEASURED');
        break;
      }
      case 24:
        s =
          rect(28, 43, 132, 83, '#402d48') +
          rect(160, 43, 132, 83, '#223e59') +
          rect(136, 43, 48, 83, '#223243', G) +
          many(12, (i) => label(43 + (i % 4) * 22, 59 + Math.floor(i / 4) * 23, '+')) +
          many(12, (i) => label(196 + (i % 4) * 22, 59 + Math.floor(i / 4) * 23, '−')) +
          many(6, (i) =>
            label(142 + (i % 2) * 31, 59 + Math.floor(i / 2) * 23, i % 2 ? '+' : '−'),
          ) +
          flow('M179 85H141', G) +
          path('M141 85l7 -4m-7 4l7 4', G, 1.5) +
          label(69, 31, 'P REGION') +
          label(222, 31, 'N REGION') +
          label(128, 144, 'DEPLETION');
        break;
      case 25:
        s =
          grid +
          path(sine(0, 63, 26, 2), B, 1.6) +
          path(
            curve((t) => 140 - 35 * Math.abs(Math.sin(4 * Math.PI * t))),
            G,
            1.9,
          ) +
          flow('M35 92H292', C) +
          label(30, 20, 'AC INPUT') +
          label(30, 100, 'RECTIFIED OUTPUT');
        break;
      case 26:
        s =
          many(5, (i) => path('M22 ' + (40 + i * 23) + 'H298', D, 0.6, dash)) +
          path('M154 142V35', C, 2) +
          path('M154 35l-6 9m6 -9l6 9', C, 1.6) +
          many(4, (i) => circ(154, 133 - i * 24, 9 + i * 4, 'none', B, 'opacity=".7"')) +
          many(7, (i) =>
            circ(
              195 + ((i * 21) % 76),
              35 + ((i * 11) % 22),
              12 + (i % 3) * 3,
              '#50738a',
              B,
              'opacity=".6"',
            ),
          ) +
          flow('M154 139V35', G) +
          label(23, 20, 'LOWER PRESSURE') +
          label(195, 81, 'CONDENSATION') +
          label(24, 155, 'ASCENT / EXPANSION / COOLING');
        break;
      case 27:
        s =
          path(sine(0, 47, 12, 2), C, 1.8) +
          many(4, (i) => {
            const rr = 11 * Math.exp(-i * 0.6);
            return many(9, (j) => ell(37 + j * 31, 63 + i * 24, n(rr), n(rr), B, 'opacity=".65"'));
          }) +
          flow(sine(0, 47, 12, 2), G) +
          label(23, 20, 'SURFACE GRAVITY WAVE') +
          label(25, 158, 'DEEP-WATER ORBITS / SMALL AMPLITUDE');
        break;
      case 28:
        s =
          many(5, (i) => path('M83 ' + (62 + i * 17) + 'H251', D, 0.9)) +
          many(5, (i) => many(7, (j) => circ(84 + j * 27, 62 + i * 17, 2.8, '#44678b', B))) +
          path('M23 22L124 79L263 22 M23 39L124 96L263 39', C, 1.3) +
          flow('M23 22L124 79L263 22', G) +
          label(28, 15, 'INCIDENT') +
          label(240, 15, 'DIFFRACTED') +
          label(85, 157, 'PERIODIC LATTICE');
        break;
      case 29:
        s =
          rect(72, 31, 220, 115, '#152c42') +
          many(4, (i) =>
            many(7, (j) => {
              const x = 90 + j * 29,
                y = 43 + i * 28;
              return path('M' + (x - 3) + ' ' + (y - 3) + 'l6 6m-6 0l6 -6', D, 0.9);
            }),
          ) +
          path('M22 126H94', G, 2) +
          [34, 52, 76]
            .map((rad, i) =>
              path('M94 126a' + rad + ' ' + rad + ' 0 0 1 ' + 2 * rad + ' 0', [G, C, B][i], 1.6),
            )
            .join('') +
          flow('M22 126H94', G) +
          label(24, 20, 'ION BEAM') +
          label(204, 20, 'B FIELD INTO PAGE') +
          label(100, 156, 'RADIUS / MOMENTUM / CHARGE');
        break;

      case 30:
        s =
          rect(25, 67, 66, 38, '#41678d', B) +
          rect(91, 67, 48, 38, '#a85b69', R) +
          label(48, 90, 'S') +
          label(111, 90, 'N') +
          many(7, (i) => ell(190 + i * 10, 86, 13, 39, G, 'stroke-width="1.3"')) +
          path('M190 47V32H275V140H250V125', C, 1.4) +
          many(3, (i) => flow('M126 ' + (72 + i * 14) + 'H178', B)) +
          path('M142 43H176l-8 -4m8 4l-8 4', G, 1.4) +
          label(24, 28, 'MOVING MAGNET') +
          label(197, 20, 'COIL / EMF');
        break;
      case 31:
        s =
          grid +
          path(
            curve((t) => 140 - 104 * (1 - Math.exp(-5 * t))),
            C,
            1.8,
          ) +
          path(
            curve((t) => 36 + 104 * (1 - Math.exp(-5 * t))),
            B,
            1.5,
          ) +
          path('M81 36V145 M20 74H81', G, 0.9, dash) +
          pulse(circ(81, 74, 3, G, 'none')) +
          label(27, 19, 'RC CHARGE / DISCHARGE') +
          label(84, 69, '63.2%') +
          label(76, 155, 'RC') +
          label(265, 155, 'TIME');
        break;
      case 32:
        s =
          many(6, (i) => {
            const h = 17 + i * 10;
            return path(
              'M110 86C' +
                (105 - i * 8) +
                ' ' +
                (86 - h) +
                ' ' +
                (215 + i * 8) +
                ' ' +
                (86 - h) +
                ' 210 86M110 86C' +
                (105 - i * 8) +
                ' ' +
                (86 + h) +
                ' ' +
                (215 + i * 8) +
                ' ' +
                (86 + h) +
                ' 210 86',
              C,
              0.85,
            );
          }) +
          path('M110 86H210', C, 1.2) +
          circ(110, 86, 11, '#a85b69', R) +
          circ(210, 86, 11, '#41678d', B) +
          label(107, 89, '+') +
          label(207, 89, '−') +
          pulse(path('M160 82l6 4 -6 4', G, 1.4)) +
          path('M160 19V153', G, 0.8, dash) +
          label(23, 18, 'ELECTRIC FIELD') +
          label(173, 154, 'ZERO POTENTIAL');
        break;
      case 33:
        s =
          rect(21, 42, 278, 88, '#20364a', D) +
          rect(21, 61, 278, 50, '#325a65', B) +
          path('M21 61H299 M21 111H299', C, 0.8) +
          path('M24 86L54 61L114 111L174 61L234 111L296 61', G, 2) +
          flow('M24 86L54 61L114 111L174 61L234 111L296 61', G) +
          label(25, 32, 'CLADDING / LOWER INDEX') +
          label(24, 103, 'CORE') +
          label(25, 145, 'TOTAL INTERNAL REFLECTION');
        break;
      case 34:
        s =
          rect(128, 30, 20, 113, '#536176', B) +
          many(5, (i) => path('M24 ' + (47 + i * 18) + 'l86 0', G, 1.2)) +
          many(4, (i) => flow('M25 ' + (47 + i * 18) + 'H125', G)) +
          many(4, (i) => {
            const y = 48 + i * 23;
            return (
              path('M148 ' + y + 'Q205 ' + (y - 18) + ' 263 ' + (y - 7), C, 1.3) +
              circ(263, y - 7, 3, C, 'none')
            );
          }) +
          label(27, 20, 'INCIDENT PHOTONS') +
          label(164, 20, 'PHOTOELECTRONS') +
          label(26, 155, 'hν > WORK FUNCTION');
        break;
      case 35:
        s =
          grid +
          path('M28 141L89 45Q102 39 112 55Q146 57 179 38Q211 20 240 36Q270 44 288 87', C, 1.8) +
          path('M28 141L89 45', G, 1.2) +
          path('M89 45V145', G, 0.9, dash) +
          pulse(circ(89, 45, 3, G, 'none')) +
          label(27, 20, 'DUCTILE MATERIAL / SCHEMATIC') +
          label(92, 84, 'YIELD') +
          label(242, 155, 'STRAIN');
        break;
      case 36: {
        const beam = (t) =>
          65 + 39 * (t < 0.5 ? 3 * t - 4 * t * t * t : 3 * (1 - t) - 4 * (1 - t) ** 3);
        s =
          path('M28 65H292', D, 1, dash) +
          path(curve(beam, 28, 264), C, 2.5) +
          path('M28 65l-11 15h22Z M292 65l-11 15h22Z', B, 1.2) +
          path('M160 19V60l-5 -8m5 8l5 -8', G, 1.7) +
          path('M160 65V104', G, 0.9, dash) +
          pulse(circ(160, 104, 3, G, 'none')) +
          label(170, 29, 'LOAD') +
          label(168, 115, 'MAX DEFLECTION') +
          label(29, 155, 'SIMPLY SUPPORTED BEAM');
        break;
      }
      case 37: {
        const tH = 1.4,
          tC = 0.82,
          gamma = 1.4,
          v1 = 1,
          v2 = 1.7;
        const v3 = v2 * (tH / tC) ** (1 / (gamma - 1)),
          v4 = v1 * (tH / tC) ** (1 / (gamma - 1));
        const segment = (a, b, fn) =>
          many(41, (i) => {
            const v = a + ((b - a) * i) / 40;
            return (i ? 'L' : 'M') + n(37 + (245 * (v - 1)) / (v3 - 1)) + ' ' + n(142 - fn(v) * 75);
          });
        s =
          grid +
          path(
            segment(v1, v2, (v) => tH / v),
            R,
            1.8,
          ) +
          path(
            segment(v2, v3, (v) => (tH * v2 ** (gamma - 1)) / v ** gamma),
            G,
            1.6,
          ) +
          path(
            segment(v3, v4, (v) => tC / v),
            B,
            1.8,
          ) +
          path(
            segment(v4, v1, (v) => (tC * v4 ** (gamma - 1)) / v ** gamma),
            C,
            1.6,
          ) +
          pulse(circ(37, 37, 3, G, 'none')) +
          label(23, 20, 'PRESSURE / VOLUME') +
          label(95, 54, 'HOT ISOTHERM') +
          label(181, 127, 'COLD ISOTHERM');
        break;
      }
      case 38:
        s =
          rect(151, 77, 18, 18, '#526a81', B) +
          path('M155 91L166 80', C, 2) +
          rect(153, 23, 14, 6, '#58748d', B) +
          rect(264, 79, 6, 14, '#58748d', B) +
          path('M24 86H160V29M160 86H264M160 86V145', G, 1.6) +
          flow('M24 86H160V29M160 86H264', G) +
          many(5, (i) => path('M144 ' + (130 + i * 4) + 'h32', i % 2 ? D : C, i % 2 ? 1 : 2.5)) +
          label(24, 73, 'LASER') +
          label(180, 22, 'MIRROR A') +
          label(244, 71, 'MIRROR B') +
          label(184, 144, 'FRINGES');
        break;
      case 39:
        s =
          path('M160 130V27l-5 9m5 -9l5 9', B, 1.8) +
          ell(160, 62, 49, 16, C, 'stroke-dasharray="4 4"') +
          path('M160 130L209 62l-8 3m8 -3l-2 9', G, 1.9) +
          path('M160 130L111 62', D, 0.9, dash) +
          flow('M209 62A49 16 0 1 1 111 62A49 16 0 1 1 209 62') +
          many(3, (i) => path(sine(i * 0.8, 91 + i * 9, 5, 2, 224, 68), P, 0.9)) +
          label(168, 27, 'B0') +
          label(213, 57, 'M') +
          label(24, 18, 'LARMOR PRECESSION') +
          label(227, 129, 'RF SIGNAL');
        break;

      case 40:
        s =
          path('M45 47H126 M153 47H275V131H45V47', C, 1.5) +
          path('M126 31V63 M153 31V63', G, 2) +
          many(5, (i) => path('M' + (151 + i * 18) + ' 131a9 14 0 0 1 18 0', B, 1.5)) +
          flow('M45 47H124 M155 47H275V131', G) +
          label(128, 23, 'C') +
          label(194, 154, 'L') +
          label(24, 20, 'ELECTRIC / MAGNETIC ENERGY');
        break;
      case 41: {
        const response = (z, t) => {
          if (z < 1) {
            const w = Math.sqrt(1 - z * z);
            return Math.exp(-z * t) * (Math.cos(w * t) + (z / w) * Math.sin(w * t));
          }
          if (z === 1) return Math.exp(-t) * (1 + t);
          const w = Math.sqrt(z * z - 1);
          return Math.exp(-z * t) * (Math.cosh(w * t) + (z / w) * Math.sinh(w * t));
        };
        s =
          grid +
          [0.18, 1, 1.8]
            .map((z, i) =>
              path(
                curve((t) => 85 - 48 * response(z, 12 * t)),
                [C, G, B][i],
                1.6,
              ),
            )
            .join('') +
          label(23, 20, 'FREE RESPONSE / DAMPING') +
          label(243, 155, 'TIME') +
          path('M20 85H300', D, 0.8) +
          group(path('M112 25V145', G, 0.8, dash), 'nx-ob-scan');
        break;
      }
      case 42:
        s =
          path('M68 70L220 45 267 87 115 112Z', B, 1.7) +
          path('M68 70L115 112V126L68 84Z M115 112L267 87V101L115 126Z', D, 1) +
          flow('M89 91L242 65', G) +
          path('M242 65l-10 -3m10 3l-7 7', G, 1.3) +
          many(5, (i) => path('M' + (108 + i * 28) + ' 36v28l-3 -6m3 6l3 -6', C, 0.9)) +
          label(114, 29, 'B') +
          label(251, 58, 'I') +
          path('M152 58V37H290V105H221V96', G, 1.2) +
          label(260, 31, 'VH') +
          label(23, 155, 'HALL VOLTAGE');
        break;
      case 43: {
        const polar = many(121, (i) => {
          const a = (i * 2 * Math.PI) / 120;
          const rr = 64 * Math.sin(a) ** 2;
          return (i ? 'L' : 'M') + n(160 + rr * Math.sin(a)) + ' ' + n(86 - rr * Math.cos(a));
        });
        s =
          ell(160, 86, 65, 65, D, 'stroke-dasharray="3 5"') +
          path('M160 25V147', G, 2) +
          path(polar + 'Z', C, 1.7) +
          pulse(path(polar + 'Z', B, 0.8)) +
          label(172, 27, 'DIPOLE AXIS') +
          label(23, 155, 'NORMALIZED POWER PATTERN');
        break;
      }
      case 44: {
        const theta1 = Math.PI / 4,
          theta2 = Math.asin(Math.sin(theta1) / 1.5);
        const x2 = 160 + 62 * Math.tan(theta2);
        s =
          rect(20, 25, 280, 61, '#132f42') +
          rect(20, 86, 280, 64, '#2e515f') +
          path('M20 86H300', C, 1.3) +
          path('M160 25V150', B, 0.8, dash) +
          path('M98 24L160 86L' + n(x2) + ' 148', G, 2) +
          flow('M98 24L160 86L' + n(x2) + ' 148', G) +
          label(24, 20, 'n1 = 1.0') +
          label(24, 104, 'n2 = 1.5') +
          label(173, 73, 'NORMAL');
        break;
      }
      case 45:
        s =
          path('M20 86H300', D, 0.8, dash) +
          ell(160, 86, 10, 54, B, 'stroke-width="2"') +
          path('M60 86V43l-4 7m4 -7l4 7 M260 86V129l-4 -7m4 7l4 -7', G, 1.7) +
          path('M60 43H160L260 129 M60 43L260 129', C, 1.4) +
          circ(110, 86, 2, B, 'none') +
          circ(210, 86, 2, B, 'none') +
          flow('M60 43H160L260 129', G) +
          label(52, 32, 'OBJECT') +
          label(235, 145, 'REAL IMAGE');
        break;
      case 46:
        s =
          rect(54, 27, 212, 40, '#254b70', B) +
          rect(54, 105, 212, 40, '#473f5b', P) +
          many(9, (i) => circ(72 + i * 21, 123, 3, P, 'none')) +
          circ(160, 123, 5, 'none', G) +
          pulse(circ(160, 47, 4, C, 'none')) +
          path('M160 118V53l-4 8m4 -8l4 8', G, 1.6) +
          flow('M160 118V53', G) +
          label(63, 22, 'CONDUCTION BAND') +
          label(171, 91, 'BAND GAP') +
          label(62, 156, 'VALENCE BAND');
        break;
      case 47:
        s =
          rect(28, 30, 264, 112, '#173b4e') +
          rect(28, 30, 9, 112, '#b36e79', R) +
          rect(283, 30, 9, 112, '#537ca6', B) +
          many(8, (i) => {
            const x = 65 + (i % 4) * 55,
              y = 52 + Math.floor(i / 4) * 47;
            return (
              circ(x, y, 8, '#31566b', C) +
              label(x - 2, y + 2, '+') +
              path('M' + (x + 10) + ' ' + y + 'h19', G, 1, dash)
            );
          }) +
          many(6, (i) => {
            const x = 78 + i * 31,
              y = 85;
            return (
              circ(x, y, 7, '#534860', P) +
              label(x - 2, y + 2, '−') +
              path('M' + (x - 9) + ' ' + y + 'h-16', B, 1, dash)
            );
          }) +
          flow('M45 151H275', G) +
          label(27, 22, '+') +
          label(283, 22, '−') +
          label(139, 162, 'E FIELD');
        break;
      case 48: {
        const gaussian = (x, t) => Math.exp((-x * x) / (4 * t)) / Math.sqrt(t);
        s =
          grid +
          [0.18, 0.5, 1.2]
            .map((t, i) =>
              path(
                curve((q) => 141 - 43 * gaussian(6 * q - 3, t)),
                [G, C, B][i],
                1.7,
              ),
            )
            .join('') +
          label(24, 20, 'CONSERVATIVE DIFFUSION') +
          label(23, 155, 'EARLY / LATE / WIDER') +
          pulse(path('M160 25V141', C, 0.8, dash));
        break;
      }
      case 49:
        s =
          path('M20 37H83Q128 37 155 65H300 M20 135H83Q128 135 155 107H300', B, 1.8) +
          many(6, (i) => {
            const y = 46 + i * 16;
            const yy = 70 + i * 6;
            return flow('M22 ' + y + 'H82Q128 ' + y + ' 158 ' + yy + 'H294', i % 2 ? C : G);
          }) +
          path('M65 39V133 M244 65V107', D, 0.8, dash) +
          label(23, 26, 'WIDE SECTION') +
          label(211, 56, 'NARROW') +
          label(100, 155, 'A1 v1 = A2 v2');
        break;
      case 50:
        s =
          path('M25 35H295 M25 137H295', B, 1.5) +
          many(11, (i) => {
            const y = 35 + i * 10.2;
            const len = 175 * (1 - ((y - 86) / 51) ** 2);
            return (
              path('M45 ' + n(y) + 'h' + n(len), C, 1.3) +
              (len > 5 ? path('M' + n(45 + len) + ' ' + n(y) + 'l-5 -3m5 3l-5 3', G, 0.8) : '')
            );
          }) +
          path(
            curve((t) => 35 + 102 * t, 45, 0),
            D,
            0.6,
          ) +
          path(
            many(81, (i) => {
              const t = i / 80;
              return (i ? 'L' : 'M') + n(45 + 175 * (1 - (2 * t - 1) ** 2)) + ' ' + n(35 + 102 * t);
            }),
            G,
            1.6,
          ) +
          label(24, 22, 'FULLY DEVELOPED PIPE FLOW') +
          label(23, 155, 'NO SLIP AT WALL') +
          many(9, (i) => {
            const y = 35 + (i + 1) * 10.2;
            const ratio = 1 - ((i - 4) / 5) ** 2;
            const len = 175 * ratio;
            const trace = path('M45 ' + n(y) + 'h' + n(len), C, 1.6, dash);
            return `<g class="nx-ob-flow" style="animation-duration:${n(2 / ratio)}s">${trace}</g>`;
          });
        break;
      case 51:
        s =
          grid +
          path('M160 142V25', D, 1, dash) +
          path('M160 142Q162 80 223 27', C, 2) +
          path('M223 27l-10 4m10 -4l-4 10', C, 1.3) +
          flow('M160 142Q162 80 223 27', G) +
          path('M160 91H206l-7 -4m7 4l-7 4', G, 1.4) +
          label(24, 20, 'NORTHERN HEMISPHERE') +
          label(166, 83, 'RIGHTWARD') +
          label(145, 156, 'NORTHWARD MOTION');
        break;
      case 52:
        s =
          path('M20 52H152L190 76H300V24H20Z', D, 1) +
          path('M20 52H141L274 146L258 158L123 75H20Z', G, 1.6) +
          path('M153 52L220 52L251 26L266 52H300', C, 1.4) +
          many(6, (i) => circ(150 + i * 22, 72 + i * 12, 2.6, R, 'none')) +
          flow('M25 63H135L267 153', B) +
          path('M103 42H139l-7 -4m7 4l-7 4', G, 1.3) +
          path('M211 67Q235 43 251 29', R, 1.6, dash) +
          label(23, 20, 'OCEANIC PLATE') +
          label(219, 18, 'VOLCANIC ARC') +
          label(27, 157, 'SUBDUCTION / SEISMICITY');
        break;
      case 53:
        s =
          path('M22 55V117 M22 86H48', D, 2) +
          path(
            many(17, (i) => {
              const x = 48 + i * 7,
                y = i === 0 || i === 16 ? 86 : 86 + (i % 2 ? 12 : -12);
              return (i ? 'L' : 'M') + x + ' ' + y;
            }),
            G,
            1.5,
          ) +
          rect(160, 65, 45, 42, '#41617a', B) +
          flow('M180 53H224', C) +
          path('M224 53l-7 -4m7 4l-7 4', C, 1.3) +
          path(sine(0, 131, 12, 2, 224, 72), C, 1.4) +
          label(23, 20, 'MASS / SPRING') +
          label(166, 94, 'm') +
          label(222, 113, 'x(t)');
        break;
      case 54:
        s =
          rect(99, 48, 62, 35, '#254c62', B) +
          rect(200, 48, 70, 35, '#28574e', C) +
          circ(60, 65, 11, '#254052', G) +
          label(56, 68, 'Σ') +
          path('M20 65H49 M71 65H99 M161 65H200 M270 65H296 M286 65V129H60V76', C, 1.5) +
          flow('M286 65V129H60V76', G) +
          label(23, 54, 'r') +
          label(76, 54, 'e') +
          label(110, 69, 'CONTROL') +
          label(215, 69, 'PLANT') +
          label(287, 54, 'y') +
          label(47, 88, '−') +
          label(115, 146, 'NEGATIVE FEEDBACK');
        break;
      case 55: {
        const arms = many(3, (arm) =>
          many(62, (i) => {
            const r = 7 + i * 0.91,
              t = (arm * 2 * Math.PI) / 3 + i * 0.075;
            const x = 160 + r * Math.cos(t) + 2.5 * Math.sin(i * 2.4);
            const y = 86 + 0.65 * r * Math.sin(t) + 1.8 * Math.cos(i * 1.9);
            return circ(
              x,
              y,
              0.45 + (i % 4) * 0.24,
              i % 7 === 0 ? G : i % 3 === 0 ? P : B,
              'none',
              'opacity=".76"',
            );
          }),
        );
        s =
          many(37, (i) =>
            circ(
              19 + ((i * 73) % 282),
              24 + ((i * 47) % 124),
              0.4 + (i % 3) * 0.18,
              B,
              'none',
              'opacity=".36"',
            ),
          ) +
          circ(160, 86, 15, '#4a3b59', 'none', 'opacity=".65"') +
          circ(160, 86, 7, G, 'none') +
          pulse(arms) +
          label(24, 21, 'SPIRAL GALAXY / FACE-ON SCHEMATIC') +
          label(23, 153, 'STAR FORMATION / SPIRAL STRUCTURE');
        break;
      }
      case 56: {
        s =
          many(44, (i) =>
            circ(
              17 + ((i * 83) % 286),
              22 + ((i * 37) % 128),
              0.4 + (i % 4) * 0.16,
              B,
              'none',
              'opacity=".45"',
            ),
          ) +
          circ(28, 86, 16, G, 'none') +
          label(18, 116, 'SUN') +
          many(8, (i) =>
            path(
              'M137 ' + (83 + i * 0.9) + 'Q200 ' + (80 + i * 2) + ' 298 ' + (57 + i * 7),
              B,
              0.7,
              'opacity=".42"',
            ),
          ) +
          many(7, (i) =>
            path(
              'M137 ' + (85 + i * 1.3) + 'Q195 ' + (92 + i * 4) + ' 276 ' + (117 + i * 4),
              G,
              0.8,
              'opacity=".36"',
            ),
          ) +
          flow('M145 86Q206 82 296 83', B) +
          circ(137, 86, 8, '#698da8', 'none', 'opacity=".6"') +
          circ(137, 86, 3, '#f4ead8', 'none') +
          label(218, 49, 'ION TAIL') +
          label(210, 148, 'DUST TAIL') +
          label(94, 67, 'NUCLEUS');
        break;
      }
      case 57: {
        const phases = [
          0,
          Math.PI / 4,
          Math.PI / 2,
          (3 * Math.PI) / 4,
          Math.PI,
          (5 * Math.PI) / 4,
          (3 * Math.PI) / 2,
          (7 * Math.PI) / 4,
        ];
        s =
          many(8, (i) => {
            const x = 38 + (i % 4) * 81,
              y = 55 + Math.floor(i / 4) * 71,
              r = 17;
            const phase = phases[i],
              waxing = i <= 4;
            const lit = -Math.cos(phase),
              rx = Math.abs(lit) * r;
            const outerSweep = waxing ? 1 : 0;
            const innerSweep = lit > 0 ? outerSweep : 1 - outerSweep;
            const shape =
              i === 0
                ? ''
                : i === 4
                  ? circ(x, y, r, '#e9dfc6', 'none')
                  : '<path d="M' +
                    x +
                    ' ' +
                    (y - r) +
                    'A' +
                    r +
                    ' ' +
                    r +
                    ' 0 0 ' +
                    outerSweep +
                    ' ' +
                    x +
                    ' ' +
                    (y + r) +
                    'A' +
                    n(rx || 0.001) +
                    ' ' +
                    r +
                    ' 0 0 ' +
                    innerSweep +
                    ' ' +
                    x +
                    ' ' +
                    (y - r) +
                    'Z" fill="#e9dfc6" stroke="none"/>';
            return (
              circ(x, y, r, '#172c40', D) +
              shape +
              label(
                x - 18,
                y + 28,
                ['NEW', 'WAX CRES', 'FIRST Q', 'WAX GIB', 'FULL', 'WAN GIB', 'LAST Q', 'WAN CRES'][
                  i
                ],
              )
            );
          }) +
          pulse(path('M18 22H302', G, 1, 'stroke-dasharray="3 8"')) +
          label(20, 15, 'ILLUMINATION / 8 PHASES');
        break;
      }
      case 58: {
        const colors = ['#d66b65', '#eab477', '#e5db8d', '#8ad2ae', '#8ab9ec', '#ac93da'];
        const center = [145, 86],
          radius = 46;
        const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
        const add = (u, v, k) => [u[0] + k * v[0], u[1] + k * v[1]];
        const normal = (p) => [(p[0] - center[0]) / radius, (p[1] - center[1]) / radius];
        const refract = (v, N, ratio) => {
          const q = -dot(v, N);
          return add(
            v.map((x) => x * ratio),
            N,
            ratio * q - Math.sqrt(1 - ratio * ratio * (1 - q * q)),
          );
        };
        const rays = colors
          .map((color, i) => {
            const y = 54 + i * 0.55,
              entry = [center[0] - Math.sqrt(radius * radius - (y - center[1]) ** 2), y];
            const index = 1.331 + i * 0.0025;
            const inside = refract([1, 0], normal(entry), 1 / index);
            const hit = add(entry, inside, -2 * radius * dot(normal(entry), inside));
            const reflected = add(inside, normal(hit), -2 * dot(inside, normal(hit)));
            const exit = add(hit, reflected, -2 * radius * dot(normal(hit), reflected));
            const outward = refract(
              reflected,
              normal(exit).map((x) => -x),
              index,
            );
            const finish = add(exit, outward, 44);
            return path(
              [[30, y], entry, hit, exit, finish]
                .map((p, j) => (j ? 'L' : 'M') + n(p[0]) + ' ' + n(p[1]))
                .join(''),
              color,
              1.05,
            );
          })
          .join('');
        s =
          circ(145, 86, 46, '#19384d', B, 'stroke-width="1.2"') +
          rays +
          flow('M25 51H109', G) +
          many(6, (i) =>
            path(
              'M216 ' +
                (132 + i * 3) +
                'A' +
                (72 - i * 5) +
                ' ' +
                (72 - i * 5) +
                ' 0 0 1 ' +
                (299 - i * 3) +
                ' ' +
                (52 + i * 3),
              colors[i],
              2,
              'opacity=".8"',
            ),
          ) +
          label(22, 24, 'SUNLIGHT') +
          label(110, 33, 'WATER DROP') +
          label(214, 24, 'PRIMARY BOW');
        break;
      }
      case 59: {
        const arms = many(6, (i) => {
          const angle = (i * Math.PI) / 3,
            x = 160,
            y = 86,
            dx = Math.cos(angle),
            dy = Math.sin(angle);
          const branch = many(4, (j) => {
            const r = 15 + j * 11,
              b = 8 + j * 2;
            const ax = x + r * dx,
              ay = y + r * dy;
            return path(
              'M' +
                n(ax) +
                ' ' +
                n(ay) +
                'L' +
                n(ax + b * Math.cos(angle + Math.PI / 3)) +
                ' ' +
                n(ay + b * Math.sin(angle + Math.PI / 3)) +
                'M' +
                n(ax) +
                ' ' +
                n(ay) +
                'L' +
                n(ax + b * Math.cos(angle - Math.PI / 3)) +
                ' ' +
                n(ay + b * Math.sin(angle - Math.PI / 3)),
              B,
              1.2,
            );
          });
          return path('M160 86L' + n(x + 59 * dx) + ' ' + n(y + 59 * dy), C, 1.8) + branch;
        });
        s =
          circ(160, 86, 64, 'none', D, 'stroke-dasharray="2 6"') +
          pulse(arms) +
          circ(160, 86, 4, B, 'none') +
          label(24, 20, 'SIXFOLD SYMMETRY') +
          label(24, 155, 'DENDRITIC GROWTH / CONCEPT');
        break;
      }
      case 60: {
        const strand = (phase) =>
          curve((t) => 86 + 37 * Math.sin(6 * Math.PI * t + phase), 35, 250, 100);
        s =
          many(25, (i) => {
            const t = i / 24,
              x = 35 + 250 * t,
              v = 37 * Math.sin(6 * Math.PI * t);
            return path(
              'M' + n(x) + ' ' + n(86 + v) + 'V' + n(86 - v),
              i % 2 ? G : P,
              0.8,
              'opacity=".65"',
            );
          }) +
          path(strand(0), C, 2.3) +
          path(strand(Math.PI), B, 2.3) +
          flow(strand(0), G) +
          label(24, 22, 'ANTIPARALLEL STRANDS') +
          label(24, 153, 'BASE PAIRING / SCHEMATIC');
        break;
      }
      case 61: {
        s =
          rect(24, 39, 272, 96, '#193344', D) +
          rect(24, 130, 272, 5, '#c86d59', R) +
          rect(24, 39, 272, 5, '#517baf', B) +
          many(3, (i) => {
            const x = 70 + i * 90;
            const d =
              'M' +
              x +
              ' 119C' +
              (x - 40) +
              ' 115 ' +
              (x - 40) +
              ' 57 ' +
              x +
              ' 51S' +
              (x + 40) +
              ' 115 ' +
              x +
              ' 119Z';
            return path(d, i % 2 ? B : C, 1) + flow(d, i % 2 ? B : G);
          }) +
          label(25, 28, 'COOL BOUNDARY') +
          label(25, 153, 'HEATED BOUNDARY / BUOYANCY');
        break;
      }
      case 62: {
        const blades = many(10, (i) => {
          const t = (i * Math.PI) / 5,
            x = 160 + 31 * Math.cos(t),
            y = 86 + 31 * Math.sin(t);
          const d =
            'M160 86Q' +
            n(160 + 12 * Math.cos(t + 0.8)) +
            ' ' +
            n(86 + 12 * Math.sin(t + 0.8)) +
            ' ' +
            n(x) +
            ' ' +
            n(y);
          return path(d, B, 4, 'stroke-linecap="round"');
        });
        s =
          path(
            'M21 63H114Q140 63 140 37H204V63H298M21 109H114Q140 109 140 135H204V109H298',
            D,
            1.4,
          ) +
          circ(160, 86, 43, '#193a4e', C) +
          group(blades, 'nx-ob-turbine') +
          circ(160, 86, 8, G, 'none') +
          flow('M22 86H115', C) +
          flow('M204 86H297', C) +
          label(24, 48, 'WATER IN') +
          label(244, 48, 'OUTLET') +
          label(114, 153, 'RUNNER / CROSS SECTION');
        break;
      }
      case 63: {
        const wave = (phase) =>
          curve((t) => 86 + 37 * Math.sin(3 * Math.PI * t) * phase, 25, 270, 100);
        s =
          path('M25 44V128 M295 44V128 M25 86H295', D, 1.3) +
          path(wave(1), B, 0.8, 'stroke-dasharray="3 4" opacity=".6"') +
          path(wave(-1), B, 0.8, 'stroke-dasharray="3 4" opacity=".6"') +
          group(path(wave(1), C, 2), 'nx-ob-standing') +
          many(4, (i) => circ(25 + i * 90, 86, 2.6, G, 'none')) +
          label(24, 21, 'FIXED ENDS / THIRD HARMONIC') +
          label(24, 153, 'NODES STAY FIXED');
        break;
      }

      case 64: {
        const transit = curve(
          (t) => 114 + 24 * Math.max(0, Math.min(1, (t - 0.18) / 0.09, (0.82 - t) / 0.09)),
          35,
          250,
          100,
        );
        s =
          circ(160, 62, 35, '#79563c', G, 'stroke-width="1.4"') +
          circ(160, 62, 29, '#a47647', 'none') +
          circ(160, 62, 22, '#c6985c', 'none') +
          path('M98 62H222', D, 0.8, dash) +
          group(circ(124, 62, 7, '#081724', B, 'stroke-width=".6"'), 'nx-ob-transit') +
          path('M35 108V145H285', D, 0.8) +
          path(transit, C, 1.7) +
          label(21, 17, 'STELLAR DISK / TRANSIT') +
          label(36, 105, 'RELATIVE FLUX') +
          label(264, 156, 'TIME');
        break;
      }
      case 65: {
        s =
          many(20, (i) =>
            circ(22 + ((i * 57) % 275), 24 + ((i * 19) % 35), 0.6, B, 'none', 'opacity=".5"'),
          ) +
          circ(160, 48, 4, G, 'none') +
          circ(144, 26, 3, 'none', B) +
          circ(176, 26, 3, 'none', B) +
          ell(160, 123, 62, 15, D, 'stroke-dasharray="3 4"') +
          circ(160, 123, 9, G, 'none') +
          circ(98, 123, 6, '#486d94', B) +
          circ(222, 123, 6, '#486d94', B) +
          flow('M98 123L160 48L176 26', C) +
          flow('M222 123L160 48L144 26', B) +
          label(169, 47, 'NEAR STAR') +
          label(24, 16, 'DISTANT BACKGROUND') +
          label(68, 149, 'EARTH A') +
          label(218, 149, 'EARTH B');
        break;
      }
      case 66: {
        s =
          rect(24, 33, 128, 106, '#183245', D) +
          rect(24, 100, 128, 14, '#8a5c45', G) +
          rect(24, 133, 128, 6, '#536052', D) +
          many(26, (i) =>
            circ(
              30 + ((i * 31) % 115),
              116 + ((i * 11) % 15),
              0.75 + (i % 3) * 0.32,
              G,
              'none',
              'opacity=".44"',
            ),
          ) +
          group(
            many(8, (i) => path('M' + (35 + i * 14) + ' 129V116', B, 0.85, 'opacity=".75"')),
            'nx-ob-pulse',
          ) +
          path('M190 30V139H298', D, 0.8) +
          path('M221 139L201 114L263 100L223 35', C, 2) +
          path('M185 100H295 M185 114H295', G, 0.7, dash) +
          label(28, 95, 'INVERSION LAYER') +
          label(186, 24, 'ALTITUDE') +
          label(237, 151, 'TEMPERATURE') +
          label(196, 96, 'dT/dz > 0');
        break;
      }
      case 67: {
        s =
          ell(150, 86, 57, 39, C, 'stroke-width="2"') +
          circ(150, 86, 39, '#254d66', B) +
          many(4, (i) => ell(150, 86, 12 + i * 7, 39, D, 'opacity=".55"')) +
          path('M111 86H189 M121 61H179 M121 111H179', D, 0.6) +
          circ(271, 86, 12, '#c3c6bc', B) +
          path('M208 86H253', G, 1, dash) +
          pulse(path('M93 86L78 86m0 0 6 -4m-6 4 6 4M207 86L222 86m0 0-6-4m6 4-6 4', C, 1.4)) +
          label(18, 23, 'EQUILIBRIUM TIDE / EXAGGERATED') +
          label(258, 110, 'MOON') +
          label(103, 148, 'TIDAL DEFORMATION');
        break;
      }
      case 68: {
        const surface = 'M20 101H111Q130 101 139 68Q150 57 165 64H299';
        s =
          '<path d="M20 101H111Q130 101 139 68Q150 57 165 64H299V137H20Z" fill="#28566b" stroke="none"/>' +
          path(surface, B, 1.8) +
          path('M20 137H299', G, 2) +
          flow('M23 116H110Q145 115 160 100H294', C) +
          many(5, (i) => ell(147 + i * 11, 76 + (i % 2) * 5, 9, 6, B, 'opacity=".52"')) +
          flow('M166 80Q143 66 139 91Q145 102 171 91', G) +
          label(20, 27, 'SUPERCRITICAL') +
          label(213, 27, 'SUBCRITICAL') +
          label(116, 48, 'JUMP / ROLLER') +
          label(24, 152, 'FLOW DIRECTION →');
        break;
      }
      case 69: {
        const box = (x, y, t, color) =>
          rect(x, y, 72, 26, '#243d50', color) + label(x + 7, y + 16, t);
        s =
          box(23, 73, 'EVAPORATOR', B) +
          box(124, 25, 'COMPRESSOR', G) +
          box(225, 73, 'CONDENSER', R) +
          box(124, 121, 'EXPANSION', C) +
          flow('M95 86H109V38H124', B) +
          flow('M196 38H211V86H225', R) +
          flow('M225 99H211V134H196', R) +
          flow('M124 134H109V99H95', B) +
          path('M41 116V101m0 0-4 7m4-7 4 7', B, 1.4) +
          path('M273 69V54m0 0-4 7m4-7 4 7', R, 1.4) +
          path('M160 11V24m0 0-4-6m4 6 4-6', G, 1.4) +
          label(22, 129, 'HEAT IN') +
          label(248, 45, 'HEAT OUT') +
          label(172, 15, 'WORK');
        break;
      }
      case 70: {
        const nodes = Array.from({ length: 5 }, (_, i) => [32 + i * 64, 118]);
        const top = Array.from({ length: 4 }, (_, i) => [64 + i * 64, 63]);
        const segment = (a, b) => path('M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1], C, 1.6);
        s =
          many(
            4,
            (i) =>
              segment(nodes[i], nodes[i + 1]) +
              segment(nodes[i], top[i]) +
              segment(top[i], nodes[i + 1]),
          ) +
          many(3, (i) => segment(top[i], top[i + 1])) +
          nodes
            .concat(top)
            .map((p) => circ(p[0], p[1], 2.5, '#1c3447', B))
            .join('') +
          path('M32 120l-10 14h20Z M288 120l-10 14h20Z', G, 1.1) +
          pulse(path('M128 28V58m0 0-5-8m5 8 5-8', R, 1.5)) +
          label(138, 36, 'LOAD') +
          label(20, 151, 'PIN-JOINTED MODEL / NOT A STRESS ANALYSIS');
        break;
      }
      case 71: {
        const resistor = (x1, y1, x2, y2) => {
          const dx = x2 - x1,
            dy = y2 - y1,
            len = Math.hypot(dx, dy),
            px = -dy / len,
            py = dx / len;
          const pts = Array.from({ length: 11 }, (_, i) => {
            const t = i / 10,
              off = i === 0 || i === 10 ? 0 : i % 2 ? 3 : -3;
            return (i ? 'L' : 'M') + n(x1 + t * dx + px * off) + ' ' + n(y1 + t * dy + py * off);
          }).join('');
          return path(pts, C, 1.4);
        };
        s =
          resistor(160, 24, 86, 86) +
          resistor(160, 24, 234, 86) +
          resistor(86, 86, 160, 148) +
          resistor(234, 86, 160, 148) +
          path('M86 86H146 M174 86H234 M160 24H40V78 M40 94V148H160', B, 1.2) +
          path('M30 78H50 M35 94H45', G, 1.5) +
          circ(160, 86, 14, '#223d51', G) +
          label(153, 89, '0 A') +
          pulse(circ(160, 86, 19, 'none', C, 'opacity=".4"')) +
          label(111, 46, 'R1') +
          label(210, 46, 'R3') +
          label(111, 132, 'R2') +
          label(210, 132, 'R4') +
          label(218, 20, 'BALANCED BRIDGE');
        break;
      }
      case 72: {
        s =
          rect(69, 51, 182, 36, '#28496d', B) +
          rect(69, 87, 182, 36, '#6a424b', R) +
          rect(69, 83, 182, 8, '#38495b', D) +
          many(5, (i) => flow('M' + (85 + i * 37) + ' 19V48', G)) +
          many(
            4,
            (i) => circ(94 + i * 41, 66, 3, B, 'none') + circ(94 + i * 41, 109, 3, 'none', R),
          ) +
          path('M69 60H43V144H131 M189 144H277V114H251', C, 1.4) +
          rect(131, 138, 58, 12, '#283e50', G) +
          flow('M69 60H43V144H131', C) +
          flow('M189 144H277V114H251', C) +
          label(73, 47, 'PHOTONS') +
          label(208, 68, 'N SIDE') +
          label(208, 110, 'P SIDE') +
          label(149, 146, 'LOAD') +
          label(197, 156, 'EXTERNAL CIRCUIT');
        break;
      }
      case 73: {
        s =
          path('M28 25V145H298', D, 0.9) +
          path('M28 119H298 M28 93H298', D, 0.7, dash) +
          path(
            'M28 119H78Q100 119 110 92Q124 20 139 37Q153 56 167 116Q178 143 204 130Q231 119 298 119',
            C,
            2,
          ) +
          group(
            path(
              'M28 119H78Q100 119 110 92Q124 20 139 37Q153 56 167 116Q178 143 204 130Q231 119 298 119',
              G,
              1.3,
              'stroke-dasharray="7 70"',
            ),
            'nx-ob-flow',
          ) +
          label(26, 18, 'MEMBRANE POTENTIAL') +
          label(89, 54, 'DEPOLARIZATION') +
          label(161, 53, 'REPOLARIZATION') +
          label(215, 90, 'THRESHOLD') +
          label(220, 115, 'RESTING') +
          label(264, 155, 'TIME');
        break;
      }

      case 74:
        s =
          rect(75, 42, 170, 88, '#304b61', B) +
          many(3, (i) =>
            ell(160, 86, 24 + i * 18, 13 + i * 10, i % 2 ? G : C, 'stroke-width="1.3"'),
          ) +
          flow('M103 86A57 33 0 1 1 217 86A57 33 0 1 1 103 86', G) +
          many(5, (i) => circ(126 + i * 17, 86, 5, 'none', B)) +
          label(23, 21, 'CHANGING MAGNETIC FLUX') +
          label(92, 149, 'INDUCED CURRENT LOOPS');
        break;
      case 75: {
        const a = 0.44,
          x = 160 + 92 * Math.sin(a),
          y = 29 + 92 * Math.cos(a);
        s =
          path('M138 29H182 M160 29V121', D, 1, dash) +
          path(
            'M' + n(160 - 92 * Math.sin(a)) + ' ' + n(y) + ' A92 92 0 0 0 ' + n(x) + ' ' + n(y),
            C,
            1.1,
            dash,
          ) +
          path('M160 29L' + n(x) + ' ' + n(y), G, 1.6) +
          pulse(circ(x, y, 8, '#be956b', G)) +
          circ(160, 29, 3, B, 'none') +
          label(170, 70, 'L') +
          label(24, 20, 'SMALL-ANGLE PENDULUM') +
          label(24, 155, 'PERIOD = 2 PI SQRT(L/G)');
        break;
      }
      case 76:
        s =
          rect(32, 35, 145, 111, '#21475e', B) +
          path('M32 35H177', C, 1.6) +
          many(5, (i) => {
            const y = 53 + i * 19;
            return (
              path('M177 ' + y + 'h' + (14 + i * 18), G, 1.4) +
              path('M' + (191 + i * 18) + ' ' + y + 'l-5 -3m5 3l-5 3', G, 0.9)
            );
          }) +
          flow('M53 38V144', C) +
          label(60, 27, 'FREE SURFACE') +
          label(208, 151, 'P = RHO G H') +
          label(23, 160, 'PRESSURE INCREASES WITH DEPTH');
        break;
      case 77: {
        s =
          rect(26, 49, 268, 74, '#203a4c', D) +
          path('M26 86H294', B, 1.4) +
          many(4, (i) => {
            const x = 45 + i * 65;
            return (
              path('M' + x + ' 64h38l-7 -5m7 5l-7 5', R, 1.7) +
              path('M' + (x + 38) + ' 108h-38l7 -5m-7 5l7 5', C, 1.7) +
              path('M' + (x + 19) + ' 72V100l-4 -7m4 7 4 -7', G, 1.1)
            );
          }) +
          flow('M28 60H292', R) +
          flow('M292 112H28', C) +
          label(25, 31, 'HOT IN') +
          label(247, 31, 'HOT OUT') +
          label(25, 140, 'COLD OUT') +
          label(244, 140, 'COLD IN');
        break;
      }
      case 78:
        s =
          grid +
          path(
            'M28 58V31H54V58H80V31H106V58H132V31H158V58H184V31H210V58H236V31H262V58H288',
            B,
            1.6,
          ) +
          path(
            curve((t) => 109 - 4 * Math.sin(10 * Math.PI * t)),
            G,
            1.8,
          ) +
          path('M28 109H288', D, 0.9, dash) +
          flow('M28 83H288', C) +
          label(24, 20, 'PWM SWITCH NODE') +
          label(24, 99, 'FILTERED DC OUTPUT') +
          label(26, 156, 'DUTY RATIO / CONTINUOUS CONDUCTION');
        break;
      case 79:
        s =
          grid +
          path(sine(0, 51, 11, 9), B, 0.9) +
          path(sine(0, 81, 11, 10), P, 0.9) +
          path(
            curve((t) => 123 - 16 * (Math.sin(18 * Math.PI * t) + Math.sin(20 * Math.PI * t))),
            C,
            1.5,
          ) +
          path(
            curve((t) => 123 - 32 * Math.abs(Math.cos(Math.PI * t))),
            G,
            0.8,
            dash,
          ) +
          path(
            curve((t) => 123 + 32 * Math.abs(Math.cos(Math.PI * t))),
            G,
            0.8,
            dash,
          ) +
          pulse(path('M28 95V150 M292 95V150', G, 0.8)) +
          label(24, 20, 'TWO NEARBY FREQUENCIES') +
          label(236, 93, 'BEATS');
        break;
      case 80: {
        const top = 'M20 50H90Q115 50 135 72H185Q205 50 230 50H300';
        const bottom = 'M20 122H90Q115 122 135 100H185Q205 122 230 122H300';
        s =
          path(top, B, 2) +
          path(bottom, B, 2) +
          many(5, (i) => {
            const y = 60 + i * 13,
              ny = 78 + i * 4;
            const d =
              'M24 ' + y + 'H90Q115 ' + y + ' 135 ' + ny + 'H185Q205 ' + y + ' 230 ' + y + 'H296';
            return path(d, D, 0.8) + flow(d, C);
          }) +
          path('M65 50V24H80V50 M160 72V44H175V72', G, 0.9) +
          label(24, 17, 'LARGER SECTION') +
          label(144, 35, 'LOWER P') +
          label(24, 150, 'CONTINUITY / HORIZONTAL IDEAL FLOW');
        break;
      }
      case 81: {
        s =
          rect(26, 110, 267, 31, '#27596e', B) +
          path('M26 110H293', C, 1.2) +
          many(3, (i) => {
            const x = 62 + i * 83,
              w = [10, 18, 30][i],
              h = [67, 37, 22][i],
              y = 110 - h;
            return (
              rect(x, y, w, 140 - y, '#235065', D) +
              path('M' + x + ' 27V141 M' + (x + w) + ' 27V141', B, 1.6) +
              path(
                'M' + x + ' ' + y + 'Q' + (x + w / 2) + ' ' + (y + 8) + ' ' + (x + w) + ' ' + y,
                C,
                1.4,
              ) +
              flow('M' + (x + w / 2) + ' 127V' + (y + 8), G)
            );
          }) +
          label(23, 17, 'WETTING LIQUID / CAPILLARY RISE') +
          label(24, 155, 'NARROWER TUBE / GREATER RISE');
        break;
      }
      case 82: {
        s =
          path('M160 36L100 112', R, 3) +
          path('M160 36L220 112', B, 3) +
          circ(160, 36, 5, G, 'none') +
          circ(100, 112, 4, B, 'none') +
          circ(220, 112, 4, B, 'none') +
          path('M100 112V137H146 M220 112V137H174', G, 1.2) +
          circ(160, 137, 14, '#213b50', G) +
          label(157, 140, 'V') +
          pulse(circ(160, 137, 19, 'none', C, 'opacity=".55"')) +
          label(115, 23, 'HOT JUNCTION') +
          label(63, 124, 'COLD') +
          label(226, 124, 'COLD') +
          label(111, 75, 'A') +
          label(204, 75, 'B') +
          label(22, 153, 'THERMOCOUPLE / VOLTAGE');
        break;
      }
      case 83: {
        const deflected = 'M160 38Q233 86 160 134';
        s =
          path('M160 38V134', D, 1.2, dash) +
          path('M160 38l-11 -13h22Z M160 134l-11 13h22Z', B, 1.2) +
          group(path(deflected, C, 3), 'nx-ob-buckle') +
          path('M160 8V22m0 0-4-6m4 6 4-6M160 164V150m0 0-4 6m4-6 4 6', G, 1.6) +
          label(176, 21, 'P') +
          label(176, 159, 'P') +
          label(24, 20, 'PINNED COLUMN') +
          label(195, 89, 'LATERAL DEFLECTION');
        break;
      }
      case 84: {
        s =
          path('M36 129H126 M36 43H126 M194 129H284 M194 60H284', B, 1.4) +
          path('M81 124V48l-5 8m5-8 5 8', P, 1.8) +
          flow('M81 124V48', P) +
          path('M126 43L194 60', D, 0.9, dash) +
          path('M239 65V124l-5 -8m5 8 5 -8', G, 1.6) +
          flow('M239 65V124', G) +
          label(22, 22, 'ABSORPTION') +
          label(211, 22, 'EMISSION') +
          label(131, 38, 'RELAXATION') +
          label(29, 145, 'GROUND STATE') +
          label(198, 145, 'GROUND STATE') +
          label(36, 74, 'EXCITATION') +
          label(245, 91, 'LIGHT');
        break;
      }
      default:
        throw new RangeError('Unknown extra scene');
    }
    return `<defs><clipPath id="${id}-extra"><rect x="10" y="8" width="300" height="156" rx="5"/></clipPath></defs><g clip-path="url(#${id}-extra)">${s}</g>`;
  }
  function selectTheme(roll) {
    const ids = [15, 16, 17, 18, 19, 35, 36, 37, 38, 39],
      weights = [250, 120, 70, 40, 20, 40, 25, 15, 12, 8];
    let edge = 0;
    for (let i = 0; i < weights.length; i++) {
      edge += weights[i];
      if (roll < edge / 10000) return ids[i];
    }
    const normalIds = Array.from({ length: rows.length }, (_, i) => i).filter(
      (i) => !ids.includes(i),
    );
    const n = Math.min(
      normalIds.length - 1,
      Math.max(0, Math.floor(((roll - 0.06) / 0.94) * normalIds.length)),
    );
    return normalIds[n];
  }
  extraThemes.forEach(([codes, title, english, color], i) => {
    rows.push([codes, title, english, color, () => extraScene(i, 'nxscene' + ++sceneSerial)]);
  });
  const rareIds = [15, 16, 17, 18, 19, 35, 36, 37, 38, 39];
  const index = selectTheme(random());
  const facts = [
    [
      '相対湿度は、その気温での飽和水蒸気圧に対する水蒸気圧の割合です。',
      '雨滴は雲粒が成長することで生じます。',
    ],
    [
      'ジェット気流は対流圏上部などを流れる強い帯状の風です。',
      '気圧傾度力とコリオリ力がつり合う風を地衡風と呼びます。',
    ],
    [
      '月相は月・地球・太陽の位置関係によって変化します。',
      '地球の自転軸は公転面の法線に対して約23.4度傾いています。',
    ],
    [
      '太陽フレアは太陽大気で起こる急激なエネルギー解放現象です。',
      '太陽風は太陽から流れ出すプラズマです。',
    ],
    [
      '二酸化炭素は地表から放射される赤外線の一部を吸収します。',
      'PM2.5は粒径2.5マイクロメートルを基準に捕集される微小粒子状物質です。',
    ],
    ['潮汐には主に月と太陽の重力が関わります。', '海水の密度は水温・塩分・圧力に依存します。'],
    [
      '河川の流量は単位時間に断面を通過する水の体積です。',
      '浄水処理では原水の性質に応じて凝集・沈殿・ろ過などを組み合わせます。',
    ],
    ['P波はS波より一般に速く伝わります。', '地球の外核は液体で、S波は液体中を伝わりません。'],
    [
      '平衡三相交流では各相の位相が120度ずれています。',
      '風が持つ運動エネルギーの通過率は、密度と面積が一定なら風速の3乗に比例します。',
    ],
    [
      '物価指数は選定した財やサービスの価格の変化を表します。',
      '実質GDPは価格変動の影響を除いて生産活動の変化を把握する指標です。',
    ],
    [
      '光合成は光エネルギーを利用して有機物を合成する過程です。',
      '土壌の空隙には水や空気が存在し、植物の生育に関わります。',
    ],
    [
      '電動機は電気エネルギーを機械エネルギーに変換します。',
      '都市のヒートアイランド現象には土地被覆や人工排熱などが関わります。',
    ],
    [
      '極軌道衛星は高緯度を含む広い範囲を繰り返し観測できます。',
      '地球観測には反射した太陽光や地表からの熱放射などが利用されます。',
    ],
    [
      '人口密度は人口を面積で割った指標です。',
      '年齢構成の異なる集団を比較するときには年齢調整率が用いられます。',
    ],
    ['電磁波は真空中を光速で伝わります。', '光ファイバーは屈折率の差を利用して光を導波します。'],
    [
      'オーロラの緑色の光は主に酸素原子の発光によるものです。',
      'オーロラは磁気圏から大気に入射する粒子と大気成分の相互作用で発光します。',
    ],
    [
      '皆既日食では月が太陽の光球を覆い、コロナが見えることがあります。',
      '太陽が完全に隠れる皆既の時間以外は、適切な日食観察用の遮光器具が必要です。',
    ],
    [
      '流星は宇宙から飛来した物質が大気中で発光する現象です。',
      '流星群は地球が彗星などに由来するダストの流れを通過するときに見られます。',
    ],
    [
      '超新星は恒星の進化に伴う大規模な爆発現象です。',
      '大質量星の中心核が重力崩壊して超新星を起こす場合があります。',
    ],
    [
      '気象・地震・海洋などの観測値を比較するには時刻・地点・単位の整合が重要です。',
      '欠測値はゼロとは異なり、有効な観測値が得られていないことを示します。',
    ],
  ];
  // Indices 0–1 are retained solely for exact replay of existing history.
  // New launches draw from 200 contemporary applied notes, ten per theme.
  const appliedNoteCount = 10;
  // Build only the notes needed by the scene being drawn.
  // prettier-ignore
  const appliedFacts = [
    () => [["WX.01","最高気温","気象庁の地上観測では日最高気温を集計します。平年との比較は猛暑や冷夏の評価に役立ち、学校の屋外活動や施設の冷房計画にも応用できます。熱中症の判断には暑さ指数も必要です。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.19","降水量","気象庁が集計する降水量は、多雨・少雨の評価に使われます。自治体では雨水排水設備の運用や水資源管理を検討する際、河川水位などと組み合わせると役立ちます。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.20","最大1時間降水量","気象庁は日最大1時間降水量を短時間の強雨を捉える防災指標として提供します。道路冠水や排水ポンプ運転の検討では総雨量とともに雨の集中度を確認します。","気象庁・気象データの解説","https://www.data.jma.go.jp/stats/data/mdrr/faq/index_k.html","https://open-meteo.com/en/docs"],["WX.17","最大瞬間風速","気象庁の地上気象観測の風データは強風状況の把握に使えます。最大瞬間風速を確認することで、工事現場の仮設物やクレーン作業の安全管理に活用できます。作業中止基準は別途確認します。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.24","日照時間","気象庁は日照時間を気候評価の資料として集計しています。農業の生育評価や建物の日照環境を検討する手がかりになり、日射量と併用すると太陽エネルギーの条件も分析できます。","気象庁・気象観測統計","https://www.jma.go.jp/jma/kishou/know/faq/faq17.html","https://www.data.jma.go.jp/developer/index.html"],["WX.10","露点温度","空調設備で結露を防ぐには、冷却配管や吹出口の表面温度を露点と比較します。NEXUSの露点温度と室内測定値を使い分ければ、建物の断熱・除湿設計を考える入口になります。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.23","積雪深","気象庁の積雪深観測は雪害対策の基礎です。道路除雪や屋根の積雪管理では深さだけでなく雪の密度、降雪予測、構造の許容荷重も必要です。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"],["WX.33","視程","空港では視程などの気象情報を運航判断に利用します。霧で視界が狭まると計器進入が重要になります。NEXUSの代表地点値は空港固有の滑走路視距離の代わりにはなりません。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"],["WX.45","冷房度日 基準24℃","冷房度日は冷房需要の気温要因を年度間で比較する方法です。公共施設の電力使用量が増えたとき、猛暑の影響と設備効率の変化を分けて考える分析に応用できます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["WX.25","全天日射量","全天日射量は太陽光発電だけでなく建物の冷房負荷にも関係します。気象データと外壁・窓の方位を組み合わせることで、日よけや高断熱化の設計効果を考えられます。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"]],
    () => [["UP.02","850hPa気温","気象庁は毎日9時・21時にラジオゾンデ観測を行い、数値予報に利用します。850hPaの気温は下層への寒気の流入や降雪の可能性を検討する材料の一つです。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.04","500hPa気温","気象庁の上空観測は天気予報を支えます。500hPa気温と地上付近の暖湿な空気を比較すると、大気の不安定さを評価し、雷雨の予測を考える手がかりになります。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.08","850hPa湿度","毎日2回のラジオゾンデ観測で湿度も測定します。850hPaの湿度と風を組み合わせれば、水蒸気の流入や前線付近の降水発生の条件を調べられます。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.19","300hPa風速","気象庁の高層風観測は航空機の運航管理にも使われます。300hPa付近の強風分布はジェット気流を捉える材料で、飛行経路や燃料消費を検討する上で重要です。","気象庁・ラジオゾンデ高層観測","https://www.jma.go.jp/jma/kishou/know/upper/kaisetsu.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["CLM.01","北極振動 AO 日指数","NOAA気候予測センターは日別の北極振動指数と予測を公表しています。極域と中緯度の大気循環を把握し、寒気の南下を考える材料にできますが、日本の気温を指数だけで決定できません。","NOAA気候予測センター・北極振動","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao.shtml","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao_body.html"],["UP.06","850hPa相当温位","850hPa相当温位は暖かく湿った空気の流入を捉える材料です。梅雨前線の大雨を考察するとき、風向や水蒸気量と重ねて雨を生む空気の供給経路を調べます。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://open-meteo.com/en/docs"],["UP.13","500hPa高度","気象庁は500hPa等圧面天気図を作成します。高度の谷と尾根から上空の大気の流れを読み、地上の低気圧や前線の発達を考える手がかりにします。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.25","CAPE","CAPEは空気塊の浮力による対流のエネルギーを見積もる指標です。雷雨の発達可能性を考える際、風の鉛直変化や持ち上げのきっかけと併せて評価します。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://www.jma.go.jp/jma/menu/arcdata.html"],["UP.30","可降水量","可降水量は大気柱に含まれる水蒸気の総量に相当します。集中豪雨を考える際、湿った空気の流入と上昇を比較します。水蒸気が多いだけで豪雨になるとは限りません。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://open-meteo.com/en/docs"],["UP.24","0℃高度","上空の0℃高度は雲の氷相や降水の種類を考える材料です。航空機の着氷リスクの評価にも関連しますが、実際の運航は専用の気象情報を使います。","気象庁・高層天気図","https://www.jma.go.jp/jma/kishou/know/kurashi/upper_map.html","https://www.jma.go.jp/jma/menu/arcdata.html"]],
    () => [["AST.01","日の出時刻","国立天文台の暦計算室では地点・日付別の日の出時刻を算出できます。屋外作業開始や照明の点灯消灯時刻を計画する際の参考となります。実際の明るさは天候にも左右されます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.03","太陽南中時刻","国立天文台は太陽の南中時刻を計算できるサービスを提供しています。太陽高度の変化と合わせ、日影や太陽光パネルに影がかかる時間帯を検討する例があります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.09","市民薄明開始","市民薄明は太陽中心の伏角6度を境に定義されます。国立天文台の暦計算は屋外活動や照明計画の参考になります。照明の法定基準や実際の照度とは別の指標です。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.15","月齢","国立天文台は月齢を日付ごとに計算します。天体写真の観測日を決める際、月明かりの影響を避ける候補日を選ぶのに役立ちます。月の出入りと合わせて判断します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.27","二十四節気","国立天文台が発行する暦象年表には二十四節気が掲載されます。季節行事の暦や農作業の時期を考える参考ですが、実際の播種時期は地温・天候などを確認して決めます。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.06","日の入り方位","国立天文台の方位計算は日没の方向を調べることができます。高層ビルの間から夕日を撮影する位置や、西日を受ける建物の遮蔽計画を考える参考になります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.07","可照時間","可照時間は晴天で地平線まで見通せる場合の昼の長さです。高緯度と低緯度の太陽光利用の季節差を考えるとき、実際の日照時間や日射量と区別して使います。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.08","可照時間前日差","昼の長さが前日より何分変わったかを追うと、春秋と夏冬で季節の進み方が異なることが分かります。照明の年間タイマー設定を考えるための応用例です。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.10","市民薄明終了","市民薄明終了は太陽中心が地平線下6度に達する境界です。屋外照明の点灯計画の参考になりますが、道路照明の必要照度は現地条件と設計基準から決めます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.11","航海薄明開始","航海薄明は太陽の伏角12度を境とする区分です。海面の水平線と星を同時に観察できる時間帯を計画する際に関係します。現代の航海では電子航法や気象情報も用います。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"]],
    () => [["SW.01","太陽黒点数","NOAA宇宙天気予報センターは黒点数を含む太陽活動の指標を継続公表します。黒点の変化は活動状況を把握する手がかりとなり、フレア等の監視計画に利用できます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"],["SW.02","F10.7太陽電波フラックス","NOAAの太陽電波フラックス資料は太陽活動の変化を追うためのデータです。高層大気の状態を評価するモデルの入力にも関連し、衛星運用の環境評価に役立ちます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"],["SW.04","最大フレア等級","NOAAは太陽フレアに伴う電波障害をR尺度で通知します。フレア等級の監視は、航空・船舶などで用いる短波通信の障害リスクを調べる材料です。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/products/goes-x-ray-flux"],["SW.06","太陽風速度","NOAAは地球上流の太陽風データなどを公開しています。速度と磁場の向き等を組み合わせて地磁気擾乱の可能性を判断し、衛星・電力分野への警戒につなげます。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.20","電離圏TEC","電離圏の電子量TECは衛星測位信号の遅延に関係します。宇宙天気による測位精度の悪化を調べる際に有用です。NEXUSのTECは同化解析系列で、現地の直接実測とは区別します。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/glotec"],["SW.03","太陽X線フラックス","太陽X線の強度はNOAAの短波通信障害尺度と関係します。航空機の長距離通信のリスクを考えるとき、太陽の活動と地球の昼側に着目する理由が分かります。","NOAA・宇宙天気警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.18","陽子フラックス","高エネルギー陽子の増加は宇宙放射線環境の変化を示します。衛星の運用や高緯度航空便への影響を評価する材料になり、NOAAの放射線嵐情報と併せて確認できます。","NOAA・宇宙天気警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.19","電子フラックス","NOAAは静止軌道のGOES衛星で電子フラックスを測定します。高エネルギー電子による衛星内部の帯電リスクを監視する材料で、宇宙機の故障対策を学べます。","NOAA・GOES電子フラックス","https://www.spaceweather.gov/products/goes-electron-flux","https://www.swpc.noaa.gov/products/goes-electron-flux"],["SW.34","新活動領域数","太陽表面の活動領域を継続的に追跡することで、フレアが起こりうる領域を監視できます。NOAAの活動領域資料は、宇宙天気予報の判断材料の一つです。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-and-geophysical-activity-summary"],["SW.05","M級以上フレア数","M級以上のフレア発生数を日別に追うと太陽活動の変化を比較できます。ただし通信への影響は発生数だけでなく強度、位置、地球側の条件にも左右されます。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-cycle-progression"]],
    () => [["AIR.01","PM2.5","環境省のPM2.5環境基準は年平均15μg/m³以下かつ日平均35μg/m³以下です。自治体の常時監視は汚染状況を把握し、住民への情報提供に活用されます。モデル値を測定局の基準適合判定に代用しません。","環境省・PM2.5情報","https://www.env.go.jp/air/osen/pm/info.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.04","NO₂","大気汚染の常時監視では窒素酸化物などの濃度を把握します。NO₂の変動を交通量や気象条件と比較することで、道路沿道の汚染対策を検討する材料になります。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.07","SO₂","自治体が行う大気常時監視の目的には、環境基準に照らした評価があります。SO₂は燃焼排出等の影響を調べる項目で、設備や燃料の対策効果を評価する例があります。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.09","O₃","オゾン濃度は光化学反応の進行を考える材料です。日射・気温・風と比較して高濃度になりやすい条件を調べられます。日本の光化学オキシダントの基準とO₃単独のモデル値は区別します。","環境省・大気常時監視処理基準","https://www.env.go.jp/hourei/04/000073.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["GHG.01","全球二酸化炭素（CO₂） 月平均濃度","NOAA地球監視研究所は全球の月平均CO₂濃度を公開します。排出削減策と大気中濃度の推移を考える基礎になりますが、濃度は排出量そのものではなく、吸収源などにも影響されます。","NOAA地球監視研究所・全球CO₂","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["AIR.12","黄砂濃度","気象庁は衛星や地上の測器で黄砂などの粒子を観測します。大陸から飛来する粒子の広がりを把握し、屋外作業や大気環境情報の判断材料にできます。","気象庁・黄砂観測","https://www.jma.go.jp/jma/kishou/know/env/kosahp/4-4kosa.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.13","エアロゾル光学的厚さ","気象衛星センターはひまわり等の可視データから海域のエーロゾル光学的厚さを算出します。大気全体の粒子による光の弱まりを捉える指標で、地上のPM2.5濃度とは違います。","気象庁・衛星エーロゾル光学的厚さ","https://www.data.jma.go.jp/mscweb/ja/prod/product_aero.html","https://www.city.osaka.lg.jp/kankyo/page/0000600433.html"],["AIR.23","PM2.5／PM10 日平均濃度比","PM2.5とPM10の比を比較すると、細かい粒子が相対的に多い日を見つけられます。黄砂や燃焼由来粒子を調べる入り口ですが、比だけで発生源を断定できません。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/air-quality-api"],["AIR.28","UV指数6以上の時刻数","UV指数6以上の時間数は強い紫外線にさらされる可能性のある時間帯を把握する応用指標です。屋外作業の時間配分や日よけの検討では実際の予報も確認します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/air-quality-api"],["GHG.04","全球六フッ化硫黄（SF₆） 月平均濃度","六フッ化硫黄は電力設備の絶縁などに用いられ、温室効果も大きいガスです。全球濃度を追うことは漏えい抑制や代替絶縁技術の背景を理解する手がかりになります。","指標台帳・原典候補","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"]],
    () => [["SEA.08","実測潮位（時別）","気象庁は潮位を観測し、基準面からの海面高さを公開します。高潮時の浸水リスクや港湾利用の検討では、推算潮位と実測潮位を基準面をそろえて比較します。","気象庁・潮汐と海面水位","https://www.data.jma.go.jp/kaiyou/db/tide/knowledge/tide/yougo.html","https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"],["SEA.09","潮位偏差","推算潮位との差である潮位偏差は、気象などによる海面の変動を調べる手がかりです。高潮対策では台風や低気圧時の偏差と標高基準の潮位を確認します。","気象庁・潮汐と海面水位","https://www.data.jma.go.jp/kaiyou/db/tide/knowledge/tide/yougo.html","https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"],["SEA.10","有義波高","気象庁は波浪観測情報を1時間ごとに更新しています。有義波高は海上作業や船舶運航の安全性を考える材料で、周期・波向・予報も併せて利用します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.13","うねり波高","遠くの低気圧などで発生したうねりは、現地の風が弱くても到達します。気象庁の波浪情報を海岸工事・船舶の運航可否の検討に用いる際は、風浪だけでなくうねりを確認します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.32","Niño 3 海面水温 月平年差","気象庁は毎月10日頃、エルニーニョ監視速報を公表しています。NINO.3海域の海面水温偏差を監視して季節的な天候の見通しを考えます。日本の天候は他の要因にも左右されます。","気象庁・エルニーニョ監視","https://www.data.jma.go.jp/cpd/elnino/","https://www.cpc.ncep.noaa.gov/data/indices/index.shtml"],["SEA.15","海面水温","海面水温は大気と海の熱交換や台風の発達を考える基礎資料です。台風進路上の水温を調べる際は、海の深い層の熱や上空の風も重要になります。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.18","海流速度","海流速度は漂流物の移動を考えるときの重要な情報です。捜索や海洋汚染の拡散予測では風、波、時刻による流れの変化を含む専用モデルを使います。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.20","海水中溶存酸素","海水中の溶存酸素は魚介類の生息環境を考える指標です。夏の大阪湾などの貧酸素化を検討するとき、底層の水温・塩分・水質も併せて評価します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://www.pref.osaka.lg.jp/o120070/kankyohozen/osaka-wan/sokuho_sea_r8.html"],["SEA.11","平均波周期","同じ波高でも周期が違うと船の揺れや構造物への作用が変わります。波周期は海上施工の稼働率や港湾構造物の検討に関係する基本量です。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"],["SEA.47","大阪湾モデル 気圧による海面高度変化 日平均","気圧が下がると海面が上昇する効果があります。大阪湾モデルの気圧による海面高度変化は高潮の原因を分けて考える材料で、風による吹き寄せも別に評価します。","気象庁・海洋情報","https://www.jma.go.jp/jma/menu/bunyasea.html","https://open-meteo.com/en/docs/marine-weather-api"]],
    () => [["RIV.01","淀川水位（枚方）","国土交通省の川の防災情報では河川水位などを公表します。枚方の淀川水位は流域の洪水状況を知る材料で、自治体の避難情報や水防活動は指定水位・予測等も踏まえて判断します。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"],["RIV.03","淀川流量（高浜）","河川の流量は水資源管理と洪水分析の基本資料です。淀川の高浜流量を降水量・ダム放流と比較すれば、下流の取水や洪水時の流況を検討する手がかりになります。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"],["RIV.10","日吉ダム放流量","国土交通省の川の防災情報ではダム放流も確認できます。日吉ダムの放流量は下流の水位変化を考える材料です。ダム操作は規則・流入予測・貯水状況に基づいて行われます。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.12","桂川濁度（渡月橋）","国土交通省は一級河川の水質状況を調査・公表しています。桂川の濁度は土砂や浮遊物の影響を把握する手がかりで、浄水場では原水水質に応じた処理条件の検討に役立ちます。","国土交通省・河川水質の現況","https://www.mlit.go.jp/river/toukei_chousa/kankyo/kankyou/suisitu/index.html","https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"],["WAT.02","日本 安全に管理された飲料水サービス利用人口割合（年次）","国連SDG6は2030年までの安全で手頃な飲料水への普遍的アクセスを目指します。世界銀行の年次系列で安全に管理された飲料水の利用率を比較し、水供給の課題を把握できます。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.H2O.SMDW.ZS"],["RIV.06","琵琶湖水位（6時）","琵琶湖の水位は淀川水系の水資源を理解する重要な資料です。渇水や洪水時には流入・流出、瀬田川洗堰の操作などを含めた水系全体の管理が必要です。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.09","日吉ダム貯水率","水資源機構は管理ダムの利水容量に対する貯水率を公表します。渇水時の水供給調整を理解する手がかりで、日吉ダムを見る際は貯水率の分母も確認します。","水資源機構・水源情報","https://www.water.go.jp/honsya/honsya/suigen/junpo/","https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"],["RIV.15","淀川水位基準区分（枚方）","国土交通省は河川の水位に応じた防災情報を提供しています。枚方の水位を基準区分と合わせて見ることで洪水の警戒段階を学べます。避難は公式情報に従います。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"],["RIV.18","淀川下流流量予報（四分位範囲）","流量予報の四分位範囲は予測のばらつきを示す資料です。洪水対策の検討では中央値だけでなく上振れも考慮します。これは観測流量や公式の避難判断基準とは別です。","国土交通省・川の防災情報","https://www.river.go.jp/portal/","https://open-meteo.com/en/docs/flood-api"],["WAT.08","日本 水ストレス（利用可能淡水資源に対する取水）（年次）","SDG6の水ストレス指標は利用可能な淡水資源に対する取水の負荷を測ります。取水設備の拡張と節水・再利用の必要性を国際比較する材料になります。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/ER.H2O.FWST.ZS"]],
    () => [["EQ.03","国内有感地震数","気象庁は地域の地震活動を月ごとに取りまとめます。有感地震数は活動状況を知る手がかりですが、件数の増加だけで大地震の時期を予知することはできません。","気象庁・地震の活動状況","https://www.data.jma.go.jp/eqev/data/","https://xml.kishou.go.jp/xmlpull.html"],["EQ.07","国内最大震度","気象庁の地震情報では震度を発表します。最大震度は地震後の被害把握や設備点検の優先順位を考える材料です。マグニチュードとは異なり、地点の揺れの強さを表します。","気象庁・地震情報","https://www.jma.go.jp/jma/kishou/know/jishin/joho/seisinfo.html","https://xml.kishou.go.jp/xmlpull.html"],["EQ.10","長周期地震動最大階級","気象庁は高層建物の防災対応を支援するため長周期地震動階級を発表します。地震後の高層階の被害確認やエレベーター等の安全確認を検討する参考になります。","気象庁・地震津波防災","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/eew/data/ltpgm_explain/data/past/past_list.html"],["EQ.11","津波情報","気象庁の津波情報は沿岸地域の防災行動を支援します。到達予想や観測された津波の高さを公表し、自治体や住民の避難判断に活用されます。現地では公式の警報・避難指示を優先します。","気象庁・地震津波防災","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml"],["EQ.14","代表火山噴火警戒レベル","気象庁の火山情報に含まれる噴火警戒レベルは、対象火山ごとの警戒範囲や防災対応を伝える指標です。登山や火山周辺の施設管理では最新の規制と併せて確認します。","気象庁・知識解説","https://www.jma.go.jp/jma/menu/menuknowledge.html","https://www.data.jma.go.jp/vois/data/report/activity_info/506.html"],["EQ.01","世界M4.5以上地震数","USGSは世界の地震イベントを検索できるカタログを提供しています。同じ規模・期間・地域条件で件数を集計すれば、地震活動の違いを比較できます。検出能力の差にも注意します。","USGS・地震カタログ","https://earthquake.usgs.gov/fdsnws/event/1/","https://earthquake.usgs.gov/fdsnws/event/1/"],["EQ.08","最大規模地震の深さ","地震の深さはプレートの沈み込みや地表の揺れの理解に重要です。震源の深さと地図上の位置を重ねて、地下のプレート形状を考える研究につなげられます。","USGS・地震カタログ","https://earthquake.usgs.gov/fdsnws/event/1/","https://earthquake.usgs.gov/fdsnws/event/1/"],["EQ.13","代表火山火山性地震数","気象庁は火山活動を地震計などで監視しています。火山性地震数の変化は地下の活動を考える材料ですが、噴火警戒の判断には地殻変動や火山ガス等も必要です。","気象庁・地震津波火山情報","https://www.jma.go.jp/jma/menu/bunyaeq.html","https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506"],["EQ.19","全球 M4.5以上 浅発地震数（70km未満）","世界の浅い地震だけを抽出すると、地表近くの活動帯の分布を学べます。構造物の被害評価では深さ以外に規模、距離、地盤、建物の特性も重要です。","USGS・地震カタログ","https://earthquake.usgs.gov/fdsnws/event/1/","https://earthquake.usgs.gov/fdsnws/event/1/"],["EQ.15","地球自転LOD","地球の自転速度はわずかに変動し、一日の長さLODにも現れます。精密な天体観測や衛星測位の座標・時刻の整合に関係する地球回転パラメータです。","指標台帳・原典候補","https://maia.usno.navy.mil/products/bulletin-a","https://maia.usno.navy.mil/products/bulletin-a"]],
    () => [["PWR.01","関西電力需要","関西電力送配電はエリア需要と電源別供給実績を公表しています。需要の時間変化は発電と消費のバランスを理解し、事業所のピーク電力対策を考える材料になります。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"],["PWR.07","予備率","関西電力送配電のでんき予報は電力需給の見通しを伝えます。予備率は供給余力を考える指標で、設備故障や需要増加に備える余裕の確保が重要です。","関西電力送配電・でんき予報","https://www.kansai-td.co.jp/denkiyoho/","https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"],["PWR.08","太陽光発電出力","関西エリアの太陽光発電出力は需給実績で確認できます。日中の変動を需要や蓄電池・揚水と比較し、再エネを活用しながら需給を調整する仕組みを理解できます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["SOL.02","南向き30°傾斜面日射 日積算","傾斜面日射のモデル値は太陽光パネルの設置条件を比較する際に使えます。南向き30度の推計日射を発電量試算に利用できますが、現地の影や汚れ、温度損失も考慮します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["WND.02","地上120m風速 日平均","高度別風速のモデル情報は風力発電の候補地を絞る際の参考です。120m風速を地表風速と区別し、実際の風車選定では現地観測・乱流・極端風などの評価も必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["PWR.14","揚水発電出力","揚水発電は水を高い場所へ蓄え、需要が大きい時間に発電する仕組みです。関西の発電実績を太陽光や需要と重ねると、電力を時間的に移す役割を考えられます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["PWR.16","蓄電池充放電","蓄電池は充電と放電を切り替えて需給調整に利用できます。出力の時系列を見ると余剰電力の活用を考えられます。瞬時の出力と蓄電容量は別の量です。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["PWR.17","連系線潮流","地域間連系線は電力エリア間の電力融通に関係します。関西の潮流を他地域の需要や再エネ出力と比較すると、広域で需給を調整する仕組みが見えてきます。","関西電力送配電・需給実績","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"],["WND.03","地上180m風速 日平均","大型洋上風車ではハブ高さ付近の風況が重要です。180mのモデル風速は候補地比較の参考となり、実機設計ではライダー観測や極端風、波浪等も確認します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/about/special/johoteikyo/energykihonkeikaku2025_02.html","https://open-meteo.com/en/docs/dwd-api"],["PWR.18","再エネ比率","第7次エネルギー基本計画は2040年度の電源構成を展望し、再エネの最大限導入を掲げます。日々の関西再エネ比率は運用の変動を学ぶ資料で、全国の年次目標とは区別します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/about/special/johoteikyo/energykihonkeikaku2025_02.html","https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"]],
    () => [["FIN.07","ドル円","日本銀行は毎営業日の取引終了後に外国為替市況を公表しています。ドル円の変化は海外から機器・燃料を調達する企業の円換算費用を見積もる際の材料になります。","日本銀行・外国為替市況","https://www.boj.or.jp/statistics/market/forex/fxdaily/","https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html"],["FIN.28","日本 消費者物価上昇率（年次）","総務省統計局は店舗等の価格を毎月調べ、消費者物価指数を作成します。年次の物価上昇率は物価の推移を知る資料で、金融政策や年金等の見直しの背景を考えるのに役立ちます。","総務省統計局・小売物価統計調査","https://www.stat.go.jp/data/kouri/doukou/","https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG"],["FIN.27","日本 実質GDP成長率（年次）","世界銀行WDIの年次実質GDP成長率は国際的な経済成長の比較に用いる系列です。物価の変化を除いた生産活動の動きを把握し、投資や公共事業計画の経済前提を検討できます。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG"],["TRD.01","日本 商品輸出総額（年次）","財務省は日本の輸出入の貿易統計を公表しています。年次の商品輸出総額は海外需要への依存や輸出産業の動向を比較する材料です。世界銀行系列と国内原表の通貨・定義を区別します。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TX.VAL.MRCH.CD.WT"],["TRD.08","日本 商品輸入に占める燃料割合（年次）","財務省貿易統計は輸入品目の内訳も調べられます。燃料輸入の割合を比較することで、エネルギー価格や為替変動が輸入費用に与える影響を検討できます。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TM.VAL.FUEL.ZS.UN"],["FIN.14","WTI原油","原油価格の変化は輸入燃料や石油化学原料の費用を考える材料です。WTIは米国の代表的な原油指標で、日本の実際の調達価格や為替を直接表すわけではありません。","指標台帳・原典候補","https://fred.stlouisfed.org/series/DCOILWTICO","https://fred.stlouisfed.org/series/DCOILWTICO"],["FIN.68","米国債10年−2年利回り差","米国の10年債と2年債の利回り差は金融市場が織り込む将来の金利環境を考える材料です。景気の見通しに用いる例がありますが、差だけで景気後退を確定できません。","指標台帳・原典候補","https://home.treasury.gov/treasury-daily-interest-rate-xml-feed","https://home.treasury.gov/treasury-daily-interest-rate-xml-feed"],["FIN.36","日本 研究開発支出の対GDP比（年次）","研究開発支出のGDP比は国の研究投資の規模を経済全体と比較する指標です。研究者数や特許、事業化を重ねることで、技術開発への資源配分を考えられます。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/GB.XPD.RSDV.GD.ZS"],["TRD.04","日本 商品交易条件指数（2015年=100）（年次）","輸出価格と輸入価格の比である交易条件は、同じ輸出でどれだけ輸入できるかを考える材料です。燃料高や為替による所得への影響を分析する際は価格指数の定義も確認します。","財務省・貿易統計","https://www.customs.go.jp/toukei/info/","https://data.worldbank.org/indicator/TT.PRI.MRCH.XD.WD"],["FIN.35","日本 対内直接投資純流入の対GDP比（年次）","対内直接投資のGDP比は海外企業による事業拠点や資本投資の動きを比較する資料です。半導体工場や研究拠点の誘致を考える際、投資額と雇用効果は別々に評価します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS"]],
    () => [["BIO.01","桜開花","気象庁は統一基準で桜の開花日を観測します。各地の開花時期を比較して季節進行や気候の違いを把握し、地域の行事・観光計画の参考にもできます。","気象庁・生物季節観測","https://www.data.jma.go.jp/sakura/data/index.html","https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html"],["AGR.04","日本 穀物単収（年次）","農林水産省の作況調査では作物の単位面積当たり収穫量も調べます。単収の比較は天候や栽培条件による生産性の変動を評価する材料で、農業施策の検討に役立ちます。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://data.worldbank.org/indicator/AG.YLD.CREL.KG?locations=JP"],["AGR.10","日本 穀物生産量（年次）","農林水産省は収穫期の作物統計を公表します。穀物生産量は国内供給能力を評価する材料です。世界銀行の年次系列は対象穀物の範囲を確認して国際比較に用います。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://data.worldbank.org/indicator/AG.PRD.CREL.MT"],["SOIL.05","土壌水分 0–1cm 日平均","土壌水分のモデル値は畑の乾燥状況を考える手がかりです。浅い層の水分を降水・蒸発散と併せて見れば、灌水の必要性の検討に役立ちます。実際の灌水は現地測定も行います。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["SOIL.12","土壌水分 0–27cm 層平均","作物の根が利用する水を考える際は地表だけでなく土壌層の水分も重要です。0〜27cm層平均モデル値は乾燥の進行を比較する参考で、土質や作物による差を考慮します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["BIO.08","積算気温","積算気温は作物の生育が進む温度条件を比較する手がかりです。収穫時期の推定などに応用されますが、作物別の基準温度や品種、日照、水分も考慮します。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://open-meteo.com/en/docs/historical-weather-api"],["BIO.09","有効積算温度","有効積算温度は基準温度を超えた温度を積み上げる考え方です。害虫の発育時期や作物の生育予測に応用され、対象生物に合った基準を設定します。","農林水産省・作況調査","https://www.maff.go.jp/j/tokei/kouhyou/sakumotu/sakkyou_kome/gaiyou/index.html","https://open-meteo.com/en/docs/historical-weather-api"],["SOIL.10","地表面最低温度","地表面の最低温度は放射冷却による霜の可能性を考える材料です。果樹園の霜対策ではモデルだけでなく作物の高さの実測温度や風も確認します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs"],["AGR.12","日本 養殖生産量（年次）","養殖生産量は天然漁獲と区別して水産物の供給を評価する指標です。養殖の拡大と環境負荷を考える際、水温・酸素・飼料などの条件を併せて調べます。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/ER.FSH.AQUA.MT"],["AGR.06","日本 耕地面積当たり肥料消費（年次）","耕地面積当たり肥料消費は農業投入量の比較に役立ちます。収量を維持しつつ水質や温室効果ガスへの影響を抑えるには、土壌診断や施肥効率も重要です。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/AG.CON.FERT.ZS?locations=JP"]],
    () => [["IND.01","日本 製造業付加価値の対GDP比（年次）","世界銀行WDIは製造業の付加価値がGDPに占める割合を年次で提供します。産業構造や製造業の経済的な重要性を比較し、産業振興策の論点を整理するのに使えます。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NV.IND.MANF.ZS"],["IND.08","日本 港湾コンテナ取扱量（年次）","国土交通省の港湾調査ではコンテナ個数などを集計します。港湾計画の将来貨物量推計や物流施策に用いられ、岸壁・ヤードなどの能力を考える基礎資料になります。","国土交通省・港湾調査","https://www.mlit.go.jp/k-toukei/kouwan.html","https://data.worldbank.org/indicator/IS.SHP.GOOD.TU"],["IND.10","日本 鉄道旅客輸送人キロ（年次）","国土交通省の鉄道輸送統計では旅客人キロを月ごとに公表します。輸送した人数だけでなく移動距離を含めた需要を分析し、交通網の整備や輸送力検討の参考にできます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.PASG.KM"],["URB.01","日本 陸地面積当たり人口密度（年次）","総務省の国勢調査は5年ごとに地域の人口を把握し、人口密度を調べられます。公共施設や交通・防災の需要を検討する資料です。NEXUSの世界銀行年次値は国勢調査そのものではありません。","総務省統計局・人口密度","https://www.stat.go.jp/library/faq/faq02/faq02a14.html","https://data.worldbank.org/indicator/EN.POP.DNST"],["URB.04","日本 標高5m未満の陸地面積割合（年次）","SDG11は都市の安全性と持続可能性の向上を目指します。標高5m未満の陸地割合は低地の分布を考える参考です。実際の高潮・洪水リスクには堤防や浸水想定、人口分布も必要です。","国連・2030年に向けた17のSDGs","https://sdgs.un.org/goals","https://data.worldbank.org/indicator/AG.LND.EL5M.ZS"],["IND.07","日本 登録航空会社の航空貨物輸送量（年次）","航空貨物輸送量は高付加価値製品や緊急物資の物流を考える資料です。空港の貨物施設の容量を検討するときは便数、季節変動、貨物の性質も確認します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IS.AIR.GOOD.MT.K1"],["IND.11","日本 鉄道貨物輸送トンキロ（年次）","国土交通省の鉄道輸送統計は貨物輸送量を扱います。トンキロで道路輸送と比較すれば、鉄道へのモーダルシフトや物流効率の検討につなげられます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.GOOD.MT.K6"],["IND.09","日本 鉄道路線総延長（年次）","鉄道路線総延長は交通基盤の規模を捉える資料です。人口や駅へのアクセスと併せて見ると、地域交通の整備や維持管理の課題を考えられます。","国土交通省・鉄道輸送統計調査","https://www.mlit.go.jp/k-toukei/tetudouyusou.html","https://data.worldbank.org/indicator/IS.RRS.TOTL.KM"],["IND.05","日本 製造品輸出に占めるハイテク製品割合（年次）","ハイテク製品の輸出割合は産業の技術集約度を考える入口です。電子機器の輸出額だけで国内の研究力を判断せず、部品の供給網や付加価値も確認します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS"],["URB.02","日本 都市人口増加率（年次）","都市人口の増加率を追うと上下水道、学校、交通などの需要変化を考えられます。施設の更新計画では全国値だけでなく自治体の地区別人口推計を使います。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/SP.URB.GROW"]],
    () => [["GLB.06","世界主要地点の日最高気温","世界主要地点の最高気温を同一モデル・時刻基準で比較すると、暑熱条件の地域差を検討できます。建築の冷房負荷の比較には日射・湿度等も必要で、モデル値と現地観測を区別します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/"],["GHG.02","全球メタン（CH₄） 月平均濃度","NOAA地球監視研究所は全球メタン濃度の推移を公開しています。農業、廃棄物、エネルギー分野の排出対策を考える背景資料です。濃度だけから個別の排出源は特定できません。","NOAA地球監視研究所・メタン","https://gml.noaa.gov/ccgg/trends_ch4/","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["ENV.01","日本 人口加重PM2.5年平均曝露濃度（年次）","国連SDG11の大気環境の指標には都市の微小粒子状物質の年平均濃度があります。人口加重PM2.5曝露濃度は人が受ける汚染の程度の比較に役立ち、測定局単独の値とは異なります。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3"],["RES.07","日本 天然資源枯渇費用の対GNI比（年次）","世界銀行の天然資源枯渇費用のGNI比は、資源の減少を経済評価に取り入れる年次指標です。所得の伸びだけでなく資源基盤を考慮し、持続可能な利用を検討する材料になります。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.ADJ.DRES.GN.ZS"],["ENV.03","日本 領海に占める海洋保護地域割合（年次）","SDG14は海洋資源の保全と持続可能な利用を目指します。海洋保護地域の割合は保全の面的な広がりを比較する材料ですが、保護の実効性や生態系の状態も別途評価します。","国連・2030年に向けた17のSDGs","https://sdgs.un.org/goals","https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS"],["GLB.07","世界主要地点の日最低気温","世界の最低気温を共通条件で比較すると、寒冷地の建物断熱や凍結対策を考えるきっかけになります。実際の設計には地域の長期観測と設計用気象条件が必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/"],["GHG.05","全球二酸化炭素（CO₂） 年増加量","全球CO₂の年増加量は濃度が一年にどれほど変わったかを示します。排出削減の進み方を考える際、海洋や森林の吸収変動も影響するため濃度増加と排出量を区別します。","NOAA・全球CO₂濃度","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["ENV.02","日本 陸域保護地域割合（年次）","陸域保護地域の面積割合は自然保全の範囲を考える指標です。生態系の保全には保護地域の広さに加え、つながりや管理状態、実際の生物の変化も重要です。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/ER.LND.PTLD.ZS"],["RES.05","日本 鉱物レントの対GDP比（年次）","鉱物レントのGDP比は鉱物資源から得る経済的な超過収益の規模を考える資料です。電池や電力設備の資源供給を検討する際、埋蔵量や採掘量とは区別します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.GDP.MINR.RT.ZS"],["ENV.04","日本 人口1人当たりCO₂排出量（土地利用・林業除外）（年次）","人口当たりCO₂排出量は国の排出構造を比較する材料です。脱炭素施策を評価するには総排出量、電源構成、産業構造も重要で、土地利用を含む系列とは定義をそろえます。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5"]],
    () => [["SOC.18","日本 合計特殊出生率（年次）","厚生労働省は出生等の届出を基に人口動態統計を毎年公表します。合計特殊出生率は少子化の状況を把握し、子育て支援や将来の教育・保育施設需要を検討する材料になります。","厚生労働省・人口動態統計年報","https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/suii05/index.html","https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=JP"],["SOC.17","日本 65歳以上人口割合（年次）","総務省は国勢調査を基準に人口推計を公表します。65歳以上人口の割合は高齢化の状況を示し、医療・介護・バリアフリー等の地域サービス需要を考える参考になります。","総務省統計局・国勢調査と人口推計","https://www.stat.go.jp/data/guide/1.html","https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS?locations=JP"],["LAB.01","日本 労働力率（15歳以上・ILO推計）（年次）","総務省の労働力調査は毎月実施され、雇用政策や景気分析に用いられます。NEXUSのILO推計年次労働力率は国際比較用の別系列で、就業と求職の参加状況を比較できます。","総務省統計局・労働力調査","https://www.stat.go.jp/data/roudou/kantan/gaiyo.html","https://data.worldbank.org/indicator/SL.TLF.CACT.ZS"],["EDU.06","日本 初等教育教員1人当たり児童数（年次）","文部科学省の学校基本調査は学校や児童・教員の実態を把握する資料です。児童数と教員数の比は教育資源の配置を考える指標の一つで、実際の学級規模と同じではありません。","文部科学省・学校基本調査","https://www.mext.go.jp/b_menu/toukei/chousa01/kihon/kekka/1268046.htm","https://data.worldbank.org/indicator/SE.PRM.ENRL.TC.ZS"],["SOC.23","日本 人口千人当たり医師数（年次）","国連SDG3は健康と福祉の確保を目指します。人口千人当たり医師数は医療人材の供給水準を比較する材料です。地域医療計画では全国平均だけでなく地域偏在や診療科も確認します。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SH.MED.PHYS.ZS"],["SOC.24","日本 人口千人当たり病床数（年次）","人口当たり病床数は医療提供能力の国際比較に使える資料です。災害や感染症への備えを検討するには、病床の種類、稼働率、人員配置まで調べる必要があります。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/SH.MED.BEDS.ZS"],["SOC.37","日本 麻疹予防接種率（12～23か月児）（年次）","麻疹予防接種率は感染症を防ぐための集団の接種状況を比較する資料です。接種率の地域差を把握することは、接種機会の確保を考える手がかりになります。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SH.IMM.MEAS"],["LAB.04","日本 若年失業率（15～24歳・ILO推計）（年次）","若年失業率は若い労働力人口のうち職を探している人の状況を捉えます。職業訓練や雇用支援を考える資料で、就学中の全若者を分母とする指標ではありません。","総務省統計局・労働力調査","https://www.stat.go.jp/data/roudou/kantan/gaiyo.html","https://data.worldbank.org/indicator/SL.UEM.1524.ZS"],["EDU.03","日本 高等教育総就学率（年次）","高等教育総就学率は大学などへの参加規模を比較する材料です。技術者の育成を考える際は専攻別人数や修了率も必要で、総就学率は100%を超える場合があります。","国連・SDG指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/SE.TER.ENRR"],["SOC.31","日本 老年従属人口指数（15～64歳人口比）（年次）","老年従属人口指数は15〜64歳人口に対する高齢人口の比です。医療・介護・公共交通などの将来需要を考える際の人口構造の指標で、実際の就業者比ではありません。","総務省統計局・人口統計","https://www.stat.go.jp/data/guide/1.html","https://data.worldbank.org/indicator/SP.POP.DPND.OL"]],
    () => [["SCI.01","日本 人口百万人当たり研究者数（R&D）（年次）","総務省の科学技術研究調査は毎年の研究者・研究費等を把握し、科学技術振興の基礎資料を提供します。人口当たり研究者数は研究人材の厚みを国際比較する参考となります。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/SP.POP.SCIE.RD.P6"],["SCI.03","日本 居住者特許出願件数（年次）","世界銀行WDIは居住者の特許出願件数を年次系列で提供します。研究成果の権利化の動きを比較する材料ですが、出願件数だけで技術の質や事業化の成功を評価することはできません。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.PAT.RESD"],["SCI.07","日本 科学技術雑誌論文数（年次）","科学技術雑誌論文数の年次系列は研究成果の公表規模を比較する材料です。研究機関の活動を評価する場合は分野差、共著、引用、社会実装なども確認します。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.JRN.ARTC.SC"],["ICT.01","日本 人口百人当たり携帯電話契約数（年次）","国連SDG9は強靱なインフラと技術革新の推進を目指します。携帯電話契約数の人口比は通信サービス普及を比較する材料です。複数回線を持つ人がいるため利用者率とは異なります。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/IT.CEL.SETS.P2"],["ICT.03","日本 人口百人当たり固定ブロードバンド契約数（年次）","固定ブロードバンド契約数の人口比は通信基盤の普及を比較する材料です。教育や行政サービスのデジタル化を検討する際、契約数に加え速度・料金・利用可能地域も重要です。","国連・持続可能な開発目標と指標","https://unstats.un.org/sdgs/indicators/en/","https://data.worldbank.org/indicator/IT.NET.BBND.P2"],["SCI.02","日本 人口百万人当たり研究開発技術者数（年次）","研究開発技術者は実験、測定、装置運用などを支える人材です。人口当たり人数を比較すると研究設備を動かす技術基盤を考えられ、研究者数と区別する意義が見えてきます。","総務省統計局・科学技術研究調査","https://www.stat.go.jp/data/kagaku/","https://data.worldbank.org/indicator/SP.POP.TECH.RD.P6"],["SCI.04","日本 非居住者特許出願件数（年次）","非居住者特許出願件数は海外から国内市場への権利取得活動を比較する資料です。技術競争や市場参入を調べる際、出願件数と登録・実用化は区別します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.PAT.NRES"],["SCI.05","日本 居住者意匠出願意匠数（年次）","意匠出願数は製品の外観デザインを権利化する活動の規模を考える材料です。工業製品の競争力を調べる際、機能に関する特許とは別の側面を把握できます。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.IDS.RSCT"],["ICT.04","日本 人口百万人当たり安全なインターネットサーバー数（年次）","安全なインターネットサーバー数は暗号化通信の基盤を比較する指標です。行政サービスのオンライン化を考える際、数が多いだけでセキュリティ全体が安全とは言えません。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IT.NET.SECR.P6"],["SCI.06","日本 非居住者意匠出願意匠数（年次）","非居住者の意匠出願は海外企業によるデザイン保護の活動を比較する材料です。国際展開の状況を考える際は出願制度や複数意匠の数え方も確認します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/IP.IDS.NRCT"]],
    () => [["SW.12","Kp指数","NOAAはKp指数を磁気嵐のG尺度に対応させて警戒情報を提供します。オーロラの観測条件のほか、電力系統や衛星への影響を考える参考になります。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/planetary-k-index"],["SW.15","磁気嵐G等級","NOAAのG尺度は地磁気嵐の強さと想定されるシステム影響を伝えます。電力系統の電圧制御や衛星測位の障害を警戒する際の情報で、個別設備の障害を断定するものではありません。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.spaceweather.gov/products/planetary-k-index"],["SW.16","放射線嵐S等級","NOAAのS尺度は太陽放射線嵐を伝えます。衛星の電子機器や高緯度の航空運航への影響を検討する材料で、オーロラの発生判定そのものではありません。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.17","電波障害R等級","NOAAのR尺度はフレアに伴う短波通信障害の可能性を伝えます。航空・海上通信の運用者が代替通信を検討する際に役立つ情報です。","NOAA宇宙天気予報センター・警報尺度","https://www.spaceweather.gov/noaa-scales-explanation","https://www.swpc.noaa.gov/noaa-scales-explanation"],["SW.10","磁場Bz","太陽風の南北磁場成分Bzは地球磁場との相互作用を考える材料です。速度などと組み合わせて磁気嵐やオーロラの可能性を検討し、Bz単独で観測可否は決めません。","NOAA宇宙天気予報センター・観測データ","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.07","太陽風密度","太陽風の粒子密度が変化すると地球磁気圏に加わる圧力も変わります。速度や磁場と併せて追うと、宇宙から届くプラズマが地球環境に作用する仕組みを考えられます。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.09","惑星間磁場強度","惑星間磁場の強さは地球磁気圏への作用を考える入力の一つです。磁場の南北成分や太陽風と組み合わせ、オーロラや磁気嵐の可能性を分析します。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.11","太陽風動圧","太陽風動圧の増大は地球磁気圏の昼側を圧縮する要因です。衛星の軌道環境を考える際に役立ち、速度・密度と対応づけて変化を追えます。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"],["SW.14","Dst指数","Dst指数は地磁気の変動から磁気嵐の状況を評価する指標です。Kpと比較すると異なる視点で宇宙天気を捉えられ、オーロラ観測可能性の判断にも関連します。","指標台帳・原典候補","https://wdc.kugi.kyoto-u.ac.jp/dstae/index-j.html","https://wdc.kugi.kyoto-u.ac.jp/dstae/index-j.html"],["SW.32","南向き磁場Bz 早朝時間割合","南向きBzの時間割合は地球磁場と太陽風磁場の結合が起こりやすい条件が続いた時間を考えるNEXUSの集計です。公式の警報尺度ではなく、速度等と併用します。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-wind"]],
    () => [["AST.02","日の入り時刻","国立天文台では地点・日付別の日の入り時刻を算出できます。屋外天文観測や照明運用の時刻を検討する際、日没だけでなく薄明も考慮します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.04","太陽南中高度","国立天文台の暦計算は太陽高度の計算にも対応します。太陽南中高度は建物の日影や日射の季節変化を理解する材料で、実際の設計では地形と障害物も評価します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.05","日の出方位","国立天文台の暦計算で日の出方位を調べられます。日出の観測場所や建物の開口部の向きを考える参考です。日食の可視範囲や食の時刻は専用の予報を確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.25","次の朔時刻","暦象年表では朔弦望が公表されます。新月に当たる朔は日食が起こるための条件の一つですが、月の軌道の傾きがあるため毎回日食になるわけではありません。観測には日食専用予報を使います。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.26","次の望時刻","国立天文台は望、つまり満月の時刻も暦資料として公表しています。満月は月食観測や月明かりを考慮した星空観測の計画に役立ちます。日食の発生日とは区別します。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.24","地球太陽距離","地球と太陽の距離は一年の間に変化します。宇宙機の熱設計や日射条件を考える際、距離による太陽放射の変化を理解する材料になります。日食の直接的な発生指標ではありません。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["SOL.01","直達法線日射 日積算","直達法線日射は太陽光を正面から受ける面への直達成分です。集光型太陽熱発電の評価に関係し、雲やエーロゾルの影響を考える材料になります。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["SOL.03","大気上端水平面日射 日積算","大気上端の日射は大気による減衰前の太陽エネルギーの基準です。地表日射と比べると雲や大気の影響を考えられますが、日食予報を示す値ではありません。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["SOL.04","散乱日射割合","散乱日射の割合が大きいと直射が弱くても空全体から光が届きます。建物の昼光利用や太陽光発電の設計では直達成分と散乱成分を分けて考えます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"],["SW.33","黒点総面積","太陽黒点の総面積を追うと、太陽表面の活動領域の広がりを比較できます。太陽観測と宇宙天気を結びつける資料ですが、日食の観察時刻は別に計算します。","NOAA・宇宙天気観測資料","https://services.swpc.noaa.gov/text/","https://www.spaceweather.gov/products/solar-and-geophysical-activity-summary"]],
    () => [["AST.13","天文薄明開始","天文薄明の境界は太陽中心の伏角18度です。国立天文台の計算を用いて流星や暗い天体を撮影する時間帯を計画する際、夜明け前に空が明るくなる目安を確認できます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.14","天文薄明終了","夕方の天文薄明終了は暗い星を観測する時間帯の目安です。流星観測の開始時刻を決める際、月明かりや雲量、光害も併せて確認します。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.16","月照明率","国立天文台の暦計算は月の位相に関する情報を提供します。月の照明割合は夜空の明るさを考える材料で、暗い流星を観測する日を選ぶ際に月の高度も確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.17","月の出時刻","国立天文台の月の出時刻の計算は、夜間の観測計画に利用できます。流星観測では月が昇る前の暗い時間帯を選ぶなど、月明かりの影響を抑える参考になります。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.30","流星群活動予定","天文観測の計画では暦情報と流星群の活動予想を照合します。流星群の極大予想は観測時間を選ぶ材料ですが、実際の流星数は空の状態や放射点高度で変わります。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://www.nao.ac.jp/astro/basic/major-meteor-shower.html"],["AST.12","航海薄明終了","航海薄明終了後は太陽が地平線下12度より深くなります。星空撮影を計画するとき、さらに暗い天文薄明終了と月の位置を確認すると観測条件を整理できます。","国立天文台・こよみ用語解説","https://eco2.mtk.nao.ac.jp/koyomi/faq/glossary.html","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.21","月出方位","月出方位は観測場所から月が昇る方向を見積もる値です。流星撮影では月明かりの入る方向を避けた構図を検討できます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.22","月入方位","月入方位を調べると月が沈む方向を予想できます。山や建物の遮蔽を考慮した星空撮影の準備に応用でき、現地の地形は別に確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["WX.29","全雲量","全雲量の予測は観測地の空の覆われ方を見積もる参考です。流星群の観測候補地を絞るとき、雲の高さや時間変化も合わせて見ると役立ちます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.60","全雲量10%以下の時刻数","全雲量10%以下の時刻数は晴れ間がどれだけ長く続くかを比較する独自集計です。天体撮影地の候補比較には使えますが、実際の撮影には夜間の雲量を確認します。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"]],
    () => [["AST.29","惑星可視情報","国立天文台の暦計算では惑星の出入りや高度・方位を調べられます。観測機材の向きや夜間観測の予定を考えるための関連指標で、超新星の発生を示す指標ではありません。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://eco.mtk.nao.ac.jp/koyomi/"],["AST.18","月の入り時刻","月の入り時刻は月明かりを避けたい天体撮影の計画に役立ちます。国立天文台の地点別計算を使い、暗い時間帯を選ぶ参考にできます。超新星の検出そのものとは別です。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.19","月南中時刻","月の南中時刻は月が南中する時間帯を把握する情報です。天体撮影では観測対象と月の位置関係を考え、背景光の影響を減らす計画に活用できます。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.20","月南中高度","月の南中高度を調べると月が夜空のどの高さに達するかを知る参考になります。暗い天体の観測計画では月の位相・方位も確認します。","国立天文台・暦計算室","https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/koyomix.cgi","https://pypi.org/project/astronomy-engine/2.1.19/"],["AST.23","地球月距離","暦象年表には太陽・月・惑星の位置などの情報があります。地球と月の距離は月の見かけの大きさを評価する関連指標で、望遠鏡観測の計画に活用できます。","国立天文台・暦象年表","https://eco.mtk.nao.ac.jp/koyomi/cande/","https://pypi.org/project/astronomy-engine/2.1.19/"],["WX.30","低層雲量","低層雲は地上からの天体観測を遮ることがあります。観測所の標高と低層雲の予測を重ねると観測条件を考えられますが、雲頂高度も必要です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.31","中層雲量","中層雲の分布は天体望遠鏡の観測計画に関わります。晴れ間を選ぶための気象データで、超新星を検出するデータ自体ではありません。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.32","上層雲量","薄い上層雲は肉眼で星が見えても測光精度を下げる場合があります。上層雲量は天体の明るさを精密に比較する観測の準備に役立ちます。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://www.data.jma.go.jp/developer/index.html"],["WX.08","相対湿度","天体望遠鏡では湿度の上昇に伴う光学面の結露が問題になります。現地湿度と機材表面温度、露点を監視することで、観測継続の条件を考えられます。","気象庁・気象観測","https://www.jma.go.jp/jma/kishou/know/","https://www.data.jma.go.jp/developer/index.html"],["WX.61","弱風時刻数（0.5m/s未満）","弱風時刻数は穏やかな地上条件の持続を捉える独自指標です。望遠鏡架台の風による振動を考える入口ですが、上空の気流による像の揺らぎとは別です。","Open-Meteo・気象モデル変数","https://open-meteo.com/en/docs","https://open-meteo.com/en/docs/dwd-api"]],
    () => [["WAT.01","日本 基礎的飲料水サービス利用人口割合（年次）","国連SDG6は全ての人の安全な飲料水へのアクセスを目指します。基礎的飲料水サービス利用率は供給の普及を比較する材料で、安全に管理されたサービスの指標とは区別します。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.H2O.BASW.ZS"],["WAT.04","日本 安全に管理された衛生設備サービス利用人口割合（年次）","SDG6では衛生設備と排せつ物の安全な管理も重視します。安全に管理された衛生設備の利用率を比較することで、下水処理や衛生サービスの課題を検討できます。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/SH.STA.SMSS.ZS"],["PWR.34","日本 再エネ発電電力量割合（水力を含む・全国）（年次）","第7次エネルギー基本計画では2040年度のエネルギー需給を展望しています。再エネ発電電力量割合は電源構成の変化を考える資料で、導入目標と実績の定義をそろえて比較します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/category/others/basic_plan/","https://data.worldbank.org/indicator/EG.ELC.RNEW.ZS"],["GHG.03","全球一酸化二窒素（N₂O） 月平均濃度","NOAA地球監視研究所は一酸化二窒素の全球濃度の推移を公開します。農業の窒素肥料利用などと温室効果ガス対策の関係を考える材料です。濃度と排出量を混同しません。","NOAA地球監視研究所・一酸化二窒素","https://gml.noaa.gov/ccgg/trends_n2o/","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["RES.10","日本 調整純貯蓄の対GNI比（粒子状物質被害含む）（年次）","世界銀行の調整純貯蓄は資源枯渇や環境損害などを考慮する経済指標です。GDP以外の尺度から将来世代に残す資産を検討する材料になります。","世界銀行・World Development Indicators","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/NY.ADJ.SVNG.GN.ZS"],["WAT.09","日本 淡水取水量当たり実質GDP（2015年米ドル）（年次）","淡水取水量当たりGDPは水を利用して生み出す経済活動を比較する資料です。SDG6の水利用効率を考える際には産業構成や価格基準の違いも重要です。","国連・SDG6 水と衛生","https://sdgs.un.org/goals/goal6","https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD"],["PWR.28","日本 送配電損失率（発電電力量比）（年次）","送配電損失率は発電した電力が需要家に届くまでの損失を考える資料です。送電電圧や設備の効率向上を理解する入口で、個別変圧器の効率とは区別します。","世界銀行・世界開発指標","https://datatopics.worldbank.org/world-development-indicators/","https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS"],["GHG.06","全球メタン（CH₄） 年増加量","全球メタン年増加量は大気中メタン濃度の変化を追う指標です。廃棄物処理、農業、燃料供給の対策を考える背景資料で、個々の排出量を直接示しません。","指標台帳・原典候補","https://gml.noaa.gov/ccgg/trends/gl_data.html","https://gml.noaa.gov/ccgg/trends/gl_data.html"],["PWR.30","日本 一次エネルギー原単位（2021年PPP GDP）（年次）","一次エネルギー原単位は経済活動に対してどれだけエネルギーを使うかを比較する指標です。省エネの進展を考える際、産業構造や購買力平価の基準も確認します。","資源エネルギー庁・第7次エネルギー基本計画","https://www.enecho.meti.go.jp/about/special/johoteikyo/energykihonkeikaku2025_02.html","https://data.worldbank.org/indicator/EG.EGY.PRIM.PP.KD"],["CLM.03","北大西洋振動 NAO 日指数","北大西洋振動指数は北大西洋周辺の大気循環を特徴づけます。地域別の気温や降水との関係を分析することで、遠隔地の気候のつながりを学べます。","指標台帳・原典候補","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_body.html","https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_body.html"]],
  ];
  extraThemes.forEach((theme) => {
    facts.push([theme[4], theme[5]]);
  });
  const factCount = index < appliedFacts.length ? appliedNoteCount : 0;
  const selected = {
    theme: index,
    fact: factCount
      ? 2 + Math.min(factCount - 1, Math.floor(random() * factCount))
      : Math.min(1, Math.floor(random() * 2)),
    time: Date.now(),
  };
  const probabilities = [
    '2.5%',
    '1.2%',
    '0.7%',
    '0.4%',
    '0.2%',
    '0.4%',
    '0.25%',
    '0.15%',
    '0.12%',
    '0.08%',
  ];
  // Atlas order: Asto, Terra, Meteo, Labo, Rio, Infra. One selection per launch in JST.
  function observerPosition(time) {
    const day = Math.floor((time + 9 * 3600000) / 86400000);
    return (day % 6) * 20;
  }
  const storageKey = 'nexus.startup.gallery.v1';
  const validTheme = (value) => Number.isInteger(value) && value >= 0 && value < rows.length;
  const validEntry = (entry) =>
    entry &&
    validTheme(entry.theme) &&
    Number.isInteger(entry.fact) &&
    entry.fact >= 0 &&
    entry.fact < 2 + (entry.theme < appliedFacts.length ? appliedNoteCount : 0) &&
    Number.isFinite(entry.time) &&
    entry.time >= 0 &&
    entry.time <= 8640000000000000;
  const view = doc.defaultView;
  const historyLimit = 30;
  function readGallery() {
    try {
      const previous = JSON.parse(view.localStorage.getItem(storageKey) || '{}');
      return {
        history: Array.isArray(previous?.history)
          ? previous.history.filter(validEntry).slice(0, historyLimit)
          : [],
        discovered: Array.isArray(previous?.discovered)
          ? previous.discovered.filter(validTheme)
          : [],
      };
    } catch (_) {
      return null;
    }
  }
  function includeLaunch(previous) {
    const history = [selected, ...(previous?.history ?? [])];
    const discovered = [
      ...new Set([...(previous?.discovered ?? []), ...history.map((entry) => entry.theme)]),
    ];
    return { history: history.slice(0, historyLimit), discovered };
  }
  let persistent;
  let launchGallery;
  function recordLaunch() {
    launchGallery = includeLaunch(readGallery());
    try {
      view.localStorage.setItem(storageKey, JSON.stringify(launchGallery));
      persistent = true;
    } catch (_) {
      persistent = false;
    }
  }
  const locks = view.navigator.locks;
  if (locks) locks.request(storageKey, recordLaunch).catch(recordLaunch);
  else recordLaunch();
  const style = doc.createElement('style');
  style.textContent = `
:is(#storageStartup,#homeWeather) .nx-startup-weather-head>b::before{
  content:"";display:inline-block;vertical-align:middle;width:clamp(22px,4vmin,36px);aspect-ratio:1;
  margin-inline-end:5px;pointer-events:none;
  background-image:url("./assets/startup/observers.webp"),radial-gradient(circle,#ffda8240,transparent 70%);
  background-position:${observerPosition(selected.time)}% center,center;background-size:600% 100%,cover;background-repeat:no-repeat;
}
@media(prefers-reduced-motion:no-preference){
  #storageStartup .nx-startup-weather-head>b::before{animation:nx-ob-greet .65s ease-out}
}
@keyframes nx-ob-greet{0%,100%{transform:translateY(0)}40%{transform:translateY(-3px)}}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art{--nx-gold:#f1d69c;position:relative;box-sizing:border-box;width:min(100%,340px);margin:0 auto 15px;padding:10px 12px 13px;border-radius:15px;background:radial-gradient(ellipse at 50% 42%,#24414e,#11232e 68%,#0c1a24);color:var(--nx-color);overflow:hidden;box-shadow:0 5px 20px #0c1a2420;font-family:system-ui,sans-serif;text-align:center}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art svg{display:block;width:100%;height:auto;max-height:165px;overflow:hidden}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-top{font-size:10px;letter-spacing:.11em;display:flex;justify-content:space-between;gap:5px;color:#c3d6dc}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-title{font-size:15px;font-weight:650;color:#eef5f5}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-en{font-size:10px;letter-spacing:.1em;color:#b1cbd2}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-note{font-size:10px;color:#b1cbd2;margin-top:4px}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-rare{color:var(--nx-gold);font-weight:700}
:is(#storageStartup,#nx-launch-gallery) .nx-turn{transform-origin:160px 86px;animation:nx-art-turn 13s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-turn-local{transform-origin:var(--nx-origin);animation:nx-art-turn 4s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-breathe{transform-origin:var(--nx-origin,160px 86px);animation:nx-art-breathe 3.6s ease-in-out infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-drift{animation:nx-art-drift 4s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-drift-small{animation:nx-art-small 6s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-fall{animation:nx-art-fall 1.5s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-flow{animation:nx-art-flow 3s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-sway{transform-origin:var(--nx-origin,160px 86px);animation:nx-art-sway 4s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-meteor{animation:nx-art-meteor 2.8s ease-in-out infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact{font-size:12px;line-height:1.65;margin:8px 0 0;color:#e2eeed;overflow-wrap:anywhere}
#nx-launch-gallery-button{white-space:nowrap;flex:none}
#nx-launch-gallery{box-sizing:border-box;width:min(540px,calc(100% - 24px));max-height:calc(100% - 24px);padding:16px;border:1px solid #60747d;border-radius:14px;background:#152831;color:#e8f1f3;overflow:auto;overscroll-behavior:contain;color-scheme:dark;z-index:2147483646;text-align:left}
#nx-launch-gallery::backdrop{background:#07121ac0}
#nx-launch-gallery .nx-gallery-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}
#nx-launch-gallery h2{font-size:17px;margin:0}
#nx-launch-gallery h3{font-size:14px;margin:16px 0 8px}
#nx-launch-gallery .nx-gallery-description{font-size:12px;line-height:1.6;color:#c3d6dc;overflow-wrap:anywhere}
#nx-launch-gallery button{border:1px solid #59747c;border-radius:7px;padding:7px 9px;background:#253e48;color:#e8f1f3;white-space:normal;overflow-wrap:anywhere;font-size:12px}
#nx-launch-gallery button:disabled{opacity:.5}
#nx-launch-gallery .nx-gallery-collection{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:5px}
#nx-launch-gallery .nx-gallery-history{display:grid;gap:5px}
#nx-launch-gallery .nx-gallery-history button{text-align:left}
#nx-launch-gallery .nx-gallery-actions{display:flex;justify-content:center}
@keyframes nx-art-turn{to{transform:rotate(360deg)}}
@keyframes nx-art-breathe{0%,100%{opacity:.65;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}
@keyframes nx-art-drift{from{transform:translateX(-9px)}to{transform:translateX(9px)}}
@keyframes nx-art-small{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes nx-art-fall{from{transform:translateY(-7px);opacity:.85}to{transform:translateY(12px);opacity:.3}}
@keyframes nx-art-flow{to{stroke-dashoffset:-48}}
@keyframes nx-art-sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes nx-art-meteor{0%,100%{transform:translate(12px,-12px);opacity:.15}45%{opacity:1}85%{transform:translate(-15px,15px);opacity:.1}}
@media(prefers-reduced-motion:reduce){:is(#storageStartup,#nx-launch-gallery) .nx-launch-art *{animation:none!important}}
@media(max-height:480px){#nx-launch-gallery .nx-launch-art svg{max-height:92px}#nx-launch-gallery .nx-launch-art{margin-bottom:6px;padding:5px 10px}}
#storageStartup .nx-launch-art{width:100%;max-width:none;flex:0 0 auto;margin:0 auto clamp(10px,2vh,24px);padding:clamp(10px,2.5vmin,30px) 0;border-radius:0;background:none;box-shadow:none;overflow:visible}
#storageStartup .nx-launch-art .nx-art-top{font-size:clamp(12px,2vmin,20px);letter-spacing:.14em;width:100%;box-sizing:border-box;text-align:left}
#storageStartup .nx-launch-art svg{width:100%;height:clamp(150px,44vh,680px);height:clamp(150px,44dvh,680px);max-height:none;margin:0 auto}
#storageStartup .nx-launch-art .nx-art-title{font-size:clamp(20px,4vmin,40px);line-height:1.25;overflow-wrap:anywhere;color:#fff}
#storageStartup .nx-launch-art .nx-art-en{font-size:clamp(11px,1.8vmin,18px);margin:5px 0 0;letter-spacing:.13em}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-fact{box-sizing:border-box;border:1px solid #8ccebd70;border-radius:12px;background:#0b252c9c;text-align:left;color:#fff;padding:12px;line-height:1.6}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art .nx-art-fact-label{display:block;color:#c5f4de;font-size:.85em;font-weight:700;letter-spacing:.12em;margin-bottom:5px}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-metric{display:block;font-weight:700;margin-bottom:6px;color:#fff}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-source,:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-status{display:block;margin-top:7px;font-size:clamp(10px,1.5vmin,13px);color:#bed8d9;overflow-wrap:anywhere}
:is(#storageStartup,#nx-launch-gallery) .nx-art-fact-source a{color:#a2eadb;text-decoration:underline}
#storageStartup .nx-launch-art .nx-art-fact{width:min(100%,1000px);margin:clamp(10px,2vh,22px) auto 0;font-size:clamp(16px,2.6vmin,24px);padding:clamp(12px,2.5vmin,24px)}
#storageStartup .nx-launch-art .nx-art-note{font-size:clamp(10px,1.5vmin,14px);margin-top:8px}
@media(max-width:600px){#storageStartup .nx-launch-art svg{height:auto;max-height:42dvh}#storageStartup .nx-launch-art .nx-art-top{letter-spacing:.05em}#storageStartup .nx-launch-art .nx-art-fact{font-size:16px}}
@media(max-height:650px) and (min-width:601px){#storageStartup .nx-launch-art{padding:5px 0;margin-bottom:8px}#storageStartup .nx-launch-art svg{height:30vh;height:30dvh;max-height:none}#storageStartup .nx-launch-art .nx-art-fact{margin-top:8px;padding:8px 12px;font-size:16px}#storageStartup .nx-launch-art .nx-art-title{font-size:22px}}
@media(max-height:430px){#storageStartup .nx-launch-art svg{height:110px;max-height:110px}#storageStartup .nx-launch-art .nx-art-title{font-size:18px}#storageStartup .nx-launch-art .nx-art-fact{font-size:14px;padding:8px}}
:is(#storageStartup,#nx-launch-gallery) .nx-launch-art svg{border-radius:8px}
#nx-launch-gallery{width:min(760px,calc(100% - 24px))}
#nx-launch-gallery .nx-launch-art{width:100%;max-width:620px;padding:14px;background:#101e2c;border:1px solid #34495d;box-shadow:none}
#nx-launch-gallery .nx-launch-art svg{max-height:310px;margin:8px auto}
#nx-launch-gallery .nx-launch-art .nx-art-top{font-size:11px}
#nx-launch-gallery .nx-launch-art .nx-art-title{font-size:20px}
#nx-launch-gallery .nx-launch-art .nx-art-fact{font-size:14px}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-flow{animation:nx-ob-flow 7s linear infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-pulse{animation:nx-ob-pulse 7s ease-in-out infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-drift{animation:nx-ob-drift 8s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-rain{animation:nx-ob-rain 5s ease-in-out infinite}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-scan{animation:nx-ob-scan 9s ease-in-out infinite alternate}
@keyframes nx-ob-flow{to{stroke-dashoffset:-120}}
@keyframes nx-ob-pulse{0%,100%{opacity:.72}50%{opacity:1}}
@keyframes nx-ob-drift{from{transform:translateX(-3px)}to{transform:translateX(5px)}}
@keyframes nx-ob-rain{0%,100%{opacity:.56;transform:translateY(-2px)}50%{opacity:.95;transform:translateY(3px)}}
@keyframes nx-ob-scan{from{transform:translateX(-92px)}to{transform:translateX(92px)}}

:is(#storageStartup,#nx-launch-gallery) .nx-ob-aurora{animation:nx-ob-aurora 9s ease-in-out infinite alternate;transform-origin:160px 76px}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-corona{animation:nx-ob-corona 8s ease-in-out infinite alternate}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-meteor-streak{animation:nx-ob-meteor-streak 8s ease-out infinite;animation-delay:var(--nx-meteor-delay)}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-remnant{animation:nx-ob-remnant 12s ease-in-out infinite alternate;transform-origin:160px 84px}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-network{animation:nx-ob-flow 11s linear infinite reverse}
@keyframes nx-ob-aurora{from{transform:translateX(-2px) scaleY(.96);opacity:.75}to{transform:translateX(2px) scaleY(1.04);opacity:1}}
@keyframes nx-ob-corona{from{opacity:.75}to{opacity:1}}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-orbit{stroke-dashoffset:var(--nx-orbit-phase);animation:nx-ob-orbit var(--nx-orbit-period) linear infinite}
@keyframes nx-ob-orbit{from{stroke-dashoffset:var(--nx-orbit-phase)}to{stroke-dashoffset:calc(var(--nx-orbit-phase) - 100px)}}
@keyframes nx-ob-meteor-streak{0%,58%,100%{opacity:0;transform:translate(0,0)}61%{opacity:.9;transform:translate(0,0)}70%{opacity:0;transform:translate(var(--nx-meteor-x),var(--nx-meteor-y))}}
@keyframes nx-ob-remnant{from{transform:scale(.98);opacity:.82}to{transform:scale(1.04);opacity:1}}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-turbine{transform-origin:160px 86px;animation:nx-ob-turbine 9s linear infinite}
@keyframes nx-ob-turbine{to{transform:rotate(360deg)}}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-standing{transform-origin:160px 86px;animation:nx-ob-standing 4s ease-in-out infinite}
@keyframes nx-ob-standing{0%,100%{transform:scaleY(1)}50%{transform:scaleY(-1)}}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-transit{animation:nx-ob-transit 10s ease-in-out infinite alternate}
@keyframes nx-ob-transit{from{transform:translateX(-22px)}to{transform:translateX(94px)}}
:is(#storageStartup,#nx-launch-gallery) .nx-ob-buckle{transform-origin:160px 86px;animation:nx-ob-buckle 5s ease-in-out infinite alternate}
@keyframes nx-ob-buckle{from{transform:scaleX(.15)}to{transform:scaleX(1)}}
@media(prefers-reduced-motion:reduce){:is(#storageStartup,#nx-launch-gallery) .nx-launch-art *{animation:none!important}}
@media(max-height:480px){#nx-launch-gallery .nx-launch-art svg{max-height:110px}}

`;
  function makeArt(entry) {
    const index = entry.theme;
    const [codes, title, english, color, draw] = rows[index];
    const rarePosition = rareIds.indexOf(index);
    const isRare = rarePosition !== -1;
    const normalNumber = index + 1 - rareIds.filter((id) => id < index).length;
    const note = entry.fact >= 2 ? appliedFacts[index]()[entry.fact - 2] : null;
    const escape = (value) =>
      String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
    const factMarkup = note
      ? `<span class="nx-art-fact-metric">現行関連指標：${escape(note[0])} ${escape(note[1])}</span><span>${escape(note[2])}</span><span class="nx-art-fact-source">参考：<a href="${escape(note[4])}" target="_blank" rel="noopener noreferrer">${escape(note[3])}</a> ／ <a href="${escape(note[5])}" target="_blank" rel="noopener noreferrer">台帳の取得元候補</a></span><span class="nx-art-fact-status">現行台帳の取得対応指標（本番取得・保存の確認とは別）</span>`
      : `<span class="nx-art-fact-status">${index >= 20 ? '科学概念メモ（模式図）' : '旧履歴の豆知識'}</span>${escape(facts[index][entry.fact])}`;
    const art = doc.createElement('div');
    art.className = 'nx-launch-art';
    art.dataset.theme = String(index + 1);
    art.dataset.categories = codes;
    art.style.setProperty('--nx-color', '#' + color);
    art.innerHTML = `<div class="nx-art-top"><span>NEXUS / OBSERVATORY</span><span class="${isRare ? 'nx-rare' : ''}">${isRare ? 'SPECIAL ' + probabilities[rarePosition] : String(normalNumber).padStart(2, '0') + ' / ' + (rows.length - rareIds.length)}</span></div><svg viewBox="0 0 320 172" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">${seq(8, (i) => line(20 + i * 40, 10, 20 + i * 40, 162, 'opacity=".07"'))}${seq(4, (i) => line(12, 25 + i * 40, 308, 25 + i * 40, 'opacity=".07"'))}${draw()}</svg><div class="nx-art-title">${title}</div><div class="nx-art-en" lang="en">${english}</div><div class="nx-art-fact"><span class="nx-art-fact-label">SCIENCE NOTE / 科学の豆知識</span>${factMarkup}</div><div class="nx-art-note">科学観測のイメージ演出・実測値ではありません</div>`;
    return art;
  }

  doc.head.appendChild(style);
  if (!host.hidden) {
    view.requestAnimationFrame(() => {
      if (host.hidden) return;
      const art = makeArt(selected);
      const visual = doc.createElement('div');
      const note = doc.createElement('div');
      visual.className = 'nx-startup-visual';
      note.className = 'nx-startup-note';
      for (const child of Array.from(art.children)) {
        const group =
          child.classList.contains('nx-art-fact') || child.classList.contains('nx-art-note')
            ? note
            : visual;
        group.appendChild(child);
      }
      art.appendChild(visual);
      art.appendChild(note);
      target.insertBefore(art, target.firstChild);
      const visibility = new view.MutationObserver(() => {
        if (!host.hidden) return;
        visibility.disconnect();
        art.remove();
      });
      visibility.observe(host, { attributes: true, attributeFilter: ['hidden'] });
    });
  }

  function installGallery() {
    const controls = doc.querySelector('.nexus-command-controls');
    if (!controls || doc.getElementById('nx-launch-gallery-button')) return;
    const button = doc.createElement('button');
    button.id = 'nx-launch-gallery-button';
    button.type = 'button';
    button.className = 'small nx-gallery-button';
    button.textContent = '◇ 起動演出';
    button.title = '直前の起動演出・科学の豆知識・発見履歴';
    button.setAttribute('aria-haspopup', 'dialog');
    controls.appendChild(button);

    let dialog;
    let panel;
    let detail;
    let historyList;
    let collection;
    function showEntry(entry, focus = false) {
      panel.replaceChildren(makeArt(entry));
      detail.textContent =
        entry.time === undefined
          ? '発見済み・日時は履歴範囲外'
          : new Date(entry.time).toLocaleString('ja-JP') + ' に抽選';
      if (focus) panel.focus();
    }
    function buildGallery() {
      dialog = doc.createElement('dialog');
      dialog.id = 'nx-launch-gallery';
      dialog.setAttribute('aria-labelledby', 'nx-gallery-title');
      dialog.innerHTML =
        '<div class="nx-gallery-heading"><h2 id="nx-gallery-title">起動演出ライブラリ</h2><button type="button" data-close>閉じる</button></div><p class="nx-gallery-description">起動時に選ばれた演出を何度でも再生できます。再生しても発見数は増えません。</p><div data-panel tabindex="-1" role="group" aria-label="演出プレビュー"></div><p data-detail class="nx-gallery-description"></p><div class="nx-gallery-actions"><button type="button" data-latest>この起動の演出を再生</button></div><h3 data-count></h3><div data-collection class="nx-gallery-collection"></div><h3>直近30回の抽選履歴</h3><div data-history class="nx-gallery-history"></div><p data-storage class="nx-gallery-description"></p>';
      doc.body.appendChild(dialog);
      panel = dialog.querySelector('[data-panel]');
      detail = dialog.querySelector('[data-detail]');
      historyList = dialog.querySelector('[data-history]');
      collection = dialog.querySelector('[data-collection]');
      dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
      dialog
        .querySelector('[data-latest]')
        .addEventListener('click', () => showEntry(selected, true));
      dialog.addEventListener('close', () => {
        panel.replaceChildren();
        button.focus();
      });
    }
    function refreshGallery() {
      const previous = readGallery();
      const { history, discovered } = previous
        ? persistent
          ? previous
          : includeLaunch(previous)
        : (launchGallery ?? includeLaunch(null));
      const foundThemes = new Set([...discovered, ...history.map((entry) => entry.theme)]);
      collection.replaceChildren();
      historyList.replaceChildren();
      dialog.querySelector('[data-count]').textContent =
        '発見コレクション ' + foundThemes.size + ' / ' + rows.length;
      dialog.querySelector('[data-storage]').textContent = persistent
        ? '履歴はこのブラウザ内に保存されます。端末間同期は行いません。'
        : persistent === false
          ? '端末保存が利用できないため、この画面を閉じると履歴を失う場合があります。'
          : 'この起動の履歴を保存中です。';
      rows.forEach((row, theme) => {
        const item = doc.createElement('button');
        item.type = 'button';
        const found = foundThemes.has(theme);
        item.disabled = !found;
        item.textContent = found ? row[1] : '未発見 ' + String(theme + 1).padStart(2, '0');
        if (found)
          item.addEventListener('click', () => {
            const entry = history.find((value) => value.theme === theme);
            showEntry(entry ?? { theme, fact: theme >= 20 ? 0 : 2 }, true);
          });
        collection.appendChild(item);
      });
      history.forEach((entry) => {
        const item = doc.createElement('button');
        item.type = 'button';
        item.textContent =
          new Date(entry.time).toLocaleString('ja-JP') + '　' + rows[entry.theme][1];
        item.addEventListener('click', () => showEntry(entry, true));
        historyList.appendChild(item);
      });
    }
    button.addEventListener('click', () => {
      if (!dialog) buildGallery();
      refreshGallery();
      showEntry(selected);
      if (!dialog.open) dialog.showModal();
    });
  }
  if (doc.readyState === 'loading')
    doc.addEventListener('DOMContentLoaded', installGallery, { once: true });
  else installGallery();
})(document);
