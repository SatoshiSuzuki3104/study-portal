# JavaScript structure audit

Run `npm ci --ignore-scripts --no-audit --no-fund`, then
`node scripts/javascript_structure_audit.mjs HEAD` and
`node --test tests/quality/javascript_structure.test.mjs`.

Uses the parser already installed with the pinned ESLint dependency, as does
`scripts/verify_paper_ast.mjs`. No source code is executed. The report identifies
source size, function counts, literal imports, bundle markers and exact normalized
function-body duplicate candidates at a Git commit. Generated compatibility
bundles, vendor files and test code are excluded from the production-source scope.

This is not a complete dependency graph: classic browser globals, HTML script
order, dynamic imports, shadowed require, extension/directory resolution and runtime
reachability need additional investigation. A duplicate body can depend on different
closures or parameters. Do not delete or merge code based on this report alone.
No UI, generated bundle, DB or production collection changes are made.
