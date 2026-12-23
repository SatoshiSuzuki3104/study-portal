function validDay(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00Z')) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value
  );
}

function daysBetween(start, end) {
  if (!validDay(start) || !validDay(end)) return NaN;
  return (Date.parse(end) - Date.parse(start)) / 86400000;
}

function validTimestamp(value) {
  return (
    typeof value === 'string' &&
    validDay(value.slice(0, 10)) &&
    /^.{10}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      value,
    ) &&
    Number.isFinite(Date.parse(value))
  );
}

function seriesGate(rows, spec, start, end, asOf) {
  const span = daysBetween(start, end) + 1;
  const unavailable = (reason, n = 0) => ({
    state: 'unavailable',
    reason,
    start,
    end,
    n,
    missingRate: reason === 'missing-days' ? 1 - n / span : null,
  });
  const keys = [
    'metricId',
    'sourceId',
    'locationId',
    'unit',
    'dayBoundary',
    'aggregation',
    'origin',
  ];
  if (
    !Array.isArray(rows) ||
    !spec ||
    !keys.every((key) => typeof spec[key] === 'string' && spec[key].trim()) ||
    spec.type !== 'OBS' ||
    spec.frequency !== 'daily' ||
    spec.reviewed !== true ||
    !validTimestamp(asOf) ||
    !Number.isInteger(span) ||
    span < 1 ||
    span > 3660
  ) {
    return unavailable('unverified-contract');
  }
  const values = new Map();
  for (const row of rows) {
    if (!row || !validDay(row.date)) return unavailable('invalid-date');
    if (row.date < start || row.date > end) continue;
    if (
      !keys.every((key) => row[key] === spec[key]) ||
      row.type !== spec.type ||
      row.frequency !== spec.frequency
    ) {
      return unavailable('incompatible-series', values.size);
    }
    if (values.has(row.date)) return unavailable('duplicate-or-revision', values.size);
    if (
      row.quality !== 'verified' ||
      row.status !== 'observed' ||
      !Number.isFinite(row.value) ||
      !validTimestamp(row.validFrom) ||
      !validTimestamp(row.validTo) ||
      !validTimestamp(row.publishedAt) ||
      !validTimestamp(row.acquiredAt) ||
      Date.parse(row.validTo) - Date.parse(row.validFrom) !== 86400000 ||
      Date.parse(row.validTo) > Date.parse(row.publishedAt) ||
      Date.parse(row.publishedAt) > Date.parse(row.acquiredAt) ||
      Date.parse(row.acquiredAt) > Date.parse(asOf) ||
      (row.revisedAt != null &&
        (!validTimestamp(row.revisedAt) ||
          Date.parse(row.revisedAt) > Date.parse(row.acquiredAt) ||
          Date.parse(row.revisedAt) < Date.parse(row.publishedAt)))
    ) {
      return unavailable('unverified-or-unavailable-record', values.size);
    }
    // The adapter must supply the verified local-date/day-boundary correspondence.
    if (row.windowVerified !== true || !['JST', 'UTC'].includes(spec.dayBoundary)) {
      return unavailable('unverified-window', values.size);
    }
    const offset = spec.dayBoundary === 'JST' ? '+09:00' : 'Z';
    if (Date.parse(row.validFrom) !== Date.parse(row.date + 'T00:00:00' + offset)) {
      return unavailable('window-date-mismatch', values.size);
    }
    values.set(row.date, row.value);
  }
  if (values.size !== span) return unavailable('missing-days', values.size);
  return { state: 'ready', start, end, n: values.size, missingRate: 0, values };
}

function anomalyFoundation({ rows, spec, start, end, asOf, engines, normal = null }) {
  const gate = seriesGate(rows, spec, start, end, asOf);
  if (gate.state !== 'ready') return gate;
  const report = {
    state: 'ready',
    n: gate.n,
    start,
    end,
    missingRate: 0,
    interpretation: 'exploratory-not-warning',
    short: { state: 'unavailable' },
    trend: { state: 'unavailable' },
    normal: { state: 'unavailable' },
  };
  if (gate.n >= 8 && gate.n <= 31 && typeof engines?.discoveryRange === 'function') {
    const result = engines.discoveryRange(rows, spec, start, end, asOf);
    if (result && typeof result.candidate === 'boolean') {
      report.short = {
        state: 'ready',
        candidate: result.candidate,
        method: 'discovery-past-range',
        baselineN: gate.n - 1,
        threshold: 'outside-prior-range',
      };
    }
  }
  if (gate.n >= 30 && typeof engines?.dailyTrend === 'function') {
    const result = engines.dailyTrend(gate.values);
    if (result?.n === gate.n && Number.isFinite(result.slope)) {
      report.trend = { state: 'ready', slope: result.slope, unit: spec.unit + '/day' };
    }
  }
  if (
    normal?.official === true &&
    normal.metricId === spec.metricId &&
    normal.locationId === spec.locationId &&
    normal.unit === spec.unit &&
    normal.dayBoundary === spec.dayBoundary &&
    normal.aggregation === spec.aggregation &&
    normal.date === end &&
    typeof normal.origin === 'string' &&
    normal.origin.trim() &&
    validDay(normal.periodStart) &&
    validDay(normal.periodEnd) &&
    daysBetween(normal.periodStart, normal.periodEnd) >= 0 &&
    normal.periodEnd < end &&
    validTimestamp(normal.publishedAt) &&
    Date.parse(normal.publishedAt) <= Date.parse(asOf) &&
    Number.isFinite(normal.value)
  ) {
    report.normal = {
      state: 'ready',
      difference: gate.values.get(end) - normal.value,
      unit: spec.unit,
      periodStart: normal.periodStart,
      periodEnd: normal.periodEnd,
      origin: normal.origin,
    };
  }
  if (![report.short, report.trend, report.normal].some((item) => item.state === 'ready')) {
    report.state = 'unavailable';
  }
  return report;
}

function crossScienceFoundation({ left, right, start, end, asOf, engines, confounders }) {
  const a = seriesGate(left?.rows, left?.spec, start, end, asOf);
  const b = seriesGate(right?.rows, right?.spec, start, end, asOf);
  if (
    a.state !== 'ready' ||
    b.state !== 'ready' ||
    left.spec.locationId !== right.spec.locationId ||
    left.spec.dayBoundary !== right.spec.dayBoundary ||
    left.spec.metricId === right.spec.metricId ||
    a.n < 10 ||
    typeof engines?.pairedDays !== 'function' ||
    typeof engines?.pairRegression !== 'function'
  ) {
    return { state: 'unavailable', start, end, reason: 'comparison-gate' };
  }
  const pairs = engines.pairedDays(a.values, b.values, 0);
  if (
    !Array.isArray(pairs) ||
    pairs.length !== a.n ||
    new Set(pairs.map((pair) => pair?.dateA)).size !== a.n ||
    !pairs.every(
      (pair) =>
        pair &&
        pair.dateA === pair.dateB &&
        a.values.has(pair.dateA) &&
        b.values.has(pair.dateB) &&
        pair.x === a.values.get(pair.dateA) &&
        pair.y === b.values.get(pair.dateB),
    )
  ) {
    return { state: 'unavailable', start, end, reason: 'alignment' };
  }
  const result = engines.pairRegression(pairs);
  if (result?.n !== a.n || !Number.isFinite(result.r) || Math.abs(result.r) > 1) {
    return { state: 'unavailable', start, end, reason: 'regression' };
  }
  return {
    state: 'ready',
    start,
    end,
    n: result.n,
    r: result.r,
    missingRate: 0,
    interpretation: 'association-not-causation',
    confounders: Array.isArray(confounders) ? confounders.filter((v) => typeof v === 'string') : [],
    uncertainty: 'exploratory; autocorrelation, selection bias and confounding not adjusted',
    units: [left.spec.unit, right.spec.unit],
    series: [left.spec, right.spec].map((spec) => ({
      metricId: spec.metricId,
      sourceId: spec.sourceId,
      location: spec.locationId,
      unit: spec.unit,
      timeBasis: spec.dayBoundary,
      aggregation: spec.aggregation,
      origin: spec.origin,
    })),
  };
}

function validArchivedNews(record, date, asOf) {
  if (
    record?.kind !== 'news' ||
    record.archiveReference !== true ||
    record.acquiredAt !== null ||
    record.revisedAt !== null ||
    typeof record.title !== 'string' ||
    !record.title.trim() ||
    record.title.length > 240 ||
    typeof record.sourceName !== 'string' ||
    !record.sourceName.trim() ||
    !['published', 'updated', 'promulgated'].includes(record.sourceDateKind) ||
    record.publishedAt !==
      (record.sourceDateKind === 'published' ? record.sourceTimestamp : null) ||
    (record.sourceTimestamp !== null &&
      (!validTimestamp(record.sourceTimestamp) ||
        Date.parse(record.sourceTimestamp) > Date.parse(asOf) ||
        new Date(Date.parse(record.sourceTimestamp) + 9 * 3600000).toISOString().slice(0, 10) !==
          date))
  )
    return false;
  try {
    const url = new URL(record.sourceUrl);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

function timeMachineFoundation({ date, scope, currentScope, records, asOf }) {
  if (
    !validDay(date) ||
    !validTimestamp(asOf) ||
    typeof scope !== 'string' ||
    !scope ||
    ['guest', 'public'].includes(scope) ||
    scope !== currentScope ||
    !Array.isArray(records)
  ) {
    return { state: 'unavailable' };
  }
  const sections = { diary: [], learning: [], observation: [], news: [] };
  const seen = new Set();
  for (const record of records) {
    const dateOnly = record?.kind === 'learning' && record.timePrecision === 'date';
    const archivedNews = validArchivedNews(record, date, asOf);
    const unknownPublication =
      record?.kind === 'observation' &&
      record.publicationUnknown === true &&
      record.publishedAt === null &&
      record.revisedAt === null &&
      ['OBSERVED', 'OBS_PROVISIONAL'].includes(record.observationStatus) &&
      typeof record.metricId === 'string' &&
      !!record.metricId;
    if (
      !record ||
      record.scope !== scope ||
      record.date !== date ||
      !Object.hasOwn(sections, record.kind) ||
      record.saved !== true ||
      record.deleted === true ||
      (record.archiveReference === true && !archivedNews) ||
      (record.kind === 'learning' && record.confirmed !== true) ||
      typeof record.id !== 'string' ||
      !record.id ||
      (dateOnly || archivedNews
        ? record.acquiredAt !== null ||
          date > new Date(Date.parse(asOf) + 9 * 3600000).toISOString().slice(0, 10)
        : !validTimestamp(record.acquiredAt) || Date.parse(record.acquiredAt) > Date.parse(asOf))
    ) {
      continue;
    }
    if (
      (record.kind === 'observation' || record.kind === 'news') &&
      !unknownPublication &&
      !archivedNews &&
      (!validTimestamp(record.publishedAt) ||
        Date.parse(record.publishedAt) > Date.parse(record.acquiredAt) ||
        (record.revisedAt != null &&
          (!validTimestamp(record.revisedAt) ||
            Date.parse(record.revisedAt) > Date.parse(record.acquiredAt) ||
            Date.parse(record.revisedAt) < Date.parse(record.publishedAt))))
    ) {
      continue;
    }
    const jstDay = (stamp) => new Date(Date.parse(stamp) + 9 * 3600000).toISOString().slice(0, 10);
    const key = JSON.stringify([record.kind, record.id]);
    if (seen.has(key)) return { state: 'unavailable', reason: 'duplicate-reference' };
    seen.add(key);
    sections[record.kind].push({
      id: record.id,
      date,
      publishedAt: record.publishedAt ?? null,
      acquiredAt: record.acquiredAt,
      ...(dateOnly ? { timePrecision: 'date' } : {}),
      ...(archivedNews
        ? {
            archiveReference: true,
            title: record.title,
            sourceName: record.sourceName,
            sourceUrl: record.sourceUrl,
            sourceDateKind: record.sourceDateKind,
            sourceTimestamp: record.sourceTimestamp,
          }
        : {}),
      ...(unknownPublication
        ? {
            publicationUnknown: true,
            observationStatus: record.observationStatus,
            metricId: record.metricId,
          }
        : {}),
      revisedAt: record.revisedAt ?? null,
      publishedLater: record.publishedAt ? jstDay(record.publishedAt) > date : null,
      revisedLater: record.revisedAt ? jstDay(record.revisedAt) > date : null,
    });
  }
  return {
    state: Object.values(sections).some((items) => items.length) ? 'ready' : 'empty',
    date,
    timeZone: 'Asia/Tokyo',
    sections,
  };
}

function homeSummary(featureId, state, count, asOf) {
  if (!['EX02', 'EX05', 'EX06'].includes(featureId)) return null;
  if (!['ready', 'empty', 'stale', 'unavailable', 'error'].includes(state)) return null;
  if (!validTimestamp(asOf)) return null;
  if (state === 'ready' && (!Number.isSafeInteger(count) || count < 0)) return null;
  if (state === 'ready' && count === 0) state = 'empty';
  if (state === 'empty' && count != null && count !== 0) return null;
  // A stale result without a verified count must not masquerade as an empty result.
  if (state === 'stale' && (!Number.isSafeInteger(count) || count < 0)) state = 'unavailable';
  return {
    featureId,
    state,
    count: state === 'empty' ? 0 : ['ready', 'stale'].includes(state) ? count : null,
    asOf,
  };
}

// A scope change or later request invalidates a pending read, even if the date returns to its old value.
function createSnapshotGuard(readScope, readDate) {
  let generation = 0;
  function invalidate() {
    generation++;
  }
  async function load(readRecords, asOf) {
    const request = ++generation;
    const scope = readScope();
    const date = readDate();
    const isCurrent = () => request === generation && scope === readScope() && date === readDate();
    if (typeof scope !== 'string' || !scope || scope === 'guest' || !validDay(date)) {
      return { state: 'unavailable' };
    }
    try {
      const records = await readRecords({ scope, date });
      if (!isCurrent()) return { state: 'stale' };
      return timeMachineFoundation({ date, scope, currentScope: readScope(), records, asOf });
    } catch {
      return { state: isCurrent() ? 'error' : 'stale' };
    }
  }
  return { load, invalidate };
}

export {
  daysBetween,
  validDay,
  validTimestamp,
  seriesGate,
  anomalyFoundation,
  crossScienceFoundation,
  timeMachineFoundation,
  homeSummary,
  createSnapshotGuard,
};
