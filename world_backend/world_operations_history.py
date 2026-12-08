"""Compare read-only operation snapshots; never infer observation authenticity."""

import argparse
from collections import Counter
import datetime as dt
import json
from pathlib import Path

from nexus_core import JST

KNOWN = {"success", "partial", "failed", "no_log"}
WORSE = {
    "success": {"partial", "failed", "no_log"},
    "partial": {"failed", "no_log"},
    "failed": {"no_log"},
}


def checked_at(report):
    value = dt.datetime.fromisoformat(report["checked_at"])
    if value.tzinfo is None:
        raise ValueError("audit timestamp has no timezone")
    return value


def index(rows, key):
    result = {row[key]: row for row in rows}
    if len(result) != len(rows):
        raise ValueError("duplicate audit IDs")
    return result


def source_state(source):
    return source["status"]


def metric_state(metric, sources):
    states = [source_state(sources[source]) for source in metric["routes"]]
    if not states:
        return "unrouted"
    if "success" in states:
        return "source_success"
    if any(state not in KNOWN for state in states):
        return "unconfirmed"
    return "all_routes_need_review"


def compare(previous, current):
    old = index(previous["sources"], "source_id")
    new = index(current["sources"], "source_id")
    changes = {"degraded": [], "recovered": [], "unconfirmed": []}
    for source in sorted(old.keys() & new.keys()):
        before, after = source_state(old[source]), source_state(new[source])
        change = {"source_id": source, "before": before, "after": after}
        if after not in KNOWN or before not in KNOWN:
            changes["unconfirmed"].append(change)
        elif after in WORSE.get(before, set()):
            changes["degraded"].append(change)
        elif after == "success" and before != "success":
            changes["recovered"].append(change)
    old_metrics = index(previous["metrics"], "metric_id")
    new_metrics = index(current["metrics"], "metric_id")
    affected, changed_routes, unconfirmed = [], [], []
    for mid in sorted(old_metrics.keys() & new_metrics.keys()):
        before, after = old_metrics[mid], new_metrics[mid]
        if set(before["routes"]) != set(after["routes"]):
            changed_routes.append(mid)
            continue
        prior_state = metric_state(before, old)
        next_state = metric_state(after, new)
        if prior_state == "source_success" and next_state == "all_routes_need_review":
            affected.append(mid)
        elif prior_state == "source_success" and next_state == "unconfirmed":
            unconfirmed.append(mid)
    return {
        **changes,
        "new_source_ids": sorted(new.keys() - old.keys()),
        "removed_source_ids": sorted(old.keys() - new.keys()),
        "new_metric_ids": sorted(new_metrics.keys() - old_metrics.keys()),
        "removed_metric_ids": sorted(old_metrics.keys() - new_metrics.keys()),
        "changed_route_metric_ids": changed_routes,
        "new_all_routes_need_review": affected,
        "unconfirmed_metric_ids": unconfirmed,
    }


def daily_summary(report):
    sources = index(report["sources"], "source_id")
    metrics = index(report["metrics"], "metric_id")
    now = checked_at(report)
    return {
        "day_jst": now.astimezone(JST).date().isoformat(),
        "checked_at": now.isoformat(),
        "source_counts": dict(Counter(source_state(row) for row in sources.values())),
        "metric_log_counts": dict(
            Counter(metric_state(row, sources) for row in metrics.values())
        ),
    }


def history(current, previous=None, prior_days=()):
    now = checked_at(current)
    summary = daily_summary(current)
    comparison = None
    if previous is not None:
        if checked_at(previous) >= now:
            raise ValueError("baseline must precede current snapshot")
        comparison = compare(previous, current)
    days = {}
    for row in prior_days:
        when = checked_at(row)
        day = when.astimezone(JST).date().isoformat()
        if row["day_jst"] != day or when >= now:
            raise ValueError("invalid history timestamp")
        if day not in days or when > checked_at(days[day]):
            days[day] = row
    if previous is not None:
        prior = daily_summary(previous)
        day = prior["day_jst"]
        if day not in days or checked_at(prior) > checked_at(days[day]):
            days[day] = prior
    days[summary["day_jst"]] = summary
    cutoff = now.astimezone(JST).date() - dt.timedelta(days=89)
    return {
        "scope": "collector log changes only; not proof of metric availability or authenticity",
        "baseline_checked_at": previous["checked_at"] if previous is not None else None,
        "days": [row for day, row in sorted(days.items()) if day >= cutoff.isoformat()],
        "comparison": comparison,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--current", type=Path, required=True)
    parser.add_argument("--previous", type=Path)
    parser.add_argument("--prior-history", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    current = json.loads(args.current.read_text(encoding="utf-8"))
    previous = None
    if args.previous and args.previous.is_file():
        previous = json.loads(args.previous.read_text(encoding="utf-8"))
    days = []
    if args.prior_history and args.prior_history.is_file():
        prior = json.loads(args.prior_history.read_text(encoding="utf-8"))
        days = prior["days"]
    result = history(current, previous, days)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("daily snapshots:", len(result["days"]))
    changes = result["comparison"]
    if changes is None:
        print("No previous audit snapshot; baseline initialized.")
        return
    for key, value in changes.items():
        print(key, json.dumps(value, ensure_ascii=False))
    if changes["degraded"] or changes["new_all_routes_need_review"]:
        print("::warning::Collector log regression candidates found; inspect audit history.")


if __name__ == "__main__":
    main()
