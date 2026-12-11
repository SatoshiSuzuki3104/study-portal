"""Recover existing provider routes without enabling new write permissions.

Only the approved original adapters can write. The metadata audit is read-only
and distinguishes source-specific saved dates from provider validation.
"""

import datetime as dt
import importlib
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import collect as c

ROOT = Path(__file__).resolve().parent
TARGETS = {
    "516": ("wb_economy516", "wb_environment516", "wb_energy516", "wb_health516"),
    "518": (
        "wb_economy518",
        "wb_digital518",
        "wb_labor518",
        "wb_agriculture518",
        "wb_population518",
        "wb_health518",
        "wb_energy518",
    ),
    "519": (
        "wb_economy519",
        "wb_trade519",
        "wb_wealth519",
        "wb_urban519",
        "wb_biodiversity519",
        "wb_labor519",
        "wb_health519",
    ),
    "520": (
        "usgs_world520",
        "usgs_japan520",
        "treasury_nom520",
        "treasury_real520",
    ),
    "521": (
        "ecb_cross521",
        "solar_plasma521",
        "solar_mag521",
        "solar_daily521",
        "usgs_regions521",
        "treasury_spread521",
        "cpc_ao521",
        "cpc_aao521",
        "cpc_nao521",
        "cpc_pna521",
    ),
}


def resolve_mode(family, requested, env):
    if requested not in ("probe", "collect"):
        raise ValueError("invalid recovery mode")
    if requested == "collect" and env.get(f"WORLD_{family}_ENABLED") != "true":
        return "probe"
    return requested


def audit(source, ids, start, end):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    dates = {metric: set() for metric in ids}
    for offset in range(0, 20000, 500):
        params = {
            "select": "metric_id,local_date",
            "source_id": "eq." + source,
            "metric_id": "in.(" + ",".join(ids) + ")",
            "local_date": "gte." + str(start),
            "and": "(local_date.lte." + str(end) + ")",
            "order": "record_id.asc",
            "limit": 500,
            "offset": offset,
        }
        req = urllib.request.Request(
            root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params),
            headers=headers,
        )
        with c.OPENER.open(req, timeout=30) as response:
            rows = json.load(response)
        if not isinstance(rows, list):
            raise ValueError("invalid DB response")
        for row in rows:
            if row["metric_id"] in dates:
                dates[row["metric_id"]].add(row["local_date"])
        if len(rows) < 500:
            break
    else:
        raise ValueError("DB audit page cap reached; results incomplete")
    for metric, saved in dates.items():
        print("DB", source, metric, "dates", len(saved), "latest", max(saved, default="-"))
    covered = sum(bool(saved) for saved in dates.values())
    print("DB source coverage", source, covered, "/", len(ids))
    return dates


def main():
    family = os.environ["FAMILY"]
    source = os.environ["SOURCE"]
    if source not in TARGETS.get(family, ()):
        raise ValueError("unsupported recovery source")
    requested = os.environ["MODE"]
    mode = resolve_mode(family, requested, os.environ)
    if requested != mode:
        print("::warning::Existing write gate disabled; probing only")
    adapter = importlib.import_module("extra" + family)
    ids = sorted(adapter.ROUTES[source])
    annual = family in ("516", "518", "519")
    today = dt.datetime.now(c.JST).date()
    start = today - dt.timedelta(days=5480 if annual else 30)
    window = "periods" if annual else "days"
    quantity = "5" if annual else "31"
    result = subprocess.run(
        [
            sys.executable,
            str(ROOT / ("extra" + family + ".py")),
            "--source",
            source,
            "--mode",
            mode,
            "--" + window,
            quantity,
        ],
        check=False,
    )
    try:
        audit(source, ids, start, today)
    except Exception as exc:
        print("::error::DB metadata audit failed: " + type(exc).__name__)
        return 1
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
