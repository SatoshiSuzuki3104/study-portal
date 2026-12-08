const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const source = fs.readFileSync('frontend/world/observation-dashboard.js', 'utf8');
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
    t.diagnostic(
      JSON.stringify({ mode, pairs: pairs.length, review: review.length, closest: pairs[0] }),
    );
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
  assert.ok(
    check('ordinary correlation', dashboard.correlation(map([1, 2, 3]), map([2, 4, 6])).r, 1),
  );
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
    correction += Math.abs(sum) >= Math.abs(value) ? (sum - next) + value : (value - next) + sum;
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
    t.diagnostic(
      JSON.stringify({ referenceLimit: name, actual, expected, status: ok ? 'pass' : 'review' }),
    );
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
// Standard deviation uses a normalized floating-point square root, not exact rounding.
function binaryUnits(value) {
  assert.ok(Number.isFinite(value));
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  const bits = view.getBigUint64(0);
  const exponent = Number((bits >> 52n) & 2047n);
  const fraction = bits & ((1n << 52n) - 1n);
  const units = exponent ? ((1n << 52n) | fraction) << BigInt(exponent - 1) : fraction;
  return bits >> 63n ? -units : units;
}

function rationalExponent(numerator, denominator) {
  let exponent = numerator.toString(2).length - denominator.toString(2).length;
  const below =
    exponent >= 0
      ? numerator < denominator << BigInt(exponent)
      : numerator << BigInt(-exponent) < denominator;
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
  if (2n * remainder > denominator || (2n * remainder === denominator && quotient % 2n))
    quotient++;
  return (negative ? -1 : 1) * Number(quotient) * 2 ** step;
}

function exactMomentOracle(values) {
  const units = values.filter(Number.isFinite).map(binaryUnits);
  if (!units.length) return null;
  const n = BigInt(units.length);
  const sum = units.reduce((a, b) => a + b, 0n);
  const squares = units.reduce((a, b) => a + b * b, 0n);
  const varianceNumerator = n * squares - sum * sum;
  let sd = 0;
  if (varianceNumerator) {
    const denominator = n * n;
    const exponent = Math.floor(rationalExponent(varianceNumerator, denominator) / 2);
    const mantissa = roundedBinaryRatio(varianceNumerator, denominator, -2 * exponent);
    const shift = exponent - 1074;
    sd =
      shift >= -1074
        ? Math.sqrt(mantissa) * 2 ** shift
        : Math.sqrt(mantissa) * 2 ** (shift + 1074) * Number.MIN_VALUE;
  }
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
