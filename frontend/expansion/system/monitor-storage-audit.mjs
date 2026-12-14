// EX09: consume the existing offline storage comparison CLI output, never execute SQL.
import { normalizeMeasurement } from './system-monitor.mjs';

const TABLES = [
  'world500_records',
  'world500_revisions',
  'world500_runs',
  'world502_backfill_jobs',
];

function nonnegative(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function projectStorageAudit(report, context, now, maxAgeMs) {
  const unavailable = (reason) => ({ status: 'unavailable', reason });
  if (
    !context ||
    context.authorized !== true ||
    typeof context.scope !== 'string' ||
    !context.scope ||
    typeof context.environment !== 'string' ||
    !context.environment
  ) {
    return unavailable('authorized-audit-context-required');
  }
  if (
    !report ||
    !Array.isArray(report.tables) ||
    report.tables.length !== TABLES.length ||
    !nonnegative(report.observationBeforeBytes) ||
    !nonnegative(report.observationAfterBytes) ||
    !Number.isSafeInteger(report.databaseDeltaBytes)
  ) {
    return unavailable('invalid-audit-report');
  }
  const seen = new Set();
  let before = 0;
  let after = 0;
  for (const row of report.tables) {
    if (
      !row ||
      !TABLES.includes(row.name) ||
      seen.has(row.name) ||
      !nonnegative(row.beforeBytes) ||
      !nonnegative(row.afterBytes) ||
      row.deltaBytes !== row.afterBytes - row.beforeBytes ||
      ![row.heapDelta, row.auxiliaryDelta, row.indexDelta].every(Number.isSafeInteger) ||
      row.deltaBytes !== row.heapDelta + row.auxiliaryDelta + row.indexDelta
    ) {
      return unavailable('invalid-table-totals');
    }
    seen.add(row.name);
    before += row.beforeBytes;
    after += row.afterBytes;
  }
  if (
    before !== report.observationBeforeBytes ||
    after !== report.observationAfterBytes ||
    !nonnegative(before) ||
    !nonnegative(after) ||
    report.observationDeltaBytes !== after - before
  ) {
    return unavailable('inconsistent-audit-totals');
  }
  const measure = (value, measuredAt) =>
    normalizeMeasurement(
      {
        scope: context.scope,
        status: 'measured',
        value,
        unit: 'bytes',
        measuredAt,
        basis: 'physical-observation-tables',
        environment: context.environment,
        origin: 'compare_storage_snapshots.cjs',
      },
      context.scope,
      now,
      maxAgeMs,
    );
  const first = measure(before, report.before);
  const last = measure(after, report.after);
  const elapsedDays = (Date.parse(report.after) - Date.parse(report.before)) / 86400000;
  if (
    !['measured', 'stale'].includes(first.status) ||
    !['measured', 'stale'].includes(last.status) ||
    !Number.isFinite(elapsedDays) ||
    elapsedDays <= 0 ||
    report.elapsedDays !== elapsedDays
  ) {
    return unavailable('invalid-audit-period');
  }
  return {
    status: last.status,
    before: first,
    after: last,
    elapsedDays,
    observationDeltaBytes: after - before,
    databaseDeltaBytes: report.databaseDeltaBytes,
    billingUsage: { status: 'unmeasured', value: null },
    billingForecast: { status: 'unavailable', reason: 'physical-size-is-not-billing' },
  };
}

export { projectStorageAudit };
