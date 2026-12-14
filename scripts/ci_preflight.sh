#!/usr/bin/env bash
# Compatibility entry point; all check definitions live in preflight.py.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
exec "${NEXUS_PYTHON:-python}" scripts/preflight.py --fail-fast "$@"
