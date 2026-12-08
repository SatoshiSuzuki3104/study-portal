// Independent semantic AST check for the known two-pass formatting case.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const eslintRequire = createRequire(require.resolve('eslint/package.json'));
const { parse } = eslintRequire('espree');

function normalize(node) {
  if (Array.isArray(node)) return node.map(normalize);
  if (!node || typeof node !== 'object') {
    return typeof node === 'bigint' ? { bigint: String(node) } : node;
  }
  const out = {};
  for (const [key, value] of Object.entries(node)) {
    if (['start', 'end', 'loc', 'range'].includes(key)) continue;
    if (key === 'raw' && node.type === 'Literal') continue;
    if (key === 'key' && !node.computed && ['Property', 'MethodDefinition', 'PropertyDefinition'].includes(node.type)) {
      if (value.type === 'Identifier' || value.type === 'Literal') {
        out[key] = { staticKey: String(value.type === 'Identifier' ? value.name : value.value) };
        continue;
      }
    }
    out[key] = normalize(value);
  }
  return out;
}
const ast = (source) => normalize(parse(source, { ecmaVersion: 'latest', sourceType: 'script' }));
assert.deepEqual(ast(readFileSync('paper.js', 'utf8')), ast(readFileSync(0, 'utf8')));
console.log('paper.js: independent AST equivalence passed');
