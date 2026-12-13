"""Read-only quality audit. No network or database writes."""

import argparse
from collections import Counter
import json
import math
from pathlib import Path

from nexus_catalog import load_catalog, validate_catalog

RULES = Path(__file__).with_name("nexus_quality_rules.json")
DATA_TYPES = {"OBS", "FCST", "ANALYSIS", "CALC", "DERIVED"}
ORIGINS = {"derived", "estimate", "derived_from_estimate"}


def load_rules(index):
    data = json.loads(RULES.read_text(encoding="utf-8"))
    if data["version"] != 1:
        raise ValueError("Unknown quality rule version")
    rules = {}
    for rule in data["rules"]:
        key = rule["metric_id"], rule["source_id"]
        if key in rules or key[0] not in index or not key[1]:
            raise ValueError(f"Invalid quality rule: {key}")
        if rule["origin"] not in ORIGINS or rule["legacy_type"] != "OBS":
            raise ValueError(f"Invalid origin policy: {key}")
        if rule["proposed_storage_type"] not in DATA_TYPES - {"OBS"}:
            raise ValueError(f"Invalid proposed type: {key}")
        if not rule["formula"] or not rule["evidence_file"] or not rule["evidence_symbol"]:
            raise ValueError(f"Missing classification evidence: {key}")
        rules[key] = rule
    return rules


def audit_row(row, index, rules):
    issues = []
    payload = row.get("payload")
    if not isinstance(payload, dict):
        return {"issues": ["missing_payload"], "classification": "unreviewed"}
    for key in ("record_id", "metric_id", "source_id", "data_type", "local_date", "location_id"):
        if not row.get(key) or row.get(key) != payload.get(key):
            issues.append(f"identity_mismatch:{key}")
    metric = payload.get("metric_id")
    source = payload.get("source_id")
    kind = payload.get("data_type")
    if not isinstance(metric, str) or metric not in index:
        issues.append("unknown_metric")
    elif payload.get("canonical_unit") != index[metric]["unit"]:
        issues.append("canonical_unit_mismatch")
    if not isinstance(kind, str) or kind not in DATA_TYPES:
        issues.append("unknown_data_type")
    numeric = payload.get("value_numeric")
    textual = payload.get("value_text")
    if numeric is not None:
        if type(numeric) not in (int, float) or not math.isfinite(numeric):
            issues.append("invalid_numeric")
        if textual is not None:
            issues.append("ambiguous_value")
    elif not isinstance(textual, str) or not textual.strip():
        issues.append("missing_value")
    for field in ("source_url", "fetched_at", "valid_from", "valid_to", "raw_hash"):
        if not payload.get(field):
            issues.append(f"missing_provenance:{field}")
    rule = None
    if isinstance(metric, str) and isinstance(source, str):
        rule = rules.get((metric, source))
    classification = "unreviewed"
    if rule:
        classification = rule["origin"]
        if kind == "OBS" or row.get("data_type") == "OBS":
            issues.append("known_non_observation_labeled_obs")
    return {"issues": issues, "classification": classification}


def audit_rows(rows, index, rules):
    issues = Counter()
    classifications = Counter()
    findings = []
    for row in rows:
        result = audit_row(row, index, rules)
        classifications[result["classification"]] += 1
        issues.update(result["issues"])
        if result["issues"]:
            findings.append({"record_id": row.get("record_id"), **result})
    return {
        "rows_examined": len(rows),
        "issue_counts": dict(issues),
        "classification_counts": dict(classifications),
        "findings": findings,
        "original_source_verified": False,
        "scope": "supplied rows only; no claim of authenticity or dataset completeness",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="JSON array of world500_records rows")
    args = parser.parse_args()
    rows = json.loads(args.export.read_text(encoding="utf-8"))
    if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
        parser.error("Expected a JSON array of database rows")
    index = validate_catalog(load_catalog())
    report = audit_rows(rows, index, load_rules(index))
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
