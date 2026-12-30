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
