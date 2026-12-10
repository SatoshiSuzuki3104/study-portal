"""Compare icon style within ID categories; never modify the artwork."""

import argparse
from collections import Counter, defaultdict
import hashlib
from io import BytesIO
import json
from pathlib import Path
from statistics import median

from PIL import Image

FLOORS = {
    "mean_saturation": 0.15,
    "blue_fraction": 0.25,
    "interior_contrast": 0.05,
    "visual_coverage": 0.15,
    "center_offset": 0.08,
}


def measure(data):
    with Image.open(BytesIO(data)) as image:
        image.load()
        if image.mode != "RGBA" or image.size != (120, 120):
            raise ValueError("Expected 120x120 RGBA icon")
        alpha = image.getchannel("A").tobytes()
        hsv_bytes = image.convert("RGB").convert("HSV").tobytes()
        hsv = list(zip(hsv_bytes[::3], hsv_bytes[1::3], hsv_bytes[2::3]))
        gray = image.convert("L").tobytes()
        visible = [i for i, a in enumerate(alpha) if a >= 128]
        opaque = [i for i in visible if alpha[i] >= 224]
        if not visible:
            raise ValueError("No visible motif")
        chromatic = [i for i in opaque if hsv[i][1] >= 64 and hsv[i][2] >= 48]
        edges = []
        for i in opaque:
            for j in (i + 1 if i % 120 < 119 else -1, i + 120):
                if 0 <= j < len(alpha) and alpha[j] >= 224:
                    edges.append(abs(gray[i] - gray[j]) / 255)
        cx = sum(i % 120 for i in visible) / len(visible)
        cy = sum(i // 120 for i in visible) / len(visible)
        values = {
            "mean_saturation": (
                sum(hsv[i][1] for i in opaque) / (255 * len(opaque)) if opaque else None
            ),
            "blue_fraction": (
                sum(128 <= hsv[i][0] <= 191 for i in chromatic) / len(chromatic)
                if len(chromatic) >= 100
                else None
            ),
            "interior_contrast": sum(edges) / len(edges) if len(edges) >= 100 else None,
            "visual_coverage": len(visible) / len(alpha),
            "center_offset": max(abs(cx - 59.5), abs(cy - 59.5)) / 120,
        }
        return {
            key: round(value, 6) if value is not None else None for key, value in values.items()
        }


def compare(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[row["category"]].append(row)
        row["review_reasons"] = []
    for group in groups.values():
        for key, floor in FLOORS.items():
            values = [row["metrics"][key] for row in group if row["metrics"][key] is not None]
            if len(values) < 10:
                continue
            center = median(values)
            mad = median(abs(value - center) for value in values)
            limit = max(floor, 3 * 1.4826 * mad)
            for row in group:
                value = row["metrics"][key]
                if value is not None and abs(value - center) > limit:
                    row["review_reasons"].append(key)
    return rows


def report(directory):
    rows = []
    for path in sorted(directory.glob("*.png")):
        data = path.read_bytes()
        rows.append(
            {
                "id": path.stem,
                "category": path.stem.split(".")[0],
                "sha256": hashlib.sha256(data).hexdigest(),
                "metrics": measure(data),
            }
        )
    compare(rows)
    return {
        "count": len(rows),
        "candidate_count": sum(bool(row["review_reasons"]) for row in rows),
        "reason_counts": dict(Counter(reason for row in rows for reason in row["review_reasons"])),
        "review_only": True,
        "items": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.source.resolve() in args.output.resolve().parents:
        parser.error("Output must be outside the source directory")
    result = report(args.source)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("x", encoding="utf-8") as output:
        json.dump(result, output, ensure_ascii=False, indent=2)
    print(f"Style review: {result['count']} icons; {result['candidate_count']} candidates")


if __name__ == "__main__":
    main()
