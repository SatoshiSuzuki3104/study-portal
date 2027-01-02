import { MEADOW_ART, MEADOW_ANIMALS } from './grove-meadow-art-data.mjs';

// Art only. Existing tree/material IDs, saved coordinates and growth/harvest
// transactions remain authoritative. Unillustrated ingredients use a neutral
// painted plant family; the inspector retains the exact ingredient name.
const GROUPS = {
  apple: ['pantry-apple', 'honey-apple'],
  wheat: ['pantry-flour', 'pantry-bread', 'pantry-pasta'],
  tomato: ['pantry-tomato', 'pantry-ketchup', 'pantry-chili'],
  mushrooms: ['mushroom-tree'],
  oak: ['oak', 'chestnut'],
  frost: ['snow-tree', 'snow-star'],
  orange: ['winter-orange', 'lemon', 'mango', 'persimmon', 'pantry-yuzu-pepper'],
  rice: ['pantry-rice', 'pantry-mirin'],
  eggs: ['pantry-egg'],
  curry: ['pantry-curry', 'pantry-ginger', 'pantry-garlic'],
  pepper: ['pantry-pepper', 'pantry-sansho', 'pantry-cinnamon'],
  potato: ['pantry-potato', 'pantry-starch'],
  sesame: ['pantry-sesame', 'pantry-sesame-oil', 'pantry-oil', 'pantry-mustard'],
  yogurt: ['pantry-yogurt', 'pantry-milk', 'pantry-butter', 'pantry-tofu'],
  dew: ['pantry-sake', 'pantry-vinegar'],
  spring: ['pantry-water', 'pantry-dashi'],
  salt: ['pantry-salt', 'pantry-sugar', 'pantry-baking-powder', 'star-tree', 'meteor-tree'],
  vegetables: [
    'pantry-carrot',
    'pantry-cabbage',
    'pantry-cucumber',
    'pantry-onion',
    'pantry-bamboo-shoot',
    'spring-bamboo',
  ],
  lavender: ['pantry-vanilla', 'spice-tree'],
  flowers: ['pantry-honey', 'plum', 'grand-cherry'],
  snowflower: [
    'nebula-tree',
    'constellation-seed',
    'constellation-i',
    'constellation-ii',
    'constellation-iii',
    'constellation-iv',
    'constellation-v',
  ],
};
const families = new Map(
  Object.entries(GROUPS).flatMap(([family, ids]) => ids.map((id) => [id, family])),
);
const loaded = new Map();
const requests = new Map();

function stableHash(id) {
  let hash = 2166136261;
  for (const ch of String(id)) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619);
  return hash >>> 0;
}

export function meadowArtFor(speciesId, growth, treeId = '', harvested = false) {
  let name = families.get(speciesId) ?? 'flowers';
  const hash = stableHash(treeId);
  if (name === 'eggs' && hash % 3 === 0) name = 'nest';
  const family = MEADOW_ART[name];
  const stage = Math.min(5, Math.max(0, growth?.stage ?? 5));
  const regrowing = growth?.regrowing === true;
  let frame,
    reference,
    multiplier = 1;
  if (family.frames.length === 7) {
    frame = family.frames[harvested ? 6 : regrowing && stage < 3 ? 6 : stage];
    reference = family.frames[5][5];
  } else if (stage < 4 || harvested || (regrowing && stage < 3)) {
    const early = MEADOW_ART[family.early];
    // Shared early botanical silhouettes are intentionally not advertised as
    // species-specific artwork; the mature image belongs to the visual family.
    frame = early.frames[harvested ? 6 : stage];
    reference = early.frames[5][5];
    if (harvested) multiplier = 0.72;
  } else {
    frame = family.frames[0];
    reference = frame[5];
    multiplier = stage === 4 ? 0.86 : 1;
  }
  return {
    name,
    frame,
    factor: (family.width / reference) * multiplier,
    sway: family.sway,
    variation: 0.94 + (hash % 17) / 100,
    flip: hash % 2 === 0,
  };
}

export function meadowArtGeometry(art, cell) {
  const [, w, h, bx, by, bw, bh, ax, ay] = art.frame;
  const s = art.factor * cell.size * 1.65 * art.variation;
  return {
    s,
    w: w * s,
    h: h * s,
    x: -ax * s,
    y: -ay * s,
    width: bw * s,
    height: bh * s,
    bottom: (by + bh - ay) * s,
    center: (bx + bw / 2 - ax) * s * (art.flip ? -1 : 1),
  };
}

export function meadowImage(file) {
  return loaded.get(file);
}
function loadImage(file, width, height) {
  if (loaded.has(file)) return Promise.resolve();
  if (!requests.has(file))
    requests.set(
      file,
      new Promise((resolve) => {
        const img = new Image();
        const timeout = setTimeout(() => finish(false), 5500);
        function finish(ok) {
          clearTimeout(timeout);
          img.onload = img.onerror = null;
          if (ok && img.naturalWidth === width && img.naturalHeight === height)
            loaded.set(file, img);
          resolve();
        }
        img.onload = () => finish(true);
        img.onerror = () => finish(false);
        img.src = new URL('../../assets/grove-meadow/' + file, import.meta.url).href;
      }).finally(() => requests.delete(file)),
    );
  return requests.get(file);
}
export async function loadMeadowArt(entries, harvestId) {
  const needed = new Map();
  for (const { species, tree, growth } of entries) {
    const normal = meadowArtFor(species.id, growth, tree.id);
    needed.set(normal.frame[0], normal.frame);
    if (tree.id === harvestId) {
      const after = meadowArtFor(species.id, growth, tree.id, true);
      needed.set(after.frame[0], after.frame);
    }
  }
  await Promise.all([...needed.values()].map(([file, w, h]) => loadImage(file, w, h)));
  return [...needed.keys()].every((file) => loaded.has(file));
}

// Each independent painted silhouette is attached to the same saved root
// in all growth stages. Wind moves upper strips only; the soil anchor is fixed.
export function paintMeadowArt(ctx, art, cell, light, wind = 0, thumbnail = false) {
  const image = meadowImage(art.frame[0]);
  if (!image) return false;
  const geo = meadowArtGeometry(art, cell);
  const [, sw, sh, , by, , , , ay] = art.frame;
  ctx.save();
  ctx.translate(cell.x, cell.y);
  if (!thumbnail) {
    const radius = Math.max(7, Math.min(73, geo.width * 0.32));
    const ry = Math.max(2, Math.min(12, geo.height * 0.055));
    ctx.save();
    ctx.scale(1, ry / radius);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, 'rgba(24,44,20,.31)');
    gradient.addColorStop(1, 'rgba(24,44,20,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }
  ctx.scale(art.flip ? -1 : 1, 1);
  if (!thumbnail && light?.night) ctx.filter = 'brightness(.56) saturate(.76)';
  else if (!thumbnail && light?.weather >= 2) ctx.filter = 'brightness(.91) saturate(.88)';
  const sway = art.sway * wind;
  if (Math.abs(sway) < 0.05) ctx.drawImage(image, geo.x, geo.y, geo.w, geo.h);
  else {
    const step = Math.ceil(sh / 10);
    for (let sy = 0; sy < sh; sy += step) {
      const h = Math.min(step + 1, sh - sy);
      const shift = sway * Math.min(1, Math.max(0, (ay - sy) / Math.max(1, ay - by))) ** 2;
      ctx.drawImage(image, 0, sy, sw, h, geo.x + shift, geo.y + sy * geo.s, geo.w, h * geo.s);
    }
  }
  ctx.restore();
  return true;
}

export function paintMeadowThumbnail(ctx, entry, size, harvested = false) {
  const art = meadowArtFor(entry.species.id, entry.growth, entry.tree.id, harvested);
  const geo = meadowArtGeometry(art, { size: 1 });
  const factor = Math.min(size / geo.width, size / geo.height);
  return paintMeadowArt(ctx, art, { x: 0, y: 0, size: factor }, null, 0, true);
}

export async function loadMeadowAnimals(ids) {
  const frames = [...new Set(ids)].map((id) => MEADOW_ANIMALS[id]).filter(Boolean);
  await Promise.all(frames.map(([file, w, h]) => loadImage(file, w, h)));
  return frames.every(([file]) => loaded.has(file));
}

// The painterly sprites share the existing gait, foot depth and contact state.
// Body bob and wing flex are cosmetic; the simulation supplies the exact foot.
export function drawMeadowAnimal(canvas, species, appearance, light, gait) {
  const frame = MEADOW_ANIMALS[species.id];
  if (!frame || !meadowImage(frame[0])) return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const [file, , , bx, by, bw, bh] = frame;
  const image = meadowImage(file);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 80, 80);
  ctx.save();
  const flying = species.motion === 'fly';
  const scale = Math.min(76 / bw, 67 / bh);
  const width = bw * scale;
  const height = bh * scale * (flying ? 0.83 + 0.17 * Math.cos(gait) : 1);
  const bob = flying ? Math.sin(gait) * 3 : Math.abs(Math.sin(gait)) * 2.3;
  if (!flying) {
    ctx.fillStyle = '#193b2440';
    ctx.beginPath();
    ctx.ellipse(40, 76, width * 0.36, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (light.night) ctx.filter = 'brightness(.58) saturate(.76)';
  ctx.drawImage(
    image,
    bx,
    by,
    bw,
    bh,
    40 - width / 2,
    (flying ? 42 + height / 2 : 76) - height - bob,
    width,
    height,
  );
  ctx.filter = 'none';
  if (appearance.color) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.27;
    ctx.fillStyle = appearance.color;
    ctx.fillRect(0, 0, 80, 72);
  }
  ctx.restore();
  return true;
}
