"""Generate the compatibility encyclopedia entrypoint from maintained sources."""

import argparse
from pathlib import Path
from bundle_common import compose, write_if_changed

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "encyclopedia"
TARGET = ROOT / "world-encyclopedia.js"
HEADER = "/* GENERATED: edit frontend/encyclopedia sources; run python scripts/build_encyclopedia.py --write. */\n"

# Keep explanatory comments in maintained sources; omit only these exact comment
# lines from the network entrypoint. Structural test anchors remain untouched.
SOURCE_ONLY_COMMENTS = {
    "/* NEXUS World Observation Encyclopedia 5.2.8. No external API for fixed text. */",
    "/* Existing compatibility content. Preserved verbatim from the old entrypoint. */",
    "/* Existing embedded fallback figures. Preserved verbatim. */",
    "/* Encyclopedia content contract: no network, storage, or DOM dependencies. */",
    "/* Static content retrieval, revision precedence, and verified offline cache. */",
    "/* Editorial keyword annotations for registered articles. No authored HTML. */",
    "// Only literal matches are emphasized; an unregistered entry gets no invented facts.",
    "/* Structured editorial articles: all content is inserted as text, never HTML. */",
    "// Structured display values transcribed from the existing reference register.",
    "// These diagrams do not certify applicability of the selected observation.",
    "/* existing data comparison remains authoritative */",
}


def build():
    result = compose(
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
    lines = result.splitlines(keepends=True)
    return "".join(line for line in lines if line.strip() not in SOURCE_ONLY_COMMENTS)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = build()
    if args.write:
        write_if_changed(TARGET, result)
    elif TARGET.read_text(encoding="utf-8") != result:
        raise SystemExit("Stale world-encyclopedia.js; run scripts/build_encyclopedia.py --write")
    print("Encyclopedia browser entrypoint matches maintained sources")


if __name__ == "__main__":
    main()
