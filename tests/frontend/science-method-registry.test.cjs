const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const code = fs.readFileSync('frontend/science/method-registry.js', 'utf8');
const registry = vm.runInNewContext(code + '\ncreateScienceMethodRegistry');
const input = {
  start: '2024-01-01',
  end: '2024-01-02',
  rows: [
    [1, 2, 3],
    [4, 5, 6],
  ],
  metadata: [{ id: 'y' }, { id: 'x1' }, { id: 'x2' }],
  dailySeries: [
    [
      ['2024-01-01', 1],
      ['2024-01-02', 4],
    ],
  ],
};

test('missing dependencies are not advertised as registered methods', () => {
  assert.equal(registry({}).length, 0);
  const methods = registry({ pca: () => ({ status: 'descriptive_only' }) });
  assert.equal(methods.length, 1);
  assert.equal(methods[0].id, 'pca');
});

test('multiple regression preserves explicit response and predictor order', () => {
  const methods = registry({
    regression: (rows, count, minimum) => {
      const expected = [
        { y: 1, x: [2, 3] },
        { y: 4, x: [5, 6] },
      ];
      assert.equal(JSON.stringify(rows), JSON.stringify(expected));
      assert.equal(count, 2);
      assert.equal(minimum, 10);
      return { status: 'descriptive_only' };
    },
  });
  assert.equal(methods[0].run(input, {}).status, 'descriptive_only');
});

test('partial correlation preserves failure reason', () => {
  const methods = registry({
    partial: (rows) => {
      assert.equal(rows[0].z, 3);
      return { reason: 'constant_series', partial: null };
    },
  });
  assert.equal(methods[0].run(input, {}).status, 'constant_series');
});

test('FFT and seasonal methods require contiguous inputs and preserve module status', () => {
  const methods = registry({
    spectrum: (values) => {
      assert.equal(values.get('2024-01-01'), 1);
      return { status: 'unsupported_length' };
    },
    seasonal: (values, period) => {
      assert.equal(values.size, 2);
      assert.equal(period, 7);
      return { status: 'insufficient_cycles' };
    },
  });
  assert.equal(methods[0].requiresContiguous, true);
  assert.equal(methods[1].requiresContiguous, true);
  assert.equal(methods[0].run(input, {}).status, 'unsupported_length');
  assert.equal(methods[1].run(input, { period: 7 }).status, 'insufficient_cycles');
});

test('mean shift forwards ordered scalar values and segment length', () => {
  const methods = registry({
    meanShift: (values, minimum) => {
      assert.equal(JSON.stringify(values), '[1,4]');
      assert.equal(minimum, 10);
      return { status: 'candidate_only' };
    },
  });
  assert.equal(methods[0].run(input, { minSegment: 10 }).status, 'candidate_only');
});

test('unavailable autocorrelation lags cannot masquerade as a successful analysis', () => {
  const methods = registry({
    autocorrelation: () => ({ profile: [{ r: null }, { r: null }] }),
  });
  assert.equal(methods[0].run(input, {}).status, 'insufficient_data');
  const partial = registry({
    autocorrelation: () => ({ profile: [{ r: 1 }, { r: null }] }),
  });
  assert.equal(partial[0].run(input, {}).status, 'partial_result');
});
