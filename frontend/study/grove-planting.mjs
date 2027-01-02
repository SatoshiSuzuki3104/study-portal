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
