/* Shared daily-analysis input contract. Source eligibility is verified by the caller. */
function prepareScienceDailyInput(series, start, end) {
  const dayMs = 86400000;
  function day(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new RangeError('invalid date');
    }
    const ms = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== date) {
      throw new RangeError('invalid date');
    }
    return ms / dayMs;
  }
  const first = day(start);
  const last = day(end);
  if (last < first || last - first >= 8192) throw new RangeError('invalid period');
  if (!Array.isArray(series) || series.length < 1 || series.length > 12) {
    throw new RangeError('invalid series count');
  }
  const ids = new Set();
  let seriesKind = null;
  const expectedDays = last - first + 1;
  const prepared = series.map((s) => {
    for (const key of ['id', 'unit', 'location', 'source', 'aggregation', 'kind']) {
      if (typeof s[key] !== 'string' || !s[key].trim()) throw new TypeError('missing ' + key);
    }
    if (seriesKind === null) seriesKind = s.kind;
    if (s.kind !== seriesKind) throw new TypeError('mixed series kinds');
    if (ids.has(s.id)) throw new TypeError('duplicate series id');
    ids.add(s.id);
    if (s.aggregation !== 'daily') throw new TypeError('daily aggregation required');
    const seen = new Set();
    const values = new Map();
    for (const record of s.records) {
      const t = day(record.date);
      if (t < first || t > last) continue;
      if (record.kind !== undefined && record.kind !== s.kind) {
        throw new TypeError('record kind differs from series kind');
      }
      if (seen.has(t)) throw new TypeError('duplicate date');
      seen.add(t);
      if (record.quality === 'valid' && Number.isFinite(record.value)) {
        values.set(t, record.value);
      }
    }
    return {
      id: s.id,
      unit: s.unit,
      location: s.location,
      source: s.source,
      aggregation: s.aggregation,
      kind: s.kind,
      values,
      suppliedDays: seen.size,
      validDays: values.size,
      coverage: values.size / expectedDays,
    };
  });
  const dates = [];
  const rows = [];
  for (let t = first; t <= last; t++) {
    if (!prepared.every((s) => s.values.has(t))) continue;
    dates.push(new Date(t * dayMs).toISOString().slice(0, 10));
    rows.push(prepared.map((s) => s.values.get(t)));
  }
  const metadata = prepared.map(({ values, ...info }) => info);
  const dailySeries = prepared.map((s) => {
    const entries = Array.from(s.values, ([t, value]) => {
      return [new Date(t * dayMs).toISOString().slice(0, 10), value];
    });
    return entries.sort((a, b) => a[0].localeCompare(b[0]));
  });
  return {
    schema: 'nexus.daily-analysis.v1',
    start,
    end,
    expectedDays,
    metadata,
    dailySeries,
    dates,
    rows,
    completeDays: rows.length,
    completeCoverage: rows.length / expectedDays,
    contiguous: rows.length === expectedDays,
  };
}
