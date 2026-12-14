const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/relationship-graph.mjs';

test('EX01 relationship graph stays bounded and separates node columns', async () => {
  const { layoutRelationshipGraph } = await import(path);
  const edges = Array.from({ length: 40 }, (_, id) => ({ target: { id } }));
  const points = layoutRelationshipGraph(edges);
  assert.equal(points.length, 12);
  assert.equal(points.filter((point) => point.x === 105).length, 6);
  assert.equal(points.filter((point) => point.x === 535).length, 6);
  assert.equal(new Set(points.map((point) => point.x + ':' + point.y)).size, 12);
  assert.ok(points.every((point) => point.y >= 38 && point.y <= 322));
  assert.deepEqual(layoutRelationshipGraph([]), []);
});
