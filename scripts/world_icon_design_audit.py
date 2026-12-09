"""Measure icon framing and potential lossless compression without changing artwork."""

import argparse
from collections import Counter
from io import BytesIO
import json
from pathlib import Path

from PIL import Image

MIN_GROUP_SIZE = 10
MIN_VISIBLE_PAIRS = 100

from check_world_icons import ROOT, audit


def detail_metrics(image):
    """Measure visible interior contrast, not transparency edges or hidden RGB."""
    luminance = image.convert("L").tobytes()
    alpha = image.getchannel("A").tobytes()
    width, height = image.size
    differences = []
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if alpha[index] < 224:
                continue
            if x + 1 < width and alpha[index + 1] >= 224:
                differences.append(abs(luminance[index] - luminance[index + 1]))
            if y + 1 < height and alpha[index + width] >= 224:
                differences.append(abs(luminance[index] - luminance[index + width]))
    pairs = len(differences)
    if pairs < MIN_VISIBLE_PAIRS:
        return {"visible_pairs": pairs, "strong_edge_fraction": None, "mean_edge_delta": None}
    return {
        "visible_pairs": pairs,
        "strong_edge_fraction": round(sum(delta >= 24 for delta in differences) / pairs, 6),
        "mean_edge_delta": round(sum(differences) / pairs, 6),
    }


def assign_detail_candidates(rows):
    """Flag low-detail tails within comparable categories for manual review only."""
    groups = {}
    for row in rows:
        row["detail_review_candidate"] = False
        row["detail_group_size"] = 0
        if row["detail"]["strong_edge_fraction"] is not None:
            groups.setdefault(row["category"], []).append(row)
    for group in groups.values():
        size = len(group)
        for row in group:
            row["detail_group_size"] = size
        if size < MIN_GROUP_SIZE:
            continue
        scores = sorted(row["detail"]["strong_edge_fraction"] for row in group)
        # Strict threshold avoids flagging every icon when all scores are tied.
        threshold = scores[size // 10]
        for row in group:
            score = row["detail"]["strong_edge_fraction"]
            row["detail_review_candidate"] = score < threshold


def measure(path):
    data = path.read_bytes()
    with Image.open(BytesIO(data)) as image:
        image.load()
        alpha = image.getchannel("A")
        detail = detail_metrics(image)
        # Ignore faint antialiasing and shadow pixels for visual framing estimates.
        mask = alpha.point(lambda value: 255 if value >= 32 else 0)
        bounds = mask.getbbox()
        flags = []
        if bounds is None:
            flags.append("faint_only")
            margins = None
            coverage = 0.0
        else:
            left, top, right, bottom = bounds
            margins = [left, top, image.width - right, image.height - bottom]
            coverage = round(mask.histogram()[255] / (image.width * image.height), 4)
            if min(margins) < 2:
                flags.append("near_edge")
            if max(right - left, bottom - top) < 96:
                flags.append("small_motif")
            if abs(margins[0] - margins[2]) > 8 or abs(margins[1] - margins[3]) > 12:
                flags.append("off_center")
        if coverage < 0.30:
            flags.append("low_coverage")
        # Re-encode into memory only. Compare every RGBA channel, including hidden RGB.
        buffer = BytesIO()
        image.save(buffer, format="PNG", optimize=True)
        encoded = buffer.getvalue()
        with Image.open(BytesIO(encoded)) as candidate:
            candidate.load()
            identical = candidate.mode == image.mode and candidate.size == image.size
            identical = identical and candidate.tobytes() == image.tobytes()
        # Do not suggest replacing files with additional metadata/color profiles.
        has_metadata = bool(image.info)
        saving = max(0, len(data) - len(encoded)) if identical and not has_metadata else 0
    return {
        "bytes": len(data),
        "margins_ltrb": margins,
        "alpha_coverage": coverage,
        "detail": detail,
        "flags": flags,
        "pixel_identical_reencode": identical,
        "has_metadata": has_metadata,
        "potential_saving_bytes": saving,
    }


def design_report(catalog, icon_dir):
    integrity = audit(catalog, icon_dir)
    if integrity["errors"]:
        raise ValueError("Icon integrity failed: " + "; ".join(integrity["errors"]))
    rows = []
    for metric in catalog["metrics"]:
        metric_id = metric["id"]
        row = measure(icon_dir / f"{metric_id}.png")
        row.update(id=metric_id, category=metric["category"], name=metric["name"])
        rows.append(row)
    assign_detail_candidates(rows)
    flags = Counter(flag for row in rows for flag in row["flags"])
    return {
        "count": len(rows),
        "flagged_count": sum(bool(row["flags"]) for row in rows),
        "flag_counts": dict(sorted(flags.items())),
        "detail_candidate_count": sum(row["detail_review_candidate"] for row in rows),
        "detail_unmeasurable_count": sum(
            row["detail"]["strong_edge_fraction"] is None for row in rows
        ),
        "detail_method": "interior_luma_neighbor_v1",
        "total_bytes": sum(row["bytes"] for row in rows),
        "potential_saving_bytes": sum(row["potential_saving_bytes"] for row in rows),
        "thresholds_are_review_hints": True,
        "items": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    catalog = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))
    report = design_report(catalog, ROOT / "assets" / "world-icons")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    content = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    args.output.write_text(content, encoding="utf-8")
    print(
        f"Icon design audit: {report['count']} checked; "
        f"{report['flagged_count']} framing candidates; "
        f"{report['potential_saving_bytes']:,} potential lossless bytes saved"
    )
    print("Framing flags:", json.dumps(report["flag_counts"], sort_keys=True))
    print(
        f"Icon detail review: {report['detail_candidate_count']} candidates; "
        f"{report['detail_unmeasurable_count']} insufficient interior samples"
    )


if __name__ == "__main__":
    main()
