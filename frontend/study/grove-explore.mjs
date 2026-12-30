// Exploration rooms are a projection of the existing earned island count, not a new save format.
import { TREE_SPECIES, seasonForMonth } from './grove-tree-catalog.mjs';
import { harvestTree, islandBiome, unlockedIslandCount } from './grove-ecosystem.mjs';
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
  root.append(nav);
  return root;
}
