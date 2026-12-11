/* Exploratory partial correlation on explicitly aligned, quality-screened triples. */
function sciencePartialCorrelation(rows, minPairs = 10) {
  if (!Number.isInteger(minPairs) || minPairs < 4) throw new RangeError('minPairs');
  const valid = rows.filter((p) => [p.x, p.y, p.z].every(Number.isFinite));
  const n = valid.length;
  const info = { n, excluded: rows.length - n, r: null, partial: null };
  if (n < minPairs) return { ...info, reason: 'insufficient_pairs' };
  const [x, y, z] = ['x', 'y', 'z'].map((key) =>
    centerScaledSamples(valid.map((point) => point[key])),
  );
  const r = centeredPearson(x, y);
  if (r === null || !(sampleDot(z, z) > 0)) return { ...info, r, reason: 'constant_series' };
  const residual = (a) => {
    const slope = sampleDot(a, z) / sampleDot(z, z);
    return a.map((v, i) => v - slope * z[i]);
  };
  const rx = residual(x);
  const ry = residual(y);
  const tolerance = 1e-12;
  if (
    sampleDot(rx, rx) <= tolerance * sampleDot(x, x) ||
    sampleDot(ry, ry) <= tolerance * sampleDot(y, y)
  ) {
    return { ...info, r, reason: 'near_collinear_control' };
  }
  return { ...info, r, partial: centeredPearson(rx, ry), reason: null };
}
