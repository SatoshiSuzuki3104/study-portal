#!/usr/bin/env bash
# Read-only, offline preflight for the three recurrent NEXUS CI failure classes.
# Run after installing tests/requirements-core.txt, tests/requirements-style.txt
# and npm ci --ignore-scripts --no-audit --no-fund.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

run_check() {
  local name="$1"
  shift
  printf '\n== %s ==\n' "$name"
  if "$@"; then
    printf 'PASS: %s\n' "$name"
  else
    local rc=$?
    printf 'FAIL: %s (exit %s); fix before push.\n' "$name" "$rc" >&2
    return "$rc"
  fi
}

run_check "Formatting and naming" python scripts/code_quality.py --check
run_check "World bundle parity" python scripts/build_world.py
run_check "Encyclopedia bundle parity" python scripts/build_encyclopedia.py
run_check "Study bundle parity" python scripts/build_study.py
run_check "Frontend unit tests" node --test tests/frontend/*.test.cjs
run_check "Collector inventory" python scripts/collector_inventory.py
run_check "Collector inventory regression" python -m unittest discover -s world_backend -p test_collector_runner.py -v
printf '\nPreflight passed. Full remote CI and integration review remain required.\n'
