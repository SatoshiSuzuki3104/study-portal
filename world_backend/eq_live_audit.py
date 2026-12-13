"""Live provider validation and readback for the approved JMA EQ routes."""

import datetime as dt
import json
import os
import re
import urllib.parse
import urllib.request

import collect as c
import extra509 as e


SOURCES = (
    "jma_longperiod509",
    "jma_disaster509",
    "jma_volcano509",
    "jma_volcano_level509",
)


def readback(rows):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    expected = {row["record_id"]: row for row in rows}
    fields = (
        "metric_id",
        "local_date",
        "source_id",
        "data_type",
        "location_id",
        "canonical_unit",
        "value_numeric",
        "value_text",
    )
    for offset in range(0, len(rows), 25):
        batch = rows[offset : offset + 25]
        params = {
            "select": "record_id,payload",
            "record_id": "in.(" + ",".join(row["record_id"] for row in batch) + ")",
        }
        request = urllib.request.Request(
            root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params),
            headers=headers,
        )
        with c.OPENER.open(request, timeout=30) as response:
            stored = json.load(response)
        if not isinstance(stored, list) or len(stored) != len(batch):
            raise ValueError("DB readback count mismatch")
        for item in stored:
            record_id = item["record_id"]
            payload = item["payload"]
            original = expected[record_id]
            if any(payload.get(field) != original.get(field) for field in fields):
                raise ValueError("DB readback value or metadata mismatch")
    print("DB readback matched", len(rows), "records")


def collect(source, now, write):
    accepted = 0
    error = None
    try:
        e.install()
        rows = e.run(source, now, 30)
        covered = {row["metric_id"] for row in rows}
        wanted = set(e.ROUTES[source])
        if not covered <= wanted or (source != "jma_disaster509" and covered != wanted):
            raise ValueError("unexpected metric coverage")
        if len({row["record_id"] for row in rows}) != len(rows):
            raise ValueError("duplicate record IDs")
        print("Live provider", source, "records", len(rows), "metrics", sorted(covered))
        for metric in sorted(wanted):
            matching = [row for row in rows if row["metric_id"] == metric]
            if not matching:
                print(metric, "no retained report; no data invented")
                continue
            latest = max(matching, key=lambda row: row["local_date"])
            value = latest["value_numeric"]
            if value is None:
                value = latest["value_text"]
            print(metric, "latest", latest["local_date"], value, latest["canonical_unit"])
        if write:
            for offset in range(0, len(rows), 100):
                batch = rows[offset : offset + 100]
                c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += len(batch)
            readback(rows)
        else:
            print("Read-only live probe; no DB writes")
    except Exception as exc:
        # Only the exception type is logged publicly, never credentials or response bodies.
        error = type(exc).__name__
        raise
    finally:
        if write:
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([source, c.iso(now), "eq_live_audit"]),
                        "source_id": source,
                        "start_at": c.iso(now),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": "failed" if error else "success",
                        "accepted": accepted,
                        "error": error,
                        "adapter_version": e.VERSION,
                    },
                },
            )


def main():
    source = os.environ["SOURCE"]
    if source not in SOURCES:
        raise ValueError("unknown EQ source")
    write = os.environ.get("MODE") == "collect" and os.environ.get("WORLD_509_ENABLED") == "true"
    collect(source, dt.datetime.now(c.UTC), write)


if __name__ == "__main__":
    main()
