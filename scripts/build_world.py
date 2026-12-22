"""Generate the compatibility browser entrypoint from the maintained source files."""

import argparse
import hashlib
from pathlib import Path
from bundle_common import compose, write_if_changed

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend"
TARGET = ROOT / "world500.js"
HEADER = (
    "/* GENERATED: edit frontend/world sources; run python scripts/build_world.py --write. */\n"
)


def build():
    modules = (
        "pearson-samples",
        "daily-analysis-contract",
        "analysis-engine",
        "method-registry",
        "partial-correlation",
        "autocorrelation-profile",
        "periodic-analysis",
        "multiple-regression",
        "structure-analysis",
        "reproducibility-manifest",
        "analysis-session",
    )
    science = "\n".join(
        (SRC / "science" / f"{name}.js").read_text(encoding="utf-8").rstrip() for name in modules
    )
    revision = hashlib.sha256(
        (science + (SRC / "shared/utc-day.js").read_text(encoding="utf-8")).encode()
    ).hexdigest()
    bundle = compose(
        SRC,
        "world/world.template.js",
        HEADER,
        (
            ("/* @NEXUS_UTC_DAY@ */", "shared/utc-day.js"),
            ("/* @NEXUS_STATISTICS@ */", "world/observation-statistics.js"),
            ("/* @NEXUS_REPOSITORY@ */", "world/observation-repository.js"),
            ("/* @NEXUS_COUNT_REFERENCES@ */", "world/count-references.js"),
            ("/* @NEXUS_CHART_SHEET@ */", "ui/chart-bottom-sheet.js"),
            ("/* @NEXUS_RESEARCH_CONTROLS@ */", "world/research-controls.js"),
            ("/* @NEXUS_DASHBOARD@ */", "world/observation-dashboard.js"),
            ("/* @NEXUS_OSAKA_REPRESENTATIVES@ */", "world/osaka-representatives.js"),
        ),
    )

    if bundle.count("/* @NEXUS_SCIENCE@ */") != 1:
        raise SystemExit("Expected one science placeholder")
    return bundle.replace(
        "/* @NEXUS_SCIENCE@ */", science + f"\nconst SCIENCE_REVISION = '{revision}';"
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
