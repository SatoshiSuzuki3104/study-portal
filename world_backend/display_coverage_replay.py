"""Compare saved-coverage artifacts offline. A latest row never proves full history."""

import argparse
from collections import Counter
from datetime import date
import json
from pathlib import Path

from nexus_catalog import load_catalog, validate_catalog


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def display_catalog():
    master = validate_catalog(load_catalog())
    parameters = read(Path(__file__).with_name("osaka_air_catalog.json"))["parameters"]
    extra = {}
    for spec in parameters.values():
        for mid in spec["metrics"]:
            if mid in master:
                continue
            if mid in extra:
                raise ValueError("duplicate adapter metric")
            extra[mid] = {"name": spec["label"], "unit": spec["unit"]}
    return master, extra


def verified_rows(section, expected, cutoff):
    rows = {row["metric_id"]: row for row in section["metrics"]}
    if len(rows) != len(section["metrics"]) or rows.keys() != expected.keys():
        raise ValueError("duplicate or unmatched metric IDs")
    counts = Counter(row["status"] for row in rows.values())
    if section["metric_count"] != len(rows) or dict(counts) != section["status_counts"]:
        raise ValueError("inconsistent audit totals")
    for row in rows.values():
        record = row["latest_record"]
        if row["status"] == "record_present":
            if not record or date.fromisoformat(record["local_date"]) > cutoff:
                raise ValueError("invalid latest date")
            if not record["source_id"] or not record["data_type"]:
                raise ValueError("incomplete latest identity")
        elif row["status"] not in {"query_error", "no_record_as_of"} or record is not None:
            raise ValueError("inconsistent record status")
    return rows


def snapshot(report, master, extra):
    cutoff = date.fromisoformat(report["as_of_date"])
    rows = verified_rows(report, master, cutoff)
    if "runtime_supplement" in report:
        rows.update(verified_rows(report["runtime_supplement"], extra, cutoff))
        counts = Counter(row["status"] for row in rows.values())
        if report["display_metric_count"] != len(rows) or report["display_status_counts"] != dict(
            counts
        ):
            raise ValueError("inconsistent display totals")
    else:
        for mid in extra:
            rows[mid] = {"status": "not_audited", "latest_record": None}
    return cutoff, rows


def change(before, after):
    states = before["status"], after["status"]
    if any(state in {"query_error", "not_audited"} for state in states):
        return "unknown"
    if states[0] != states[1]:
        return "presence_review" if states[0] == "record_present" else "newly_present"
    if states[0] == "no_record_as_of":
        return "still_absent"
    a, b = before["latest_record"], after["latest_record"]
    if any(a[key] != b[key] for key in ("source_id", "data_type")):
        return "different_source_or_kind"
    old, new = (date.fromisoformat(row["local_date"]) for row in (a, b))
    if new < old:
        return "latest_date_regressed"
    return "latest_date_advanced" if new > old else "latest_date_unchanged"


def compare(previous, current):
    master, extra = display_catalog()
    start, old = snapshot(previous, master, extra)
    end, new = snapshot(current, master, extra)
    if end <= start:
        raise ValueError("cutoffs must increase")
    metrics = []
    for mid, spec in (master | extra).items():
        row = new[mid]
        metrics.append(
            {
                "metric_id": mid,
                "catalog_unit": spec["unit"],
                "scope": "master" if mid in master else "supplement",
                "status": row["status"],
                "previous_latest": old[mid]["latest_record"],
                "latest": row["latest_record"],
                "change": change(old[mid], row),
                "freshness": row.get("saved_freshness"),
                "period": row.get("period_assessment"),
            }
        )
    return {
        "scope": "latest metadata only; not series continuity, deletion, numeric validity or freshness proof",
        "from": start.isoformat(),
        "to": end.isoformat(),
        "master_count": len(master),
        "display_metric_count": len(metrics),
        "display_status_counts": dict(Counter(m["status"] for m in metrics)),
        "change_counts": dict(Counter(m["change"] for m in metrics)),
        "missing_reason_counts": dict(
            Counter(
                (m["freshness"] or {}).get("availability_reason", "unknown")
                for m in metrics
                if m["status"] == "no_record_as_of"
            )
        ),
        "metrics": metrics,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("previous", type=Path)
    parser.add_argument("current", type=Path)
    args = parser.parse_args()
    print(
        json.dumps(compare(read(args.previous), read(args.current)), ensure_ascii=False, indent=2)
    )
