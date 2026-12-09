"""Shared entry point for migrated collectors. No scheduling or database policy changes."""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

BACKEND = Path(__file__).resolve().parent
ROOT = BACKEND.parent


def load_registry():
    data = json.loads((BACKEND / "collector_registry.json").read_text(encoding="utf-8"))
    if data["version"] != 1:
        raise ValueError("Unsupported collector registry version")
    return data["families"]


def command(family, action, env, registry=None):
    registry = load_registry() if registry is None else registry
    if family not in registry:
        raise ValueError("Unknown collector family")
    config = registry[family]
    if action == "test":
        return [
            sys.executable,
            "-m",
            "unittest",
            "discover",
            "-s",
            "world_backend",
            "-p",
            config["test"],
            "-v",
        ]
    if action != "collect":
        raise ValueError("Unknown runner action")
    window = config["window"]
    if window not in ("days", "periods"):
        raise ValueError("Unknown collection window")
    mode = env.get("MODE", "")
    if mode not in ("probe", "collect"):
        raise ValueError("MODE must be probe or collect")
    quantity = env.get(window.upper(), "")
    if not quantity or not quantity.isascii() or not quantity.isdigit() or int(quantity) < 1:
        raise ValueError("Collection window must be a positive integer")
    source = env.get("SOURCE", "")
    if (
        not source
        or not source.isascii()
        or not all(char.isalnum() or char in "_-" for char in source)
        or source.startswith("-")
    ):
        raise ValueError("Invalid source ID")
    return [
        sys.executable,
        "world_backend/" + config["adapter"],
        "--mode",
        mode,
        "--" + window,
        quantity,
        "--source",
        source,
    ]


def direct_command(adapter, args):
    data = json.loads((BACKEND / "collector_registry.json").read_text(encoding="utf-8"))
    if adapter not in data["direct"].values():
        raise ValueError("Unknown direct adapter")
    return [sys.executable, "world_backend/" + adapter, *args]


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "direct":
        try:
            argv = direct_command(sys.argv[2], sys.argv[3:])
        except ValueError as exc:
            print(str(exc), file=sys.stderr)
            return 2
        return subprocess.run(argv, cwd=ROOT, check=False).returncode
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("family", choices=sorted(load_registry()))
    parser.add_argument("action", choices=("test", "collect"))
    args = parser.parse_args()
    try:
        argv = command(args.family, args.action, os.environ)
    except ValueError as exc:
        parser.error(str(exc))
    # Keep inherited provider-specific flags and credentials; never print them.
    # No shell interpolation. Preserve the adapter's exit code.
    return subprocess.run(argv, cwd=ROOT, check=False).returncode


if __name__ == "__main__":
    sys.exit(main())
