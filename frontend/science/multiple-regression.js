/* Exploratory OLS on aligned, quality-screened complete cases. No causal inference. */
function scienceMultipleRegression(rows, predictorCount, minPairs = 10) {
  if (!Number.isInteger(predictorCount) || predictorCount < 1 || predictorCount > 12) {
    throw new RangeError('invalid predictor count');
  }
  if (!Number.isInteger(minPairs) || minPairs < predictorCount + 2) {
    throw new RangeError('invalid minimum sample count');
  }
  const valid = rows.filter(
    (r) =>
      Array.isArray(r.x) &&
      r.x.length === predictorCount &&
      r.x.every(Number.isFinite) &&
      Number.isFinite(r.y),
  );
  const n = valid.length;
  const info = { n, excluded: rows.length - n, predictorCount };
  if (n < minPairs) return { ...info, status: 'insufficient_samples' };
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  function standardize(values) {
    const scale = values.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
    const a = values.map((v) => v / scale);
    const mean = a.reduce((sum, v) => sum + v, 0) / n;
    const centered = a.map((v) => v - mean);
    const sd = Math.sqrt(dot(centered, centered) / n);
    return sd > 0 ? centered.map((v) => v / sd) : null;
  }
  const y = standardize(valid.map((r) => r.y));
  const columns = Array.from({ length: predictorCount }, (_, i) =>
    standardize(valid.map((r) => r.x[i])),
  );
  if (!y || columns.some((c) => c === null)) return { ...info, status: 'constant_series' };
  const q = [];
  const r = Array.from({ length: predictorCount }, () => new Array(predictorCount).fill(0));
  for (let j = 0; j < predictorCount; j++) {
    let v = [...columns[j]];
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j; i++) {
        const projection = dot(q[i], v);
        r[i][j] += projection;
        v = v.map((a, k) => a - projection * q[i][k]);
      }
    }
    const norm = Math.sqrt(dot(v, v));
    if (!(norm > 1e-8 * Math.sqrt(n))) return { ...info, status: 'near_collinear_predictors' };
    r[j][j] = norm;
    q.push(v.map((a) => a / norm));
  }
  const beta = new Array(predictorCount).fill(0);
  for (let i = predictorCount - 1; i >= 0; i--) {
    let value = dot(q[i], y);
    for (let j = i + 1; j < predictorCount; j++) value -= r[i][j] * beta[j];
    beta[i] = value / r[i][i];
  }
  const residuals = y.map((v, i) => v - columns.reduce((sum, c, j) => sum + c[i] * beta[j], 0));
  const sse = dot(residuals, residuals);
  const r2 = Math.max(0, Math.min(1, 1 - sse / dot(y, y)));
  const adjustedR2 = 1 - (1 - r2) * ((n - 1) / (n - predictorCount - 1));
  const rmseStandardized = Math.sqrt(sse / n);
  if (![...beta, r2, adjustedR2, rmseStandardized].every(Number.isFinite)) {
    return { ...info, status: 'numeric_failure' };
  }
  return {
    ...info,
    status: 'descriptive_only',
    standardizedCoefficients: beta,
    r2,
    adjustedR2,
    rmseStandardized,
  };
}
