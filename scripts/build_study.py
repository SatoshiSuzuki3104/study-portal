"""Generate the existing Study Portal browser entrypoint without changing load order."""

import argparse
from pathlib import Path
from bundle_common import compose, write_if_changed

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "study"
TARGET = ROOT / "portal4.js"
HEADER = (
    "/* GENERATED: edit frontend/study sources; run python scripts/build_study.py --write. */\n"
)


def build():
    return compose(
        SRC,
        "study.template.js",
        HEADER,
        (
            ("/* @NEXUS_PRACTICE_SEEDS@ */", "practice-seeds.js"),
            ("/* @NEXUS_PACKET_PARSER@ */", "packet-parser.js"),
            ("/* @NEXUS_RECORD_PATCH@ */", "record-patch.js"),
            ("/* @NEXUS_LEDGER_DEFINITIONS@ */", "ledger-definitions.js"),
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
        raise SystemExit("Stale portal4.js; run scripts/build_study.py --write")
    print("Study Portal browser entrypoint matches maintained sources")


if __name__ == "__main__":
    main()
