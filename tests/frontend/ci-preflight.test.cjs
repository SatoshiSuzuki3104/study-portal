const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test(
  'shell preflight delegates once to the canonical engine and preserves its status',
  { skip: process.platform === 'win32' ? 'POSIX shell fixture' : false },
  (context) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus preflight '));
    context.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const scripts = path.join(root, 'scripts');
    fs.mkdirSync(scripts);
    const script = path.join(scripts, 'ci_preflight.sh');
    fs.copyFileSync(path.join(__dirname, '../../scripts/ci_preflight.sh'), script);
    const mock = path.join(root, 'mock python');
    fs.writeFileSync(mock, '#!/bin/sh\nprintf "%s\\n" "$PWD" "$@"\nexit 23\n', {
      mode: 0o755,
    });
    const result = spawnSync('bash', [script], {
      cwd: os.tmpdir(),
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, NEXUS_PYTHON: mock },
    });
    assert.ifError(result.error);
    assert.equal(result.status, 23, result.stderr);
    assert.deepEqual(result.stdout.trimEnd().split('\n'), [
      fs.realpathSync(root),
      'scripts/preflight.py',
      '--fail-fast',
    ]);
  },
);
