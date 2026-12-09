"""Generate the compatibility encyclopedia entrypoint from maintained sources."""

import argparse
from pathlib import Path
from bundle_common import compose

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "encyclopedia"
TARGET = ROOT / "world-encyclopedia.js"
HEADER = "/* GENERATED: edit frontend/encyclopedia sources; run python scripts/build_encyclopedia.py --write. */\n"


def build():
    return compose(
        SRC,
        "encyclopedia.template.js",
        HEADER,
        (
            ("/* @NEXUS_ENC_FALLBACK@ */", "legacy-content.js"),
            ("/* @NEXUS_ENC_VALIDATOR@ */", "content-validator.js"),
            ("/* @NEXUS_ENC_REPOSITORY@ */", "content-repository.js"),
            ("/* @NEXUS_ENC_EDITORIAL@ */", "editorial-emphasis.js"),
            ("/* @NEXUS_ENC_FIGURES@ */", "legacy-figures.js"),
        ),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = build()
    if args.write:
        TARGET.write_text(result, encoding="utf-8")
    elif TARGET.read_text(encoding="utf-8") != result:
        raise SystemExit("Stale world-encyclopedia.js; run scripts/build_encyclopedia.py --write")
    print("Encyclopedia browser entrypoint matches maintained sources")


if __name__ == "__main__":
    main()
