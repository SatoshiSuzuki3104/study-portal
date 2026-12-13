// Offline comparison of JSON arrays exported from storage_capacity_audit.sql.
// Verify both snapshots came from the same project/database before comparing.
// Do not commit production exports. No network, SQL execution, or file writes.
const fs = require('node:fs');

const TABLES = [
  'world500_records',
  'world500_revisions',
  'world500_runs',
  'world502_backfill_jobs',
];

function integer(value, field) {
  const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new Error('Invalid nonnegative integer: ' + field);
  }
  return number;
}

function validCalendarDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}

function snapshot(rows) {
  if (!Array.isArray(rows) || rows.length !== TABLES.length) {
    throw new Error('Expected exactly four audit rows');
  }
  const tables = new Map();
  let time;
  let database;
  let reportedTotal;
  for (const row of rows) {
    if (!row || !TABLES.includes(row.table_name) || tables.has(row.table_name)) {
      throw new Error('Unexpected or duplicate table');
    }
    if (row.status !== 'MEASURED' || integer(row.present_tables, 'present_tables') !== 4) {
      throw new Error('Incomplete audit: missing tables are not zero');
    }
    if (
      typeof row.measured_at !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(
        row.measured_at,
      )
    ) {
      throw new Error('Measurement timestamp requires an explicit timezone');
    }
    if (!validCalendarDate(row.measured_at)) {
      throw new Error('Invalid measurement calendar date');
    }
    const stamp = Date.parse(row.measured_at.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
    if (!Number.isFinite(stamp) || (time !== undefined && stamp !== time)) {
      throw new Error('Invalid or inconsistent measurement timestamp');
    }
    time = stamp;
    const db = integer(row.database_bytes, 'database_bytes');
    const sum = integer(row.measured_observation_bytes, 'measured_observation_bytes');
    if (database !== undefined && (db !== database || sum !== reportedTotal)) {
      throw new Error('Inconsistent repeated totals');
    }
    database = db;
    reportedTotal = sum;
    const heap = integer(row.heap_bytes, 'heap_bytes');
    const auxiliary = integer(row.toast_and_auxiliary_bytes, 'toast_and_auxiliary_bytes');
    const index = integer(row.index_bytes, 'index_bytes');
    const total = integer(row.total_bytes, 'total_bytes');
    if (heap + auxiliary + index !== total) {
      throw new Error('Table component sum mismatch');
    }
    tables.set(row.table_name, { heap, auxiliary, index, total });
  }
  const total = [...tables.values()].reduce((sum, row) => sum + row.total, 0);
  if (!Number.isSafeInteger(total) || total !== reportedTotal || total > database) {
    throw new Error('Observation total mismatch');
  }
  return { time, database, total, tables };
}

function compareSnapshots(beforeRows, afterRows) {
  const before = snapshot(beforeRows);
  const after = snapshot(afterRows);
  if (after.time <= before.time) {
    throw new Error('Snapshots must be in strictly increasing time order');
  }
  const tables = TABLES.map((name) => {
    const a = before.tables.get(name);
    const b = after.tables.get(name);
    return {
      name,
      beforeBytes: a.total,
      afterBytes: b.total,
      deltaBytes: b.total - a.total,
      heapDelta: b.heap - a.heap,
      auxiliaryDelta: b.auxiliary - a.auxiliary,
      indexDelta: b.index - a.index,
    };
  });
  return {
    before: new Date(before.time).toISOString(),
    after: new Date(after.time).toISOString(),
    elapsedDays: (after.time - before.time) / 86400000,
    observationBeforeBytes: before.total,
    observationAfterBytes: after.total,
    observationDeltaBytes: after.total - before.total,
    databaseDeltaBytes: after.database - before.database,
    tables,
    caveat: 'Physical PostgreSQL sizes only; not billing, egress, backups, or a growth forecast.',
  };
}

function selfTest() {
  const fixture = (date, scale = 1) =>
    TABLES.map((name) => ({
      measured_at: date,
      table_name: name,
      status: 'MEASURED',
      present_tables: 4,
      heap_bytes: 100 * scale,
      toast_and_auxiliary_bytes: 20 * scale,
      index_bytes: 30 * scale,
      total_bytes: 150 * scale,
      measured_observation_bytes: 600 * scale,
      database_bytes: 1000 * scale,
    }));
  const a = fixture('2026-12-08T00:00:00Z');
  const b = fixture('2026-12-09T00:00:00Z', 2);
  let checks = 0;
  const check = (condition) => {
    if (!condition) throw new Error('Self-test failed at ' + checks);
    checks++;
  };
  const rejects = (callback) => {
    let rejected = false;
    try {
      callback();
    } catch {
      rejected = true;
    }
    check(rejected);
  };
  const result = compareSnapshots(a, b);
  check(result.observationDeltaBytes === 600);
  check(result.databaseDeltaBytes === 1000);
  check(result.elapsedDays === 1);
  check(result.tables.every((row) => row.deltaBytes === 150 && row.indexDelta === 30));
  check(
    compareSnapshots(
      b.map((row) => ({ ...row, measured_at: a[0].measured_at })),
      a.map((row) => ({ ...row, measured_at: b[0].measured_at })),
    ).observationDeltaBytes === -600,
  );
  check(compareSnapshots(a, b.slice().reverse()).observationDeltaBytes === 600);
  rejects(() => compareSnapshots(a, a));
  rejects(() => compareSnapshots(b, a));
  rejects(() => snapshot(a.slice(1)));
  rejects(() => snapshot([a[0], a[0], a[2], a[3]]));
  for (const [field, value] of [
    ['status', 'NOT_FOUND'],
    ['present_tables', 3],
    ['heap_bytes', null],
    ['heap_bytes', -1],
    ['heap_bytes', 1.5],
    ['heap_bytes', ''],
    ['heap_bytes', true],
    ['heap_bytes', Number.MAX_SAFE_INTEGER + 1],
    ['total_bytes', 151],
    ['measured_observation_bytes', 601],
    ['database_bytes', 599],
    ['measured_at', '2026-12-08T00:00:00'],
    ['measured_at', '2026-12-07T00:00:00Z'],
  ]) {
    rejects(() => snapshot(a.map((row, i) => (i === 0 ? { ...row, [field]: value } : row))));
  }
  rejects(() => snapshot(a.map((row) => ({ ...row, measured_observation_bytes: 601 }))));
  rejects(() => snapshot(a.map((row) => ({ ...row, database_bytes: 599 }))));
  return checks;
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === '--self-test') {
      console.log('PASS: ' + selfTest() + ' synthetic checks');
    } else if (args.length === 2) {
      const rows = args.map((path) => JSON.parse(fs.readFileSync(path, 'utf8')));
      console.log(JSON.stringify(compareSnapshots(rows[0], rows[1]), null, 2));
    } else {
      throw new Error('Usage: node scripts/compare_storage_snapshots.cjs before.json after.json');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
