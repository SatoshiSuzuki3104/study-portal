/* A date-only key, independent of observation timezone and source timestamps. */
const UTC_DAY_MS = 86400000;

function utcDayNumber(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const time = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return NaN;
  return time / UTC_DAY_MS;
}
