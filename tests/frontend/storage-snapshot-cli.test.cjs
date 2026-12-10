const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const script = path.resolve(__dirname, '../../scripts/compare_storage_snapshots.cjs');
const names = ['world500_records', 'world500_revisions', 'world500_runs', 'world502_backfill_jobs'];

function fixture(measuredAt, scale) {
  return names.map((name) => ({
    measured_at: measuredAt,
    table_name: name,
    status: 'MEASURED',
    present_tables: '4',
    heap_bytes: String(100 * scale),
    toast_and_auxiliary_bytes: String(20 * scale),
    index_bytes: String(30 * scale),
    total_bytes: String(150 * scale),
    measured_observation_bytes: String(600 * scale),
    database_bytes: String(1000 * scale),
  }));
}

function run(args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 5000 });
}

test('storage snapshot CLI self-test', () => {
  const result = run(['--self-test']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /PASS: 25 synthetic checks/);
});

test('storage snapshot CLI compares files and rejects invalid inputs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-storage-test-'));
  try {
    const before = path.join(dir, 'before.json');
    const after = path.join(dir, 'after.json');
    fs.writeFileSync(before, JSON.stringify(fixture('2026-12-08 00:00:00.123456+00', 1)));
    fs.writeFileSync(after, JSON.stringify(fixture('2026-12-09T09:00:00.123456+09:00', 2)));
    const result = run([before, after]);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.elapsedDays, 1);
    assert.equal(report.observationDeltaBytes, 600);
    assert.equal(report.databaseDeltaBytes, 1000);
    assert.equal(report.tables.length, 4);
    assert.ok(report.tables.every((row) => row.heapDelta === 100 && row.indexDelta === 30));
    assert.equal(run([after, before]).status, 1);
    assert.equal(run([before, before]).status, 1);
    assert.equal(run([]).status, 1);
    assert.equal(run([before, path.join(dir, 'missing.json')]).status, 1);
    fs.writeFileSync(after, '{invalid');
    assert.equal(run([before, after]).status, 1);
    const missing = fixture('2026-12-09T00:00:00Z', 2);
    missing[0].status = 'NOT_FOUND';
    fs.writeFileSync(after, JSON.stringify(missing));
    const failure = run([before, after]);
    assert.equal(failure.status, 1);
    assert.match(failure.stderr, /Incomplete audit/);
    assert.equal(failure.stdout, '');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('storage snapshot CLI rejects impossible calendar dates', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-storage-date-'));
  try {
    const before = path.join(dir, 'before.json');
    const after = path.join(dir, 'after.json');
    fs.writeFileSync(before, JSON.stringify(fixture('1899-12-31T00:00:00Z', 1)));
    for (const date of [
      '2026-02-29T00:00:00Z',
      '2026-02-30T00:00:00Z',
      '2026-04-31T00:00:00Z',
      '1900-02-29T00:00:00Z',
      '2026-06-31T00:00:00+09:00',
    ]) {
      fs.writeFileSync(after, JSON.stringify(fixture(date, 2)));
      const result = run([before, after]);
      assert.equal(result.status, 1, date);
      assert.match(result.stderr, /Invalid measurement calendar date/);
      assert.equal(result.stdout, '');
    }
    for (const date of ['2000-02-29T00:00:00Z', '2024-02-29T00:00:00Z', '2026-04-30T00:00:00Z']) {
      fs.writeFileSync(after, JSON.stringify(fixture(date, 2)));
      assert.equal(run([before, after]).status, 0, date);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
