"""Regression tests for the midnight-pair and DB readback gate."""

import datetime as dt
import unittest
from unittest.mock import patch

from nexus_core import JST, iso
from nexus_records import build_record
import river_collect as river


def gauge(day, value):
    stamp = dt.datetime.combine(day, dt.time(), JST)
    return build_record(
        river.GAUGE,
        "RIV.01",
        day,
        "OBS",
        value,
        "m",
        stamp,
        "a" * 64,
        "https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html",
        {"id": river.STATION, "name": "枚方", "kind": "station"},
        "PROVISIONAL_HOURLY",
        docs_url="https://www1.river.go.jp/",
        attribution="MLIT",
        adapter_version="test",
        extra={
            "observed_at": iso(stamp),
            "datum": "枚方",
            "hourly_samples": [{"at": iso(stamp), "value": value, "raw_hash": "a" * 64}],
        },
    )


class RiverTests(unittest.TestCase):
    def test_pair(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        current = gauge(day, -3.61)
        previous = gauge(day - dt.timedelta(days=1), -3.63)
        rows = river.prepare_gauge([current], [previous], now)
        delta = next(r for r in rows if r["metric_id"] == "RIV.02")
        self.assertEqual(delta["value_numeric"], 0.02)
        self.assertEqual(delta["data_type"], "DERIVED")
        self.assertEqual(delta["extra"]["previous_raw_hash"], "a" * 64)
        self.assertEqual(len(river.prepare_gauge([current], [], now)), 1)

    def test_different_hour_never_pairs(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        previous = gauge(day - dt.timedelta(days=1), -3.63)
        stamp = dt.datetime.combine(day - dt.timedelta(days=1), dt.time(1), JST)
        previous["extra"]["hourly_samples"][0]["at"] = iso(stamp)
        self.assertEqual(len(river.prepare_gauge([gauge(day, -3.61)], [previous], now)), 1)

    def test_readback_rejects_wrong_value(self):
        row = gauge(dt.date(2026, 12, 8), -3.61)
        with (
            patch.object(river.c, "db_request"),
            patch.object(
                river, "get_rows", return_value=[{"record_id": row["record_id"], "payload": row}]
            ),
        ):
            self.assertEqual(river.save_and_verify([row]), 1)
        wrong = dict(row, value_numeric=0)
        with (
            patch.object(river.c, "db_request"),
            patch.object(
                river, "get_rows", return_value=[{"record_id": row["record_id"], "payload": wrong}]
            ),
        ):
            with self.assertRaises(ValueError):
                river.save_and_verify([row])


if __name__ == "__main__":
    unittest.main()
