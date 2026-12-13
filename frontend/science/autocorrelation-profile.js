/* Pairwise lag Pearson profile for daily scalar observations, not a classical ACF estimator. */
function scienceAutocorrelationProfile(values, start, end, maxLag = 30, minPairs = 10) {
  const first = utcDayNumber(start);
  const last = utcDayNumber(end);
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
    const t = utcDayNumber(date);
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
    const [x, y] = [0, 1].map((index) => centerScaledSamples(pairs.map((pair) => pair[index])));
    const r = centeredPearson(x, y);
    profile.push({ ...info, r, status: r === null ? 'constant_series' : 'descriptive_only' });
  }
  return { start, end, validDays: observed.size, expectedDays: span, profile };
}
