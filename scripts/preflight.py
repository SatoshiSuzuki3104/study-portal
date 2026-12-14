"""Single read-only preflight engine; full remote CI remains required."""

import argparse
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BROWSER_CHECKS = {
    "world": "tests/browser/test_world_smoke.py",
    "discovery": "tests/browser/test_discovery.py",
}


def checks(browser=()):
    frontend = sorted(
        path.relative_to(ROOT).as_posix() for path in (ROOT / "tests/frontend").glob("*.test.cjs")
    )
    if not frontend:
        raise ValueError("No frontend tests found")
    selected = []
    for name in dict.fromkeys(browser):
        path = BROWSER_CHECKS[name]
        if not (ROOT / path).is_file():
            raise ValueError(f"Missing browser test: {path}")
        selected.append((f"Browser regression: {name}", [sys.executable, path]))
    return (
        ("Formatting and naming", [sys.executable, "scripts/code_quality.py", "--check"]),
        ("World bundle parity", [sys.executable, "scripts/build_world.py"]),
        ("Encyclopedia bundle parity", [sys.executable, "scripts/build_encyclopedia.py"]),
        ("Study bundle parity", [sys.executable, "scripts/build_study.py"]),
        ("Catalog parity", [sys.executable, "scripts/sync_catalog.py"]),
        ("Configuration aliases", [sys.executable, "scripts/check_config_aliases.py"]),
        ("Frontend unit tests", ["node", "--test", *frontend]),
        ("Collector workflow inventory", [sys.executable, "scripts/collector_inventory.py"]),
        (
            "Collector inventory regression",
            [
                sys.executable,
                "-m",
                "unittest",
                "discover",
                "-s",
                "world_backend",
                "-p",
                "test_collector_runner.py",
                "-v",
            ],
        ),
        *selected,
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


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fail-fast", action="store_true", help="Stop at the first failed check")
    parser.add_argument(
        "--browser",
        action="append",
        choices=tuple(BROWSER_CHECKS),
        default=[],
        help="Run an additional isolated browser regression (repeatable; install Playwright first)",
    )
    args = parser.parse_args(argv)
    try:
        if not snapshot_is_clean():
            return 1
        failures = []
        for label, command in checks(args.browser):
            print(f"\n== {label} ==", flush=True)
            result = subprocess.run(command, cwd=ROOT, check=False)
            if result.returncode:
                print(
                    f"FAIL: {label} (exit {result.returncode}); fix before push.", file=sys.stderr
                )
                failures.append(label)
                if args.fail_fast:
                    return result.returncode if result.returncode > 0 else 128 - result.returncode
            else:
                print(f"PASS: {label}", flush=True)
        if not snapshot_is_clean():
            failures.append("Working tree changed during checks")
        if failures:
            print("Preflight failed: " + "; ".join(failures), file=sys.stderr)
            return 1
    except (OSError, subprocess.SubprocessError, ValueError) as error:
        print(f"Preflight could not complete: {error}", file=sys.stderr)
        return 1
    print("Preflight passed. Full remote CI and integration review remain required.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
