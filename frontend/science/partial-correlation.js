/* Exploratory partial correlation on explicitly aligned, quality-screened triples. */
function sciencePartialCorrelation(rows, minPairs = 10) {
  if (!Number.isInteger(minPairs) || minPairs < 4) throw new RangeError('minPairs');
  const valid = rows.filter((p) => [p.x, p.y, p.z].every(Number.isFinite));
  const n = valid.length;
  const info = { n, excluded: rows.length - n, r: null, partial: null };
  if (n < minPairs) return { ...info, reason: 'insufficient_pairs' };
  const columns = ['x', 'y', 'z'].map((key) => {
    const values = valid.map((p) => p[key]);
    const scale = values.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    if (!scale) return values;
    const scaled = values.map((v) => v / scale);
    const mean = scaled.reduce((sum, v) => sum + v, 0) / n;
    return scaled.map((v) => v - mean);
  });
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const [x, y, z] = columns;
  const corr = (a, b) => {
    const denom = Math.sqrt(dot(a, a)) * Math.sqrt(dot(b, b));
    return denom > 0 ? Math.max(-1, Math.min(1, dot(a, b) / denom)) : null;
  };
  const r = corr(x, y);
  if (r === null || !(dot(z, z) > 0)) return { ...info, r, reason: 'constant_series' };
  const residual = (a) => {
    const slope = dot(a, z) / dot(z, z);
    return a.map((v, i) => v - slope * z[i]);
  };
  const rx = residual(x);
  const ry = residual(y);
  const tolerance = 1e-12;
  if (dot(rx, rx) <= tolerance * dot(x, x) || dot(ry, ry) <= tolerance * dot(y, y)) {
    return { ...info, r, reason: 'near_collinear_control' };
  }
  return { ...info, r, partial: corr(rx, ry), reason: null };
}
