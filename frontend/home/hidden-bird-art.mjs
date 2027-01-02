// Original pixel art. Weights are NEXUS encounter mechanics, not real wildlife rarity.
export const SPECIES = {
  woodcock: { name: 'アメリカヤマシギ', rarity: '通常', weight: 44, motion: '揺れ歩き' },
  tit: { name: 'シマエナガ', rarity: '通常', weight: 31, motion: 'ホップ' },
  kingfisher: { name: 'カワセミ', rarity: 'ややレア', weight: 10, motion: '水面へのダイブ' },
  hoopoe: { name: 'ヤツガシラ', rarity: 'レア', weight: 6, motion: '冠羽を開く' },
  ptarmigan: { name: 'ライチョウ', rarity: 'レア', weight: 4, motion: '雪上の歩行' },
  snowyOwl: { name: 'シロフクロウ', rarity: '激レア', weight: 3, motion: '首を回す・瞬き' },
  shoebill: { name: 'ハシビロコウ', rarity: '伝説', weight: 2, motion: '静止からお辞儀' },
};

export function chooseSpecies(roll) {
  const total = Object.values(SPECIES).reduce((sum, item) => sum + item.weight, 0);
  let target = Math.max(0, Math.min(0.999999999, roll)) * total;
  for (const [id, item] of Object.entries(SPECIES)) {
    target -= item.weight;
    if (target < 0) return id;
  }
  return 'woodcock';
}

// A stable encounter ID determines the unusual double-motion variant; reloading cannot reroll it.
export function specialMotion(id) {
  let hash = 2166136261;
  for (const char of id) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 20 === 0;
}

// Pixel coordinates, not scaled/vector silhouettes: feet and torsos move on different phases.
export function drawBird(canvas, species, phase = 0) {
  const ctx = canvas.getContext('2d');
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  ctx.clearRect(0, 0, 32, 28);
  const dark = '#392d30';
  if (species === 'woodcock') {
    const step = [0, 1, 1, 0, 0, -1, -1, 0][phase % 8];
    const foot = phase % 8 >= 4 ? 1 : -1;
    rect('#916b50', 10 + foot, 21, 2, 5);
    rect(dark, 9 + foot, 25, 4, 1);
    rect('#76513b', 16 - foot, 21, 2, 5);
    rect(dark, 15 - foot, 25, 4, 1);
    ctx.save();
    ctx.translate(step, phase % 4 === 2 ? -1 : 0);
    rect(dark, 3, 13, 5, 4);
    rect(dark, 5, 10, 17, 9);
    rect(dark, 7, 8, 14, 13);
    rect(dark, 10, 7, 9, 15);
    rect('#a16842', 6, 11, 15, 7);
    rect('#c69461', 8, 9, 12, 11);
    rect('#edc18b', 9, 18, 11, 3);
    rect('#85563f', 6, 11, 4, 6);
    rect('#724635', 10, 11, 9, 5);
    rect('#d29b67', 11, 10, 7, 2);
    rect('#b27c52', 12, 13, 6, 2);
    rect('#e0aa75', 9, 16, 5, 2);
    rect(dark, 18, 5, 6, 10);
    rect(dark, 19, 4, 4, 1);
    rect(dark, 24, 7, 1, 5);
    rect('#bd8350', 19, 5, 5, 9);
    rect('#f1c991', 20, 8, 4, 4);
    rect('#66432c', 19, 7, 5, 1);
    rect(dark, 23, 9, 2, 2);
    rect('#fff3c8', 23, 9, 1, 1);
    rect('#79544a', 24, 12, 3, 2);
    rect('#a98269', 27, 13, 2, 1);
    rect('#a98269', 29, 14, 2, 1);
    rect(dark, 30, 15, 1, 1);
    ctx.restore();
  } else if (species === 'tit') {
    const hop = [0, 0, -2, -4, -2, 0, 0, 0][phase % 8];
    rect('#74575a', 16, 23 + hop, 2, 3);
    rect('#74575a', 21, 23 + hop, 2, 3);
    ctx.save();
    ctx.translate(0, hop);
    rect(dark, 1, 12, 13, 3);
    rect('#797686', 3, 12, 9, 1);
    rect(dark, 10, 8, 17, 14);
    rect(dark, 14, 5, 10, 3);
    rect(dark, 13, 22, 11, 2);
    rect('#c8c8d0', 11, 9, 15, 13);
    rect('#fffdf5', 14, 6, 10, 16);
    rect('#fffdf5', 12, 10, 14, 9);
    rect('#9a8c97', 11, 15, 6, 4);
    rect('#ddd2cf', 12, 18, 6, 3);
    rect('#f4e2da', 19, 20, 5, 2);
    rect(dark, 23, 10, 2, phase % 8 === 6 ? 1 : 2);
    rect(dark, 27, 13, 2, 1);
    ctx.restore();
  } else {
    drawRareBird(ctx, rect, species, phase);
  }
}

function drawRareBird(ctx, rect, species, phase) {
  const dark = '#34343f';
  const p = phase % 8;
  const foot = p < 4 ? 0 : 2;
  ctx.save();
  if (species === 'kingfisher') {
    // Blue crown and wing, rusty breast and a long pointed bill; dip and return.
    ctx.translate(0, [0, 0, 1, 4, 5, 3, 1, 0][p]);
    rect('#5a4540', 12, 22, 2, 3);
    rect('#5a4540', 17, 22, 2, 3);
    rect(dark, 7, 12, 15, 10);
    rect('#e58c4e', 12, 14, 10, 8);
    rect('#214e86', 5, 13, 10, 7);
    rect('#229cce', 8, 12, 8, 4);
    rect('#154a83', 14, 5, 10, 10);
    rect('#42c6e4', 15, 5, 8, 3);
    rect('#f2dfce', 19, 11, 5, 3);
    rect(dark, 22, 8, 2, 2);
    rect('#f1eede', 22, 8, 1, 1);
    rect(dark, 24, 10, 8, 2);
    rect('#222a38', 30, 12, 2, 1);
  } else if (species === 'hoopoe') {
    // Distinctive orange crown with black tips opens and closes.
    rect('#685047', 12, 22, 2, 4);
    rect('#685047', 18, 22, 2, 4);
    rect(dark, 5, 13, 16, 10);
    rect('#dba475', 11, 12, 11, 9);
    rect('#f7e3c7', 6, 15, 9, 2);
    rect('#f7e3c7', 7, 19, 9, 2);
    rect('#d69460', 17, 8, 8, 8);
    const spread = p >= 2 && p <= 5;
    for (let i = 0; i < 5; i++) {
      const x = 19 - i * 2;
      const y = spread ? 3 + Math.abs(i - 2) : 6;
      rect('#df985d', x, y, 2, 8 - y + 4);
      rect(dark, x, y, 2, 2);
    }
    rect(dark, 22, 10, 2, 2);
    rect('#54423c', 25, 13, 5, 1);
    rect(dark, 29, 14, 3, 1);
  } else if (species === 'ptarmigan') {
    // Winter plumage; red eyebrow and feathered legs.
    rect('#9ca5ad', 11 + foot, 22, 3, 4);
    rect('#9ca5ad', 18 - foot, 22, 3, 4);
    ctx.translate(p % 4 === 2 ? 1 : 0, p % 4 === 2 ? -1 : 0);
    rect('#6d7782', 4, 13, 20, 9);
    rect('#f3f4f2', 7, 11, 17, 12);
    rect('#fffdf5', 10, 9, 12, 13);
    rect('#e4e6e5', 6, 15, 10, 5);
    rect('#6d7782', 19, 6, 8, 10);
    rect('#fffdf5', 20, 6, 7, 9);
    rect('#b94a47', 23, 8, 3, 1);
    rect(dark, 24, 9, 2, 2);
    rect(dark, 27, 11, 3, 2);
  } else if (species === 'snowyOwl') {
    // Rounded white owl with bars and blinking yellow eyes.
    rect('#77818b', 11, 24, 4, 2);
    rect('#77818b', 18, 24, 4, 2);
    rect('#838a94', 7, 7, 18, 18);
    rect('#f6f7f2', 9, 5, 14, 19);
    rect('#fffdf8', 7, 9, 18, 12);
    for (let i = 0; i < 3; i++) {
      rect('#a5a7ad', 10, 16 + i * 3, 3, 1);
      rect('#a5a7ad', 19, 16 + i * 3, 3, 1);
    }
    const shift = p >= 3 && p <= 5 ? 2 : 0;
    rect(dark, 10 + shift, 10, 4, 3);
    rect(dark, 18 + shift, 10, 4, 3);
    if (p !== 6) {
      rect('#eaba4c', 11 + shift, 10, 2, 2);
      rect('#eaba4c', 19 + shift, 10, 2, 2);
    }
    rect('#514f50', 15 + shift, 14, 2, 2);
  } else if (species === 'shoebill') {
    // Slate plumage, broad shoe-shaped bill; slow bow after a still pause.
    rect('#6f7b88', 12, 19, 2, 7);
    rect('#6f7b88', 18, 19, 2, 7);
    rect(dark, 10, 25, 5, 1);
    rect(dark, 17, 25, 5, 1);
    rect('#4b596a', 7, 11, 14, 10);
    rect('#7c8c9a', 9, 10, 13, 10);
    rect('#607180', 8, 13, 9, 5);
    const bow = [0, 0, 0, 1, 4, 4, 2, 0][p];
    rect('#768b99', 17, 6, 6, 10);
    ctx.translate(bow, bow);
    rect('#607180', 17, 3, 9, 9);
    rect('#a3acb4', 18, 4, 7, 6);
    rect(dark, 23, 5, 2, 2);
    rect('#b7a087', 24, 7, 7 - bow, 5);
    rect('#776f69', 25, 11, 5 - bow, 1);
  }
  ctx.restore();
}

// Field notes are independent of encounter weights and never affect saved sightings.
export const BIRD_GUIDE = {
  woodcock: {
    scientific: 'Scolopax minor',
    habitat: '北米東部の森林、草地、林縁',
    reason: '体を前後に揺らす独特の歩行。NEXUSの野鳥さがしのきっかけになった鳥。',
    behavior:
      '長い嘴で土を探ってミミズなどを捕らえる。揺れ歩きが土中のミミズを動かす可能性はあるが、確定した理由ではない。',
    source: 'https://www.allaboutbirds.org/guide/American_Woodcock/overview',
    sourceName: 'Cornell Lab of Ornithology',
    footage: {
      file: 'woodcock.gif',
      source: 'https://commons.wikimedia.org/wiki/File:Woodcock_dancing_(36623).webm',
      author: 'Rhododendrites',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      caption: '土の上で揺れながら向きを変える姿',
      width: 216,
      height: 122,
      sha256: 'a7fff1f3ea91bd699a8f9d4a89ea16654a0a755eec7063d093efcda2459dc322',
    },
  },
  tit: {
    scientific: 'Aegithalos caudatus japonicus',
    habitat: '北海道の森林や樹木のある公園',
    reason: '白い顔と長い尾、枝先を軽やかに渡る小さな姿。ホップと首傾げのモチーフ。',
    behavior: 'エナガの北海道亜種。枝先で昆虫やクモを探し、冬は羽毛を膨らませると丸く見える。',
    source: 'https://www.ffpri.go.jp/skk/kenkyushokai/sikokudoshokubutu/enaga.html',
    sourceName: '森林総合研究所',
  },
  kingfisher: {
    scientific: 'Alcedo atthis',
    habitat: '河川、池、湖などの水辺',
    reason: '鮮やかな青と橙、素早い水面へのダイブ。',
    behavior: '水辺の枝から小魚を狙い、水に飛び込む。羽の微細構造によって青く見える。',
    source: 'https://www.rspb.org.uk/birds-and-wildlife/kingfisher',
    sourceName: 'RSPB',
    footage: {
      file: 'kingfisher.gif',
      source: 'https://commons.wikimedia.org/wiki/File:Kingfisher_2025_09_28_01.webm',
      author: 'Alexis Lours',
      license: 'CC BY 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
      caption: '枝の上で頭の向きを変える姿',
      width: 216,
      height: 192,
      sha256: '07540c011bb3fa784e7e55ad9ff190057c9772f13557a0367db1b4274e6ffefb',
    },
  },
  hoopoe: {
    scientific: 'Upupa epops',
    habitat: 'ヨーロッパ、アフリカ、アジアの開けた場所',
    reason: '扇のように広がる冠羽。着地時などに冠羽を立てる姿を再現。',
    behavior: '黒白の翼と長く細い嘴を持ち、地面で昆虫などを探す。',
    source: 'https://www.artis.nl/en/artis-zoo/what-to-explore-in-artis-zoo/eurasian-hoopoe',
    sourceName: 'ARTIS',
    footage: {
      file: 'hoopoe.gif',
      source: 'https://commons.wikimedia.org/wiki/File:Upupa_epops_-_Common_hoopoe.webm',
      author: 'Hectonichus',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      caption: '地面で体や頭を動かす姿',
      width: 208,
      height: 156,
      sha256: '37c7a334bd5ff3aa3c2bcb5c4c9c651fe0179eb40fad83bbe8c731b68c3e8df1',
    },
  },
  ptarmigan: {
    scientific: 'Lagopus muta',
    habitat: '極地・高山の岩礫地やツンドラ',
    reason: 'ふっくらした体と羽毛のある足で雪上を歩く姿。',
    behavior: '冬は白く、夏は褐色の保護色になる。羽毛のある足は雪上の移動にも役立つ。',
    source: 'https://www.allaboutbirds.org/guide/Rock_Ptarmigan/',
    sourceName: 'Cornell Lab of Ornithology',
    footage: {
      file: 'ptarmigan.gif',
      source:
        'https://commons.wikimedia.org/wiki/File:Rock_ptarmigan_(Lagopus_muta)_at_Skaftafell_National_Park,_Iceland.webm',
      author: 'Jason Eppink',
      license: 'CC BY 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/2.0',
      caption: '岩礫地で動くアイスランドの個体',
      width: 208,
      height: 156,
      sha256: '42143580884ec637a3d1717ff89417bdc92533988b000c38564ada6eaf6d809c',
    },
  },
  snowyOwl: {
    scientific: 'Bubo scandiacus',
    habitat: '北極圏のツンドラなど',
    reason: '白い羽毛に黄色い目。静かな姿からの首の動きと瞬き。',
    behavior: '開けた場所で待ち伏せし、視覚と聴覚を使って小動物などを捕らえる。',
    source: 'https://www.allaboutbirds.org/guide/Snowy_Owl/lifehistory',
    sourceName: 'Cornell Lab of Ornithology',
    footage: {
      file: 'snowyOwl.gif',
      source: 'https://commons.wikimedia.org/wiki/File:2023-02-17_ZOO_LJUBLJANA_-_bird_39.webm',
      author: 'NaIzletuSi ™',
      license: 'CC BY 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/3.0',
      caption: '飼育個体の小さな首の動き',
      width: 216,
      height: 122,
      sha256: '3fd3c275b94fc5a9af78740e6cfb2642520149db5bf6d6ab138ed8522d75290f',
    },
  },
  shoebill: {
    scientific: 'Balaeniceps rex',
    habitat: 'アフリカ東部・中央部の湿地',
    reason: '大きな嘴で長く静止し、突然動く。お辞儀との落差が面白い。',
    behavior:
      '水辺で魚が近づくまでじっと待ち、すばやく捕らえる。飼育下では頭を下げるbowingも観察される。',
    source: 'https://animals.sandiegozoo.org/animals/shoebill',
    sourceName: 'San Diego Zoo',
    extraSource: 'https://www.tokyo-zoo.net/en/ueno/blog/14423/index.html',
    footage: {
      file: 'shoebill.gif',
      source: 'https://commons.wikimedia.org/wiki/File:Shoebill_(Balaeniceps_rex).webm',
      author: 'Les Nuits Photographiques',
      license: 'CC BY 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/3.0',
      caption: '静止しながら微妙に頭を動かす飼育個体',
      width: 192,
      height: 196,
      sha256: 'b9b4b89681b62234aa70062457899b08404a735801a76f8a5571dcb9c7cca420',
    },
  },
};

export const BIRD_MEDALS = [
  { threshold: 1, name: '初発見章', style: 'first' },
  { threshold: 2, name: '銅章', style: 'bronze' },
  { threshold: 3, name: '銀章', style: 'silver' },
  { threshold: 5, name: '金章', style: 'gold' },
  { threshold: 6, name: '白金章', style: 'platinum' },
  { threshold: 8, name: '翠玉章', style: 'emerald' },
  { threshold: 10, name: '蒼玉章', style: 'sapphire' },
  { threshold: 15, name: '虹彩章', style: 'iridescent' },
];

// Counts are derived from the existing scope-scoped, unique sighting records.
export function birdMedals(rows) {
  const counts = Object.fromEntries(Object.keys(SPECIES).map((id) => [id, 0]));
  const seen = new Set();
  for (const row of rows) {
    if (!row.id || !Object.hasOwn(counts, row.species) || seen.has(row.id)) continue;
    seen.add(row.id);
    counts[row.species]++;
  }
  return {
    counts,
    allDiscovered: Object.values(counts).every((count) => count > 0),
    species: Object.fromEntries(
      Object.entries(counts).map(([id, count]) => [
        id,
        {
          earned: BIRD_MEDALS.filter(({ threshold }) => count >= threshold),
          next: BIRD_MEDALS.find(({ threshold }) => count < threshold) || null,
        },
      ]),
    ),
  };
}

// Japan has a fixed UTC+09:00 offset. A week is Monday 04:00 JST to the next
// Monday 04:00 JST, including weeks that span a month or calendar year.
const DAY_MS = 86400000;
const JST_OFFSET = 9 * 60 * 60 * 1000;
const WEEK_START_HOUR_MS = 4 * 60 * 60 * 1000;

export function birdWeekStart(timestamp) {
  const day = Math.floor((timestamp + JST_OFFSET - WEEK_START_HOUR_MS) / DAY_MS);
  const daysSinceMonday = (((day + 3) % 7) + 7) % 7;
  return (day - daysSinceMonday) * DAY_MS - JST_OFFSET + WEEK_START_HOUR_MS;
}

// Build historical awards from existing sightings rather than resetting or
// incrementing a separate stored counter. This makes sync and reload idempotent.
export function birdMedalWeeks(rows, now = Date.now()) {
  const current = birdWeekStart(now);
  const byId = new Map();
  for (const row of rows) {
    if (
      !row.id ||
      !Object.hasOwn(SPECIES, row.species) ||
      !Number.isFinite(row.foundAt) ||
      row.foundAt < 0 ||
      row.foundAt > now
    )
      continue;
    const previous = byId.get(row.id);
    if (!previous || row.foundAt < previous.foundAt) byId.set(row.id, row);
  }
  const groups = new Map([[current, []]]);
  for (const row of byId.values()) {
    const start = birdWeekStart(row.foundAt);
    if (!groups.has(start)) groups.set(start, []);
    groups.get(start).push(row);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b - a)
    .map(([start, sightings]) => {
      const timestamps = Object.fromEntries(Object.keys(SPECIES).map((id) => [id, []]));
      for (const row of sightings) timestamps[row.species].push(row.foundAt);
      const earnedAt = Object.fromEntries(
        Object.entries(timestamps).map(([id, times]) => {
          times.sort((a, b) => a - b);
          return [id, Object.fromEntries(
            BIRD_MEDALS.filter(({ threshold }) => times.length >= threshold)
              .map(({ threshold, style }) => [style, times[threshold - 1]]),
          )];
        }),
      );
      return {
        start,
        end: start + 7 * DAY_MS,
        current: start === current,
        ...birdMedals(sightings),
        earnedAt,
      };
    });
}

// Award notification for a newly committed sighting only, at its own week and
// deterministic event order (including simultaneous timestamps across tabs).
export function birdWeeklyAward(rows, sightingId) {
  const sighting = rows.find((row) => row.id === sightingId);
  if (!sighting || !Object.hasOwn(SPECIES, sighting.species) || !Number.isFinite(sighting.foundAt))
    return null;
  const earlier = rows.filter(
    (row) =>
      row.foundAt < sighting.foundAt || (row.foundAt === sighting.foundAt && row.id <= sighting.id),
  );
  const week = birdMedalWeeks(earlier, sighting.foundAt)[0];
  return BIRD_MEDALS.find(({ threshold }) => week.counts[sighting.species] === threshold) || null;
}

