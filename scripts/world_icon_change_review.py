"""Compare before/after icon snapshots without modifying either directory."""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path

from PIL import Image, ImageChops

THEMES = {
    "light": (255, 255, 255),
    "dark": (23, 32, 43),
    "green": (237, 246, 233),
    "sepia": (245, 236, 216),
}


def decode(data):
    with Image.open(BytesIO(data)) as image:
        if image.format != "PNG" or image.mode != "RGBA" or image.size != (120, 120):
            raise ValueError("Expected 120x120 RGBA PNG")
        if getattr(image, "n_frames", 1) != 1:
            raise ValueError("Animated icon")
        image.verify()
    with Image.open(BytesIO(data)) as image:
        image.load()
        return image.copy()


def changed_pixels(before, after):
    if before.mode != after.mode or before.size != after.size:
        raise ValueError("Incompatible image dimensions or modes")
    # Compare packed RGB/RGBA pixels without Pillow's deprecated getdata API.
    stride = len(before.getbands())
    first, second = before.tobytes(), after.tobytes()
    return sum(
        first[i : i + stride] != second[i : i + stride] for i in range(0, len(first), stride)
    )


def composite(image, color):
    background = Image.new("RGBA", image.size, (*color, 255))
    return Image.alpha_composite(background, image).convert("RGB")


def compare_pair(before, after):
    old = decode(before)
    new = decode(after)
    pixels = changed_pixels(old, new)
    metadata_changed = old.info != new.info
    themes = {}
    for name, color in THEMES.items():
        first, second = composite(old, color), composite(new, color)
        themes[name] = {
            "changed_pixels": changed_pixels(first, second),
            "difference_bounds_ltrb": ImageChops.difference(first, second).getbbox(),
        }
    return {
        "before_sha256": hashlib.sha256(before).hexdigest(),
        "after_sha256": hashlib.sha256(after).hexdigest(),
        "before_bytes": len(before),
        "after_bytes": len(after),
        "delta_bytes": len(after) - len(before),
        "rgba_changed_pixels": pixels,
        "decoded_metadata_changed": metadata_changed,
        "themes": themes,
        "visual_review_required": bool(pixels or metadata_changed),
    }


def read_snapshot(directory):
    if not directory.is_dir():
        raise ValueError(f"Not a directory: {directory}")
    result = {}
    for path in sorted(directory.iterdir()):
        if path.suffix.lower() != ".png":
            continue
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Not a regular icon: {path.name}")
        result[path.name] = path.read_bytes()
    return result


def compare_snapshots(before, after):
    old_ids, new_ids = set(before), set(after)
    removed = sorted(old_ids - new_ids)
    added = sorted(new_ids - old_ids)
    rows = []
    for name in sorted(old_ids & new_ids):
        if before[name] == after[name]:
            continue
        rows.append({"file": name, **compare_pair(before[name], after[name])})
    old_size = sum(map(len, before.values()))
    new_size = sum(map(len, after.values()))
    return {
        "before_count": len(before),
        "after_count": len(after),
        "added": added,
        "removed": removed,
        "inventory_unchanged": old_ids == new_ids,
        "before_bytes": old_size,
        "after_bytes": new_size,
        "delta_bytes": new_size - old_size,
        "capacity_non_growth": new_size <= old_size,
        "changed_count": len(rows),
        "review_required_count": sum(row["visual_review_required"] for row in rows),
        "review_only": True,
        "items": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--before", type=Path, required=True)
    parser.add_argument("--after", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    output = args.output.resolve()
    if any(root.resolve() in output.parents for root in (args.before, args.after)):
        parser.error("Output must be outside both source directories")
    before, after = read_snapshot(args.before), read_snapshot(args.after)
    result = compare_snapshots(before, after)
    if before != read_snapshot(args.before) or after != read_snapshot(args.after):
        raise ValueError("Source artwork changed during comparison")
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("x", encoding="utf-8") as stream:
        json.dump(result, stream, ensure_ascii=False, indent=2)
    print(
        f"Icon comparison: {result['changed_count']} changed; "
        f"{result['delta_bytes']:+,} bytes; "
        f"{result['review_required_count']} require visual review"
    )


if __name__ == "__main__":
    main()
