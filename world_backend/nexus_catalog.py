"""Canonical metric metadata for Python and browser projections."""

import json
from pathlib import Path
import re

MASTER = Path(__file__).resolve().parents[1] / "world500_catalog.json"


def validate_catalog(data):
    groups, metrics = data["groups"], data["metrics"]
    index = {}
    for item in metrics:
        for field in ("id", "name", "category", "unit", "stage", "blocker"):
            if not isinstance(item.get(field), str):
                raise ValueError(f"Invalid metric field: {field}")
        mid = item["id"]
        if mid in index:
            raise ValueError(f"Duplicate metric ID: {mid}")
        if not re.fullmatch(r"[A-Z]+\.\d+", mid):
            raise ValueError(f"Invalid metric ID: {mid}")
        if item["category"] not in groups or not mid.startswith(item["category"] + "."):
            raise ValueError(f"Invalid metric category: {mid}")
        if not item["name"].strip() or type(item.get("supported")) is not bool:
            raise ValueError(f"Invalid metric metadata: {mid}")
        if item.get("period_type") not in (None, "month", "year"):
            raise ValueError(f"Invalid period type: {mid}")
        if not isinstance(item.get("candidate_source"), str) or not item["candidate_source"]:
            raise ValueError(f"Missing candidate source: {mid}")
        url = item.get("candidate_url")
        if not isinstance(url, str) or not url.startswith("https://"):
            raise ValueError(f"Invalid candidate URL: {mid}")
        index[mid] = item
    return index


def load_catalog(path=MASTER):
    data = json.loads(path.read_text(encoding="utf-8"))
    validate_catalog(data)
    return data


def validate_field_units(fields, index):
    """Check declared canonical units, not raw provider units."""
    for name, (mid, unit, *_rest) in fields.items():
        if mid not in index or index[mid]["unit"] != unit:
            raise ValueError(f"Adapter metric/unit mismatch: {name}: {mid}: {unit}")
