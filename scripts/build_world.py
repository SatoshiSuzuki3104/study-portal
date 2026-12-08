"""Generate the compatibility browser entrypoint from the maintained source files."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "world"
TARGET = ROOT / "world500.js"
HEADER = "/* GENERATED: edit frontend/world sources; run python scripts/build_world.py --write. */\n"


def build():
    result = (SRC / "world.template.js").read_text(encoding="utf-8")
    for token, name in (
        ("/* @NEXUS_STATISTICS@ */", "observation-statistics.js"),
        ("/* @NEXUS_REPOSITORY@ */", "observation-repository.js"),
        ("/* @NEXUS_DASHBOARD@ */", "observation-dashboard.js"),
    ):
        if result.count(token) != 1:
            raise SystemExit(f"Expected one placeholder: {token}")
        result = result.replace(
            token, (SRC / name).read_text(encoding="utf-8").rstrip()
        )
    return HEADER + result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = build()
    if args.write:
        TARGET.write_text(result, encoding="utf-8")
    elif TARGET.read_text(encoding="utf-8") != result:
        raise SystemExit("Stale world500.js; run scripts/build_world.py --write")
    print("World browser entrypoint matches maintained sources")


if __name__ == "__main__":
    main()
