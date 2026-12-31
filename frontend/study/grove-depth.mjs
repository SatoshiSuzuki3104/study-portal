// Each profile specifies the far edge of the playable surface and the near
// silhouette. Coordinates are in the source painting, independent of CSS size.
export const depthProfiles = {
  meadow: [
    260,
    'M0 562L25 601L49 646L69 664L107 684L142 704L174 695L212 716L249 703L280 733L339 741L391 770L570 790L790 780L861 734L905 748L960 694L982 722L1008 701L1043 706L1068 677L1103 685L1140 641L1165 616L1200 565',
  ],
  desert: [265, 'M0 564Q98 683 297 777H933Q1067 720 1200 584'],
  ocean: [181, 'M0 770Q580 794 1200 767'],
  abyss: [270, 'M0 554L81 607L167 678L248 757H866L966 714L1106 622L1200 550'],
  volcano: [267, 'M0 632L147 711L266 772H923L1070 693L1200 589'],
  cherry: [273, 'M0 613Q120 734 297 768H892Q1103 688 1200 601'],
  bamboo: [265, 'M0 657Q133 747 345 787H907L1200 620'],
  autumn: [271, 'M0 550Q147 705 322 761H900Q1073 706 1200 556'],
  rainforest: [273, 'M0 593Q135 711 315 759H871Q1113 708 1200 569'],
  oasis: [265, 'M0 605Q120 712 288 784H894L1200 625'],
  coral: [258, 'M0 523L100 601L167 678L268 746H930L1053 668L1200 512'],
  vent: [262, 'M0 594L137 712L291 769H931L1105 690L1200 600'],
  glacier: [240, 'M0 662L105 729L247 775H963L1200 630'],
  spring: [280, 'M0 564L105 664L238 761H934L1027 707L1100 676L1142 534L1200 505'],
  cloud: [260, 'M0 641Q162 757 320 786H871Q1047 744 1200 613'],
  sky: [271, 'M0 470L78 563L99 647L188 713L330 768H879L1012 702L1115 608L1200 501'],
  thunder: [263, 'M0 668L190 743L313 784H883L1079 721L1200 638'],
  star: [251, 'M0 655L179 752L310 786H922L1200 659'],
  moon: [247, 'M0 584L115 706L291 774H914L1070 701L1200 594'],
  sun: [269, 'M0 597L159 724L316 775H851L1089 709L1200 629'],
  rainbow: [259, 'M0 514Q132 705 313 766H860Q1088 689 1200 504'],
  crystal: [260, 'M0 573L96 630L150 700L260 766H940L1094 657L1200 561'],
  fungus: [272, 'M0 571L130 705L303 765H914L1085 698L1200 578'],
  salt: [199, 'M0 740L210 781H975L1200 740'],
  candy: [278, 'M0 533Q160 700 301 769H925Q1061 710 1200 549'],
  machine: [289, 'M0 740L256 787H984L1200 735'],
  fossil: [275, 'M0 640L131 713L277 773H918L1062 688L1200 550'],
  wetland: [279, 'M0 545L146 689L311 766H918L1081 702L1200 555'],
  aurora: [259, 'M0 599L139 702L285 777H941L1071 717L1200 621'],
  dream: [270, 'M0 609Q164 730 286 778H907Q1052 724 1200 631'],
};
// Negative space above the painted skyline, in 1200 × 800 artwork coordinates.
// Enclosed biomes have no sky. The same clip covers stars, lines and glow.
export const skyWindows = {
  meadow:
    'M502 0H1024L995 61L961 91L905 105L844 132L782 100L715 63L679 82L645 108L615 88L570 54L502 105L454 94L408 125L352 98L307 73L337 50L411 26L468 47L505 27Z',
  desert: 'M521 0H939L909 36L850 68L786 67L737 102L661 80L591 120L436 120L405 69Z',
  ocean: 'M535 0H1040L1005 99L955 144L895 166L789 160L739 141L697 144L652 126L628 119L604 135Z',
  cherry: 'M780 0H827L787 41L698 85L627 107L538 88L586 63L688 69Z',
  autumn: 'M674 0H904L819 32L767 63L696 54L657 68L614 51Z',
  rainforest: 'M635 0H802L741 42L691 61L660 93L610 92Z',
  oasis: 'M583 0H1034L968 41L945 9L911 59L866 42L812 72L767 55L688 73L564 96Z',
  glacier: 'M391 0H957V50L887 85L774 54L708 12L646 68L589 75L532 34L482 49L394 34Z',
  spring: 'M382 0H645L574 28L543 13L483 32L415 37Z',
  cloud: 'M0 0H1200V157H0Z',
  sky: 'M302 0H740L664 28L606 41L556 102L448 70L381 48L340 26Z',
  thunder:
    'M130 0H1132V110L1031 126L942 101L867 140L751 106L663 134L546 128L474 78L366 119L310 67L249 92L223 48L136 88Z',
  star: 'M246 0H908V135H353L315 78L273 63Z',
  moon: 'M151 0H884L846 54L842 136L507 141L383 130L285 97L234 122L151 134Z',
  sun: 'M202 0H353L339 64L254 37L195 64ZM861 0H1066L997 39L923 76Z',
  rainbow: 'M486 0H963L895 59L844 49L730 108L640 116L544 136L428 130L396 60Z',
  salt: 'M0 0H1200V132H897L774 145L603 124L417 135L315 98L164 125H0Z',
  candy: 'M361 0H662L585 62L494 71L416 44Z',
  aurora: 'M227 0H1100L1046 64L963 83L836 115L743 129L616 108L510 61L478 77L420 52L366 92L288 76Z',
  dream: 'M429 0H681L626 58L563 87L549 16L534 64L493 96Z',
};

// Find disjoint clear squares by computing the maximal square ending at
// each pixel of a quarter-size sky mask. A margin protects the glow too.
export function starSlots(mask, w, h) {
  const sizes = new Uint16Array(w * h),
    candidates = [];
  for (let y = 1; y < h; y++)
    for (let x = 1; x < w; x++) {
      const i = y * w + x;
      if (mask[i] !== 255) continue;
      const side = 1 + Math.min(sizes[i - 1], sizes[i - w], sizes[i - w - 1]);
      sizes[i] = side;
      if (side >= 11)
        candidates.push({ x: (x + 1 - side / 2) * 4, y: (y + 1 - side / 2) * 4, r: side * 2 });
    }
  const slots = [];
  for (const item of candidates.sort((a, b) => b.r - a.r)) {
    if (slots.every((s) => Math.abs(s.x - item.x) >= s.r + item.r + 4)) {
      slots.push(item);
      if (slots.length === 5) break;
    }
  }
  return slots.sort((a, b) => a.x - b.x);
}
function slotsFor(path, source, id) {
  if (!path) return [];
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 44;
  const c = canvas.getContext('2d');
  c.scale(0.25, 0.25);
  c.fill(path);
  // Keep clear of the swept areas even when an object moves off its
  // original position. Reject bright cloud cores and dense foliage.
  c.globalCompositeOperation = 'source-in';
  c.drawImage(source, 0, 0, 1200, 800);
  if (id === 'meadow') c.clearRect(857, 0, 343, 176);
  if (id === 'cloud') {
    c.clearRect(420, 0, 130, 145);
    c.clearRect(590, 107, 66, 69);
    c.clearRect(895, 0, 255, 176);
  }
  if (id === 'ocean') c.clearRect(775, 115, 189, 61);
  const pixels = c.getImageData(0, 0, 300, 44).data;
  return starSlots(
    Uint8Array.from({ length: 300 * 44 }, (_, i) => {
      const k = i * 4,
        r = pixels[k],
        g = pixels[k + 1],
        b = pixels[k + 2];
      if ((r > 195 && g > 190 && b > 175) || (g > r + 9 && g > b + 12)) return 0;
      return pixels[k + 3];
    }),
    300,
    44,
  );
}

// Re-map the value of the painted blues to a warm sky palette. Preserve
// cloud highlights and rock shading rather than washing out the ground.
function sunset(g, scale, light, horizon) {
  const strength = light.twilight * (1 - light.dusk);
  if (!strength) return;
  const w = g.canvas.width,
    h = Math.ceil(horizon * scale);
  const frame = g.getImageData(0, 0, w, h),
    p = frame.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i],
      green = p[i + 1],
      b = p[i + 2],
      y = Math.floor(i / 4 / w) / scale;
    const value = (r * 0.21 + green * 0.6 + b * 0.19) / 255;
    const blue = Math.min(1, Math.max(0, (b - r + 13) / 58));
    const cloud = Math.max(0, (value - 0.62) / 0.38);
    const f = strength * Math.max(blue, cloud) * Math.min(1, (horizon - y) / 95);
    const warm = Math.min(1, y / 124);
    const rose = light.morning ? 24 : 0;
    p[i] = r + (Math.min(255, 42 + value * 261 + warm * 58) - r) * f;
    p[i + 1] = green + (value * (116 + value * 91 + warm * 40) + rose * 0.6 - green) * f;
    p[i + 2] = b + (63 + value * 85 + rose + cloud * 50 - warm * 56 - b) * f;
  }
  g.putImageData(frame, 0, 0);
}

export function splitPainting(source, id, light, make, scale) {
  const [edge, outline] = depthProfiles[id];
  const sky = skyWindows[id] ? new Path2D(skyWindows[id]) : null;
  const near = new Path2D(outline + 'V800H0Z');
  const w = source.canvas.width;
  const slots = light.dusk > 0.5 ? slotsFor(sky, source.canvas, id) : [];
  if (sky) sunset(source, scale, light, edge);
  const night =
    light.dusk * (['abyss', 'vent', 'aurora', 'star', 'dream', 'volcano'].includes(id) ? 0.38 : 1);
  const warmth = sky ? light.twilight * (1 - light.dusk) : 0;
  function crop(top, bottom, path, exclude, tint) {
    const g = make();
    g.canvas.height = Math.ceil(bottom * scale) - Math.floor(top * scale);
    g.translate(0, -Math.floor(top * scale));
    g.scale(scale, scale);
    if (path) g.clip(path);
    g.drawImage(source.canvas, 0, 0, 1200, 800);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = warmth * tint;
    g.fillStyle = light.morning ? '#f49266' : '#ce552f';
    g.fillRect(0, 0, 1200, 800);
    g.globalAlpha = night;
    const shade = g.createLinearGradient(0, 0, 0, 800);
    shade.addColorStop(0, '#030826ef');
    shade.addColorStop(0.42, '#10194bad');
    shade.addColorStop(1, '#11173580');
    g.fillStyle = shade;
    g.fillRect(0, 0, 1200, 800);
    if (exclude) {
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = 1;
      g.fill(exclude);
    }
    return (c) =>
      c.drawImage(g.canvas, 0, Math.floor(top * scale) / scale, w / scale, g.canvas.height / scale);
  }
  const air = sky ? crop(0, edge, null, null, 0.04) : null;
  const ridge = crop(0, edge, null, sky, 0.19);
  const field = crop(edge, 800, null, null, 0.13);
  const front = crop(450, 800, near, null, 0.13);
  return { air, ridge, field, front, slots };
}
