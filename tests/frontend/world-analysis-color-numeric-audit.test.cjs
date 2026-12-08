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
