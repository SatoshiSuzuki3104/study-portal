"""Build a read-only provenance/readiness inventory for the 700-metric catalog.

This is a metadata inventory, not a data-value authenticity audit. It never
queries the production database, downloads provider data, or changes records.
"""

import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "world500_catalog.json"
LEDGER = ROOT / "world502_ledger.json"
QUALITY_RULES = ROOT / "world_backend" / "nexus_quality_rules.json"
OUTPUT_DIR = ROOT / "docs"
METRIC_COLUMNS = (
    "metric_id",
    "name",
    "category",
    "unit",
    "catalog_supported",
    "implementation_state",
    "inventory_state",
    "candidate_source",
    "routed_sources",
    "route_count",
    "data_kinds",
    "route_urls",
    "parser_versions",
    "adapter",
    "license",
    "validation",
    "connected",
    "saved",
    "display_verified",
    "operational",
    "quality_rule_review",
    "record_level_classification_scope",
    "blocker",
)
SOURCE_COLUMNS = (
    "source_id",
    "route_count",
    "unique_metric_count",
    "metric_ids",
    "data_kinds",
    "source_urls",
    "parser_versions",
    "adapters",
)


def _unique(values):
    return sorted({value for value in values if value})


def _join(values):
    return " | ".join(_unique(values))


def build_inventory(catalog, ledger, quality_rules):
    """Return metric rows, source rows, and a summary after strict ID checks."""
    metrics = catalog.get("metrics")
    if not isinstance(metrics, list) or not isinstance(ledger, list):
        raise ValueError("catalog.metrics and ledger must be arrays")

    catalog_ids = [item.get("id") for item in metrics]
    ledger_ids = [item.get("metric_id") for item in ledger]
    if len(catalog_ids) != len(set(catalog_ids)):
        raise ValueError("duplicate catalog metric IDs")
    if len(ledger_ids) != len(set(ledger_ids)):
        raise ValueError("duplicate ledger metric IDs")

    catalog_index = {item["id"]: item for item in metrics}
    ledger_index = {item["metric_id"]: item for item in ledger}
    missing_ledger = sorted(catalog_index.keys() - ledger_index.keys())
    extra_ledger = sorted(ledger_index.keys() - catalog_index.keys())
    if missing_ledger or extra_ledger:
        raise ValueError(
            "catalog/ledger ID mismatch: "
            f"missing_ledger={missing_ledger[:5]}, extra_ledger={extra_ledger[:5]}"
        )

    quality_metric_ids = {
        rule["metric_id"] for rule in quality_rules.get("rules", [])
    }
    metric_rows = []
    source_routes = defaultdict(list)
    state_counts = Counter()
    kind_route_counts = Counter()
    category_counts = defaultdict(Counter)
    candidate_sources = set()

    for metric_id in sorted(catalog_index):
        catalog_item = catalog_index[metric_id]
        ledger_item = ledger_index[metric_id]
        for catalog_field, ledger_field in (
            ("name", "name"),
            ("category", "category"),
            ("unit", "unit"),
            ("stage", "implementation_state"),
        ):
            if catalog_item.get(catalog_field) != ledger_item.get(ledger_field):
                raise ValueError(
                    f"{metric_id}: catalog/ledger mismatch for {catalog_field}"
                )

        routes = ledger_item.get("routes") or []
        if bool(catalog_item.get("supported")) != bool(routes):
            raise ValueError(f"{metric_id}: supported flag differs from route presence")

        candidate_source = catalog_item.get("candidate_source", "")
        if candidate_source:
            candidate_sources.add(candidate_source)

        if not routes:
            inventory_state = "NOT_IMPLEMENTED"
        elif (
            ledger_item.get("connected") is True
            and ledger_item.get("saved") is True
            and "本番取得・保存・再読込照合成功" in ledger_item.get("validation", "")
        ):
            inventory_state = "PERSISTED_READBACK_CONFIRMED_DISPLAY_UNVERIFIED"
        else:
            inventory_state = "ROUTE_CONFIGURED_UNVERIFIED"

        kinds = _unique(route.get("data_kind", "") for route in routes)
        sources = _unique(route.get("source_id", "") for route in routes)
        urls = _unique(route.get("source_url", "") for route in routes)
        versions = _unique(route.get("parser_version", "") for route in routes)
        adapters = _unique(
            [ledger_item.get("adapter", "")]
            + [route.get("adapter", "") for route in routes]
        )

        for route in routes:
            source_id = route.get("source_id")
            if not source_id:
                raise ValueError(f"{metric_id}: route has no source_id")
            source_routes[source_id].append((metric_id, route))
            kind_route_counts[route.get("data_kind", "UNSPECIFIED")] += 1

        classification_scope = (
            "SENTINEL_ONLY: UP.02 / 850 hPa temperature / "
            "16 stations / 09:00 and 21:00 JST"
            if metric_id == "UP.02"
            else "NOT_COVERED_BY_GENERIC_RECORD_CLASSIFIER"
        )

        row = {
            "metric_id": metric_id,
            "name": catalog_item.get("name", ""),
            "category": catalog_item.get("category", ""),
            "unit": catalog_item.get("unit", ""),
            "catalog_supported": bool(catalog_item.get("supported")),
            "implementation_state": ledger_item.get("implementation_state", ""),
            "inventory_state": inventory_state,
            "candidate_source": candidate_source,
            "routed_sources": _join(sources),
            "route_count": len(routes),
            "data_kinds": _join(kinds),
            "route_urls": _join(urls),
            "parser_versions": _join(versions),
            "adapter": _join(adapters),
            "license": ledger_item.get("license", ""),
            "validation": ledger_item.get("validation", ""),
            "connected": bool(ledger_item.get("connected")),
            "saved": bool(ledger_item.get("saved")),
            "display_verified": bool(ledger_item.get("display_verified")),
            "operational": bool(ledger_item.get("operational")),
            "quality_rule_review": metric_id in quality_metric_ids,
            "record_level_classification_scope": classification_scope,
            "blocker": ledger_item.get("blocker", ""),
        }
        metric_rows.append(row)
        state_counts[inventory_state] += 1
        category_counts[row["category"]][inventory_state] += 1

    source_rows = []
    for source_id, items in sorted(source_routes.items()):
        source_rows.append(
            {
                "source_id": source_id,
                "route_count": len(items),
                "unique_metric_count": len({metric_id for metric_id, _ in items}),
                "metric_ids": _join(metric_id for metric_id, _ in items),
                "data_kinds": _join(route.get("data_kind", "") for _, route in items),
                "source_urls": _join(route.get("source_url", "") for _, route in items),
                "parser_versions": _join(route.get("parser_version", "") for _, route in items),
                "adapters": _join(
                    ledger_index[metric_id].get("adapter", "") for metric_id, _ in items
                ),
            }
        )

    total_routes = sum(row["route_count"] for row in metric_rows)
    quality_rule_ids = sorted(quality_metric_ids)
    summary = {
        "metric_count": len(metric_rows),
        "unique_metric_ids": len(catalog_ids),
        "route_count": total_routes,
        "unique_route_source_count": len(source_rows),
        "candidate_source_count": len(candidate_sources),
        "candidate_sources_without_routes": sorted(candidate_sources - set(source_routes)),
        "route_sources_not_primary_candidates": sorted(set(source_routes) - candidate_sources),
        "inventory_state_counts": dict(sorted(state_counts.items())),
        "route_data_kind_counts": dict(sorted(kind_route_counts.items())),
        "category_state_counts": {
            category: dict(sorted(counts.items()))
            for category, counts in sorted(category_counts.items())
        },
        "source_count": len(source_rows),
        "quality_rule_count": len(quality_rule_ids),
        "quality_rule_metric_ids": quality_rule_ids,
        "record_level_classification_coverage": {
            "UP.02": "dedicated high-altitude sentinel only",
            "other_metrics": "not covered by a generic per-record classifier",
        },
        "scope_warning": (
            "Metadata/readiness inventory only. It does not verify source values, "
            "publication deadlines, DB completeness, display, or operational freshness."
        ),
    }
    return metric_rows, source_rows, summary


def write_csv(path, rows, columns):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def load_inputs():
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    ledger = json.loads(LEDGER.read_text(encoding="utf-8"))
    quality_rules = json.loads(QUALITY_RULES.read_text(encoding="utf-8"))
    return catalog, ledger, quality_rules


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="write the two inventory CSV files")
    args = parser.parse_args()
    metric_rows, source_rows, summary = build_inventory(*load_inputs())
    if args.write:
        write_csv(OUTPUT_DIR / "NEXUS_700_metric_inventory.csv", metric_rows, METRIC_COLUMNS)
        write_csv(OUTPUT_DIR / "NEXUS_134_source_inventory.csv", source_rows, SOURCE_COLUMNS)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
