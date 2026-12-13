"""Audit dedicated observation icons against the canonical metric catalog."""

import argparse
from collections import Counter
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ID_PATTERN = re.compile(r"[A-Z]+\.\d+")
ICON_SIZE = (120, 120)
ICON_WARN_BYTES = 32 * 1024
ICON_MAX_BYTES = 64 * 1024
ICON_TOTAL_MAX_BYTES = 16 * 1024 * 1024


def inspect_png(data):
    """Validate the encoded file and its decoded transparency."""
    with Image.open(BytesIO(data)) as image:
        if image.format != "PNG":
            raise ValueError("not a PNG")
        if image.size != ICON_SIZE:
            raise ValueError(f"expected {ICON_SIZE}, got {image.size}")
        if image.mode != "RGBA":
            raise ValueError(f"expected RGBA, got {image.mode}")
        if getattr(image, "n_frames", 1) != 1:
            raise ValueError("animated PNG is not a static icon")
        image.verify()
    with Image.open(BytesIO(data)) as image:
        image.load()
        low, high = image.getchannel("A").getextrema()
        if low != 0:
            raise ValueError("no fully transparent background pixel")
        if high == 0:
            raise ValueError("entire image is transparent")


def audit(catalog, icon_dir):
    errors = []
    warnings = []
    ids = [item["id"] for item in catalog["metrics"]]
    for metric_id, count in sorted(Counter(ids).items()):
        if count != 1 or not ID_PATTERN.fullmatch(metric_id):
            errors.append(f"Invalid or duplicate catalog ID: {metric_id}")
    expected = {f"{metric_id}.png" for metric_id in ids if ID_PATTERN.fullmatch(metric_id)}
    actual = (
        {path.name: path for path in icon_dir.iterdir() if path.suffix.lower() == ".png"}
        if icon_dir.is_dir()
        else {}
    )
    for name in sorted(expected - actual.keys()):
        errors.append(f"Missing icon: {name}")
    for name in sorted(actual.keys() - expected):
        errors.append(f"Unexpected icon: {name}")
    hashes = {}
    sizes = {}
    valid = 0
    for name in sorted(expected & actual.keys()):
        path = actual[name]
        try:
            if path.is_symlink() or not path.is_file():
                raise ValueError("not a regular file")
            data = path.read_bytes()
            sizes[name] = len(data)
            digest = hashlib.sha256(data).hexdigest()
            if digest in hashes:
                raise ValueError(f"duplicate bytes: {hashes[digest]}")
            hashes[digest] = name
            inspect_png(data)
            valid += 1
            if len(data) > ICON_MAX_BYTES:
                errors.append(f"Icon byte limit exceeded: {name} ({len(data)} bytes)")
            elif len(data) > ICON_WARN_BYTES:
                warnings.append(f"Large icon: {name} ({len(data)} bytes)")
        except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
            errors.append(f"Invalid icon: {name}: {exc}")
    total_bytes = sum(sizes.values())
    if total_bytes > ICON_TOTAL_MAX_BYTES:
        errors.append(f"Icon total byte limit exceeded: {total_bytes} > {ICON_TOTAL_MAX_BYTES}")
    return {
        "catalog_count": len(ids),
        "png_count": len(actual),
        "valid_count": valid,
        "total_bytes": total_bytes,
        "budget_bytes": ICON_TOTAL_MAX_BYTES,
        "remaining_bytes": max(0, ICON_TOTAL_MAX_BYTES - total_bytes),
        "largest_bytes": max(sizes.values(), default=0),
        "errors": errors,
        "warnings": warnings,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Emit a machine-readable report")
    args = parser.parse_args()
    catalog = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))
    report = audit(catalog, ROOT / "assets" / "world-icons")
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(
            f"World icons: {report['valid_count']}/{report['catalog_count']} valid; "
            f"{report['png_count']} PNGs; {report['total_bytes']:,} bytes"
        )
        print(
            f"Icon budget: {report['total_bytes']:,}/{report['budget_bytes']:,} bytes; "
            f"{report['remaining_bytes']:,} bytes remaining"
        )
        for warning in report["warnings"]:
            print(f"WARNING: {warning}")
        for error in report["errors"]:
            print(f"ERROR: {error}")
    return int(bool(report["errors"]))


if __name__ == "__main__":
    raise SystemExit(main())
