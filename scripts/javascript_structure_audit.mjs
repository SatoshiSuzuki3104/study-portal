// Read-only static audit of first-party JavaScript at an immutable Git commit.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const eslintRequire = createRequire(require.resolve('eslint/package.json'));
const { parse } = eslintRequire('espree');
const root = fileURLToPath(new URL('../', import.meta.url));
const generated = new Set([
  'world500.js',
  'world500-catalog.js',
  'world-encyclopedia.js',
  'portal4.js',
]);

export function selected(path) {
  return (
    /\.(?:js|cjs|mjs)$/.test(path) &&
    !generated.has(path) &&
    !path.split('/').some((part) => ['vendor', 'node_modules', 'tests'].includes(part)) &&
    !/\.(?:test|spec)\.[cm]?js$/.test(path)
  );
}

function* walk(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const child of node) yield* walk(child);
    return;
  }
  if (typeof node.type === 'string') yield node;
  for (const [key, value] of Object.entries(node)) {
    if (!['loc', 'range', 'start', 'end', 'raw'].includes(key)) yield* walk(value);
  }
}

function fingerprint(body) {
  const normalized = JSON.stringify(body, (key, value) => {
    if (['loc', 'range', 'start', 'end', 'raw'].includes(key)) return undefined;
    return typeof value === 'bigint' ? { bigint: String(value) } : value;
  });
  return createHash('sha256').update(normalized).digest('hex');
}

function functionLabel(node) {
  return node.id?.name ?? '(anonymous)';
}

function specifier(node) {
  if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type)) {
    return node.source?.value;
  }
  if (node.type === 'ImportExpression') return node.source?.value;
  if (node.type === 'CallExpression' && node.callee?.name === 'require') {
    return node.arguments[0]?.value;
  }
  return undefined;
}

export function analyze(sources) {
  const files = [];
  const groups = new Map();
  const errors = [];
  const paths = new Set(Object.keys(sources));
  for (const path of [...paths].sort()) {
    const source = sources[path];
    const entry = {
      path,
      bytes: Buffer.byteLength(source),
      lines: source.split('\n').length,
      functions: 0,
      explicitImports: [],
      bundleMarkers: [...new Set(source.match(/@NEXUS_[A-Z_]+@/g) ?? [])].sort(),
    };
    files.push(entry);
    let tree;
    try {
      let sourceType = 'script';
      if (path.endsWith('.mjs')) sourceType = 'module';
      else if (path.endsWith('.cjs')) sourceType = 'commonjs';
      tree = parse(source, { ecmaVersion: 'latest', sourceType, loc: true });
    } catch (error) {
      errors.push({ path, message: error.message });
      continue;
    }
    for (const node of walk(tree)) {
      const value = specifier(node);
      if (typeof value === 'string') {
        const candidate = posix.normalize(posix.join(posix.dirname(path), value));
        const matches = value.startsWith('.')
          ? [candidate, ...['.js', '.cjs', '.mjs'].map((ext) => candidate + ext)].filter(
              (target) => paths.has(target),
            )
          : [];
        entry.explicitImports.push({
          line: node.loc.start.line,
          specifier: value,
          candidates: matches,
        });
      }
      const functionTypes = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'];
      if (!functionTypes.includes(node.type)) continue;
      entry.functions += 1;
      if ([...walk(node.body)].length < 30) continue;
      const hash = fingerprint(node.body);
      if (!groups.has(hash)) groups.set(hash, []);
      groups.get(hash).push({ path, line: node.loc.start.line, function: functionLabel(node) });
    }
  }
  return {
    fileCount: files.length,
    files: files.sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path)),
    parseErrors: errors,
    duplicateBodyCandidates: [...groups.values()].filter((locations) => locations.length > 1),
    scope:
      'Static candidates only. Classic-script globals, HTML loading, bundle composition, dynamic references and runtime reachability are not resolved. Matching bodies do not prove equivalent behavior or safe deletion.',
  };
}

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

function main() {
  const ref = process.argv[2] ?? 'HEAD';
  const commit = git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']).trim();
  const paths = git(['ls-tree', '-r', '--name-only', '-z', commit])
    .split('\0')
    .filter(selected);
  const sources = Object.fromEntries(
    paths.map((path) => [path, git(['show', commit + ':' + path])]),
  );
  const report = { commit, ...analyze(sources) };
  console.log(JSON.stringify(report, null, 2));
  if (!report.fileCount || report.parseErrors.length) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
