const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../chart-layers.js'), 'utf8'), context);
const point = (step, y, x = step * 10) => ({ x, y, step });

function draw(series, fill = true) {
  const paths = [];
  const hasGap = context.nexusChartLayers((tag, attrs) => paths.push([tag, attrs]), series, {
    fill,
  });
  assert.ok(
    paths.every(
      ([tag, attrs]) =>
        tag === 'path' && attrs['aria-hidden'] === 'true' && attrs['pointer-events'] === 'none',
    ),
  );
  return { paths: paths.map(([, attrs]) => attrs), hasGap };
}

test('changes the fill color at the intersection of two lines', () => {
  const { paths } = draw([
    { color: 'blue', points: [point(0, 0), point(1, 10)] },
    { color: 'orange', points: [point(0, 10), point(1, 0)] },
  ]);
  assert.deepEqual(
    paths.map(({ fill, d }) => [fill, d]),
    [
      ['blue', 'M0 0L5 5L5 5L0 10Z'],
      ['orange', 'M5 5L10 0L10 10L5 5Z'],
    ],
  );
});

test('fills only adjacent series and skips the zero area between coincident lines', () => {
  const { paths } = draw([
    { color: 'blue', points: [point(0, 0), point(1, 0)] },
    { color: 'orange', points: [point(0, 4), point(1, 4)] },
    { color: 'green', points: [point(0, 8), point(1, 8)] },
    { color: 'purple', points: [point(0, 8), point(1, 8)] },
  ]);
  assert.deepEqual(
    paths.map(({ fill, d }) => [fill, d]),
    [
      ['blue', 'M0 0L10 0L10 4L0 4Z'],
      ['orange', 'M0 4L10 4L10 8L0 8Z'],
    ],
  );
});

test('an unrelated crossing does not subdivide a continuous adjacent band', () => {
  const { paths } = draw([
    { color: 'blue', points: [point(0, 0), point(1, 0)] },
    { color: 'orange', points: [point(0, 2), point(1, 2)] },
    { color: 'green', points: [point(0, 4), point(1, 6)] },
    { color: 'purple', points: [point(0, 6), point(1, 4)] },
  ]);
  assert.equal(paths.find(({ fill }) => fill === 'blue').d, 'M0 0L10 0L10 2L0 2Z');
  assert.equal(paths.find(({ fill }) => fill === 'green').d, 'M0 4L5 5L5 5L0 6Z');
  assert.equal(paths.find(({ fill }) => fill === 'purple').d, 'M5 5L10 4L10 6L5 5Z');
});

test('draws only bounded missing intervals and never fills through an absent series', () => {
  const { paths, hasGap } = draw([
    {
      color: 'blue',
      points: [point(1, 0), point(3, 2), point(6, 4), point(8, 5)],
      canBridge: (a) => a !== 6,
    },
    { color: 'orange', points: Array.from({ length: 10 }, (_, i) => point(i, i)) },
  ]);
  assert.equal(hasGap, true);
  assert.equal(paths.length, 1);
  assert.equal(paths[0].class, 'nexus-chart-missing');
  assert.equal(paths[0].d, 'M10 0L30 2M30 2L60 4');
});

test('does not shade incomparable or differently aligned series', () => {
  const blue = { color: 'blue', points: [point(0, 0), point(1, 1)] };
  const orange = { color: 'orange', points: [point(0, 3), point(1, 4)] };
  assert.equal(draw([blue, orange], false).paths.length, 0);
  assert.equal(draw([blue, { ...orange, points: [point(0, 3), point(1, 4, 11)] }]).paths.length, 0);
  assert.equal(draw([blue]).paths.length, 0);
});

test('uses the same market segments for stroke eligibility and fill', () => {
  const market = (color, y, connected) => ({
    color,
    points: [point(5, y), { ...point(9, y + 1), connected }],
    canBridge: () => true,
  });
  const regular = draw([market('blue', 0, true), market('orange', 4, true)]);
  assert.equal(regular.hasGap, false);
  assert.equal(regular.paths[0].d, 'M50 0L90 1L90 5L50 4Z');
  const interrupted = draw([market('blue', 0, true), market('orange', 4, false)]);
  assert.equal(interrupted.hasGap, true);
  assert.deepEqual(
    interrupted.paths.map((path) => path.class),
    ['nexus-chart-missing'],
  );
});

test('does not shade clipped endpoints or a cyclic discontinuity', () => {
  const blue = { color: 'blue', points: [point(0, 0), point(1, 1)] };
  const orange = { color: 'orange', points: [point(0, 4), point(1, 5)] };
  for (const guard of [{ inBounds: false }, { connected: false }]) {
    assert.equal(
      draw([blue, { ...orange, points: [point(0, 4), { ...point(1, 5), ...guard }] }]).paths.length,
      0,
    );
  }
});
