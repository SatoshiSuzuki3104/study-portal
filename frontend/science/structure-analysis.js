/* Exploratory standardized PCA and single mean-shift candidate. */
function createScienceStructureAnalysis() {
  function finiteDense(values) {
    for (let i = 0; i < values.length; i++) {
      if (!Object.hasOwn(values, i) || !Number.isFinite(values[i])) return false;
    }
    return true;
  }

  function scaledCentered(values) {
    const scale = values.reduce((m, value) => Math.max(m, Math.abs(value)), 0) || 1;
    const origin = values[0];
    const shifted = values.map((value) => {
      const delta = value - origin;
      return Number.isFinite(delta) ? delta / scale : value / scale - origin / scale;
    });
    const mean = shifted.reduce((sum, value) => sum + value, 0) / values.length;
    return shifted.map((value) => value - mean);
  }

  function pca(rows, dimensions) {
    if (!Number.isInteger(dimensions) || dimensions < 2 || dimensions > 12) {
      throw new RangeError('invalid dimensions');
    }
    const valid = rows.filter(
      (row) => Array.isArray(row) && row.length === dimensions && finiteDense(row),
    );
    const n = valid.length;
    const info = { n, excluded: rows.length - n };
    if (n < Math.max(10, dimensions + 1)) return { ...info, status: 'insufficient_samples' };
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    const columns = Array.from({ length: dimensions }, (_, j) => {
      const centered = scaledCentered(valid.map((row) => row[j]));
      const norm = Math.sqrt(dot(centered, centered));
      return norm > 0 ? centered.map((v) => v / norm) : null;
    });
    if (columns.some((c) => c === null)) return { ...info, status: 'constant_series' };
    const a = columns.map((x) => columns.map((y) => dot(x, y)));
    const v = Array.from({ length: dimensions }, (_, i) =>
      Array.from({ length: dimensions }, (_, j) => Number(i === j)),
    );
    let converged = false;
    for (let step = 0; step < 100 * dimensions ** 2; step++) {
      let p = 0;
      let q = 1;
      for (let i = 0; i < dimensions; i++) {
        for (let j = i + 1; j < dimensions; j++) {
          if (Math.abs(a[i][j]) > Math.abs(a[p][q])) [p, q] = [i, j];
        }
      }
      if (Math.abs(a[p][q]) < 1e-12) {
        converged = true;
        break;
      }
      const angle = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const pp = a[p][p];
      const qq = a[q][q];
      const pq = a[p][q];
      for (let k = 0; k < dimensions; k++) {
        if (k !== p && k !== q) {
          const kp = a[k][p];
          const kq = a[k][q];
          a[k][p] = a[p][k] = c * kp - s * kq;
          a[k][q] = a[q][k] = s * kp + c * kq;
        }
        const vp = v[k][p];
        const vq = v[k][q];
        v[k][p] = c * vp - s * vq;
        v[k][q] = s * vp + c * vq;
      }
      a[p][p] = c * c * pp - 2 * c * s * pq + s * s * qq;
      a[q][q] = s * s * pp + 2 * c * s * pq + c * c * qq;
      a[p][q] = a[q][p] = 0;
    }
    if (!converged) return { ...info, status: 'nonconvergence' };
    const components = a.map((row, j) => ({
      eigenvalue: Math.max(0, row[j]),
      explainedFraction: Math.max(0, row[j]) / dimensions,
      weights: v.map((r) => r[j]),
    }));
    components.sort((x, y) => y.eigenvalue - x.eigenvalue);
    return { ...info, status: 'descriptive_only', components };
  }

  function meanShift(values, minSegment = 10) {
    if (!Number.isInteger(minSegment) || minSegment < 2) throw new RangeError('invalid segment');
    const n = values.length;
    if (n < 2 * minSegment) return { status: 'insufficient_samples', n };
    if (!finiteDense(values)) return { status: 'missing_values', n };
    const centered = scaledCentered(values);
    const total = centered.reduce((s, a) => s + a * a, 0);
    if (!(total > 0)) return { status: 'constant_series', n };
    let prefix = 0;
    let best = null;
    for (let i = 1; i < n; i++) {
      prefix += centered[i - 1];
      if (i < minSegment || n - i < minSegment) continue;
      const reduction = prefix ** 2 * (1 / i + 1 / (n - i));
      if (!best || reduction > best.reduction) best = { index: i, reduction };
    }
    return {
      status: 'candidate_only',
      n,
      index: best.index,
      explainedFraction: Math.min(1, best.reduction / total),
    };
  }
  return { pca, meanShift };
}
