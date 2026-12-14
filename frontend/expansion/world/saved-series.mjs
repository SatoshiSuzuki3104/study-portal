function buildApplicability(catalog) {
  if (!Array.isArray(catalog?.metrics)) throw Error('invalid catalog');
  const seen = new Set();
  return catalog.metrics.map((metric) => {
    if (
      typeof metric?.id !== 'string' ||
      !metric.id ||
      seen.has(metric.id) ||
      typeof metric.supported !== 'boolean'
    ) {
      throw Error('invalid or duplicate catalog metric');
    }
    seen.add(metric.id);
    return {
      metricId: metric.id,
      category: metric.category,
      unit: metric.unit,
      catalogSupported: metric.supported,
      catalogStage: metric.stage,
      state: metric.supported ? 'unreviewed' : 'not-implemented',
      reason: metric.supported ? 'series-evidence-required' : 'catalog-unsupported',
    };
  });
}

function readSavedSeries({ rows, spec, start, end, asOf, verifyRecord, seriesGate }) {
  const unavailable = (reason) => ({ state: 'unavailable', reason });
  if (
    !Array.isArray(rows) ||
    !spec ||
    spec.reviewed !== true ||
    typeof verifyRecord !== 'function' ||
    typeof seriesGate !== 'function' ||
    rows.length > 10000
  ) {
    return unavailable('reviewed-adapter-required');
  }
  const adapted = [];
  const seen = new Set();
  for (const row of rows) {
    const p = row?.payload;
    if (
      !p ||
      typeof row.record_id !== 'string' ||
      !row.record_id ||
      seen.has(row.record_id) ||
      p.record_id !== row.record_id ||
      p.metric_id !== row.metric_id ||
      p.source_id !== row.source_id ||
      p.location_id !== row.location_id ||
      p.local_date !== row.local_date ||
      p.data_type !== row.data_type ||
      row.metric_id !== spec.metricId ||
      row.source_id !== spec.sourceId ||
      row.location_id !== spec.locationId ||
      row.data_type !== 'OBS' ||
      p.canonical_unit !== spec.unit ||
      p.source_url !== spec.origin ||
      p.status !== 'OBSERVED' ||
      !Number.isFinite(p.value_numeric) ||
      !/^[a-f0-9]{64}$/i.test(p.raw_hash ?? '')
    ) {
      return unavailable('record-contract');
    }
    seen.add(row.record_id);
    let evidence;
    try {
      evidence = verifyRecord(row);
    } catch {
      return unavailable('evidence-check-failed');
    }
    if (
      evidence?.verified !== true ||
      evidence.recordId !== row.record_id ||
      evidence.rawHash !== p.raw_hash ||
      evidence.qualityFlag !== p.quality_flag ||
      evidence.dayBoundary !== spec.dayBoundary ||
      evidence.aggregation !== spec.aggregation ||
      evidence.windowVerified !== true ||
      typeof evidence.publishedAt !== 'string' ||
      !Object.hasOwn(evidence, 'revisedAt') ||
      evidence.revisedAt === undefined
    ) {
      return unavailable('source-evidence-required');
    }
    adapted.push({
      ...spec,
      date: row.local_date,
      recordId: row.record_id,
      rawHash: p.raw_hash,
      sourceQuality: p.quality_flag,
      value: p.value_numeric,
      quality: 'verified',
      status: 'observed',
      validFrom: p.valid_from,
      validTo: p.valid_to,
      publishedAt: evidence.publishedAt,
      acquiredAt: p.fetched_at,
      revisedAt: evidence.revisedAt,
      windowVerified: true,
    });
  }
  const gate = seriesGate(adapted, spec, start, end, asOf);
  return gate.state === 'ready' ? { ...gate, rows: adapted } : gate;
}

function pastTodayDates(date, years, validDay) {
  if (!validDay(date) || !Array.isArray(years) || years.length > 200) return [];
  const currentYear = Number(date.slice(0, 4));
  return [...new Set(years)]
    .filter((year) => Number.isInteger(year) && year >= 1 && year < currentYear)
    .sort((a, b) => b - a)
    .map((year) => String(year).padStart(4, '0') + date.slice(4))
    .filter(validDay);
}

function seriesSnapshotText(loaded, spec, start, end) {
  if (loaded?.state !== 'ready' || !Array.isArray(loaded.rows) || !spec) return null;
  const keys = [
    'metricId',
    'sourceId',
    'locationId',
    'unit',
    'dayBoundary',
    'aggregation',
    'origin',
  ];
  if (!keys.every((key) => typeof spec[key] === 'string' && spec[key].trim())) return null;
  const rows = loaded.rows.filter((row) => row.date >= start && row.date <= end);
  if (
    rows.length !== loaded.n ||
    rows.length < 1 ||
    rows.length > 366 ||
    new Set(rows.map((row) => row.date)).size !== rows.length ||
    new Set(rows.map((row) => row.recordId)).size !== rows.length ||
    !rows.every(
      (row) =>
        typeof row.recordId === 'string' &&
        row.recordId &&
        /^[a-f0-9]{64}$/i.test(row.rawHash ?? '') &&
        Number.isFinite(row.value) &&
        keys.every((key) => row[key] === spec[key]),
    )
  ) {
    return null;
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return JSON.stringify([
    'nexus-series-v1',
    keys.map((key) => spec[key]),
    start,
    end,
    rows.map((row) => [
      row.date,
      row.recordId,
      row.rawHash.toLowerCase(),
      row.value,
      row.validFrom,
      row.validTo,
      row.publishedAt,
      row.acquiredAt,
      row.revisedAt ?? null,
      row.sourceQuality ?? null,
    ]),
  ]);
}

async function seriesInputVersion(loaded, spec, start, end) {
  try {
    const text = seriesSnapshotText(loaded, spec, start, end);
    if (!text || !globalThis.crypto?.subtle) return null;
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return (
      'sha256:' +
      Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
    );
  } catch {
    return null;
  }
}

export {
  buildApplicability,
  readSavedSeries,
  pastTodayDates,
  seriesSnapshotText,
  seriesInputVersion,
};
