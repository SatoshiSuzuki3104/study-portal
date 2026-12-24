"""Collect real-time NOAA GloTEC analysis at a fixed representative grid point."""

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import urllib.parse
import urllib.request

import collect as c
from nexus_core import JST, UTC, iso, number, sha
from nexus_records import build_record

BASE = "https://services.swpc.noaa.gov/products/glotec/"
DIRECTORY = BASE + "geojson_2d_urt/"
DOC = "https://www.spaceweather.gov/products/glotec"
NAME = re.compile(r"glotec_icao_\d{8}T\d{6}Z\.geojson")
SOURCE = "noaa_glotec"
VERSION = "glotec-1"
LOCATION = {
    "id": "glotec:33.75,137.5",
    "name": "大阪周辺代表格子（33.75°N, 137.5°E）",
    "kind": "grid",
    "lat": 33.75,
    "lon": 137.5,
    "timezone": "Asia/Tokyo",
}


def fetch(url):
    if url != DIRECTORY and not (
        url.startswith(DIRECTORY) and NAME.fullmatch(url[len(DIRECTORY) :])
    ):
        raise ValueError("Unexpected source")
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS GloTEC"})
    with c.OPENER.open(request, timeout=30) as response:
        raw = response.read(12_000_001)
        if response.status != 200 or len(raw) > 12_000_000 or not raw:
            raise ValueError("Invalid NOAA response")
        return raw


def parse(raw, name, now):
    if not NAME.fullmatch(name):
        raise ValueError("Invalid GloTEC filename")
    stamp = dt.datetime.strptime(name, "glotec_icao_%Y%m%dT%H%M%SZ.geojson").replace(tzinfo=UTC)
    if stamp > now:
        raise ValueError("Future analysis")
    data = json.loads(raw)
    tag = dt.datetime.fromisoformat(data["time_tag"].replace("Z", "+00:00"))
    if tag.tzinfo is None:
        tag = tag.replace(tzinfo=UTC)
    if tag != stamp or data.get("type") != "FeatureCollection":
        raise ValueError("Timestamp or format mismatch")
    features = data.get("features", [])
    if len(features) != 5184:
        raise ValueError("Unexpected global grid size")
    matches = [
        item
        for item in features
        if item.get("geometry", {}).get("type") == "Point"
        and item["geometry"].get("coordinates") == [LOCATION["lon"], LOCATION["lat"]]
    ]
    if len(matches) != 1:
        raise ValueError("Missing or duplicate representative grid")
    properties = matches[0]["properties"]
    value, flag = properties.get("tec"), properties.get("quality_flag")
    if not number(value, 0, 1000) or type(flag) is not int or not 0 <= flag <= 5:
        raise ValueError("Invalid TEC or quality flag")
    row = build_record(
        SOURCE,
        "SW.20",
        stamp.astimezone(JST).date(),
        "ANALYSIS",
        value,
        "TECU",
        now,
        hashlib.sha256(raw).hexdigest(),
        DIRECTORY + name,
        LOCATION,
        "GNSS同化解析・瞬時値・直接実測ではない",
        docs_url=DOC,
        attribution="NOAA SWPC GloTEC",
        adapter_version=VERSION,
        extra={
            "aggregation": "latest published snapshot, not daily mean",
            "date_basis": "JST",
            "quality_flag": flag,
            "quality_note": "0 means no F-region observations in local profile",
            "source_variable": "tec",
            "grid_resolution_deg": [2.5, 5],
            "analysis_time_utc": iso(stamp),
        },
        raw=value,
    )
    row["valid_from"] = row["valid_to"] = iso(stamp)
    return row


def read_back(row):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("Server configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    query = urllib.parse.urlencode(
        {"record_id": "eq." + row["record_id"], "select": "metric_id,data_type,payload"}
    )
    req = urllib.request.Request(root + "/rest/v1/world500_records?" + query, headers=headers)
    with c.OPENER.open(req, timeout=30) as response:
        records = json.load(response)
    if len(records) != 1 or records[0]["data_type"] != "ANALYSIS":
        raise ValueError("TEC read-back failed")
    saved = records[0]["payload"]
    for field in ("metric_id", "value_numeric", "valid_from", "source_url", "canonical_unit"):
        if saved.get(field) != row[field]:
            raise ValueError("TEC read-back mismatch: " + field)
    print("Confirmed DB read-back:", row["metric_id"], row["local_date"], row["value_numeric"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["probe", "collect"], default="probe")
    args = parser.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_521_ENABLED") != "true":
        parser.error("WORLD_521_ENABLED=true required")
    listing = fetch(DIRECTORY).decode("utf-8")
    names = sorted(set(NAME.findall(listing)))
    if not names:
        raise ValueError("No NOAA GloTEC files in directory")
    name = names[-1]
    raw = fetch(DIRECTORY + name)
    now = dt.datetime.now(UTC)
    row = parse(raw, name, now)
    if now - dt.datetime.fromisoformat(row["valid_from"]) > dt.timedelta(hours=3):
        raise ValueError("Stale GloTEC product")
    print("Validated GloTEC:", row["valid_from"], row["value_numeric"], "TECU")
    print("Quality flag:", row["extra"]["quality_flag"], "source:", row["source_url"])
    if args.mode == "collect":
        accepted = json.loads(c.db_request("rpc/world500_ingest", {"p_rows": [row]}))
        read_back(row)
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": sha([SOURCE, iso(now)]),
                    "source_id": SOURCE,
                    "start_at": iso(now),
                    "end_at": iso(dt.datetime.now(UTC)),
                    "status": "success",
                    "accepted": accepted,
                    "error": None,
                    "adapter_version": VERSION,
                }
            },
        )


if __name__ == "__main__":
    c.run_public_cli(main)
