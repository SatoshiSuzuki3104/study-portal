/* Pairwise lag Pearson profile for daily scalar observations, not a classical ACF estimator. */
function scienceAutocorrelationProfile(values, start, end, maxLag = 30, minPairs = 10) {
  const dayMs = 86400000;
  function day(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const ms = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value
      ? ms / dayMs
      : NaN;
  }
  const first = day(start);
  const last = day(end);
  if (!Number.isFinite(first) || !Number.isFinite(last) || last < first) {
    throw new RangeError('invalid period');
  }
  if (!Number.isInteger(maxLag) || maxLag < 1 || maxLag > 366) {
    throw new RangeError('invalid maxLag');
  }
  if (!Number.isInteger(minPairs) || minPairs < 3) throw new RangeError('invalid minPairs');
  const span = last - first + 1;
  const observed = new Map();
  for (const [date, value] of values) {
    const t = day(date);
    if (Number.isFinite(value) && t >= first && t <= last) observed.set(t, value);
  }
  const profile = [];
  for (let lag = 1; lag <= Math.min(maxLag, span - 1); lag++) {
    const pairs = [];
    for (const [t, x] of observed) {
      if (observed.has(t + lag)) pairs.push([x, observed.get(t + lag)]);
    }
    const n = pairs.length;
    const expected = span - lag;
    const info = { lag, n, expected, coverage: n / expected, r: null };
    if (n < minPairs || info.coverage < 0.8) {
      profile.push({ ...info, status: 'insufficient_data' });
      continue;
    }
    const columns = [0, 1].map((i) => {
      const scale = pairs.reduce((m, p) => Math.max(m, Math.abs(p[i])), 0) || 1;
      const a = pairs.map((p) => p[i] / scale);
      const mean = a.reduce((sum, v) => sum + v, 0) / n;
      return a.map((v) => v - mean);
    });
    const [x, y] = columns;
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    const denom = Math.sqrt(dot(x, x)) * Math.sqrt(dot(y, y));
    const r = denom > 0 ? Math.max(-1, Math.min(1, dot(x, y) / denom)) : null;
    profile.push({ ...info, r, status: r === null ? 'constant_series' : 'descriptive_only' });
  }
  return { start, end, validDays: observed.size, expectedDays: span, profile };
}
