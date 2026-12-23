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

// The archive records source dates, not individual collection/revision timestamps.
function readNewsReferences(snapshot, { scope, date, asOf }) {
  const unavailable = { state: 'unavailable', records: [] };
  const archive = snapshot?.archive;
  const sources = snapshot?.sources;
  if (
    typeof scope !== 'string' ||
    !scope ||
    ['guest', 'public'].includes(scope) ||
    !validDay(date) ||
    !validTimestamp(asOf) ||
    date > new Date(Date.parse(asOf) + 9 * 3600000).toISOString().slice(0, 10) ||
    !Array.isArray(archive?.items) ||
    archive.items.length > 2500 ||
    !archive.coverage ||
    typeof archive.coverage !== 'object' ||
    Array.isArray(archive.coverage) ||
    !(sources instanceof Map)
  )
    return unavailable;
  const records = [];
  const seen = new Set();
  for (const item of archive.items) {
    if (item?.day !== date) continue;
    const source = sources.get(item.source);
    if (
      !source ||
      !Array.isArray(source.hosts) ||
      typeof source.name !== 'string' ||
      !source.name.trim() ||
      typeof item.title !== 'string' ||
      !item.title.trim() ||
      item.title.length > 240 ||
      !/^[a-f0-9]{24}$/.test(item.id ?? '') ||
      !['published', 'updated', 'promulgated'].includes(item.dateKind) ||
      !Object.hasOwn(item, 'published') ||
      (item.published !== null &&
        (!validTimestamp(item.published) ||
          Date.parse(item.published) > Date.parse(asOf) ||
          new Date(Date.parse(item.published) + 9 * 3600000).toISOString().slice(0, 10) !== date))
    )
      return unavailable;
    let url;
    try {
      url = new URL(item.url);
      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        url.port ||
        !source.hosts.includes(url.hostname)
      )
        return unavailable;
    } catch {
      return unavailable;
    }
    // Follow the existing intelligence view: downloads/feeds are not news articles.
    if (/\.(?:xml|rss|atom|json|csv|zip|gz)$/i.test(url.pathname)) continue;
    if (seen.has(item.id)) return unavailable;
    seen.add(item.id);
    records.push({
      id: item.id,
      scope,
      date,
      kind: 'news',
      saved: true,
      archiveReference: true,
      title: item.title,
      sourceName: source.name,
      sourceUrl: url.href,
      sourceDateKind: item.dateKind,
      sourceTimestamp: item.published,
      acquiredAt: null,
      revisedAt: null,
      publishedAt: item.dateKind === 'published' ? item.published : null,
    });
  }
  // Coverage counts successful collectors, not a complete archive of all news.
  if (
    !records.length &&
    !(Number.isSafeInteger(archive.coverage[date]) && archive.coverage[date] > 0)
  )
    return unavailable;
  return {
    state: 'complete',
    coverage: snapshot.cached ? 'cached-retained-archive' : 'retained-archive',
    records,
  };
}

export { readObservationReferences, readNewsReferences };
