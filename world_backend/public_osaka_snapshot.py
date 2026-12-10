"""Export only public JMA Osaka completed-day observations, without a database."""

import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import tempfile

import jma_osaka_daily as daily

LAYOUTS = ("main", "detail")
# Schema v1 remains fixed when the shared collector gains additional metrics.
PILOT_V1 = frozenset(
    "WX.03 WX.07 WX.08 WX.11 WX.12 WX.13 WX.15 WX.16 WX.17 "
    "WX.19 WX.20 WX.22 WX.23 WX.24 WX.44 WX.45 WX.55 WX.58".split()
)
LICENSE_URL = "https://www.jma.go.jp/jma/kishou/info/coment.html"


def snapshot(day, now, fetch=daily.download):
    if day >= now.astimezone(daily.c.JST).date():
        raise ValueError("completed local day required")
    rows = []
    for layout in LAYOUTS:
        url = daily.source_url(day, layout)
        raw = fetch(url)
        batch = daily.parse(raw, day, now, layout)
        daily.verify_completeness(layout, batch)
        rows.extend(batch)
    rows = [row for row in rows if row["metric_id"] in PILOT_V1]
    ids = {row["record_id"] for row in rows}
    if (
        len(ids) != len(rows)
        or len(rows) != len(PILOT_V1)
        or {row["metric_id"] for row in rows} != PILOT_V1
    ):
        raise ValueError("unexpected record coverage")
    for row in rows:
        if (
            row["source_id"] != daily.SOURCE
            or row["location_id"] != daily.LOC["id"]
            or row["local_date"] != day.isoformat()
            or row["data_type"] not in {"OBS", "DERIVED"}
        ):
            raise ValueError("unexpected public record")
    return {
        "schema_version": 1,
        "source_id": daily.SOURCE,
        "local_date": day.isoformat(),
        "fetched_at": daily.c.iso(now),
        "license_url": LICENSE_URL,
        "attribution": "気象庁 過去の気象データ検索を加工",
        "scope": "JMA Osaka daily main and detail tables only",
        "records": sorted(rows, key=lambda row: row["metric_id"]),
    }


def encode(data):
    return (
        json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n"
    ).encode()


def write_snapshot(path, data):
    raw = encode(data)
    if len(raw) > 100_000:
        raise ValueError("snapshot exceeds 100 KB limit")
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(raw)
            stream.close()
            if temporary.read_bytes() != raw:
                raise ValueError("file verification failed")
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)
    return {
        "records": len(data["records"]),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if any(os.environ.get(key) for key in ("WORLD_SUPABASE_URL", "WORLD_SUPABASE_SECRET")):
        parser.error("database configuration must not be present")
    now = dt.datetime.now(daily.c.UTC)
    day = args.date or now.astimezone(daily.c.JST).date() - dt.timedelta(days=1)
    data = snapshot(day, now)
    print(json.dumps(write_snapshot(args.output, data), sort_keys=True))


if __name__ == "__main__":
    main()
