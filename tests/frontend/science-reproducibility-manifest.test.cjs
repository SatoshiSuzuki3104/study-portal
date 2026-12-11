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

test('rehashing malformed manifest envelopes does not make them valid', async () => {
  const record = await replay.manifest(args);
  const { manifestHash, ...body } = record;
  const missingParameters = { ...body };
  delete missingParameters.parameters;
  const missingRevision = { ...body };
  delete missingRevision.revision;
  for (const malformed of [
    { ...body, method: '' },
    { ...body, revision: 1 },
    { ...body, sourceRevision: ' ' },
    missingParameters,
    missingRevision,
    { ...body, extra: true },
    { ...body, inputHash: 'invalid' },
  ]) {
    assert.equal(
      await replay.verify({ ...malformed, manifestHash: await replay.digest(malformed) }),
      false,
    );
  }
  assert.equal(await replay.verify({ ...record, manifestHash: manifestHash.toUpperCase() }), false);
});

test('unsupported nested values and missing fields return false instead of rejecting', async () => {
  const record = await replay.manifest(args);
  const cyclic = {};
  cyclic.self = cyclic;
  for (const invalid of [undefined, NaN, Infinity, -0, [NaN], { nested: undefined }, cyclic]) {
    assert.equal(await replay.verify({ ...record, input: invalid }), false);
  }
  const missingInput = { ...record };
  delete missingInput.input;
  assert.equal(await replay.verify(missingInput), false);
  assert.equal(await replay.verify(null), false);
});

test('crypto provider failures remain visible and valid snapshots preserve zero and null', async () => {
  const record = await replay.manifest(args);
  const broken = factory({
    subtle: {
      digest: async () => {
        throw new Error('crypto unavailable');
      },
    },
  });
  await assert.rejects(() => broken.verify(record), /crypto unavailable/);
  assert.equal(record.input[0].x, 0);
  assert.equal(record.result.r, null);
  assert.equal(await replay.verify(record), true);
});

test('hidden properties and accessors cannot disappear from analysis hashes', async () => {
  const record = await replay.manifest(args);
  const symbol = { x: 1, [Symbol('hidden')]: 2 };
  const hidden = Object.defineProperty({ x: 1 }, 'hidden', { value: 2 });
  const extra = Object.assign([1], { extra: 2 });
  let calls = 0;
  const getter = {
    get x() {
      calls++;
      return 1;
    },
  };
  const arrayGetter = Object.defineProperty([1], '0', {
    get() {
      calls++;
      return 1;
    },
  });
  for (const value of [symbol, hidden, extra, getter, arrayGetter]) {
    await assert.rejects(() => replay.digest(value), { name: 'TypeError' });
    await assert.rejects(() => replay.manifest({ ...args, input: value }), { name: 'TypeError' });
    assert.equal(await replay.verify({ ...record, input: value }), false);
  }
  assert.equal(calls, 0);
  assert.equal(await replay.verify(record), true);
});
