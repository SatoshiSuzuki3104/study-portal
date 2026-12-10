"""Generate the compatibility browser entrypoint from the maintained source files."""

import argparse
from pathlib import Path
from bundle_common import compose, write_if_changed

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "world"
TARGET = ROOT / "world500.js"
HEADER = (
    "/* GENERATED: edit frontend/world sources; run python scripts/build_world.py --write. */\n"
)


def build():
    return compose(
        SRC,
        "world.template.js",
        HEADER,
        (
            ("/* @NEXUS_STATISTICS@ */", "observation-statistics.js"),
            ("/* @NEXUS_REPOSITORY@ */", "observation-repository.js"),
            ("/* @NEXUS_DASHBOARD@ */", "observation-dashboard.js"),
            ("/* @NEXUS_OSAKA_REPRESENTATIVES@ */", "osaka-representatives.js"),
        ),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = build()
    if args.write:
        write_if_changed(TARGET, result)
    elif TARGET.read_text(encoding="utf-8") != result:
        raise SystemExit("Stale world500.js; run scripts/build_world.py --write")
    print("World browser entrypoint matches maintained sources")


if __name__ == "__main__":
    main()
