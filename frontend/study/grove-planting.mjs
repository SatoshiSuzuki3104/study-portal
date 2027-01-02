// One unlocked stage per call. The transaction owner supplies stable terrain
// anchors (never camera coordinates) and retains the seedling on a null result.
export function plantingSite({ cells, occupied, blocked, capacity, autoLimit, mode, target }) {
  if (
    !Array.isArray(cells) ||
    !(occupied instanceof Set) ||
    !(blocked instanceof Set) ||
    !Number.isSafeInteger(capacity) ||
    capacity < 0 ||
    !['manual', 'auto'].includes(mode)
  )
    throw Error('植樹条件が不正です');
  const ids = new Set();
  const trees = [];
  const free = [];
  for (const cell of cells) {
    const { i, x, y } = cell;
    if (
      !Number.isSafeInteger(i) ||
      i < 0 ||
      ids.has(i) ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    )
      throw Error('植樹位置が不正です');
    ids.add(i);
    // A terrain change must never evict a previously planted tree.
    if (occupied.has(i)) trees.push(cell);
    else if (!blocked.has(i)) free.push(cell);
  }
  if (trees.length !== occupied.size || [...blocked].some((i) => !ids.has(i)))
    throw Error('島に存在しない位置です');
  const limit = Math.min(capacity, trees.length + free.length);
  if (trees.length >= limit) return null;
  if (mode === 'manual') return free.some(({ i }) => i === target) ? target : null;
  if (!Number.isFinite(autoLimit) || autoLimit < 0 || autoLimit > 1)
    throw Error('自動植樹の密度が不正です');
  if ((trees.length + 1) / limit > autoLimit) return null;

  // Maximize nearest-neighbour distance. Use the original scene order for
  // an empty island and ties, regardless of the current rendering order.
  let best;
  let distance = -1;
  for (const cell of free) {
    let nearest = Infinity;
    for (const tree of trees)
      nearest = Math.min(nearest, Math.hypot(cell.x - tree.x, cell.y - tree.y));
    if (
      nearest > distance ||
      (nearest === distance &&
        ((cell.order ?? cell.i) - (best.order ?? best.i) || cell.i - best.i) < 0)
    ) {
      best = cell;
      distance = nearest;
    }
  }
  return best.i;
}

// Scene-space geometry, independent of canvas size and account storage.
// The owner supplies approved terrain and the mature footprint, not the canopy.
function validFootprint(site) {
  return (
    site &&
    ['x', 'y', 'rx', 'ry'].every((key) => Number.isFinite(site[key])) &&
    site.rx > 0 &&
    site.ry > 0
  );
}

function overlapsFootprint(a, b) {
  return Math.hypot((a.x - b.x) / (a.rx + b.rx), (a.y - b.y) / (a.ry + b.ry)) < 1;
}

function randomFor(seed) {
  let value = 2166136261;
  for (const character of String(seed)) {
    value ^= character.codePointAt(0);
    value = Math.imul(value, 16777619);
  }
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

// Null is a normal result: never consume a reward or move an existing plant
// when terrain, mature roots or the capacity invalidate all candidate sites.
export function naturalPlantingSite({
  bounds,
  occupied,
  blocked = [],
  capacity = 25,
  mode,
  target,
  seed,
  footprint,
}) {
  if (
    !bounds ||
    !['left', 'right', 'top', 'bottom'].every((key) => Number.isFinite(bounds[key])) ||
    bounds.left >= bounds.right ||
    bounds.top >= bounds.bottom ||
    !Array.isArray(occupied) ||
    !Array.isArray(blocked) ||
    ![...occupied, ...blocked].every(validFootprint) ||
    !Number.isSafeInteger(capacity) ||
    capacity < 0 ||
    !['manual', 'auto'].includes(mode) ||
    typeof footprint !== 'function'
  )
    throw Error('自由配置条件が不正です');
  if (occupied.length >= capacity) return null;
  const candidate = (point) => {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
    const { rx, ry } = footprint(point);
    const site = { x: point.x, y: point.y, rx, ry };
    if (
      !validFootprint(site) ||
      site.x - site.rx < bounds.left ||
      site.x + site.rx > bounds.right ||
      site.y - site.ry < bounds.top ||
      site.y + site.ry > bounds.bottom ||
      occupied.some((other) => overlapsFootprint(site, other)) ||
      blocked.some((other) => overlapsFootprint(site, other))
    )
      return null;
    return site;
  };
  if (mode === 'manual') return candidate(target);
  const random = randomFor(seed);
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < 384; i++) {
    const site = candidate({
      x: bounds.left + random() * (bounds.right - bounds.left),
      y: bounds.top + random() * (bounds.bottom - bounds.top),
    });
    const variation = random();
    if (!site) continue;
    const nearest = occupied.reduce(
      (distance, other) => Math.min(distance, Math.hypot(site.x - other.x, site.y - other.y)),
      Infinity,
    );
    // Prefer breathing room without creating a mechanically even grid.
    const score = Math.min(nearest, 150) + 52 * variation;
    if (score > bestScore) {
      best = site;
      bestScore = score;
    }
  }
  return best;
}

// Conservative ground footprint: roots occupy far less than the visible crown.
// The actor radius adds clearance; the result is a blocked horizontal interval.
export function rootClearance(root, y, radiusX, radiusY) {
  if (
    !validFootprint(root) ||
    ![y, radiusX, radiusY].every(Number.isFinite) ||
    radiusX < 0 ||
    radiusY < 0
  )
    throw Error('通行条件が不正です');
  if (Math.abs(y - root.y) >= root.ry + radiusY) return null;
  // Expanded bounding rectangle is intentionally conservative at the corners.
  return [root.x - root.rx - radiusX, root.x + root.rx + radiusX];
}

export function meadowPlantFootprint(cell) {
  return { x: cell.x, y: cell.y, rx: 48 * cell.size, ry: 18 * cell.size };
}

// Versioned, normalized persisted positions. V1 is replayed by backup validation;
// do not change its geometry or random sequence without a new version.
export const MEADOW_LAYOUT_VERSION = 1;
const MEADOW_WIDTH = 1200;
const MEADOW_HEIGHT = 800;
const POSITION_UNITS = 10000;
const SIZE_UNITS = 1000000;
const MEADOW_BOUNDS = { left: 93, right: 1107, top: 330, bottom: 740 };
const MEADOW_OPENINGS = [
  { x: 620, y: 537, rx: 46, ry: 55 },
  { x: 557, y: 655, rx: 46, ry: 64 },
];
const meadowSize = (y) => 0.45 + ((y - 324) / 410) * 0.204;

export function meadowPosition(x, y) {
  return {
    x: Math.round((x / MEADOW_WIDTH) * POSITION_UNITS),
    y: Math.round((y / MEADOW_HEIGHT) * POSITION_UNITS),
  };
}

function storedPosition(x, y, size) {
  return { ...meadowPosition(x, y), size: Math.round(size * SIZE_UNITS) };
}

export function meadowCell(position, order) {
  if (position === null || position === undefined) return null;
  return {
    i: order,
    order,
    x: (position.x / POSITION_UNITS) * MEADOW_WIDTH,
    y: (position.y / POSITION_UNITS) * MEADOW_HEIGHT,
    size: position.size / SIZE_UNITS,
  };
}

// Exact old meadow order/size, rounded to a fraction of a scene pixel.
// Only the first explicit layout snapshots these anchors, so legacy saves are
// not rewritten or rearranged. Source and target islands retain independent IDs.
function legacyMeadowLayout(ids) {
  const slots = [
    11, 1, 23, 5, 14, 3, 21, 8, 17, 10, 2, 19, 7, 24, 0, 12, 16, 4, 22, 6, 18, 9, 15, 13, 20,
  ];
  const legacyNoise = (i) => {
    const value = Math.sin(i * 78.233 + 4.17) * 43758.5453;
    return value - Math.floor(value);
  };
  return ids.map((treeId, order) => {
    const slot = slots[order];
    const row = Math.floor(slot / 5);
    const column = slot % 5;
    const x = 116 + column * 214 + [0, 108, 4, 112, 8][row] + (legacyNoise(slot + 35) - 0.5) * 8;
    const y = 324 + row * 91 + legacyNoise(slot + 15) * 11;
    return { treeId, position: storedPosition(x, y, 0.45 + row * 0.051) };
  });
}

export function latestMeadowLayout(events, island) {
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (event.island === island && event.layoutVersion === MEADOW_LAYOUT_VERSION)
      return event.layout;
  }
  return null;
}

export function meadowPlantingMode(events) {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].type === 'planting-mode') return events[i].mode;
  }
  return 'auto';
}

function layoutFootprint(cell) {
  return { x: cell.x, y: cell.y, rx: 78 * cell.size, ry: 40 * cell.size };
}

// A complete island snapshot belongs to the immutable award/fusion/placement
// event. Unplaced rewards are represented by null, not by deleting a tree.
// A failed manual proposal throws; an auto proposal with no space preserves the
// existing position (or leaves the newly earned tree available for later planting).
export function planMeadowLayout({ activeIds, baselineIds, previous, treeId, mode, target, seed }) {
  const validIds = (ids) =>
    Array.isArray(ids) &&
    ids.length <= 25 &&
    ids.every((id) => typeof id === 'string' && id.length > 0) &&
    new Set(ids).size === ids.length;
  if (
    !validIds(activeIds) ||
    !validIds(baselineIds) ||
    !activeIds.includes(treeId) ||
    !['auto', 'manual', 'hold'].includes(mode)
  )
    throw Error('植栽記録が不正です');
  const base = previous ?? legacyMeadowLayout(baselineIds);
  const positions = new Map(base.map((row) => [row.treeId, row.position]));
  const prior = positions.get(treeId) ?? null;
  const occupied = activeIds
    .filter((id) => id !== treeId)
    .map((id, order) => meadowCell(positions.get(id), order))
    .filter(Boolean)
    .map(layoutFootprint);
  const footprint = ({ y }) => ({ rx: 78 * meadowSize(y), ry: 40 * meadowSize(y) });
  const options = {
    bounds: MEADOW_BOUNDS,
    occupied,
    blocked: MEADOW_OPENINGS,
    footprint,
    seed: String(seed) + ':meadow-v1:' + treeId,
  };
  let position = prior;
  if (mode === 'hold') {
    if (prior !== null) throw Error('植栽済み個体を保留にできません');
  } else {
    if (
      mode === 'manual' &&
      (!target ||
        !Number.isSafeInteger(target.x) ||
        !Number.isSafeInteger(target.y) ||
        target.x < 0 ||
        target.x > POSITION_UNITS ||
        target.y < 0 ||
        target.y > POSITION_UNITS)
    )
      throw Error('植栽座標が不正です');
    const point =
      mode === 'manual'
        ? {
            x: (target.x / POSITION_UNITS) * MEADOW_WIDTH,
            y: (target.y / POSITION_UNITS) * MEADOW_HEIGHT,
          }
        : undefined;
    const site = naturalPlantingSite({ ...options, mode, target: point });
    if (site) {
      const rounded = storedPosition(site.x, site.y, meadowSize(site.y));
      const cell = meadowCell(rounded, 0);
      // Validate the actually saved coordinate, not just the unrounded candidate.
      if (naturalPlantingSite({ ...options, mode: 'manual', target: cell })) position = rounded;
      else if (mode === 'manual') throw Error('この位置には植えられません');
    } else if (mode === 'manual') throw Error('この位置には植えられません');
  }
  return activeIds.map((id) => ({
    treeId: id,
    position: id === treeId ? position : (positions.get(id) ?? null),
  }));
}

export function demoMeadowLayout(ids, seed) {
  let previous = [];
  for (const [index, treeId] of ids.entries())
    previous = planMeadowLayout({
      activeIds: ids.slice(0, index + 1),
      baselineIds: [],
      previous,
      treeId,
      mode: 'auto',
      seed,
    });
  return previous;
}
