import { validDay, validTimestamp } from './foundation.mjs';

function readObservationReferences(snapshot, { scope, date, asOf }, catalog) {
  const unavailable = { state: 'unavailable', records: [] };
  if (
    typeof scope !== 'string' ||
    !scope ||
    ['guest', 'public'].includes(scope) ||
    !validDay(date) ||
    !validTimestamp(asOf) ||
    snapshot?.date !== date ||
    !['complete-day', 'representative-cache'].includes(snapshot.coverage) ||
    !Array.isArray(snapshot.rows) ||
    snapshot.rows.length > 10000 ||
    !Array.isArray(catalog?.metrics)
  ) {
    return unavailable;
  }
  const ids = new Set(catalog.metrics.map((metric) => metric.id));
  const seen = new Set();
  const records = [];
  for (const row of snapshot.rows) {
    if (!row || row.local_date !== date) return unavailable;
    if (row.data_type !== 'OBS') continue;
    const p = row.payload;
    if (
      !p ||
      typeof row.record_id !== 'string' ||
      !row.record_id ||
      seen.has(row.record_id) ||
      !ids.has(row.metric_id) ||
      !['record_id', 'metric_id', 'source_id', 'location_id', 'local_date', 'data_type'].every(
        (key) => typeof row[key] === 'string' && row[key] && row[key] === p[key],
      ) ||
      !['OBSERVED', 'OBS_PROVISIONAL'].includes(p.status) ||
      !validTimestamp(p.fetched_at) ||
      Date.parse(p.fetched_at) > Date.parse(asOf) ||
      !validTimestamp(p.valid_from) ||
      !validTimestamp(p.valid_to) ||
      Date.parse(p.valid_from) >= Date.parse(p.valid_to) ||
      Date.parse(p.valid_from) > Date.parse(p.fetched_at) ||
      !/^[a-f0-9]{64}$/i.test(p.raw_hash ?? '') ||
      (!Number.isFinite(p.value_numeric) &&
        !(typeof p.value_text === 'string' && p.value_text.trim())) ||
      records.length >= 2500
    ) {
      return unavailable;
    }
    try {
      const origin = new URL(p.source_url);
      if (origin.protocol !== 'https:' || origin.username || origin.password) return unavailable;
    } catch {
      return unavailable;
    }
    seen.add(row.record_id);
    // Publication and revision times are not universal fields in the legacy contract.
    records.push({
      id: row.record_id,
      scope,
      date,
      kind: 'observation',
      saved: true,
      acquiredAt: p.fetched_at,
      publishedAt: null,
      revisedAt: null,
      publicationUnknown: true,
      observationStatus: p.status,
      metricId: row.metric_id,
    });
  }
  return { state: 'complete', coverage: snapshot.coverage, records };
}

export { readObservationReferences };
