import assert from 'node:assert/strict';
import test from 'node:test';
import { analyze, selected } from '../../scripts/javascript_structure_audit.mjs';

test('excludes generated files, tests and vendor paths', () => {
  assert.equal(selected('world500.js'), false);
  assert.equal(selected('tests/frontend/example.cjs'), false);
  assert.equal(selected('frontend/vendor/library.js'), false);
  assert.equal(selected('frontend/world/world.template.js'), true);
});

test('reports literal imports and bundle markers without claiming runtime edges', () => {
  const report = analyze({
    'a.mjs': "import { a } from './b.mjs'; /* @NEXUS_TEST@ */",
    'b.mjs': 'export const a = 1;',
    'c.cjs': "const a = require('./b.mjs');",
  });
  assert.equal(report.fileCount, 3);
  assert.deepEqual(report.parseErrors, []);
  const a = report.files.find((file) => file.path === 'a.mjs');
  assert.deepEqual(a.explicitImports[0].candidates, ['b.mjs']);
  assert.deepEqual(a.bundleMarkers, ['@NEXUS_TEST@']);
});

test('reports duplicate function bodies but not trivial functions', () => {
  const body =
    '{ const a = [1, 2, 3, 4, 5, 6, 7, 8]; return a.map(x => x * 2).filter(x => x > 4).reduce((s, x) => s + x, 0); }';
  const report = analyze({
    'a.js': 'function first() ' + body + ' function tiny() { return 1; }',
    'b.js': 'function second() ' + body + ' function tiny() { return 1; }',
  });
  assert.equal(report.duplicateBodyCandidates.length, 1);
  assert.equal(report.duplicateBodyCandidates[0].length, 2);
});

test('reports parser errors instead of silently skipping them', () => {
  assert.equal(analyze({ 'bad.js': 'function {' }).parseErrors.length, 1);
});
