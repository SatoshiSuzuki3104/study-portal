"""Opt in to the NEXUS pre-commit check without overwriting existing hooks."""

from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
HOOK = '''#!/bin/sh
# NEXUS preflight hook (opt-in)
exec "${NEXUS_PYTHON:-python}" scripts/preflight.py
'''


def main():
    try:
        config = subprocess.run(
            ["git", "config", "--get", "core.hooksPath"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        if config.returncode != 1:
            print(
                "Custom hooksPath or Git configuration error; install manually.",
                file=sys.stderr,
            )
            return 1
        path = subprocess.check_output(
            ["git", "rev-parse", "--git-path", "hooks/pre-commit"],
            cwd=ROOT,
            text=True,
        ).strip()
        hook = ROOT / path
        hook.parent.mkdir(parents=True, exist_ok=True)
        with hook.open("x", encoding="utf-8", newline="\n") as stream:
            stream.write(HOOK)
        hook.chmod(hook.stat().st_mode | 0o111)
    except (OSError, subprocess.SubprocessError) as error:
        print(f"Hook not installed or incomplete: {error}", file=sys.stderr)
        return 1
    print(f"Installed {hook}. Existing hooks were not replaced.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
