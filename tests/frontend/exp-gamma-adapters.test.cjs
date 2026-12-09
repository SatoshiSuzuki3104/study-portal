const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('EX04 explicit checkpoint: roundtrip, conflict, invalid and foreign account', async () => {
  const lab = await import('../../frontend/expansion/system/engineering-lab.mjs');
  const checkpoint = await import('../../frontend/expansion/system/engineering-checkpoint.mjs');
  const id = 'w:ojt-trouble-03';
  const rows = [[id, { name: '非常用発電機の始動失敗' }]];
  const initial = lab.startAttempt(id, 'fixture-owner', rows);
  const partial = lab.answerStage(initial, 'fixture-owner', 'safe');
  const save = checkpoint.exportCheckpoint(partial, 'fixture-owner', rows, true);
  const load = (data, current = null) =>
    checkpoint.importCheckpoint(data, 'fixture-owner', rows, current, true);
  assert.deepEqual(load(save), partial);
  assert.deepEqual(load(save, partial), partial);
  assert.throws(() => load(save, initial));
  assert.throws(() => load('{}'));
  assert.throws(() => load('x'.repeat(4097)));
  assert.throws(() => checkpoint.importCheckpoint(save, 'other', rows, null, true));
  assert.throws(() => checkpoint.importCheckpoint(save, 'fixture-owner', [], null, true));
  assert.throws(() => checkpoint.importCheckpoint(save, 'fixture-owner', rows, null, false));
  assert.throws(() => checkpoint.exportCheckpoint(partial, 'fixture-owner', rows, false));
  assert.equal(initial.answers.length, 0);
  assert.equal(partial.completed, false);
});

test('EX09 projects genuine CLI output from synthetic SQL fixtures without billing inference', async () => {
  const { projectStorageAudit } = await import(
    '../../frontend/expansion/system/monitor-storage-audit.mjs'
  );
  const names = [
    'world500_records',
    'world500_revisions',
    'world500_runs',
    'world502_backfill_jobs',
  ];
  const fixture = (measuredAt, scale) =>
    names.map((name) => ({
      measured_at: measuredAt,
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-gamma-audit-'));
  try {
    const before = path.join(dir, 'before.json');
    const after = path.join(dir, 'after.json');
    const script = path.resolve(__dirname, '../../scripts/compare_storage_snapshots.cjs');
    fs.writeFileSync(before, JSON.stringify(fixture('2026-12-08T00:00:00Z', 1)));
    fs.writeFileSync(after, JSON.stringify(fixture('2026-12-09T00:00:00Z', 2)));
    const run = spawnSync(process.execPath, [script, before, after], {
      encoding: 'utf8',
      timeout: 5000,
    });
    assert.equal(run.status, 0, run.stderr);
    const report = JSON.parse(run.stdout);
    const context = { authorized: true, scope: 'fixture', environment: 'synthetic' };
    const now = Date.parse('2026-12-09T00:00:00Z');
    const read = (value = report, auth = context, age = 86400000) =>
      projectStorageAudit(value, auth, now, age);
    const result = read();
    assert.equal(result.status, 'measured');
    assert.equal(result.after.value, 1200);
    assert.equal(result.observationDeltaBytes, 600);
    assert.equal(result.databaseDeltaBytes, 1000);
    assert.equal(result.billingUsage.status, 'unmeasured');
    assert.equal(result.billingForecast.status, 'unavailable');
    assert.equal(read(report, { ...context, authorized: false }).status, 'unavailable');
    assert.equal(read({ ...report, observationAfterBytes: 0 }).status, 'unavailable');
    assert.equal(read({ ...report, elapsedDays: 2 }).status, 'unavailable');
    assert.equal(read({ ...report, tables: report.tables.slice(1) }).status, 'unavailable');
    assert.equal(read(report, context, 0).before.status, 'stale');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
