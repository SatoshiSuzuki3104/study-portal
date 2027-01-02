"""Refresh the lazy grove-art integrity map in sw.js without precaching images."""

import argparse
import hashlib
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SW = ROOT / "sw.js"
BEGIN = "// BEGIN GENERATED GROVE ART SHA256"
END = "// END GENERATED GROVE ART SHA256"


def image_paths():
    for name in ("asto", "terra", "meteo", "labo", "rio", "infra"):
        for suffix in ("", "-concern", "-surprise"):
            yield ROOT / "assets/startup" / f"{name}{suffix}.webp"
    for path in sorted((ROOT / "assets/grove-worlds").glob("*.webp")):
        if re.fullmatch(r"[a-z]+(?:-(?:small|back))?\.webp", path.name):
            yield path
    for path in sorted((ROOT / "assets/grove-meadow").rglob("*.webp")):
        yield path
    for path in sorted((ROOT / "assets/grove-kitchen").iterdir()):
        if re.fullmatch(r"(?:ingredients|recipe-art-\d+)\.webp", path.name) or (
            re.fullmatch(r"recipe_\d{3}\.jpg", path.name) and int(path.stem[7:]) > 10
        ):
            yield path


def generated_block():
    lines = [BEGIN, "const GROVE_ART_DIGESTS = {"]
    for path in image_paths():
        key = path.relative_to(ROOT).as_posix()
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        line = f"  '{key}': '{digest}',"
        lines.append(line if len(line) <= 100 else f"  '{key}':\n    '{digest}',")
    return "\n".join([*lines, "};", END])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    source = SW.read_text(encoding="utf8")
    start, end = source.index(BEGIN), source.index(END) + len(END)
    expected = source[:start] + generated_block() + source[end:]
    if args.write:
        SW.write_text(expected, encoding="utf8")
    elif source != expected:
        raise SystemExit(
            "Grove art digests stale: python scripts/sync_grove_art_digests.py --write"
        )


if __name__ == "__main__":
    main()
