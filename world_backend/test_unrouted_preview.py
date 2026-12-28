"""Synthetic extracts. No source values, permissions or operational coverage implied."""

import datetime as dt
import hashlib
import json
import sqlite3
from contextlib import closing
import unittest

from jihs_weekly_probe import DISEASES, source_url
from nexus_catalog import load_catalog, validate_catalog
from nexus_core import UTC
from nexus_records import build_record
from nexus_readback import verify_saved_rows
from test_jihs_weekly_probe import synthetic_table, validate
from unrouted_preview import DIMENSIONS, review

INDEX = validate_catalog(load_catalog())
NOW = dt.datetime(2026, 12, 27, tzinfo=UTC)


def extract(mid):
    unit = DIMENSIONS[mid] or "%"
    row = dict(
        id=mid,
        unit=unit,
        area="test",
        definition="synthetic",
        date="2026-12-01",
        to="2026-12-02T00:00:00Z",
        issued="2026-12-02T04:00:00Z",
        fetched="2026-12-02T04:01:00Z",
        quality="provisional",
        attribution="test",
        terms="fixture only",
        source=INDEX[mid]["candidate_url"],
    )
    row["from"] = "2026-12-01T00:00:00Z"
    if row["source"].endswith("/"):
        row["source"] += "synthetic"
    if mid.startswith("GLB."):
        samples = dict(hours_utc=list(range(24)))
        if mid in ("GLB.01", "GLB.02"):
            inventory = {
                str(i): [(-1) ** i * 45, (-1) ** (i // 2) * (i + 1) * 8] for i in range(16)
            }
            samples.update(
                network="GHCNh",
                inventory=inventory,
                stations={key: [int(key) - 4] * 24 for key in inventory},
            )
        else:
            samples.update(
                latitude=[60, 0, -60],
                longitude=[-150, -90, -30, 30, 90, 150],
                grid=[[[t] * 24 for _ in range(6)] for t in (-10, 30, 10)],
            )
        row["samples"] = samples
    elif mid == "FIN.22":
        row.update(value=-2, close=20, previous_close=22, previous_market_day="2026-11-30")
    else:
        row["value"] = "synthetic event" if unit == "event" else 0
    return row


def weekly():
    return validate(synthetic_table()) | dict(
        requested_year=2026,
        requested_week=48,
        source_url=source_url(2026, 48),
        fetched_at="2026-12-03T00:00:00Z",
    )


def run_preview(rows, reports=()):
    raw = json.dumps(dict(extracts=rows, weekly=reports)).encode()
    return review(raw, hashlib.sha256(raw).hexdigest(), NOW)


def synthetic_readback():
    """Only the test harness converts synthetic points into record-shaped fixtures."""
    report = run_preview([extract(mid) for mid in DIMENSIONS], [weekly()])
    records = []
    for point in report["points"] + report["weekly"]["points"]:
        mid, area, definition, *_ = point["series"]
        day = point.get("date", point.get("period_end"))
        kind = {"analysis": "ANALYSIS", "station_extreme": "DERIVED", "schedule": "FCST"}.get(
            point.get("origin"), "OBS"
        )
        value = point["published"] if "style" in point else float(point["published"])
        payload = build_record(
            "fixture",
            mid,
            dt.date.fromisoformat(day),
            kind,
            value,
            point.get("unit", point["series"][-1]),
            NOW,
            report["extract_sha256"],
            point["source"],
            {"id": area, "name": "synthetic"},
            "synthetic",
            snapshot=definition,
            docs_url=point["source"],
            attribution="synthetic",
            adapter_version="fixture",
        )
        payload.update(valid_from=point["valid_from"], valid_to=point["valid_to"])
        records.append(payload)
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("create table fixture (id text primary key,payload text)")
        db.executemany(
            "insert into fixture values(?,?)", [(p["record_id"], json.dumps(p)) for p in records]
        )
        saved = [
            dict(p, payload=p)
            for (raw,) in db.execute("select payload from fixture order by id")
            for p in [json.loads(raw)]
        ]
    verify_saved_rows(records, saved)
    return saved


class PreviewTests(unittest.TestCase):
    def test_isolated_storage(self):
        saved = synthetic_readback()
        self.assertEqual(len(saved), 47)
        self.assertEqual(len({row["metric_id"] for row in saved}), 38)

    def test_scope_and_round_trip(self):
        ids = {
            mid
            for mid, item in INDEX.items()
            if not item["supported"] and not mid.startswith("AIR.")
        }
        self.assertEqual(ids, DIMENSIONS.keys() | DISEASES.keys())
        self.assertEqual(len(ids), 38)
        rows = [extract(mid) for mid in DIMENSIONS]
        report = run_preview(rows + rows, [weekly()])
        self.assertEqual(report["without_evidence"], [])
        self.assertFalse(report["source_verified"])
        self.assertEqual(len(report["points"]), 35)
        self.assertEqual(len(report["weekly"]["points"]), 12)
        self.assertEqual(json.loads(json.dumps(report)), report)
        values = {p["series"][0]: p["published"] for p in report["points"]}
        self.assertEqual(values["BIO.13"], 0)
        self.assertEqual(values["FIN.22"], -2)
        self.assertEqual(values["SOC.14"], "synthetic event")
        self.assertEqual([values[f"GLB.0{i}"] for i in range(1, 5)], [11, -4, 30, -10])
        self.assertAlmostEqual(values["GLB.05"], 15)
        self.assertTrue(all("record_id" not in p for p in report["points"]))

    def test_missing_and_revised(self):
        self.assertEqual(len(run_preview([])["without_evidence"]), 38)
        row = extract("SOC.04")
        with self.assertRaisesRegex(ValueError, "revision"):
            run_preview([row, row | dict(value=1)])
        with self.assertRaisesRegex(ValueError, "digest"):
            review(b"{}", "0" * 64, NOW)
        raw = b'{"weekly":[],"weekly":[],"extracts":[]}'
        with self.assertRaisesRegex(ValueError, "duplicate"):
            review(raw, hashlib.sha256(raw).hexdigest(), NOW)

    def test_invalid(self):
        for mid, change in (
            ("FIN.05", dict(source=INDEX["FIN.06"]["candidate_url"])),
            ("FIN.22", dict(previous_market_day="2026-12-01")),
            ("FIN.22", dict(previous_close=17)),
            ("BIO.06", dict(to="2026-12-01T23:00:00Z")),
            ("BIO.11", dict(value=0)),
            ("SOC.06", dict(value=2.5)),
            ("SOC.07", dict(value=None)),
            ("FIN.19", dict(unit="USD")),
            ("SOC.08", dict(quality="rejected")),
            ("SOC.09", dict(source="https://example.org/")),
            ("SOC.10", dict(fetched="2026-12-02T09:00:00")),
            ("SOC.11", dict(issued="2027-01-01T00:00:00Z")),
            ("GLB.02", dict(to="2026-12-01T23:00:00Z")),
        ):
            with self.subTest(mid=mid, change=change), self.assertRaises(ValueError):
                run_preview([extract(mid) | change])

    def test_global_gaps(self):
        row = extract("GLB.01")
        del row["samples"]["stations"]["0"]
        with self.assertRaises(ValueError):
            run_preview([row])
        row = extract("GLB.05")
        row["samples"]["longitude"][0] = 0
        with self.assertRaises(ValueError):
            run_preview([row])
        row = extract("GLB.04")
        row["samples"]["grid"][0][0][0] = None
        with self.assertRaises(ValueError):
            run_preview([row])
