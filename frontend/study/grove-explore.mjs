// Exploration rooms are a projection of the existing earned island count, not a new save format.
import { TREE_SPECIES, seasonForMonth } from './grove-tree-catalog.mjs';
import { SPECIES } from './grove-catalog.mjs';
import { landscapePreview } from './grove-scene.mjs';
import {
  DAILY_ANIMAL_LIMIT,
  harvestTree,
  treeGrowth,
  islandBiome,
  unlockedIslandCount,
} from './grove-ecosystem.mjs';
import { availableHarvestOrdinals } from './grove-mvp.mjs';
import { jstDate } from './roadmap-core.mjs';

export const ROOMS_PER_FLOOR = 4;
const treeSpecies = new Map(TREE_SPECIES.map((row) => [row.id, row]));
export function roomTimestamp(state, island) {
  const event = state.events.find(
    (row) =>
      row.type === 'islands' &&
      Number.isSafeInteger(row.first) &&
      island >= row.first &&
      island < row.first + row.count,
  );
  if (event)
    return { at: event.at, source: state.scope === 'grove-demo' ? '試遊生成' : '解放日時' };
  const previous = [...state.trees, ...state.animals]
    .filter((row) => row.island === island && Number.isSafeInteger(row.obtainedAt))
    .map((row) => row.obtainedAt);
  return previous.length
    ? { at: Math.min(...previous), source: '初記録' }
    : { at: null, source: '日時未記録' };
}
export function harvestableRoomTrees(state, island, now) {
  const season = seasonForMonth(Number(jstDate(now).slice(5, 7)));
  return state.trees.filter((tree) => {
    const species = treeSpecies.get(tree.speciesId);
    return (
      tree.island === island &&
      tree.status === 'active' &&
      tree.obtainedAt <= now &&
      treeGrowth(state, tree).mature &&
      species &&
      (!species.season || species.season === season)
    );
  });
}
export function harvestRoom(state, event, now) {
  if (
    event.scope !== state.scope ||
    event.confirmed !== true ||
    !Number.isSafeInteger(event.island) ||
    event.island < 0 ||
    event.island >= unlockedIslandCount(state)
  )
    throw Error('採取する部屋を確認してください');
  if (
    typeof event.id !== 'string' ||
    !event.id ||
    event.at > now ||
    !Number.isSafeInteger(event.at)
  )
    throw Error('採取操作が不明です');
  const prefix = event.id + ':auto:';
  if (state.events.some((row) => row.type === 'harvest' && row.id.startsWith(prefix))) return state;
  const credits = availableHarvestOrdinals(state);
  const trees = harvestableRoomTrees(state, event.island, event.at).slice(0, credits.length);
  let next = state;
  for (const [i, tree] of trees.entries())
    next = harvestTree(
      next,
      { ...event, id: prefix + i, treeId: tree.id, ordinal: credits[i] },
      now,
    );
  return next;
}
function n(tag, text = '', className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function btn(text, action, disabled = false) {
  const el = n('button', text);
  el.type = 'button';
  el.disabled = disabled;
  el.addEventListener('click', action);
  return el;
}
function dateLabel(value) {
  return new Date(value + 9 * 3600000).toISOString().slice(0, 19).replace('T', ' ') + ' JST';
}
// Map illustrations only. No encounter draw or sighting is recorded.
const SCENES = {
  meadow: ['草原のつむじ風', '🌀', 'spin'],
  desert: ['砂丘を渡る砂嵐', '〰️', 'wind'],
  ocean: ['沖から寄せる大波', '🌊', 'wind'],
  abyss: ['巨大イカの回遊', '🦑', 'swim'],
  volcano: ['火口から舞う火の粉', '🔥', 'rise'],
  cherry: ['桜吹雪', '🌸', 'fall'],
  bamboo: ['強風に舞う笹', '🍃', 'wind'],
  autumn: ['紅葉の渦', '🍁', 'spin'],
  rainforest: ['大粒のスコール', '💧', 'fall'],
  oasis: ['蜃気楼のヤシの木', '🌴', 'shimmer'],
  coral: ['クジラの群れ', '🐋', 'swim'],
  vent: ['熱水の噴出', '🫧', 'rise'],
  glacier: ['氷壁の崩落', '🧊', 'fall'],
  spring: ['間欠泉のしぶき', '💦', 'rise'],
  cloud: ['雲の滝', '☁️', 'fall'],
  sky: ['雲の中へ', '☁️', 'wind'],
  thunder: ['雲間の稲妻', '⚡', 'shimmer'],
  star: ['流星群', '🌠', 'fall'],
  moon: ['月面の隕石', '☄️', 'fall'],
  sun: ['太陽フレア', '☀️', 'rise'],
  rainbow: ['二重虹', '🌈', 'shimmer'],
  crystal: ['水晶の連鎖発光', '💎', 'shimmer'],
  fungus: ['発光胞子', '✨', 'rise'],
  salt: ['鏡のような湖面', '🪞', 'shimmer'],
  candy: ['飴の雨', '🍬', 'fall'],
  machine: ['連動する歯車', '⚙️', 'spin'],
  fossil: ['古代生物の幻影', '🦕', 'shimmer'],
  wetland: ['蛍の光', '🟡', 'rise'],
  aurora: ['極光のゆらぎ', '🌌', 'shimmer'],
  dream: ['重力反転', '🌳', 'rise'],
};
const MOTIONS = {
  spin: ['rotate(0)', 'rotate(360deg)'],
  wind: ['translate(-160%, 30%)', 'translate(160%, -30%)'],
  swim: ['translate(150%, 30%)', 'translateY(-40%)', 'translate(-150%, 30%)'],
  rise: ['translateY(140%) scale(.6)', 'translateY(-140%)'],
  fall: ['translate(90%, -150%)', 'translate(-90%, 150%)'],
  shimmer: ['scale(.65)', 'scale(1.3)', 'scale(1)'],
};

export function roomGuide(island) {
  const biome = islandBiome(island);
  const tree = TREE_SPECIES.find((row) => row.biomeId === biome.id);
  const animals = biome.speciesIds.map((id) => SPECIES.find((row) => row.id === id).name);
  const [title, symbol, motion] = SCENES[biome.id];
  return { biome, tree, animals, title, symbol, motion };
}

function roomIllustration(island, demo) {
  const guide = n('details', '', 'nx-grove-room-info');
  const { biome, tree, animals, title, symbol, motion } = roomGuide(island);
  guide.append(n('summary', '島の見どころ ・ ' + title));
  guide.addEventListener('toggle', () => {
    if (!guide.open || guide.childElementCount > 1) return;
    const frame = n('div');
    frame.style.cssText = 'position:relative;overflow:hidden;border-radius:8px;margin:6px 0';
    frame.setAttribute('aria-hidden', 'true');
    const picture = landscapePreview(
      biome.id,
      [],
      ['star', 'moon', 'aurora', 'wetland'].includes(biome.id),
    );
    picture.style.cssText = 'display:block;width:100%;height:auto';
    frame.append(picture);
    const icons = [];
    for (const [x, y] of [
      [20, 48],
      [46, 32],
      [72, 57],
    ]) {
      if (biome.id === 'rainbow' && icons.length === 2) break;
      const icon = n('span', symbol);
      icon.style.cssText = 'position:absolute;font-size:22px;left:' + x + '%;top:' + y + '%';
      frame.append(icon);
      icons.push(icon);
    }
    guide.append(frame);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && icons[0].animate) {
      guide.append(
        btn('演出を再生', () => {
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          icons.forEach((icon, i) => {
            for (const animation of icon.getAnimations()) animation.cancel();
            icon.animate(
              { transform: MOTIONS[motion], opacity: [0, 1, 1, 0] },
              { duration: 2000, delay: i * 200, easing: 'ease-in-out' },
            );
          });
        }),
      );
    }
    guide.append(
      n('small', '幻想演出のみ。目撃記録や報酬は増えません。'),
      n(
        'p',
        (demo ? '試遊の植樹例' : '学習で育つ木の候補') +
          ' ・ ' +
          tree.name +
          ' → ' +
          tree.materialName,
      ),
      n('p', (demo ? '体験用の動物' : '筋トレで出会える動物') + ' ・ ' + animals.join('、')),
      n(
        'small',
        demo
          ? '試遊の記録は本番に残りません。'
          : '動物の抽選は全島で1日' + DAILY_ANIMAL_LIMIT + '回まで。休養日も島を探索できます。',
      ),
    );
  });
  return guide;
}

export function explorationMap(state, island, onIsland) {
  const count = unlockedIslandCount(state),
    floor = Math.floor(island / ROOMS_PER_FLOOR),
    floors = Math.ceil(count / ROOMS_PER_FLOOR),
    start = floor * ROOMS_PER_FLOOR;
  const root = n('div', '', 'nx-grove-map');
  const heading = n('div', '', 'nx-grove-map-header');
  heading.append(n('strong', '地下 ' + (floor + 1) + '階'), n('small', '' + floors + '階まで解放'));
  root.append(heading);
  const map = n('div', '', 'nx-grove-map-grid');
  map.setAttribute('aria-label', '部屋の探索マップ');
  map.setAttribute('role', 'group');
  // Four rectangular rooms connected in a winding loop. Original geometry, no external map assets.
  const layout = [
    [1, 1],
    [1, 3],
    [3, 3],
    [3, 1],
  ];
  for (const [i, [row, col]] of layout.entries()) {
    const room = start + i,
      unlocked = room < count,
      biome = islandBiome(room);
    const tile = btn('', () => onIsland(room), !unlocked);
    tile.className = 'nx-grove-room';
    tile.dataset.biome = biome.id;
    tile.style.gridRow = String(row);
    tile.style.gridColumn = String(col);
    tile.setAttribute(
      'aria-label',
      unlocked ? '部屋 ' + (room + 1) + ' ' + biome.name : '未解放の部屋 ' + (room + 1),
    );
    tile.setAttribute('aria-pressed', String(room === island));
    tile.append(
      n('strong', 'R' + String(room + 1).padStart(2, '0')),
      n('small', unlocked ? biome.name : '未解放'),
    );
    map.append(tile);
  }
  for (const [row, col, dir] of [
    [1, 2, 'h'],
    [2, 3, 'v'],
    [3, 2, 'h'],
    [2, 1, 'v'],
  ]) {
    const c = n('span', '', 'nx-grove-corridor ' + dir);
    c.style.gridRow = String(row);
    c.style.gridColumn = String(col);
    map.append(c);
  }
  root.append(map);
  const meta = roomTimestamp(state, island);
  const details = n('div', '', 'nx-grove-room-info');
  details.append(
    n('strong', 'R' + String(island + 1).padStart(2, '0') + ' ｜ ' + islandBiome(island).name),
    n('small', meta.at === null ? meta.source : meta.source + ' ' + dateLabel(meta.at)),
  );
  root.append(details);
  const nav = n('div', '', 'nx-grove-floor-nav');
  nav.append(
    btn('上の階', () => onIsland((floor - 1) * ROOMS_PER_FLOOR), floor === 0),
    btn('下の階', () => onIsland((floor + 1) * ROOMS_PER_FLOOR), floor + 1 >= floors),
  );
  root.append(nav, roomIllustration(island, state.scope === 'grove-demo'));
  return root;
}

// Called inside the scoped ledger transaction. The switch is device-local,
// while the spent ordinal and its material lot travel with the existing forest.
export function harvestFromHome(saved, scope, now) {
  const target = saved.homeHarvestTarget;
  const game = saved.grove;
  let state = game?.ecosystem;
  if (
    !state ||
    state.scope !== scope ||
    scope === 'grove-demo' ||
    saved.active ||
    (target !== 'all' &&
      (!Number.isSafeInteger(target) || target < 0 || target >= unlockedIslandCount(state)))
  )
    return 0;
  if (Number.isSafeInteger(game.ms) && game.ms > 0) {
    if (
      state.growthClockMs !== undefined &&
      (!Number.isSafeInteger(state.growthClockMs) ||
        state.growthClockMs < 0 ||
        state.growthClockMs > game.ms)
    )
      return 0;
    state = { ...state, growthClockMs: game.ms };
  }
  const credits = availableHarvestOrdinals(state);
  if (!credits.length || state.events.some((row) => row.at > now)) return 0;
  const islands =
    target === 'all' ? [...new Set(state.trees.map((tree) => tree.island))] : [target];
  const trees = islands.flatMap((i) => harvestableRoomTrees(state, i, now));
  if (!trees.length) return 0;
  let next = state;
  // Growth-aware plants can be harvested only once before regrowing.
  // Legacy snapshots keep their old behavior until the adapter migrates them.
  const growing = Number.isSafeInteger(state.growthClockMs);
  const count = Math.min(credits.length, 25, growing ? trees.length : Infinity);
  for (const [index, ordinal] of credits.slice(0, count).entries()) {
    const tree = trees[growing ? index : (ordinal - 1) % trees.length];
    next = harvestTree(
      next,
      { scope, at: now, confirmed: true, ordinal, id: 'home-harvest:' + ordinal, treeId: tree.id },
      now,
    );
  }
  game.ecosystem = next;
  return count;
}
