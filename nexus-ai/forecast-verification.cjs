'use strict';

// Numeric forecast verification only. A score is not proof of a causal hypothesis.
function timestamp(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)
  )
    return NaN;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return NaN;
  const canonical = new Date(time).toISOString();
  return canonical.slice(0, 19) === value.slice(0, 19) ? time : NaN;
}

function verifyForecast(forecast, observation) {
  const pending = (reason) => ({ status: 'unverified', reason });
  if (!forecast || forecast.kind !== 'FCST') return pending('not_forecast');
  if (!observation || observation.kind !== 'OBS') return pending('not_observation');
  const keys = ['indicatorId', 'locationId', 'unit', 'aggregation', 'targetStart', 'targetEnd'];
  if (
    keys.some(
      (key) =>
        typeof forecast[key] !== 'string' ||
        !forecast[key].trim() ||
        forecast[key] !== observation[key],
    )
  )
    return pending('incompatible_scope');
  const start = timestamp(forecast.targetStart);
  const end = timestamp(forecast.targetEnd);
  const issued = timestamp(forecast.issuedAt);
  const received = timestamp(observation.availableAt);
  if (
    ![start, end, issued, received].every(Number.isFinite) ||
    start >= end ||
    issued >= start ||
    received < end
  )
    return pending('invalid_chronology');
  if (
    [forecast, observation].some(
      (record) =>
        typeof record.sourceId !== 'string' ||
        !record.sourceId.trim() ||
        typeof record.recordId !== 'string' ||
        !record.recordId.trim(),
    )
  )
    return pending('missing_provenance');
  if (!Number.isFinite(forecast.value) || !Number.isFinite(observation.value))
    return pending('missing_value');
  const error = observation.value - forecast.value;
  if (!Number.isFinite(error)) return pending('nonfinite_error');
  return {
    status: 'compared',
    signedError: error,
    absoluteError: Math.abs(error),
    unit: forecast.unit,
    forecastRecordId: forecast.recordId,
    observationRecordId: observation.recordId,
  };
}

module.exports = { verifyForecast };
