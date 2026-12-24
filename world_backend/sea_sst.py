"""JMA Kii Channel area-mean SST minus official daily climatology."""

import argparse
import datetime as dt
import hashlib
import os

import collect as c
from sea_readback import readback
from sea_coverage_probe import NORMAL, TEMP, download, parse_anomalies

SOURCE = "jma_kii_sst"
DOC = "https://www.data.jma.go.jp/kaiyou/data/db/kaikyo/series/engan/engan511.html"
VERSION = "sea-sst-1"
LOCATION = {"id": "jma-sst-area:511", "name": "紀伊水道（海域511）", "kind": "region"}


def records(raw, normal, now, days):
    end = now.astimezone(c.JST).date() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=days - 1)
    rows = parse_anomalies(raw, normal, start, end)
    digest = hashlib.sha256(raw).hexdigest()
    normal_digest = hashlib.sha256(normal).hexdigest()
    c.DOC[SOURCE] = DOC
    c.ATTR[SOURCE] = "気象庁 日本沿岸域の海面水温情報"
    result = []
    for day, values in sorted(rows.items()):
        row = c.record(
            SOURCE,
            "SEA.16",
            dt.date.fromisoformat(day),
            "DERIVED",
            values["anomaly_c"],
            "℃",
            now,
            digest,
            TEMP,
            LOCATION,
            "海域平均の解析水温と公式平年値との差。実測ではない。",
            extra={
                **values,
                "formula": "SST minus daily climatology (1991–2020)",
                "normal_source_url": NORMAL,
                "normal_raw_hash": normal_digest,
                "reference_only": True,
                "source_quality_flag": values["flag"],
            },
        )
        row["adapter_version"] = VERSION
        result.append(row)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    parser.add_argument("--days", type=int, default=31)
    args = parser.parse_args()
    if not 1 <= args.days <= 31:
        parser.error("days must be 1–31")
    if args.mode == "collect" and os.getenv("WORLD_SEA_ENABLED") != "true":
        parser.error("WORLD_SEA_ENABLED required")
    now = dt.datetime.now(c.UTC)
    rows = records(download(TEMP), download(NORMAL), now, args.days)
    if not rows:
        raise ValueError("no valid SEA.16 values")
    for row in rows:
        print(row["metric_id"], row["local_date"], row["value_numeric"], row["canonical_unit"])
    if args.mode == "collect":
        accepted = 0
        error = None
        try:
            response = c.db_request("rpc/world500_ingest", {"p_rows": rows})
            accepted = int(response)
            print("DB readback verified", readback(rows))
        except Exception as exc:
            error = c.public_error_code(exc)
            raise
        finally:
            partial = len(rows) != args.days
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([SOURCE, c.iso(now), args.mode]),
                        "source_id": SOURCE,
                        "start_at": c.iso(now),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": "failed" if error else "partial" if partial else "success",
                        "accepted": accepted,
                        "error": error or ("incomplete daily coverage" if partial else None),
                        "adapter_version": VERSION,
                    }
                },
            )
        print("DB accepted", accepted)


if __name__ == "__main__":
    c.run_public_cli(main)
