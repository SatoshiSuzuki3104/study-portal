const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const source =
  fs.readFileSync('frontend/shared/utc-day.js', 'utf8') +
  '\n' +
  fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
const factory = vm.runInNewContext(source + '\ncreateObservationDashboard');
const dashboard = factory({ catalog: [], groups: {} });

// Machado et al. (2009), DOI: 10.1109/TVCG.2009.113, severity 1.0.
// Matrices verified against https://rdrr.io/cran/PortinariColors/src/R/colorblind.R
const matrices = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
const xyzMatrix = [
  [0.4124, 0.3576, 0.1805],
  [0.2126, 0.7152, 0.0722],
  [0.0193, 0.1192, 0.9505],
];
const white = [0.95047, 1, 1.08883];
const multiply = (matrix, rgb) =>
  matrix.map((row) => row.reduce((sum, value, i) => sum + value * rgb[i], 0));
function linearRgb(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  return hex
    .slice(1)
    .match(/../g)
    .map((part) => {
      const v = parseInt(part, 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
}
function lab(rgb) {
  const [x, y, z] = multiply(xyzMatrix, rgb).map((v, i) => {
    const t = v / white[i];
    return t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 / 116) * t + 16 / 116;
  });
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function simulate(hex, mode) {
  const rgb = linearRgb(hex);
  if (mode === 'normal') return rgb;
  if (mode === 'grayscale') {
    const y = multiply(xyzMatrix, rgb)[1];
    return [y, y, y];
  }
  return multiply(matrices[mode], rgb).map((v) => Math.max(0, Math.min(1, v)));
}
function distance(a, b) {
  return Math.hypot(...a.map((value, i) => value - b[i]));
}

test('color audit reference controls', () => {
  assert.ok(distance(lab(linearRgb('#000000')), [0, 0, 0]) < 0.001);
  assert.ok(Math.abs(lab(linearRgb('#ffffff'))[0] - 100) < 0.01);
  for (const mode of Object.keys(matrices)) {
    assert.ok(distance(simulate('#ffffff', mode), [1, 1, 1]) < 0.00001);
    assert.equal(distance(simulate('#000000', mode), [0, 0, 0]), 0);
  }
});

test('review-only palette audit: 66 pairs in each of five vision models', (t) => {
  const palette = Array.from({ length: 12 }, (_, i) => dashboard.seriesColor(i));
  const modes = ['normal', 'grayscale', ...Object.keys(matrices)];
  for (const mode of modes) {
    const points = palette.map((color) => lab(simulate(color, mode)));
    const pairs = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        pairs.push({ colors: [palette[i], palette[j]], deltaE: distance(points[i], points[j]) });
      }
    }
    assert.equal(pairs.length, 66);
    assert.ok(pairs.every((pair) => Number.isFinite(pair.deltaE)));
    pairs.sort((a, b) => a.deltaE - b.deltaE);
    const review = pairs.filter((pair) => pair.deltaE < 10);
    const report = { mode, pairs: pairs.length, review: review.length, closest: pairs[0] };
    t.diagnostic(JSON.stringify(report));
  }
});

function describeNumber(value) {
  return Number.isFinite(value) ? value : String(value);
}

test('review-only numerical stability audit with analytical reference results', (t) => {
  const dates = ['2024-01-01', '2024-01-02', '2024-01-03'];
  const map = (values) => new Map(values.map((value, i) => [dates[i], value]));
  const check = (name, actual, expected) => {
    const relativeError = Math.abs(actual - expected) / (Math.abs(expected) || 1);
    const ok = Number.isFinite(actual) && relativeError <= 1e-12;
    t.diagnostic(
      JSON.stringify({
        name,
        actual: describeNumber(actual),
        expected,
        status: ok ? 'pass' : 'review',
      }),
    );
    return ok;
  };
  assert.ok(check('ordinary mean', dashboard.summary([1, 2, 3]).mean, 2));
  const ordinary = dashboard.correlation(map([1, 2, 3]), map([2, 4, 6]));
  assert.ok(check('ordinary correlation', ordinary.r, 1));
  const huge = dashboard.summary([1e308, 1e308]);
  check('finite mean near IEEE754 limit', huge.mean, 1e308);
  check('finite median near IEEE754 limit', huge.median, 1e308);
  check('constant series standard deviation', huge.sd, 0);
  check(
    'large scale standard deviation',
    dashboard.summary([-1e200, 0, 1e200]).sd,
    Math.sqrt(2 / 3) * 1e200,
  );
  check(
    'small scale standard deviation',
    dashboard.summary([-1e-200, 0, 1e-200]).sd,
    Math.sqrt(2 / 3) * 1e-200,
  );
  for (const scale of [1e200, 1e-200]) {
    const values = map([scale, 2 * scale, 3 * scale]);
    const result = dashboard.correlation(values, values);
    check('correlation scale ' + scale, result?.r, 1);
  }
});

// Experimental reference only: not connected to production calculations.
// Normalize before squaring; compensate summation and avoid overflowing the median.
function compensatedSum(values) {
  let sum = 0;
  let correction = 0;
  for (const value of values) {
    const next = sum + value;
    correction += Math.abs(sum) >= Math.abs(value) ? sum - next + value : value - next + sum;
    sum = next;
  }
  return sum + correction;
}

function scaledMoments(values) {
  const scale = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const normalized = values.map((value) => (scale ? value / scale : 0));
  const mean = compensatedSum(normalized) / normalized.length;
  const centered = normalized.map((value) => value - mean);
  const norm = Math.sqrt(compensatedSum(centered.map((value) => value * value)));
  return { scale, mean, centered, norm };
}

function referenceSummary(values) {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  const { scale, mean, norm } = scaledMoments(a);
  const lower = a[Math.floor((a.length - 1) / 2)];
  const upper = a[Math.floor(a.length / 2)];
  const median =
    Math.sign(lower) === Math.sign(upper) ? lower + (upper - lower) / 2 : (lower + upper) / 2;
  return {
    mean: Math.max(-1, Math.min(1, mean)) * scale,
    median,
    sd: Math.min(1, norm / Math.sqrt(a.length)) * scale,
  };
}

function referenceCorrelation(a, b) {
  if (a.length < 3 || a.length !== b.length) return null;
  const x = scaledMoments(a);
  const y = scaledMoments(b);
  if (!x.norm || !y.norm) return null;
  const products = x.centered.map((value, i) => (value / x.norm) * (y.centered[i] / y.norm));
  return Math.max(-1, Math.min(1, compensatedSum(products)));
}

test('experimental scaled arithmetic reproduces seven known extreme-value references', (t) => {
  const huge = referenceSummary([1e308, 1e308]);
  const cases = [
    ['huge mean', huge.mean, 1e308],
    ['huge median', huge.median, 1e308],
    ['constant SD', huge.sd, 0],
    ['large SD', referenceSummary([-1e200, 0, 1e200]).sd, Math.sqrt(2 / 3) * 1e200],
    ['small SD', referenceSummary([-1e-200, 0, 1e-200]).sd, Math.sqrt(2 / 3) * 1e-200],
  ];
  for (const scale of [1e200, 1e-200]) {
    const values = [scale, 2 * scale, 3 * scale];
    cases.push(['correlation scale ' + scale, referenceCorrelation(values, values), 1]);
  }
  for (const [name, actual, expected] of cases) {
    assert.ok(Number.isFinite(actual), name);
    if (expected === 0) assert.equal(actual, 0, name);
    else assert.ok(Math.abs(actual - expected) / Math.abs(expected) <= 1e-12, name);
    t.diagnostic(JSON.stringify({ candidate: name, actual, expected, status: 'pass' }));
  }
  assert.equal(referenceCorrelation([1, 2, 3], [3, 2, 1]), -1);
  assert.equal(referenceCorrelation([1, 1, 1], [1, 2, 3]), null);
  assert.equal(referenceSummary([]), null);
});

test('review-only audit of reference arithmetic limitations', (t) => {
  const offset = 2 ** 52;
  const mixed = referenceSummary([1e308, 1e-100, -1e308]);
  const near = referenceSummary([offset, offset + 1, offset + 2]);
  const cases = [
    ['mixed scale cancellation', mixed.mean, 1e-100 / 3],
    ['large offset mean', near.mean, offset + 1],
    ['large offset SD', near.sd, Math.sqrt(2 / 3)],
  ];
  for (const [name, actual, expected] of cases) {
    // Near-constant mean is checked exactly: the true mean is representable.
    const ok =
      name === 'large offset mean'
        ? actual === expected
        : Math.abs(actual - expected) / Math.abs(expected) <= 1e-12;
    const status = ok ? 'pass' : 'review';
    t.diagnostic(JSON.stringify({ referenceLimit: name, actual, expected, status }));
  }
});

test('date pairing excludes missing and nonfinite values without shifting observations', () => {
  const a = new Map([
    ['2024-01-01', 1],
    ['2024-01-02', null],
    ['2024-01-03', 2],
    ['2024-01-04', 3],
    ['2024-01-05', Infinity],
  ]);
  const b = new Map([
    ['2024-01-01', 6],
    ['2024-01-02', 100],
    ['2024-01-03', 4],
    ['2024-01-04', 2],
    ['2024-01-05', 9],
  ]);
  const pairs = dashboard.pairedDays(a, b, 0);
  assert.equal(pairs.length, 3);
  assert.equal(pairs.map((pair) => pair.dateA).join(','), '2024-01-01,2024-01-03,2024-01-04');
  assert.equal(
    referenceCorrelation(
      pairs.map((pair) => pair.x),
      pairs.map((pair) => pair.y),
    ),
    -1,
  );
  assert.equal(referenceCorrelation([1, 2], [2, 4]), null);
});

// Independent binary64 oracle: every finite input is an integer multiple of 2^-1074.
// Exact integer moments, then one rounded conversion for the mean.
// Square roots are rounded directly from exact rational values using integer midpoint tests.
function binaryUnits(value) {
  assert.ok(Number.isFinite(value));
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  const bits = view.getBigUint64(0);
  const exponent = Number((bits >> 52n) & 2047n);
  const fraction = bits & ((1n << 52n) - 1n);
  const significand = (1n << 52n) | fraction;
  const units = exponent ? significand << BigInt(exponent - 1) : fraction;
  return bits >> 63n ? -units : units;
}

function rationalExponent(numerator, denominator) {
  let exponent = numerator.toString(2).length - denominator.toString(2).length;
  const left = exponent >= 0 ? numerator : numerator << BigInt(-exponent);
  const right = exponent >= 0 ? denominator << BigInt(exponent) : denominator;
  const below = left < right;
  if (below) exponent--;
  return exponent;
}

function roundedBinaryRatio(numerator, denominator, shift) {
  if (!numerator) return 0;
  const negative = numerator < 0n;
  if (negative) numerator = -numerator;
  const exponent = rationalExponent(numerator, denominator) + shift;
  const step = Math.max(-1074, exponent - 52);
  const k = shift - step;
  if (k >= 0) numerator <<= BigInt(k);
  else denominator <<= BigInt(-k);
  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const tie = 2n * remainder === denominator && quotient % 2n;
  if (2n * remainder > denominator || tie) {
    quotient++;
  }
  return (negative ? -1 : 1) * Number(quotient) * 2 ** step;
}

// Round sqrt(numerator / denominator) * 2^shift to nearest, ties to even.
// Find the integer significand at the target binary64 step, including subnormals.
function roundedBinarySqrt(numerator, denominator, shift) {
  if (!numerator) return 0;
  const exponent = Math.floor(rationalExponent(numerator, denominator) / 2) + shift;
  if (exponent > 1023) return Infinity;
  const step = Math.max(-1074, exponent - 52);
  const k = 2 * (shift - step);
  if (k >= 0) numerator <<= BigInt(k);
  else denominator <<= BigInt(-k);
  let low = 0n;
  let high = 1n << 53n;
  while (high - low > 1n) {
    const mid = (low + high) / 2n;
    if (mid * mid * denominator <= numerator) low = mid;
    else high = mid;
  }
  const midpoint = 2n * low + 1n;
  const lhs = 4n * numerator;
  const rhs = midpoint * midpoint * denominator;
  if (lhs > rhs || (lhs === rhs && low % 2n)) low++;
  return Number(low) * 2 ** step;
}

test('integer square root rounding handles midpoint ties and binary64 boundaries', () => {
  const q = 1n << 53n;
  const cases = [
    [0n, 1n, 0, 0],
    [2n, 3n, 0, Math.sqrt(2 / 3)],
    [27n, 28n, 0, Math.sqrt(27 / 28)],
    [(q + 1n) ** 2n, q * q, 0, 1],
    [(q + 3n) ** 2n, q * q, 0, 1 + 2 * Number.EPSILON],
    [1n, 4n, -1074, 0],
    [9n, 4n, -1074, 2 * Number.MIN_VALUE],
    [1n, 1n, -1074, Number.MIN_VALUE],
    [(q - 1n) ** 2n, 1n, 971, Number.MAX_VALUE],
    [1n, 1n, 1024, Infinity],
    [1n, 1n, 0, 1],
  ];
  for (const [numerator, denominator, shift, expected] of cases) {
    assert.equal(roundedBinarySqrt(numerator, denominator, shift), expected);
  }
});

function exactMomentOracle(values) {
  const units = values.filter(Number.isFinite).map(binaryUnits);
  if (!units.length) return null;
  const n = BigInt(units.length);
  const sum = units.reduce((a, b) => a + b, 0n);
  const squares = units.reduce((a, b) => a + b * b, 0n);
  const varianceNumerator = n * squares - sum * sum;
  const sd = roundedBinarySqrt(varianceNumerator, n * n, -1074);
  return { mean: roundedBinaryRatio(sum, n, -1074), sd };
}

test('binary64 integer oracle recovers cancellation and near-constant moments', (t) => {
  const offset = 2 ** 52;
  const mixed = exactMomentOracle([1e308, 1e-100, -1e308]);
  const near = exactMomentOracle([offset, offset + 1, offset + 2]);
  const cases = [
    ['mixed scale mean', mixed.mean, 1e-100 / 3],
    ['large offset mean', near.mean, offset + 1],
    ['large offset SD', near.sd, Math.sqrt(2 / 3)],
  ];
  for (const [name, actual, expected] of cases) {
    assert.equal(actual, expected, name);
    t.diagnostic(JSON.stringify({ oracle: name, actual, expected, status: 'pass' }));
  }
  assert.equal(exactMomentOracle([-1e308, 1e308, 1e-100]).mean, mixed.mean);
  assert.equal(exactMomentOracle([1e308, 1e308]).sd, 0);
  assert.equal(exactMomentOracle([Number.MIN_VALUE, Number.MIN_VALUE]).mean, Number.MIN_VALUE);
  assert.equal(exactMomentOracle([0, Number.MIN_VALUE]).mean, 0);
  assert.equal(exactMomentOracle([-Number.MAX_VALUE, Number.MAX_VALUE]).sd, Number.MAX_VALUE);
  assert.equal(exactMomentOracle([null, NaN, Infinity]), null);
});

// Exact cross-products of the represented binary64 inputs and integer midpoint rounding.
function exactRegressionOracle(pairs) {
  const valid = pairs.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (valid.length < 3) return null;
  const n = BigInt(valid.length);
  let x = 0n;
  let y = 0n;
  let xx = 0n;
  let yy = 0n;
  let xy = 0n;
  for (const pair of valid) {
    const a = binaryUnits(pair.x);
    const b = binaryUnits(pair.y);
    x += a;
    y += b;
    xx += a * a;
    yy += b * b;
    xy += a * b;
  }
  const vx = n * xx - x * x;
  const vy = n * yy - y * y;
  const cov = n * xy - x * y;
  if (!vx || !vy) return null;
  let r = 0;
  if (cov) {
    const magnitude = roundedBinarySqrt(cov * cov, vx * vy, 0);
    r = cov < 0n ? -magnitude : magnitude;
  }
  return {
    n: valid.length,
    r,
    slope: roundedBinaryRatio(cov, vx, 0),
    intercept: roundedBinaryRatio(y * vx - x * cov, n * vx, -1074),
  };
}

function ulpDistance(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const view = new DataView(new ArrayBuffer(8));
  const rank = (value) => {
    view.setFloat64(0, value);
    const bits = view.getBigUint64(0);
    const magnitude = bits & ((1n << 63n) - 1n);
    return bits >> 63n ? -magnitude : magnitude;
  };
  const difference = rank(a) - rank(b);
  return difference < 0n ? -difference : difference;
}

test('ULP distance handles adjacency, signed zero and nonfinite values', () => {
  assert.equal(ulpDistance(1, 1 + Number.EPSILON), 1n);
  assert.equal(ulpDistance(-1, -1 - Number.EPSILON), 1n);
  assert.equal(ulpDistance(-0, 0), 0n);
  assert.equal(ulpDistance(-Number.MIN_VALUE, Number.MIN_VALUE), 2n);
  assert.equal(ulpDistance(NaN, 1), null);
});

test('independent regression oracle matches analytical reference data', () => {
  const pairs = [1, 2, 3].map((x, i) => ({ x, y: [1, 2, 4][i] }));
  const result = exactRegressionOracle(pairs);
  assert.equal(result.n, 3);
  assert.equal(result.slope, 1.5);
  assert.equal(result.intercept, -2 / 3);
  assert.ok(ulpDistance(result.r, Math.sqrt(27 / 28)) <= 2n);
  for (const scale of [1e-200, 1e200]) {
    const data = [1, 2, 3].map((x) => ({ x: x * scale, y: -x * scale }));
    const fit = exactRegressionOracle(data);
    assert.equal(fit.r, -1);
    assert.equal(fit.slope, -1);
    assert.equal(fit.intercept, 0);
  }
  assert.equal(exactRegressionOracle([1, 2, 3].map((y) => ({ x: 1, y }))), null);
});

test('seeded affine properties and production-versus-oracle ULP audit', (t) => {
  let seed = 0x5eed1234;
  function randomInt(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % limit;
  }
  const trials = 256;
  let maxSlopeUlp = 0n;
  let maxCorrelationUlp = 0n;
  let unavailable = 0;
  let productionMs = 0;
  let oracleMs = 0;
  for (let trial = 0; trial < trials; trial++) {
    const offset = randomInt(100000);
    const slope = randomInt(2) ? -3 : 2;
    const intercept = randomInt(201) - 100;
    const pairs = Array.from({ length: 12 }, (_, i) => {
      const x = offset + i * 11 + randomInt(10);
      return { x, y: slope * x + intercept };
    });
    const start = performance.now();
    const fit = exactRegressionOracle(pairs);
    oracleMs += performance.now() - start;
    assert.equal(fit.slope, slope);
    assert.equal(fit.intercept, intercept);
    assert.equal(fit.r, Math.sign(slope));
    const reversed = exactRegressionOracle([...pairs].reverse());
    assert.deepEqual(reversed, fit);
    const before = performance.now();
    const actual = dashboard.pairRegression(pairs);
    productionMs += performance.now() - before;
    const slopeError = ulpDistance(actual?.slope, fit.slope);
    const correlationError = ulpDistance(actual?.r, fit.r);
    if (slopeError === null || correlationError === null) {
      unavailable++;
    } else {
      if (slopeError > maxSlopeUlp) maxSlopeUlp = slopeError;
      if (correlationError > maxCorrelationUlp) maxCorrelationUlp = correlationError;
    }
  }
  t.diagnostic(
    JSON.stringify({
      trials,
      seed: '0x5eed1234',
      maxSlopeUlp: String(maxSlopeUlp),
      maxCorrelationUlp: String(maxCorrelationUlp),
      unavailable,
      productionMs,
      oracleMs,
      timing: 'diagnostic only; no warmup or performance threshold',
    }),
  );
});
