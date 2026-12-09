const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const source = path.join(__dirname, '../../scripts/ci_preflight.sh');
const commands = [
  'python scripts/code_quality.py --check',
  'python scripts/build_world.py',
  'python scripts/build_encyclopedia.py',
  'python scripts/build_study.py',
  'node --test tests/frontend/example.test.cjs',
  'python scripts/collector_inventory.py',
  'python -m unittest discover -s world_backend -p test_collector_runner.py -v',
];
const options = { skip: process.platform === 'win32' ? 'POSIX shell fixture' : false };

function runPreflight(context, failAt = '') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus preflight '));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bin = path.join(root, 'bin');
  const log = path.join(root, 'calls.txt');
  const script = path.join(root, 'scripts/ci_preflight.sh');
  fs.mkdirSync(bin);
  fs.mkdirSync(path.dirname(script));
  fs.mkdirSync(path.join(root, 'tests/frontend'), { recursive: true });
  fs.writeFileSync(path.join(root, 'tests/frontend/example.test.cjs'), '');
  fs.copyFileSync(source, script);
  const mock = [
    '#!/bin/sh',
    'set -eu',
    'test "$PWD" = "$PREFLIGHT_ROOT" || exit 91',
    'command="${0##*/} $*"',
    'printf "%s\\n" "$command" >> "$PREFLIGHT_LOG"',
    'if [ "$command" = "$PREFLIGHT_FAIL" ]; then exit 23; fi',
    '',
  ].join('\n');
  for (const name of ['python', 'node']) {
    fs.writeFileSync(path.join(bin, name), mock, { mode: 0o755 });
  }
  const result = spawnSync('bash', [script], {
    cwd: os.tmpdir(),
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      PATH: bin + path.delimiter + process.env.PATH,
      PREFLIGHT_ROOT: fs.realpathSync(root),
      PREFLIGHT_LOG: log,
      PREFLIGHT_FAIL: failAt,
    },
  });
  assert.ifError(result.error);
  const calls = fs.readFileSync(log, 'utf8').trimEnd().split('\n');
  return { result, calls };
}

test('preflight runs every check in order from the repository root', options, (context) => {
  const { result, calls } = runPreflight(context);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(calls, commands);
  assert.equal((result.stdout.match(/^PASS:/gm) || []).length, commands.length);
  assert.match(result.stdout, /Full remote CI and integration review remain required/);
});

for (const [index, command] of commands.entries()) {
  test(`preflight stops at failed check ${index + 1}`, options, (context) => {
    const { result, calls } = runPreflight(context, command);
    assert.equal(result.status, 23, result.stderr);
    assert.deepEqual(calls, commands.slice(0, index + 1));
    assert.equal((result.stdout.match(/^PASS:/gm) || []).length, index);
    assert.match(result.stderr, /FAIL: .*\(exit 23\); fix before push/);
    assert.doesNotMatch(result.stdout, /Preflight passed/);
  });
}
