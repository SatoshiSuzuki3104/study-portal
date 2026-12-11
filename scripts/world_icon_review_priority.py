"""Build a review queue from current icon audits; never modify production images."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory

STYLE_FAMILIES = {
    "mean_saturation": "palette",
    "blue_fraction": "palette",
    "interior_contrast": "detail",
    "visual_coverage": "framing",
    "center_offset": "framing",
}
FRAMING_FLAGS = {"faint_only", "near_edge", "small_motif", "off_center", "low_coverage"}


def index_rows(rows):
    indexed = {}
    for row in rows:
        metric_id = row["id"]
        if metric_id in indexed:
            raise ValueError(f"Duplicate metric ID: {metric_id}")
        indexed[metric_id] = row
    return indexed


def build_queue(design, style, review):
    """Inputs must come from one immutable snapshot, as enforced by run_audits."""
    designs = index_rows(design["items"])
    styles = index_rows(style["items"])
    reviews = index_rows(review)
    if not designs.keys() == styles.keys() == reviews.keys():
        raise ValueError("Audit inventories differ")
    if design["count"] != len(designs) or style["count"] != len(styles):
        raise ValueError("Audit count mismatch")
    rows = []
    for metric_id, row in reviews.items():
        d = designs[metric_id]
        s = styles[metric_id]
        if s["sha256"] != row["sha256"] or d["bytes"] != row["bytes"]:
            raise ValueError(f"Audit revision mismatch: {metric_id}")
        if d["category"] != row["category"] or s["category"] != metric_id.split(".")[0]:
            raise ValueError(f"Audit category mismatch: {metric_id}")
        families = set()
        reasons = []
        if d["alpha_review_candidate"]:
            families.add("transparency")
            reasons.append("design:enclosed_alpha")
        if d["detail_review_candidate"]:
            families.add("detail")
            reasons.append("design:low_detail")
        for flag in sorted(set(d["flags"])):
            if flag not in FRAMING_FLAGS:
                raise ValueError(f"Unknown framing flag: {flag}")
            families.add("framing")
            reasons.append(f"design:{flag}")
        for flag in sorted(set(s["review_reasons"])):
            if flag not in STYLE_FAMILIES:
                raise ValueError(f"Unknown style flag: {flag}")
            families.add(STYLE_FAMILIES[flag])
            reasons.append(f"style:{flag}")
        if any(row[key] not in {"pending", "pass", "revise"} for key in ("semantic", "design")):
            raise ValueError(f"Invalid manual review state: {metric_id}")
        manual_revise = "revise" in (row["semantic"], row["design"])
        manual_pending = "pending" in (row["semantic"], row["design"])
        if manual_revise:
            priority = 1
        elif not manual_pending:
            priority = 4
        elif len(families) >= 2:
            priority = 2
        elif families:
            priority = 3
        else:
            priority = 4
        rows.append(
            {
                **row,
                "priority": priority,
                "manual_revise": manual_revise,
                "family_count": len(families),
                "families": sorted(families),
                "reasons": reasons,
                "potential_saving_bytes": d["potential_saving_bytes"],
            }
        )
    rows.sort(key=lambda row: (row["priority"], -row["family_count"], row["id"]))
    return {
        "count": len(rows),
        "priority_counts": dict(sorted(Counter(str(row["priority"]) for row in rows).items())),
        "candidate_count": sum(bool(row["families"]) for row in rows),
        "family_counts": dict(
            sorted(Counter(family for row in rows for family in row["families"]).items())
        ),
        "review_only": True,
        "items": rows,
    }


def snapshot_hash(directory):
    return {
        path.name: hashlib.sha256(path.read_bytes()).hexdigest()
        for path in directory.iterdir()
        if path.suffix.lower() == ".png"
    }


def run_audits(catalog, source, prior=None):
    # Import only for actual runs, so queue logic tests can run before upstream integration.
    from check_world_icons import ID_PATTERN, audit
    from world_icon_design_audit import design_report
    from world_icon_review import build_rows, read_prior
    from world_icon_style_audit import report as style_report

    ids = [item["id"] for item in catalog["metrics"]]
    if len(set(ids)) != len(ids) or any(not ID_PATTERN.fullmatch(item) for item in ids):
        raise ValueError("Invalid catalog IDs")
    with TemporaryDirectory() as temporary:
        snapshot = Path(temporary)
        initial = snapshot_hash(source)
        expected = {f"{item}.png" for item in ids}
        if set(initial) != expected:
            raise ValueError("Source inventory differs from catalog")
        for name in sorted(expected):
            path = source / name
            if path.is_symlink() or not path.is_file():
                raise ValueError(f"Not a regular source file: {name}")
            data = path.read_bytes()
            if hashlib.sha256(data).hexdigest() != initial[name]:
                raise ValueError(f"Source changed during snapshot: {name}")
            (snapshot / name).write_bytes(data)
        integrity = audit(catalog, snapshot)
        if integrity["errors"]:
            raise ValueError("Icon integrity failed: " + "; ".join(integrity["errors"]))
        result = build_queue(
            design_report(catalog, snapshot),
            style_report(snapshot),
            build_rows(catalog, snapshot, read_prior(prior)),
        )
        if snapshot_hash(snapshot) != initial or snapshot_hash(source) != initial:
            raise ValueError("Artwork changed during audit")
        result["integrity"] = integrity
        return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, required=True)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--prior-review", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.source.resolve() in args.output.resolve().parents:
        parser.error("Output must be outside the source directory")
    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    result = run_audits(catalog, args.source, args.prior_review)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("x", encoding="utf-8") as stream:
        json.dump(result, stream, ensure_ascii=False, indent=2)
    print(f"Review queue: {result['count']} icons; {result['candidate_count']} flagged")


if __name__ == "__main__":
    main()
