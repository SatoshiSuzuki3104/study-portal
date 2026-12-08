"""Read-only pre-commit checks using the existing NEXUS CI entry points.

Setup (Python 3.12, Node 22, repository root):
    python -m pip install -r tests/requirements-style.txt
    npm ci --ignore-scripts --no-audit --no-fund

Stage the intended changes, then run python scripts/preflight.py.
Fix failures, stage again and repeat before committing. This is not full CI.
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHECKS = (
    ("Formatting and naming", "scripts/code_quality.py", "--check"),
    ("World bundle parity", "scripts/build_world.py"),
    ("Encyclopedia bundle parity", "scripts/build_encyclopedia.py"),
    ("Study bundle parity", "scripts/build_study.py"),
    ("Catalog parity", "scripts/sync_catalog.py"),
    ("Collector workflow inventory", "scripts/collector_inventory.py"),
    ("Configuration aliases", "scripts/check_config_aliases.py"),
)


def snapshot_is_clean():
    diff = subprocess.run(["git", "diff", "--quiet", "--"], cwd=ROOT, check=False)
    untracked = subprocess.check_output(
        ["git", "ls-files", "--others", "--exclude-standard", "-z"], cwd=ROOT
    )
    if diff.returncode != 0 or untracked:
        print(
            "Stage intended changes or remove unrelated working-tree changes first.",
            file=sys.stderr,
        )
        return False
    return True


def main():
    if sys.argv[1:] in (["--help"], ["-h"]):
        print(__doc__)
        return 0
    if sys.argv[1:]:
        print("Usage: python scripts/preflight.py", file=sys.stderr)
        return 2
    try:
        if not snapshot_is_clean():
            return 1
        failed = []
        for label, *arguments in CHECKS:
            print(f"\n=== {label} ===", flush=True)
            result = subprocess.run([sys.executable, *arguments], cwd=ROOT, check=False)
            if result.returncode:
                failed.append(label)
        if not snapshot_is_clean():
            failed.append("Working tree changed during checks")
        if failed:
            print("\nPreflight failed: " + "; ".join(failed), file=sys.stderr)
            return 1
    except (OSError, subprocess.SubprocessError) as error:
        print(f"Preflight could not complete: {error}", file=sys.stderr)
        return 1
    print("\nPreflight passed. Full CI and integration approval are still required.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
