// Paint once into the landscape cache, below all interactive plots and visitors.
// Coordinates use the original 1200 × 800 scene, including the small atlas tiles.
export function paintLandmarks(c, id, light, { oval, line, star, gradient, glow, noise }) {
  const { night } = light;
  const deep = id === 'vent' || id === 'abyss';
  const dark = night || deep;
  const ink = dark ? '#141f42' : '#30455a';
  const warm = dark ? '#ffc86c' : '#fff2bd';
  const sky = dark ? '#8ce5f9' : '#e2ffff';
  const local = (x, y, k, draw, rotation = 0) => {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(k, k);
    draw();
    c.restore();
  };
  const fill = (d, color) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  const stroke = (d, color, w) => {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  };
  const dot = (x, y, r, col) => oval(c, x, y, r, r, col);
  const shade = (x, y, w) => oval(c, x, y, w, w * 0.12, '#11253940');
  const fade = (a, b, ...colors) => gradient(c, 0, a, b, colors);
  const rim = (x, y, r, color, width) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const glint = (x, y, r) => {
    glow(c, x, y, 3 * r, '#ffe79c7a');
    star(c, x, y, r, warm);
  };
  const peak = (x, y, s, a, b) =>
    local(x, y, s, () => {
      fill('M-153 0L-59 -92L0 -177L82 -74L154 0Z', a);
      fill('M0 -177L-8 -110L14 -85L-10 -75L-46 0H154L82 -74Z', b);
      fill('M-59 -92L0 -177L63 -98L25 -120L11 -99L-8 -128Z', sky);
    });
  const palm = () => {
    stroke('M0 0Q-25 -81 8 -146', '#68443b', 13);
    for (let j = -3; j <= 3; j++)
      local(
        8,
        -144,
        1,
        () => {
          fill('M0 0Q-16 -70 14 -104Q5 -68 16 -37L7 -43L12 -31Z', j % 2 ? '#186459' : '#429261');
          stroke('M0 0Q-2 -64 14 -104', '#c3df7588', 2);
        },
        j * 0.67,
      );
    for (let i = 0; i < 3; i++) dot(i * 10 - 4, -136 + (i % 2) * 9, 7, '#b96b34');
  };
  const pool = (x, y, s) =>
    local(x, y, s, () => {
      oval(c, 0, 0, 203, 39, '#fff1bd92');
      oval(c, 0, 0, 192, 34, fade(-34, 34, '#22798c', '#53d5c9'));
      for (let i = 0; i < 23; i++)
        oval(
          c,
          noise(i) * 274 - 137,
          noise(i + 32) * 44 - 22,
          noise(i + 87) * 36,
          1.6,
          '#ffffff90',
        );
    });
  const fan = (x, y, k, col) =>
    local(x, y, k, () => {
      for (let i = -3; i <= 3; i++)
        local(
          0,
          0,
          1,
          () => {
            stroke('M0 0Q-17 -41 0 -98M-5 -52Q24 -55 19 -81M-6 -32Q-32 -43 -25 -65', col, 9);
            dot(0, -98, 5, '#ffe9ab');
          },
          0.38 * i,
        );
    });
  const tower = (x, y, k) =>
    local(x, y, k, () => {
      fill('M-45 0L-34 -138H34L45 0Z', fade(-140, 0, '#fbdfb3', '#af7255'));
      fill('M8 0V-138H34L45 0Z', '#502e4966');
      fill('M-53 -130L0 -205L53 -130Z', '#824151');
      fill('M0 -205L53 -130H14Z', '#4e2d4d');
      for (let i = -1; i <= 1; i++) oval(c, i * 21, -99, 5, 14, dark ? warm : ink);
      line(c, ink, 3, 0, -205, 0, -237);
      fill('M0 -236Q24 -244 44 -229L0 -217Z', '#ec5961');
    });
  const wheel = (x, y, k) =>
    local(x, y, k, () => {
      for (let i = 0; i < 12; i++)
        local(
          0,
          0,
          1,
          () => {
            line(c, '#673e37', 8, 0, 0, 0, -87);
            fill('M-10 -82V-103H10V-82Z', '#bb7547');
          },
          (i * Math.PI) / 6,
        );
      rim(0, 0, 79, '#703836', 16);
      rim(0, 0, 83, '#ebb969', 4);
      dot(0, 0, 22, ink);
      dot(0, 0, 10, warm);
    });
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const air = {
    meadow: '#d2e778',
    desert: '#fb9133',
    ocean: '#24c2f8',
    abyss: '#061c32',
    volcano: '#fc5035',
    cherry: '#fe9fc0',
    bamboo: '#77c793',
    autumn: '#eb7427',
    rainforest: '#098488',
    oasis: '#ffc65d',
    coral: '#37e6b5',
    vent: '#703b78',
    glacier: '#65ccff',
    spring: '#91c7c6',
    cloud: '#dec4fe',
    sky: '#46bbff',
    thunder: '#49316c',
    star: '#201357',
    moon: '#242346',
    sun: '#ff8a29',
    rainbow: '#ffc6e5',
    crystal: '#663fae',
    fungus: '#5b824f',
    salt: '#fa93a2',
    candy: '#ff9fce',
    machine: '#ad794e',
    fossil: '#d88a55',
    wetland: '#417b76',
    aurora: '#124c78',
    dream: '#965edc',
  }[id];
  if (!air) {
    c.restore();
    return;
  }
  const space = ['moon', 'star', 'aurora', 'thunder', 'crystal'].includes(id);
  c.fillStyle = fade(0, 370, air + (space ? 'fa' : deep ? '85' : dark ? '33' : '85'), air + '00');
  c.fillRect(0, 0, 1200, 370);
  if (space || id === 'dream') {
    for (let i = 0; i < 75; i++)
      dot(noise(i + 11) * 1200, noise(i + 281) * 165, noise(i + 90) * 2.7, '#ffffffca');
  }
  if (id === 'meadow') {
    shade(270, 282, 148);
    local(272, 278, 0.9, () => {
      fill('M-64 0L-40 -158H40L64 0Z', '#fce4ad');
      fill('M-40 -158L0 -213L50 -158Z', '#a34332');
      fill('M6 -158H40L64 0H24Z', '#b56442');
      fill('M-14 0V-34Q0 -58 14 -34V0Z', ink);
      for (let i = 0; i < 4; i++)
        local(
          0,
          -148,
          1,
          () => {
            line(c, ink, 6, 0, 0, 0, -124);
            fill('M0 -30L-29 -41L-32 -117L0 -121Z', warm);
            for (let j = 0; j < 4; j++) line(c, '#a86448', 2, -29, -48 - j * 21, 0, -48 - j * 21);
          },
          0.64 + (i * Math.PI) / 2,
        );
      dot(0, -148, 13, '#7c4335');
    });
  } else if (id === 'desert') {
    for (const [x, k] of [
      [950, 0.74],
      [706, 0.54],
      [858, 1],
    ])
      local(x, 244, k, () => {
        fill('M-192 0L0 -194L175 0Z', '#ffdc8e');
        fill('M0 -194L175 0L41 0Z', '#a55536');
        for (let i = 1; i <= 7; i++)
          line(c, '#c77d4244', 3, -21 * i, -194 + 22 * i, 4 * i, -194 + 22 * i);
      });
    local(142, 298, 0.73, palm);
  } else if (id === 'ocean') {
    for (const [x, y, k] of [
      [963, 232, 0.56],
      [318, 291, 1],
    ])
      local(x, y, k, () => {
        oval(c, 0, 14, 174, 11, '#1769798c');
        oval(c, 0, 0, 157, 20, '#e2bf75');
        oval(c, 0, -6, 135, 17, '#659b50');
        local(-49, -7, 0.92, palm, -0.24);
        local(41, -8, 0.71, palm, 0.48);
        for (let i = 1; i < 9; i++) oval(c, -28, 20 + i * 8, 68 - i * 7, 2, '#226e796d');
      });
  } else if (id === 'abyss') {
    for (const [x, y, k] of [
      [166, 255, 0.54],
      [849, 202, 0.62],
      [366, 154, 1],
    ])
      local(x, y, k, () => {
        glow(c, 0, 0, 167, '#66e6ff48');
        for (let i = -3; i <= 3; i++) stroke('M' + i * 19 + ' 0q-29 49 6 95t-4 85', '#7ffafa98', 4);
        fill(
          'M-91 8C-88 -116 88 -112 91 8Q66 30 45 8Q23 34 0 9Q-30 31 -48 9Q-73 30 -91 8Z',
          fade(-91, 22, '#c3fcff', '#3a9ad6a6', '#65ffee'),
        );
        oval(c, -24, -56, 23, 8, '#edffffbb', -0.4);
      });
  } else if (id === 'volcano') {
    for (let i = 0; i < 36; i++) {
      const x = 848 + (noise(i) - 0.5) * 367,
        y = 108 - noise(i + 36) * 110;
      line(c, '#ff9747', 3, x, y, x + (x - 848) * 0.05, y + 9);
      dot(x, y, 3, warm);
    }
    for (let i = 0; i < 4; i++)
      stroke('M845 115Q' + (700 - 48 * i) + ' -38 ' + (638 - 39 * i) + ' 210', '#ff882bc2', 5 - i);
  } else if (id === 'cherry') {
    local(317, 279, 1, () => {
      for (const x of [-88, 88]) {
        line(c, '#972f32', 19, x, 0, x, -154);
        line(c, '#f37349', 6, x - 5, 0, x - 5, -154);
      }
      stroke('M-153 -177Q0 -143 153 -177', ink, 19);
      stroke('M-138 -162Q0 -132 138 -162', '#e54938', 13);
      line(c, '#bb3127', 13, -118, -111, 118, -111);
      line(c, '#cf472f', 20, 0, -149, 0, -111);
      for (const x of [-60, 60]) {
        line(c, ink, 2, x, -110, x, -91);
        oval(c, x, -78, 11, 16, warm);
      }
    });
  } else if (id === 'bamboo' || id === 'autumn') {
    const tiers = id === 'bamboo' ? 3 : 1;
    local(id === 'bamboo' ? 885 : 282, 273, 1, () => {
      line(c, ink, 5, 0, 0, 0, -tiers * 57 - 58);
      for (let i = 0; i < tiers; i++)
        local(0, -i * 57, 1 - i * 0.16, () => {
          fill('M-60 0V-64H60V0Z', '#9b4631');
          for (let j = -2; j <= 2; j++) line(c, warm, 12, j * 21, -40, j * 21, -10);
          fill('M-114 -68Q-57 -52 0 -109Q57 -52 114 -68L79 -47H-79Z', ink);
          stroke('M-114 -68Q0 -30 114 -68', '#ffbf62', 4);
        });
    });
    if (id === 'autumn') {
      stroke('M101 304Q310 162 531 304', '#6b2923', 23);
      stroke('M101 275Q310 133 531 275', '#de4a20', 8);
      for (let i = 0; i <= 10; i++) {
        const y = 275 - ((284 * i) / 10) * (1 - i / 10);
        line(c, '#fa6727', 7, 101 + 43 * i, y - 6, 101 + 43 * i, y + 30);
      }
    }
  } else if (id === 'rainforest' || id === 'glacier') {
    const ice = id === 'glacier';
    peak(344, 245, 1.26, ice ? '#bff7ff' : '#347268', ice ? '#5499c3' : '#255056');
    peak(146, 260, 0.9, ice ? '#c5f1ff' : '#498667', ice ? '#728cb5' : '#30615a');
    for (let j = 0; j < 14; j++)
      local(170 + j * 12, 263, 0.52 + noise(j) * 0.58, () => {
        fill('M-15 0L-11 -130L7 -146L19 0Z', ice ? '#659ed2' : '#87dfdb');
        fill('M-15 0L-11 -130L7 -146L2 0Z', sky);
        oval(c, 0, 0, 27, 12, '#d6ffffc0');
      });
  } else if (id === 'oasis' || id === 'spring' || id === 'wetland' || id === 'salt') {
    const salt = id === 'salt';
    pool(302, 294, 1);
    if (id === 'oasis') {
      local(144, 281, 0.97, palm, -0.24);
      local(398, 281, 0.68, palm, 0.31);
    }
    if (id === 'spring') {
      for (let i = 0; i < 20; i++)
        oval(c, 300 + Math.cos(i) * 192, 294 + Math.sin(i) * 33, 24, 12, '#566569');
      for (let j = 0; j < 5; j++)
        local(191 + j * 52, 275, 1, () => stroke('M0 0C66 -48 -46 -82 10 -154', '#ffffff87', 17));
    }
    if (salt) {
      oval(c, 302, 292, 184, 30, '#ffb5c4c9');
      for (let i = 0; i < 17; i++)
        local(93 + noise(i) * 391, 257 + noise(i + 32) * 63, 0.21 + noise(i + 10) * 0.45, () =>
          peak(0, 0, 0.49, '#fffdf8', '#e1bad2'),
        );
    }
    if (id === 'wetland')
      for (let i = 0; i < 29; i++) {
        const x = 130 + noise(i) * 337,
          y = 278 + noise(i + 16) * 34;
        oval(c, x, y, 21, 6, '#34734c');
        if (i % 3 === 0)
          for (let j = -2; j <= 2; j++) oval(c, x + j * 5, y - 6, 5, 11, '#ffc7df', j * 0.47);
      }
  } else if (id === 'coral' || id === 'vent') {
    for (let i = 0; i < 16; i++) {
      const x = (i % 2 ? 1200 : 0) + (i % 2 ? -1 : 1) * noise(i + 50) * 180,
        y = 282 + noise(i) * 540;
      if (id === 'coral')
        fan(x, y, 0.63 + noise(i + 9) * 0.67, ['#ec6368', '#ffaf6a', '#ca4987'][i % 3]);
      else
        local(x, y, 0.63 + noise(i + 9), () => {
          fill('M-40 0L-13 -123H12L36 0Z', '#19233c');
          glow(c, 0, -121, 51, '#ff7937a1');
          oval(c, 0, -121, 14, 5, '#ffd06b');
          for (let j = 0; j < 8; j++) dot(14 * Math.sin(j), -138 - j * 15, 6 + j * 2, '#829aaa33');
        });
    }
  } else if (id === 'cloud' || id === 'sky') {
    for (const [x, y, k] of [
      [181, 142, 0.65],
      [898, 162, 1],
      [1080, 79, 0.38],
    ])
      local(x, y, k, () => {
        if (id === 'sky') {
          fill('M-108 0L-56 72L-32 68L-9 116L59 49L102 0Z', '#634766');
          fill('M-108 0L-56 72L-32 68L-9 116L3 0Z', '#ba8682');
          oval(c, 0, 0, 106, 16, '#79bf67');
          local(0, -7, 0.47, tower);
          stroke('M-59 0L-57 151', '#9eefffcc', 11);
        } else {
          local(0, -24, 0.57, tower);
          for (let i = -3; i <= 3; i++) dot(39 * i, 0, 51 - 6 * Math.abs(i), '#fffaff');
          oval(c, 0, 14, 145, 18, '#dbdeff');
        }
      });
  } else if (id === 'thunder') {
    for (let i = 0; i < 11; i++)
      oval(c, i * 116, 28 + noise(i) * 20, 152, 74 * noise(i + 8) + 21, '#3b3554');
    for (const x of [341, 896])
      local(x, 65, x === 341 ? 1 : 0.65, () => {
        glow(c, 0, 63, 120, '#dbcaff99');
        fill('M0 0L-96 111H-28L-87 222L44 76H-27L49 0Z', '#fffacc');
      });
  } else if (id === 'star' || id === 'moon' || id === 'sun') {
    const x = id === 'moon' ? 295 : 868;
    const col = id === 'star' ? '#ae84fe' : id === 'moon' ? '#45afd5' : '#ff8733';
    glow(c, x, 123, 208, col + 'b0');
    if (id === 'sun')
      for (let i = 0; i < 20; i++)
        local(x, 123, 1, () => fill('M-9 -83L0 -119L9 -83Z', '#ffaf28'), (i * Math.PI) / 10);
    dot(x, 123, 82, fade(41, 205, sky, col, ink));
    if (id === 'star') oval(c, x, 123, 159, 16, '#ffe0b6c0', -0.32);
    if (id === 'moon')
      for (let i = 0; i < 8; i++)
        oval(c, x - 48 + noise(i) * 96, 90 + i * 9, 18, 7, '#87e6a3', -0.5);
    if (id === 'sun') {
      dot(x, 123, 82, fade(40, 206, '#fffed4', '#ffb724'));
      glow(c, x, 123, 104, '#fff8afab');
    }
  } else if (id === 'rainbow') {
    for (const [i, col] of [
      '#f45469',
      '#ffbe5c',
      '#fff48d',
      '#50f199',
      '#46cdfc',
      '#ac88fa',
    ].entries()) {
      stroke(
        'M86 237C190 ' + (-45 + i * 23) + ' 497 ' + (-45 + i * 23) + ' 578 237',
        col + 'd9',
        15,
      );
    }
  } else if (id === 'aurora') {
    for (let i = 0; i < 300; i++) {
      const y = 108 + 44 * Math.sin(i / 37) + 14 * Math.sin(i / 13);
      const h = 85 + noise(i) * 66;
      c.fillStyle = fade(y - h, y, '#baa7fe00', '#9f7cfa50', '#48f6bfd9', '#bdffec00');
      c.fillRect(i * 4, y - h, 4, h);
    }
  } else if (id === 'crystal') {
    for (let i = 0; i < 26; i++)
      local(i * 48, 0, 0.25 + noise(i + 7), () => {
        fill('M-39 0H38L20 95L0 151L-26 89Z', '#6f4ca8');
        fill('M-39 0H-2L0 151L-26 89Z', '#bd9aea');
        glint(0, 146, 8);
      });
  } else if (id === 'fungus' || id === 'candy') {
    for (const [x, k] of [
      [186, 0.71],
      [331, 1],
      [454, 0.54],
    ])
      local(x, 276, k, () => {
        shade(0, 0, 57);
        stroke('M0 0Q-15 -64 8 -145', warm, id === 'candy' ? 13 : 46);
        if (id === 'candy') {
          dot(8, -138, 79, '#fff4dd');
          const pts = [];
          for (let i = 0; i < 65; i++)
            pts.push([8 + i * Math.cos(i / 4), -138 + i * Math.sin(i / 4)]);
          line(c, '#e34f7e', 12, ...pts);
        } else {
          fill('M-101 -97Q-42 -255 49 -197Q97 -158 105 -97Z', '#bc4247');
          oval(c, 2, -97, 103, 17, '#e8b17b');
          for (const j of [-1, 0, 1]) dot(j * 42, -175 + Math.abs(j) * 27, 12, warm);
        }
      });
  } else if (id === 'machine') {
    local(262, 195, 1, wheel);
    local(421, 157, 0.72, wheel, 0.31);
    local(515, 248, 0.46, wheel);
  } else if (id === 'fossil') {
    stroke('M110 273Q274 110 562 279', '#f0d8a1', 24);
    for (let i = 1; i < 9; i++)
      local(
        110 + i * 45,
        269 - ((318 * i) / 10) * (1 - i / 10),
        1,
        () => stroke('M0 0Q-37 -72 10 -119', '#f8e4b7', 15),
        i * 0.13 - 0.61,
      );
  } else if (id === 'dream') {
    for (let i = 0; i < 24; i++) glint(noise(i) * 1200, noise(i + 52) * 260, 4 + noise(i + 90) * 8);
    local(819, 260, 0.64, tower);
    local(994, 260, 0.68, tower);
    local(905, 258, 1, tower);
  }
  // A continuous edge shadow ties the distant motifs to the playable field.
  const vignette = c.createRadialGradient(600, 387, 270, 600, 387, 757);
  vignette.addColorStop(0, '#16204000');
  vignette.addColorStop(1, dark ? '#07153785' : '#18294559');
  c.fillStyle = vignette;
  c.fillRect(0, 0, 1200, 800);
  if (night && !deep) {
    c.fillStyle = fade(0, 346, '#09153742', '#14265f70', '#16255300');
    c.fillRect(0, 0, 1200, 346);
  }
  c.restore();
}
