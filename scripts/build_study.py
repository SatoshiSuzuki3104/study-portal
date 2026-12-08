"""Generate the existing Study Portal browser entrypoint without changing load order."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "study"
TARGET = ROOT / "portal4.js"
HEADER = "/* GENERATED: edit frontend/study sources; run python scripts/build_study.py --write. */\n"


def build():
    result = (SRC / "study.template.js").read_text(encoding="utf-8")
    for token, name in (
        ("/* @NEXUS_PRACTICE_SEEDS@ */", "practice-seeds.js"),
        ("/* @NEXUS_PACKET_PARSER@ */", "packet-parser.js"),
        ("/* @NEXUS_RECORD_PATCH@ */", "record-patch.js"),
        ("/* @NEXUS_LEDGER_DEFINITIONS@ */", "ledger-definitions.js"),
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
        raise SystemExit("Stale portal4.js; run scripts/build_study.py --write")
    print("Study Portal browser entrypoint matches maintained sources")


if __name__ == "__main__":
    main()
