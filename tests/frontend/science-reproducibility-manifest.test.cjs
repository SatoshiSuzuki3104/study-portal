const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm'),
  { webcrypto, createHash } = require('node:crypto');
const code = fs.readFileSync('frontend/science/reproducibility-manifest.js', 'utf8');
const factory = vm.runInNewContext(code + '\ncreateScienceReproducibility', { TextEncoder });
const replay = factory(webcrypto);
const args = {
  method: 'pearson',
  revision: '1',
  sourceRevision: 'fixture-commit',
  parameters: { lag: 0, minPairs: 10 },
  input: [{ date: '2024-01-01', x: 0, y: 2, source: 'fixture' }],
  result: { r: null, n: 1 },
};

test('canonical digest is deterministic and agrees with independent SHA-256', async () => {
  const a = { z: [0, null], a: '大阪' };
  const b = { a: '大阪', z: [0, null] };
  const expected = createHash('sha256').update('{"a":"大阪","z":[0,null]}').digest('hex');
  assert.equal(await replay.digest(a), expected);
  assert.equal(await replay.digest(b), expected);
});

test('analysis record snapshots survive caller mutation and verify on round trip', async () => {
  const input = [{ ...args.input[0] }];
  const record = await replay.manifest({ ...args, input });
  input[0].x = 999;
  assert.equal(record.input[0].x, 0);
  assert.equal(await replay.verify(JSON.parse(JSON.stringify(record))), true);
  assert.equal(record.manifestHash, (await replay.manifest(args)).manifestHash);
});

test('data, algorithm revision, parameters and results are all bound to the record', async () => {
  const record = await replay.manifest(args);
  for (const change of [
    { input: [{ ...args.input[0], x: 1 }] },
    { result: { r: 0, n: 1 } },
    { parameters: { lag: 1, minPairs: 10 } },
    { revision: '2' },
    { sourceRevision: 'other-commit' },
  ]) {
    assert.equal(await replay.verify({ ...record, ...change }), false);
  }
});

test('unsupported values cannot silently become null or disappear', async () => {
  for (const value of [NaN, Infinity, -0, undefined, new Array(2), new Date(), { x: undefined }]) {
    await assert.rejects(() => replay.digest(value));
  }
  await assert.rejects(() => replay.manifest({ ...args, revision: '' }));
});
