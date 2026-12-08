function rowIn(ids) {
  return 'in.(' + ids.map((id) => JSON.stringify(String(id))).join(',') + ')';
}
function chooseOsakaRepresentatives(meta, preferred = new Map()) {
  const groups = new Map();
  for (const r of meta) {
    if (
      typeof r.record_id !== 'string' ||
      typeof r.metric_id !== 'string' ||
      typeof r.location_id !== 'string'
    )
      throw Error('大阪府系列索引の形式不正');
    if (!groups.has(r.metric_id)) groups.set(r.metric_id, []);
    groups.get(r.metric_id).push(r);
  }
  const picks = [],
    counts = new Map();
  for (const [id, rs] of groups) {
    counts.set(id, new Set(rs.map((r) => r.location_id)).size);
    const rank = (r) =>
      r.location_id === preferred.get(id)
        ? 0
        : r.location_id.endsWith(':出来島小学校')
          ? 1
          : r.location_id.startsWith('osaka-air-all:大阪市:')
            ? 2
            : 3;
    rs.sort(
      (a, b) =>
        rank(a) - rank(b) ||
        a.location_id.localeCompare(b.location_id) ||
        a.record_id.localeCompare(b.record_id),
    );
    picks.push(rs[0]);
  }
  return { picks, counts };
}
