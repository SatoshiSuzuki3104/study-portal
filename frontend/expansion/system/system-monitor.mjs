// EXP-γ EX09: read-only projection of caller-authorized audit measurements.
function timestamp(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  ) {
    return NaN;
  }
  return Date.parse(value);
}

function normalizeMeasurement(input, scope, now, maxAgeMs) {
  const unknown = (status) => ({ status, value: null });
  if (!input) return unknown('unmeasured');
  if (typeof scope !== 'string' || !scope || input.scope !== scope) {
    return unknown('unavailable');
  }
  if (input.status === 'unavailable' || input.status === 'error') {
    return unknown(input.status);
  }
  const measured = timestamp(input.measuredAt);
  if (
    !['measured', 'estimated'].includes(input.status) ||
    !Number.isFinite(input.value) ||
    input.value < 0 ||
    !Number.isFinite(measured) ||
    !Number.isFinite(now) ||
    measured > now ||
    !Number.isFinite(maxAgeMs) ||
    maxAgeMs < 0 ||
    !['ms', 'bytes', 'count', 'percent'].includes(input.unit) ||
    (input.unit === 'percent' && input.value > 100) ||
    (['bytes', 'count'].includes(input.unit) && !Number.isSafeInteger(input.value)) ||
    typeof input.basis !== 'string' ||
    !input.basis ||
    typeof input.environment !== 'string' ||
    !input.environment ||
    typeof input.origin !== 'string' ||
    !input.origin
  ) {
    return unknown('invalid');
  }
  return {
    status: now - measured > maxAgeMs ? 'stale' : input.status,
    measurementType: input.status,
    value: input.value,
    unit: input.unit,
    measuredAt: input.measuredAt,
    basis: input.basis,
    environment: input.environment,
    origin: input.origin,
  };
}

function capacityForecast(samples, limit, scope, now, maxAgeMs) {
  const unavailable = (reason) => ({ status: 'unavailable', reason });
  const cap = normalizeMeasurement(limit, scope, now, maxAgeMs);
  if (cap.status !== 'measured' || cap.unit !== 'bytes' || cap.value <= 0) {
    return unavailable('verified-limit-required');
  }
  if (!Array.isArray(samples) || samples.length < 3) return unavailable('three-samples-required');
  const points = Array.from(samples, (sample) =>
    normalizeMeasurement(sample, scope, now, maxAgeMs),
  );
  if (
    points.some(
      (point) =>
        !['measured', 'stale'].includes(point.status) ||
        point.measurementType !== 'measured' ||
        point.unit !== cap.unit ||
        point.basis !== cap.basis ||
        point.environment !== cap.environment ||
        point.origin !== points[0].origin,
    )
  ) {
    return unavailable('incompatible-measurements');
  }
  const ordered = points.sort((a, b) => timestamp(a.measuredAt) - timestamp(b.measuredAt));
  const first = ordered[0];
  const last = ordered.at(-1);
  if (last.status !== 'measured') return unavailable('stale-history');
  if (
    ordered.some(
      (point, index) =>
        index > 0 &&
        (timestamp(point.measuredAt) <= timestamp(ordered[index - 1].measuredAt) ||
          point.value < ordered[index - 1].value),
    )
  ) {
    return unavailable('duplicate-or-decreasing-history');
  }
  const elapsedDays = (timestamp(last.measuredAt) - timestamp(first.measuredAt)) / 86400000;
  if (elapsedDays < 1) return unavailable('insufficient-duration');
  const bytesPerDay = (last.value - first.value) / elapsedDays;
  const daysRemaining =
    last.value >= cap.value ? 0 : bytesPerDay > 0 ? (cap.value - last.value) / bytesPerDay : null;
  if (daysRemaining !== null && !Number.isFinite(daysRemaining))
    return unavailable('invalid-projection');
  return {
    status: 'estimated',
    bytesPerDay,
    daysRemaining,
    alreadyAtLimit: last.value >= cap.value,
    sampleCount: ordered.length,
    from: first.measuredAt,
    asOf: last.measuredAt,
    limitBytes: cap.value,
    latestBytes: last.value,
    basis: cap.basis,
    method: 'first-to-last linear extrapolation; not a billing guarantee',
  };
}

async function readBrowserStorage(storage, scope, now, maxAgeMs) {
  if (typeof scope !== 'string' || !scope || !storage || typeof storage.estimate !== 'function') {
    return {
      usage: { status: 'unavailable', value: null },
      quota: { status: 'unavailable', value: null },
    };
  }
  try {
    const result = await storage.estimate();
    const common = {
      scope,
      status: 'estimated',
      unit: 'bytes',
      measuredAt: new Date(now).toISOString(),
      basis: 'browser-origin-storage',
      environment: 'current browser origin',
      origin: 'StorageManager.estimate',
    };
    return {
      usage: normalizeMeasurement({ ...common, value: result.usage }, scope, now, maxAgeMs),
      quota: normalizeMeasurement({ ...common, value: result.quota }, scope, now, maxAgeMs),
    };
  } catch {
    return { usage: { status: 'error', value: null }, quota: { status: 'error', value: null } };
  }
}

export { normalizeMeasurement, capacityForecast, readBrowserStorage };
