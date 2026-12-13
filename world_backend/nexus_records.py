"""Build the stable observation record contract without network or database access."""

from nexus_core import iso, sha, span


def build_record(
    source,
    metric,
    day,
    kind,
    value,
    unit,
    now,
    raw_hash,
    url,
    location,
    quality,
    *,
    snapshot="",
    coverage=None,
    extra=None,
    raw=None,
    docs_url,
    attribution,
    adapter_version,
):
    start, end = span(day)
    payload = {
        "metric_id": metric,
        "source_id": source,
        "dataset_id": source,
        "location_id": location["id"],
        "local_date": day.isoformat(),
        "data_type": kind,
        "valid_from": iso(start),
        "valid_to": iso(end),
        "value_numeric": value if isinstance(value, (int, float)) else None,
        "value_text": value if isinstance(value, str) else None,
        "raw_value": value if raw is None else raw,
        "canonical_unit": unit,
        "raw_unit": (extra or {}).get("raw_unit", unit),
        "issued_at": None,
        "model_run_at": None,
        "fetched_at": iso(now),
        "status": {
            "FCST": "FORECAST",
            "CALC": "CALCULATED",
            "ANALYSIS": "REANALYSIS",
            "DERIVED": "DERIVED",
            "OBS": "OBS_PROVISIONAL",
        }[kind],
        "quality_flag": quality,
        "coverage": coverage,
        "source_url": url,
        "docs_url": docs_url,
        "attribution": attribution,
        "raw_hash": raw_hash,
        "adapter_version": adapter_version,
        "snapshot_id": snapshot or None,
        "location": location,
        "extra": extra or {},
    }
    payload["record_id"] = sha([source, metric, location["id"], day.isoformat(), kind, snapshot])
    return payload
